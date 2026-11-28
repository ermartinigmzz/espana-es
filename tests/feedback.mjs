import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {handleFeedback,handleStatus} from '../backend/feedback.mjs';
import {openLocalDatabase} from '../backend/local-db.mjs';
const payload=()=>({id:crypto.randomUUID(),category:'design',message:'Prueba técnica del formulario de opiniones.',page:'/privacidad.html'});
const request=(data,headers={})=>new Request('https://example.test/api/feedback',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://example.test','cf-connecting-ip':crypto.randomUUID(),...headers},body:JSON.stringify(data)});
test('valida origen, tipo y tamaño antes de escribir',async()=>{
 for(const [data,headers,expected] of [[payload(),{Origin:'https://other.test'},403],[payload(),{'sec-fetch-site':'cross-site'},403],[payload(),{'Content-Type':'text/plain'},415],[{...payload(),message:'corto'},{},400],[{...payload(),message:'a'.repeat(3001)},{},400],[{...payload(),category:'other'},{},400],[{...payload(),website:'spam'},{},400],[{...payload(),page:'https://other.test/'},{},400],[{...payload(),message:'a'.repeat(16001)},{},413]])assert.equal((await handleFeedback(request(data,headers))).status,expected);
 assert.equal((await handleFeedback(new Request('https://example.test/api/feedback'))).status,405);
});
test('un fallo de almacenamiento no confirma el envío',async()=>{for(const env of [{},{DB:{prepare(){throw Error('offline')}}}]){const response=await handleFeedback(request(payload()),env);assert.equal(response.status,503);assert.equal((await response.json()).id,undefined)}});
test('persiste bytes como datos, conserva reintentos y rechaza conflictos',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'espana-feedback-'));let DB=openLocalDatabase(dir);
 try{const data={...payload(),message:"Diseño: comillas ' y <script>alert(1)</script> — español 🏡"};let response=await handleFeedback(request(data),{DB});assert.equal(response.status,201);assert.equal((await response.json()).id,data.id);assert.equal((await DB.prepare('SELECT message FROM feedback WHERE id = ?').bind(data.id).first()).message,data.message);
 assert.equal((await handleFeedback(request(data),{DB})).status,200);assert.equal((await DB.prepare('SELECT COUNT(*) AS total FROM feedback').first()).total,1);
 assert.equal((await handleFeedback(request({...data,message:'Este es otro mensaje diferente.'}),{DB})).status,409);
 DB.close();DB=openLocalDatabase(dir);assert.equal((await DB.prepare('SELECT COUNT(*) AS total FROM feedback').first()).total,1);
 const status=await (await handleStatus(new Request('https://example.test/api/status'),{DB})).json();assert.equal(status.services.find(s=>s.name==='Enviar opinión').state,'operational');assert.equal(status.services.filter(s=>s.state==='inactive').length,2);
 }finally{DB.close();rmSync(dir,{recursive:true,force:true})}
});
test('el estado distingue el buzón caído de los servicios futuros',async()=>{const status=await (await handleStatus(new Request('https://example.test/api/status'))).json();assert.equal(status.services.find(s=>s.name==='Enviar opinión').state,'unavailable');assert.ok(Date.parse(status.checked_at));assert.equal((await handleStatus(new Request('https://example.test/api/status',{method:'POST'}))).status,405)});

test('una clave configurada no demuestra disponibilidad de Grok ni de fuentes externas',async()=>{const result=await (await handleStatus(new Request('https://example.test/api/status'),{XAI_API_KEY:'test-not-a-real-key'})).json();assert.equal(result.services.find(s=>s.name==='Asistente con Grok').state,'unknown');assert.equal(result.services.find(s=>s.name==='Reforma Digital · MCP').state,'unknown')});

test('el buzón Supabase conserva referencias y propaga fallo de guardado',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(url,options)=>{assert.match(url,/functions\/v1\/espana-feedback/);assert.equal(JSON.parse(options.body).id,'11111111-1111-4111-8111-111111111111');return Response.json({id:'11111111-1111-4111-8111-111111111111'},{status:201})};
  const req=()=>new Request('https://example.test/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'11111111-1111-4111-8111-111111111111',category:'idea',message:'Comentario de prueba válido.',page:'/'})});
  assert.equal((await handleFeedback(req(),{FEEDBACK_STORAGE:'supabase',SUPABASE_FEEDBACK_ANON_KEY:'test'})).status,201);
  globalThis.fetch=async()=>{throw Error('network')};assert.equal((await handleFeedback(req(),{FEEDBACK_STORAGE:'supabase',SUPABASE_FEEDBACK_ANON_KEY:'test'})).status,503);
 }finally{globalThis.fetch=original}
});
