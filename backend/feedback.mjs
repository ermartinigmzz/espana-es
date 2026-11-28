const supabaseInbox={url:'https://vwejghgsnibjbqkuhklv.supabase.co/functions/v1/espana-feedback'};
const feedbackHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const feedbackCategories=new Set(['idea','problem','design','answer']);
const feedbackBuckets=new Map();
function feedbackResponse(data,status=200,extra={}){return Response.json(data,{status,headers:{...feedbackHeaders,...extra}})}
export async function handleFeedback(request,env={}){
 if(request.method!=='POST')return feedbackResponse({error:'Método no permitido.'},405,{'Allow':'POST'});
 const url=new URL(request.url),origin=request.headers.get('origin');
 if((origin&&origin!==url.origin)||request.headers.get('sec-fetch-site')==='cross-site')return feedbackResponse({error:'Origen no permitido.'},403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return feedbackResponse({error:'Usa el formato JSON.'},415);
 if(Number(request.headers.get('content-length'))>16000)return feedbackResponse({error:'El comentario es demasiado largo.'},413);
 let data;
 try{const reader=request.body?.getReader();if(!reader)return feedbackResponse({error:'Falta el comentario.'},400);let bytes=0,parts=[];for(;;){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>16000){await reader.cancel();return feedbackResponse({error:'El comentario es demasiado largo.'},413)}parts.push(value)}const buffer=new Uint8Array(bytes);let at=0;for(const p of parts){buffer.set(p,at);at+=p.byteLength}data=JSON.parse(new TextDecoder().decode(buffer))}catch{return feedbackResponse({error:'El comentario no tiene un formato válido.'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return feedbackResponse({error:'Comentario no válido.'},400);
 const {id,category}=data,message=typeof data.message==='string'?data.message.trim():'';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id||'')||!feedbackCategories.has(category)||message.length<10||message.length>3000||data.website)return feedbackResponse({error:'Revisa el comentario: debe tener entre 10 y 3000 caracteres y una categoría válida.'},400);
 let page='/' ;try{const path=new URL(typeof data.page==='string'?data.page:'/',url.origin);if(path.origin!==url.origin||path.pathname.length>200)return feedbackResponse({error:'Página de origen no válida.'},400);page=path.pathname}catch{return feedbackResponse({error:'Página de origen no válida.'},400)}
 if(env.FEEDBACK_STORAGE==='supabase'){
  try{const r=await fetch(supabaseInbox.url,{method:'POST',headers:{Authorization:'Bearer '+env.SUPABASE_FEEDBACK_ANON_KEY,apikey:env.SUPABASE_FEEDBACK_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({id,category,message,page,website:''}),signal:AbortSignal.timeout(15000)});const result=await r.json();return feedbackResponse(result,r.status);}catch{return feedbackResponse({error:'No se ha podido confirmar el guardado en Supabase. Reintenta con la misma referencia.'},503);}
 }
 if(!env.DB)return feedbackResponse({error:'El buzón no está disponible. Tu comentario no se ha enviado. Inténtalo más tarde.'},503);
 try{
  const existing=await env.DB.prepare('SELECT id, category, message, page FROM feedback WHERE id = ?').bind(id).first();
  if(existing){if(existing.category!==category||existing.message!==message||existing.page!==page)return feedbackResponse({error:'La referencia ya corresponde a otro comentario.'},409);return feedbackResponse({id:existing.id})}
  // Ephemeral counters only. No IP, visitor identifier or request headers are stored in the database.
  const key=request.headers.get('cf-connecting-ip')||'local',now=Date.now();let bucket=feedbackBuckets.get(key);if(!bucket||bucket.until<now)bucket={count:0,until:now+60000};feedbackBuckets.set(key,bucket);if(++bucket.count>6)return feedbackResponse({error:'Has enviado varios comentarios. Espera un minuto.'},429,{'Retry-After':'60'});if(feedbackBuckets.size>5000)for(const [k,b] of feedbackBuckets)if(b.until<now)feedbackBuckets.delete(k);
  const created=new Date().toISOString();
  await env.DB.prepare('INSERT INTO feedback (id, category, message, page, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(id,category,message,page,created).run();
  const saved=await env.DB.prepare('SELECT id, category, message, page FROM feedback WHERE id = ?').bind(id).first();
  if(!saved)return feedbackResponse({error:'No se ha podido confirmar el guardado. Reintenta el envío.'},503);
  if(saved.category!==category||saved.message!==message||saved.page!==page)return feedbackResponse({error:'La referencia ya corresponde a otro comentario.'},409);
  return feedbackResponse({id:saved.id},201);
 }catch{return feedbackResponse({error:'No se ha podido guardar el comentario. Puedes volver a intentarlo sin duplicarlo.'},503)}
}
export async function handleStatus(request,env={}){
 if(request.method!=='GET')return feedbackResponse({error:'Método no permitido.'},405,{'Allow':'GET'});
 let feedbackOk=false;try{if(env.FEEDBACK_STORAGE==='supabase'){const r=await fetch(supabaseInbox.url,{headers:{Authorization:'Bearer '+env.SUPABASE_FEEDBACK_ANON_KEY,apikey:env.SUPABASE_FEEDBACK_ANON_KEY},signal:AbortSignal.timeout(5000)});feedbackOk=r.ok;}else if(env.DB){await env.DB.prepare('SELECT id FROM feedback LIMIT 1').first();feedbackOk=true}}catch{}
 return feedbackResponse({checked_at:new Date().toISOString(),services:[
  {name:'Web y propuestas',description:'Páginas informativas y programa de CASA47, Mi Carpeta Ciudadana y ePadrón.',state:'operational'},
  {name:'Buscador de propuestas',description:'Respuestas locales basadas en el programa de este proyecto.',state:'operational'},
  {name:'Enviar opinión',description:feedbackOk?'Recepción y guardado de comentarios del proyecto.':'El buzón no puede confirmar el guardado de comentarios.',state:feedbackOk?'operational':'unavailable'},
  {name:'Asistente con Grok',description:env.XAI_API_KEY?.trim()?'Clave configurada. Esta comprobación no valida el saldo, el modelo ni la disponibilidad de xAI.':'Sin clave configurada: se utiliza el modo local.',state:env.XAI_API_KEY?.trim()?'unknown':'inactive'},
  {name:'Directorio de sedes',description:'Inventario disponible para orientar consultas; cobertura parcial y enlaces pendientes de validación.',state:'operational'},
  {name:'Reforma Digital · MCP',description:'Consultas HTTP de solo lectura integradas. La disponibilidad de cada fuente se comprueba al preguntar, no en este panel.',state:'unknown'},
  {name:'Catálogos municipales',description:'Consultas integradas para Salamanca, Madrid, Barcelona y Tarragona, además de OAGER. Las conexiones externas no se verifican en este panel.',state:'unknown'},
  {name:'Motor Welfare',description:'Editor electoral, hemiciclo y exportación local disponibles.',state:'operational'},
  {name:'Trámites y servicios personales',description:'Las integraciones con las administraciones son una propuesta futura.',state:'inactive'}]});
}
