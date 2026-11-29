const supabaseBase='https://vwejghgsnibjbqkuhklv.supabase.co';
const electionHeaders={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};

function electionJson(data,status=200){return Response.json(data,{status,headers:electionHeaders})}

async function latestPublished(table,key,env){
 const url=new URL(`/rest/v1/${table}`,env.SUPABASE_URL||supabaseBase);
 url.searchParams.set('select','*');
 url.searchParams.set('publicado','eq.true');
 url.searchParams.set('order','fecha_dato.desc');
 url.searchParams.set('limit','1');
 const response=await fetch(url,{headers:{apikey:env.SUPABASE_FEEDBACK_ANON_KEY,Authorization:`Bearer ${env.SUPABASE_FEEDBACK_ANON_KEY}`},signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw new Error(`Supabase ${key} query failed`);
 const rows=await response.json();
 return Array.isArray(rows)?rows[0]??null:null;
}

export async function handleElection(request,env={}){
 if(request.method!=='GET')return electionJson({error:'Método no permitido.'},405);
 const key=env.SUPABASE_FEEDBACK_ANON_KEY;
 if(!key)return electionJson({error:'La conexión de datos no está configurada.'},503);
 try{
  const [participacion,resultados]=await Promise.all([
   latestPublished('espana_29n_participacion','participación',env),
   latestPublished('espana_29n_resultados','resultados',env)
  ]);
  return electionJson({participacion,resultados});
 }catch{return electionJson({error:'Los datos electorales no están disponibles ahora.'},503)}
}
