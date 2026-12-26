import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {estadoHito,siguienteHito,cuentaAtras,estaAlDia,esValido} from '../public/moncloa/traspaso-modelo.js';
import {gabinete} from '../public/moncloa/gabinete.js';
import {noticias} from '../public/moncloa/noticias.js';
import {events} from '../public/moncloa/archivo.js';
const datos=JSON.parse(await readFile('public/moncloa/traspaso.json','utf8'));
const t=s=>Date.parse(s);
const cita={titulo:'x',detalle:'',fecha:'2026-12-22T18:30:00+01:00',hecho:false};

test('un hito pasado no se da por hecho sin confirmarlo',()=>{
 assert.equal(estadoHito(cita,t('2026-12-21T12:00:00+01:00')),'proximo');
 assert.equal(estadoHito(cita,t('2026-12-22T00:10:00+01:00')),'hoy');
 assert.equal(estadoHito(cita,t('2026-12-22T18:30:00+01:00')),'por-confirmar');
 assert.equal(estadoHito({...cita,hecho:true},t('2026-12-23T00:00:00Z')),'hecho');
 assert.equal(estadoHito({...cita,fecha:null},t('2026-12-23T00:00:00Z')),'sin-fecha');
 assert.equal(estadoHito({...cita,fecha:'2026-12-24'},t('2026-12-24T22:00:00+01:00')),'hoy');
 assert.equal(estadoHito({...cita,fecha:'2026-12-24'},t('2026-12-25T01:00:00+01:00')),'por-confirmar');
});
test('el siguiente paso avanza hasta los que no tienen fecha',()=>{
 assert.equal(siguienteHito([{...cita,id:'cita'},...datos.hitos],t('2026-12-22T15:00:00+01:00')).id,'cita');
 assert.equal(siguienteHito(datos.hitos,t('2026-12-27T19:00:00+01:00')).id,'consultas');
 assert.equal(siguienteHito(datos.hitos,t('2026-12-29T12:00:00+01:00')).id,'investidura');
});
test('cuenta atrás y caducidad del seguimiento',()=>{
 assert.deepEqual(cuentaAtras(cita,t('2026-12-21T17:29:58+01:00')),{dias:1,horas:1,minutos:0,segundos:2});
 assert.equal(cuentaAtras(cita,t(cita.fecha)),null);
 assert.equal(cuentaAtras({...cita,fecha:null},0),null);
 assert.equal(estaAlDia('2026-12-20T10:00:00Z',t('2026-12-23T10:00:00Z')),false);
});
test('los datos publicados son válidos',()=>{
 assert.ok(esValido(datos));
 assert.ok(!esValido({}));
 for(const [dia,actos] of Object.entries(events)){assert.match(dia,/^\d{4}-\d\d-\d\d$/);for(const [hora,,titulo] of actos){assert.match(hora,/^(\d\d:\d\d)?$/);assert.ok(titulo);}}
});
test('cada noticia enlazada tiene su página y una fuente oficial',async()=>{
 const html=await readFile('public/moncloa/index.html','utf8');
 const enlazadas=[...html.matchAll(/data-noticia="([\w-]+)"/g)].map(m=>m[1]);
 assert.deepEqual([...enlazadas].sort(),Object.keys(noticias).sort());
 for(const [id,n] of Object.entries(noticias)){
  assert.ok(html.includes('>'+n.titulo+'</a>'),id);
  assert.match(n.fecha,/^\d{4}-\d\d-\d\d$/);
  assert.ok(n.cuerpo.length && n.fuentes.length,id);
  for(const [,url] of n.fuentes) assert.match(url,/^https:\/\/www\.(lamoncloa|inclusion)\.gob\.es\//);
 }
 assert.equal(gabinete.length,22);
 for(const m of gabinete) assert.match(m.bio,/^https:\/\/www\.lamoncloa\.gob\.es\/[^:]+$/,m.name);
});
test('el aviso de prototipo y los destinos internos existen',async()=>{
 const html=await readFile('public/moncloa/index.html','utf8');
 assert.match(html,/Prototipo no oficial/);
 for(const [,id] of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(html.includes(`id="${id}"`),id);
});
test('la página carga igual con y sin barra final en la dirección',async()=>{
 const html=await readFile('public/moncloa/index.html','utf8');
 assert.doesNotMatch(html,/(?:href|src)="\.\//);
 for(const archivo of ['moncloa','noticias','gabinete','redes','traspaso']){
  const js=await readFile(`public/moncloa/${archivo}.js`,'utf8');
  assert.doesNotMatch(js.replace(/^import .*$/gm,''),/['"]\.\//,archivo);
 }
});
