const base=Deno.env.get('SUPABASE_URL')!;
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')||'{}').default;
const headers={apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'};
const buckets=new Map<string,{n:number,until:number}>();
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('Origin')||'';
 const allowed=['https://www.xn--espaa-es-g3a.es','https://xn--espaa-es-g3a.es','https://espana-es.vercel.app','https://espana-es-concepto.maartiiniik.chatgpt.site'];
 const cors={'Access-Control-Allow-Origin':allowed.includes(origin)?origin:allowed[0],'Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS','Vary':'Origin'};
 const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{...cors,'Cache-Control':'no-store'}});
 if(origin&&!allowed.includes(origin))return reply({error:'Origen no permitido.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method==='GET'){try{const r=await fetch(base+'/rest/v1/espana_feedback?select=id&limit=0',{headers});return reply({available:r.ok},r.ok?200:503)}catch{return reply({available:false},503)}}
 if(req.method!=='POST')return reply({error:'Método no permitido.'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Se requiere JSON.'},415);
 try{
 const reader=req.body?.getReader();if(!reader)return reply({error:'Falta el comentario.'},400);let size=0;const parts:Uint8Array[]=[];
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>16000){await reader.cancel();return reply({error:'Comentario demasiado largo.'},413)}parts.push(value)}
 const bytes=new Uint8Array(size);let at=0;for(const p of parts){bytes.set(p,at);at+=p.length}
 const d=JSON.parse(new TextDecoder().decode(bytes));const message=typeof d.message==='string'?d.message.trim():'';
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.id||'')||!['idea','problem','design','answer'].includes(d.category)||message.length<10||message.length>3000||d.website)return reply({error:'Revisa el comentario y su categoría.'},400);
 const page=new URL(d.page||'/',allowed[0]);if(page.origin!==allowed[0]||page.pathname.length>200)return reply({error:'Página no válida.'},400);
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown';const now=Date.now();if(buckets.size>5000)for(const [k,b]of buckets)if(b.until<now)buckets.delete(k);
 let b=buckets.get(ip);if(!b||b.until<now)b={n:0,until:now+60000};buckets.set(ip,b);if(++b.n>6)return reply({error:'Espera un minuto antes de volver a enviar.'},429);
 const url=base+'/rest/v1/espana_feedback';const record={id:d.id,category:d.category,message,page:page.pathname};
 const insert=await fetch(url+'?on_conflict=id',{method:'POST',headers:{...headers,Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify(record)});
 if(!insert.ok)return reply({error:'No se ha podido guardar. Reintenta el envío.'},503);
 const rows=await insert.json();if(rows.length)return reply({id:d.id},201);
 const existing=await fetch(url+'?id=eq.'+d.id+'&select=id,category,message,page',{headers});
 if(!existing.ok)return reply({error:'No se pudo confirmar el guardado.'},503);
 const saved=(await existing.json())[0];if(!saved||saved.category!==record.category||saved.message!==record.message||saved.page!==record.page)return reply({error:'La referencia ya corresponde a otro comentario.'},409);
 return reply({id:d.id});
 }catch{return reply({error:'No se pudo procesar el comentario.'},503)}
});
