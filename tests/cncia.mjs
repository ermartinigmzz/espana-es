import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const paginas = ['','centro/','formacion/','fuerza/','plan/'];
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
   const [ruta,ancla] = destino.split('#');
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
 assert.match(await readFile('public/index.html','utf8'),/<a href="\/cncia"[^>]*>CNCIA<\/a><a href="proximamente\.html">/);
});
