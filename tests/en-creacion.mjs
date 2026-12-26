import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const leer=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('las webs en creación avisan de que son propuestas y sus archivos existen',()=>{
 for(const web of ['casa47','helmantia']){
  const html=leer(web+'/index.html');
  assert.match(html,/Propuesta independiente de España\.es/);assert.match(html,/en creación|en obras/);
  for(const [,ruta] of html.matchAll(/(?:src|href)="(\/[\w./-]+\.\w+)/g))assert.ok(existsSync(new URL('../public'+ruta,import.meta.url)),ruta);
 }
});
test('CASA47 tiene 47 ventanas y conserva la propuesta',()=>{
 assert.equal(leer('casa47/index.html').match(/data-v /g).length,47);
 assert.match(leer('casa47/index.html'),/href="\/casa47\.html"/);
 assert.match(leer('casa47.html'),/data-measures="casa47"/);
});
test('el cuaderno de END habla del CNCIA',()=>{
 assert.match(leer('estudio/cuaderno/index.html'),/id="cncia"/);assert.match(leer('estudio/index.html'),/cuaderno#cncia/);
});
test('Helmantia sustituye a su nombre en clave y el chat la explica',async()=>{
 for(const f of ['index.html','helmantia/index.html','sitemap.xml'])assert.doesNotMatch(leer(f),/charri/i,f);
 await import('../public/proposals.js');const {retrieve}=globalThis.EspanaPropuestas,q=t=>retrieve([{role:'user',content:t}]);
 assert.match(q('¿Qué es Helmantia?').text,/no existe todavía/);
 assert.notEqual(q('Trámites del Ayuntamiento de Salamanca')?.group,'helmantia');
});
test('la propuesta de Santa Marta no se presenta como la web del Ayuntamiento',()=>{
 const html=leer('santa-marta/index.html');
 assert.match(html,/No es la web del Ayuntamiento ni un encargo suyo/);assert.match(html,/El escudo oficial no cambia/);
 for(const [,ruta] of html.matchAll(/(?:src|href)="(\/[\w./-]+\.\w+)/g))assert.ok(existsSync(new URL('../public'+ruta,import.meta.url)),ruta);
 for(const [,pieza] of html.matchAll(/data-ver="(\w+)"/g))assert.ok(html.includes(`data-pieza="${pieza}"`),pieza);
});
test('el cuaderno habla de Helmantia, que lleva el logo de END',()=>{
 assert.match(leer('estudio/cuaderno/index.html'),/id="helmantia"/);assert.match(leer('helmantia/index.html'),/class="pie-end" href="\/estudio"/);
});
test('las publicaciones y los bandos de Santa Marta van marcados como ejemplos',()=>{
 const html=leer('santa-marta/index.html'),n=r=>(html.match(r)||[]).length;
 assert.equal(n(/class="sello"/g),n(/class="pieza /g)+n(/class="bando /g));
 assert.equal(n(/@ejemplo/g),4);assert.match(html,/Bajada del Río/);assert.match(html,/#FBDC08/);
});
