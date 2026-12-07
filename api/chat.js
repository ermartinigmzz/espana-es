import {handleChat} from '../backend/chat.mjs';
import {readBody,toWebRequest,sendWebResponse} from './_lib/http.mjs';

export const config={maxDuration:300,supportsResponseStreaming:true};

const buckets=new Map();

function clientKey(req){
 return req.headers['x-forwarded-for']?.split(',')[0]?.trim()
  ||req.headers['x-real-ip']
  ||req.socket?.remoteAddress
  ||'local';
}

export default async function handler(req,res){
 if(req.method==='OPTIONS'){
  res.statusCode=204;
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.end();
  return;
 }
 if(req.method!=='POST'){
  res.statusCode=405;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.end(JSON.stringify({error:'Método no permitido.'}));
  return;
 }
 const now=Date.now(),ip=clientKey(req);
 let bucket=buckets.get(ip);
 if(!bucket||bucket.until<now)bucket={count:0,until:now+60000};
 buckets.set(ip,bucket);
 if(++bucket.count>8){
  res.statusCode=429;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Retry-After','60');
  res.end(JSON.stringify({error:'Demasiadas preguntas. Espera un minuto.'}));
  return;
 }
 try{
  const body=await readBody(req,1_500_000);
  const request=toWebRequest(req,body);
  const response=await handleChat(request,process.env);
  await sendWebResponse(res,response);
 }catch(err){
  if(err.code==='too_large'){
   res.statusCode=413;
   res.setHeader('Content-Type','application/json; charset=utf-8');
   res.end(JSON.stringify({error:'Conversación demasiado larga.'}));
   return;
  }
  console.error(JSON.stringify({event:'vercel_chat_exception',name:err.name,message:String(err.message||'').slice(0,200)}));
  if(!res.headersSent){
   res.statusCode=500;
   res.setHeader('Content-Type','application/json; charset=utf-8');
   res.end(JSON.stringify({error:'No se ha podido completar la respuesta. Vuelve a intentarlo.'}));
  }else if(!res.writableEnded)res.end();
 }
}
