const REPO='ermartinigmzz/espana-es';
const LABEL='user-feedback';

function clip(value,max){
 if(typeof value!=='string')return '';
 return value.trim().slice(0,max);
}

function issueBody(record){
 const lines=[
  '## Opinión',
  clip(record.message,3000)||'(sin mensaje)',
  '',
  '## Contexto',
  `- **Referencia:** \`${record.id}\``,
  `- **Categoría:** ${record.category||'—'}`,
  `- **URL:** ${clip(record.url,500)||clip(record.page,200)||'—'}`,
  `- **User-Agent:** ${clip(record.user_agent,500)||'—'}`,
  `- **Timestamp:** ${clip(record.client_timestamp,40)||record.created_at||new Date().toISOString()}`,
  '',
  '## Pregunta del usuario',
  clip(record.user_message,6000)||'_No se adjuntó (envío fuera del chat)._',
  '',
  '## Respuesta del bot',
  clip(record.bot_response,8000)||'_No se adjuntó._',
  '',
  '---',
  `Etiqueta \`${LABEL}\` · revisión automática del Project España.es Reforma Digital.`
 ];
 return lines.join('\n');
}

async function ensureLabel(token){
 const headers={Authorization:`Bearer ${token}`,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'espana-es-feedback'};
 const list=await fetch(`https://api.github.com/repos/${REPO}/labels/${encodeURIComponent(LABEL)}`,{headers,signal:AbortSignal.timeout(8000)});
 if(list.ok)return true;
 if(list.status!==404)return false;
 const create=await fetch(`https://api.github.com/repos/${REPO}/labels`,{
  method:'POST',headers:{...headers,'Content-Type':'application/json'},
  body:JSON.stringify({name:LABEL,color:'0E8A16',description:'Opinión o error de usuario para revisión automática del Project'}),
  signal:AbortSignal.timeout(8000)
 });
 return create.ok||create.status===422;
}

/**
 * Notifica al Project vía issue GitHub etiquetado user-feedback y, si existe, webhook.
 * Secretos (solo nombres; no inventar valores):
 * - GITHUB_FEEDBACK_TOKEN · PAT con issues:write en ermartinigmzz/espana-es
 * - FEEDBACK_PROJECT_WEBHOOK_URL · opcional POST JSON al endpoint del Project/automation
 */
export async function notifyFeedbackReview(record,env={}){
 const results={github:null,webhook:null};
 const payload={
  id:record.id,
  category:record.category,
  message:clip(record.message,3000),
  page:clip(record.page,200),
  url:clip(record.url,500)||null,
  user_message:clip(record.user_message,6000)||null,
  bot_response:clip(record.bot_response,8000)||null,
  user_agent:clip(record.user_agent,500)||null,
  timestamp:clip(record.client_timestamp,40)||record.created_at||new Date().toISOString(),
  source:'espana-es-feedback'
 };

 const token=typeof env.GITHUB_FEEDBACK_TOKEN==='string'?env.GITHUB_FEEDBACK_TOKEN.trim():'';
 if(token){
  try{
   await ensureLabel(token);
   const title=clip(`[${LABEL}] ${record.category}: ${record.message}`,80)||`[${LABEL}] ${record.id}`;
   const res=await fetch(`https://api.github.com/repos/${REPO}/issues`,{
    method:'POST',
    headers:{
     Authorization:`Bearer ${token}`,
     Accept:'application/vnd.github+json',
     'X-GitHub-Api-Version':'2022-11-28',
     'Content-Type':'application/json',
     'User-Agent':'espana-es-feedback'
    },
    body:JSON.stringify({title,body:issueBody(record),labels:[LABEL]}),
    signal:AbortSignal.timeout(12000)
   });
   if(res.ok){
    const data=await res.json();
    results.github={ok:true,url:data.html_url,number:data.number};
   }else{
    results.github={ok:false,status:res.status};
   }
  }catch(err){
   results.github={ok:false,error:String(err.message||err).slice(0,120)};
  }
 }

 const webhook=typeof env.FEEDBACK_PROJECT_WEBHOOK_URL==='string'?env.FEEDBACK_PROJECT_WEBHOOK_URL.trim():'';
 if(webhook){
  try{
   const res=await fetch(webhook,{
    method:'POST',
    headers:{'Content-Type':'application/json','User-Agent':'espana-es-feedback'},
    body:JSON.stringify(payload),
    signal:AbortSignal.timeout(10000)
   });
   results.webhook={ok:res.ok,status:res.status};
  }catch(err){
   results.webhook={ok:false,error:String(err.message||err).slice(0,120)};
  }
 }

 return results;
}

export function feedbackContextFromBody(data={},request){
 const clipOrNull=(value,max)=>{
  if(typeof value!=='string')return null;
  const text=value.trim();
  if(!text)return null;
  return text.slice(0,max);
 };
 let url=clipOrNull(data.url,500);
 if(url){
  try{
   const parsed=new URL(url);
   if(!['http:','https:'].includes(parsed.protocol))url=null;
  }catch{url=null}
 }
 let clientTimestamp=clipOrNull(data.timestamp||data.client_timestamp,40);
 if(clientTimestamp&&Number.isNaN(Date.parse(clientTimestamp)))clientTimestamp=null;
 const headerUa=clipOrNull(request?.headers?.get?.('user-agent')||'',500);
 return {
  user_message:clipOrNull(data.user_message,6000),
  bot_response:clipOrNull(data.bot_response,8000),
  url,
  user_agent:clipOrNull(data.user_agent,500)||headerUa,
  client_timestamp:clientTimestamp||new Date().toISOString()
 };
}
