import assert from 'node:assert/strict';
import {
 cacheStatus,
 clearMemoryCache,
 isVolatileQuery,
 lookupCachedResponse,
 normalizeQuery,
 queryHash,
 requiresSupabaseCache,
 upsertCachedResponse
} from '../backend/response-cache.mjs';
import {handleChat} from '../backend/chat.mjs';
import {handleStatus} from '../backend/feedback.mjs';
import '../public/proposals.js';

clearMemoryCache();

assert.equal(normalizeQuery('  ¿Qué propone CASA47?  '), 'que propone casa47');
assert.ok(isVolatileQuery('¿Hay retrasos de Renfe hoy?'));
assert.equal(isVolatileQuery('¿Qué propone CASA47?'), false);
assert.equal(requiresSupabaseCache({VERCEL:'1'}), true);
assert.equal(requiresSupabaseCache({NODE_ENV:'production'}), true);
assert.equal(requiresSupabaseCache({VERCEL:'1',ESPANA_CACHE_ALLOW_MEMORY:'1'}), false);
assert.equal(cacheStatus({}).backend,'memory');
assert.equal(cacheStatus({VERCEL:'1'}).backend,'unconfigured');
assert.equal(cacheStatus({SUPABASE_URL:'https://example.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'secret'}).backend,'supabase');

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

// Producción/Vercel sin secretos: no escribe al mock (evita falsa sensación de persistencia).
clearMemoryCache();
const blocked=await upsertCachedResponse({VERCEL:'1'},{question:q,response:longAnswer,sources:[{title:'CASA47',url:'https://example.test/casa47'}]});
assert.equal(blocked.ok,false);
assert.equal(blocked.reason,'unconfigured');
assert.equal(await lookupCachedResponse({VERCEL:'1'},q),null);

// REST mock: schema-aligned upsert + lookup
clearMemoryCache();
const store=new Map();
const supabaseEnv={SUPABASE_URL:'https://vwejghgsnibjbqkuhklv.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'test-service-role',VERCEL:'1'};
const restFetcher=async(url,{method='GET',body,headers}={})=>{
 const u=new URL(url);
 assert.match(u.pathname,/\/rest\/v1\/espana_chat_cache/);
 assert.equal(headers.apikey,'test-service-role');
 assert.match(headers.Authorization,/Bearer test-service-role/);
 if(method==='POST'){
  assert.match(u.search,/on_conflict=query_hash/);
  assert.match(headers.Prefer,/merge-duplicates/);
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
const restHit=await lookupCachedResponse(supabaseEnv,q,{fetcher:restFetcher});
assert.ok(restHit);
assert.equal(restHit.from,'supabase');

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
assert.doesNotMatch(firstText,/"type":"cache"/);
assert.ok(grokCalls>=1);

await new Promise(r=>setTimeout(r,20));

const second=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'Explícame con detalle qué propone CASA47 en España.es'}]})
}),{XAI_API_KEY:'test-key'},fetcher);
const secondText=await second.text();
assert.match(secondText,/"type":"cache"/);
assert.match(secondText,/Respuesta reciente/);
assert.equal(grokCalls,1,'el segundo hit no debe llamar a Grok');

const hashA=queryHash(normalizeQuery('hola mundo'),null);
const hashB=queryHash(normalizeQuery('HOLA   mundo'),null);
assert.equal(hashA,hashB);

const statusRes=await handleStatus(new Request('https://example.test/api/status'),{VERCEL:'1'});
const statusJson=await statusRes.json();
const cacheSvc=statusJson.services.find(s=>s.name==='Caché de respuestas');
assert.ok(cacheSvc);
assert.equal(cacheSvc.backend,'unconfigured');
assert.equal(cacheSvc.state,'unavailable');

console.log('response-cache: ok');
