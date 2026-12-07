import assert from 'node:assert/strict';
import {
 CACHE_TTL_DAYS_DEFAULT,
 CACHE_TTL_MS,
 cacheConfigured,
 cacheSkipReason,
 cacheStatus,
 clearMemoryCache,
 decideCacheRow,
 isVolatileQuery,
 lookupCachedResponse,
 normalizeQuery,
 queryHash,
 requiresSupabaseCache,
 resolveCacheTtlMs,
 resolveServiceRoleKey,
 resolveSupabaseUrl,
 seedMemoryCache,
 upsertCachedResponse
} from '../backend/response-cache.mjs';
import {handleChat} from '../backend/chat.mjs';
import {handleStatus} from '../backend/feedback.mjs';
import '../public/proposals.js';

clearMemoryCache();

assert.equal(normalizeQuery('  ¿Qué propone CASA47?  '), 'que propone casa47');
assert.ok(isVolatileQuery('¿Hay retrasos de Renfe hoy?'));
assert.ok(isVolatileQuery('¿Cuál es el PVPC ahora?'));
assert.ok(isVolatileQuery('precio de la luz hoy'));
assert.equal(isVolatileQuery('¿Qué propone CASA47?'), false);
assert.equal(isVolatileQuery('¿Puedo renovar el pasaporte ahora?'), false,'«ahora» solo no es volátil');
assert.equal(isVolatileQuery('¿Qué dice el programa del euro digital?'), false,'«euro» solo no es volátil');
assert.equal(isVolatileQuery('trámites que puedo hacer hoy online'), false);
assert.equal(cacheSkipReason('¿Hay retrasos de Renfe hoy?','Respuesta larga suficiente para cachear '.repeat(3)),'volatile');
assert.equal(requiresSupabaseCache({VERCEL:'1'}), true);
assert.equal(requiresSupabaseCache({NODE_ENV:'production'}), true);
assert.equal(requiresSupabaseCache({VERCEL:'1',ESPANA_CACHE_ALLOW_MEMORY:'1'}), false);
assert.equal(CACHE_TTL_DAYS_DEFAULT,180);
assert.equal(resolveCacheTtlMs({}),CACHE_TTL_MS);
assert.equal(resolveCacheTtlMs({ESPANA_CACHE_TTL_DAYS:'90'}),90*24*60*60*1000);
assert.equal(resolveCacheTtlMs({ESPANA_CACHE_TTL_MS:'1000'}),1000);
assert.equal(cacheStatus({}).backend,'memory');
assert.equal(cacheStatus({}).ttlDays,180);
assert.equal(cacheStatus({VERCEL:'1'}).backend,'unconfigured');
assert.equal(cacheStatus({SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'secret'}).backend,'supabase');

// Alias de secretos (nombres/scope habituales en Vercel / Edge)
assert.equal(resolveSupabaseUrl({SUPABASE_PROJECT_URL:'https://x.supabase.co/'})?.name,'SUPABASE_PROJECT_URL');
assert.equal(resolveServiceRoleKey({SUPABASE_SECRET_KEY:'sk'})?.name,'SUPABASE_SECRET_KEY');
assert.equal(resolveServiceRoleKey({SUPABASE_SECRET_KEYS:JSON.stringify({default:'from-json'})})?.value,'from-json');
assert.ok(cacheConfigured({PUBLIC_SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_KEY:'role'}));

const longAnswer='CASA47 es una propuesta del programa de España.es sobre vivienda asequible, avales y alquiler. '.repeat(2);
const q='¿Qué propone CASA47 en el programa?';
const saved=await upsertCachedResponse({},{question:q,response:longAnswer,sources:[{title:'CASA47',url:'https://example.test/casa47'}],intent:'Voy a consultar la propuesta de CASA47.'});
assert.equal(saved.ok,true);
assert.equal(saved.from,'memory');

const hit=await lookupCachedResponse({},q);
assert.ok(hit);
assert.match(hit.response,/CASA47/);
assert.equal(hit.from,'memory');
assert.equal(hit.sources[0].url,'https://example.test/casa47');

assert.equal(await lookupCachedResponse({},'¿Hay retrasos de Renfe hoy?'),null);

// Hit fresco dentro de TTL largo (default 180d) se sirve
assert.equal(decideCacheRow({response:longAnswer,updated_at:new Date().toISOString()},{ttlMs:CACHE_TTL_MS}).action,'hit');

// Hit stale (> TTL) → no servir solo caché; fuerza live refresh
const staleIso=new Date(Date.now()-200*24*60*60*1000).toISOString();
assert.equal(decideCacheRow({response:longAnswer,updated_at:staleIso,query_hash:'abc'},{ttlMs:CACHE_TTL_MS,hash:'abc'}).action,'stale');
clearMemoryCache();
const staleHash=queryHash(normalizeQuery(q),null);
seedMemoryCache({
 query_hash:staleHash,
 query_normalized:normalizeQuery(q),
 response:longAnswer,
 sources:[{title:'CASA47',url:'https://example.test/casa47'}],
 updated_at:staleIso,
 created_at:staleIso,
 hit_count:3
});
assert.equal(await lookupCachedResponse({},q),null,'stale no se sirve; el live path debe actualizar');

// Producción/Vercel sin secretos: no escribe al mock
clearMemoryCache();
const blocked=await upsertCachedResponse({VERCEL:'1'},{question:q,response:longAnswer,sources:[{title:'CASA47',url:'https://example.test/casa47'}]});
assert.equal(blocked.ok,false);
assert.equal(blocked.reason,'unconfigured');
assert.equal(await lookupCachedResponse({VERCEL:'1'},q),null);

// REST mock: schema-aligned upsert + lookup + reintentos
clearMemoryCache();
const store=new Map();
let postFailsLeft=2;
const supabaseEnv={SUPABASE_URL:'https://vwejghgsnibjbqkuhklv.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-service-role',VERCEL:'1'};
const restFetcher=async(url,{method='GET',body,headers}={})=>{
 const u=new URL(url);
 assert.match(u.pathname,/\/rest\/v1\/espana_chat_cache/);
 assert.equal(headers.apikey,'test-service-role');
 assert.match(headers.Authorization,/Bearer test-service-role/);
 if(method==='POST'){
  assert.match(u.search,/on_conflict=query_hash/);
  assert.match(headers.Prefer,/merge-duplicates/);
  if(postFailsLeft>0){
   postFailsLeft--;
   return new Response(JSON.stringify({message:'temporary'}),{status:503});
  }
  const row=JSON.parse(body);
  assert.equal(typeof row.query_hash,'string');
  assert.equal(typeof row.query_normalized,'string');
  assert.equal(typeof row.response,'string');
  assert.ok(Array.isArray(row.sources));
  assert.equal('hit_count' in row,false,'no resetear hit_count en merge');
  assert.equal('created_at' in row,false,'no resetear created_at en merge');
  const prev=store.get(row.query_hash);
  store.set(row.query_hash,{...row,created_at:prev?.created_at||new Date().toISOString(),hit_count:prev?.hit_count||0});
  return new Response(null,{status:201});
 }
 if(method==='PATCH'){
  const hash=u.searchParams.get('query_hash')?.replace(/^eq\./,'');
  const patch=JSON.parse(body);
  const prev=store.get(hash);
  if(prev)store.set(hash,{...prev,...patch});
  return new Response(null,{status:204});
 }
 const hash=u.searchParams.get('query_hash')?.replace(/^eq\./,'');
 const row=store.get(hash);
 return Response.json(row?[row]:[]);
};

const restSaved=await upsertCachedResponse(supabaseEnv,{question:q,response:longAnswer,sources:[{title:'CASA47',url:'https://example.test/casa47'}],intent:'intent'},{fetcher:restFetcher});
assert.equal(restSaved.ok,true);
assert.equal(restSaved.from,'supabase');
assert.equal(restSaved.attempt,3,'reintentos tras 2×503');
assert.equal(postFailsLeft,0);
const restHit=await lookupCachedResponse(supabaseEnv,q,{fetcher:restFetcher});
assert.ok(restHit);
assert.equal(restHit.from,'supabase');

// Stale en REST → miss (live); luego upsert refresca y el siguiente hit sirve
const staleRow=store.get(restSaved.query_hash);
staleRow.updated_at=staleIso;
staleRow.created_at=staleIso;
assert.equal(await lookupCachedResponse(supabaseEnv,q,{fetcher:restFetcher}),null);
const refreshed=await upsertCachedResponse(supabaseEnv,{question:q,response:longAnswer+' Actualizado tras revalidación live.',sources:[{title:'CASA47',url:'https://example.test/casa47'}]},{fetcher:restFetcher});
assert.equal(refreshed.ok,true);
const afterRefresh=await lookupCachedResponse(supabaseEnv,q,{fetcher:restFetcher});
assert.ok(afterRefresh);
assert.match(afterRefresh.response,/Actualizado/);

const encoder=new TextEncoder();
function sse(chunks){
 return new ReadableStream({start(controller){
  for(const c of chunks)controller.enqueue(encoder.encode(`data: ${JSON.stringify({choices:[{delta:{content:c}}]})}\n\n`));
  controller.enqueue(encoder.encode('data: [DONE]\n\n'));
  controller.close();
 }});
}

clearMemoryCache();
let grokCalls=0;
const fetcher=async(url,{body}={})=>{
 if(String(url).includes('api.x.ai')){
  grokCalls++;
  return new Response(sse(['Respuesta live de prueba sobre CASA47 con suficiente texto para cachear la entrada. ']),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 if(String(url).includes('reforma-digital.es'))return new Response('{}',{status:200});
 if(String(url).includes('comovaespana.es')||String(url).includes('adonde-van-mis-impuestos')){
  return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'{}'}]}}),{status:200});
 }
 throw new Error('unexpected '+url);
};

const first=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'Explícame con detalle qué propone CASA47 en España.es'}]})
}),{XAI_API_KEY:'test-key'},fetcher);
assert.equal(first.status,200);
const firstText=await first.text();
assert.match(firstText,/"type":"delta"/);
assert.match(firstText,/"type":"cache","hit":false/);
assert.doesNotMatch(firstText,/"hit":true/);
assert.ok(grokCalls>=1);

await new Promise(r=>setTimeout(r,20));

const second=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'Explícame con detalle qué propone CASA47 en España.es'}]})
}),{XAI_API_KEY:'test-key'},fetcher);
const secondText=await second.text();
assert.match(secondText,/"type":"cache"/);
assert.match(secondText,/"hit":true/);
assert.match(secondText,/Respuesta reciente/);
assert.equal(grokCalls,1,'el segundo hit fresco no debe llamar a Grok');

// Stale en memoria → handleChat hace live (Grok) otra vez
clearMemoryCache();
seedMemoryCache({
 query_hash:queryHash(normalizeQuery('Explícame con detalle qué propone CASA47 en España.es'),null),
 query_normalized:normalizeQuery('Explícame con detalle qué propone CASA47 en España.es'),
 response:longAnswer,
 sources:[],
 updated_at:staleIso,
 created_at:staleIso,
 hit_count:1
});
const beforeStale=grokCalls;
const third=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'Explícame con detalle qué propone CASA47 en España.es'}]})
}),{XAI_API_KEY:'test-key'},fetcher);
const thirdText=await third.text();
assert.match(thirdText,/"hit":false/,'stale fuerza miss + live');
assert.doesNotMatch(thirdText,/"hit":true/);
assert.ok(grokCalls>beforeStale,'stale lanza búsqueda live');

const hashA=queryHash(normalizeQuery('hola mundo'),null);
const hashB=queryHash(normalizeQuery('HOLA   mundo'),null);
assert.equal(hashA,hashB);

const statusFetch=async(url)=>{
 const href=String(url);
 if(href.includes('reforma-digital.es'))return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:{tools:[]}}),{status:200});
 if(href.includes('aytosalamanca.gob.es'))return new Response('ok',{status:200});
 return new Response('no',{status:404});
};
const statusRes=await handleStatus(new Request('https://example.test/api/status'),{VERCEL:'1'},statusFetch);
const statusJson=await statusRes.json();
const cacheSvc=statusJson.services.find(s=>s.name==='Caché de respuestas');
assert.ok(cacheSvc);
assert.equal(cacheSvc.backend,'unconfigured');
assert.equal(cacheSvc.state,'unavailable');
assert.equal(cacheSvc.ttlDays,180);
assert.ok(cacheSvc.ttlMs>0);
assert.equal(statusJson.overall,'degraded');

console.log('response-cache: ok');
