import {municipiosMapa,provinciasMapa} from './municipios-mapa.mjs';

// Avisos de brecha en vivo para /cncia. Salen del registro ciudadano brechas.es, por su servidor MCP público.
const brechasOrigen='https://brechas.es';
const brechasMemoria=new Map();
const brechasRitmo={hasta:0,usadas:0};
const brechasSinTildes=texto=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

const brechasTemas=[
 {pide:/\b(dni|nie|nif|pasaportes?|documentos? de identidad)\b/,busca:'DNI',tiene:/\b(DNI|NIE|NIF|pasaporte|documento|identidad)\b/i,nombre:'documentos de identidad'},
 {pide:/\b(tarjetas?|cvv)\b/,busca:'tarjeta',tiene:/tarjeta(?! de fideliza)/i,nombre:'tarjetas'},
 {pide:/\b(iban|cuentas? bancarias?|datos bancarios)\b/,busca:'banc',tiene:/IBAN|banc|cuentas\b/i,nombre:'cuentas bancarias'},
 {pide:/\b(contrasenas?|claves?)\b/,busca:'contrase',tiene:/contraseña|clave/i,nombre:'contraseñas'},
 {pide:/\b(salud|datos medicos|historias? clinicas?|historial medico)\b/,busca:'',tiene:/salud|médic|clínic|tratamiento|bajas|discapacidad|diagnóstic/i,nombre:'datos de salud'}
];
const brechasSectores={banca:/^(los |las )?(bancos?|banca)$/,seguros:/^(los |las )?(seguros|aseguradoras?)$/,comercio:/^(los |las )?(tiendas?|comercios?)$/,telecomunicaciones:/^(los |las )?(operadoras?|telecos?|telefonicas|telecomunicaciones)$/,turismo:/^(los |las )?(hoteles|hotel|turismo)$/,energia:/^(los |las )?(electricas|energeticas|energia)$/,salud:/^(los |las )?(hospitales|clinicas|sanidad)$/,administracion:/^(la |las )?(administracion|administraciones|gobierno|ministerios)$/};
const brechasVacias=new Set('hola buenas gracias a ante con contra de del desde donde el en entre esta este estas estos han ha habido hay la las le les lo los me mi mis para pero por que quien quienes se si sin sobre su sus tu un una unos unas y o al es son fue cuando cuantos cuantas cual cuales como empresa empresas compania entidad entidades organismo organismos dime cuentame ensename muestrame busca buscar quiero saber ver ultima ultimas ultimo ultimos reciente recientes nuevo nuevas brecha brechas dato datos ataque ataques atacado atacada atacados atacadas ciberataque ciberataques hackeo hackeos hackeado hackeada hackeados hackeadas hackean hackear filtrado filtrada filtrados filtradas filtracion filtraciones filtran robado robada robados robadas robo robos roban sufrido afectado afectada afectados afectadas expuesto expuestos expuesta expuestas pasado pasa pasando ocurrido ocurriendo hoy ayer ahora semana mes ano dia dias tenido tiene tienen alguna algun alguno espana cliente clientes soy riesgo muy alto grave graves bancarios bancaria bancarias'.split(' '));

export function interpretarPregunta(pregunta,hoy) {
 const texto=pregunta.replace(/[¿?¡!"«»,;:()]/g,' ').replace(/\.(?=\s|$)/g,' ').replace(/\s+/g,' ').trim();
 const llano=brechasSinTildes(texto);
 const filtro={};
 const restar=dias=>new Date(Date.parse(hoy)-dias*864e5).toISOString().slice(0,10);
 if(/\bhoy\b/.test(llano))filtro.dateFrom=filtro.dateTo=hoy;
 else if(/\bayer\b/.test(llano))filtro.dateFrom=filtro.dateTo=restar(1);
 else if(/\besta semana\b|\bultimos dias\b/.test(llano))filtro.dateFrom=restar(7);
 else if(/\beste mes\b/.test(llano))filtro.dateFrom=hoy.slice(0,8)+'01';
 else if(/\beste ano\b/.test(llano))filtro.dateFrom=hoy.slice(0,4)+'-01-01';
 else {const ano=llano.match(/\b20[12]\d\b/)?.[0];if(ano){filtro.dateFrom=ano+'-01-01';filtro.dateTo=ano+'-12-31'}}
 if(/\b(mas graves?|riesgo muy alto|graves)\b/.test(llano))filtro.risk='very_high';
 const tema=brechasTemas.find(t=>t.pide.test(llano));
 const palabras=texto.split(' ').filter(Boolean),utiles=palabras.map((p,i)=>{const n=brechasSinTildes(p);return brechasVacias.has(n)||/^(20[12]\d|mas)$/.test(n)||tema?.pide.test(n)||(tema&&/^(dni|identidad|cuentas?|medicos|historias?|historial|medico|clinicas?|documentos?)$/.test(n))?-1:i}).filter(i=>i>=0);
 let empresa=utiles.length?palabras.slice(utiles[0],utiles.at(-1)+1).join(' ').slice(0,100):'';
 const sector=Object.entries(brechasSectores).find(([,regla])=>regla.test(brechasSinTildes(empresa)))?.[0];
 empresa=empresa.replace(/^ayuntamientos$/i,'Ayuntamiento').replace(/^universidades$/i,'Universidad').replace(/^diputaciones$/i,'Diputación');
 return {filtro,tema,empresa,sector};
}

async function brechasPedir(clave,vida,pedir) {
 const guardado=brechasMemoria.get(clave),ahora=Date.now();
 if(guardado&&guardado.hasta>ahora)return guardado.datos;
 if(brechasRitmo.hasta<ahora){brechasRitmo.hasta=ahora+60000;brechasRitmo.usadas=0}
 try{
  if(++brechasRitmo.usadas>60)throw new Error('Demasiadas consultas a brechas.es');
  const datos=await pedir();
  if(brechasMemoria.size>=200)brechasMemoria.delete(brechasMemoria.keys().next().value);
  brechasMemoria.set(clave,{datos,hasta:ahora+vida});
  return datos;
 }catch(error){if(guardado)return guardado.datos;throw error}
}

function brechasBuscar(filtro,fetcher) {
 return brechasPedir(JSON.stringify(filtro),300000,async()=>{
  const respuesta=await fetcher(brechasOrigen+'/mcp',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'search_breaches',arguments:filtro}}),signal:AbortSignal.timeout(8000)});
  if(!respuesta.ok)throw new Error('HTTP '+respuesta.status);
  const {result}=await respuesta.json();
  if(!result||result.isError||!Array.isArray(result.structuredContent?.notices))throw new Error('Respuesta no válida de brechas.es');
  return {siguiente:result.structuredContent.nextOffset,avisos:result.structuredContent.notices.filter(a=>String(a.url).startsWith(brechasOrigen+'/')).map(a=>({url:a.url,empresa:a.company,fecha:a.notifiedOn,riesgo:a.risk,datos:a.dataSummary,pendiente:!!a.scopePending,suceso:a.whatHappened,consejo:a.advice}))};
 });
}

const brechasLugares={},brechasAlias={'la laguna':'san cristobal de la laguna'};
function brechasSituar(empresa) {
 const partes=brechasSinTildes(empresa).replace(/-/g,' ').match(/^(ayuntamiento|universidad|diputacion)(?: provincial| foral)? de (.+)$/);
 if(!partes)return null;
 const tipo=partes[1]==='diputacion'?'provincias':'municipios';
 const lugares=brechasLugares[tipo]||=new Map((tipo==='provincias'?provinciasMapa:municipiosMapa).split('|').map(l=>{const [nombre,punto]=l.split(':');return [nombre,punto.split(',').map(Number)]}));
 return lugares.get(brechasAlias[partes[2]]||partes[2])||null;
}

async function brechasEnElMapa(hoy,fetcher) {
 const desde=`${Number(hoy.slice(0,4))-1}${hoy.slice(4,8)}${hoy.slice(8)==='29'?'28':hoy.slice(8)}`;
 const listas=await Promise.all(['Ayuntamiento','Diputación','Universidad'].map(company=>brechasBuscar({company,dateFrom:desde,limit:20},fetcher)));
 const vistos=new Set(),puntos=[];
 for(const aviso of listas.flatMap(l=>l.avisos).sort((a,b)=>b.fecha.localeCompare(a.fecha))) {
  const punto=brechasSituar(aviso.empresa);
  if(!punto||vistos.has(aviso.empresa))continue;
  vistos.add(aviso.empresa);
  puntos.push({x:punto[0],y:punto[1],empresa:aviso.empresa,fecha:aviso.fecha,datos:aviso.datos,url:aviso.url});
 }
 return puntos;
}

function brechasNotificaciones(fetcher) {
 return brechasPedir('aepd',3600000,async()=>{
  const respuesta=await fetcher(brechasOrigen+'/datos/brechas-aepd.json',{signal:AbortSignal.timeout(8000)});
  if(!respuesta.ok)throw new Error('Sin datos de la AEPD');
  const {mensual,anual}=(await respuesta.json()).evolucion.notificaciones,hasta=mensual.at(-1).periodo,ano=Number(hasta.slice(0,4))-1;
  const total=mensual.filter(m=>m.periodo.startsWith(hasta.slice(0,5))).reduce((t,m)=>t+m.valor,0),anterior=anual.find(a=>a.periodo===String(ano)).valor;
  return {hasta,total,ano,anterior};
 });
}

async function brechasResponder(pregunta,hoy,fetcher) {
 const {filtro,tema:temaPedido,empresa,sector}=interpretarPregunta(pregunta,hoy);
 // Si nombra una empresa, se enseñan todos sus avisos y no solo los del dato por el que pregunta.
 const tema=empresa?null:temaPedido;
 if(sector)return {frase:'Los avisos de ese sector están reunidos en brechas.es.',avisos:[],enlace:`${brechasOrigen}/brechas/sector-${sector}/`};
 if(!empresa&&!temaPedido&&!Object.keys(filtro).length)return {frase:'Prueba con el nombre de una empresa, un dato como «DNI» o una fecha como «esta semana».',avisos:[]};
 if(empresa.length===1)return {frase:'Escribe al menos dos letras del nombre.',avisos:[]};
 const base={...filtro,...(empresa&&{company:empresa}),...(tema?.busca&&{affectedData:tema.busca}),limit:20};
 // El registro también encuentra fichas que dicen «no se filtraron contraseñas»: solo cuentan las que lo llevan en el resumen.
 const avisos=[];let inicio=0,quedan=false;
 for(let pagina=0;pagina<(tema?5:1)&&avisos.length<=8;pagina++) {
  const parte=await brechasBuscar({...base,offset:inicio},fetcher);
  avisos.push(...(tema?parte.avisos.filter(a=>tema.tiene.test(a.datos)):parte.avisos));
  quedan=parte.siguiente!=null;inicio=parte.siguiente;
  if(!quedan)break;
 }
 const que=[tema&&`con ${tema.nombre}`,empresa&&`de «${empresa}»`,filtro.risk&&'de riesgo muy alto',filtro.dateFrom&&(filtro.dateFrom===filtro.dateTo?(filtro.dateFrom===hoy?'con fecha de hoy':'con fecha de ayer'):filtro.dateTo?`de ${filtro.dateFrom.slice(0,4)}`:'en ese periodo')].filter(Boolean).join(' ');
 if(!avisos.length)return {frase:`No hay avisos ${que} en el registro. Eso no garantiza que no haya ocurrido.`,avisos:[]};
 const mostrados=avisos.slice(0,8),mas=quedan||avisos.length>8;
 return {frase:mas?`Estos son los ${mostrados.length} avisos más recientes ${que}.`:avisos.length===1?`Hay un aviso ${que}.`:`Hay ${avisos.length} avisos ${que}.`,avisos:mostrados};
}

export async function handleBrechas(request,env={},fetcher=fetch) {
 const cabeceras={'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'};
 if(request.method!=='GET')return Response.json({error:'Método no permitido.'},{status:405,headers:cabeceras});
 const pregunta=(new URL(request.url).searchParams.get('pregunta')||'').trim().slice(0,160);
 const hoy=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
 try{
  if(pregunta)return Response.json(await brechasResponder(pregunta,hoy,fetcher),{headers:cabeceras});
  const [ultimos,mapa,aepd]=await Promise.all([brechasBuscar({limit:20},fetcher),brechasEnElMapa(hoy,fetcher).catch(()=>[]),brechasNotificaciones(fetcher).catch(()=>null)]);
  return Response.json({hoy,consultado:new Date().toISOString(),avisos:ultimos.avisos.slice(0,8),mapa,aepd},{headers:{...cabeceras,'Vercel-CDN-Cache-Control':'max-age=240, stale-while-revalidate=600'}});
 }catch(error){
  // El motivo permite distinguir un bloqueo de brechas.es a nuestro servidor de una caída.
  const motivo=/^HTTP \d+$/.test(error?.message)?error.message:String(error?.name||'Error');
  console.error(JSON.stringify({event:'brechas_error',motivo}));
  return Response.json({error:'brechas.es no responde ahora mismo.',motivo},{status:503,headers:cabeceras});
 }
}

// ---- Chat de España.es ----
export const BRECHAS_LOGO='assets/brechas-es.svg';
export const BRECHAS_STATUS='Consultando los avisos de brechas.es…';
const brechasSenal=/\b(hacke\w*|jacke\w*|ciberataque\w*|ransomware|brechas? de (datos|seguridad)|brechas\.es|(filtra\w*|roba\w*|robo|fuga|filtracion(es)?|expuest\w*) (de |los |las |mis |sus |tus |unos )*(datos|dni|tarjetas?|contrasenas?|claves|iban|cuentas)|(datos|dni|tarjetas?|contrasenas?|claves|iban) (\w+ ){0,3}(filtra\w*|roba\w*|expuest\w*)|(atacad[oa]s?|ataque informatico))\b/;
// «Me han hackeado, ¿qué hago?» o «cómo evitar…» piden ayuda, no una búsqueda por empresa.
const brechasAyuda=/\b(que hago|que puedo hacer|como (evit|proteg|denunci|recuper|sab)\w*|donde denunci\w*|que es|que son|que significa)\b/;
export function brechasProbable(pregunta){
 const q=brechasSinTildes(String(pregunta||''));
 return brechasSenal.test(q)&&!/brecha salarial|brecha de genero|brecha digital/.test(q);
}
/** Última pregunta sobre brechas, o la que sigue a una («¿y Renfe?»). */
export function preguntaDeBrechas(mensajes){
 const usuario=mensajes.filter(m=>m.role==='user').map(m=>String(m.content||'').trim());
 const ultima=usuario.at(-1)||'';
 if(brechasProbable(ultima))return ultima;
 return /^¿?\s*y\s+\S/i.test(ultima)&&ultima.length<60&&brechasProbable(usuario.at(-2))?ultima.replace(/^¿?\s*y\s+/i,''):null;
}
export async function gatherBrechasContext(pregunta,fetcher=fetch){
 const hoy=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
 const corta=String(pregunta).slice(0,160),ayuda=brechasAyuda.test(brechasSinTildes(corta));
 let r=ayuda?{frase:'La persona pide ayuda, no una búsqueda. Estos avisos recientes son solo contexto.',avisos:[]}:await brechasResponder(corta,hoy,fetcher);
 if(!ayuda&&/^Prueba con/.test(r.frase))r={frase:'Últimos avisos del registro.',avisos:(await brechasBuscar({limit:20},fetcher)).avisos.slice(0,6)};
 const riesgo={very_high:'muy alto',high:'alto',medium:'medio',low:'bajo'};
 const text=[`Resultado de la búsqueda (${hoy}): ${r.frase}`,...r.avisos.slice(0,6).map(a=>`- ${a.empresa} | aviso del ${a.fecha} | datos: ${a.datos}${a.pendiente?' | ALCANCE POR CONFIRMAR':''} | riesgo estimado: ${riesgo[a.riesgo]||'sin dato'} | ${a.suceso} | Consejo: ${a.consejo} | Ficha: ${a.url}`),...(r.enlace?[`Lista del sector: ${r.enlace}`]:[]),'Ayuda gratuita de INCIBE: teléfono 017. Para denunciar: Policía Nacional o Guardia Civil.'].join('\n');
 const sources=[...r.avisos.slice(0,4).map(a=>({title:`${a.empresa}: ${a.datos}`,url:a.url,origin:'brechas'})),{title:'brechas.es · registro ciudadano de brechas',url:r.enlace||brechasOrigen+'/',origin:'brechas'}];
 return {text,sources,avisos:r.avisos,ayuda};
}
/** Respuesta directa con los avisos, para cuando el modelo no está disponible. */
export function respuestaDeBrechas({avisos,ayuda,sources}){
 const dia=f=>new Date(f+'T12:00:00Z').toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Madrid'});
 const lineas=avisos.slice(0,6).map(a=>`- **[${a.empresa}](${a.url})**, ${dia(a.fecha)}: ${a.datos}.${a.pendiente?' Alcance por confirmar.':''}`);
 const inicio=ayuda?'Si has sufrido un ciberataque, llama al **017**, el teléfono gratuito de INCIBE. Para denunciar, acude a la Policía Nacional o a la Guardia Civil.':avisos.length?`## Avisos de brechas\n\n${lineas.join('\n')}`:'No hay avisos sobre eso en el registro. Eso no garantiza que no haya ocurrido.';
 return `${inicio}\n\nFuente: [brechas.es](${sources.at(-1).url}), un registro ciudadano que no es oficial ni recoge todos los casos.`;
}
/** Eventos del chat con los avisos y sin modelo. */
export async function eventosDeBrechas(pregunta,fetcher=fetch){
 const datos=await gatherBrechasContext(pregunta,fetcher);
 return [{type:'status',text:BRECHAS_STATUS,logos:[BRECHAS_LOGO]},{type:'reforma',name:'brechas.es',logo:BRECHAS_LOGO},{type:'delta',text:respuestaDeBrechas(datos)},{type:'sources',sources:datos.sources}];
}
