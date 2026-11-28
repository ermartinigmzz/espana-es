/** Solo lectura vía Instinct HTTP de Reforma Digital (sin clave). */
const BASE='https://reforma-digital.es/mcp';
const CITIES=['Madrid','Barcelona','Valencia','Sevilla','Zaragoza','Málaga','Malaga','Murcia','Palma','Las Palmas','Bilbao','Alicante','Córdoba','Cordoba','Valladolid','Vigo','Gijón','Gijon','Hospitalet','Vitoria','Granada','Elche','Oviedo','Badalona','Cartagena','Terrassa','Jerez','Sabadell','Móstoles','Mostoles','Alcalá','Alcala','Pamplona','Fuenlabrada','Almería','Almeria','Leganés','Leganes','Santander','Castellón','Castellon','Burgos','Albacete','Getafe','Salamanca','Huelva','Logroño','Logrono','Badajoz','San Sebastián','Donostia','León','Leon','Tarragona','Cádiz','Cadiz','Lleida','Marbella','Santa Cruz','Mataró','Mataro','Dos Hermanas','Torrejón','Torrejon','Parla','Algeciras','León','Jaén','Jaen','Ourense','Reus','Girona','Lugo','Santiago','Cáceres','Caceres','Toledo','Guadalajara','Ávila','Avila','Segovia','Cuenca','Soria','Palencia','Zamora','Pontevedra','Ferrol'];
export const REFORMA_LOGO='assets/reforma-digital.svg';
export const REFORMA_STATUS='Obteniendo datos de Reforma Digital…';

function yesterday(){const d=new Date();d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10)}
function pickCity(text){
 const raw=text||'';
 for(const city of CITIES){if(new RegExp(`\\b${city.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`,'i').test(raw))return city}
 return null;
}
export const REFORMA_SERVERS=['congreso','renfe','boe','ine','eustat','catastro','municipios','carburantes','red-electrica','alsa','contratacion','subvenciones','trafico','idescat','borme','presupuestos','serpavi'];
export async function callReformaMcp(server,method,params={},fetcher=fetch,signal){
 if(!REFORMA_SERVERS.includes(server)||!['tools/list','tools/call'].includes(method))throw Error('Consulta MCP no permitida');
 const url=BASE+'/'+server;
 const res=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10000)]):AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('MCP no disponible');const raw=await res.text();let data;
 try{data=JSON.parse(raw)}catch{const line=raw.split('\n').find(l=>l.startsWith('data:'));if(!line)throw Error('Respuesta MCP inválida');data=JSON.parse(line.slice(5));}
 if(data.error||data.result?.isError)throw Error('La herramienta MCP no pudo responder');return data.result;
}
async function getJson(path,params={},fetcher=fetch,signal){
 const [server,tool]=path.split('/').filter(Boolean);
 const rest={indice_congreso:'',buscar_votaciones:'/votaciones',buscar_preguntas:'/preguntas',buscar_sesiones:'/sesiones'};
 const url=new URL(server==='congreso'&&Object.hasOwn(rest,tool)?'https://reforma-digital.es/api/congreso'+rest[tool]:BASE+path);
 for(const [k,v] of Object.entries(params))if(v!=null&&v!=='')url.searchParams.set(k,String(v));
 const scoped=signal?AbortSignal.any([signal,AbortSignal.timeout(12000)]):AbortSignal.timeout(12000);
 try{const res=await fetcher(url,{headers:{Accept:'application/json'},signal:scoped});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();return {ok:true,path,url:url.href,data};}
 catch{try{const data=await callReformaMcp(server,'tools/call',{name:tool,arguments:params},fetcher,signal);return {ok:true,path,url:BASE+'/'+server,data};}catch{return {ok:false,path,error:'Fuente no disponible'};}}
}

function clipReforma(value,max=3500){const s=typeof value==='string'?value:JSON.stringify(value);return s.length>max?s.slice(0,max)+'…':s}

/** Planifica hasta 2 consultas públicas relevantes al mensaje. */
export function planReformaJobs(question){
 const q=(question||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const city=pickCity(question);
 const jobs=[];
 const push=(label,path,params,source)=>(jobs.length<3)&&jobs.push({label,path,params,source});

 if(/preguntas? parlamentarias?|preguntas? (al|del) gobierno/.test(q))push('Preguntas parlamentarias','/congreso/buscar_preguntas',{q:/vivienda/.test(q)?'vivienda':undefined,limite:5},{title:'Congreso · Escaño Abierto · CC BY 4.0',url:'https://reforma-digital.es/api/congreso/preguntas'});
 if(/indice.*congreso|biblioteca.*congreso/.test(q))push('Índice del Congreso','/congreso/indice_congreso',{},{title:'Congreso · Escaño Abierto · CC BY 4.0',url:'https://reforma-digital.es/api/congreso'});
 if(/\b(pvpc|precio de la luz|precio luz|electricidad|kwh)\b/.test(q))push('Precio de la luz (PVPC)','/red-electrica/precio_luz',{},{title:'Red Eléctrica · PVPC',url:'https://reforma-digital.es'});
 if(/\b(alquiler|renta media|serpavi|precio del alquiler)\b/.test(q))push('Alquiler SERPAVI','/serpavi/buscar_municipio',{nombre:city||'Madrid'},{title:'SERPAVI · índice de alquiler',url:'https://reforma-digital.es'});
 if(/\b(boe|real decreto|bolet[ií]n oficial|ley vigente|normativa)\b/.test(q))push('Sumario BOE','/boe/sumario_boe',{fecha:yesterday()},{title:'BOE · sumario',url:'https://www.boe.es'});
 if(/\b(ipc|inflacion|paro|poblacion|ine|empleo)\b/.test(q))push('INE','/ine/buscar_operacion',{q:/\bipc\b/.test(q)?'IPC':/\bparo\b/.test(q)?'paro':'población'},{title:'INE',url:'https://www.ine.es'});
 if(/\b(renfe|ave|cercanias|retraso(s)? de tren|trenes con retraso)\b/.test(q))push('Retrasos Renfe','/renfe/list_delays',{},{title:'Renfe · retrasos',url:'https://reforma-digital.es'});
 if(/\b(alsa|autobus(es)?|autocar(es)?)\b/.test(q))push('Paradas ALSA','/alsa/find_stops',{query:city||'Madrid'},{title:'ALSA · paradas',url:'https://reforma-digital.es'});
 if(/\b(trafico|retenci[oó]n|accidente|dgt|atasco)\b/.test(q))push('Tráfico DGT','/trafico/buscar_incidencias',{provincia:city||'Madrid',limite:8},{title:'DGT · incidencias',url:'https://reforma-digital.es'});
 if(/\b(subvenci[oó]n|subvenciones|ayuda(s)? p[uú]blica|convocatoria)\b/.test(q))push('Subvenciones','/subvenciones/buscar_convocatorias',{texto:/\bvivienda\b/.test(q)?'vivienda':(/\bempleo\b/.test(q)?'empleo':'ayuda'),abiertas:'true'},{title:'Subvenciones · BDNS',url:'https://reforma-digital.es'});
 if(/\b(licitaci[oó]n|contrato p[uú]blico|contrataci[oó]n)\b/.test(q))push('Licitaciones','/contratacion/buscar_licitaciones',{texto:/\bvivienda\b/.test(q)?'vivienda':'obra',limite:5},{title:'Contratación del Sector Público',url:'https://reforma-digital.es'});
 if(/\b(presupuesto(s)? (del )?estado|pge|igae)\b/.test(q))push('Presupuestos','/presupuestos/resumen_presupuesto',{},{title:'Presupuestos Generales del Estado',url:'https://reforma-digital.es'});
 if(/\b(gasolina|diesel|gas[oó]leo|carburante|gasolinera)\b/.test(q))push('Carburantes','/carburantes/buscar_municipio',{nombre:city||'Madrid'},{title:'Precios de carburantes',url:'https://reforma-digital.es'});
 if(/\b(votaci[oó]n|congreso|diputad|pleno)\b/.test(q))push('Congreso','/congreso/buscar_votaciones',{q:/\bvivienda\b/.test(q)?'vivienda':(/\bsanidad\b/.test(q)?'sanidad':'ley'),limite:5},{title:'Congreso · Escaño Abierto',url:'https://reforma-digital.es'});
 if(/\b(deuda municipal|pago a proveedores|sueldo alcalde|presupuesto municipal)\b/.test(q))push('Municipios','/municipios/clasificacion',{municipio:city||'Madrid'},{title:'Ayuntamientos',url:'https://reforma-digital.es'});
 if(/\b(borme|registro mercantil|constituci[oó]n de empresa)\b/.test(q))push('BORME','/borme/sumario_borme',{fecha:yesterday()},{title:'BORME',url:'https://www.boe.es'});
 if(/\b(eustat|euskadi|pais vasco|bizkaia|gipuzkoa|araba|alava)\b/.test(q))push('Eustat','/eustat/buscar_tabla',{q:/\bpoblacion\b/.test(q)?'población':(/\bempleo\b/.test(q)?'empleo':'turismo')},{title:'Eustat · Euskadi',url:'https://reforma-digital.es'});
 if(/\b(idescat|catalu[nñ]a|catalunya|barcelona|girona|lleida|tarragona)\b/.test(q)&&/\b(estadistic|poblacion|empleo|afiliacion|nacimientos)\b/.test(q))push('Idescat','/idescat/buscar_tabla',{q:/\bpoblacion\b/.test(q)?'población':(/\bempleo\b/.test(q)?'empleo':'población')},{title:'Idescat · Cataluña',url:'https://reforma-digital.es'});
 const ref=(question||'').match(/\b([0-9]{7}[A-Z]{2}[0-9]{4}[A-Z](?:[0-9]{4}[A-Z]{2})?)\b/i);
 if(ref)push('Catastro','/catastro/ver_inmueble',{referencia:ref[1].toUpperCase()},{title:'Catastro',url:'https://www.sedecatastro.gob.es'});

 return jobs.slice(0,2);
}

export function reformaLikely(question){return planReformaJobs(question).length>0}

/** Selecciona hasta 2 consultas públicas relevantes al mensaje. */
export async function gatherReformaContext(question,fetcher=fetch,signal){
 const jobs=planReformaJobs(question);
 if(!jobs.length)return null;
 const results=await Promise.all(jobs.map(j=>getJson(j.path,j.params,fetcher,signal).then(r=>({...j,...r}))));
 const ok=results.filter(r=>r.ok);
 if(!ok.length)return null;
 const text=ok.map(r=>`### ${r.label}\nFuente: ${r.source.title}\n${clipReforma(r.data)}`).join('\n\n');
 const sources=ok.map(r=>({title:r.source.title,url:r.url}));
 return {text,sources};
}
