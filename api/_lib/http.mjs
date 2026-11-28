/** Adapta req/res de Vercel Node al Request/Response Web y transmite el cuerpo. */
export async function readBody(req,limit=40000){
 const chunks=[];let bytes=0;
 for await(const chunk of req){
  bytes+=chunk.length;
  if(bytes>limit){const err=new Error('too_large');err.code='too_large';throw err}
  chunks.push(chunk);
 }
 return Buffer.concat(chunks);
}

export function toWebRequest(req,body){
 const proto=String(req.headers['x-forwarded-proto']||'https').split(',')[0].trim();
 const host=String(req.headers['x-forwarded-host']||req.headers.host||'localhost').split(',')[0].trim();
 const url=new URL(req.url||'/',`${proto}://${host}`);
 const headers=new Headers();
 for(const [key,value] of Object.entries(req.headers)){
  if(value==null||key==='host')continue;
  headers.set(key,Array.isArray(value)?value.join(', '):String(value));
 }
 const method=req.method||'GET';
 return new Request(url,{method,headers,body:['GET','HEAD'].includes(method)?undefined:body});
}

export async function sendWebResponse(res,response){
 res.statusCode=response.status;
 response.headers.forEach((value,key)=>{
  if(key.toLowerCase()==='transfer-encoding')return;
  res.setHeader(key,value);
 });
 // Evita buffering agresivo del proxy en streams NDJSON.
 if(!res.getHeader('Cache-Control'))res.setHeader('Cache-Control','no-store');
 if(!response.body){res.end();return}
 const reader=response.body.getReader();
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   if(res.writableEnded||res.destroyed)break;
   res.write(Buffer.from(value));
  }
 }finally{
  try{await reader.cancel()}catch{}
  if(!res.writableEnded)res.end();
 }
}
