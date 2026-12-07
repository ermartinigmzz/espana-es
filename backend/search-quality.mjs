/**
 * Live query planning, procedure-kind disambiguation, and official-source ranking.
 * Keeps MCP/charts/links as supplements — this module only improves search + answer content.
 */

function normalize(s){
 return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
}

/** Hosts that usually carry the real STA / sede electrónica ficha. */
const OFFICIAL_HOST_RE=/(^|\.)(gob\.es|administracion\.gob\.es|sede\.|seg-social\.es|aeat\.es|dgt\.es|sepe\.es|citapreviadnie\.es|policia\.es|interior\.gob\.es|inclusion\.gob\.es|exteriores\.gob\.es|boe\.es|fnmt\.es|imserso\.es|correo\.es|correos\.es|ayuntamiento|ayto|ajuntament|bilbao\.eus|madrid\.es|bcn\.cat|barcelona\.cat)/i;
const WEAK_HOST_RE=/(wikipedia\.|wikia\.|blogspot\.|medium\.|facebook\.|instagram\.|tiktok\.|youtube\.|forocoches\.|reddit\.|quora\.|change\.org)/i;

/**
 * Classify the administrative procedure the user likely wants.
 * Broad kinds only — municipality-specific shortcuts live elsewhere (e.g. Salamanca PR).
 * @returns {'alta_padron'|'volante_padron'|'registro'|'dni'|'aeat_cita'|'seg_social_alta'|'tie'|'licencia'|'generic'|null}
 */
export function procedureKind(question){
 const q=normalize(question);
 if(!q)return null;

 if(/\b(dni|nie)\b/.test(q)&&/\b(renov\w*|renuev\w*|cita|expedic\w*|caduc\w*|sacar|obtener|solicitar)\b/.test(q))return 'dni';
 if(/\b(tie|tarjeta de identidad de extranjero)\b/.test(q))return 'tie';
 if(/\b(aeat|hacienda|agencia tributaria)\b/.test(q)&&/\b(cita|atencion|oficina)\b/.test(q))return 'aeat_cita';
 if(/\b(cita previa)\b/.test(q)&&/\b(aeat|hacienda|agencia tributaria|renta|irpf)\b/.test(q))return 'aeat_cita';
 if(/\b(seguridad social|seg\.?\s*social|tgss|sistema red)\b/.test(q)&&/\b(alta|afiliacion|trabajador|cuenta ajena)\b/.test(q))return 'seg_social_alta';
 if(/\b(licencia|licencias)\b/.test(q)&&/\b(obras?|actividad|apertura|urbanist)\b/.test(q))return 'licencia';

 const mentionsPadron=/\b(padron(es)?|empadron\w*|volantes?|volants?)\b/.test(q);
 const mentionsRegistro=/\b(registro general|registro electronico|presentar (un |el )?escrito|aportacion de documentacion|instancia general)\b/.test(q)
  ||(/\b(registro|instancia)\b/.test(q)&&!mentionsPadron&&!/\b(civil|mercantil|propiedad)\b/.test(q));

 if(mentionsRegistro&&!mentionsPadron)return 'registro';

 if(mentionsPadron){
  const negatesVolante=/\bno es (el )?volante\b|\bno (quiero|busco|pido|necesito) (el )?volante\b|\bvolante no\b|\bno el volante\b/.test(q);
  const explicitVolante=/\bvolantes?\b|\bvolants?\b|\bcertificados? de empadronamiento\b/.test(q)
   ||(/\bcertificados?\b/.test(q)&&/\b(padron(es)?|empadron\w*)\b/.test(q));
  const explicitAlta=/\balta(s)? (en|del|de|por) (el )?padron\b|\bempadronarme\b|\bempadronarse\b|\binscri(pcion|bir|birse) (en )?(el )?padron\b|\bcambio de domicilio\b|\bprocedimiento(s)? de empadronamiento\b|\btramites? de empadronamiento\b/.test(q)
   ||(/\b(procedimientos?|tramites?)\b/.test(q)&&/\b(empadron\w*|padron(es)?)\b/.test(q)&&!explicitVolante)
   ||(/\bempadronar(me|se|nos|te)?\b/.test(q));
  if(negatesVolante||(explicitAlta&&!(explicitVolante&&!negatesVolante)))return 'alta_padron';
  if(explicitVolante&&!negatesVolante)return 'volante_padron';
  // Generic «padrón / empadronamiento» → inscripción, not certificate.
  return 'alta_padron';
 }

 if(/\b(tramites?|procedimientos?|solicitar|requisitos?|cita previa|certificados?|licencias?)\b/.test(q))return 'generic';
 return null;
}

export function isVolanteCatalogTitle(name){
 return /\b(volante|volant|certificado)\b/.test(normalize(name));
}

export function isAltaCatalogTitle(name){
 const n=normalize(name);
 return /\b(alta|inscripcion|cambio de domicilio|renovacion del alta)\b/.test(n)
  ||(/\bempadronamiento\b/.test(n)&&!isVolanteCatalogTitle(n));
}

export function isRegistroCatalogTitle(name){
 const n=normalize(name);
 return /\b(registro general|aportacion|entrega de documentacion|instancia)\b/.test(n);
}

/** Token expansion for STA/catalog ranking — intent-aware, no blind padron↔volante collapse. */
export function expandAdminToken(token,kind){
 const t=String(token||'');
 if(t.startsWith('empadron')||t.startsWith('padron')){
  if(kind==='volante_padron')return ['empadron','padron','volante','volant','certificado'];
  if(kind==='alta_padron')return ['empadron','padron','alta','inscripcion','habitantes'];
  return ['empadron','padron'];
 }
 if(t.startsWith('volante')||t.startsWith('volant')){
  if(kind==='alta_padron')return ['volante','volant'];
  return ['volante','volant','empadron','padron','certificado'];
 }
 if(t==='alta'||t.startsWith('inscri')){
  if(kind==='volante_padron')return [t];
  return ['alta','empadron','padron','inscripcion','habitantes'];
 }
 if(t.startsWith('certific')&&kind!=='alta_padron')return ['certificado','volante','volant','empadron','padron'];
 if(t.startsWith('registro')||t==='instancia'){
  if(kind==='alta_padron'||kind==='volante_padron')return [t];
  return ['registro','instancia','aportacion','documentacion'];
 }
 return [t];
}

/**
 * Adjust a catalog hit score using procedure kind (systemic; any STA city).
 * @returns {number} score delta
 */
export function catalogKindScoreDelta(itemName,kind,{hasAltaAlt=false,hasVolanteAlt=false}={}){
 if(!kind)return 0;
 const name=normalize(itemName);
 if(kind==='volante_padron'){
  if(isVolanteCatalogTitle(name))return 10;
  if(hasAltaAlt&&isAltaCatalogTitle(name)&&!isVolanteCatalogTitle(name))return -8;
 }
 if(kind==='alta_padron'){
  if(isAltaCatalogTitle(name)&&!isVolanteCatalogTitle(name))return 10;
  if(hasAltaAlt&&isVolanteCatalogTitle(name))return -10;
  if(!hasAltaAlt&&hasVolanteAlt&&isVolanteCatalogTitle(name))return 2;
 }
 if(kind==='registro'){
  if(isRegistroCatalogTitle(name))return 10;
  if(isVolanteCatalogTitle(name)||isAltaCatalogTitle(name))return -6;
 }
 return 0;
}

const KIND_SEARCH={
 dni:{
  label:'renovación / cita DNI',
  queries:[
   'cita previa DNI oficial citapreviadnie.es',
   'renovar DNI requisitos Policía Nacional sede electrónica'
  ],
  preferredHosts:['citapreviadnie.es','sede.administracionespublicas.gob.es','policia.es','interior.gob.es']
 },
 aeat_cita:{
  label:'cita previa AEAT',
  queries:[
   'cita previa Agencia Tributaria sede.agenciatributaria.gob.es',
   'AEAT cita previa requisitos oficiales'
  ],
  preferredHosts:['sede.agenciatributaria.gob.es','agenciatributaria.gob.es','aeat.es']
 },
 seg_social_alta:{
  label:'alta Seguridad Social / Sistema RED',
  queries:[
   'alta trabajador Régimen General TGSS Sistema RED sede electrónica',
   'obligaciones empresario afiliación Seguridad Social oficiales'
  ],
  preferredHosts:['seg-social.es','sede.seg-social.gob.es']
 },
 alta_padron:{
  label:'alta / inscripción en padrón',
  queries:[
   'alta padrón municipal sede electrónica ayuntamiento procedimiento',
   'empadronamiento inscripción requisitos ficha STA oficial'
  ],
  preferredHosts:['administracion.gob.es']
 },
 volante_padron:{
  label:'volante / certificado de empadronamiento',
  queries:[
   'volante certificado empadronamiento sede electrónica ayuntamiento',
   'certificado de empadronamiento ficha oficial STA'
  ],
  preferredHosts:['administracion.gob.es']
 },
 registro:{
  label:'Registro General / instancia',
  queries:[
   'Registro General aportación documentación sede electrónica ayuntamiento',
   'presentar escrito registro electrónico oficial'
  ],
  preferredHosts:['administracion.gob.es']
 },
 tie:{
  label:'TIE / extranjería',
  queries:[
   'TIE renovación cita previa extranjería sede electrónica oficial',
   'tarjeta de identidad de extranjero requisitos Policía Nacional'
  ],
  preferredHosts:['sede.administracionespublicas.gob.es','policia.es','inclusion.gob.es']
 },
 licencia:{
  label:'licencia municipal',
  queries:[
   'licencia de obras ayuntamiento sede electrónica catálogo trámites',
   'licencia actividad apertura requisitos ficha oficial'
  ],
  preferredHosts:['administracion.gob.es']
 },
 generic:{
  label:'trámite administrativo',
  queries:[
   'sede electrónica procedimiento oficial requisitos pasos',
   'catálogo trámites ficha STA ayuntamiento o ministerio competente'
  ],
  preferredHosts:['administracion.gob.es','gob.es']
 }
};

/**
 * Plan live web_search: preferred queries, hosts, and when to admit no good hit.
 */
export function buildLiveSearchPlan(question,profile={}){
 const kind=procedureKind(question)||(profile?.intent?.dniRenewal?'dni':null);
 const base=KIND_SEARCH[kind]||KIND_SEARCH.generic;
 const q=normalize(question);
 const city=(q.match(/\b(salamanca|madrid|barcelona|bilbao|tarragona|valencia|sevilla|zaragoza|malaga|murcia|palma|las palmas|vigo|gijon|hospitalet|cordoba|valladolid|vitoria|coruna|a coruna|pamplona|santander)\b/)||[])[0]||null;
 const queries=[...base.queries];
 if(city){
  queries.unshift(`${base.label} ${city} sede electrónica oficial`);
  if(kind==='alta_padron'||kind==='volante_padron'){
   queries.unshift(`${kind==='volante_padron'?'volante certificado':'alta inscripción'} padrón ${city} catálogo STA ayuntamiento`);
  }
 }
 const needsMunicipality=/\b(padron|empadron\w*|volante|licencia|ayuntamiento|registro general)\b/.test(q)&&!city
  &&!/\b(aeat|dni|nie|tie|seguridad social|tgss|sepe|dgt|nacional|estatal)\b/.test(q);

 return {
  kind:kind||'generic',
  label:base.label,
  queries:queries.slice(0,4),
  preferredHosts:base.preferredHosts,
  needsMunicipality,
  clarifyingQuestion:needsMunicipality
   ?'¿En qué municipio o provincia necesitas el trámite? Sin ese dato no puedo apuntar a la ficha oficial correcta.'
   :null
 };
}

/** System block injected when live search is on. */
export function liveSearchAddon(plan){
 const lines=[
  'Plan de búsqueda en vivo (obligatorio):',
  `- Trámite objetivo: ${plan.label} (kind=${plan.kind}). No sustituyas por un trámite próximo (p. ej. volante ≠ alta; Registro General ≠ padrón).`,
  `- Prioriza fichas STA / sede electrónica / .gob.es / ayuntamiento oficial. Evita foros, blogs y Wikipedia como fuente principal.`,
  `- Consulta o reformula hacia: ${plan.queries.map(x=>`«${x}»`).join('; ')}.`,
  '- Si no hay ficha oficial usable: dilo en una frase, ofrece el directorio o sede genérica competente, y formula como máximo UNA pregunta aclaratoria (municipio o tipo de documento). No inventes pasos.',
  '- MCP, gráficos o enlaces exploratorios son suplemento: nunca sustituyen la ficha oficial del trámite.'
 ];
 if(plan.clarifyingQuestion)lines.push(`- Si falta el municipio: pregunta exactamente — ${plan.clarifyingQuestion}`);
 return '\n'+lines.join('\n');
}

/** Compact answer-structure rules appended for trámites (guide UI, not status prose). */
export function answerStructureAddon(){
 return `
Formato guía de trámite (obligatorio — estilo ficha limpia, no estado de búsqueda):
1) UNA frase inicial con negrita en el dato clave y, si hay URL, enlace markdown inline [texto](https://…). Nunca uses esa frase para narrar la búsqueda.
2) Después, 2–4 secciones ## con títulos cortos (p. ej. ## Cómo solicitar, ## Requisitos, ## Tipos / canales, ## Enlace oficial).
3) Bajo cada ##: viñetas "- " (3–6). Empieza muchas con **Etiqueta:** y añade enlaces markdown en la misma viñeta o en una subviñeta indentada "  - [Texto del enlace](https://…)".
4) ## Enlace oficial — 1 o 2 links markdown a sede/ficha (https completo). Sin sección «Fuentes».
5) Prohibido como respuesta final (aunque sea temporal): «Compruebo…», «Voy a consultar/comprobar/buscar…», «antes de indicarte…», «estoy verificando…», o cualquier frase de estado sin ## ni viñetas.
6) Si la evidencia es débil: dilo en la frase inicial, ofrece el mejor enlace de sede y UNA pregunta (municipio/documento). No improvises pasos inventados.`;
}

/**
 * True when the model (or cache) left a "checking…" status line instead of a guide.
 * Used to block cache + force a rewrite so streaming status never becomes the final body.
 */
export function looksLikeStatusAnswer(text){
 const raw=String(text||'').trim();
 if(!raw)return true;
 if(/^#{1,3}\s+\S+/m.test(raw))return false;
 if(/^[-•*]\s+\S+/m.test(raw))return false;
 if(/^\d+\.\s+\S+/m.test(raw))return false;
 const compact=raw.replace(/\s+/g,' ').trim();
 const statusVerb=/\b(compruebo|comprobando|verifico|verificando|consultando|buscando|redactando|estoy (comprobando|verificando|consultando|buscando)|voy a (consultar|comprobar|buscar|verificar|revisar)|antes de (indicarte|explicarte|decirte|dar(te)?|mostrar(te)?)|ficha oficial antes)\b/i;
 if(statusVerb.test(compact)&&compact.length<520)return true;
 // Short unstructured prose with no links/sections — typical truncated status dump.
 if(compact.length<320&&!/\[.+\]\(https?:\/\//i.test(raw)&&!/https?:\/\//i.test(raw)){
  if(/\b(tr[aá]mite|padr[oó]n|requisitos?|pasos?|ayuntamiento|sede)\b/i.test(compact)&&statusVerb.test(compact))return true;
 }
 return false;
}

/** True when a trámite answer has the minimum guide skeleton (heading or bullets + substance). */
export function hasGuideSkeleton(text){
 const raw=String(text||'').trim();
 if(raw.length<80)return false;
 if(looksLikeStatusAnswer(raw))return false;
 return /^#{1,3}\s+\S+/m.test(raw)||(/^[-•*]\s+\S+/m.test(raw)&&/\[.+\]\(https?:\/\//i.test(raw));
}

export function isOfficialHost(url){
 try{
  const host=new URL(url).hostname;
  if(WEAK_HOST_RE.test(host))return false;
  return OFFICIAL_HOST_RE.test(host)||/\.(gob|eus|cat|gal)\.es$/i.test(host)||/\.gob\.es$/i.test(host);
 }catch{return false}
}

/**
 * Prefer official STA/sede pages in the sources panel; demote weak hosts.
 * Stable sort: higher rank first, then original order.
 */
export function rankOfficialWebSources(sources,plan={}){
 const preferred=new Set((plan.preferredHosts||[]).map(h=>normalize(h)));
 const scored=(sources||[]).map((s,index)=>{
  let score=0;
  let host='';
  try{host=new URL(s.url).hostname.toLowerCase()}catch{return {s,score:-50,index}}
  if(isOfficialHost(s.url))score+=8;
  if(WEAK_HOST_RE.test(host))score-=20;
  for(const pref of preferred){
   if(host===pref||host.endsWith('.'+pref))score+=12;
  }
  if(/\/sta\//i.test(s.url)||/carpeta.?public/i.test(s.url)||/sede\./i.test(host))score+=5;
  if(s.origin==='sedes'||s.origin==='inventory')score+=3;
  return {s,score,index};
 });
 scored.sort((a,b)=>b.score-a.score||a.index-b.index);
 return scored.filter(x=>x.score>=-10).map(x=>x.s);
}

/** Inventory match boost for official / live-catalog sources. */
export function inventoryOfficialBoost(source){
 let n=0;
 const verify=source?.verification||'';
 if(verify==='live_catalog_read_enabled')n+=2;
 if(verify==='source_page_found')n+=0.5;
 const url=String(source?.url||'');
 if(/sede\.|\/sta\//i.test(url))n+=1.5;
 if(isOfficialHost(url))n+=1;
 return n;
}

export {normalize as normalizeSearchText,OFFICIAL_HOST_RE,WEAK_HOST_RE};
