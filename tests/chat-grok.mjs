import assert from 'node:assert/strict';
import '../public/proposals.js';
import {handleChat} from '../backend/chat.mjs';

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
console.log('Grok stream con propuestas y fallback verificados.');
