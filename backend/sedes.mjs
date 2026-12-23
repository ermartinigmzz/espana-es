/** Inventario de sedes/portales + lectura acotada de catálogos municipales activados. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {
 procedureKind,expandAdminToken,catalogKindScoreDelta,
 isAltaCatalogTitle,isVolanteCatalogTitle,inventoryOfficialBoost,
 knownProcedureLinks
} from './search-quality.mjs';

const ROOT=dirname(fileURLToPath(import.meta.url));
const FETCH_MS=15000;
const MAX_BODY=900_000;
const MAX_MATCHES=5;
const MAX_CATALOG_HITS=6;

const STA_SALAMANCA_URLS=[
 'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO',
 'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/doEvent?APP_CODE=STA&PAGE_CODE=CATALOGO'
];

const CITY_CATALOGS={
 bilbao:{id:'bilbao',label:'Ayuntamiento de Bilbao',kind:'bilbao',host:'www.bilbao.eus',portal:'https://www.bilbao.eus',favicon:'https://www.bilbao.eus',
 urls:['https://www.bilbao.eus/cs/Satellite?c=Page&cid=1272990094999&language=es&pageid=1272990094999&pagename=Bilbaonet%2FPage%2FBIO_CatalogoTramites&perfil=ciudadano'],
 padronUrl:'https://www.bilbao.eus/cs/Satellite?c=Page&categoria=temas&cid=1279127425574&language=es&menuAcordeonActivo=-1&pageid=1279127425574&pagename=Bilbaonet%2FPage%2FBIO_ListadoServiciosSrvTram&perfil=ciudadano',cityRe:/\b(bilbao|bilbo)\b/},
 salamanca:{
  id:'salamanca',
  label:'Ayuntamiento de Salamanca',
  kind:'sta',
  host:'www.aytosalamanca.gob.es',
  portal:'https://www.aytosalamanca.gob.es',
  favicon:'https://www.aytosalamanca.gob.es',
  urls:STA_SALAMANCA_URLS,
  detail:(dboid)=>`https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=${encodeURIComponent(dboid)}`,
  cityRe:/\bsalamanca\b/
 },
 tarragona:{
  id:'tarragona',
  label:'Ajuntament de Tarragona',
  kind:'sta',
  host:'seu.tarragona.cat',
  portal:'https://seu.tarragona.cat',
  favicon:'https://seu.tarragona.cat',
  urls:['https://seu.tarragona.cat/sta/CarpetaPublic/doEvent?APP_CODE=STA&PAGE_CODE=CATALOGO','https://seu.tarragona.cat/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO'],
  detail:(dboid)=>`https://seu.tarragona.cat/sta/CarpetaPublic/doEvent?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=${encodeURIComponent(dboid)}`,
  cityRe:/\btarragona\b/
 },
 barcelona:{
  id:'barcelona',
  label:'Ajuntament de Barcelona',
  kind:'barcelona_tramits',
  host:'seuelectronica.ajuntament.barcelona.cat',
  portal:'https://seuelectronica.ajuntament.barcelona.cat',
  favicon:'https://www.barcelona.cat',
  urls:['https://seuelectronica.ajuntament.barcelona.cat/es/tramites-telematicos','https://seuelectronica.ajuntament.barcelona.cat/ca/tramits-telematics'],
  cityRe:/\bbarcelona\b/
 },
 madrid:{
  id:'madrid',
  label:'Ayuntamiento de Madrid',
  kind:'madrid_sede',
  host:'sede.madrid.es',
  portal:'https://sede.madrid.es/portal/site/tramites',
  favicon:'https://sede.madrid.es',
  urls:['https://sede.madrid.es/portal/site/tramites/menuitem.eb8b2522792ec841a1c1a1c184f1a5a0/?vgnextoid=d6e537c190180210VgnVCM100000c90da8c0RCRD&vgnextchannel=d6e537c190180210VgnVCM100000c90da8c0RCRD&vgnextfmt=default'],
  searchUrl:'https://sede.madrid.es/portal/site/tramites/menuitem.55349e3f0da533d9ed03ed030514a5a0/',
  searchVgn:'d4968173cec9c410VgnVCM100000171f5a0aRCRD',
  cityRe:/\bmadrid\b/
 }
};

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

function decodeEntities(s){
 return String(s||'')
  .replace(/&amp;/g,'&')
  .replace(/&quot;/g,'"')
  .replace(/&#39;|&apos;/g,"'")
  .replace(/&lt;/g,'<')
  .replace(/&gt;/g,'>')
  .replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n)))
  .replace(/&nbsp;/g,' ');
}

function cityMentioned(question){
 const q=normalize(question);
 return Object.values(CITY_CATALOGS).filter(c=>c.cityRe.test(q)).map(c=>c.id);
}

function wantsSedes(question){
 const q=normalize(question);
 return /\b(sede|sedes|portal|portales|tramite|tramites|procedimiento|procedimientos|catalogo|ayuntamiento|diputacion|administracion electronica|carpeta ciudadana|donde tramit|donde presentar|organismo|ministerio)\b/.test(q)
  ||/\b(aeat|dgt|sepe|inss|seguridad social|catastro|boe|fnmt|imserso|oager)\b/.test(q)
  ||/\b(recaudacion|impuestos?|tributos?|ibi|plusvalia|autoliquidacion|pago a la carta)\b/.test(q)
  ||cityMentioned(question).length>0 || matchMunicipalities(question,loadInventory()).length>0 || /\b(seg[.]?\s*social|tgss|sistema red)\b/.test(q);
}

/** Preguntas de enrutado a sedes oficiales: no deben competir con el corpus de propuestas. */
export function prefersOfficialSedes(question){
 const q=normalize(question);
 if(/\b(propone|propuesta|casa\s?47|epadron|mi carpeta|cncia|fuerza tecnologica)\b/.test(q))return false;
 const cities=[...cityMentioned(question),...matchMunicipalities(question,loadInventory())];
 return /\b(sede electronica|sedes electronicas|catalogo|donde tramit|donde presentar)\b/.test(q)
  ||(/\bsede\b/.test(q)&&/\b(aeat|dgt|sepe|inss|seguridad social|catastro|boe|fnmt|imserso|ayuntamiento|oager|salamanca|barcelona|madrid|tarragona)\b/.test(q))
  ||/\b(oager|seguridad social|seg[.]?\s*social|tgss|sistema red)\b/.test(q)
  ||(cities.length>0&&/\b(tramite|tramites|catalogo|procedimiento|ayuntamiento|empadronamiento|empadronar(?:me|se|te|nos|os)?|padron|volante|recaudacion|impuesto|tributo|ibi|plusvalia|sede)\b/.test(q));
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
 const name=normalize(source.name);
 if(name.length>3&&raw.includes(name))score+=4;
 if(source.verification==='live_catalog_read_enabled')score+=0.5;
 score+=inventoryOfficialBoost(source);
 return score;
}

function sourceCityIds(source){
 const hay=normalize([source.name,...(source.aliases||[])].join(' '));
 return Object.values(CITY_CATALOGS).filter(c=>c.cityRe.test(hay)).map(c=>c.id);
}

function matchInventory(question,inventory){
 const raw=normalize(question);
 const mentioned=cityMentioned(question);
 const queryTokens=tokens(question).filter(t=>!['sede','sedes','portal','donde','como','tramite','tramites','electronica','administracion','publica'].includes(t));
 if(!queryTokens.length&&!mentioned.length)return [];
 const scored=(inventory.sources||[]).map(source=>({source,score:scoreSource(source,queryTokens,raw)}))
  .filter(x=>{
   if(x.score<3)return false;
   if(/oager/i.test(x.source.name)&&!wantsOager(question))return false;
   // Sedes municipales con ciudad en el nombre: no colarlas por un alias genérico («empadronamiento»).
   if(x.source.scope==='municipal'&&!sourceCityIds(x.source).length&&!raw.includes(normalize(x.source.name))&&!(x.source.aliases||[]).some(a=>raw.includes(normalize(a))))return false;
   const cities=sourceCityIds(x.source);
   if(!cities.length)return true;
   if(cities.some(c=>mentioned.includes(c)))return true;
   return raw.includes(normalize(x.source.name));
  })
  .sort((a,b)=>b.score-a.score||a.source.name.localeCompare(b.source.name,'es'));
 return scored.slice(0,MAX_MATCHES).map(x=>x.source);
}

function catalogUrlFor(source,inventory){
 if(source.catalog_url)return source.catalog_url;
 if(inventory.salamanca_catalog_example&&/ayuntamiento de salamanca/i.test(source.name))return inventory.salamanca_catalog_example;
 return null;
}

function faviconForSource(source){
 if(source.favicon_url){
  // Rutas locales del sitio (p. ej. assets/logos-gub/…) o URLs https canónicas.
  if(!/^https?:\/\//i.test(source.favicon_url))return source.favicon_url;
  try{const u=new URL(source.favicon_url);u.protocol='https:';return u.origin}catch{return source.favicon_url}
 }
 try{const u=new URL(source.url);u.protocol='https:';return u.origin}catch{return null}
}

function isStaErrorPage(text){
 return /Faltan par[aá]metros necesarios para procesar la petici[oó]n/i.test(text)
  ||(/Mensaje de Error/i.test(text)&&!/dataset_CATSERV/i.test(text));
}

async function fetchText(url,fetcher,signal,{method='GET',headers={},body}={}){
 const ctrl=new AbortController();
 const timer=setTimeout(()=>ctrl.abort(),FETCH_MS);
 if(signal){
  if(signal.aborted)ctrl.abort();
  else signal.addEventListener('abort',()=>ctrl.abort(),{once:true});
 }
 try{
  let res;let current=url;
  for(let redirect=0;redirect<=3;redirect++){
   res=await fetcher(current,{
   method,
   headers:{
    Accept:'text/html,application/json;q=0.9,*/*;q=0.8',
    'User-Agent':'Espana.es/1.0 (consulta publica; sin credenciales)',
    ...headers
   },
   body,
   signal:ctrl.signal,
   redirect:'manual'
  });
   if(![301,302,303,307,308].includes(res.status))break;
   const next=new URL(res.headers.get('location')||'',current);
   if(next.protocol!=='https:'||next.host!==new URL(url).host||next.username||next.password||redirect===3)return {ok:false,error:'redirección no autorizada'};
   current=next.href;
  }
  if(!res.ok)return {ok:false,error:`HTTP ${res.status}`,status:res.status};
  const reader=res.body?.getReader?.();
  if(!reader){
   const text=await res.text();
   if(text.length>MAX_BODY)return {ok:false,error:'respuesta demasiado grande'};
   return {ok:true,text,status:res.status};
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
  return {ok:true,text:new TextDecoder().decode(merged),status:res.status};
 }catch(err){
  return {ok:false,error:err.name==='AbortError'?'timeout':String(err.message||err)};
 }finally{clearTimeout(timer)}
}

/** Extrae dataset_CATSERV embebido en páginas STA (Salamanca, Tarragona, …). */
export function parseStaCatalog(html){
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

/** @deprecated alias de parseStaCatalog */
export function parseSalamancaCatalog(html){return parseStaCatalog(html)}

export function parseBarcelonaTramits(html){
 const items=[];
 const re=/<a href="(https:\/\/seuelectronica\.ajuntament\.barcelona\.cat\/oficinavirtual\/(?:ca|es)\/tramit\/\d+)"[^>]*aria-label="([^"]*)"/gi;
 let m;
 while((m=re.exec(html))){
  const url=m[1];
  const label=decodeEntities(m[2]);
  const name=label.replace(/^(En termini|Fora de termini|Dentro de plazo|Fuera de plazo)\.\s*/i,'').trim();
  const id=url.split('/').pop();
  if(!name||!id)continue;
  items.push({id,name,url,dboid:id});
 }
 const seen=new Set();
 return items.filter(it=>{if(seen.has(it.id))return false;seen.add(it.id);return true});
}

export function parseMadridTramites(html,base='https://sede.madrid.es'){
 const items=[];
 const re=/href=["']([^"']*menuitem\.62876cb64654a55e2dbd7003a8a409a0[^"']*)["']([^>]*)>([\s\S]*?)<\/a>/gi;
 let m;
 while((m=re.exec(html))){
  const href=decodeEntities(m[1]);
  const attrs=m[2]||'';
  const titleAttr=(attrs.match(/title=["']([^"']+)["']/i)||[])[1];
  const text=stripHtml(m[3]);
  const name=decodeEntities(titleAttr||text).replace(/\s+/g,' ').trim();
  if(!name||/^ver todos/i.test(name))continue;
  let url;
  try{url=new URL(href,base).href}catch{continue}
  items.push({id:url,name,url,dboid:url});
 }
 const seen=new Set();
 return items.filter(it=>{if(seen.has(it.url))return false;seen.add(it.url);return true});
}

/**
 * Distingue alta/inscripción en padrón vs volante/certificado.
 * Genérico «padrón/empadronamiento» → alta (procedimiento), no certificado.
 * Token expansion / catalog deltas live in search-quality.mjs (procedureKind).
 */
export function padronProcedureIntent(question){
 const q=normalize(question);
 // «empadronamiento» no hace frontera tras «empadron»; usar prefijo.
 if(!/\b(padron(es)?|empadron\w*|volantes?|volants?|certificados?)\b/.test(q))return null;
 const negatesVolante=/\bno es (el )?volante\b|\bno (quiero|busco|pido|necesito) (el )?volante\b|\bvolante no\b|\bno el volante\b/.test(q);
 const explicitVolante=/\bvolantes?\b|\bvolants?\b|\bcertificados? de empadronamiento\b/.test(q)
  ||(/\bcertificados?\b/.test(q)&&/\b(padron(es)?|empadron\w*)\b/.test(q));
 const explicitAlta=/\balta(s)? (en|del|de|por) (el )?padron\b|\balta(s)? (en|de) (el )?empadronamiento\b|\bempadronarme\b|\bempadronarse\b|\binscri(pcion|bir|birse) (en )?(el )?padron\b|\bcambio de domicilio\b|\brenovacion del alta\b|\bprocedimiento(s)? de empadronamiento\b|\btramites? de empadronamiento\b/.test(q)
  ||(/\b(procedimientos?|tramites?)\b/.test(q)&&/\b(empadron\w*|padron(es)?)\b/.test(q)&&!explicitVolante)
  ||(/\bempadronar(me|se|nos|te)?\b/.test(q));
 if(negatesVolante||(explicitAlta&&!(explicitVolante&&!negatesVolante)))return 'alta';
 if(explicitVolante&&!negatesVolante)return 'volante';
 // «padrón / empadronamiento» sin pedir documento → procedimiento de alta, no volante.
 if(/\b(padron(es)?|empadron\w*)\b/.test(q))return 'alta';
 return null;
}

function catalogStopwords(extra=[]){
 return new Set(['salamanca','barcelona','madrid','tarragona','ayuntamiento','ajuntament','catalogo','sede','tramite','tramites','procedimiento','procedimientos','donde','como','solicitud','solicitar','telematic','telematico','telematics',...extra]);
}

function searchCatalog(items,question,{extraStop=[]}={}){
 const stop=catalogStopwords(extraStop);
 const kind=procedureKind(question);
 const qTokens=[...new Set(tokens(question).filter(t=>!stop.has(t)).flatMap(t=>expandAdminToken(t,kind)))];
 const named=items.map(item=>({item,name:normalize(`${item.name||''} ${item.code||''}`)}));
 const hasAltaAlt=named.some(x=>isAltaCatalogTitle(x.name)&&!isVolanteCatalogTitle(x.name));
 const hasVolanteAlt=named.some(x=>isVolanteCatalogTitle(x.name));
 const scored=named.map(({item,name})=>{
  const desc=normalize(stripHtml(item.descriptionExt||item.description||''));
  const nameParts=name.split(/[^a-z0-9]+/);
  let score=0;
  for(const t of qTokens){
   if(nameParts.includes(t)||nameParts.some(p=>p.startsWith(t)&&t.length>=5))score+=6;
   else if(t.length>3&&name.includes(t))score+=4;
   else if(desc.split(/[^a-z0-9]+/).includes(t))score+=1;
  }
  score+=catalogKindScoreDelta(name,kind,{hasAltaAlt,hasVolanteAlt});
  return {item,score};
 }).filter(x=>x.score>=4).sort((a,b)=>b.score-a.score||String(a.item.name).localeCompare(String(b.item.name),'es'));
 if(scored.length)return scored.slice(0,MAX_CATALOG_HITS).map(x=>x.item);
 if(qTokens.length)return [];
 return [...items].sort((a,b)=>String(a.name).localeCompare(String(b.name),'es')).slice(0,MAX_CATALOG_HITS);
}

function wantsCityCatalog(question,cityId,matches){
 const q=normalize(question);
 const city=CITY_CATALOGS[cityId];
 if(!city?.cityRe.test(q))return false;
 if(/\b(catalogo|tramite|tramites|procedimiento|empadronamiento|empadronar(?:me|se|te|nos|os)?|empadron|padron|volante|volant|ayuntamiento|ajuntament|sede)\b/.test(q))return true;
 return matches.some(s=>s.verification==='live_catalog_read_enabled'&&city.cityRe.test(normalize(s.name+' '+(s.aliases||[]).join(' '))));
}

async function readStaCatalog(city,question,fetcher,signal,inventory){
 const preferred=city.id==='salamanca'
  ?(inventory.salamanca_catalog_example?[inventory.salamanca_catalog_example,...city.urls.filter(u=>u!==inventory.salamanca_catalog_example)]:city.urls)
  :city.urls;
 const tried=[];
 for(const url of preferred){
  // Nunca llamar doEvent/CarpetaPublic sin APP_CODE+PAGE_CODE (error «Faltan parámetros…»).
  if(/CarpetaPublic\/(?:doEvent)?\/?$/i.test(url.split('?')[0])&&!/[?&]APP_CODE=/.test(url)){
   tried.push({url,error:'faltan APP_CODE/PAGE_CODE'});
   continue;
  }
  const fetched=await fetchText(url,fetcher,signal);
  if(!fetched.ok){tried.push({url,error:fetched.error});continue}
  if(isStaErrorPage(fetched.text)){tried.push({url,error:'faltan parámetros / página de error STA'});continue}
  const items=parseStaCatalog(fetched.text);
  if(!items.length){tried.push({url,error:'catálogo no parseable'});continue}
  const hits=searchCatalog(items,question);
  return {ok:true,url,total:items.length,hits,city,logos:[city.favicon,city.portal]};
 }
 return {ok:false,error:tried.map(t=>`${t.url}: ${t.error}`).join(' | ')||'sin URL',url:preferred[0],city,logos:[city.favicon]};
}

async function readBarcelonaCatalog(question,fetcher,signal){
 const city=CITY_CATALOGS.barcelona;
 let lastErr='';
 for(const url of city.urls){
  const fetched=await fetchText(url,fetcher,signal);
  if(!fetched.ok){lastErr=fetched.error;continue}
  const items=parseBarcelonaTramits(fetched.text);
  if(!items.length){lastErr='catálogo no parseable';continue}
  const hits=searchCatalog(items,question,{extraStop:['ajuntament']});
  return {ok:true,url,total:items.length,hits,city,logos:[city.favicon,city.portal]};
 }
 return {ok:false,error:lastErr||'sin URL',url:city.urls[0],city,logos:[city.favicon]};
}

async function readMadridCatalog(question,fetcher,signal){
 const city=CITY_CATALOGS.madrid;
 const logos=[city.favicon,city.portal];
 const stop=catalogStopwords(['ayuntamiento','ciudadania']);
 const qTokens=tokens(question).filter(t=>!stop.has(t));
 const searchText=(qTokens.slice(0,4).join(' ')||'padron').slice(0,80);
 const body=new URLSearchParams({
  vgnextoid:city.searchVgn,
  btn1:'buscar',
  text:searchText,
  channelPath:'',
  tipo:''
 }).toString();
 const searched=await fetchText(city.searchUrl,fetcher,signal,{
  method:'POST',
  headers:{'Content-Type':'application/x-www-form-urlencoded'},
  body
 });
 let items=[];
 let url=city.urls[0];
 if(searched.ok){
  items=parseMadridTramites(searched.text);
  url=city.searchUrl+`?text=${encodeURIComponent(searchText)}`;
 }
 if(items.length<3){
  const listing=await fetchText(city.urls[0],fetcher,signal);
  if(listing.ok){
   const more=parseMadridTramites(listing.text);
   const seen=new Set(items.map(i=>i.url));
   for(const it of more){if(!seen.has(it.url))items.push(it)}
   if(!searched.ok)url=city.urls[0];
  }else if(!searched.ok){
   return {ok:false,error:searched.error||listing.error,url:city.urls[0],city,logos};
  }
 }
 if(!items.length)return {ok:false,error:'catálogo no parseable',url,city,logos};
 const hits=searchCatalog(items,question);
 return {ok:true,url,total:items.length,hits,city,logos};
}

function formatCatalogBlock(result,question=''){
 const {city,url,total,hits}=result;
 if(!hits?.length){
  return {
   text:`### Catálogo de procedimientos · ${city.label}\nFuente pública leída: ${url}\nProcedimientos indexados: ${total}. Sin coincidencia fiable para esta consulta — no inventes un trámite a partir del listado; pide municipio/tipo de documento o usa búsqueda en vivo sobre la sede.\nCatálogo: ${url}`,
   sources:[{title:`Catálogo · ${city.label}`,url}],
   logos:result.logos||[city.favicon],
   weakHit:true
  };
 }
 const kind=procedureKind(question);
 const lines=hits.map(h=>{
  const link=city.detail?city.detail(h.dboid):(h.url||url);
  const desc=clip(stripHtml(h.descriptionExt||h.description||''),180);
  return `- ${h.name}${h.code?` (código ${h.code})`:''}\n  ${link}${desc?`\n  ${desc}`:''}`;
 });
 const kindNote=kind&&kind!=='generic'?`\nIntención de trámite: ${kind}. Prioriza la ficha que coincida; no mezcles alta, volante/certificado ni Registro General.`:''
 return {
  text:`### Catálogo de procedimientos · ${city.label}\nFuente pública leída con timeout: ${url}\nProcedimientos indexados en la página: ${total}. Coincidencias priorizadas:${kindNote}\n`+lines.join('\n'),
  sources:hits.map(h=>({title:`${city.label.split(' ').pop()} · ${h.name}`,url:city.detail?city.detail(h.dboid):(h.url||url),origin:'sedes'})),
  logos:result.logos||[city.favicon],
  weakHit:false
 };
}

/**
 * Contexto atribuido para el chat: coincidencias del inventario y lecturas
 * públicas de catálogos activados. No scrapea hosts no activados.
 */
export async function gatherSedesContext(question,fetcher=fetch,signal){
 if(!wantsSedes(question))return null;
 const inventory=loadInventory();
 const matches=matchInventory(question,inventory);
 const parts=[];
 const sources=[];
 const municipal=matchMunicipalities(question,inventory);
 for(const m of municipal){
  parts.push(`### Identidad territorial · ${m.name} (${m.province})\nCódigo INE: ${m.code}\nDirectorio oficial: ${m.url}\nEs una ficha de organismo, NO un procedimiento leído. Busca la sede municipal y el trámite específico; no extrapoles requisitos de otro municipio. Si hay homónimos pregunta la provincia.`);
  sources.push({title:`${m.name} · ${m.province} · directorio oficial`,url:m.url});
 }
 const logos=[];
 let liveRead=false;
 let knownService=false;
 let catalogMiss=false;
 let weakHit=false;
 let skipSalamancaCatalog=false;
 // Accesos municipales conocidos: no seguir autenticación ni guardar instancias personales.
 if(/\bsalamanca\b/.test(normalize(question))){
  const q=normalize(question);
  const padronIntent=padronProcedureIntent(q);
  const registro=/\b(registro|registrar|instancia|instancias)\b/.test(q)&&!padronIntent;
  if(padronIntent==='volante'||padronIntent==='alta'||registro){
   const service=padronIntent==='volante'?SALAMANCA_SERVICES.volante
    :padronIntent==='alta'?SALAMANCA_SERVICES.alta
    :SALAMANCA_SERVICES.registro;
   const distinguish=padronIntent==='volante'
    ?'Importante: el volante/certificado acredita el empadronamiento; no es el alta ni una presentación en el Registro General.'
    :padronIntent==='alta'
    ?'Importante: el alta/inscripción en el padrón es el procedimiento de empadronamiento; no confundir con el volante o certificado de empadronamiento ni con el Registro General.'
    :'Importante: Registro General / aportación de instancia ≠ volante de padrón ni alta de empadronamiento.';
   parts.unshift(`### ${service.title}\n${service.description}\nFicha pública: ${service.infoUrl}${service.startUrl?`\nAcceso actualizado: ${service.startUrl}`:''}\nComprobado el ${service.checkedAt}: catálogo público y carga de la aplicación de acceso; no se ha iniciado sesión ni presentado una solicitud. No afirmar descarga inmediata, éxito de autenticación ni emisión del documento. No pedir credenciales en el chat.\n${distinguish}`);
   sources.unshift({title:service.title+' · ficha oficial',url:service.infoUrl});
   if(service.startUrl)sources.unshift({title:service.title+' · acceso digital',url:service.startUrl});
   logos.push(CITY_CATALOGS.salamanca.favicon,'assets/logos-gub/ayuntamiento-salamanca.png');
   knownService=true;
   // Volante: ficha canónica basta. Alta: seguir leyendo el catálogo STA para priorizar «Alta en el Padrón…».
   skipSalamancaCatalog=padronIntent==='volante'||registro;
  }
 }

 // Madrid: fichas conocidas de padrón (la sede a menudo no parsea bien el listado).
 if(/\bmadrid\b/.test(normalize(question))){
  const padronIntent=padronProcedureIntent(question);
  if(padronIntent==='alta'||padronIntent==='volante'){
   const service=padronIntent==='volante'?MADRID_SERVICES.volante:MADRID_SERVICES.alta;
   parts.unshift(`### ${service.title}\n${service.description}\nFicha pública prioritaria: ${service.infoUrl}\nGuía/asistente: ${(service.extraUrls||[]).map(u=>u.url).join(' | ')}\nComprobado el ${service.checkedAt}: URLs públicas de sede.madrid.es / madrid.es; no se ha presentado el trámite. Extrae pasos y requisitos de estas fichas o de la búsqueda en vivo; no cierres con plantilla vacía ni solo con el índice genérico de trámites.`);
   sources.unshift({title:service.title+' · ficha oficial',url:service.infoUrl,origin:'sedes'});
   for(const extra of service.extraUrls||[])sources.push({title:extra.title,url:extra.url,origin:'sedes'});
   logos.push(CITY_CATALOGS.madrid.favicon);
   knownService=true;
  }
 }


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
    const icon=faviconForSource(s);
    if(icon)logos.push(icon);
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
  logos.push('https://www.oager.com/','https://oager.net');
 }

 const catalogReaders={
  bilbao:()=>readBilbaoCatalog(question,fetcher,signal),
  salamanca:()=>readStaCatalog(CITY_CATALOGS.salamanca,question,fetcher,signal,inventory),
  tarragona:()=>readStaCatalog(CITY_CATALOGS.tarragona,question,fetcher,signal,inventory),
  barcelona:()=>readBarcelonaCatalog(question,fetcher,signal),
  madrid:()=>readMadridCatalog(question,fetcher,signal)
 };

 for(const cityId of Object.keys(catalogReaders)){
  if(cityId==='salamanca'&&skipSalamancaCatalog)continue;
  if(!wantsCityCatalog(question,cityId,matches))continue;
  const catalog=await catalogReaders[cityId]();
  if(catalog.ok){
   liveRead=liveRead||catalog.hits.length>0;
   const block=formatCatalogBlock(catalog,question);
   if(block.weakHit){
    weakHit=true;
    catalogMiss=true;
   }
   parts.push(block.text);
   sources.push(...block.sources);
   logos.push(...(block.logos||[]));
   if(block.weakHit){
    const hints=knownProcedureLinks(question);
    if(hints.length){
     parts.push(`### Ampliar búsqueda (sin coincidencia de catálogo)\nNo hay ficha indexada usable. Antes de admitir fallo, consulta estas URLs oficiales y extrae Pasos/Requisitos:\n`+hints.map(h=>`- ${h.title}: ${h.url}`).join('\n'));
     for(const h of hints)sources.push({title:h.title,url:h.url,origin:'sedes'});
    }
   }
  }else{
   catalogMiss=true;
   const city=catalog.city||CITY_CATALOGS[cityId];
   const hints=knownProcedureLinks(question);
   parts.push(`### Catálogo · ${city.label}\nNo se pudo leer el catálogo en vivo (${catalog.error}). No cierres con Pasos/Requisitos vacíos: amplía la búsqueda en la sede (${city.portal||catalog.url}), páginas del catálogo y fichas conocidas.`);
   sources.push({title:`Catálogo · ${city.label}`,url:catalog.url});
   if(hints.length){
    parts.push(`### URLs oficiales prioritarias · ${city.label}\n`+hints.map(h=>`- ${h.title}: ${h.url}`).join('\n'));
    for(const h of hints)sources.push({title:h.title,url:h.url,origin:'sedes'});
   }else{
    sources.push({title:`Sede · ${city.label}`,url:city.portal||catalog.url});
   }
   logos.push(...(catalog.logos||[city.favicon]));
  }
 }

 if(/\b(seguridad social|seg[.]?\s*social|tgss|sistema red)\b/.test(normalize(question))){
  parts.push('### Seguridad Social · fuentes para verificar el trámite\nEl alta por cuenta ajena corresponde a TGSS/Sistema RED; no confundir con RETA o empleo del hogar. Consulta y contrasta estas páginas oficiales, incluyendo la fecha y el régimen; son enlaces de partida, no contenido leído.');
  for(const x of SOCIAL_SECURITY_SOURCES){sources.push(x);parts.push(`${x.title}: ${x.url}`);}
 }

 if(!parts.length){
  const dirs=(inventory.sources||[]).filter(s=>s.scope==='transversal'&&s.verification==='source_page_found').slice(0,4);
  if(!dirs.length)return null;
  parts.push('### Directorios oficiales de sedes\nNo hay coincidencia concreta en el inventario local. Consulta estos directorios públicos:\n'+
   dirs.map(s=>{
    sources.push({title:s.name,url:s.url});
    const icon=faviconForSource(s);
    if(icon)logos.push(icon);
    return `- ${s.name}: ${s.url}`;
   }).join('\n'));
 }

 const seen=new Set();
 const unique=[];
 for(const s of sources){
  if(!s?.url||seen.has(s.url))continue;
  seen.add(s.url);
  unique.push(s);
 }

 const logoSeen=new Set();
 const uniqueLogos=[];
 for(const logo of logos){
  if(!logo||logoSeen.has(logo))continue;
  logoSeen.add(logo);
  uniqueLogos.push(logo);
  if(uniqueLogos.length>=5)break;
 }

 const disclaimer='\n\nAtribución: enlaces de administraciones públicas. España.es no presenta trámites ni sustituye la sede competente. Inventario completo: '+String(!!inventory.complete)+'.';
 return {text:parts.join('\n\n')+disclaimer,sources:unique.slice(0,12),logos:uniqueLogos,liveRead,knownService,catalogMiss,weakHit};
}

export {loadInventory,matchInventory,wantsSedes,wantsOager,CITY_CATALOGS,isStaErrorPage,searchCatalog,formatCatalogBlock};

// Nomenclátor INE: identidad territorial sin fabricar dominios municipales.
const municipalIndex=new WeakMap();
export function matchMunicipalities(question,inventory=loadInventory()){
 let entries=municipalIndex.get(inventory);
 if(!entries){
  entries=(inventory.municipal_directory?.provinces||[]).flatMap(p=>p.entities.filter(e=>/^Ayuntamiento|^Ajuntament|^Concello|^Concejo/i.test(e.name)).map(e=>{
   const short=e.name.replace(/^(Ayuntamiento|Ajuntament|Concello|Concejo) (de |del |d’|d')?/i,'');
   const aliases=[short,...short.split('/'),...(short.includes(', ')?[short.split(', ').reverse().join(' ')]:[])].map(n=>normalize(n).replace(/[^a-z0-9]+/g,' ').trim()).filter(n=>n.length>=4);
   return {...e,province:p.name,aliases,url:`https://administracion.gob.es/espanaadmon/quienesquien/entidades-locales-ayuntamientos-estructuras-y-directorios?idProvincia=${encodeURIComponent(p.code)}&idioma=es`};
  }));municipalIndex.set(inventory,entries);
 }
 const q=' '+normalize(question).replace(/[^a-z0-9]+/g,' ')+' ';
 const matches=entries.map(e=>({...e,length:Math.max(0,...e.aliases.filter(n=>q.includes(' '+n+' ')).map(n=>n.length))})).filter(e=>e.length>0);
 const longest=Math.max(0,...matches.map(e=>e.length));
 const selected=matches.filter(e=>e.length===longest);
 const provincial=selected.filter(e=>q.includes(' '+normalize(e.province).replace(/[^a-z0-9]+/g,' ')+' '));
 return (provincial.length?provincial:selected).slice(0,5);
}
export const SOCIAL_SECURITY_SOURCES=[
 {title:'TGSS · alta, baja y variación de datos en Régimen General',url:'https://www.seg-social.es/wps/portal/wss/internet/InformacionUtil/44539/44113/44136/44137'},
 {title:'TGSS · presentación mediante Sistema RED',url:'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/Afiliacion/32765/32771'},
 {title:'TGSS · obligaciones del empresario',url:'https://www.seg-social.es/wps/portal/wss/internet/Empresarios/Inscripcion/30608?changeLanguage=es'}
];
export function parseBilbaoCatalog(html){
 const hits=new Map();
 for(const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
  let u;try{u=new URL(decodeEntities(m[1]),'https://www.bilbao.eus')}catch{continue}
  if(u.origin!=='https://www.bilbao.eus'||!/^\/cs\/(Satellite|ContentServer)$/.test(u.pathname)||!/^Bilbaonet\/BIO_(Procedimiento|Tramite)_FA\//.test(u.searchParams.get('pagename')||''))continue;
  const name=stripHtml(m[2]);if(name.length<8||/^(m[aá]s informaci[oó]n|tramitar|ver detalle)$/i.test(name))continue;
  hits.set(u.searchParams.get('cid'),{id:u.searchParams.get('cid'),name,url:u.href});
 }
 return [...hits.values()];
}
async function readBilbaoCatalog(question,fetcher,signal){
 const city=CITY_CATALOGS.bilbao;
 const url=/padron|empadron|volante|certificado/i.test(normalize(question))?city.padronUrl:city.urls[0];
 const result=await fetchText(url,fetcher,signal);
 const items=result.ok?parseBilbaoCatalog(result.text):[];
 if(!items.length)return {ok:false,error:result.error||'sin procedimientos legibles; verificar con búsqueda web',url,city};
 return {ok:true,url,total:items.length,hits:searchCatalog(items,question,{extraStop:['bilbao','bilbo','habitantes']}),city,logos:[city.favicon]};
}

/** Madrid · padrón: fichas públicas estables cuando el parser del catálogo falla. */
export const MADRID_SERVICES={
 alta:{
  title:'Madrid · Padrón · Empadronamiento (altas y cambios de domicilio)',
  infoUrl:'https://sede.madrid.es/portal/site/tramites/menuitem.62876cb64654a55e2dbd7003a8a409a0/?vgnextchannel=775ba38813180210VgnVCM100000c90da8c0RCRD&vgnextfmt=default&vgnextoid=3e3debb41f6e2410VgnVCM2000000c205a0aRCRD',
  checkedAt:'07-12-2026',
  description:'Trámite de la sede electrónica del Ayuntamiento de Madrid: «Padrón Municipal. Empadronamiento (altas y cambios de domicilio)». Inscripción o cambio de domicilio en el padrón de Madrid capital. No es el volante/certificado. Canales habituales: sede electrónica (con identificación) u oficinas de atención con cita. Extraer requisitos (identidad, acreditación de vivienda, autorizaciones) de la ficha, la guía PDF y el asistente de documentación.',
  extraUrls:[
   {title:'Madrid · Guía ciudadana alta en padrón (PDF)',url:'https://sede.madrid.es/UnidadesDescentralizadas/UDCEstadistica/TramitesMunicipales/Ficheros/Guia%20ALTA%20PADRON%20SEDE%20ORIENTADA%20AL%20CIUDADANO.pdf'},
   {title:'Madrid · Asistente de documentación para el padrón',url:'https://sede.madrid.es/portal/site/tramites/menuitem.06fd2bf9ef855e5361bada0488a409a0/?vgnextchannel=bad0adb92e389210VgnVCM100000171f5a0aRCRD&vgnextfmt=default&vgnextoid=c3381df6efd04810VgnVCM1000008a4a900aRCRD'},
   {title:'Madrid · Cita previa trámites de padrón',url:'https://www.madrid.es/portales/munimadrid/es/Inicio/Sistema-municipal-de-cita-previa/Tramites-de-Padron-y-censo-electoral-con-cita-previa/?vgnextchannel=a87c90aaaeb30810VgnVCM1000001d4a900aRCRD&vgnextoid=3da7968042610810VgnVCM1000001d4a900aRCRD'}
  ]
 },
 volante:{
  title:'Madrid · Padrón · Volante / certificado (buscar en sede)',
  infoUrl:'https://sede.madrid.es/portal/site/tramites',
  checkedAt:'07-12-2026',
  description:'Para volante o certificado de empadronamiento en Madrid, localizar el trámite concreto en la sede (no confundir con el alta). Usar búsqueda en vivo sobre sede.madrid.es y cita previa de padrón si aplica.',
  extraUrls:[
   {title:'Madrid · Cita previa trámites de padrón',url:'https://www.madrid.es/portales/munimadrid/es/Inicio/Sistema-municipal-de-cita-previa/Tramites-de-Padron-y-censo-electoral-con-cita-previa/?vgnextchannel=a87c90aaaeb30810VgnVCM1000001d4a900aRCRD&vgnextoid=3da7968042610810VgnVCM1000001d4a900aRCRD'}
  ]
 }
};

/** Padrón (alta ≠ volante) y Registro General son servicios distintos; las URLs con UUID de instancia no son enlaces reutilizables. */
export const SALAMANCA_SERVICES={
 alta:{
  title:'Salamanca · Padrón · Alta en el Padrón Municipal de Habitantes',
  infoUrl:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=6269000905575977507633',
  checkedAt:'07-12-2026',
  description:'Trámite del catálogo STA (código 0302): «Alta en el Padrón Municipal de Habitantes». Es la inscripción / procedimiento de empadronamiento en Salamanca capital. No es el volante ni el certificado de empadronamiento. Consultar requisitos y canal en la ficha oficial del Ayuntamiento; no afirmar presentación ni plazos no leídos.'
 },
 volante:{
  title:'Salamanca · Padrón · Volantes de empadronamiento',
  infoUrl:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=6269000900643688507633',
  startUrl:'https://www.aytosalamanca.gob.es/sta/reg/auth/es/6269000900643688507633',
  checkedAt:'28-11-2026',
  description:'Padrón dispone de un acceso digital actualizado para obtener volantes de empadronamiento. El catálogo denomina el trámite «Volante o/y certificado de empadronamiento» (código 0312), dentro de Padrón de Habitantes. Un volante acredita el empadronamiento ya existente; no es el alta ni una presentación en el Registro General. No confundir volante con certificado: seleccionar el documento que pide el organismo destinatario. La identificación y la obtención se realizan exclusivamente en la sede municipal.'
 },
registro:{
  title:'Salamanca · Registro General · Aportación de documentación',
  infoUrl:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO&DETALLE=6269000900643903307633',
  checkedAt:'28-11-2026',
  description:'Trámite del catálogo: «Aportación o entrega de documentación en el Registro General del Ayuntamiento». Para presentar escritos o aportar documentación, iniciar una nueva tramitación desde la ficha oficial. No sirve para obtener un volante de Padrón ni para el alta de empadronamiento. No reutilizar enlaces /sta/reg/tramite/.../<UUID>/credentials/ porque corresponden a una instancia concreta del flujo. No afirmar que el formulario está enviado ni copiar datos de otra solicitud.'
 }
};
/** Alias legado: apunta al volante. No usar para consultas de alta/empadronamiento. */
SALAMANCA_SERVICES.padron=SALAMANCA_SERVICES.volante;
