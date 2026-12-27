import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {comprobar} from '../public/cncia/empleo.js';
const paginas = ['','centro/','formacion/','empleo/','fuerza/','plan/'];
const archivo = ruta => ruta==='/' ? '/index.html' : /\.\w+$/.test(ruta) ? ruta : ruta.replace(/\/$/,'')+'/index.html';
const leer = pagina => readFile('public/cncia/'+pagina+'index.html','utf8');
test('cada página avisa de que el CNCIA no existe y remite al 017',async () => {
 for(const pagina of paginas) { const html = await leer(pagina); assert.match(html,/El CNCIA no existe y no es un organismo público/); assert.match(html,/href="tel:017"/); }
});
test('los enlaces, las anclas y los recursos existen',async () => {
 for(const [,ruta] of (await readFile('public/cncia/cncia.css','utf8')).matchAll(/url\((\/[^)]+)\)/g)) await access('public'+ruta);
 for(const pagina of paginas) {
  const html = await leer(pagina);
  assert.doesNotMatch(html,/utm_source/);
  for(const [,destino] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
   const [ruta,ancla] = destino.replace(/#pregunta=.*/,'').split('#');
   const texto = ruta ? await readFile('public'+archivo(ruta),'utf8') : html;
   if(ancla) assert.ok(texto.includes(`id="${ancla}"`),destino);
  }
 }
});
test('las partidas del presupuesto suman lo que dice el titular',async () => {
 const partidas = [...(await leer('plan/')).matchAll(/<i style="[^"]*"><\/i><span>(\d+)<\/span>/g)].map(m => Number(m[1]));
 assert.equal(partidas.length,8); assert.equal(partidas.reduce((a,b) => a+b),500);
});
test('el menú de España.es enlaza el CNCIA antes de Próximamente',async () => {
 assert.match(await readFile('public/index.html','utf8'),/<a href="\/cncia"[^>]*>CNCIA<small>[^<]+<\/small><\/a><a href="\/casa47">CASA47<small>[^<]+<\/small><\/a><a href="\/epadron">ePadrón<small>[^<]+<\/small><\/a><a href="\/helmantia">Helmantia<small>[^<]+<\/small><\/a><a href="proximamente\.html"[^>]*>/);
});
test('el comprobador aplica los tres años, o cinco con discapacidad',() => {
 const hoy=new Date('2026-12-22T12:00:00Z'),base={estudios:'superior',mes:6,anio:2026};
 assert.equal(comprobar(base,hoy).tipo,'puesto'); assert.match(comprobar(base,hoy).texto,/junio de 2029/);
 assert.equal(comprobar({...base,prefiere:'estudiar'},hoy).tipo,'beca');
 assert.equal(comprobar({...base,mes:12,anio:2023},hoy).tipo,'puesto'); assert.equal(comprobar({...base,mes:11,anio:2023},hoy).tipo,'fuera');
 assert.equal(comprobar({...base,mes:11,anio:2023,discapacidad:true},hoy).tipo,'puesto');
 assert.equal(comprobar({...base,anio:2027},hoy).tipo,'espera'); assert.equal(comprobar({...base,estudios:'x'},hoy),null);
});
await import('../public/proposals.js');
const {handleChat} = await import('../backend/chat.mjs');
const preguntar = q => globalThis.EspanaPropuestas.retrieve([{role:'user',content:q}]);
test('el chat conoce el CNCIA y el END sin colarlos en otras preguntas',() => {
 assert.ok(preguntar('¿Qué becas propone el CNCIA?').sources.some(s => s.url==='/cncia/empleo#comparar'));
 assert.match(preguntar('¿Qué es el CNCIA?').text,/no existe/); assert.equal(preguntar('¿Qué es END?').group,'end');
 assert.equal(preguntar('¿Qué becas hay para la universidad?'),null); assert.equal(preguntar('alquiler joven').group,'casa47');
 assert.equal(preguntar('Acabo de terminar ASIR, ¿qué becas hay de informática?').complementa,true);
});
test('las becas reales se buscan en fuentes oficiales y la propuesta va al final',async () => {
 const llamar = async q => { let destino='',cuerpo='';
  await handleChat(new Request('https://espana-es.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{XAI_API_KEY:'prueba'},async (url,o) => { if(!/api\.x\.ai/.test(String(url))) return new Response('',{status:404}); destino||=String(url); cuerpo||=o.body; return new Response('',{status:500}); }).then(r => r.text());
  return {destino,cuerpo}; };
 const real = await llamar('Acabo de terminar ASIR, ¿qué becas hay de informática?');
 assert.match(real.cuerpo,/Responde primero con becas, contratos y ayudas vigentes/); assert.match(real.destino,/responses/);
 const propuesta = await llamar('¿Qué es el CNCIA?');
 assert.match(propuesta.cuerpo,/CNCIA no existe/); assert.match(propuesta.destino,/completions/);
});
