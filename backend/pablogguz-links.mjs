/** Enlaces curados de @pablogguz_ — adjunto selectivo (máx. 1–2) cuando el tema encaja. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const ROOT=dirname(fileURLToPath(import.meta.url));
export const PABLOGGUZ_ATTRIBUTION='@pablogguz_';
export const PABLOGGUZ_STATUS='Añadiendo un enlace útil de @pablogguz_…';

const MIN_SCORE=4;
const SECOND_MIN=7;
const MAX_LINKS=2;

/** Trámites administrativos: no forzar estos enlaces exploratorios. */
const BLOCK_RE=/\b(padron|empadron|volante|certificado de empadronamiento|tie\b|nie\b|cita previa|renovar dni|renovacion del dni|pasaporte|tramite(s)?|tramitar|sede electronica|registro general|escrito en el registro|carpeta ciudadana|como (pido|pedir|solicito|obtener|sacar))\b/;

/** Si el bloque administrativo coexiste con un tema de datos claros, no bloquear. */
const DATA_OVERRIDE_RE=/\b(barrio|renta|ingreso|crimen|delincuencia|nta|nacional transfer|poblacion extranjera|que estudiar|carreras universitarias|condiciones de vida)\b/;

function loadCatalog(){
 if(globalThis.PABLOGGUZ_LINKS)return globalThis.PABLOGGUZ_LINKS;
 try{
  return JSON.parse(readFileSync(join(ROOT,'../data/pablogguz-links.json'),'utf8'));
 }catch{
  return {attribution:PABLOGGUZ_ATTRIBUTION,links:[]};
 }
}

function normalize(text){
 return String(text||'')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'')
  .toLowerCase()
  .replace(/[^a-z0-9ñü\s.-]/g,' ')
  .replace(/\s+/g,' ')
  .trim();
}

function scoreLink(q,link){
 let score=0;
 const matched=[];
 const haystack=[link.title,link.blurb,...(link.tags||[])].map(normalize);
 const title=normalize(link.title);
 const id=normalize(link.id);

 // Coincidencia directa del nombre del recurso.
 if(title.length>=4&&q.includes(title)){score+=8;matched.push(link.title)}
 if(id&&q.includes(id.replace(/-/g,' '))){score+=6;matched.push(link.id)}
 if(id&&q.includes(id.replace(/-/g,''))){score+=6;matched.push(link.id)}

 for(const tag of link.tags||[]){
  const t=normalize(tag);
  if(!t)continue;
  if(t.includes(' ')){
   if(q.includes(t)){score+=t.split(' ').length>=3?6:5;matched.push(tag)}
  }else if(new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(q)){
   // Tags del catálogo son temáticos a propósito: un acierto claro basta.
   score+=t.length>=8?5:t.length>=5?4:3;
   matched.push(tag);
  }
 }

 // Bonus si varios tags distintos pegan.
 const uniq=[...new Set(matched)];
 if(uniq.length>=2)score+=2;
 if(uniq.length>=3)score+=2;

 // Evitar falsos positivos muy genéricos («renta» sola sin contexto de observatorio/comparar).
 if(link.id==='observatorio-renta'&&/\brenta\b/.test(q)&&!/(observatorio|condiciones de vida|desigualdad|pobreza|ecv|renta media|renta neta)/.test(q)&&score<MIN_SCORE+1){
  score-=2;
 }
 if(link.id==='compara-tu-ingreso'&&/\b(ingreso|renta)\b/.test(q)&&!/(compar|percentil|distribucion|mi renta|mi ingreso|donde estoy)/.test(q)&&score<MIN_SCORE+1){
  score-=2;
 }

 return {score,matched:uniq};
}

function toPayload(link,score){
 return {
  id:link.id,
  title:link.title,
  url:link.url,
  blurb:link.blurb,
  attribution:PABLOGGUZ_ATTRIBUTION,
  score
 };
}

/**
 * Elige 0–2 enlaces claramente útiles. Null si el encaje es débil (nunca volcar el catálogo).
 */
export function planPablogguzLinks(question){
 const catalog=loadCatalog();
 const links=catalog.links||[];
 if(!links.length)return null;

 const q=normalize(question);
 if(!q||q.length<4)return null;

 if(BLOCK_RE.test(q)&&!DATA_OVERRIDE_RE.test(q))return null;

 const ranked=[];
 for(const link of links){
  const {score,matched}=scoreLink(q,link);
  if(score>=MIN_SCORE)ranked.push({link,score,matched});
 }
 ranked.sort((a,b)=>b.score-a.score||a.link.id.localeCompare(b.link.id));
 if(!ranked.length)return null;

 const selected=[toPayload(ranked[0].link,ranked[0].score)];
 const second=ranked[1];
 if(
  second&&
  selected.length<MAX_LINKS&&
  second.score>=SECOND_MIN&&
  second.link.id!==ranked[0].link.id&&
  second.score>=ranked[0].score-3
 ){
  selected.push(toPayload(second.link,second.score));
 }

 return {links:selected,attribution:catalog.attribution||PABLOGGUZ_ATTRIBUTION};
}

export function pablogguzLinksLikely(question){
 return !!planPablogguzLinks(question);
}

/** Contexto corto para Grok + fuentes UI. */
export function gatherPablogguzLinksContext(question){
 const plan=planPablogguzLinks(question);
 if(!plan?.links?.length)return null;

 const lines=plan.links.map((l,i)=>`${i+1}) ${l.title} — ${l.blurb}\nURL: ${l.url}\nAtribución: ${PABLOGGUZ_ATTRIBUTION}`);
 const text=[
  'Enlaces útiles curados por @pablogguz_ (recursos exploratorios, no sedes oficiales).',
  'Menciónalos solo si refuerzan la respuesta. Trámites y sedes oficiales tienen prioridad.',
  'No inventes datos de estas webs; enlaza y describe el propósito en una frase.',
  ...lines
 ].join('\n');

 const sources=plan.links.map(l=>({
  title:`${l.title} · ${PABLOGGUZ_ATTRIBUTION}`,
  url:l.url,
  blurb:l.blurb,
  origin:'pablogguz',
  attribution:PABLOGGUZ_ATTRIBUTION
 }));

 return {text,sources,links:plan.links};
}
