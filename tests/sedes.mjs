import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
 gatherSedesContext,parseSalamancaCatalog,parseStaCatalog,parseBarcelonaTramits,parseMadridTramites,
 matchInventory,loadInventory,isStaErrorPage,padronProcedureIntent,SALAMANCA_SERVICES
} from '../backend/sedes.mjs';
import {handleChat,buildQueryProfile} from '../backend/chat.mjs';

const inventory=loadInventory();
assert.equal(inventory.complete,false);
assert.ok(Array.isArray(inventory.sources)&&inventory.sources.length>50);
assert.ok(inventory.salamanca_catalog_example.includes('APP_CODE=STA'));
assert.ok(inventory.salamanca_catalog_example.includes('PAGE_CODE=CATALOGO'));
assert.ok(!/doEvent\/?$/.test(inventory.salamanca_catalog_example.split('?')[0]),'Salamanca no debe apuntar a doEvent sin query');
assert.ok(inventory.sources.some(s=>s.verification==='live_catalog_read_enabled'));
assert.ok(inventory.sources.filter(s=>s.verification==='live_catalog_read_enabled').length>=4,'Salamanca+Barcelona+Madrid+Tarragona');
assert.ok(inventory.sources.some(s=>/oager/i.test(s.name)),'OAGER debe estar en el inventario');
assert.ok(inventory.sources.some(s=>/Barcelona/i.test(s.name)&&s.verification==='live_catalog_read_enabled'));
assert.ok(inventory.sources.some(s=>/Madrid/i.test(s.name)&&s.verification==='live_catalog_read_enabled'));
assert.ok(inventory.sources.some(s=>/Tarragona/i.test(s.name)&&s.verification==='live_catalog_read_enabled'));
assert.ok(inventory.sources.length>=162,'inventario completo de sedes (lista admin)');

const aeat=matchInventory('¿Cuál es la sede electrónica de la AEAT?',inventory);
assert.ok(aeat.some(s=>/aeat/i.test(s.name)),'AEAT debe coincidir por nombre');
assert.ok(aeat.every(s=>s.verification),'cada coincidencia conserva verification');

const sample=JSON.parse(readFileSync(new URL('../data/admin-sedes-sources.json',import.meta.url),'utf8'));
assert.equal(sample.version,inventory.version);

const fakeCatalog=`<!DOCTYPE html><html><body><script>
var dataset_CATSERV = [{"dboid":"6269000905575977507633","code":"0302","name":"Alta en el Padrón Municipal de Habitantes","descriptionExt":"<div>Inscripción de personas en el Padrón</div>","presential":true},{"dboid":"6269000900643688507633","code":"0312","name":"Volante o/y certificado de empadronamiento","descriptionExt":"<div>Solicitud de volante</div>","presential":true},{"dboid":"2","code":"0200","name":"Licencia de obras","descriptionExt":"<div>Obras menores</div>","presential":false}];
</script></body></html>`;
const parsed=parseSalamancaCatalog(fakeCatalog);
assert.equal(parsed.length,3);
assert.equal(parseStaCatalog(fakeCatalog).length,3);
assert.equal(parsed[0].name,'Alta en el Padrón Municipal de Habitantes');
assert.equal(parsed[1].name,'Volante o/y certificado de empadronamiento');

assert.ok(isStaErrorPage('<div class="error">Faltan parámetros necesarios para procesar la petición.</div>'));
assert.equal(isStaErrorPage(fakeCatalog),false);

const bcnHtml=`<ul><li><a href="https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/tramit/20200001402" aria-label="En termini. Alta en el Padrón municipal"><span></span> Alta</a></li>
<li><a href="https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/tramit/20230001597" aria-label="Dentro de plazo. Certificado de empadronamiento">Cert</a></li>
<li><a href="https://seuelectronica.ajuntament.barcelona.cat/oficinavirtual/ca/tramit/99" aria-label="En termini. Licencia de terraza">Terraza</a></li></ul>`;
const bcn=parseBarcelonaTramits(bcnHtml);
assert.equal(bcn.length,3);
assert.ok(bcn.some(i=>/Padrón|empadronamiento/i.test(i.name)));

const madHtml=`<a href="/portal/site/tramites/menuitem.62876cb64654a55e2dbd7003a8a409a0/?vgnextoid=23ccdd9d6baed010VgnVCM2000000c205a0aRCRD&amp;vgnextchannel=d6e537c190180210VgnVCM100000c90da8c0RCRD" title="Padrón municipal. Solicitud de certificados de empadronamiento en línea">Padrón municipal. Solicitud…</a>
<a href="/portal/site/tramites/menuitem.62876cb64654a55e2dbd7003a8a409a0/?vgnextoid=abc" title="Multas de circulación">Multas…</a>`;
const mad=parseMadridTramites(madHtml);
assert.equal(mad.length,2);
assert.ok(mad[0].url.startsWith('https://sede.madrid.es/'));
assert.match(mad[0].name,/empadronamiento/i);

const catalogHtml=fakeCatalog;
const tgnHtml=`<!DOCTYPE html><html><body><script>
var dataset_CATSERV = [{"dboid":"6269","code":"X1","name":"Volant d'empadronament individual","descriptionExt":"<div>Volante</div>"},{"dboid":"6270","code":"X2","name":"Llicència d'obres","descriptionExt":"<div>Obres</div>"}];
</script></body></html>`;
const bcnPage=bcnHtml;
const madPage=madHtml;
const staError=`<!DOCTYPE html><div class="error">Faltan parámetros necesarios para procesar la petición.</div>`;

const fetcher=async(url,{method,body}={})=>{
 const u=String(url);
 if(u.includes('comovaespana.es')||u.includes('adonde-van-mis-impuestos')||u.includes('reforma-digital.es')){
  return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'{}'}]}}),{status:200,headers:{'Content-Type':'application/json'}});
 }
 if(u.includes('aytosalamanca.gob.es')&&u.includes('doEvent')&&!u.includes('APP_CODE=')){
  return new Response(staError,{status:400,headers:{'Content-Type':'text/html'}});
 }
 if(u.includes('aytosalamanca.gob.es'))return new Response(catalogHtml,{status:200,headers:{'Content-Type':'text/html'}});
 if(u.includes('seu.tarragona.cat'))return new Response(tgnHtml,{status:200,headers:{'Content-Type':'text/html'}});
 if(u.includes('ajuntament.barcelona.cat'))return new Response(bcnPage,{status:200,headers:{'Content-Type':'text/html'}});
 if(u.includes('sede.madrid.es')){
  if(method==='POST'||u.includes('text='))return new Response(madPage,{status:200,headers:{'Content-Type':'text/html'}});
  return new Response(madPage,{status:200,headers:{'Content-Type':'text/html'}});
 }
 if(u.includes('api.x.ai')){
  return new Response(new ReadableStream({start(c){
   const enc=new TextEncoder();
   c.enqueue(enc.encode(`data: ${JSON.stringify({choices:[{delta:{content:'La sede de AEAT es la oficial.'}}]})}\n\n`));
   c.enqueue(enc.encode('data: [DONE]\n\n'));
   c.close();
  }}),{status:200,headers:{'Content-Type':'text/event-stream'}});
 }
 throw new Error('unexpected '+url+(body?` body=${body}`:''));
};

const ctx=await gatherSedesContext('trámites de empadronamiento en Salamanca',fetcher);
assert.ok(ctx,'debe devolver contexto para Salamanca');
assert.match(ctx.text,/Ayuntamiento de Salamanca|Catálogo|Padrón/);
assert.match(ctx.text,/Alta en el Padrón Municipal de Habitantes/i);
assert.ok(!/Volantes? de empadronamiento · ficha oficial/i.test(ctx.text.split('### Catálogo')[0]),'alta no debe inyectar ficha de volante');
assert.ok(ctx.sources.some(s=>s.url===SALAMANCA_SERVICES.alta.infoUrl),'ficha canónica de alta');
assert.ok(!ctx.sources.some(s=>s.url===SALAMANCA_SERVICES.volante.startUrl),'no colar acceso digital de volante en alta');
assert.ok(ctx.sources.some(s=>/aytosalamanca\.gob\.es/.test(s.url)));
assert.ok(ctx.logos?.some(l=>/aytosalamanca\.gob\.es|ayuntamiento-salamanca/.test(l)),'logos de sede Salamanca');
assert.ok(!ctx.logos?.some(l=>/favicon\.svg|escudo-dorado/.test(l)),'sin sellos genéricos');
assert.equal(ctx.knownService,true);
assert.equal(ctx.liveRead,true,'alta debe leer catálogo STA en vivo');

const aeatCtx=await gatherSedesContext('¿dónde está la sede AEAT?',fetcher);
assert.ok(aeatCtx);
assert.match(aeatCtx.text,/AEAT/);
assert.ok(aeatCtx.sources.some(s=>/agenciatributaria/.test(s.url)));

const bcnCtx=await gatherSedesContext('trámites de empadronamiento en Barcelona',fetcher);
assert.ok(bcnCtx);
assert.match(bcnCtx.text,/Barcelona/);
assert.match(bcnCtx.text,/Padrón|empadronamiento/i);
assert.ok(bcnCtx.sources.some(s=>/barcelona\.cat|ajuntament\.barcelona/.test(s.url)));
assert.ok(bcnCtx.logos?.some(l=>/barcelona\.cat/.test(l)));

const madCtx=await gatherSedesContext('catálogo de trámites empadronamiento Madrid',fetcher);
assert.ok(madCtx);
assert.match(madCtx.text,/Madrid/);
assert.match(madCtx.text,/empadronamiento/i);
assert.ok(madCtx.sources.some(s=>/sede\.madrid\.es/.test(s.url)));
assert.ok(madCtx.logos?.some(l=>/madrid\.es/.test(l)));

const tgnCtx=await gatherSedesContext('trámites padrón Tarragona',fetcher);
assert.ok(tgnCtx);
assert.match(tgnCtx.text,/Tarragona/);
assert.match(tgnCtx.text,/empadronament|Volant/i);
assert.ok(tgnCtx.sources.some(s=>/tarragona\.cat/.test(s.url)));
assert.ok(tgnCtx.logos?.some(l=>/tarragona\.cat/.test(l)));

// Sin clave: simulador local usa inventario/catálogo.
const local=await handleChat(new Request('https://example.test/api/chat',{
 method:'POST',
 headers:{'Content-Type':'application/json',Origin:'https://example.test'},
 body:JSON.stringify({messages:[{role:'user',content:'catálogo de trámites Salamanca empadronamiento'}]})
}),{},fetcher);
assert.equal(local.status,200);
const localText=await local.text();
assert.match(localText,/Alta en el Padrón|inventario/i);
assert.match(localText,/"type":"sources"/);
assert.match(localText,/aytosalamanca\.gob\.es/);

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

console.log('Inventario, catálogos Salamanca/Barcelona/Madrid/Tarragona, OAGER, favicons y chat de sedes verificados.');

// Alta ≠ volante ≠ Registro General en Salamanca.
assert.equal(padronProcedureIntent('Cómo obtener un volante en Salamanca'),'volante');
assert.equal(padronProcedureIntent('El alta en el padrón no es el volante. Busco el procedimiento de empadronamiento del Ayuntamiento de Salamanca.'),'alta');
assert.equal(buildQueryProfile('Cómo obtener un volante en Salamanca').intent.volanteSalamanca,true);
assert.equal(buildQueryProfile('procedimiento de empadronamiento Salamanca').intent.altaPadronSalamanca,true);

const volantes=await gatherSedesContext('Cómo obtener un volante en Salamanca',async()=>new Response('Unavailable',{status:503}));
assert.ok(volantes.sources.some(s=>s.url===SALAMANCA_SERVICES.volante.startUrl));
assert.ok(!volantes.sources.some(s=>s.url===SALAMANCA_SERVICES.registro.infoUrl));
assert.ok(!volantes.sources.some(s=>s.url===SALAMANCA_SERVICES.alta.infoUrl),'volante no debe colar ficha de alta');
assert.match(volantes.text,/Padrón.*Volantes de empadronamiento/);
assert.equal(volantes.liveRead,false,'El acceso a autenticación no acredita un trámite leído');
assert.equal(volantes.knownService,true,'ficha canónica de volante disponible');
assert.ok(!/No se pudo leer el catálogo en vivo/.test(volantes.text),'no forzar catálogo STA si ya hay ficha');

const altaOffline=await gatherSedesContext('El alta en el padrón no es el volante. Busco el procedimiento de empadronamiento del Ayuntamiento de Salamanca.',async()=>new Response('Unavailable',{status:503}));
assert.ok(altaOffline.sources.some(s=>s.url===SALAMANCA_SERVICES.alta.infoUrl));
assert.ok(!altaOffline.sources.some(s=>s.url===SALAMANCA_SERVICES.volante.startUrl));
assert.match(altaOffline.text,/Alta en el Padrón Municipal de Habitantes/);
assert.equal(altaOffline.knownService,true);

const registro=await gatherSedesContext('Presentar un escrito en el registro de Salamanca',async()=>new Response('Unavailable',{status:503}));
assert.ok(registro.sources.some(s=>s.url===SALAMANCA_SERVICES.registro.infoUrl));
assert.ok(!registro.sources.some(s=>s.url===SALAMANCA_SERVICES.volante.startUrl));
assert.ok(!registro.sources.some(s=>s.url.includes('/credentials/')));

// Ranking sistémico: con alta y volante en el mismo catálogo, gana el alta.
const ranked=await gatherSedesContext('procedimiento de empadronamiento del Ayuntamiento de Salamanca',fetcher);
assert.match(ranked.text,/Alta en el Padrón Municipal de Habitantes/);
const catalogBlock=(ranked.text.split('### Catálogo de procedimientos')[1]||'');
assert.match(catalogBlock,/Alta en el Padrón Municipal de Habitantes/);
const altaPos=catalogBlock.indexOf('Alta en el Padrón Municipal de Habitantes');
const volantePos=catalogBlock.indexOf('Volante o/y certificado de empadronamiento');
assert.ok(altaPos>=0,'catálogo debe listar el alta');
assert.ok(volantePos<0||altaPos<volantePos,'el alta debe ir antes que el volante');
