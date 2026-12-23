import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handleBrechas,interpretarPregunta,preguntaDeBrechas} from '../backend/brechas.mjs';
import '../public/proposals.js';
import {handleChat} from '../backend/chat.mjs';
const aviso=(company,dataSummary='DNI y contacto',mas={})=>({url:'https://brechas.es/brecha/'+encodeURIComponent(company)+'/',company,notifiedOn:'2026-12-20',risk:'high',dataSummary,scopePending:false,whatHappened:'Suceso.',advice:'Consejo.',response:'dpo@ejemplo.es',sources:[],...mas});
const aepd={evolucion:{notificaciones:{mensual:[{periodo:'2025-12',valor:9},{periodo:'2026-01',valor:2},{periodo:'2026-02',valor:3}],anual:[{periodo:'2025',valor:100}]}}};
const falso=(porFiltro,llamadas=[])=>async(url,opciones)=>{
 if(url.endsWith('.json'))return Response.json(aepd);
 const {arguments:filtro}=JSON.parse(opciones.body).params;llamadas.push(filtro);
 return Response.json({result:{structuredContent:{notices:porFiltro(filtro),nextOffset:null}}});
};
const pedir=async(ruta,fetcher)=>{const r=await handleBrechas(new Request('https://espana-es.test/api/brechas'+ruta),{},fetcher);return {estado:r.status,...await r.json()}};
test('si brechas.es falla, se dice y no se inventa nada',async()=>{
 const r=await pedir('',async()=>{throw new Error('sin red')});assert.equal(r.estado,503);assert.ok(r.error);assert.equal(r.avisos,undefined);
});
test('devuelve los avisos, sitúa en el mapa solo lo que sabe dónde está y suma los meses de la AEPD',async()=>{
 const r=await pedir('',falso(f=>f.company==='Ayuntamiento'?[aviso('Ayuntamiento de Murcia'),aviso('Ayuntamiento de La Laguna'),aviso('Ayuntamiento de Ningún Sitio')]:f.company?[]:[aviso('Mapfre'),aviso('Mala',undefined,{url:'https://otra.web/'})]));
 assert.deepEqual(r.avisos.map(a=>a.empresa),['Mapfre']);
 assert.equal(JSON.stringify(r).includes('dpo@'),false);
 assert.deepEqual(r.mapa.map(m=>m.empresa),['Ayuntamiento de Murcia','Ayuntamiento de La Laguna']);
 for(const {x,y} of r.mapa)assert.ok(x>0&&x<1000&&y>0&&y<960);
 assert.deepEqual(r.aepd,{hasta:'2026-02',total:5,ano:2025,anterior:100});
});
test('entiende preguntas normales',()=>{
 const p=t=>interpretarPregunta(t,'2026-12-22');
 assert.equal(p('¿Han hackeado a Mapfre?').empresa,'Mapfre');
 assert.equal(p('ayuntamientos atacados este año').empresa,'Ayuntamiento');
 assert.equal(p('ayuntamientos atacados este año').filtro.dateFrom,'2026-01-01');
 assert.equal(p('¿Han robado datos del Ayuntamiento de El Ejido?').empresa,'Ayuntamiento de El Ejido');
 assert.deepEqual(p('¿Qué ha pasado hoy?').filtro,{dateFrom:'2026-12-22',dateTo:'2026-12-22'});
 assert.equal(p('¿Dónde se han filtrado tarjetas?').tema.nombre,'tarjetas');
 assert.equal(p('¿Han atacado a mi banco?').sector,'banca');
 assert.equal(p('hola').empresa,'');
});
test('al preguntar por un dato no cuela fichas que solo lo mencionan',async()=>{
 const r=await pedir('?pregunta='+encodeURIComponent('contraseñas de 2024'),falso(()=>[aviso('Una','DNI y dirección'),aviso('Otra','Correo y contraseñas'),aviso('Tienda','Tarjeta de fidelización')]));
 assert.deepEqual(r.avisos.map(a=>a.empresa),['Otra']);
});
test('no encontrar nada no se presenta como garantía',async()=>{
 const r=await pedir('?pregunta=Inventada',falso(()=>[]));assert.match(r.frase,/no garantiza/);
});
test('la página cita la fuente y no pinta HTML ajeno',async()=>{
 assert.match(await readFile('public/cncia/index.html','utf8'),/href="https:\/\/brechas\.es\/"/);
 assert.doesNotMatch(await readFile('public/cncia/brechas.js','utf8'),/innerHTML|insertAdjacentHTML/);
});

const hablar=(...textos)=>textos.map(content=>({role:'user',content})).flatMap((m,i,l)=>i<l.length-1?[m,{role:'assistant',content:'Vale.'}]:[m]);
test('el chat distingue las brechas de otras preguntas',()=>{
 for(const q of ['¿Han hackeado a Mapfre?','¿Se han filtrado datos de Renfe?','¿Qué brechas de datos hay hoy?','Me han robado los datos de la tarjeta','ayuntamientos atacados este año','¿Dónde se han filtrado tarjetas?'])assert.equal(preguntaDeBrechas(hablar(q)),q,q);
 for(const q of ['¿Cómo renuevo el DNI?','¿Cuál es la brecha salarial?','Me han robado el DNI, ¿cómo pido otro?','¿Qué propone CASA47?','datos del paro'])assert.equal(preguntaDeBrechas(hablar(q)),null,q);
 assert.equal(preguntaDeBrechas(hablar('¿Han hackeado a Mapfre?','¿Y Renfe?')),'Renfe?');
 assert.equal(preguntaDeBrechas(hablar('¿Cómo renuevo el DNI?','¿Y el pasaporte?')),null);
});
const chat=(env,fetcher,...textos)=>handleChat(new Request('https://espana-es.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hablar(...textos)})}),env,fetcher).then(r=>r.text()).then(t=>t.trim().split('\n').map(l=>JSON.parse(l)));
test('el chat pasa los avisos al modelo, sin búsqueda web ni caché, y enlaza la ficha',async()=>{
 let sistema='';const urls=[];
 const eventos=await chat({XAI_API_KEY:'prueba'},async(url,o)=>{
  urls.push(String(url));
  if(String(url).startsWith('https://brechas.es/'))return falso(f=>f.company==='Mapfre'?[aviso('Mapfre')]:[])(url,o);
  assert.match(String(url),/chat\/completions/);sistema=JSON.parse(o.body).messages[0].content;
  return new Response('data: '+JSON.stringify({choices:[{delta:{content:'Sí, hay un aviso.'},finish_reason:'stop'}]})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
 },'¿Han hackeado a Mapfre?');
 assert.match(sistema,/Mapfre \| aviso del 2026-12-20/);assert.doesNotMatch(sistema,/dpo@/);
 assert.ok(eventos.findLast(e=>e.type==='sources').sources.some(s=>s.url==='https://brechas.es/brecha/Mapfre/'));
 assert.equal(eventos.at(-1).type,'done');assert.equal(urls.some(u=>u.includes('supabase')),false);
});
test('sin modelo, el chat responde igualmente con los avisos',async()=>{
 const eventos=await chat({},falso(()=>[aviso('Occident')]),'¿Han hackeado a Occident?');
 assert.match(eventos.find(e=>e.type==='delta').text,/Occident.*20 de diciembre de 2026/);
});
test('si brechas.es no atiende al servidor, la consulta pasa al navegador',async()=>{
 const bloqueado=async()=>new Response('',{status:403});
 const nuevo=await import('../backend/brechas.mjs?sin-memoria');
 const r=await nuevo.handleBrechas(new Request('https://espana-es.test/api/brechas'),{},bloqueado);
 assert.equal(r.status,503);assert.equal((await r.json()).motivo,'HTTP 403');
 for(const env of [{},{XAI_API_KEY:'prueba'}]){
  const eventos=await chat(env,bloqueado,'¿Han hackeado a Iberdrola?');
  assert.deepEqual(eventos.find(e=>e.type==='brechas-directo'),{type:'brechas-directo',pregunta:'¿Han hackeado a Iberdrola?'});assert.equal(eventos.at(-1).type,'done');
 }
 const directo=await import('../public/cncia/brechas-directo.js');
 const eventos=await directo.eventosDeBrechas('¿Han hackeado a Iberdrola?',falso(()=>[aviso('Iberdrola')]));
 assert.match(eventos.find(e=>e.type==='delta').text,/Iberdrola/);
});
