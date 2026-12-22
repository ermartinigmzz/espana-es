import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const paginas = ['','nosotros/','cuaderno/'];
const leer = ruta => readFile('public/estudio/'+ruta,'utf8');
const archivo = ruta => ruta==='/' ? '/index.html' : /\.\w+$/.test(ruta) ? ruta : ruta.replace(/\/$/,'')+'/index.html';
test('cada página deja claro que no es un organismo público',async () => {
 for(const pagina of paginas) assert.match(await leer(pagina+'index.html'),/Este estudio no existe y no es un organismo público/);
});
test('los enlaces, las anclas y los recursos existen',async () => {
 for(const [,ruta] of (await leer('estudio.css')).matchAll(/url\((\/[^)]+)\)/g)) await access('public'+ruta);
 for(const pagina of paginas) {
  const html = await leer(pagina+'index.html');
  assert.doesNotMatch(html,/(?:href|src)="\.\.?\//);
  for(const [,destino] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
   const [ruta,ancla] = destino.replace(/\?[^#]*/,'').split('#');
   const texto = ruta ? await readFile('public'+archivo(ruta),'utf8') : html;
   if(ancla) assert.ok(texto.includes(`id="${ancla}"`),destino);
  }
 }
});
