import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {handleFeedback,handleStatus} from '../backend/feedback.mjs';
import {openLocalDatabase} from '../backend/local-db.mjs';
import {feedbackContextFromBody,notifyFeedbackReview} from '../backend/notify-feedback.mjs';
const payload=()=>({id:crypto.randomUUID(),category:'design',message:'Prueba técnica del formulario de opiniones.',page:'/privacidad.html'});
const request=(data,headers={})=>new Request('https://example.test/api/feedback',{method:'POST',headers:{'Content-Type':'application/json','Origin':'https://example.test','cf-connecting-ip':crypto.randomUUID(),...headers},body:JSON.stringify(data)});
test('valida origen, tipo y tamaño antes de escribir',async()=>{
 for(const [data,headers,expected] of [[payload(),{Origin:'https://other.test'},403],[payload(),{'sec-fetch-site':'cross-site'},403],[payload(),{'Content-Type':'text/plain'},415],[{...payload(),message:'corto'},{},400],[{...payload(),message:'a'.repeat(3001)},{},400],[{...payload(),category:'other'},{},400],[{...payload(),website:'spam'},{},400],[{...payload(),page:'https://other.test/'},{},400],[{...payload(),message:'a'.repeat(48001)},{},413]])assert.equal((await handleFeedback(request(data,headers))).status,expected);
 assert.equal((await handleFeedback(new Request('https://example.test/api/feedback'))).status,405);
});
test('un fallo de almacenamiento no confirma el envío',async()=>{for(const env of [{},{DB:{prepare(){throw Error('offline')}}}]){const response=await handleFeedback(request(payload()),env);assert.equal(response.status,503);assert.equal((await response.json()).id,undefined)}});
test('persiste bytes como datos, conserva reintentos y rechaza conflictos',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'espana-feedback-'));let DB=openLocalDatabase(dir);
 try{const data={...payload(),message:"Diseño: comillas ' y <script>alert(1)</script> — español 🏡"};let response=await handleFeedback(request(data),{DB});assert.equal(response.status,201);assert.equal((await response.json()).id,data.id);assert.equal((await DB.prepare('SELECT message FROM feedback WHERE id = ?').bind(data.id).first()).message,data.message);
 assert.equal((await handleFeedback(request(data),{DB})).status,200);assert.equal((await DB.prepare('SELECT COUNT(*) AS total FROM feedback').first()).total,1);
 assert.equal((await handleFeedback(request({...data,message:'Este es otro mensaje diferente.'}),{DB})).status,409);
 DB.close();DB=openLocalDatabase(dir);assert.equal((await DB.prepare('SELECT COUNT(*) AS total FROM feedback').first()).total,1);
 const fetchStub=async(url)=>{
  const href=String(url);
  if(href.includes('reforma-digital.es'))return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:{tools:[]}}),{status:200});
  if(href.includes('aytosalamanca.gob.es'))return new Response('<html>catálogo</html>',{status:200});
  return new Response('no',{status:404});
 };
 const status=await (await handleStatus(new Request('https://example.test/api/status'),{DB},fetchStub)).json();
 assert.equal(status.services.find(s=>s.name==='Enviar opinión').state,'operational');
 assert.equal(status.services.filter(s=>s.state==='inactive').length,2);
 assert.equal(status.services.find(s=>s.name==='Reforma Digital · MCP').state,'operational');
 assert.equal(status.services.find(s=>s.name==='Catálogos municipales').state,'operational');
 assert.ok(status.services.find(s=>s.name==='Directorio de sedes').sources>0);
 assert.equal(status.services.find(s=>s.name==='Datos electorales').state,'unknown');
 assert.equal(status.overall,'partial');
 }finally{DB.close();rmSync(dir,{recursive:true,force:true})}
});
test('el estado distingue el buzón caído de los servicios futuros',async()=>{
 const fetchStub=async(url)=>{
  const href=String(url);
  if(href.includes('reforma-digital.es')||href.includes('aytosalamanca.gob.es'))throw Error('offline');
  return new Response('no',{status:503});
 };
 const status=await (await handleStatus(new Request('https://example.test/api/status'),{},fetchStub)).json();
 assert.equal(status.services.find(s=>s.name==='Enviar opinión').state,'unavailable');
 assert.equal(status.services.find(s=>s.name==='Reforma Digital · MCP').state,'unavailable');
 assert.equal(status.services.find(s=>s.name==='Catálogos municipales').state,'unavailable');
 assert.equal(status.services.find(s=>s.name==='Datos electorales').state,'unknown');
 assert.equal(status.overall,'degraded');
 assert.ok(Date.parse(status.checked_at));
 assert.equal((await handleStatus(new Request('https://example.test/api/status',{method:'POST'}))).status,405);
});

test('una clave configurada no demuestra disponibilidad de Grok ni inventa sondas externas',async()=>{
 const fetchStub=async(url)=>{
  const href=String(url);
  if(href.includes('reforma-digital.es'))throw Error('mcp down');
  if(href.includes('aytosalamanca.gob.es'))throw Error('catalog down');
  return new Response('no',{status:404});
 };
 const result=await (await handleStatus(new Request('https://example.test/api/status'),{XAI_API_KEY:'test-not-a-real-key'},fetchStub)).json();
 assert.equal(result.services.find(s=>s.name==='Asistente con Grok').state,'unknown');
 assert.equal(result.services.find(s=>s.name==='Reforma Digital · MCP').state,'unavailable');
 assert.equal(result.overall,'degraded');
});

test('el buzón Supabase conserva referencias y propaga fallo de guardado',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(url,options)=>{assert.match(url,/functions\/v1\/espana-feedback/);const body=JSON.parse(options.body);assert.equal(body.id,'11111111-1111-4111-8111-111111111111');assert.equal(body.user_message,'¿Qué propone CASA47?');assert.ok(body.bot_response.includes('vivienda'));return Response.json({id:'11111111-1111-4111-8111-111111111111'},{status:201})};
  const req=()=>new Request('https://example.test/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:'11111111-1111-4111-8111-111111111111',category:'answer',message:'La respuesta no cita la fuente correcta.',page:'/',url:'https://example.test/',user_message:'¿Qué propone CASA47?',bot_response:'CASA47 propone vivienda asequible.',user_agent:'test-agent',timestamp:'2026-11-28T20:00:00.000Z'})});
  assert.equal((await handleFeedback(req(),{FEEDBACK_STORAGE:'supabase',SUPABASE_FEEDBACK_ANON_KEY:'test'})).status,201);
  globalThis.fetch=async()=>{throw Error('network')};assert.equal((await handleFeedback(req(),{FEEDBACK_STORAGE:'supabase',SUPABASE_FEEDBACK_ANON_KEY:'test'})).status,503);
 }finally{globalThis.fetch=original}
});

test('guarda contexto de chat y notifica al Project vía issue o webhook',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'espana-feedback-ctx-'));
 const DB=openLocalDatabase(dir);
 const original=globalThis.fetch;
 let issueBody=null,webhookBody=null;
 try{
  globalThis.fetch=async(url,options)=>{
   if(String(url).includes('/labels/user-feedback'))return new Response(null,{status:200});
   if(String(url).endsWith('/labels')&&options?.method==='POST')return Response.json({name:'user-feedback'},{status:201});
   if(String(url).includes('/issues')&&options?.method==='POST'){issueBody=JSON.parse(options.body);return Response.json({html_url:'https://github.com/ermartinigmzz/espana-es/issues/42',number:42},{status:201})}
   if(String(url)==='https://hooks.example.test/project'){webhookBody=JSON.parse(options.body);return new Response('ok',{status:204})}
   throw Error('unexpected fetch '+url);
  };
  const data={
   ...payload(),
   category:'problem',
   message:'El asistente inventó un plazo que no aparece en la sede.',
   url:'https://example.test/index.html',
   user_message:'¿Cuál es el plazo del padrón en Salamanca?',
   bot_response:'El plazo es de 15 días hábiles.',
   user_agent:'Mozilla/5.0 Test',
   timestamp:'2026-11-28T20:15:00.000Z'
  };
  const response=await handleFeedback(request(data),{DB,GITHUB_FEEDBACK_TOKEN:'ghs_test',FEEDBACK_PROJECT_WEBHOOK_URL:'https://hooks.example.test/project'});
  assert.equal(response.status,201);
  const body=await response.json();
  assert.equal(body.id,data.id);
  assert.equal(body.notified,true);
  const row=await DB.prepare('SELECT user_message, bot_response, url, user_agent, client_timestamp, notification_status, github_issue_url FROM feedback WHERE id = ?').bind(data.id).first();
  assert.equal(row.user_message,data.user_message);
  assert.equal(row.bot_response,data.bot_response);
  assert.equal(row.url,data.url);
  assert.equal(row.user_agent,data.user_agent);
  assert.equal(row.client_timestamp,data.timestamp);
  assert.equal(row.notification_status,'sent');
  assert.equal(row.github_issue_url,'https://github.com/ermartinigmzz/espana-es/issues/42');
  assert.match(issueBody.title,/user-feedback/);
  assert.ok(issueBody.body.includes(data.user_message));
  assert.deepEqual(issueBody.labels,['user-feedback']);
  assert.equal(webhookBody.user_message,data.user_message);
  assert.equal(webhookBody.bot_response,data.bot_response);
  assert.equal(webhookBody.url,data.url);
 }finally{
  globalThis.fetch=original;
  DB.close();
  rmSync(dir,{recursive:true,force:true});
 }
});

test('feedbackContextFromBody recorta y valida campos de revisión',()=>{
 const ctx=feedbackContextFromBody({
  user_message:'  hola  ',
  bot_response:'x'.repeat(9000),
  url:'https://espana-es.vercel.app/chat',
  user_agent:'ua',
  timestamp:'no-es-fecha'
 },new Request('https://example.test',{headers:{'user-agent':'server-ua'}}));
 assert.equal(ctx.user_message,'hola');
 assert.equal(ctx.bot_response.length,8000);
 assert.equal(ctx.url,'https://espana-es.vercel.app/chat');
 assert.equal(ctx.user_agent,'ua');
 assert.ok(Date.parse(ctx.client_timestamp));
});

test('notifyFeedbackReview no inventa llamadas sin secretos',async()=>{
 const original=globalThis.fetch;let called=false;
 globalThis.fetch=async()=>{called=true;return new Response('no',{status:500})};
 try{
  const result=await notifyFeedbackReview({id:'11111111-1111-4111-8111-111111111111',category:'idea',message:'Comentario suficiente para probar.'},{});
  assert.equal(result.github,null);
  assert.equal(result.webhook,null);
  assert.equal(called,false);
 }finally{globalThis.fetch=original}
});
