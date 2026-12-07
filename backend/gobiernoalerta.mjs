/** Fuente selectiva @GobiernoAlerta — un chip cuando el tema son avisos/redes institucionales. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const ROOT=dirname(fileURLToPath(import.meta.url));
export const GOBIERNOALERTA_ATTRIBUTION='@GobiernoAlerta';
export const GOBIERNOALERTA_STATUS='Añadiendo el perfil de @GobiernoAlerta…';
export const GOBIERNOALERTA_LOGO='assets/gobiernoalerta.jpg';

const MIN_SCORE=5;
const MAX_CHIPS=1;

/** Trámites / padrón: no forzar esta fuente. */
const BLOCK_RE=/\b(padron|empadron|volante|certificado de empadronamiento|tie\b|nie\b|cita previa|renovar dni|renovacion del dni|pasaporte|tramite(s)?|tramitar|sede electronica|registro general|escrito en el registro|carpeta ciudadana|como (pido|pedir|solicito|obtener|sacar))\b/;

/** Si el bloque administrativo coexiste con un tema claro de alertas/redes, no bloquear. */
const ALERT_OVERRIDE_RE=/\b(gobiernoalerta|alerta(s)? (del )?gobierno|cuentas? (institucionales|publicas)|redes (institucionales|del gobierno)|avisos? (institucionales|en redes)|ciberseguridad|caida(s)? (de )?(servicios?|sedes?|portales?)|incidencia(s)? digital(es)?)\b/;

/**
 * Señales temáticas: actividad institucional en redes, avisos públicos, alertas
 * ciudadanas, caídas/ciber — no trámites genéricos.
 */
const TOPIC_GROUPS=[
 {weight:10,re:/\bgobiernoalerta\b|\b@gobiernoalerta\b/},
 {weight:8,re:/\bavisos? (de )?cuentas? (institucionales|publicas)\b|\bmovimientos? en redes (sociales )?(de )?(cuentas? )?(institucionales|del gobierno|publicas)\b/},
 {weight:8,re:/\bque ha dicho el gobierno en redes\b|\bactividade? (en )?redes (del gobierno|institucionales|de ministerios|de cuentas publicas)\b/},
 {weight:7,re:/\bcuentas? institucionales\b|\bredes institucionales\b|\bredes (sociales )?del gobierno\b|\bcuentas? publicas (en redes|del gobierno|institucionales)\b/},
 {weight:7,re:/\balerta(s)? (del |de la )?(gobierno|institucional(es)?|ciberseguridad|ciudadan[oa]s?)\b|\balertas? gubernamentales\b/},
 {weight:6,re:/\bavisos? institucionales\b|\bnotificaciones? institucionales (en redes)?\b|\bcomunicados? en redes (del gobierno|institucionales)\b/},
 {weight:6,re:/\bciberseguridad (ciudadana|para ciudadanos|institucional)\b|\balerta(s)? de ciberseguridad\b|\bciberataque(s)? (al |a la )?(gobierno|administracion|sede)\b/},
 {weight:6,re:/\bcaida(s)? (de )?(la )?(sede|sedes|portal(es)?|servicios? (publicos?|digitales?|del gobierno|institucionales))\b|\bincidencia(s)? (en )?(servicios?|portales?) (publicos?|digitales?|del gobierno)\b|\boutage(s)? (gobierno|institucional|sede)\b/},
 {weight:5,re:/\bseguimiento (de )?(cuentas?|redes) (institucionales|del gobierno|publicas)\b|\bmonitoriz(ar|acion) (de )?(redes|cuentas) (institucionales|del gobierno)\b/}
];

function loadCatalog(){
 if(globalThis.GOBIERNOALERTA_SOURCE)return globalThis.GOBIERNOALERTA_SOURCE;
 try{
  return JSON.parse(readFileSync(join(ROOT,'../data/gobiernoalerta.json'),'utf8'));
 }catch{
  return {id:'gobiernoalerta',handle:GOBIERNOALERTA_ATTRIBUTION,title:'GobiernoAlerta',url:'https://x.com/GobiernoAlerta',blurb:'Los movimientos en redes sociales de cuentas institucionales y de miembros actuales y pasados de las administraciones en España',attribution:GOBIERNOALERTA_ATTRIBUTION,posts:[]};
 }
}

function normalize(text){
 return String(text||'')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'')
  .toLowerCase()
  .replace(/[^a-z0-9ñü@\s.-]/g,' ')
  .replace(/\s+/g,' ')
  .trim();
}

function scoreQuestion(q){
 let score=0;
 const matched=[];
 for(const group of TOPIC_GROUPS){
  if(group.re.test(q)){
   score+=group.weight;
   matched.push(group.re.source.slice(0,48));
  }
 }
 return {score,matched};
}

/**
 * Devuelve como máximo 1 fuente si el encaje es fuerte. Null si no aplica.
 * posts[] del catálogo es opcional (API/MCP futuro); sin posts solo el perfil.
 */
export function planGobiernoAlerta(question){
 const catalog=loadCatalog();
 if(!catalog?.url)return null;

 const q=normalize(question);
 if(!q||q.length<4)return null;

 if(BLOCK_RE.test(q)&&!ALERT_OVERRIDE_RE.test(q))return null;

 const {score,matched}=scoreQuestion(q);
 if(score<MIN_SCORE)return null;

 const source={
  id:catalog.id||'gobiernoalerta',
  title:catalog.title||'GobiernoAlerta',
  url:catalog.url,
  blurb:catalog.blurb,
  handle:catalog.handle||GOBIERNOALERTA_ATTRIBUTION,
  attribution:catalog.attribution||GOBIERNOALERTA_ATTRIBUTION,
  avatar:catalog.avatar||GOBIERNOALERTA_LOGO,
  score,
  matched
 };

 // Si el catálogo trae posts curados/API (máx. 1 chip total sigue siendo el perfil).
 const posts=Array.isArray(catalog.posts)?catalog.posts.filter(p=>p?.url).slice(0,0):[];

 return {source,posts,attribution:source.attribution};
}

export function gobiernoAlertaLikely(question){
 return !!planGobiernoAlerta(question);
}

/** Contexto corto para Grok + una sola fuente UI. */
export function gatherGobiernoAlertaContext(question){
 const plan=planGobiernoAlerta(question);
 if(!plan?.source)return null;

 const s=plan.source;
 const text=[
  'Fuente selectiva: @GobiernoAlerta en X (cuenta de seguimiento, no sede oficial).',
  `Perfil: ${s.title} (${s.handle}) — ${s.blurb}`,
  `URL: ${s.url}`,
  'Menciónalo solo si la pregunta trata avisos o actividad de cuentas institucionales en redes, alertas ciudadanas o incidencias digitales públicas.',
  'No sustituye comunicados oficiales en sedes .gob.es. Trámites y padrón tienen otras rutas.',
  'No inventes tuits: enlaza el perfil (y solo posts presentes en el catálogo si los hubiera).'
 ].join('\n');

 const sources=[{
  title:`${s.title} · ${s.attribution}`,
  url:s.url,
  blurb:s.blurb,
  origin:'gobiernoalerta',
  attribution:s.attribution,
  image:s.avatar||GOBIERNOALERTA_LOGO
 }].slice(0,MAX_CHIPS);

 return {text,sources,source:s};
}
