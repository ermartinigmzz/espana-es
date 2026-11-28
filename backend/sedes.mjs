/** Inventario de sedes/portales + lectura acotada del catálogo de Salamanca. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const ROOT=dirname(fileURLToPath(import.meta.url));
const FETCH_MS=12000;
const MAX_BODY=900_000;
const MAX_MATCHES=5;
const MAX_CATALOG_HITS=6;

function loadInventory(){
 if(globalThis.ADMIN_SEDES_INVENTORY)return globalThis.ADMIN_SEDES_INVENTORY;
 try{
  return JSON.parse(readFileSync(join(ROOT,'../data/admin-sedes-sources.json'),'utf8'));
 }catch{
  return {version:0,complete:false,notes:'Inventario no disponible.',sources:[]};
 }
}

function normalize(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}

function tokens(text){
 return normalize(text).match(/[a-z0-9]+/g)?.filter(t=>t.length>2)||[];
}

function clip(value,max=220){
 const s=String(value||'').replace(/\s+/g,' ').trim();
 return s.length>max?s.slice(0,max)+'…':s;
}

function stripHtml(html){
 return String(html||'')
  .replace(/<script[\s\S]*?<\/script>/gi,' ')
  .replace(/<style[\s\S]*?<\/style>/gi,' ')
  .replace(/<[^>]+>/g,' ')
  .replace(/&nbsp;/g,' ')
  .replace(/&amp;/g,'&')
  .replace(/&quot;/g,'"')
  .replace(/&#39;/g,"'")
  .replace(/&lt;/g,'<')
  .replace(/&gt;/g,'>')
  .replace(/\s+/g,' ')
  .trim();
}

function wantsSedes(question){
 const q=normalize(question);
 return /\b(sede|sedes|portal|portales|tramite|tramites|procedimiento|procedimientos|catalogo|ayuntamiento|diputacion|administracion electronica|carpeta ciudadana|donde tramit|donde presentar|organismo|ministerio)\b/.test(q)
  ||/\b(aeat|dgt|sepe|inss|seguridad social|catastro|boe|fnmt|imserso|oager)\b/.test(q)
  ||/\b(recaudacion|impuestos?|tributos?|ibi|plusvalia|autoliquidacion|pago a la carta)\b/.test(q)
  ||/\bsalamanca\b/.test(q);
}

/** Preguntas de enrutado a sedes oficiales: no deben competir con el corpus de propuestas. */
export function prefersOfficialSedes(question){
 const q=normalize(question);
 if(/\b(propone|propuesta|casa\s?47|epadron|mi carpeta)\b/.test(q))return false;
 return /\b(sede electronica|sedes electronicas|catalogo|donde tramit|donde presentar)\b/.test(q)
  ||(/\bsede\b/.test(q)&&/\b(aeat|dgt|sepe|inss|seguridad social|catastro|boe|fnmt|imserso|salamanca|ayuntamiento|oager)\b/.test(q))
  ||/\boager\b/.test(q)
  ||(/\bsalamanca\b/.test(q)&&/\b(tramite|tramites|catalogo|procedimiento|ayuntamiento|empadron|padron|volante|recaudacion|impuesto|tributo|ibi|plusvalia)\b/.test(q));
}

function wantsOager(question){
 const q=normalize(question);
 return /\boager\b/.test(q)
  ||(/\bsalamanca\b/.test(q)&&/\b(recaudacion|impuestos?|tributos?|ibi|plusvalia|autoliquidacion|pago a la carta|o\.?a\.?g\.?e\.?r)\b/.test(q));
}

function scoreSource(source,queryTokens,raw){
 const hay=normalize([source.name,source.scope,source.kind,...(source.aliases||[])].join(' '));
 let score=0;
 for(const t of queryTokens){
  if(hay.split(/[^a-z0-9]+/).includes(t))score+=3;
  else if(t.length>3&&hay.includes(t))score+=1;
 }
 // Prefer exact name mentions in the free text.
 const name=normalize(source.name);
 if(name.length>3&&raw.includes(name))score+=4;
 if(source.verification==='live_catalog_read_enabled')score+=0.5;
 return score;
}

function matchInventory(question,inventory){
 const raw=normalize(question);
 const queryTokens=tokens(question).filter(t=>!['sede','sedes','portal','donde','como','tramite','tramites','electronica','administracion','publica'].includes(t));
 if(!queryTokens.length&&!/\bsalamanca\b/.test(raw))return [];
 const scored=(inventory.sources||[]).map(source=>({source,score:scoreSource(source,queryTokens,raw)}))
  .filter(x=>x.score>=3)
  .sort((a,b)=>b.score-a.score||a.source.name.localeCompare(b.source.name,'es'));
 return scored.slice(0,MAX_MATCHES).map(x=>x.source);
}

function catalogUrlFor(source,inventory){
 if(source.catalog_url)return source.catalog_url;
 if(inventory.salamanca_catalog_example&&/ayuntamiento de salamanca/i.test(source.name))return inventory.salamanca_catalog_example;
 return null;
}

function wantsSalamancaCatalog(question,matches){
 const q=normalize(question);
 if(!/\bsalamanca\b/.test(q))return false;
 if(/\b(catalogo|tramite|tramites|procedimiento|empadron|padron|volante|ayuntamiento|sede)\b/.test(q))return true;
 return matches.some(s=>s.verification==='live_catalog_read_enabled'||/ayuntamiento de salamanca/i.test(s.name));
}

async function fetchText(url,fetcher,signal){
 const ctrl=new AbortController();
 const timer=setTimeout(()=>ctrl.abort(),FETCH_MS);
 if(signal){
  if(signal.aborted)ctrl.abort();
  else signal.addEventListener('abort',()=>ctrl.abort(),{once:true});
 }
 try{
  const res=await fetcher(url,{
   headers:{Accept:'text/html,application/json;q=0.9,*/*;q=0.8','User-Agent':'Espana.es/1.0 (consulta publica; sin credenciales)'},
   signal:ctrl.signal,
   redirect:'follow'
  });
  if(!res.ok)return {ok:false,error:`HTTP ${res.status}`};
  const reader=res.body?.getReader?.();
  if(!reader){
   const text=await res.text();
   if(text.length>MAX_BODY)return {ok:false,error:'respuesta demasiado grande'};
   return {ok:true,text};
  }
  const chunks=[];
  let size=0;
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>MAX_BODY){await reader.cancel().catch(()=>{});return {ok:false,error:'respuesta demasiado grande'}}
   chunks.push(value);
  }
  const merged=new Uint8Array(size);
  let offset=0;
  for(const chunk of chunks){merged.set(chunk,offset);offset+=chunk.byteLength}
  return {ok:true,text:new TextDecoder().decode(merged)};
 }catch(err){
  return {ok:false,error:err.name==='AbortError'?'timeout':String(err.message||err)};
 }finally{clearTimeout(timer)}
}

/** Extrae dataset_CATSERV embebido en la página pública del catálogo STA. */
export function parseSalamancaCatalog(html){
 const marker='var dataset_CATSERV = ';
 const start=html.indexOf(marker);
 if(start<0)return [];
 let i=start+marker.length;
 while(i<html.length&&/\s/.test(html[i]))i++;
 if(html[i]!=='[')return [];
 let depth=0,inStr=false,esc=false;
 for(let j=i;j<html.length;j++){
  const ch=html[j];
  if(inStr){
   if(esc)esc=false;
   else if(ch==='\\')esc=true;
   else if(ch==='"')inStr=false;
   continue;
  }
  if(ch==='"'){inStr=true;continue}
  if(ch==='[')depth++;
  else if(ch===']'){
   depth--;
   if(depth===0){
    try{return JSON.parse(html.slice(i,j+1))}catch{return []}
   }
  }
 }
 return [];
}

function expandAdminToken(token){
 if(token.startsWith('empadron')||token.startsWith('padron'))return ['empadron','padron','volante'];
 if(token.startsWith('volante'))return ['volante','empadron','padron'];
 return [token];
}

function searchCatalog(items,question){
 const qTokens=[...new Set(tokens(question)
  .filter(t=>!['salamanca','ayuntamiento','catalogo','sede','tramite','tramites','procedimiento','procedimientos','donde','como','solicitud','solicitar'].includes(t))
  .flatMap(expandAdminToken))];
 const scored=items.map(item=>{
  const name=normalize(`${item.name||''} ${item.code||''}`);
  const desc=normalize(stripHtml(item.descriptionExt||''));
  const nameParts=name.split(/[^a-z0-9]+/);
  let score=0;
  for(const t of qTokens){
   if(nameParts.includes(t)||nameParts.some(p=>p.startsWith(t)&&t.length>=5))score+=6;
   else if(t.length>3&&name.includes(t))score+=4;
   else if(desc.split(/[^a-z0-9]+/).includes(t))score+=1; // requisito en ficha ≠ tema del trámite
  }
  return {item,score};
 }).filter(x=>x.score>=4).sort((a,b)=>b.score-a.score||String(a.item.name).localeCompare(String(b.item.name),'es'));
 if(scored.length)return scored.slice(0,MAX_CATALOG_HITS).map(x=>x.item);
 // Sin términos específicos: devolver una muestra alfabética corta.
 return [...items].sort((a,b)=>String(a.name).localeCompare(String(b.name),'es')).slice(0,MAX_CATALOG_HITS);
}

function detailUrl(dboid){
 return `https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=${encodeURIComponent(dboid)}`;
}

async function readSalamancaCatalog(question,fetcher,signal,inventory){
 const url=inventory.salamanca_catalog_example
  ||'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/doEvent?APP_CODE=STA&PAGE_CODE=CATALOGO';
 const fetched=await fetchText(url,fetcher,signal);
 if(!fetched.ok)return {ok:false,error:fetched.error,url};
 const items=parseSalamancaCatalog(fetched.text);
 if(!items.length)return {ok:false,error:'catálogo no parseable',url};
 const hits=searchCatalog(items,question);
 return {ok:true,url,total:items.length,hits};
}

/**
 * Contexto atribuido para el chat: coincidencias del inventario y, si procede,
 * lectura pública del catálogo de Salamanca. No scrapea hosts no activados.
 */
export async function gatherSedesContext(question,fetcher=fetch,signal){
 if(!wantsSedes(question))return null;
 const inventory=loadInventory();
 const matches=matchInventory(question,inventory);
 const parts=[];
 const sources=[];

 // Si la pregunta es de recaudación/OAGER y no entró por score, forzar la entrada del inventario.
 if(wantsOager(question)){
  const oager=(inventory.sources||[]).find(s=>/oager/i.test(s.name)||/oager\.com/i.test(s.url));
  if(oager&&!matches.some(s=>s.url===oager.url))matches.unshift(oager);
 }

 if(matches.length){
  parts.push('### Sedes / portales coincidentes (inventario)\n'+
   'Aviso: el inventario está incompleto y la mayoría de hosts no están validados en vivo. Se ofrecen enlaces atribuidos, no un trámite ejecutado.\n'+
   matches.map(s=>{
    const verify=s.verification||'unknown';
    const catalog=catalogUrlFor(s,inventory);
    sources.push({title:`${s.name} · sede/portal`,url:s.url});
    if(catalog)sources.push({title:`${s.name} · catálogo`,url:catalog});
    if(s.sede_url)sources.push({title:`${s.name} · sede electrónica`,url:s.sede_url});
    for(const rel of s.related_urls||[])sources.push({title:`${s.name} · recurso`,url:rel});
    const related=(s.related_urls||[]).length?`\n  Recursos públicos: ${(s.related_urls||[]).join(' | ')}`:'';
    const sede=s.sede_url?`\n  Sede electrónica: ${s.sede_url}`:'';
    return `- ${s.name} (${s.scope||'n/d'}, ${s.kind||'n/d'})\n  URL: ${s.url}\n  Verificación: ${verify}${catalog?`\n  Catálogo: ${catalog}`:''}${sede}${related}\n  Fuente del inventario: ${s.source||'n/d'}`;
   }).join('\n'));
 }

 if(wantsOager(question)){
  parts.push('### OAGER · recaudación (Ayuntamiento de Salamanca)\n'+
   'Organismo Autónomo de Gestión Económica y Recaudación. Portal público: https://www.oager.com/\n'+
   'Sede electrónica (trámites con certificado / ventanilla): https://oager.net\n'+
   'Enlaces públicos útiles (sin presentar el trámite desde España.es):\n'+
   '- Calendario del contribuyente: https://www.oager.com/ciudadano/calendario-tributo.aspx\n'+
   '- Autoliquidaciones: https://www.oager.com/oficinavirtual/autoliquidaciones.aspx?ID=35\n'+
   '- Formularios: https://www.oager.com/contenidos.aspx?ID=174\n'+
   '- Pago a la Carta: https://oager.net/Private/PagoCarta\n'+
   'No scrapear áreas privadas ni pedir datos fiscales. Remite a OAGER o al Ayuntamiento.');
  sources.push(
   {title:'OAGER · portal',url:'https://www.oager.com/'},
   {title:'OAGER · sede electrónica',url:'https://oager.net'},
   {title:'OAGER · calendario del contribuyente',url:'https://www.oager.com/ciudadano/calendario-tributo.aspx'}
  );
 }

 if(wantsSalamancaCatalog(question,matches)){
  const catalog=await readSalamancaCatalog(question,fetcher,signal,inventory);
  if(catalog.ok){
   parts.push(`### Catálogo de procedimientos · Ayuntamiento de Salamanca\nFuente pública leída con timeout: ${catalog.url}\nProcedimientos indexados en la página: ${catalog.total}. Coincidencias o muestra:\n`+
    catalog.hits.map(h=>{
     const url=detailUrl(h.dboid);
     sources.push({title:`Salamanca · ${h.name}`,url});
     const desc=clip(stripHtml(h.descriptionExt||''),180);
     return `- ${h.name}${h.code?` (código ${h.code})`:''}\n  ${url}${desc?`\n  ${desc}`:''}`;
    }).join('\n'));
  }else{
   parts.push(`### Catálogo de Salamanca\nNo se pudo leer el catálogo en vivo (${catalog.error}). Enlace oficial: ${catalog.url}`);
   sources.push({title:'Catálogo · Ayuntamiento de Salamanca',url:catalog.url});
  }
 }

 if(!parts.length){
  // Pregunta genérica de sedes: apuntar a directorios transversales verificados.
  const dirs=(inventory.sources||[]).filter(s=>s.scope==='transversal'&&s.verification==='source_page_found').slice(0,4);
  if(!dirs.length)return null;
  parts.push('### Directorios oficiales de sedes\nNo hay coincidencia concreta en el inventario local. Consulta estos directorios públicos:\n'+
   dirs.map(s=>{
    sources.push({title:s.name,url:s.url});
    return `- ${s.name}: ${s.url}`;
   }).join('\n'));
 }

 // Deduplicate sources by URL
 const seen=new Set();
 const unique=[];
 for(const s of sources){
  if(!s?.url||seen.has(s.url))continue;
  seen.add(s.url);
  unique.push(s);
 }

 const disclaimer='\n\nAtribución: enlaces de administraciones públicas. España.es no presenta trámites ni sustituye la sede competente. Inventario completo: '+String(!!inventory.complete)+'.';
 return {text:parts.join('\n\n')+disclaimer,sources:unique.slice(0,12)};
}

export {loadInventory,matchInventory,wantsSedes,wantsSalamancaCatalog,wantsOager};
