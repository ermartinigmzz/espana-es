import assert from 'node:assert/strict';
import {
 clearMemoryCache,
 isVolatileQuery,
 lookupCachedResponse,
 normalizeQuery,
 queryHash,
 upsertCachedResponse
} from '../backend/response-cache.mjs';
import {handleChat} from '../backend/chat.mjs';
import '../public/proposals.js';

clearMemoryCache();

assert.equal(normalizeQuery('  ¿Qué propone CASA47?  '), 'que propone casa47');
assert.ok(isVolatileQuery('¿Hay retrasos de Renfe hoy?'));
assert.equal(isVolatileQuery('¿Qué propone CASA47?'), false);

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

// Espera microtarea del upsert en memoria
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

console.log('response-cache: ok');
