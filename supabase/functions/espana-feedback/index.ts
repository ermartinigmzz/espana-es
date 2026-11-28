const base=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const headers={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'};
const buckets=new Map<string,{n:number,until:number}>();
const BODY_LIMIT=48000;
const REPO='ermartinigmzz/espana-es';
const LABEL='user-feedback';

function clip(value:unknown,max:number){
 if(typeof value!=='string')return '';
 return value.trim().slice(0,max);
}

function contextFrom(d:Record<string,unknown>,req:Request){
 const clipOrNull=(value:unknown,max:number)=>{
  if(typeof value!=='string')return null;
  const text=value.trim();
  if(!text)return null;
  return text.slice(0,max);
 };
 let url=clipOrNull(d.url,500);
 if(url){
  try{
   const parsed=new URL(url);
   if(!['http:','https:'].includes(parsed.protocol))url=null;
  }catch{url=null}
 }
 let clientTimestamp=clipOrNull(d.timestamp??d.client_timestamp,40);
 if(clientTimestamp&&Number.isNaN(Date.parse(clientTimestamp)))clientTimestamp=null;
 return {
  user_message:clipOrNull(d.user_message,6000),
  bot_response:clipOrNull(d.bot_response,8000),
  url,
  user_agent:clipOrNull(d.user_agent,500)||clipOrNull(req.headers.get('user-agent'),500),
  client_timestamp:clientTimestamp||new Date().toISOString()
 };
}

async function ensureLabel(token:string){
 const gh={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'espana-feedback'};
 const list=await fetch(`https://api.github.com/repos/${REPO}/labels/${encodeURIComponent(LABEL)}`,{headers:gh,signal:AbortSignal.timeout(8000)});
 if(list.ok)return;
 if(list.status!==404)return;
 await fetch(`https://api.github.com/repos/${REPO}/labels`,{
  method:'POST',headers:{...gh,'Content-Type':'application/json'},
  body:JSON.stringify({name:LABEL,color:'0E8A16',description:'Opinión o error de usuario para revisión automática del Project'}),
  signal:AbortSignal.timeout(8000)
 }).catch(()=>{});
}

async function notify(record:Record<string,unknown>){
 const results:{github:null|{ok:boolean;url?:string;status?:number};webhook:null|{ok:boolean;status?:number}}={github:null,webhook:null};
 const token=clip(Deno.env.get('GITHUB_FEEDBACK_TOKEN'),200);
 if(token){
  try{
   await ensureLabel(token);
   const title=clip(`[${LABEL}] ${record.category}: ${record.message}`,80)||`[${LABEL}] ${record.id}`;
   const body=[
    '## Opinión',String(record.message||''),'',
    '## Contexto',
    `- **Referencia:** \`${record.id}\``,
    `- **Categoría:** ${record.category}`,
    `- **URL:** ${record.url||record.page||'—'}`,
    `- **User-Agent:** ${record.user_agent||'—'}`,
    `- **Timestamp:** ${record.client_timestamp||new Date().toISOString()}`,'',
    '## Pregunta del usuario',String(record.user_message||'_No se adjuntó (envío fuera del chat)._'),'',
    '## Respuesta del bot',String(record.bot_response||'_No se adjuntó._'),'',
    '---',`Etiqueta \`${LABEL}\` · revisión automática del Project España.es Reforma Digital.`
   ].join('\n');
   const res=await fetch(`https://api.github.com/repos/${REPO}/issues`,{
    method:'POST',
    headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json','User-Agent':'espana-feedback'},
    body:JSON.stringify({title,body,labels:[LABEL]}),
    signal:AbortSignal.timeout(12000)
   });
   if(res.ok){const data=await res.json();results.github={ok:true,url:data.html_url}}
   else results.github={ok:false,status:res.status};
  }catch{results.github={ok:false}}
 }
 const webhook=clip(Deno.env.get('FEEDBACK_PROJECT_WEBHOOK_URL'),500);
 if(webhook){
  try{
   const res=await fetch(webhook,{
    method:'POST',
    headers:{'Content-Type':'application/json','User-Agent':'espana-feedback'},
    body:JSON.stringify({
     id:record.id,category:record.category,message:record.message,page:record.page,
     url:record.url,user_message:record.user_message,bot_response:record.bot_response,
     user_agent:record.user_agent,timestamp:record.client_timestamp,source:'espana-es-feedback'
    }),
    signal:AbortSignal.timeout(10000)
   });
   results.webhook={ok:res.ok,status:res.status};
  }catch{results.webhook={ok:false}}
 }
 return results;
}

Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('Origin')||'';
 const allowed=['https://www.xn--espaa-es-g3a.es','https://xn--espaa-es-g3a.es','https://espana-es.vercel.app','https://espana-es-concepto.maartiiniik.chatgpt.site'];
 const cors={'Access-Control-Allow-Origin':allowed.includes(origin)?origin:allowed[0],'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'};
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{...cors,'Cache-Control':'no-store'}});
 if(origin&&!allowed.includes(origin))return reply({error:'Origen no permitido.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method==='GET'){try{const r=await fetch(base+'/rest/v1/espana_feedback?select=id&limit=0',{headers});return reply({available:r.ok},r.ok?200:503)}catch{return reply({available:false},503)}}
 if(req.method!=='POST')return reply({error:'Método no permitido.'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Se requiere JSON.'},415);
 try{
  const reader=req.body?.getReader();if(!reader)return reply({error:'Falta el comentario.'},400);let size=0;const parts:Uint8Array[]=[];
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>BODY_LIMIT){await reader.cancel();return reply({error:'Comentario demasiado largo.'},413)}parts.push(value)}
  const bytes=new Uint8Array(size);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length}
  const d=JSON.parse(new TextDecoder().decode(bytes)) as Record<string,unknown>;
  const message=typeof d.message==='string'?d.message.trim():'';
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(d.id||''))||!['idea','problem','design','answer'].includes(String(d.category||''))||message.length<10||message.length>3000||d.website)return reply({error:'Revisa el comentario y su categoría.'},400);
  const page=new URL(String(d.page||'/'),allowed[0]);if(page.origin!==allowed[0]||page.pathname.length>200)return reply({error:'Página no válida.'},400);
  const ip=req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown';const now=Date.now();if(buckets.size>5000)for(const [k,b]of buckets)if(b.until<now)buckets.delete(k);
  let b=buckets.get(ip);if(!b||b.until<now)b={n:0,until:now+60000};buckets.set(ip,b);if(++b.n>6)return reply({error:'Espera un minuto antes de volver a enviar.'},429);
  const ctx=contextFrom(d,req);
  const url=base+'/rest/v1/espana_feedback';
  const record={id:d.id,category:d.category,message,page:page.pathname,...ctx};
  const insert=await fetch(url+'?on_conflict=id',{method:'POST',headers:{...headers,Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify(record)});
  if(!insert.ok)return reply({error:'No se ha podido guardar. Reintenta el envío.'},503);
  const rows=await insert.json();
  const created=Array.isArray(rows)&&rows.length>0;
  if(!created){
   const existing=await fetch(url+'?id=eq.'+d.id+'&select=id,category,message,page',{headers});
   if(!existing.ok)return reply({error:'No se pudo confirmar el guardado.'},503);
   const saved=(await existing.json())[0];
   if(!saved||saved.category!==record.category||saved.message!==record.message||saved.page!==record.page)return reply({error:'La referencia ya corresponde a otro comentario.'},409);
   return reply({id:d.id});
  }
  const notified=await notify(record);
  if(notified.github?.ok||notified.webhook?.ok){
   await fetch(url+'?id=eq.'+d.id,{
    method:'PATCH',headers:{...headers,Prefer:'return=minimal'},
    body:JSON.stringify({
     notification_status:'sent',
     notified_at:new Date().toISOString(),
     github_issue_url:notified.github?.url||null
    })
   }).catch(()=>{});
  }
  return reply({id:d.id,notified:Boolean(notified.github?.ok||notified.webhook?.ok)},201);
 }catch{return reply({error:'No se pudo procesar el comentario.'},503)}
});
