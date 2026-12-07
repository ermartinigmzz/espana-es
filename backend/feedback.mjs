import {feedbackContextFromBody,notifyFeedbackReview} from './notify-feedback.mjs';
import {cacheStatus} from './response-cache.mjs';
import {callReformaMcp} from './reforma.mjs';
import {loadInventory,CITY_CATALOGS} from './sedes.mjs';
import {getLatestElectionData} from './election.mjs';

const supabaseInbox={url:'https://vwejghgsnibjbqkuhklv.supabase.co/functions/v1/espana-feedback'};
const feedbackHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const feedbackCategories=new Set(['idea','problem','design','answer']);
const feedbackBuckets=new Map();
const BODY_LIMIT=48000;
const STATUS_PROBE_MS=5000;
const CATALOG_PROBE_URL=CITY_CATALOGS.salamanca.urls[0];
function feedbackResponse(data,status=200,extra={}){return Response.json(data,{status,headers:{...feedbackHeaders,...extra}})}

async function probeHttp(fetcher,url,init={}){
 try{
  const response=await fetcher(url,{...init,redirect:'follow',signal:AbortSignal.timeout(STATUS_PROBE_MS)});
  return {ok:response.ok,status:response.status};
 }catch(err){
  return {ok:false,error:String(err?.name||err?.message||'error').slice(0,80)};
 }
}

function summarizeOverall(services){
 if(services.some(s=>s.state==='unavailable'))return 'degraded';
 if(services.some(s=>s.state==='unknown'))return 'partial';
 return 'operational';
}

export async function handleFeedback(request,env={}){
 if(request.method!=='POST')return feedbackResponse({error:'Método no permitido.'},405,{'Allow':'POST'});
 const url=new URL(request.url),origin=request.headers.get('origin');
 if((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')return feedbackResponse({error:'Origen no permitido.'},403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return feedbackResponse({error:'Usa el formato JSON.'},415);
 if(Number(request.headers.get('content-length'))>BODY_LIMIT)return feedbackResponse({error:'El comentario es demasiado largo.'},413);
 let data;
 try{const reader=request.body?.getReader();if(!reader)return feedbackResponse({error:'Falta el comentario.'},400);let bytes=0,parts=[];for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>BODY_LIMIT){await reader.cancel();return feedbackResponse({error:'El comentario es demasiado largo.'},413)}parts.push(value)}const buffer=new Uint8Array(bytes);let at=0;for(const p of parts){buffer.set(p,at);at+=p.byteLength}data=JSON.parse(new TextDecoder().decode(buffer))}catch{return feedbackResponse({error:'El comentario no tiene un formato válido.'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return feedbackResponse({error:'Comentario no válido.'},400);
 const {id,category}=data,message=typeof data.message==='string'?data.message.trim():'';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id||'')||!feedbackCategories.has(category)||message.length<10||message.length>3000||data.website)return feedbackResponse({error:'Revisa el comentario: debe tener entre 10 y 3000 caracteres y una categoría válida.'},400);
 let page='/';try{const path=new URL(typeof data.page==='string'?data.page:'/',url.origin);if(path.origin!==url.origin||path.pathname.length>200)return feedbackResponse({error:'Página de origen no válida.'},400);page=path.pathname}catch{return feedbackResponse({error:'Página de origen no válida.'},400)}
 const context=feedbackContextFromBody(data,request);
 if(env.FEEDBACK_STORAGE==='supabase'){
  try{
   const body={id,category,message,page,website:'',...context};
   const r=await fetch(supabaseInbox.url,{method:'POST',headers:{Authorization:'Bearer '+env.SUPABASE_FEEDBACK_ANON_KEY,apikey:env.SUPABASE_FEEDBACK_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
   const result=await r.json();
   return feedbackResponse(result,r.status);
  }catch{return feedbackResponse({error:'No se ha podido confirmar el guardado en Supabase. Reintenta con la misma referencia.'},503);}
 }
 if(!env.DB)return feedbackResponse({error:'El buzón no está disponible. Tu comentario no se ha enviado. Inténtalo más tarde.'},503);
 try{
  const existing=await env.DB.prepare('SELECT id, category, message, page FROM feedback WHERE id = ?').bind(id).first();
  if(existing){if(existing.category!==category||existing.message!==message||existing.page!==page)return feedbackResponse({error:'La referencia ya corresponde a otro comentario.'},409);return feedbackResponse({id:existing.id})}
  // Ephemeral counters only. No IP or visitor identifier is stored.
  const key=request.headers.get('cf-connecting-ip')||'local',now=Date.now();let bucket=feedbackBuckets.get(key);if(!bucket||bucket.until<now)bucket={count:0,until:now+60000};feedbackBuckets.set(key,bucket);if(++bucket.count>6)return feedbackResponse({error:'Has enviado varios comentarios. Espera un minuto.'},429,{'Retry-After':'60'});if(feedbackBuckets.size>5000)for(const [k,b] of feedbackBuckets)if(b.until<now)feedbackBuckets.delete(k);
  const created=new Date().toISOString();
  await env.DB.prepare('INSERT INTO feedback (id, category, message, page, created_at, user_message, bot_response, url, user_agent, client_timestamp, notification_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
   .bind(id,category,message,page,created,context.user_message,context.bot_response,context.url,context.user_agent,context.client_timestamp,'pending').run();
  const saved=await env.DB.prepare('SELECT id, category, message, page FROM feedback WHERE id = ?').bind(id).first();
  if(!saved)return feedbackResponse({error:'No se ha podido confirmar el guardado. Reintenta el envío.'},503);
  if(saved.category!==category||saved.message!==message||saved.page!==page)return feedbackResponse({error:'La referencia ya corresponde a otro comentario.'},409);
  const notify=await notifyFeedbackReview({id,category,message,page,...context,created_at:created},env);
  if(notify.github?.ok||notify.webhook?.ok){
   try{
    await env.DB.prepare('UPDATE feedback SET notification_status = ?, notified_at = ?, github_issue_url = ? WHERE id = ?')
     .bind('sent',new Date().toISOString(),notify.github?.url||null,id).run();
   }catch{}
  }
  return feedbackResponse({id:saved.id,notified:Boolean(notify.github?.ok||notify.webhook?.ok)},201);
 }catch{return feedbackResponse({error:'No se ha podido guardar el comentario. Puedes volver a intentarlo sin duplicarlo.'},503)}
}
export async function handleStatus(request,env={},fetcher=fetch){
 if(request.method!=='GET')return feedbackResponse({error:'Método no permitido.'},405,{'Allow':'GET'});
 const grokConfigured=Boolean(env.XAI_API_KEY?.trim());
 const cache=cacheStatus(env);
 const cacheState=cache.backend==='supabase'?'operational':cache.backend==='memory'?'unknown':'unavailable';
 const ttlNote=`TTL servir caché: ~${cache.ttlDays} días (~6 meses); más antiguo → live + update.`;
 const cacheDescription=cache.backend==='supabase'
  ?`Caché en Supabase (espana_chat_cache vía ${cache.urlEnv}/${cache.keyEnv}). Upsert tras respuesta usable con reintentos. ${ttlNote} Este panel no valida escritura.`
  :cache.backend==='memory'
   ?`Sin URL/service_role resolubles: mock en memoria local. ${ttlNote}`
   :`Faltan secretos de Supabase en el runtime (URL y/o service_role). ${ttlNote}`;

 const feedbackProbe=(async()=>{
  try{
   if(env.FEEDBACK_STORAGE==='supabase'){
    const r=await fetcher(supabaseInbox.url,{headers:{Authorization:'Bearer '+env.SUPABASE_FEEDBACK_ANON_KEY,apikey:env.SUPABASE_FEEDBACK_ANON_KEY},signal:AbortSignal.timeout(STATUS_PROBE_MS)});
    return r.ok;
   }
   if(env.DB){await env.DB.prepare('SELECT id FROM feedback LIMIT 1').first();return true}
  }catch{}
  return false;
 })();

 const catalogProbe=probeHttp(fetcher,CATALOG_PROBE_URL,{method:'GET',headers:{Accept:'text/html','User-Agent':'espana-es-status/1.0'}});
 const reformaProbe=(async()=>{
  try{await callReformaMcp('boe','tools/list',{},fetcher);return true}
  catch{return false}
 })();
 const sedesProbe=(async()=>{
  try{
   const inventory=loadInventory();
   const count=Array.isArray(inventory?.sources)?inventory.sources.length:0;
   return {ok:count>0,count,complete:Boolean(inventory?.complete)};
  }catch{return {ok:false,count:0,complete:false}}
 })();
 const electionProbe=(async()=>{
  if(!env.SUPABASE_FEEDBACK_ANON_KEY)return {state:'unknown',description:'Sin clave anónima de Supabase: la isla electoral no se puede consultar desde este entorno.'};
  try{
   const data=await getLatestElectionData(env,fetcher);
   const hasRows=Boolean(data?.participacion||data?.resultados);
   return hasRows
    ?{state:'operational',description:'Hay filas publicadas de participación o resultados en Supabase.'}
    :{state:'unknown',description:'Conexión lista, pero no hay filas publicadas que mostrar ahora.'};
  }catch{
   return {state:'unavailable',description:'No se han podido leer los datos electorales publicados.'};
  }
 })();

 const [feedbackOk,catalog,reformaOk,sedes,election]=await Promise.all([
  feedbackProbe,catalogProbe,reformaProbe,sedesProbe,electionProbe
 ]);

 const services=[
  {
   name:'Web y propuestas',
   description:'Páginas informativas y programa de CASA47, Mi Carpeta Ciudadana y ePadrón en este despliegue.',
   state:'operational'
  },
  {
   name:'Buscador de propuestas',
   description:'Corpus local de propuestas disponible en el runtime del buscador (sin llamada de pago).',
   state:'operational'
  },
  {
   name:'Enviar opinión',
   description:feedbackOk?'Recepción, guardado y aviso al Project de comentarios del prototipo.':'El buzón no puede confirmar el guardado de comentarios.',
   state:feedbackOk?'operational':'unavailable'
  },
  {
   name:'Asistente con Grok',
   description:grokConfigured
    ?'Clave configurada. Esta comprobación no valida el saldo, el modelo ni la disponibilidad de xAI.'
    :'Sin clave configurada: se utiliza el modo local.',
   state:grokConfigured?'unknown':'inactive'
  },
  {
   name:'Caché de respuestas',
   description:cacheDescription,
   state:cacheState,
   backend:cache.backend,
   ttlDays:cache.ttlDays,
   ttlMs:cache.ttlMs
  },
  {
   name:'Directorio de sedes',
   description:sedes.ok
    ?`Inventario local con ${sedes.count} fuentes${sedes.complete?'':' (cobertura parcial; enlaces pendientes de validación)'}.`
    :'El inventario de sedes no está disponible en este runtime.',
   state:sedes.ok?'operational':'unavailable',
   sources:sedes.count
  },
  {
   name:'Reforma Digital · MCP',
   description:reformaOk
    ?'Probe HTTP gratuito a Reforma Digital (tools/list · BOE) correcto. Otras fuentes se comprueban al preguntar.'
    :'No se ha podido contactar con Reforma Digital MCP en esta comprobación.',
   state:reformaOk?'operational':'unavailable'
  },
  {
   name:'Catálogos municipales',
   description:catalog.ok
    ?'Probe al catálogo STA de Salamanca correcto. Madrid, Barcelona, Tarragona y OAGER se consultan al preguntar.'
    :'No se ha podido verificar el catálogo de Salamanca ahora. El resto se comprueba al preguntar.',
   state:catalog.ok?'operational':'unavailable'
  },
  {
   name:'Motor Welfare',
   description:'Editor electoral, hemiciclo y exportación local incluidos en /welfare/ de este despliegue.',
   state:'operational'
  },
  {
   name:'Datos electorales',
   description:election.description,
   state:election.state
  },
  {
   name:'Trámites y servicios personales',
   description:'Las integraciones con las administraciones son una propuesta futura.',
   state:'inactive'
  }
 ];

 const checked_at=new Date().toISOString();
 return feedbackResponse({checked_at,overall:summarizeOverall(services),services});
}
