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
   'empadronamiento inscripción requisitos ficha STA oficial',
   'padrón municipal catálogo trámites sede ayuntamiento pasos requisitos'
  ],
  preferredHosts:['administracion.gob.es','madrid.es','sede.madrid.es']
 },
 volante_padron:{
  label:'volante / certificado de empadronamiento',
  queries:[
   'volante certificado empadronamiento sede electrónica ayuntamiento',
   'certificado de empadronamiento ficha oficial STA',
   'volante padrón catálogo trámites sede ayuntamiento requisitos'
  ],
  preferredHosts:['administracion.gob.es','madrid.es','sede.madrid.es']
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

/** Known deep links when STA/catalog parse fails (prefer over generic «trámites del ayuntamiento»). */
export const KNOWN_PROCEDURE_URLS={
 madrid:{
  alta_padron:[
   {title:'Madrid · Empadronamiento (altas y cambios de domicilio)',url:'https://sede.madrid.es/portal/site/tramites/menuitem.62876cb64654a55e2dbd7003a8a409a0/?vgnextchannel=775ba38813180210VgnVCM100000c90da8c0RCRD&vgnextfmt=default&vgnextoid=3e3debb41f6e2410VgnVCM2000000c205a0aRCRD'},
   {title:'Madrid · Guía ciudadana alta en padrón (PDF)',url:'https://sede.madrid.es/UnidadesDescentralizadas/UDCEstadistica/TramitesMunicipales/Ficheros/Guia%20ALTA%20PADRON%20SEDE%20ORIENTADA%20AL%20CIUDADANO.pdf'},
   {title:'Madrid · Asistente de documentación para el padrón',url:'https://sede.madrid.es/portal/site/tramites/menuitem.06fd2bf9ef855e5361bada0488a409a0/?vgnextchannel=bad0adb92e389210VgnVCM100000171f5a0aRCRD&vgnextfmt=default&vgnextoid=c3381df6efd04810VgnVCM1000008a4a900aRCRD'},
   {title:'Madrid · Cita previa trámites de padrón',url:'https://www.madrid.es/portales/munimadrid/es/Inicio/Sistema-municipal-de-cita-previa/Tramites-de-Padron-y-censo-electoral-con-cita-previa/?vgnextchannel=a87c90aaaeb30810VgnVCM1000001d4a900aRCRD&vgnextoid=3da7968042610810VgnVCM1000001d4a900aRCRD'}
  ],
  volante_padron:[
   {title:'Madrid · Sede de trámites (buscar volante/certificado de empadronamiento)',url:'https://sede.madrid.es/portal/site/tramites'},
   {title:'Madrid · Cita previa trámites de padrón',url:'https://www.madrid.es/portales/munimadrid/es/Inicio/Sistema-municipal-de-cita-previa/Tramites-de-Padron-y-censo-electoral-con-cita-previa/?vgnextchannel=a87c90aaaeb30810VgnVCM1000001d4a900aRCRD&vgnextoid=3da7968042610810VgnVCM1000001d4a900aRCRD'}
  ]
 }
};

export function knownProcedureLinks(question,kind=null){
 const q=normalize(question);
 const k=kind||procedureKind(question)||'generic';
 const city=(q.match(/\b(madrid|salamanca|barcelona|bilbao|tarragona)\b/)||[])[0]||null;
 if(!city)return [];
 const byCity=KNOWN_PROCEDURE_URLS[city];
 if(!byCity)return [];
 return byCity[k]||byCity.alta_padron||[];
}

/**
 * Plan live web_search: preferred queries, hosts, known deep links, broaden on miss.
 */
export function buildLiveSearchPlan(question,profile={}){
 const kind=procedureKind(question)||(profile?.intent?.dniRenewal?'dni':null);
 const base=KIND_SEARCH[kind]||KIND_SEARCH.generic;
 const q=normalize(question);
 const city=(q.match(/\b(salamanca|madrid|barcelona|bilbao|tarragona|valencia|sevilla|zaragoza|malaga|murcia|palma|las palmas|vigo|gijon|hospitalet|cordoba|valladolid|vitoria|coruna|a coruna|pamplona|santander)\b/)||[])[0]||null;
 const queries=[...base.queries];
 const preferredHosts=[...base.preferredHosts];
 if(city){
  queries.unshift(`${base.label} ${city} sede electrónica oficial`);
  queries.push(`site:sede.${city}.es OR site:${city}.es ${base.label} requisitos pasos`);
  if(kind==='alta_padron'||kind==='volante_padron'){
   queries.unshift(`${kind==='volante_padron'?'volante certificado':'alta inscripción'} padrón ${city} catálogo STA ayuntamiento`);
   queries.push(`empadronamiento ${city} sede electrónica catálogo trámites requisitos documentación`);
  }
  if(city==='madrid'){
   preferredHosts.unshift('sede.madrid.es','madrid.es');
   queries.unshift('Padrón Municipal Empadronamiento altas cambios domicilio sede.madrid.es');
  }
 }
 const knownLinks=knownProcedureLinks(question,kind||'generic');
 const needsMunicipality=/\b(padron|empadron\w*|volante|licencia|ayuntamiento|registro general)\b/.test(q)&&!city
  &&!/\b(aeat|dni|nie|tie|seguridad social|tgss|sepe|dgt|nacional|estatal)\b/.test(q);

 return {
  kind:kind||'generic',
  label:base.label,
  queries:[...new Set(queries)].slice(0,6),
  preferredHosts:[...new Set(preferredHosts)],
  knownLinks,
  city,
  needsMunicipality,
  clarifyingQuestion:needsMunicipality
   ?'¿En qué municipio o provincia necesitas el trámite? Sin ese dato no puedo apuntar a la ficha oficial correcta.'
   :null
 };
}

/** System block injected when live search is on. */
export function liveSearchAddon(plan,{catalogMiss=false}={}){
 const lines=[
  'Plan de búsqueda en vivo (obligatorio):',
  `- Trámite objetivo: ${plan.label} (kind=${plan.kind}). No sustituyas por un trámite próximo (p. ej. volante ≠ alta; Registro General ≠ padrón).`,
  `- Prioriza fichas STA / sede electrónica / .gob.es / ayuntamiento oficial. Evita foros, blogs y Wikipedia como fuente principal.`,
  `- Consulta o reformula hacia: ${plan.queries.map(x=>`«${x}»`).join('; ')}.`,
  '- Si la ficha STA/catálogo primaria falla o no coincide: AMPLÍA la búsqueda (sede del ayuntamiento, páginas del catálogo, guías PDF oficiales y URLs conocidas abajo). Extrae Pasos y Requisitos de lo que leas.',
  '- NUNCA cierres con Pasos/Requisitos vacíos («No los detallo», «no hay ficha usable», «No constan…») mientras puedas seguir buscando en la web. Solo si falta el municipio y no es estatal, pregunta UNA vez el municipio.',
  '- En Enlace oficial usa la ficha concreta del trámite (o guía PDF / asistente), no el portal genérico «Trámites del Ayuntamiento» ni solo el catálogo índice.',
  '- MCP, gráficos o enlaces exploratorios son suplemento: nunca sustituyen la ficha oficial del trámite.'
 ];
 if(plan.knownLinks?.length){
  lines.push('- URLs oficiales prioritarias a abrir/citar:');
  for(const link of plan.knownLinks.slice(0,4))lines.push(`  · [${link.title}](${link.url})`);
 }
 if(catalogMiss){
  lines.push('- El catálogo/STA local NO dio ficha usable: la búsqueda en vivo es la fuente principal. No digas «no encuentro el procedimiento» sin haber contrastado las URLs y consultas de arriba.');
 }
 if(plan.clarifyingQuestion)lines.push(`- Si falta el municipio: pregunta exactamente — ${plan.clarifyingQuestion}`);
 return '\n'+lines.join('\n');
}

/** Extra pressure when catalog miss / empty-ficha draft must be rewritten. */
export function broadenSearchAddon(plan){
 const links=(plan.knownLinks||[]).slice(0,4).map(l=>`- ${l.title}: ${l.url}`).join('\n');
 return `
Ampliación obligatoria (catálogo/ficha primaria falló o la respuesta quedó vacía):
1) Busca de nuevo en sede electrónica / catálogo / guías oficiales del municipio competente.
2) Debes rellenar ## Pasos (3–6 viñetas) y ## Requisitos con lo verificado en esas páginas.
3) Prohibido: «No los detallo», «no hay ficha oficial usable», «No constan en la información verificada» como cierre.
4) Enlace oficial = ficha concreta, no el home de trámites.
${links?`5) Empieza por estas URLs:\n${links}`:''}`;
}

/** Compact answer-structure rules appended for trámites (guide UI, not status prose). */
export function answerStructureAddon(){
 return `
Formato guía de trámite (obligatorio — estilo ficha limpia, no estado de búsqueda):
1) UNA frase inicial con negrita en el dato clave y, si hay URL, enlace markdown inline [texto](https://…). Nunca uses esa frase para narrar la búsqueda.
2) Después, 2–4 secciones ## con títulos cortos (p. ej. ## Cómo solicitar, ## Requisitos / ## Pasos, ## Tipos / canales, ## Enlace oficial).
3) Bajo cada ##: viñetas "- " (3–6). Empieza muchas con **Etiqueta:** y añade enlaces markdown en la misma viñeta o en una subviñeta indentada "  - [Texto del enlace](https://…)".
4) ## Enlace oficial — 1 o 2 links markdown a la ficha/guía concreta (https completo), no al índice genérico. Sin sección «Fuentes».
5) Prohibido como respuesta final: «Compruebo…», «Voy a consultar/comprobar/buscar…», «antes de indicarte…», «estoy verificando…», plantillas vacías («No los detallo / no hay ficha usable»), o cualquier frase de estado sin ## ni viñetas.
6) Si solo falta el municipio: una pregunta. Si el municipio ya está, sigue buscando en su sede hasta poder dar pasos verificados.`;
}

/** Detect the empty «no ficha» template the user rejected. */
export function looksLikeEmptyFichaAnswer(text){
 const t=normalize(String(text||''));
 if(!t)return false;
 const deniesFicha=/no encuentro el procedimiento|ficha oficial no se ha podido|no hay ficha oficial usable|no los detallo|no constan en la informacion verificada|sin coincidencia fiable/.test(t);
 const emptyPasos=/##\s*pasos[\s\S]{0,160}(no los detallo|no hay ficha|no constan|no puedo detall)/.test(t)
  ||(/pasos/.test(t)&&/no los detallo/.test(t));
 const emptyReq=/##\s*requisitos[\s\S]{0,200}(no constan|compruebalos en la sede|no hay ficha)/.test(t)
  ||(/requisitos/.test(t)&&/no constan en la informacion verificada/.test(t));
 const genericPortalOnly=/tramites del ayuntamiento/.test(t)&&!/vgnextoid=|detalle=|guia|asistente|pdf/.test(t);
 return deniesFicha&&(emptyPasos||emptyReq||genericPortalOnly);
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
