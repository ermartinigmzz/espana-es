/** MCP HTTP de datos públicos españoles (sin clave), al margen de Reforma Digital.
 * Desktop: también `es-ine` y `dgt` vía uvx en `.cursor/mcp.json` / `.vscode/mcp.json`.
 * Producción: solo HTTP; INE oficial y DGT stdio no se levantan aquí (sigue Reforma `/ine` y `/trafico`).
 * SpainOS: sin MCP público; logo en assets para uso futuro (llms.txt solo citación).
 */
const SERVERS={
 'como-va-espana':{
  url:'https://comovaespana.es/mcp',
  logo:'assets/como-va-espana.png',
  title:'Cómo va España',
  site:'https://comovaespana.es/'
 },
 'adonde-van-mis-impuestos':{
  url:'https://adonde-van-mis-impuestos.vercel.app/api/mcp',
  logo:'assets/adonde-van-mis-impuestos.png',
  title:'A dónde van mis impuestos',
  site:'https://adonde-van-mis-impuestos.vercel.app/'
 }
};

export const SPAIN_MCP_LOGOS={
 comoVa:SERVERS['como-va-espana'].logo,
 impuestos:SERVERS['adonde-van-mis-impuestos'].logo,
 esIne:'assets/es-ine.png',
 dgt:'assets/dgt.png',
 spainos:'assets/spainos.png'
};
export const SPAIN_MCP_STATUS='Obteniendo datos públicos de España…';

const CITIES=['Madrid','Barcelona','Valencia','Sevilla','Zaragoza','Málaga','Malaga','Murcia','Palma','Bilbao','Alicante','Córdoba','Cordoba','Valladolid','Vigo','Gijón','Gijon','Granada','Oviedo','Pamplona','Almería','Almeria','Santander','Burgos','Salamanca','Huelva','Logroño','Logrono','Badajoz','León','Leon','Tarragona','Cádiz','Cadiz','Lleida','Toledo','Girona','Lugo','Cáceres','Caceres'];

function pickCity(text){
 const raw=text||'';
 for(const city of CITIES){if(new RegExp(`\\b${city.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'i').test(raw))return city}
 return null;
}

function clip(value,max=3500){const s=typeof value==='string'?value:JSON.stringify(value);return s.length>max?s.slice(0,max)+'…':s}

function parseMcpBody(raw){
 try{return JSON.parse(raw)}catch{
  const line=String(raw).split('\n').find(l=>l.startsWith('data:'));
  if(!line)throw Error('Respuesta MCP inválida');
  return JSON.parse(line.slice(5));
 }
}

/** POST Streamable HTTP (JSON o SSE), igual que Reforma Instinct. */
export async function callSpainMcp(serverKey,method,params={},fetcher=fetch,signal){
 const server=SERVERS[serverKey];
 if(!server||!['tools/list','tools/call','initialize'].includes(method))throw Error('Consulta MCP no permitida');
 const scoped=signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000);
 const res=await fetcher(server.url,{
  method:'POST',
  headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream','User-Agent':'espana-es/0.1'},
  body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),
  signal:scoped
 });
 if(!res.ok)throw Error('MCP no disponible');
 const data=parseMcpBody(await res.text());
 if(data.error||data.result?.isError)throw Error('La herramienta MCP no pudo responder');
 return data.result;
}

function toolText(result){
 if(!result)return '';
 if(typeof result==='string')return result;
 const parts=(result.content||[]).map(c=>c?.text||c?.resource?.text||'').filter(Boolean);
 if(parts.length)return parts.join('\n');
 return JSON.stringify(result);
}

/** Hasta 2 consultas HTTP relevantes (indicadores / impuestos-gasto). */
export function planSpainMcpJobs(question){
 const q=(question||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const city=pickCity(question);
 const jobs=[];
 const push=(label,server,tool,args,source)=>(jobs.length<2)&&jobs.push({label,server,tool,args,source});

 const impuestos=/(\bimpuestos?\b|\bfiscal(idad)?\b|\birpf\b|\biva\b|\bcuna fiscal\b|\bgasto publico\b|\bgastos? (del )?estado\b|\bpresupuest[oa]s? municipal(es)?\b|\bpresupuesto(s)? (del )?ayuntamiento\b|\brecaudacion\b|\bsalario(s)?\b|\bsueldo(s)?\b|\bcoste de la vida\b|\bipc\b|\binflacion\b|\ba donde van mis impuestos\b|\badonde van mis impuestos\b)/.test(q)
  ||(/\baeat\b/.test(q)&&/\b(impuesto|irpf|iva|recaudacion|fiscal)\b/.test(q));
 const comoVa=/(\bcomo va espana\b|\bcomo va la economia\b|\bindicador(es)?\b|\bestadistic(a|as)\b|\bdatos (oficiales|publicos)\b|\bpib\b|\bdeuda publica\b|\bdeficit\b|\bafiliacion\b|\bparo\b|\bpension(es)?\b|\bencuesta(s)? cis\b|\bbalance (del )?gobierno\b)/.test(q)
  ||(/\b(economia|empleo|vivienda|demografia|desigualdad)\b/.test(q)&&/\b(dato|datos|cifra|cifras|evolucion|serie)\b/.test(q));

 if(impuestos){
  if(/\b(municipio|ayuntamiento|presupuesto municipal|gasto municipal)\b/.test(q)||city){
   push('Municipio · impuestos/gasto','adonde-van-mis-impuestos','get_municipality',{query:city||'Madrid',include_detail:true},{title:'A dónde van mis impuestos · municipio',url:SERVERS['adonde-van-mis-impuestos'].site});
  }else if(/\b(salario|sueldo|neto|bruto|nomina)\b/.test(q)){
   push('Salarios y poder adquisitivo','adonde-van-mis-impuestos','get_spain_overview',{horizon:'8y'},{title:'A dónde van mis impuestos · overview',url:SERVERS['adonde-van-mis-impuestos'].site});
  }else if(/\b(ipc|inflacion|coste de la vida|precios)\b/.test(q)){
   push('Coste de la vida / IPC','adonde-van-mis-impuestos','get_cost_of_living',{},{title:'A dónde van mis impuestos · coste de la vida',url:SERVERS['adonde-van-mis-impuestos'].site});
  }else if(/\b(impuesto|irpf|iva|recaudacion|aeat|fiscal)\b/.test(q)){
   push('Impuestos y recaudación','adonde-van-mis-impuestos','get_taxes_and_revenue',{},{title:'A dónde van mis impuestos · fiscal',url:SERVERS['adonde-van-mis-impuestos'].site});
  }else if(/\b(gasto|subvenci|partida|programa)\b/.test(q)){
   const query=/\bvivienda\b/.test(q)?'vivienda':(/\beducacion\b/.test(q)?'educacion':(/\bsanidad\b/.test(q)?'sanidad':'gasto'));
   push('Gasto público','adonde-van-mis-impuestos','search_spending',{query,limit:8},{title:'A dónde van mis impuestos · gasto',url:SERVERS['adonde-van-mis-impuestos'].site});
  }else{
   push('Overview fiscal y social','adonde-van-mis-impuestos','get_spain_overview',{horizon:'both'},{title:'A dónde van mis impuestos',url:SERVERS['adonde-van-mis-impuestos'].site});
  }
 }

 if(comoVa){
  if(/\bcomo va (espana|la economia)\b/.test(q)||/\bresumen\b/.test(q)){
   push('Resumen Cómo va España','como-va-espana','resumen_de_espana',{},{title:'Cómo va España',url:SERVERS['como-va-espana'].site});
  }else{
   const consulta=/\bparo\b/.test(q)?'paro':(/\bpib\b/.test(q)?'PIB':(/\bipc\b|\binflacion\b/.test(q)?'inflación':(/\bvivienda\b/.test(q)?'vivienda':(/\bpension\b/.test(q)?'pensiones':'economía'))));
   push('Indicadores Cómo va España','como-va-espana','buscar_indicadores',{consulta,limite:5},{title:'Cómo va España · indicadores',url:SERVERS['como-va-espana'].site});
  }
 }

 return jobs.slice(0,2);
}

export function spainMcpLikely(question){return planSpainMcpJobs(question).length>0}

export async function gatherSpainMcpContext(question,fetcher=fetch,signal){
 const jobs=planSpainMcpJobs(question);
 if(!jobs.length)return null;
 const results=await Promise.all(jobs.map(async j=>{
  try{
   const data=await callSpainMcp(j.server,'tools/call',{name:j.tool,arguments:j.args||{}},fetcher,signal);
   return {...j,ok:true,data,logo:SERVERS[j.server].logo,name:SERVERS[j.server].title};
  }catch{
   return {...j,ok:false,logo:SERVERS[j.server].logo,name:SERVERS[j.server].title};
  }
 }));
 const ok=results.filter(r=>r.ok);
 if(!ok.length)return null;
 const text=ok.map(r=>`### ${r.label}\nFuente: ${r.source.title}\n${clip(toolText(r.data))}`).join('\n\n');
 const sources=ok.map(r=>({title:r.source.title,url:r.source.url}));
 const logos=[...new Set(ok.map(r=>r.logo))];
 const identities=ok.map(r=>({name:r.name,logo:r.logo}));
 return {text,sources,logos,identities};
}
