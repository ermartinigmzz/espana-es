import {createHash} from 'node:crypto';

/** TTL por defecto: ~6 meses. Hits más viejos → live + update (no servir solo caché). */
export const CACHE_TTL_DAYS_DEFAULT=180;
export const CACHE_TTL_MS=CACHE_TTL_DAYS_DEFAULT*24*60*60*1000;
const TABLE='espana_chat_cache';
const memoryStore=new Map();
const UPSERT_ATTEMPTS=3;
const UPSERT_TIMEOUT_MS=8000;
const MIN_QUERY_LEN=8;
const MIN_ANSWER_LEN=60;

/**
 * Solo señales claramente volátiles (retrasos, PVPC, bolsa, directo).
 * No saltar por «hoy/ahora/euro» sueltos: bloqueaban trámites estables.
 */
const VOLATILE_EXPLICIT=/\b(en\s+directo|tiempo\s+real|retrasos?|pvpc|precio\s+de\s+la\s+luz|cotizaci[oó]n(?:es)?|ibex|alertas?\s+meteorol|previsi[oó]n\s+del?\s+tiempo|el\s+tiempo\s+en)\b/i;
const VOLATILE_TRANSPORT_NOW=/\b(hoy|ahora|esta\s+noche|esta\s+tarde)\b[\s\S]{0,48}\b(retraso|tren|ave|cercan[ií]as|vuelo|llegad|salid|incidencia)/i;
const VOLATILE_TRANSPORT_NOW_REV=/\b(retraso|tren|ave|cercan[ií]as|vuelo|llegad|salid|incidencia)[\s\S]{0,48}\b(hoy|ahora|esta\s+noche|esta\s+tarde)\b/i;
const VOLATILE_FX_NOW=/\b(precio|cambio|cotiza)\b[\s\S]{0,24}\b(euro|d[oó]lar|usd|eur)\b|\b(euro|d[oó]lar|usd|eur)\b[\s\S]{0,24}\b(hoy|ahora|cambio|cotiza)/i;

const URL_ALIASES=['SUPABASE_URL','SUPABASE_PROJECT_URL','PUBLIC_SUPABASE_URL'];
const KEY_ALIASES=['SUPABASE_SERVICE_ROLE_KEY','SUPABASE_SECRET_KEY','SUPABASE_SERVICE_KEY'];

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
 const q=String(text||'');
 return VOLATILE_EXPLICIT.test(q)||VOLATILE_TRANSPORT_NOW.test(q)||VOLATILE_TRANSPORT_NOW_REV.test(q)||VOLATILE_FX_NOW.test(q);
}

function looksLikeEmptyFichaCached(text){
 const t=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return /no encuentro el procedimiento|no hay ficha oficial usable|no los detallo/.test(t)
  &&(/pasos/.test(t)||/requisitos/.test(t));
}

/** Status / "checking…" lines must never be reused as a final guide answer. */
function isStatusShapedAnswer(text){
 const raw=String(text||'').trim();
 if(!raw)return true;
 if(/^#{1,3}\s+\S+/m.test(raw))return false;
 if(/^[-•*]\s+\S+/m.test(raw))return false;
 const compact=raw.replace(/\s+/g,' ');
 return /\b(compruebo|comprobando|verifico|verificando|voy a (consultar|comprobar|buscar|verificar)|antes de (indicarte|explicarte|decirte)|ficha oficial antes)\b/i.test(compact)
  && compact.length<520;
}

/** Motivo de no cachear la respuesta (null = cacheable). */
export function cacheSkipReason(question,response,sources){
 if(isVolatileQuery(question))return 'volatile';
 const normalized=normalizeQuery(question);
 if(normalized.length<MIN_QUERY_LEN)return 'short_query';
 if(typeof response!=='string'||response.trim().length<MIN_ANSWER_LEN)return 'short_answer';
 if(/no he podido (completar|conectar)|vuelve a (preguntar|intentarlo)|la b[uú]squeda en vivo no ha podido/i.test(response))return 'error_answer';
 if(looksLikeEmptyFichaCached(response))return 'empty_ficha';
 if(isStatusShapedAnswer(response))return 'status_answer';
 return null;
}

export function isCacheableAnswer(text,_sources){
 if(typeof text!=='string'||text.trim().length<MIN_ANSWER_LEN)return false;
 if(/no he podido (completar|conectar)|vuelve a (preguntar|intentarlo)|la b[uú]squeda en vivo no ha podido/i.test(text))return false;
 if(looksLikeEmptyFichaCached(text))return false;
 if(isStatusShapedAnswer(text))return false;
 return true;
}

/** True en Vercel/producción: no usar Map en memoria como si fuera persistencia. */
export function requiresSupabaseCache(env){
 if(env?.ESPANA_CACHE_ALLOW_MEMORY==='1')return false;
 if(env?.ESPANA_CACHE_REQUIRE_SUPABASE==='1')return true;
 return Boolean(String(env?.VERCEL||'').trim())||String(env?.NODE_ENV||'').toLowerCase()==='production';
}

/** TTL efectivo. `ESPANA_CACHE_TTL_DAYS` (número) o `ESPANA_CACHE_TTL_MS`. */
export function resolveCacheTtlMs(env,overrideMs){
 if(Number.isFinite(overrideMs)&&overrideMs>0)return overrideMs;
 const ms=Number(env?.ESPANA_CACHE_TTL_MS);
 if(Number.isFinite(ms)&&ms>0)return ms;
 const days=Number(env?.ESPANA_CACHE_TTL_DAYS);
 if(Number.isFinite(days)&&days>0)return days*24*60*60*1000;
 return CACHE_TTL_MS;
}

function firstEnv(env,names){
 for(const name of names){
  const value=String(env?.[name]||'').trim();
  if(value)return {name,value};
 }
 return null;
}

/** Acepta JWT service_role o JSON `SUPABASE_SECRET_KEYS` ({default|service_role|serviceRole}). */
export function resolveServiceRoleKey(env){
 const direct=firstEnv(env,KEY_ALIASES);
 if(direct)return direct;
 const raw=String(env?.SUPABASE_SECRET_KEYS||'').trim();
 if(!raw)return null;
 try{
  const parsed=JSON.parse(raw);
  const value=String(parsed?.default||parsed?.service_role||parsed?.serviceRole||'').trim();
  if(value)return {name:'SUPABASE_SECRET_KEYS',value};
 }catch{}
 return null;
}

export function resolveSupabaseUrl(env){
 const hit=firstEnv(env,URL_ALIASES);
 if(!hit)return null;
 return {name:hit.name,value:hit.value.replace(/\/$/,'')};
}

export function cacheConfigured(env){
 const url=resolveSupabaseUrl(env);
 const key=resolveServiceRoleKey(env);
 if(!url||!key)return null;
 return {url:url.value,key:key.value,urlEnv:url.name,keyEnv:key.name};
}

/** Estado público (sin secretos) para /api/status y diagnósticos. */
export function cacheStatus(env){
 const ttlMs=resolveCacheTtlMs(env);
 const cfg=cacheConfigured(env);
 const base={table:TABLE,ttlMs,ttlDays:Math.round(ttlMs/(24*60*60*1000))};
 if(cfg)return {configured:true,backend:'supabase',...base,urlEnv:cfg.urlEnv,keyEnv:cfg.keyEnv};
 if(requiresSupabaseCache(env)){
  return {
   configured:false,
   backend:'unconfigured',
   ...base,
   sawUrl:Boolean(resolveSupabaseUrl(env)),
   sawServiceRole:Boolean(resolveServiceRoleKey(env)),
   checkedUrlEnvs:URL_ALIASES,
   checkedKeyEnvs:[...KEY_ALIASES,'SUPABASE_SECRET_KEYS']
  };
 }
 return {configured:false,backend:'memory',...base};
}

function restHeaders(key,prefer='return=representation'){
 return {
  apikey:key,
  Authorization:`Bearer ${key}`,
  'Content-Type':'application/json',
  Prefer:prefer
 };
}

export function rowAgeMs(row){
 if(!row?.updated_at&&!row?.created_at)return null;
 const ts=Date.parse(row.updated_at||row.created_at);
 if(!Number.isFinite(ts))return null;
 return Date.now()-ts;
}

export function rowFresh(row,ttlMs=CACHE_TTL_MS){
 const age=rowAgeMs(row);
 if(age==null)return false;
 return age<=ttlMs;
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

async function readErrorBody(res){
 try{
  const text=await res.text();
  return String(text||'').replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9._-]+/g,'[REDACTED]').slice(0,240);
 }catch{return ''}
}

function sleep(ms){
 return new Promise(resolve=>setTimeout(resolve,ms));
}

async function bumpHit(cfg,hash,fetcher){
 try{
  const get=await fetcher(`${cfg.url}/rest/v1/${TABLE}?query_hash=eq.${encodeURIComponent(hash)}&select=hit_count`,{
   headers:restHeaders(cfg.key),signal:AbortSignal.timeout(4000)
  });
  if(!get.ok){
   console.error(JSON.stringify({event:'chat_cache_bump_failed',status:get.status,body:await readErrorBody(get)}));
   return;
  }
  const rows=await get.json();
  const n=(Number(rows?.[0]?.hit_count)||0)+1;
  const patch=await fetcher(`${cfg.url}/rest/v1/${TABLE}?query_hash=eq.${encodeURIComponent(hash)}`,{
   method:'PATCH',
   headers:restHeaders(cfg.key,'return=minimal'),
   body:JSON.stringify({hit_count:n}),
   signal:AbortSignal.timeout(4000)
  });
  if(!patch.ok)console.error(JSON.stringify({event:'chat_cache_bump_failed',status:patch.status,body:await readErrorBody(patch)}));
 }catch(err){
  console.error(JSON.stringify({event:'chat_cache_bump_error',name:err?.name,message:String(err?.message||'').slice(0,160)}));
 }
}

function warnUnconfigured(env,op){
 const status=cacheStatus(env);
 console.error(JSON.stringify({
  event:'chat_cache_unconfigured',
  op,
  vercel:Boolean(String(env?.VERCEL||'').trim()),
  sawUrl:status.sawUrl,
  sawServiceRole:status.sawServiceRole,
  checkedUrlEnvs:status.checkedUrlEnvs,
  checkedKeyEnvs:status.checkedKeyEnvs
 }));
}

/**
 * Decide si una fila se sirve o fuerza live refresh.
 * Fresca (< TTL) → hit. Stale (≥ TTL) → null + log (el flujo live actualizará la fila).
 */
export function decideCacheRow(row,{ttlMs=CACHE_TTL_MS,hash=null}={}){
 if(!row||!isCacheableAnswer(row.response))return {action:'miss'};
 if(rowFresh(row,ttlMs))return {action:'hit',row};
 const ageMs=rowAgeMs(row);
 console.error(JSON.stringify({
  event:'chat_cache_stale_refresh',
  query_hash:hash||row.query_hash||null,
  ageDays:ageMs==null?null:Math.round(ageMs/(24*60*60*1000)),
  ttlDays:Math.round(ttlMs/(24*60*60*1000))
 }));
 return {action:'stale',row,ageMs};
}

/**
 * Busca una respuesta fresca (< TTL).
 * Stale (≥ TTL, p. ej. >6 meses) → null: el chat hace búsqueda live y upsert.
 * Producción/Vercel sin secretos → null (no finge persistencia en memoria).
 */
export async function lookupCachedResponse(env,question,{fetcher=fetch,signal,ttlMs}={}){
 if(isVolatileQuery(question)){
  console.error(JSON.stringify({event:'chat_cache_lookup_skip',reason:'volatile'}));
  return null;
 }
 const normalized=normalizeQuery(question);
 if(normalized.length<MIN_QUERY_LEN){
  console.error(JSON.stringify({event:'chat_cache_lookup_skip',reason:'short_query',len:normalized.length}));
  return null;
 }
 const sede=extractSedeContext(question);
 const hash=queryHash(normalized,sede);
 const effectiveTtl=resolveCacheTtlMs(env,ttlMs);
 const cfg=cacheConfigured(env);

 if(!cfg){
  if(requiresSupabaseCache(env)){
   warnUnconfigured(env,'lookup');
   return null;
  }
  const row=memoryStore.get(hash);
  const decision=decideCacheRow(row,{ttlMs:effectiveTtl,hash});
  if(decision.action!=='hit')return null;
  row.hit_count=(row.hit_count||0)+1;
  return {...toHit(row),from:'memory'};
 }

 try{
  const url=`${cfg.url}/rest/v1/${TABLE}?query_hash=eq.${encodeURIComponent(hash)}&select=query_hash,query_normalized,response,sources,sede_context,intent,hit_count,created_at,updated_at&limit=1`;
  const lookupSignal=signal
   ?AbortSignal.any([signal,AbortSignal.timeout(4000)])
   :AbortSignal.timeout(4000);
  const res=await fetcher(url,{
   headers:restHeaders(cfg.key),
   signal:lookupSignal
  });
  if(!res.ok){
   console.error(JSON.stringify({event:'chat_cache_lookup_failed',status:res.status,body:await readErrorBody(res),urlEnv:cfg.urlEnv,keyEnv:cfg.keyEnv}));
   return null;
  }
  const rows=await res.json();
  const decision=decideCacheRow(rows?.[0],{ttlMs:effectiveTtl,hash});
  if(decision.action!=='hit')return null;
  bumpHit(cfg,hash,fetcher).catch(()=>{});
  return toHit(decision.row);
 }catch(err){
  if(err?.name==='AbortError')throw err;
  console.error(JSON.stringify({event:'chat_cache_lookup_error',name:err?.name,message:String(err?.message||'').slice(0,160)}));
  return null;
 }
}

async function postUpsert(cfg,record,fetcher,attempt){
 const res=await fetcher(`${cfg.url}/rest/v1/${TABLE}?on_conflict=query_hash`,{
  method:'POST',
  headers:restHeaders(cfg.key,'resolution=merge-duplicates,return=minimal'),
  body:JSON.stringify(record),
  signal:AbortSignal.timeout(UPSERT_TIMEOUT_MS)
 });
 if(!res.ok){
  const body=await readErrorBody(res);
  console.error(JSON.stringify({
   event:'chat_cache_upsert_attempt_failed',
   attempt,
   status:res.status,
   body,
   query_hash:record.query_hash,
   urlEnv:cfg.urlEnv,
   keyEnv:cfg.keyEnv
  }));
  return {ok:false,reason:'http',status:res.status,body};
 }
 return {ok:true,from:'supabase',query_hash:record.query_hash,attempt};
}

/**
 * Guarda o actualiza una respuesta live usable.
 * Siempre intentar tras texto usable; skips solo volátil / corto / error genérico.
 * No enlaza el AbortSignal del cliente. Reintentos en fallos HTTP/red.
 * Omite hit_count/created_at en el body para no resetearlos en merge-duplicates.
 */
export async function upsertCachedResponse(env,{question,response,sources=[],intent=null},{fetcher=fetch,attempts=UPSERT_ATTEMPTS}={}){
 const skip=cacheSkipReason(question,response,sources);
 if(skip){
  console.error(JSON.stringify({
   event:'chat_cache_upsert_skip',
   reason:skip,
   answer_len:typeof response==='string'?response.trim().length:0,
   sources:Array.isArray(sources)?sources.length:0
  }));
  return {ok:false,reason:skip};
 }
 const normalized=normalizeQuery(question);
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
  if(requiresSupabaseCache(env)){
   warnUnconfigured(env,'upsert');
   return {ok:false,reason:'unconfigured'};
  }
  const prev=memoryStore.get(hash);
  memoryStore.set(hash,{...record,created_at:prev?.created_at||now,hit_count:prev?.hit_count||0});
  console.error(JSON.stringify({event:'chat_cache_upsert_ok',from:'memory',query_hash:hash,answer_len:record.response.length,sources:record.sources.length}));
  return {ok:true,from:'memory',query_hash:hash};
 }

 const maxAttempts=Math.max(1,Number(attempts)||UPSERT_ATTEMPTS);
 let last={ok:false,reason:'error'};
 for(let attempt=1;attempt<=maxAttempts;attempt++){
  try{
   last=await postUpsert(cfg,record,fetcher,attempt);
   if(last.ok){
    console.error(JSON.stringify({
     event:'chat_cache_upsert_ok',
     from:'supabase',
     query_hash:hash,
     attempt,
     answer_len:record.response.length,
     sources:record.sources.length,
     urlEnv:cfg.urlEnv,
     keyEnv:cfg.keyEnv
    }));
    return last;
   }
  }catch(err){
   last={ok:false,reason:err?.name==='AbortError'?'timeout':'error',name:err?.name};
   console.error(JSON.stringify({
    event:'chat_cache_upsert_attempt_error',
    attempt,
    query_hash:hash,
    name:err?.name,
    message:String(err?.message||'').slice(0,160)
   }));
  }
  if(attempt<maxAttempts)await sleep(150*attempt);
 }
 console.error(JSON.stringify({
  event:'chat_cache_upsert_failed',
  query_hash:hash,
  reason:last.reason||'error',
  status:last.status||null,
  attempts:maxAttempts
 }));
 return last;
}

/** Solo tests: vacía el mock en memoria. */
export function clearMemoryCache(){memoryStore.clear()}

/** Solo tests: escribe una fila en el mock con timestamps custom. */
export function seedMemoryCache(row){
 memoryStore.set(row.query_hash,row);
}

export function cacheAgeLabel(updatedAt){
 const ts=Date.parse(updatedAt);
 if(!Number.isFinite(ts))return '';
 const hours=Math.max(0,Math.round((Date.now()-ts)/3600000));
 if(hours<1)return 'hace menos de una hora';
 if(hours===1)return 'hace 1 hora';
 if(hours<48)return `hace ${hours} horas`;
 const days=Math.round(hours/24);
 if(days<30)return `hace ${days} días`;
 const months=Math.max(1,Math.round(days/30));
 if(months===1)return 'hace 1 mes';
 return `hace ${months} meses`;
}
