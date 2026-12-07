import assert from 'node:assert/strict';
import {
 normalizeAttachments,
 mergePdfTextIntoContent,
 buildGrokInputMessages,
 attachmentSystemHint,
 ATTACH_LIMITS
} from '../backend/attachments.mjs';
import {handleChat} from '../backend/chat.mjs';

assert.equal(normalizeAttachments(undefined).ok,true);
assert.equal(normalizeAttachments([]).ok,true);
assert.equal(normalizeAttachments({}).ok,false);

const badType=normalizeAttachments([{kind:'exe',name:'x'}]);
assert.equal(badType.ok,false);

const tinyPng='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const imgOk=normalizeAttachments([{kind:'image',name:'dot.png',mime:'image/png',dataUrl:tinyPng}]);
assert.equal(imgOk.ok,true);
assert.equal(imgOk.attachments[0].kind,'image');

const pdfOk=normalizeAttachments([{kind:'pdf',name:'nota.pdf',text:'Requisitos del padrón en Salamanca.'}]);
assert.equal(pdfOk.ok,true);
const merged=mergePdfTextIntoContent('¿Qué necesito?',pdfOk.attachments);
assert.match(merged,/Documento PDF/);
assert.match(merged,/padrón/);
assert.match(merged,/¿Qué necesito?/);

const mapped=buildGrokInputMessages(
 [{role:'user',content:merged}],
 {attachments:imgOk.attachments,mode:'completions'}
);
assert.equal(mapped[0].role,'user');
assert.ok(Array.isArray(mapped[0].content));
assert.equal(mapped[0].content[0].type,'text');
assert.equal(mapped[0].content[1].type,'image_url');
assert.match(attachmentSystemHint(imgOk.attachments),/Adjuntos/);

const encoder=new TextEncoder();
function sse(chunks){
 return new ReadableStream({start(controller){
  for(const c of chunks)controller.enqueue(encoder.encode(`data: ${JSON.stringify({choices:[{delta:{content:c}}]})}\n\n`));
  controller.enqueue(encoder.encode('data: [DONE]\n\n'));
  controller.close();
 }});
}

let sawVision=false;
const visionFetcher=async(url,{body}={})=>{
 if(String(url).includes('api.x.ai')){
  assert.match(String(url),/chat\/completions/);
  const payload=JSON.parse(body);
  const user=payload.messages.find(m=>m.role==='user');
  assert.ok(Array.isArray(user.content));
  assert.ok(user.content.some(p=>p.type==='image_url'));
  sawVision=true;
  return new Response(sse(['Veo una imagen adjunta. ']),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 throw new Error('unexpected '+url);
};

const visionRes=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({
  messages:[{role:'user',content:'¿Qué hay en la foto?'}],
  attachments:[{kind:'image',name:'dot.png',mime:'image/png',dataUrl:tinyPng}]
 })
}),{XAI_API_KEY:'test-key'},visionFetcher);
assert.equal(visionRes.status,200);
const visionText=await visionRes.text();
assert.ok(sawVision);
assert.match(visionText,/Veo una imagen/);
assert.match(visionText,/"type":"done"/);

let sawPdf=false;
const pdfFetcher=async(url,{body}={})=>{
 if(String(url).includes('api.x.ai')){
  const payload=JSON.parse(body);
  const blob=JSON.stringify(payload);
  assert.match(blob,/padrón|padron/i);
  assert.match(blob,/Adjuntos del ciudadano|Documento PDF/i);
  sawPdf=true;
  // Con PDF y pregunta de trámite puede ir a responses; aceptamos ambos.
  return new Response(sse(['Según el PDF, ' ,'necesitas el modelo 0304.']),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 if(String(url).includes('reforma-digital.es')||String(url).includes('comovaespana')||String(url).includes('adonde-van')){
  return new Response(JSON.stringify({ok:true}),{status:200,headers:{'Content-Type':'application/json'}});
 }
 return new Response(sse(['ok']),{status:200,headers:{'Content-Type':'text/event-stream'}});
};

const pdfRes=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({
  messages:[{role:'user',content:'Resume el documento'}],
  attachments:[{kind:'pdf',name:'nota.pdf',text:'Para el padrón necesitas el modelo 0304 del Ayuntamiento.'}]
 })
}),{XAI_API_KEY:'test-key'},pdfFetcher);
assert.equal(pdfRes.status,200);
const pdfText=await pdfRes.text();
assert.ok(sawPdf);
assert.match(pdfText,/modelo 0304|PDF|documento/i);
assert.match(pdfText,/"type":"done"/);

const rejected=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({
  messages:[{role:'user',content:'hola'}],
  attachments:[{kind:'image',name:'x.bin',mime:'application/octet-stream',dataUrl:'data:application/octet-stream;base64,aaaa'}]
 })
}),{XAI_API_KEY:'test-key'},async()=>{throw new Error('should not call')});
assert.equal(rejected.status,400);

assert.ok(ATTACH_LIMITS.maxFiles===3);
console.log('chat-attachments: ok');
