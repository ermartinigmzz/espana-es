import test from 'node:test';
import assert from 'node:assert/strict';
import {handleChat,buildQueryProfile,tokenizeSpanishIntent} from '../backend/chat.mjs';
import {upsertCachedResponse,clearMemoryCache} from '../backend/response-cache.mjs';

test('normaliza intención equivalente para renovar DNI',()=>{
 const a=buildQueryProfile('¿Cómo renuevo el DNI?');
 const b=buildQueryProfile('Renovar DNI');
 assert.equal(a.intent.dniRenewal,true);
 assert.equal(b.intent.dniRenewal,true);
 assert.deepEqual(tokenizeSpanishIntent('¿Cómo renuevo el DNI?'),['renovacion','dni']);
});

test('volante de Salamanca no se confunde con el alta',()=>{
 const volante=buildQueryProfile('¿Cómo obtengo un volante de empadronamiento de Salamanca?');
 const certificado=buildQueryProfile('Certificado de empadronamiento Salamanca');
 assert.equal(volante.intent.volanteSalamanca,true);
 assert.equal(volante.intent.altaPadronSalamanca,false);
 assert.equal(certificado.intent.volanteSalamanca,true);
 assert.equal(certificado.intent.altaPadronSalamanca,false);
});

test('alta/procedimiento de empadronamiento en Salamanca no es volante',()=>{
 const alta=buildQueryProfile('El alta en el padrón no es el volante. Busco el procedimiento de empadronamiento del Ayuntamiento de Salamanca.');
 const generico=buildQueryProfile('Padrón de Salamanca');
 const tramites=buildQueryProfile('trámites de empadronamiento en Salamanca');
 for(const profile of [alta,generico,tramites]){
  assert.equal(profile.intent.altaPadronSalamanca,true,profile.normalized);
  assert.equal(profile.intent.volanteSalamanca,false,profile.normalized);
 }
});

test('reutiliza caché por equivalencia de consulta',async()=>{
 clearMemoryCache();
 const env={ESPANA_CACHE_ALLOW_MEMORY:'1',XAI_API_KEY:'test-key'};
 const cachedAnswer='Para renovar el DNI, solicita cita previa en citapreviadnie.es y lleva foto reciente, DNI anterior y pago de tasa. Esta guía es orientativa y debes confirmar requisitos vigentes en la sede oficial.';
 await upsertCachedResponse(env,{
  question:'Renovar DNI',
  response:cachedAnswer,
  sources:[{title:'DNI',url:'https://www.citapreviadnie.es/'}],
  intent:'Consulta de renovación DNI'
 });
 const response=await handleChat(new Request('https://example.test/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'¿Cómo renuevo el DNI?'}]})
 }),env,async()=>{throw new Error('No debe llamar a Grok cuando hay equivalencia en caché')});
 const out=await response.text();
 assert.match(out,/"type":"cache","hit":true/);
 assert.match(out,/"from":"equivalence"/);
 assert.match(out,/citapreviadnie\.es/);
});
