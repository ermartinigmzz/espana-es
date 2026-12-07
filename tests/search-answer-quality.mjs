/**
 * Fixtures: common trámites + negative / weak-hit cases for search + answer quality.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
 procedureKind,buildLiveSearchPlan,liveSearchAddon,answerStructureAddon,broadenSearchAddon,
 rankOfficialWebSources,expandAdminToken,catalogKindScoreDelta,
 isAltaCatalogTitle,isVolanteCatalogTitle,looksLikeEmptyFichaAnswer,looksLikeStatusAnswer,
 hasGuideSkeleton,knownProcedureLinks
} from '../backend/search-quality.mjs';
import {searchCatalog,parseStaCatalog,gatherSedesContext,MADRID_SERVICES} from '../backend/sedes.mjs';
import {handleChat,buildQueryProfile,isAdministrativeProcedure} from '../backend/chat.mjs';

const STA_FIXTURE=`<!DOCTYPE html><html><body><script>
var dataset_CATSERV = [
 {"dboid":"alta1","code":"0302","name":"Alta en el Padrón Municipal de Habitantes","descriptionExt":"<div>Inscripción</div>","presential":true},
 {"dboid":"vol1","code":"0312","name":"Volante o/y certificado de empadronamiento","descriptionExt":"<div>Volante</div>","presential":true},
 {"dboid":"reg1","code":"0400","name":"Aportación o entrega de documentación en el Registro General","descriptionExt":"<div>Registro</div>","presential":true},
 {"dboid":"obr1","code":"0200","name":"Licencia de obras menores","descriptionExt":"<div>Obras</div>","presential":false}
];
</script></body></html>`;

test('procedureKind: trámites comunes',()=>{
 assert.equal(procedureKind('¿Cómo renuevo el DNI?'),'dni');
 assert.equal(procedureKind('Cita previa AEAT Agencia Tributaria'),'aeat_cita');
 assert.equal(procedureKind('Cómo dar de alta a un trabajador en la Seguridad Social'),'seg_social_alta');
 assert.equal(procedureKind('Renovar la TIE en extranjería'),'tie');
 assert.equal(procedureKind('Licencia de obras en el ayuntamiento'),'licencia');
 assert.equal(procedureKind('procedimiento de empadronamiento en Bilbao'),'alta_padron');
 assert.equal(procedureKind('volante de empadronamiento Madrid'),'volante_padron');
 assert.equal(procedureKind('Presentar un escrito en el Registro General'),'registro');
});

test('buildLiveSearchPlan: queries + municipio aclaratorio',()=>{
 const dni=buildLiveSearchPlan('Renovar DNI');
 assert.equal(dni.kind,'dni');
 assert.ok(dni.queries.some(q=>/citapreviadnie|DNI/i.test(q)));
 assert.ok(dni.preferredHosts.includes('citapreviadnie.es'));
 assert.equal(dni.needsMunicipality,false);

 const padron=buildLiveSearchPlan('Cómo empadronarme');
 assert.equal(padron.kind,'alta_padron');
 assert.equal(padron.needsMunicipality,true);
 assert.match(padron.clarifyingQuestion,/municipio/i);

 const bilbao=buildLiveSearchPlan('Empadronamiento en Bilbao');
 assert.equal(bilbao.needsMunicipality,false);
 assert.ok(bilbao.queries[0].toLowerCase().includes('bilbao'));
});

test('catalog ranking: alta antes que volante; registro no gana padrón',()=>{
 const items=parseStaCatalog(STA_FIXTURE);
 assert.equal(items.length,4);

 const altaHits=searchCatalog(items,'procedimiento de empadronamiento / alta en el padrón');
 assert.ok(altaHits.length>=1);
 assert.match(altaHits[0].name,/Alta en el Padrón/i);
 assert.ok(!isVolanteCatalogTitle(altaHits[0].name));

 const volanteHits=searchCatalog(items,'volante de empadronamiento');
 assert.ok(volanteHits.length>=1);
 assert.ok(isVolanteCatalogTitle(volanteHits[0].name));

 const regHits=searchCatalog(items,'presentar escrito Registro General aportación documentación');
 assert.ok(regHits.length>=1);
 assert.match(regHits[0].name,/Registro General/i);
});

test('expandAdminToken already no conflates padron→volante for alta',()=>{
 assert.deepEqual(expandAdminToken('padron','alta_padron'),['empadron','padron','alta','inscripcion','habitantes']);
 assert.ok(!expandAdminToken('padron','alta_padron').includes('volante'));
 assert.ok(expandAdminToken('padron','volante_padron').includes('volante'));
});

test('rankOfficialWebSources: sede/gob before foros',()=>{
 const ranked=rankOfficialWebSources([
  {title:'Foro',url:'https://www.forocoches.com/padron',origin:'web'},
  {title:'Wiki',url:'https://es.wikipedia.org/wiki/Padron',origin:'web'},
  {title:'STA',url:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=1',origin:'web'},
  {title:'AEAT',url:'https://sede.agenciatributaria.gob.es/cita',origin:'web'}
 ],{preferredHosts:['sede.agenciatributaria.gob.es']});
 assert.equal(ranked[0].title,'AEAT');
 assert.ok(ranked.some(s=>s.title==='STA'));
 assert.ok(!ranked.some(s=>/Foro|Wiki/.test(s.title)));
});

test('answer + search addons exigen guía y ampliar si falla ficha',()=>{
 const plan=buildLiveSearchPlan('cita previa AEAT');
 const search=liveSearchAddon(plan);
 const answer=answerStructureAddon();
 assert.match(search,/Plan de búsqueda en vivo/);
 assert.match(search,/NUNCA cierres con Pasos\/Requisitos vacíos/i);
 assert.match(search,/AMPLÍA la búsqueda/i);
 assert.match(search,/suplemento/i);
 assert.match(answer,/## Cómo solicitar|## Requisitos|## Pasos|Formato guía/);
 assert.match(answer,/## Enlace oficial/);
 assert.match(answer,/Compruebo|No los detallo/i);
 assert.match(broadenSearchAddon(plan),/Ampliación obligatoria/i);
});

test('looksLikeStatusAnswer rejects checking prose, accepts guide',()=>{
 assert.equal(looksLikeStatusAnswer('El alta en el padrón de Tarragona es un trámite del Ayuntamiento. Compruebo la ficha oficial antes de indicarte pasos y requisitos.'),true);
 assert.equal(looksLikeStatusAnswer('Voy a consultar la sede electrónica.'),true);
 assert.equal(looksLikeStatusAnswer('Puedes solicitar el **alta en el padrón** en la [sede de Tarragona](https://seu.tarragona.cat).\n\n## Cómo solicitar\n- **Online:** entra en la ficha.\n- [Ficha oficial](https://seu.tarragona.cat/sta)\n\n## Requisitos\n- DNI en vigor.\n'),false);
 assert.equal(hasGuideSkeleton('Puedes renovar el DNI con cita previa.\n\n## Cómo solicitar\n- Pide cita en la web oficial.\n\n## Enlace oficial\n- [Cita DNI](https://www.citapreviadnie.es/)\n'),true);
});

test('Madrid empadronamiento: plan + URLs conocidas + detector vacío',()=>{
 const plan=buildLiveSearchPlan('Cómo empadronarte en Madrid');
 assert.equal(plan.kind,'alta_padron');
 assert.equal(plan.city,'madrid');
 assert.ok(plan.queries.some(q=>/madrid/i.test(q)));
 assert.ok(plan.preferredHosts.some(h=>/madrid\.es/i.test(h)));
 assert.ok(plan.knownLinks.length>=1);
 assert.ok(plan.knownLinks.some(l=>/sede\.madrid\.es/i.test(l.url)&&/vgnextoid=/i.test(l.url)));
 const addon=liveSearchAddon(plan,{catalogMiss:true});
 assert.match(addon,/sede\.madrid\.es|Empadronamiento/i);
 assert.match(addon,/catálogo\/STA local NO dio ficha/i);
 assert.ok(knownProcedureLinks('empadronamiento Madrid','alta_padron').some(l=>l.url===MADRID_SERVICES.alta.infoUrl));

 const empty=`Empadronarte en Madrid es un alta en el padrón del Ayuntamiento de Madrid. No encuentro el procedimiento concreto: la ficha oficial no se ha podido consultar.

## Pasos
No los detallo: no hay ficha oficial usable.

## Requisitos
No constan en la información verificada. Compruébalos en la sede del Ayuntamiento de Madrid antes de iniciar el trámite.

## Enlace oficial
- [Trámites del Ayuntamiento de Madrid](https://sede.madrid.es/portal/site/tramites)
- [Catálogo de trámites del Ayuntamiento de Madrid](https://sede.madrid.es/portal/site/tramites)`;
 assert.equal(looksLikeEmptyFichaAnswer(empty),true);
 assert.equal(looksLikeEmptyFichaAnswer('## Pasos\n- Identifícate en la sede.\n\n## Requisitos\n- DNI.\n'),false);
});

test('Madrid catalog miss injects known ficha and catalogMiss flag',async()=>{
 const ctx=await gatherSedesContext('Cómo empadronarte en Madrid',async()=>new Response('Forbidden',{status:403}));
 assert.ok(ctx);
 assert.equal(ctx.catalogMiss,true);
 assert.ok(ctx.knownService);
 assert.match(ctx.text,/Empadronamiento \(altas y cambios/i);
 assert.ok(ctx.sources.some(s=>s.url===MADRID_SERVICES.alta.infoUrl));
 assert.ok(!ctx.sources.every(s=>/portal\/site\/tramites\/?$/i.test(s.url)));
});

test('similar miss: Bilbao 403 still forces broaden guidance in chat system',async()=>{
 let system='';
 const res=await handleChat(new Request('https://test.example/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'Empadronamiento en Bilbao'}]})
 }),{XAI_API_KEY:'test'},async(url,opt)=>{
  if(!String(url).includes('api.x.ai'))return new Response('Forbidden',{status:403});
  system=JSON.parse(opt.body).input[0].content;
  assert.match(system,/AMPLÍA la búsqueda|Ampliación obligatoria|NUNCA cierres/i);
  assert.match(system,/## Pasos/);
  return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'Empadronarte en Bilbao se gestiona en el Ayuntamiento.\n\n## Pasos\n- Entra en la sede.\n\n## Requisitos\n- DNI.\n\n## Enlace oficial\n- [Padrón Bilbao](https://www.bilbao.eus/padron)\n'})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
 });
 const txt=await res.text();
 assert.match(txt,/"type":"done"/);
 assert.match(system,/Plan de búsqueda en vivo/);
});

test('empadronarte Madrid cuenta como trámite y fuerza búsqueda',()=>{
 assert.equal(isAdministrativeProcedure('Cómo empadronarte en Madrid'),true);
 assert.equal(buildQueryProfile('Cómo empadronarte en Madrid').procedureKind,'alta_padron');
});

test('empty ficha draft triggers rewrite stream',async()=>{
 let calls=0;
 const empty=`No encuentro el procedimiento concreto: la ficha oficial no se ha podido consultar.\n\n## Pasos\nNo los detallo: no hay ficha oficial usable.\n\n## Requisitos\nNo constan en la información verificada.\n\n## Enlace oficial\n- [Trámites del Ayuntamiento de Madrid](https://sede.madrid.es/portal/site/tramites)\n`;
 const good=`**Empadronarte en Madrid** es el alta en el padrón municipal.\n\n## Pasos\n- Accede a la ficha de empadronamiento en la sede.\n- Identifícate electrónicamente o pide cita.\n- Aporta identidad y acreditación de vivienda.\n\n## Requisitos\n- DNI/NIE o pasaporte.\n- Contrato o título de la vivienda.\n\n## Enlace oficial\n- [Empadronamiento Madrid](${MADRID_SERVICES.alta.infoUrl})\n`;
 const res=await handleChat(new Request('https://test.example/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'Cómo empadronarte en Madrid'}]})
 }),{XAI_API_KEY:'test'},async(url,opt)=>{
  if(!String(url).includes('api.x.ai'))return new Response('Forbidden',{status:403});
  calls++;
  const body=JSON.parse(opt.body);
  assert.ok(body.tools?.[0]?.type==='web_search','debe usar web_search');
  if(calls===1){
   assert.match(body.input[0].content,/sede\.madrid\.es|Empadronamiento/i);
   return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:empty})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
  }
  assert.match(body.input[0].content,/Ampliación obligatoria|respuesta anterior quedó vacía/i);
  return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:good})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
 });
 const txt=await res.text();
 assert.ok(calls>=2,'debe reescribir tras plantilla vacía');
 assert.match(txt,/"type":"replace"/);
 assert.match(txt,/Accede a la ficha de empadronamiento/);
 assert.match(txt,/vgnextoid=3e3debb41f6e2410/i);
 // Tras el replace, el cuerpo final útil no debe ser la plantilla vacía.
 const afterReplace=txt.split(/"type":"replace"/).at(-1)||'';
 assert.match(afterReplace,/Accede a la ficha de empadronamiento/);
 assert.doesNotMatch(afterReplace,/No los detallo: no hay ficha oficial usable/);
 assert.match(txt,/"type":"done"/);
});

test('query profile: DNI / AEAT / TGSS intents',()=>{
 assert.equal(buildQueryProfile('¿Cómo renuevo el DNI?').intent.dniRenewal,true);
 assert.equal(buildQueryProfile('Cita previa en la Agencia Tributaria').intent.aeatCita,true);
 assert.equal(buildQueryProfile('Alta de un trabajador en la Seguridad Social').intent.segSocialAlta,true);
 assert.equal(buildQueryProfile('¿Qué propone CASA47?').procedureKind,null);
});

test('negative: licencia en municipio desconocido fuerza búsqueda y plan débil-honesto',async()=>{
 assert.ok(isAdministrativeProcedure('Solicitud de licencia de obras en un municipio desconocido'));
 let body=null;
 const res=await handleChat(new Request('https://test.example/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'Solicitud de licencia de obras en un municipio desconocido'}]})
 }),{XAI_API_KEY:'test'},async(url,opt)=>{
  if(!String(url).includes('api.x.ai'))return new Response('<html></html>');
  body=JSON.parse(opt.body);
  assert.equal(body.tools[0].type,'web_search');
  const system=body.input[0].content;
  assert.match(system,/Plan de búsqueda en vivo/);
  assert.match(system,/municipio/i);
  assert.match(system,/## Pasos|Formato guía|## Enlace oficial/);
  return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'Indica el **municipio**.\n\n## Cómo solicitar\n- Confirma la ficha en la sede local.\n\n## Enlace oficial\n- [Directorio de sedes](https://administracion.gob.es)\n\n'})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
 });
 const txt=await res.text();
 assert.match(txt,/"type":"done"/);
 assert.ok(body,'debió llamar a Grok con web_search');
});

test('DNI live search plan in Grok system',async()=>{
 let system='';
 const res=await handleChat(new Request('https://test.example/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'¿Cómo renuevo el DNI?'}]})
 }),{XAI_API_KEY:'test'},async(url,opt)=>{
  if(!String(url).includes('api.x.ai'))return new Response('ok');
  system=JSON.parse(opt.body).input[0].content;
  assert.match(system,/citapreviadnie|DNI/i);
  assert.match(system,/## Enlace oficial|Formato guía/);
  return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'Renueva el **DNI** con [cita previa](https://www.citapreviadnie.es/).\n\n## Cómo solicitar\n- Pide cita en la web oficial.\n\n## Enlace oficial\n- [Cita DNI](https://www.citapreviadnie.es/)\n\n'})+'\n\ndata: '+JSON.stringify({
   type:'response.output_text.done'
  })+'\n\ndata: '+JSON.stringify({
   type:'response.completed',
   response:{citations:[{url:'https://www.citapreviadnie.es/',title:'Cita DNI'},{url:'https://es.wikipedia.org/wiki/DNI',title:'Wiki'}]}
  })+'\n\n');
 });
 const txt=await res.text();
 assert.match(txt,/"type":"done"/);
 assert.match(txt,/citapreviadnie\.es/);
 // Weak wiki host should be demoted / dropped from ranked sources panel when mixed with official.
 const sourcesEvents=[...txt.matchAll(/"type":"sources"[^\n]*/g)].map(m=>m[0]);
 assert.ok(sourcesEvents.length>=1);
 const last=sourcesEvents.at(-1);
 assert.match(last,/citapreviadnie\.es/);
 assert.doesNotMatch(last,/wikipedia\.org/);
 assert.match(system,/renovación \/ cita DNI|kind=dni/);
});

test('status-shaped answer triggers replace rewrite',async()=>{
 let calls=0;
 const res=await handleChat(new Request('https://test.example/api/chat',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({messages:[{role:'user',content:'Alta en el padrón de Tarragona'}]})
 }),{XAI_API_KEY:'test'},async(url)=>{
  if(!String(url).includes('api.x.ai'))return new Response('<html></html>');
  calls++;
  if(calls===1){
   return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'El alta en el padrón de Tarragona es un trámite del Ayuntamiento. Compruebo la ficha oficial antes de indicarte pasos y requisitos.'})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
  }
  return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'El **alta en el padrón** de Tarragona se gestiona en la [sede](https://seu.tarragona.cat).\n\n## Cómo solicitar\n- Entra en la ficha STA.\n  - [Ficha de alta](https://seu.tarragona.cat/sta)\n\n## Requisitos\n- DNI en vigor.\n\n## Enlace oficial\n- [Sede Tarragona](https://seu.tarragona.cat)\n\n'})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
 });
 const txt=await res.text();
 assert.ok(calls>=2,'debe reescribir la prosa de estado');
 assert.match(txt,/"type":"replace"/);
 assert.match(txt,/## Cómo solicitar/);
 assert.match(txt,/Ficha de alta/);
 assert.match(txt,/Redactando la guía del trámite/);
 assert.match(txt,/"type":"done"/);
});

test('catalogKindScoreDelta unit',()=>{
 assert.ok(catalogKindScoreDelta('Alta en el Padrón Municipal','alta_padron',{hasAltaAlt:true,hasVolanteAlt:true})>0);
 assert.ok(catalogKindScoreDelta('Volante o/y certificado','alta_padron',{hasAltaAlt:true,hasVolanteAlt:true})<0);
 assert.ok(isAltaCatalogTitle('Alta en el Padrón Municipal de Habitantes'));
});

console.log('Search + answer quality fixtures OK.');
