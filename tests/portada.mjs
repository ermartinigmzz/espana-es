import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
const leer=ruta=>readFileSync(new URL('../public/'+ruta,import.meta.url),'utf8');

test('las páginas de privacidad cuentan que las preguntas van a una IA y pueden guardarse',()=>{
 for(const pagina of ['index.html','privacidad.html','politica-privacidad.html','preguntas-frecuentes.html'])
  assert.doesNotMatch(leer(pagina),/no se envían a un servicio de IA|buscador (de propuestas )?funciona en tu navegador|se procesan localmente\. Solo/i,pagina);
 assert.match(leer('privacidad.html'),/xAI/);
 assert.match(leer('politica-privacidad.html'),/puede guardar el texto de tu pregunta/);
});

test('la portada ofrece trámites reales con su web oficial',()=>{
 const html=leer('index.html'),bloque=html.slice(html.indexOf('id="tramites"'),html.indexOf('class="features"'));
 assert.equal((bloque.match(/<article/g)||[]).length,4);
 assert.equal((bloque.match(/data-ask="[^"]+"/g)||[]).length,4);
 for(const [,url] of bloque.matchAll(/href="([^"]+)"/g)) assert.match(new URL(url).hostname,/(^|\.)(gob\.es|citapreviadnie\.es)$/);
});

test('existen las fotos del carrusel',()=>{
 const fotos=leer('app.js').match(/assets\/carousel\/[\w-]+\.webp/g);
 assert.equal(fotos.length,5);
 for(const foto of fotos) assert.ok(existsSync(new URL('../public/'+foto,import.meta.url)),foto);
});
