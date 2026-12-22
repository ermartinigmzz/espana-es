import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
const html = await readFile('public/diseno/index.html','utf8');
test('deja claro que no es un organismo público',() => {
 assert.match(html,/Este instituto no existe y no es un organismo público/);
});
test('los destinos internos y los recursos existen',async () => {
 for(const [,id] of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`),id);
 const css = await readFile('public/diseno/diseno.css','utf8');
 const rutas = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g),...css.matchAll(/url\((\/[^)]+)\)/g)].map(m => m[1]);
 for(const ruta of rutas) await access('public'+(ruta==='/' ? '/index.html' : /\.\w+$/.test(ruta) ? ruta : ruta.replace(/\/$/,'')+'/index.html'));
 assert.doesNotMatch(html,/(?:href|src)="\.\.?\//);
});
