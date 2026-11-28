import assert from 'node:assert/strict';
import '../public/proposals.js';
import {handleChat} from '../backend/chat.mjs';
import {REFORMA_STATUS,reformaLikely,planReformaJobs} from '../backend/reforma.mjs';

const encoder=new TextEncoder();
function sse(chunks){
 return new ReadableStream({start(controller){
  for(const c of chunks)controller.enqueue(encoder.encode(`data: ${JSON.stringify({choices:[{delta:{content:c}}]})}\n\n`));
  controller.enqueue(encoder.encode('data: [DONE]\n\n'));
  controller.close();
 }});
}

const fetcher=async(url,{body}={})=>{
 if(String(url).includes('api.x.ai')){
  const payload=JSON.parse(body);
  assert.equal(payload.model,'grok-4.7');
  assert.match(payload.messages[0].content,/España\.es/);
  assert.ok(payload.messages.some(m=>m.role==='user'));
  return new Response(sse(['Hola. ','Según el programa, ' ,'CASA47 propone VPO.']),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 if(String(url).includes('reforma-digital.es'))return new Response(JSON.stringify({ok:true,demo:true}),{status:200,headers:{'Content-Type':'application/json'}});
 throw new Error('unexpected url '+url);
};

const response=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'¿Qué propone CASA47?'}]})
}),{XAI_API_KEY:'test-key'},fetcher);

assert.equal(response.status,200);
const text=await response.text();
assert.match(text,/"type":"intent"/);
assert.match(text,/Voy a consultar/);
assert.match(text,/CASA47 · Propuesta/);
assert.match(text,/Según el programa/);
assert.match(text,/VPO/);
assert.match(text,/"type":"done"/);

const fallback=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'¿Qué propone CASA47?'}]})
}),{XAI_API_KEY:'test-key'},async()=>{throw new Error('net')});
assert.equal(fallback.status,200);
assert.match(await fallback.text(),/1 millón/);

let reformaCalls=0;
const reformaFetcher=async(url,{body}={})=>{
 if(String(url).includes('reforma-digital.es')){
  reformaCalls++;
  await new Promise(r=>setTimeout(r,20));
  return new Response(JSON.stringify({delays:[{train:'AVE',minutes:12}]}),{status:200,headers:{'Content-Type':'application/json'}});
 }
 if(String(url).includes('api.x.ai')){
  const payload=JSON.parse(body);
  assert.match(payload.messages[0].content,/Reforma Digital/);
  assert.match(payload.messages[0].content,/Retrasos Renfe/);
  return new Response(sse(['Según Reforma Digital, ','hay retrasos en AVE.']),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 throw new Error('unexpected url '+url);
};

const reformaResponse=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'¿Hay retrasos de Renfe hoy?'}]})
}),{XAI_API_KEY:'test-key'},reformaFetcher);

assert.equal(reformaResponse.status,200);
const reformaText=await reformaResponse.text();
const intentIdx=reformaText.indexOf('"type":"intent"');
const statusIdx=reformaText.indexOf('"type":"status"');
const reformaIdx=reformaText.indexOf('"type":"reforma"');
const deltaIdx=reformaText.indexOf('"type":"delta"');
assert.ok(intentIdx>=0,'debe emitir la frase de intención');
assert.ok(statusIdx>=0,'debe emitir el estado de carga de Reforma Digital');
assert.match(reformaText,/Obteniendo datos de Reforma Digital/);
assert.match(reformaText,/reforma-digital\.svg/);
assert.match(reformaText,/"type":"reforma"/);
assert.ok(reformaCalls>=1);
assert.ok(intentIdx<statusIdx,'la intención debe llegar antes del estado');
assert.ok(statusIdx<deltaIdx,'el estado debe llegar antes del texto');
assert.ok(reformaIdx>=0&&reformaIdx<deltaIdx);
assert.match(reformaText,/Renfe · retrasos/);

assert.equal(reformaLikely('¿Hay retrasos de Renfe hoy?'),true);
assert.equal(reformaLikely('Hola, ¿qué tal?'),false);
assert.ok(planReformaJobs('Autobús ALSA en Madrid').some(j=>j.path.includes('/alsa/')));
assert.ok(planReformaJobs('Estadísticas de población en Cataluña').some(j=>j.path.includes('/idescat/')));
console.log('Grok stream con propuestas, fallback y Reforma Digital verificados.');
