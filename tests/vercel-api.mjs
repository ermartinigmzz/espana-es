import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import handler from '../api/chat.js';

function mockRes(){
 const res=new EventEmitter();
 res.statusCode=0;
 res.headers={};
 res.chunks=[];
 res.writableEnded=false;
 res.destroyed=false;
 res.setHeader=(k,v)=>{res.headers[k.toLowerCase()]=v};
 res.getHeader=k=>res.headers[k.toLowerCase()];
 res.write=buf=>{res.chunks.push(Buffer.from(buf));return true};
 res.end=buf=>{if(buf)res.chunks.push(Buffer.from(buf));res.writableEnded=true;res.emit('finish')};
 return res;
}

function mockReq({method='POST',url='/api/chat',headers={},body=''}={}){
 const req=new EventEmitter();
 req.method=method;
 req.url=url;
 req.headers={host:'espana-es.vercel.app','content-type':'application/json',...headers};
 req.socket={remoteAddress:'127.0.0.1'};
 queueMicrotask(()=>{
  if(body)req.emit('data',Buffer.from(body));
  req.emit('end');
 });
 req[Symbol.asyncIterator]=async function*(){
  if(body)yield Buffer.from(body);
 };
 return req;
}

const res=mockRes();
const body=JSON.stringify({messages:[{role:'user',content:'¿Qué propone CASA47?'}]});
await handler(mockReq({
 headers:{origin:'https://espana-es.vercel.app'},
 body
}),res);

assert.equal(res.statusCode,200);
const text=Buffer.concat(res.chunks).toString('utf8');
assert.match(text,/CASA47/);
assert.match(text,/"type":"done"/);
console.log('api/chat de Vercel responde el corpus local sin clave.');
