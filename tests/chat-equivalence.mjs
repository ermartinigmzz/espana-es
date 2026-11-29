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

test('normaliza intención equivalente para volante de Salamanca',()=>{
 const a=buildQueryProfile('¿Cómo obtengo un volante de empadronamiento de Salamanca?');
 const b=buildQueryProfile('Padrón de Salamanca');
 assert.equal(a.intent.volanteSalamanca,true);
 assert.equal(b.intent.volanteSalamanca,true);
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

test('si Grok falla en renovar DNI, entrega fallback oficial sin bucle visible de reintentos',async()=>{
 clearMemoryCache();
 const env={XAI_API_KEY:'test-key'};
 const response=await handleChat(new Request('https://example.test/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'Renovar DNI'}]})
 }),env,async(url)=>{
  if(String(url).includes('api.x.ai')){
   const err=new Error('timeout');
   err.name='TimeoutError';
   throw err;
  }
  throw new Error('unexpected url');
 });
 const out=await response.text();
 assert.match(out,/citapreviadnie\.es/);
 assert.match(out,/Policía Nacional/i);
 assert.match(out,/"type":"done"/);
 assert.doesNotMatch(out,/intento \d\/\d/i);
 assert.doesNotMatch(out,/No he podido completar la búsqueda en vivo/i);
});

