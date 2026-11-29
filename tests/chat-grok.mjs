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
const fallbackText=await fallback.text();
assert.match(fallbackText,/"type":"done"/);
assert.doesNotMatch(fallbackText,/tardado demasiado|información local disponible|Te muestro la información local/i);
assert.match(fallbackText,/Sigo buscando|fuentes oficiales|Vuelve a intentarlo/i);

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
assert.ok(intentIdx<deltaIdx,'el aviso de búsqueda debe llegar antes de la respuesta');
assert.ok(statusIdx<deltaIdx,'el estado debe llegar antes del texto');
assert.ok(reformaIdx>=0&&reformaIdx<deltaIdx);
assert.match(reformaText,/Renfe · retrasos/);

assert.equal(reformaLikely('¿Hay retrasos de Renfe hoy?'),true);
assert.equal(reformaLikely('Hola, ¿qué tal?'),false);
assert.ok(planReformaJobs('Autobús ALSA en Madrid').some(j=>j.path.includes('/alsa/')));
assert.ok(planReformaJobs('Estadísticas de población en Cataluña').some(j=>j.path.includes('/idescat/')));
console.log('Grok stream con propuestas, fallback y Reforma Digital verificados.');

// A failed indexed read enables real web search, with citations and no provider storage.
assert.equal(globalThis.EspanaPropuestas.retrieve([{role:'user',content:'Reforma Digital'}]),null);
let searched=false;
const webFetcher=async(url,{body}={})=>{
 if(!String(url).includes('api.x.ai'))return new Response('unavailable',{status:503});
 assert.equal(String(url),'https://api.x.ai/v1/responses');
 const payload=JSON.parse(body);assert.equal(payload.store,false);assert.equal(payload.tools[0].type,'web_search');searched=true;
 const events=[{type:'response.output_text.delta',delta:'Consulta el portal oficial.'},{type:'response.completed',response:{output:[{content:[{annotations:[{type:'url_citation',title:'AEAT',url:'https://sede.agenciatributaria.gob.es/'}]}]}]}}];
 return new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''));
};
const result=await handleChat(new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'¿Cómo puedo pedir cita en la sede AEAT?'}]})}),{XAI_API_KEY:'test-key'},webFetcher);
const output=await result.text();assert.ok(searched);assert.match(output,/Buscando en fuentes oficiales|Verificando fuentes|Preparando contexto/);assert.match(output,/sede.agenciatributaria.gob.es/);assert.match(output,/"type":"done"/);assert.match(output,/Preparando contexto|Buscando en fuentes oficiales/);

// Bono Cultural Joven: si no está en propuestas, debe forzar búsqueda web oficial en vivo.
let bonoSearched=false;
const bonoFetcher=async(url,{body}={})=>{
 if(!String(url).includes('api.x.ai'))return new Response('unavailable',{status:503});
 assert.equal(String(url),'https://api.x.ai/v1/responses');
 const payload=JSON.parse(body);
 assert.equal(payload.store,false);
 assert.equal(payload.tools[0].type,'web_search');
 bonoSearched=true;
 const events=[
  {type:'response.output_text.delta',delta:'## Bono Cultural Joven\n\nPuedes solicitarlo cuando se abra la convocatoria oficial, con identificación digital y dentro del plazo publicado.'},
  {type:'response.completed',response:{output:[{content:[{annotations:[{type:'url_citation',title:'Bono Cultural Joven',url:'https://bonoculturajoven.gob.es/'}]}]}]}}
 ];
 return new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''));
};
const bono=await handleChat(new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'¿Cómo solicitar el Bono Cultural Joven?'}]})}),{XAI_API_KEY:'test-key'},bonoFetcher);
const bonoOut=await bono.text();
assert.ok(bonoSearched);
assert.match(bonoOut,/bonoculturajoven\.gob\.es/);
assert.match(bonoOut,/solicitarlo|convocatoria oficial/i);
assert.doesNotMatch(bonoOut,/No puedo decirte cómo solicitar/i);
assert.match(bonoOut,/"type":"done"/);

// Trámite municipal similar: debe priorizar resolución práctica y búsqueda oficial.
let municipalSearched=false;
const municipalFetcher=async(url,{body}={})=>{
 if(!String(url).includes('api.x.ai'))return new Response('unavailable',{status:503});
 assert.equal(String(url),'https://api.x.ai/v1/responses');
 const payload=JSON.parse(body);
 assert.equal(payload.tools[0].type,'web_search');
 municipalSearched=true;
 const events=[
  {type:'response.output_text.delta',delta:'## Volante de padrón en Salamanca\n\n1. Entra en la ficha oficial del trámite.\n2. Inicia el acceso digital municipal y completa la solicitud.\n3. Revisa identificación y tipo de documento (volante/certificado).'},
  {type:'response.completed',response:{output:[{content:[{annotations:[{type:'url_citation',title:'Ayuntamiento de Salamanca',url:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=6269000900643688507633'}]}]}]}}
 ];
 return new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''));
};
const municipal=await handleChat(new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'¿Cómo pedir volante de padrón en Salamanca?'}]})}),{XAI_API_KEY:'test-key'},municipalFetcher);
const municipalOut=await municipal.text();
assert.ok(municipalSearched);
assert.match(municipalOut,/Volante de padr[oó]n en Salamanca/);
assert.match(municipalOut,/1\./);
assert.doesNotMatch(municipalOut,/No puedo decirte/i);
assert.match(municipalOut,/"type":"done"/);

// Búsqueda web sin response.completed: debe cerrar con done, no con «conexión perdida».
const incompleteFetcher=async(url,{body}={})=>{
 if(!String(url).includes('api.x.ai'))return new Response('unavailable',{status:503});
 assert.equal(String(url),'https://api.x.ai/v1/responses');
 const events=[{type:'response.output_text.delta',delta:'**Dato oficial vigente**\n\nCita previa en [citapreviadnie.es](https://www.citapreviadnie.es/).'}];
 return new Response(events.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''));
};
const incomplete=await handleChat(new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Renovar DNI'}]})}),{XAI_API_KEY:'test-key'},incompleteFetcher);
const incompleteOut=await incomplete.text();
assert.match(incompleteOut,/citapreviadnie/);
assert.match(incompleteOut,/"type":"done"/);
assert.doesNotMatch(incompleteOut,/perdido la conexión con Grok/);
assert.doesNotMatch(incompleteOut,/cerrado antes de confirmar todas las fuentes/);
assert.doesNotMatch(incompleteOut,/"type":"error"/);
assert.doesNotMatch(incompleteOut,/"type":"notice"/);

// Fallo de conexión: reintenta en vivo; NUNCA cierra con inventario local / «tardó demasiado».
let hangAttempts=0;
const hangFetcher=async(url)=>{
 if(!String(url).includes('api.x.ai'))return new Response('unavailable',{status:503});
 hangAttempts++;
 const err=new Error('timeout');err.name='TimeoutError';throw err;
};
const hung=await handleChat(new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Volante de padrón en Salamanca'}]})}),{XAI_API_KEY:'test-key'},hangFetcher);
const hungOut=await hung.text();
assert.ok(hangAttempts>=4,'debe reintentar Grok');
assert.match(hungOut,/"type":"done"/);
assert.doesNotMatch(hungOut,/"type":"error"/);
assert.doesNotMatch(hungOut,/tardado demasiado|información local disponible|Te muestro la información local/i);
assert.match(hungOut,/Sigo buscando|fuentes oficiales|Vuelve a (preguntar|intentarlo)/i);

const {callReformaMcp,REFORMA_SERVERS}=await import('../backend/reforma.mjs');
assert.equal(REFORMA_SERVERS.length,17);
assert.ok(planReformaJobs('preguntas parlamentarias sobre vivienda').some(j=>j.path==='/congreso/buscar_preguntas'));
const mcp=await callReformaMcp('congreso','tools/call',{name:'buscar_preguntas',arguments:{limite:1}},async(url,opt)=>{assert.equal(url,'https://reforma-digital.es/mcp/congreso');assert.equal(JSON.parse(opt.body).method,'tools/call');return new Response('event: message\ndata: '+JSON.stringify({jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'datos públicos'}]}})+'\n\n')});
assert.equal(mcp.content[0].text,'datos públicos');
await assert.rejects(()=>callReformaMcp('unknown','tools/call',{}));
