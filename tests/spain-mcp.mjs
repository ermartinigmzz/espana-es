import assert from 'node:assert/strict';
import {callSpainMcp,planSpainMcpJobs,spainMcpLikely,gatherSpainMcpContext} from '../backend/spain-mcp.mjs';

assert.equal(spainMcpLikely('Hola'),false);
assert.equal(spainMcpLikely('¿Cómo va España?'),true);
assert.equal(spainMcpLikely('¿A dónde van mis impuestos?'),true);
assert.ok(planSpainMcpJobs('Resumen de cómo va la economía').some(j=>j.server==='como-va-espana'));
assert.ok(planSpainMcpJobs('IPC y salarios reales').some(j=>j.server==='adonde-van-mis-impuestos'));
assert.ok(planSpainMcpJobs('Presupuesto municipal de Madrid').some(j=>j.tool==='get_municipality'));

const mcp=await callSpainMcp('como-va-espana','tools/call',{name:'buscar_indicadores',arguments:{consulta:'paro',limite:1}},async(url,opt)=>{
 assert.equal(url,'https://comovaespana.es/mcp');
 assert.equal(JSON.parse(opt.body).method,'tools/call');
 return new Response('event: message\ndata: '+JSON.stringify({jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'paro ok'}]}})+'\n\n');
});
assert.equal(mcp.content[0].text,'paro ok');

const taxes=await callSpainMcp('adonde-van-mis-impuestos','tools/call',{name:'get_spain_overview',arguments:{}},async(url)=>{
 assert.equal(url,'https://adonde-van-mis-impuestos.vercel.app/api/mcp');
 return new Response(JSON.stringify({jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'overview'}]}}),{status:200,headers:{'Content-Type':'application/json'}});
});
assert.equal(taxes.content[0].text,'overview');

await assert.rejects(()=>callSpainMcp('unknown','tools/call',{}));

const ctx=await gatherSpainMcpContext('¿Cómo va España?',async(url)=>{
 assert.match(String(url),/comovaespana\.es/);
 return new Response('event: message\ndata: '+JSON.stringify({jsonrpc:'2.0',id:1,result:{content:[{type:'text',text:'resumen'}]}})+'\n\n');
});
assert.match(ctx.text,/resumen/);
assert.ok(ctx.logos.some(l=>l.includes('como-va-espana')));
console.log('spain-mcp heuristics y cliente HTTP verificados.');
