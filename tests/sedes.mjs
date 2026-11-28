import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gatherSedesContext,parseSalamancaCatalog,matchInventory,loadInventory} from '../backend/sedes.mjs';
import {handleChat} from '../backend/chat.mjs';

const inventory=loadInventory();
assert.equal(inventory.complete,false);
assert.ok(Array.isArray(inventory.sources)&&inventory.sources.length>50);
assert.ok(inventory.salamanca_catalog_example.includes('CATALOGO'));
assert.ok(inventory.sources.some(s=>s.verification==='live_catalog_read_enabled'));
assert.ok(inventory.sources.some(s=>/oager/i.test(s.name)),'OAGER debe estar en el inventario');
assert.ok(inventory.sources.length>=162,'inventario completo de sedes (lista admin)');

const aeat=matchInventory('¿Cuál es la sede electrónica de la AEAT?',inventory);
assert.ok(aeat.some(s=>/aeat/i.test(s.name)),'AEAT debe coincidir por nombre');
assert.ok(aeat.every(s=>s.verification),'cada coincidencia conserva verification');

const sample=JSON.parse(readFileSync(new URL('../data/admin-sedes-sources.json',import.meta.url),'utf8'));
assert.equal(sample.version,inventory.version);

const fakeCatalog=`<!DOCTYPE html><html><body><script>
var dataset_CATSERV = [{"dboid":"1","code":"0100","name":"Volante de empadronamiento","descriptionExt":"<div>Solicitud de volante</div>","presential":true},{"dboid":"2","code":"0200","name":"Licencia de obras","descriptionExt":"<div>Obras menores</div>","presential":false}];
</script></body></html>`;
const parsed=parseSalamancaCatalog(fakeCatalog);
assert.equal(parsed.length,2);
assert.equal(parsed[0].name,'Volante de empadronamiento');

const catalogHtml=fakeCatalog;
const fetcher=async(url)=>{
 if(String(url).includes('aytosalamanca.gob.es'))return new Response(catalogHtml,{status:200,headers:{'Content-Type':'text/html'}});
 if(String(url).includes('api.x.ai')){
  return new Response(new ReadableStream({start(c){
   const enc=new TextEncoder();
   c.enqueue(enc.encode(`data: ${JSON.stringify({choices:[{delta:{content:'La sede de AEAT es la oficial.'}}]})}\n\n`));
   c.enqueue(enc.encode('data: [DONE]\n\n'));
   c.close();
  }}),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 throw new Error('unexpected '+url);
};

const ctx=await gatherSedesContext('trámites de empadronamiento en Salamanca',fetcher);
assert.ok(ctx,'debe devolver contexto para Salamanca');
assert.match(ctx.text,/Ayuntamiento de Salamanca|Catálogo/);
assert.match(ctx.text,/Volante de empadronamiento/);
assert.ok(ctx.sources.some(s=>/aytosalamanca\.gob\.es/.test(s.url)));

const aeatCtx=await gatherSedesContext('¿dónde está la sede AEAT?',fetcher);
assert.ok(aeatCtx);
assert.match(aeatCtx.text,/AEAT/);
assert.ok(aeatCtx.sources.some(s=>/agenciatributaria/.test(s.url)));

// Sin clave: simulador local usa inventario/catálogo.
const local=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'catálogo de trámites Salamanca empadronamiento'}]})
}),{},fetcher);
assert.equal(local.status,200);
const localText=await local.text();
assert.match(localText,/Volante de empadronamiento|inventario/i);
assert.match(localText,/"type":"sources"/);

// Con Grok: inyecta sedes en el system prompt.
const grok=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'sede AEAT'}]})
}),{XAI_API_KEY:'test-key'},async(url,{body}={})=>{
 if(String(url).includes('api.x.ai')){
  const payload=JSON.parse(body);
  assert.match(payload.messages[0].content,/AEAT|Sedes electrónicas/);
  return fetcher(url,{body});
 }
 return fetcher(url,{body});
});
assert.equal(grok.status,200);
assert.match(await grok.text(),/sede de AEAT|agenciatributaria|"type":"done"/);

const oagerCtx=await gatherSedesContext('impuestos y recaudación OAGER en Salamanca',fetcher);
assert.ok(oagerCtx);
assert.match(oagerCtx.text,/OAGER/);
assert.ok(oagerCtx.sources.some(s=>/oager\.com/i.test(s.url)));

const oagerGrok=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'pago IBI Salamanca OAGER'}]})
}),{XAI_API_KEY:'test-key'},async(url,{body}={})=>{
 if(String(url).includes('api.x.ai')){
  const payload=JSON.parse(body);
  assert.match(payload.messages[0].content,/OAGER|oager\.com/i);
  return new Response(new ReadableStream({start(c){
   const enc=new TextEncoder();
   c.enqueue(enc.encode(`data: ${JSON.stringify({choices:[{delta:{content:'Puedes gestionar el IBI en OAGER.'}}]})}\n\n`));
   c.enqueue(enc.encode('data: [DONE]\n\n'));
   c.close();
  }}),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 return fetcher(url,{body});
});
assert.equal(oagerGrok.status,200);
assert.match(await oagerGrok.text(),/OAGER|oager|"type":"done"/i);

console.log('Inventario, catálogo Salamanca, OAGER y chat de sedes verificados.');
