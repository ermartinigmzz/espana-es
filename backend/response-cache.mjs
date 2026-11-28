import {createHash} from 'node:crypto';

/** TTL por defecto: 48 h. Consultas volátiles no se cachean. */
export const CACHE_TTL_MS=48*60*60*1000;
const TABLE='espana_chat_cache';
const memoryStore=new Map();

const VOLATILE=/\b(hoy|ahora|esta\s+noche|esta\s+tarde|esta\s+semana|en\s+directo|tiempo\s+real|retrasos?|pvpc|precio\s+de\s+la\s+luz|cotizacion|ibex|euro|dolar)\b/i;

export function normalizeQuery(text){
 return String(text||'')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase()
  .replace(/[¿?¡!.,;:…"«»"'`´]/g,' ')
  .replace(/\s+/g,' ')
  .trim()
  .slice(0,4000);
}

export function extractSedeContext(text){
 const q=normalizeQuery(text);
 const muni=q.match(/\b(salamanca|barcelona|madrid|tarragona|bilbao|valencia|sevilla|zaragoza|malaga|murcia|palma|las\s+palmas|valladolid|vigo|gijon|l\s*'?hospitalet|cordoba|alicante|oviedo)\b/);
 if(muni)return muni[1].replace(/\s+/g,' ');
 if(/\baeat\b|\bagencia tributaria\b/.test(q))return 'aeat';
 if(/\bdgt\b|\btrafico\b/.test(q))return 'dgt';
 if(/\bsepe\b/.test(q))return 'sepe';
 if(/\brenfe\b|\bave\b/.test(q))return 'renfe';
 return null;
}

export function queryHash(normalized,sedeContext){
 const material=`${normalized}|sede:${sedeContext||''}`;
 return createHash('sha256').update(material).digest('hex');
}

export function isVolatileQuery(text){
 return VOLATILE.test(String(text||''));
}

export function isCacheableAnswer(text,sources){
 if(typeof text!=='string'||text.trim().length<80)return false;
 if(/no he podido (completar|conectar)|vuelve a (preguntar|intentarlo)/i.test(text))return false;
 return true;
}

function cacheConfigured(env){
 const url=String(env?.SUPABASE_URL||'').trim().replace(/\/$/,'');
 const key=String(env?.SUPABASE_SERVICE_ROLE_KEY||'').trim();
 return url&&key?{url,key}:null;
}

function restHeaders(key){
 return {
  apikey:key,
  Authorization:`Bearer ${key}`,
  'Content-Type':'application/json',
  Prefer:'return=representation'
 };
}

function rowFresh(row,ttlMs=CACHE_TTL_MS){
 if(!row?.updated_at&&!row?.created_at)return false;
 const ts=Date.parse(row.updated_at||row.created_at);
 if(!Number.isFinite(ts))return false;
 return Date.now()-ts<=ttlMs;
}

function parseSources(value){
 if(Array.isArray(value))return value.filter(s=>s&&typeof s.url==='string');
 if(typeof value==='string'){
  try{return parseSources(JSON.parse(value))}catch{return []}
 }
 return [];
}

function toHit(row){
 return {
  query_hash:row.query_hash,
  query_normalized:row.query_normalized,
  response:row.response,
  sources:parseSources(row.sources),
  sede_context:row.sede_context||null,
  intent:row.intent||null,
  updated_at:row.updated_at||row.created_at,
  hit_count:Number(row.hit_count)||0,
  from:'supabase'
 };
}

async function bumpHit(cfg,hash,fetcher,signal){
 try{
  const get=await fetcher(`${cfg.url}/rest/v1/${TABLE}?query_hash=eq.${encodeURIComponent(hash)}&select=hit_count`,{
   headers:restHeaders(cfg.key),signal:signal||AbortSignal.timeout(4000)
  });
  if(!get.ok)return;
  const rows=await get.json();
  const n=(Number(rows?.[0]?.hit_count)||0)+1;
  await fetcher(`${cfg.url}/rest/v1/${TABLE}?query_hash=eq.${encodeURIComponent(hash)}`,{
   method:'PATCH',
   headers:restHeaders(cfg.key),
   body:JSON.stringify({hit_count:n}),
   signal:signal||AbortSignal.timeout(4000)
  });
 }catch{}
}

/**
 * Busca una respuesta fresca. Sin secretos → Map en memoria (mock local).
 * Fallos de red/API → null (sigue el flujo live).
 */
export async function lookupCachedResponse(env,question,{fetcher=fetch,signal,ttlMs=CACHE_TTL_MS}={}){
 if(isVolatileQuery(question))return null;
 const normalized=normalizeQuery(question);
 if(normalized.length<12)return null;
 const sede=extractSedeContext(question);
 const hash=queryHash(normalized,sede);
 const cfg=cacheConfigured(env);

 if(!cfg){
  const row=memoryStore.get(hash);
  if(!row||!rowFresh(row,ttlMs))return null;
  row.hit_count=(row.hit_count||0)+1;
  return {...toHit(row),from:'memory'};
 }

 try{
  const url=`${cfg.url}/rest/v1/${TABLE}?query_hash=eq.${encodeURIComponent(hash)}&select=query_hash,query_normalized,response,sources,sede_context,intent,hit_count,created_at,updated_at&limit=1`;
  const res=await fetcher(url,{
   headers:restHeaders(cfg.key),
   signal:signal?AbortSignal.any([signal,AbortSignal.timeout(4000)]):AbortSignal.timeout(4000)
  });
  if(!res.ok){
   console.error(JSON.stringify({event:'chat_cache_lookup_failed',status:res.status}));
   return null;
  }
  const rows=await res.json();
  const row=rows?.[0];
  if(!row||!rowFresh(row,ttlMs)||!isCacheableAnswer(row.response))return null;
  bumpHit(cfg,hash,fetcher,signal).catch(()=>{});
  return toHit(row);
 }catch(err){
  if(err?.name==='AbortError')throw err;
  console.error(JSON.stringify({event:'chat_cache_lookup_error',name:err?.name,message:String(err?.message||'').slice(0,160)}));
  return null;
 }
}

/**
 * Guarda o actualiza una respuesta live completa. Sin secretos → memoria local.
 */
export async function upsertCachedResponse(env,{question,response,sources=[],intent=null},{fetcher=fetch,signal}={}){
 if(isVolatileQuery(question)||!isCacheableAnswer(response,sources))return {ok:false,reason:'skipped'};
 const normalized=normalizeQuery(question);
 if(normalized.length<12)return {ok:false,reason:'short'};
 const sede=extractSedeContext(question);
 const hash=queryHash(normalized,sede);
 const now=new Date().toISOString();
 const record={
  query_hash:hash,
  query_normalized:normalized,
  response:String(response).slice(0,50000),
  sources:Array.isArray(sources)?sources.slice(0,40).map(s=>({title:String(s.title||'').slice(0,300),url:String(s.url)})): [],
  sede_context:sede,
  intent:intent?String(intent).slice(0,500):null,
  updated_at:now
 };
 const cfg=cacheConfigured(env);

 if(!cfg){
  const prev=memoryStore.get(hash);
  memoryStore.set(hash,{...record,created_at:prev?.created_at||now,hit_count:prev?.hit_count||0});
  return {ok:true,from:'memory',query_hash:hash};
 }

 try{
  const res=await fetcher(`${cfg.url}/rest/v1/${TABLE}?on_conflict=query_hash`,{
   method:'POST',
   headers:{...restHeaders(cfg.key),Prefer:'resolution=merge-duplicates,return=minimal'},
   body:JSON.stringify({...record,created_at:now,hit_count:0}),
   signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8000)]):AbortSignal.timeout(8000)
  });
  if(!res.ok){
   console.error(JSON.stringify({event:'chat_cache_upsert_failed',status:res.status}));
   return {ok:false,reason:'http',status:res.status};
  }
  return {ok:true,from:'supabase',query_hash:hash};
 }catch(err){
  if(err?.name==='AbortError')return {ok:false,reason:'aborted'};
  console.error(JSON.stringify({event:'chat_cache_upsert_error',name:err?.name,message:String(err?.message||'').slice(0,160)}));
  return {ok:false,reason:'error'};
 }
}

/** Solo tests: vacía el mock en memoria. */
export function clearMemoryCache(){memoryStore.clear()}

export function cacheAgeLabel(updatedAt){
 const ts=Date.parse(updatedAt);
 if(!Number.isFinite(ts))return '';
 const hours=Math.max(0,Math.round((Date.now()-ts)/3600000));
 if(hours<1)return 'hace menos de una hora';
 if(hours===1)return 'hace 1 hora';
 if(hours<48)return `hace ${hours} horas`;
 return `hace ${Math.round(hours/24)} días`;
}
