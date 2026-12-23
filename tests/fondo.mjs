import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../public/fondo.js';
import '../public/proposals.js';
const {crece,banca}=globalThis.EspanaFondo,leer=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('las cuentas crecen con interés compuesto',()=>{
 assert.equal(Math.round(crece(1000,0,18,.03).total),1702);
 assert.equal(crece(1000,20,18,0).total,5320);
 assert.ok(Math.abs(crece(0,60,40,.03).total-55031)<5);
});
test('el reparto del impuesto cuadra siempre',()=>{
 for(let p=0;p<=60;p+=5){const r=banca(p/100);assert.ok(Math.abs(r.casas+r.futuro+r.vida-1423e6)<1);assert.ok(r.vida>=0)}
 assert.equal(banca(0).viviendas,0);
});
test('la página avisa de que es una propuesta y cita sus fuentes',()=>{
 const html=leer('fondo-soberano.html');
 assert.match(html,/Es una propuesta\. Hoy no existe\./);assert.match(html,/ninguna rentabilidad está garantizada/);
 assert.match(html,/agenciatributaria\.gob\.es/);assert.match(leer('casa47.html'),/id="cambio"/);
});
test('el chat explica las cuentas y no confunde la SEPI real con la propuesta',()=>{
 const {retrieve}=globalThis.EspanaPropuestas,q=t=>retrieve([{role:'user',content:t}]);
 assert.equal(q('¿Qué es la Cuenta Futuro?').group,'soberano');assert.match(q('¿Qué es la Cuenta Vida?').text,/no se puede abrir/);
 assert.equal(q('Explícame el Fondo Soberano Nacional').group,'soberano');
 assert.notEqual(q('¿Qué es la SEPI?')?.group,'soberano');
 assert.match(q('¿Bajaría el impuesto a la banca a cambio de viviendas?').text,/tasador/);
});
