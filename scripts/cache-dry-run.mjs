#!/usr/bin/env node
/**
 * Dry-run de escritura/lectura en public.espana_chat_cache vía REST.
 *
 * Uso:
 *   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… node scripts/cache-dry-run.mjs
 *   # o con .env cargado por el shell / Vercel pull
 *
 * Sin secretos: sale con código 2 y explica qué falta (no inventa claves).
 * Con secretos: upsert + lookup de una fila de prueba y la borra.
 */
import {
 cacheConfigured,
 cacheStatus,
 clearMemoryCache,
 lookupCachedResponse,
 normalizeQuery,
 queryHash,
 upsertCachedResponse
} from '../backend/response-cache.mjs';

const env=process.env;
const status=cacheStatus(env);
const cfg=cacheConfigured(env);

console.log(JSON.stringify({event:'cache_dry_run_start',status},null,2));

if(!cfg){
 console.error(JSON.stringify({
  event:'cache_dry_run_skipped',
  reason:'unconfigured',
  need:['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY'],
  hint:'Añádelas en Vercel → Settings → Environment Variables (Production + Preview) y redespliega. Cursor Secrets no se propagan solos a Vercel.'
 },null,2));
 process.exit(2);
}

const question='Dry-run agente: ¿qué propone CASA47 en el programa de España.es?';
const response=('Dry-run de caché España.es. CASA47 es una propuesta del programa sobre vivienda asequible, avales y alquiler asequible. '.repeat(2)).trim();
const sources=[{title:'España.es',url:'https://espana-es.vercel.app/'}];

clearMemoryCache();
const saved=await upsertCachedResponse(env,{question,response,sources,intent:'Dry-run upsert'});
console.log(JSON.stringify({event:'cache_dry_run_upsert',saved},null,2));
if(!saved.ok||saved.from!=='supabase'){
 console.error(JSON.stringify({event:'cache_dry_run_failed',phase:'upsert',saved},null,2));
 process.exit(1);
}

const hit=await lookupCachedResponse(env,question);
console.log(JSON.stringify({
 event:'cache_dry_run_lookup',
 hit:hit?{from:hit.from,query_hash:hit.query_hash,response_len:hit.response?.length,sources:hit.sources?.length}:null
},null,2));
if(!hit||hit.from!=='supabase'){
 console.error(JSON.stringify({event:'cache_dry_run_failed',phase:'lookup'},null,2));
 process.exit(1);
}

const hash=queryHash(normalizeQuery(question),null);
const del=await fetch(`${cfg.url}/rest/v1/espana_chat_cache?query_hash=eq.${encodeURIComponent(hash)}`,{
 method:'DELETE',
 headers:{
  apikey:cfg.key,
  Authorization:`Bearer ${cfg.key}`,
  Prefer:'return=minimal'
 },
 signal:AbortSignal.timeout(8000)
});
console.log(JSON.stringify({event:'cache_dry_run_cleanup',status:del.status,ok:del.ok},null,2));
if(!del.ok)process.exit(1);
console.log(JSON.stringify({event:'cache_dry_run_ok'},null,2));
