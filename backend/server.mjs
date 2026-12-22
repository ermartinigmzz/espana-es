import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {handleChat} from './chat.mjs';
import {handleFeedback,handleStatus} from './feedback.mjs';
import {handleElection} from './election.mjs';
import {handleBrechas} from './brechas.mjs';
import {openLocalDatabase} from './local-db.mjs';
const portArg=process.argv.indexOf('--port'),root=resolve('public'),port=Number(process.env.PORT||(portArg>=0?process.argv[portArg+1]:3000)),env={...process.env,DB:openLocalDatabase()},buckets=new Map();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.ico':'image/x-icon'};
createServer(async(req,res)=>{try{const base=process.env.PUBLIC_ORIGIN||`http://${req.headers.host||'localhost:'+port}`,url=new URL(req.url,base);if(url.pathname.startsWith('/api/')){
 const handler={'/api/chat':handleChat,'/api/feedback':handleFeedback,'/api/status':handleStatus,'/api/election':handleElection,'/api/brechas':handleBrechas}[url.pathname];if(!handler){res.writeHead(404);res.end();return}
 if(url.pathname==='/api/chat'){const now=Date.now(),ip=req.socket.remoteAddress;let b=buckets.get(ip);if(!b||b.until<now)b={count:0,until:now+60000};buckets.set(ip,b);if(++b.count>8){res.writeHead(429,{'Content-Type':'application/json','Retry-After':'60'});res.end(JSON.stringify({error:'Demasiadas preguntas. Espera un minuto.'}));return}}
 const chunks=[];let bytes=0;const bodyLimit=url.pathname==='/api/chat'?1_500_000:40000;for await(const chunk of req){bytes+=chunk.length;if(bytes>bodyLimit){res.writeHead(413);res.end();return}chunks.push(chunk)}const abort=new AbortController();res.on('close',()=>{if(!res.writableEnded)abort.abort()});const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks),signal:abort.signal});const response=await handler(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));if(response.body)for await(const chunk of response.body){if(res.destroyed)break;res.write(chunk)}res.end();return}
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}const path=resolve(root,'.'+decodeURIComponent(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));if(!path.startsWith(root+'/')){res.writeHead(403);res.end();return}const data=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:data)
 }catch{if(!res.headersSent)res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(req.method==='HEAD'?undefined:await readFile(resolve(root,'404.html')))}}).listen(port,()=>console.log(`España.es en http://localhost:${port}`));
