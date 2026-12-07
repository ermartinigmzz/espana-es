/** Gráficos económicos de Jon González (@jongonzlz) — archivo público, adjunto selectivo. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';

const ROOT=dirname(fileURLToPath(import.meta.url));
export const JON_CHART_LOGO='assets/jon-gonzalez.svg';
export const JON_CHART_STATUS='Añadiendo un gráfico de Jon González…';
export const JON_ATTRIBUTION='Jon González (@jongonzlz)';

const MIN_SCORE=7;
const SECOND_MIN=9;
const MAX_CHARTS=2;

/** Temas administrativos donde un gráfico económico casi nunca aporta. */
const BLOCK_RE=/\b(padron|empadron|volante|certificado de empadronamiento|tie\b|nie\b|cita previa|renovar dni|renovacion del dni|pasaporte|tramite(s)?|tramitar|sede electronica|registro general|escrito en el registro|carpeta ciudadana|como (pido|pedir|solicito|obtener|sacar))\b/;

/** Excepción: si el bloque administrativo coexiste con un tema económico fuerte, no bloquear. */
const ECONOMIC_OVERRIDE_RE=/\b(pension|pensiones|irpf|iva|impuesto|fiscal|salario|sueldo|paro|empleo|vivienda|alquiler|hipoteca|deuda publica|deficit|pib|gasto publico|migracion|inmigracion|demografia|natalidad)\b/;

const CAT_KEYWORDS={
 salarios_y_empleo:[
  'salario','salarios','sueldo','sueldos','empleo','paro','desempleo','desocupacion','afiliacion','afiliado',
  'trabajador','trabajadores','smi','mileurista','nini','cobertura','parados','ocupacion','insercion',
  'brecha salarial','coste laboral','horas trabajadas','temporalidad'
 ],
 impuestos_y_fiscalidad:[
  'irpf','iva','impuesto','impuestos','fiscal','fiscalidad','tributo','tributacion','presion fiscal','cotizacion',
  'cotizaciones','tipo marginal','recaudacion tributaria','hacienda','aeat'
 ],
 pensiones:[
  'pension','pensiones','pensionista','pensionistas','jubilacion','jubilado','revalorizacion','pacto de toledo',
  'pension media','gasto en pensiones'
 ],
 demografia_y_migracion:[
  'demografia','demografico','migracion','migratorio','inmigracion','inmigrante','emigracion','natalidad',
  'fecundidad','envejecimiento','piramide','pais de nacimiento','nacidos en el extranjero','poblacion residente',
  'proyeccion demografica','esperanza de vida'
 ],
 vivienda:[
  'vivienda','viviendas','alquiler','hipoteca','precio de la vivienda','precio vivienda','emancipacion',
  'acceso a la vivienda','esfuerzo hipotecario','mercado inmobiliario'
 ],
 deuda_y_deficit:[
  'deuda publica','deuda','deficit','deficit publico','ratio deuda','intereses de la deuda'
 ],
 gasto_publico:[
  'gasto publico','gasto social','presupuestos generales','pge','gasto por funciones','administraciones publicas gasto'
 ],
 pib_y_economia:[
  'pib','producto interior','crecimiento economico','productividad','renta disponible','renta bruta','economia española',
  'ciclo economico','inversores','empresarios'
 ],
 otros:[
  'pobreza','exclusion social','fin de mes','riesgo de pobreza','aropec'
 ]
};

const STOP=new Set([
 'el','la','los','las','un','una','de','del','al','a','en','y','o','u','que','como','cual','cuando','donde',
 'por','para','con','sin','sobre','entre','hasta','desde','esta','este','estos','estas','hay','mas','muy',
 'ano','anos','espana','espanol','espanola','dato','datos','grafico','graficos','evolucion','variacion',
 'comparacion','frente','segun','versus','vs','the','of','and'
]);

function loadCatalog(){
 if(globalThis.JON_GONZALEZ_CHARTS)return globalThis.JON_GONZALEZ_CHARTS;
 try{
  return JSON.parse(readFileSync(join(ROOT,'../data/jon-gonzalez-charts.json'),'utf8'));
 }catch{
  return {charts:[],attribution:JON_ATTRIBUTION};
 }
}

function normalize(text){
 return String(text||'')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'')
  .toLowerCase()
  .replace(/[^a-z0-9ñü\s]/g,' ')
  .replace(/\s+/g,' ')
  .trim();
}

function tokens(text){
 return [...new Set((normalize(text).match(/[a-z0-9ñü]{3,}/g)||[]).filter(t=>!STOP.has(t)))];
}

function detectCategories(q){
 const hits=[];
 for(const [cat,words] of Object.entries(CAT_KEYWORDS)){
  let score=0;
  const matched=[];
  for(const word of words){
   const n=normalize(word);
   if(n.includes(' ')){
    if(q.includes(n)){score+=3;matched.push(word)}
   }else if(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(q)){
    score+=2;matched.push(word);
   }
  }
  if(score>0)hits.push({cat,score,matched});
 }
 hits.sort((a,b)=>b.score-a.score);
 return hits;
}

function titleScore(questionTokens,chart){
 const hay=new Set([...tokens(chart.title),...tokens(chart.takeaway||'')]);
 if(!hay.size||!questionTokens.length)return 0;
 let overlap=0;
 for(const t of questionTokens)if(hay.has(t))overlap++;
 // Tokens raros / específicos pesan más
 let bonus=0;
 for(const t of questionTokens){
  if(['irpf','iva','pib','smi','aropec','hipoteca','pension'].includes(t)&&hay.has(t))bonus+=2;
  if(['vivienda','salario','deuda','deficit','migracion','demografia','empleo','paro'].includes(t)&&hay.has(t))bonus+=1;
 }
 return overlap*2+bonus;
}

function complementary(a,b){
 if(!a||!b)return false;
 if(a.cat===b.cat)return false;
 const pairs=new Set([
  'pensiones|gasto_publico','gasto_publico|pensiones',
  'salarios_y_empleo|vivienda','vivienda|salarios_y_empleo',
  'impuestos_y_fiscalidad|gasto_publico','gasto_publico|impuestos_y_fiscalidad',
  'deuda_y_deficit|gasto_publico','gasto_publico|deuda_y_deficit',
  'demografia_y_migracion|pensiones','pensiones|demografia_y_migracion',
  'pib_y_economia|salarios_y_empleo','salarios_y_empleo|pib_y_economia'
 ]);
 return pairs.has(`${a.cat}|${b.cat}`);
}

function toPayload(chart,score){
 return {
  n:chart.n,
  cat:chart.cat,
  title:chart.title,
  takeaway:chart.takeaway||null,
  url:chart.url,
  image:chart.image,
  attribution:JON_ATTRIBUTION,
  score
 };
}

/**
 * Elige 0–2 gráficos claramente útiles para la pregunta.
 * Devuelve null si el encaje es débil (nunca spamear).
 */
export function planJonChart(question){
 const catalog=loadCatalog();
 const charts=catalog.charts||[];
 if(!charts.length)return null;

 const q=normalize(question);
 if(!q||q.length<4)return null;

 const blocked=BLOCK_RE.test(q)&&!ECONOMIC_OVERRIDE_RE.test(q);
 if(blocked)return null;

 const cats=detectCategories(q);
 if(!cats.length)return null;

 const qTokens=tokens(q);
 const catBoost=new Map(cats.map(c=>[c.cat,c.score]));
 const topCat=cats[0].cat;

 const ranked=[];
 for(const chart of charts){
  const boost=catBoost.get(chart.cat)||0;
  if(!boost&&chart.cat!=='otros')continue;
  // «otros» solo con solape fuerte de título
  const tScore=titleScore(qTokens,chart);
  if(chart.cat==='otros'&&tScore<4)continue;
  // Preferir categoría dominante; no arrastrar demografía a cualquier «población»
  let score=boost+tScore;
  if(chart.cat===topCat)score+=2;
  if(chart.takeaway)score+=0.5;
  // Penalizar gráficos muy genéricos de demografía si la pregunta no es demográfica
  if(chart.cat==='demografia_y_migracion'&&topCat!=='demografia_y_migracion')score-=4;
  if(score>=MIN_SCORE)ranked.push({chart,score});
 }

 ranked.sort((a,b)=>b.score-a.score||a.chart.n-b.chart.n);
 if(!ranked.length)return null;

 const first=ranked[0];
 if(first.score<MIN_SCORE)return null;

 const selected=[toPayload(first.chart,first.score)];
 const second=ranked[1];
 if(
  second&&
  selected.length<MAX_CHARTS&&
  second.score>=SECOND_MIN&&
  complementary(first.chart,second.chart)&&
  second.score>=first.score-3
 ){
  selected.push(toPayload(second.chart,second.score));
 }

 return {charts:selected,topCat,categoryHits:cats.slice(0,3)};
}

export function jonChartLikely(question){
 return !!planJonChart(question);
}

/** Contexto corto para Grok + payload UI (imagen + takeaway). Sin OCR crudo. */
export function gatherJonChartContext(question){
 const plan=planJonChart(question);
 if(!plan?.charts?.length)return null;

 const lines=plan.charts.map((c,i)=>{
  const take=c.takeaway?`Lectura: ${c.takeaway}`:'(Sin lectura corta; usa el título y enlaza el archivo.)';
  return `${i+1}) ${c.title}\n${take}\nArchivo: ${c.url}\nAtribución: ${JON_ATTRIBUTION}`;
 });

 const text=[
  'Gráficos económicos de Jon González (@jongonzlz), archivo público.',
  'Úsalos solo si refuerzan la respuesta. Las fuentes oficiales (INE, AEAT, etc.) tienen prioridad cuando ambas apliquen.',
  'No inventes cifras del gráfico; cita el título/lectura y el enlace.',
  ...lines
 ].join('\n');

 const sources=plan.charts.map(c=>({
  title:`${c.title} · ${JON_ATTRIBUTION}`,
  url:c.url,
  image:c.image,
  takeaway:c.takeaway||undefined,
  origin:'jon-gonzalez',
  attribution:JON_ATTRIBUTION
 }));

 return {
  text,
  sources,
  charts:plan.charts,
  logos:[JON_CHART_LOGO]
 };
}
