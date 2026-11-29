import test from 'node:test';
import assert from 'node:assert/strict';
import {handleElection} from '../backend/election.mjs';

test('election endpoint requires the configured read key',async()=>{
 const response=await handleElection(new Request('https://espana-es.test/api/election'));
 assert.equal(response.status,503);
});

test('election endpoint only reads the latest published row from each table',async()=>{
 const original=globalThis.fetch;const requests=[];
 globalThis.fetch=async(input,options)=>{
  const url=new URL(input);requests.push({url,options});
  return Response.json(url.pathname.endsWith('participacion')?[{participacion_pct:61.2}]:[{escrutinio_pct:82,partidos:[]}]);
 };
 try{
  const response=await handleElection(new Request('https://espana-es.test/api/election'),{SUPABASE_FEEDBACK_ANON_KEY:'test-key'});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{participacion:{participacion_pct:61.2},resultados:{escrutinio_pct:82,partidos:[]}});
  assert.equal(requests.length,2);
  for(const {url,options} of requests){
   assert.equal(url.searchParams.get('publicado'),'eq.true');
   assert.equal(url.searchParams.get('order'),'fecha_dato.desc');
   assert.equal(url.searchParams.get('limit'),'1');
   assert.equal(options.headers.apikey,'test-key');
  }
 }finally{globalThis.fetch=original}
});

test('election endpoint rejects non-GET requests',async()=>{
 const response=await handleElection(new Request('https://espana-es.test/api/election',{method:'POST'}),{SUPABASE_FEEDBACK_ANON_KEY:'test-key'});
 assert.equal(response.status,405);
});
