import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const leer=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('las webs en creación avisan de que son propuestas y sus archivos existen',()=>{
 for(const web of ['casa47','epadron','helmantia']){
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
 for(const [,pieza] of html.matchAll(/data-ver="(\w+)"/g)){assert.ok(html.includes(`data-pieza="${pieza}"`),pieza);assert.ok(html.includes(`data-toca="${pieza}"`),pieza);};
});
test('el cuaderno habla de Helmantia, que lleva el logo de END',()=>{
 assert.match(leer('estudio/cuaderno/index.html'),/id="helmantia"/);assert.match(leer('helmantia/index.html'),/class="pie-end" href="\/estudio"/);
});
test('las publicaciones y los bandos de Santa Marta van marcados como ejemplos',()=>{
 const html=leer('santa-marta/index.html'),n=r=>(html.match(r)||[]).length;
 assert.equal(n(/class="sello"/g),n(/class="pieza /g)+n(/class="bando /g));
 assert.equal(n(/@AytoSantaMarta/g),4);assert.match(html,/class="bando b-bn"/);assert.ok(n(/santa-marta\/taller\//g)>=3);assert.match(html,/Bajada del Río/);assert.match(html,/#FBDC08/);
});
test('el taller marca siempre las piezas como ejemplo y no envía nada',()=>{
 const piezas=leer('santa-marta/taller/piezas.js'),taller=leer('santa-marta/taller/taller.js'),html=leer('santa-marta/taller/index.html');
 assert.equal(piezas.match(/^ .*sello\(ctx,/gm).length,4);assert.doesNotMatch(piezas+taller,/fetch\(/);assert.match(html,/No es la web del Ayuntamiento/);
 for(const formato of ['x','instagram','historia','bando','placa'])assert.ok(html.includes(`name="formato" value="${formato}"`),formato);
});
// Cada trabajo y cada nota aparecen una sola vez.
for(const [pagina,texto] of [['estudio/index.html','href="/santa-marta"'],['estudio/index.html','cuaderno#helmantia"'],['estudio/index.html','cuaderno#santa-marta"'],['estudio/cuaderno/index.html','id="santa-marta"'],['estudio/cuaderno/index.html','id="helmantia"'],['estudio/index.html','href="/nuevaera"'],['estudio/index.html','cuaderno#nueva-era"'],['estudio/cuaderno/index.html','id="nueva-era"'],['estudio/index.html','href="/helmantia"']])assert.equal(leer(pagina).split(texto).length,2,`${pagina}: ${texto}`);
// Los dibujos de fiestas están en la página, en el taller y en su carpeta.
for(const [dibujo,archivo] of [['ciguena','ciguena-san-blas'],['santa-marta','santa-marta-patrona'],['campamento','campamento'],['farola','farola-santa-marta']]){assert.ok(leer('santa-marta/index.html').includes(`${archivo}.svg`));assert.ok(leer('santa-marta/taller/index.html').includes(`<option value="${dibujo}">`));assert.match(leer(`santa-marta/assets/${archivo}.svg`),/#0071BC/);}
test('cada dibujo de Santa Marta se descarga en SVG y en PNG transparente',()=>{
 const html=leer('santa-marta/index.html'),svg=[...html.matchAll(/assets\/([\w-]+)\.svg[^"]*" download/g)].map(m=>m[1]);
 assert.ok(svg.length>=10);
 for(const n of svg){
  assert.ok(html.includes(`/santa-marta/assets/png/${n}.png" download`),n);
  const png=readFileSync(new URL(`../public/santa-marta/assets/png/${n}.png`,import.meta.url));
  assert.ok(png[25]===6||png.includes('tRNS'),`${n} sin transparencia`);
 }
});
test('ePadrón cuenta lo que ya existe y enlaza la propuesta',()=>{
 const html=leer('epadron/index.html');
 assert.match(html,/href="\/epadron\.html"/);assert.match(html,/baja en el anterior ya es automática/);assert.match(html,/No existe todavía/);
 for(const [,n] of html.matchAll(/type="checkbox" name="(\w+)"/g))assert.ok(html.includes(`data-de="${n}"`),n);
 for(const f of ['index.html','epadron.html'])assert.match(leer(f),/href="\/epadron"/,f);
});
test('las aves del Arte Emboscado citan a su autora y están en el taller',()=>{
 const html=leer('santa-marta/index.html'),taller=leer('santa-marta/taller/index.html'),piezas=leer('santa-marta/taller/piezas.js');
 assert.match(html,/esculturas de Coral Corona/);
 for(const f of ['pajaro-carpintero','bandada','martin-pescador'])for(const ruta of [`${f}.svg`,`png/${f}.png`])assert.ok(existsSync(new URL('../public/santa-marta/assets/'+ruta,import.meta.url)),ruta);
 for(const [,d] of taller.matchAll(/<option value="([\w-]+)"/g))if(d!=='bandera')assert.match(piezas,new RegExp(`\\n '?${d}'?:\\{ancho|[{,]'?${d}'?:\\[\\d`),d);
});
test('cada icono de Santa Marta tiene su versión grande, compacta y en PNG',()=>{
 const nombres=[...new Set([...leer('santa-marta/index.html').matchAll(/iconos\/([\w-]+)\.svg" download/g)].map(m=>m[1]))];assert.equal(nombres.length,10);
 for(const n of nombres)for(const r of [`${n}.svg`,`compactos/${n}.svg`,`png/${n}.png`])assert.ok(existsSync(new URL('../public/santa-marta/assets/iconos/'+r,import.meta.url)),r);
});
test('Nueva era es una página de pruebas: fuera de buscadores y del menú, y no se presenta como oficial',()=>{
 const html=leer('nuevaera/index.html');
 assert.match(html,/noindex,nofollow/);assert.match(html,/No es una web oficial ni un encargo del Gobierno/);assert.match(html,/Ningún Gobierno ni partido la ha encargado/);
 assert.match(html,/Perfil de ejemplo\. No es la cuenta oficial/);assert.equal((html.match(/<option value=/g)||[]).length,22);assert.equal((html.match(/<li><span class="av/g)||[]).length,22);
 // La comparativa que se descarga lleva dentro el aviso, porque circula sin la página.
 assert.match(html,/<div class="crea" id="comparativa" hidden>/);assert.match(leer("nuevaera/nuevaera.js"),/Propuesta de España\.es\. No es una imagen oficial\./);
 assert.equal((html.match(/data-largo="Embajada de España en /g)||[]).length,24);assert.equal((html.match(/data-largo="Consulado General de España en /g)||[]).length,24);
 assert.doesNotMatch(html,/href="[^"]*escudo[^"]*" download/);// el escudo oficial no se descarga
 assert.doesNotMatch(leer('sitemap.xml'),/nuevaera/);assert.doesNotMatch(leer('index.html'),/nuevaera/);
 for(const [,ruta] of html.matchAll(/(?:src|href)="(\/[\w./-]+\.\w+)/g))assert.ok(existsSync(new URL('../public'+ruta,import.meta.url)),ruta);
});
