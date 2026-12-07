import assert from 'node:assert/strict';
import {gatherSedesContext,parseBilbaoCatalog,matchMunicipalities,loadInventory} from '../backend/sedes.mjs';
import {handleChat,isAdministrativeProcedure} from '../backend/chat.mjs';
import {planReformaJobs} from '../backend/reforma.mjs';
for(const q of ['Como se da d alta en la seg. social a un trabajador','Requisitos para una licencia de obras','Cómo solicitar una beca','Empadronamiento en Bilbao'])assert.ok(isAdministrativeProcedure(q));
assert.equal(isAdministrativeProcedure('¿Qué propone CASA47?'),false);
assert.ok(!planReformaJobs('Cómo empadronarme en el ayuntamiento de Bilbao').some(j=>j.path.includes('clasificacion')));
const blocked=await gatherSedesContext('Empadronamiento en Bilbao',async()=>new Response('Forbidden',{status:403}));
assert.equal(blocked.liveRead,false);assert.match(blocked.text,/HTTP 403/);assert.ok(blocked.sources.some(s=>s.url.includes('1279127425574')));
const bilbaoHtml=`<a href="/cs/Satellite?c=BIO_Procedimiento_FA&amp;cid=1279197831212&amp;pagename=Bilbaonet%2FBIO_Procedimiento_FA%2FBIO_ProcResumen">Alta y cambio de domicilio en el Padrón Municipal de Habitantes</a><a href="https://evil.test/cs/Satellite?pagename=Bilbaonet%2FBIO_Procedimiento_FA%2FBIO_ProcResumen">Trámite falso</a>`;
assert.equal(parseBilbaoCatalog(bilbaoHtml).length,1);
let searched=0;
for(const q of ['Como se da d alta en la seg. social a un trabajador','Empadronamiento en Bilbao','Solicitud de licencia de obras en un municipio desconocido']){
 const res=await handleChat(new Request('https://test.example/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{XAI_API_KEY:'test'},async(url,opt)=>{
  if(!url.includes('api.x.ai'))return new Response(bilbaoHtml);
  assert.equal(url,'https://api.x.ai/v1/responses');const body=JSON.parse(opt.body);assert.equal(body.tools[0].type,'web_search');assert.equal(body.store,false);assert.match(body.input[0].content,/procedimiento concreto/);assert.match(body.input[0].content,/Plan de búsqueda en vivo/);assert.match(body.input[0].content,/Formato guía|## Enlace oficial|## Cómo solicitar/);searched++;
  return new Response('data: '+JSON.stringify({type:'response.output_text.delta',delta:'Consulta la **ficha oficial**.\n\n## Cómo solicitar\n- Entra en la sede.\n\n## Enlace oficial\n- [Sede](https://example.gob.es)\n\n'})+'\n\ndata: '+JSON.stringify({type:'response.completed'})+'\n\n');
 });const txt=await res.text();assert.match(txt,/"type":"done"/);assert.doesNotMatch(txt,/"type":"error"/);
}
assert.equal(searched,3);
const inventory=loadInventory();
if(inventory.municipal_directory){
 const provinces=inventory.municipal_directory.provinces;
 assert.equal(new Set(provinces.map(p=>p.code)).size,52);
 const codes=provinces.flatMap(p=>p.entities.map(e=>e.code));assert.equal(new Set(codes).size,codes.length);
 assert.ok(matchMunicipalities('Trámites en Bilbao',inventory).some(m=>/Bilbao/.test(m.name)));
 assert.ok(matchMunicipalities('Padrón en Salamanca',inventory).some(m=>/Salamanca/.test(m.name)));
 assert.equal(matchMunicipalities('trámite sin municipio',inventory).length,0);
}
console.log('Búsqueda oficial general, Seguridad Social, bloqueo Bilbao y lectura de catálogo verificados.');
