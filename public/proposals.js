/* Shared, attributed programme. These are proposals, not current legal entitlements. */
(()=>{
const groups={casa47:{title:'CASA47',url:'casa47.html',aliases:['casa 47','vpo','vivienda'],anchor:'casa47',logo:'assets/casa47.png'},carpeta:{title:'Mi Carpeta Ciudadana',url:'mi-carpeta-ciudadana.html',aliases:['carpeta','enacion'],anchor:'carpeta-ciudadana',logo:'assets/mi-carpeta-ciudadana.png'},epadron:{title:'ePadrón',url:'epadron.html',aliases:['padron','mudanza','mudarm','domicilio','empadron'],anchor:'epadron',logo:'escudo-dorado.svg'}};
const measures=[
{id:'gestion-vpo',group:'casa47',title:'Una gestión común de la vivienda protegida',text:'CASA47 absorbería todas las VPO de los PMV (organismos municipales de vivienda) y de los departamentos de vivienda de cada comunidad autónoma para gestionarlas de manera común. El objetivo propuesto es construir 1 millón de viviendas de protección oficial.',keywords:'casa47 casa 47 vivienda vpo millon construir construccion municipal pmv comunidad autonomica absorber'},
{id:'avales-jovenes',group:'casa47',title:'Más apoyo para comprar y alquilar',text:'Se propone un aval público de hasta el 25% del valor de la vivienda para jóvenes hipotecados, avales para alquiler y la ampliación del Bono Joven de Alquiler. En esta propuesta, se considera joven a quien tiene entre 16 y 30 años, ambos incluidos. Este tramo no equivale a un derecho vigente ni permite contratar una hipoteca siendo menor de edad; los requisitos específicos de cada medida quedan por desarrollar. No se fijan aquí los importes del bono.',keywords:'aval garantia joven jovenes hipoteca hipotecados 25 bono alquiler comprar compra edad requisitos 16 30 años jovenes'},
{id:'oferta-alquiler',group:'casa47',title:'Más oferta de alquiler',text:'La propuesta plantea eliminar la Ley de Vivienda para suprimir los topes al alquiler y fomentar la oferta. Es una reforma del programa, no una descripción de la legislación vigente.',keywords:'ley vivienda tope topes renta alquiler precio oferta derogar eliminar'},
{id:'pisos-turisticos',group:'casa47',title:'Pisos turísticos dentro de la legalidad',text:'Regular los pisos turísticos, prohibir las viviendas ilegales en plataformas como Airbnb y aumentar las tasas en zonas no turísticas.',keywords:'turistico turisticos airbnb plataforma ilegal tasa tasas turismo'},
{id:'suelo-permisos',group:'casa47',title:'Suelo disponible. Permisos más ágiles.',text:'Liberalizar suelo público y agilizar los permisos de construcción para facilitar nueva oferta de vivienda.',keywords:'suelo publico liberar liberalizar permiso licencia construir construccion'},
{id:'parque-social',group:'casa47',title:'Recuperar vivienda para uso social',text:'Adquirir viviendas embargadas por bancos para destinarlas a vivienda social de compra y alquiler. CASA47 absorbería las viviendas de la Sareb y adquiriría posibles edificaciones afectadas por fondos de inversión, además de viviendas de los denominados «fondos buitre», especialmente extranjeros.',keywords:'sareb banco bancos embargada embargadas fondo fondos buitre inversion extranjero extranjeros social compra alquiler adquirir'},
{id:'seguridad-vivienda',group:'casa47',title:'Protección jurídica y respuesta especializada',text:'Modificar la legislación para garantizar desalojos en 24/48 horas, endurecer penas y crear oficinas municipales de asesoría jurídica, teléfonos de atención 24 horas y unidades de policía local y judiciales especializadas. El plazo es un objetivo de reforma, no un plazo legal garantizado hoy.',keywords:'ocupacion okupacion okupa desalojo desalojos 24 48 pena penas policia judicial oficina asesoria seguridad juridica telefono'},
{id:'financiacion-vivienda',group:'casa47',title:'Financiación europea elegible',text:'Utilizar la parte de los fondos Next Generation EU que pueda destinarse a construir vivienda, de acuerdo con su elegibilidad y disponibilidad. El programa no cifra una dotación ni da por aprobada esa financiación.',keywords:'next generation eu europeo europa fondo fondos financiacion presupuesto dinero coste costo'},
{id:'carpeta-unica',group:'carpeta',title:'Una puerta única, desde cualquier dispositivo',text:'Ampliar Mi Carpeta Ciudadana como plataforma digital integral que centralice los servicios públicos de España en un entorno seguro y accesible. Permitiría gestionar trámites, consultar información y expedientes y ejercer derechos desde cualquier dispositivo y en cualquier momento. Se mantiene el nombre y el logo de Mi Carpeta Ciudadana; eNación era el nombre anterior de la idea.',keywords:'carpeta ciudadana enacion plataforma digital centralizar centralizada tramite expediente documento notificacion derechos movil dispositivo'},
{id:'servicios-integrados',group:'carpeta',title:'Los servicios públicos, bajo una misma interfaz',text:'Integrar identidad digital, AEAT, sanidad, seguridad, movilidad, empleo y transparencia, junto con una carpeta personalizada de documentos, expedientes y avisos. La propuesta conecta servicios de distintas administraciones para simplificar la relación con la ciudadanía.',keywords:'identidad clave dni aeat hacienda renta sanidad salud seguridad movilidad dgt empleo sepe servicio integracion documentos aviso notificacion'},
{id:'control-ciudadano',group:'carpeta',title:'Transparencia y control ciudadano',text:'Publicar en tiempo real gastos, contratos y retribuciones públicas, con información accesible para el control ciudadano. Es parte del diseño propuesto; los paneles de esta web no muestran datos públicos en directo.',keywords:'transparencia gasto gastos contrato contratos retribucion retribuciones salario sueldo sueldos tiempo real control ciudadano'},
{id:'administracion-accesible',group:'carpeta',title:'Digital, inclusiva y segura',text:'Una Administración 100% digital, inclusiva y eficiente: diseño moderno y accesible, tecnologías seguras y automatización de procesos. El proyecto persigue que la simplificación llegue a todos los usuarios, sin barreras de dispositivo o accesibilidad.',keywords:'accesible accesibilidad inclusiva eficiente automatizacion seguridad privacidad digital tecnologia'},
{id:'padron-unificado',group:'epadron',title:'Un padrón conectado con el INE',text:'Crear ePadrón, una plataforma unificada entre ayuntamientos, administraciones y el Instituto Nacional de Estadística (INE) para coordinar el padrón municipal. Es una propuesta de sistema común; no está conectada a registros reales en esta demostración.',keywords:'epadron padron empadronar empadronamiento municipio municipal ayuntamiento ine estadistica registro unificado'},
{id:'cambio-domicilio',group:'epadron',title:'Cambiar de domicilio una sola vez',text:'Al solicitar el alta en un nuevo municipio, el sistema propuesto coordinaría la baja automática del padrón anterior y la actualización de domicilio ante las administraciones correspondientes, como AEAT, Seguridad Social y DGT. El flujo conceptual también contempla coordinar padrón y otros servicios en el nacimiento de un hijo.',keywords:'mudanza mudar mudarme domicilio direccion cambio baja alta anterior automatico automatica nacimiento hijo bebe'}
];
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const stop=new Set('que como para por una unos unas del las los con desde esta este esto eso mas sus mis cual cuales cuando donde puedo seria funcionaria explicame sobre todo todas todos propuesta propuestas quiero saber hay hace hacer tiene tendria'.split(' '));
function retrieve(messages){
 const query=normalize(messages.at(-1)?.content||'').replace(/^[^a-z0-9]+/,'');
 if(/reforma digital/.test(query))return null;
 const ministry=/ministerio|reto digital|transformacion nacional/.test(query);
 if(ministry)return {text:'El proyecto España.es se presenta bajo Transformación Nacional, Reto Digital, Juvenil y de la Vivienda. Esta denominación pertenece al prototipo conceptual.',sources:[{url:'acerca-de.html',title:'Marco del proyecto'}],group:'carpeta'};
 const tokens=query.match(/[a-z0-9]+/g)?.filter(t=>t.length>2&&!stop.has(t))||[];
 const broad=/todas las propuestas|todo el programa|resumen del programa/.test(query);
 function topic(text){const q=normalize(text);return Object.entries(groups).find(([id,g])=>[id,g.title,...(g.aliases||[])].some(a=>q.includes(normalize(a))))?.[0]||null;}
 let explicit=topic(query);
 let scored=measures.map(m=>({m,score:tokens.reduce((n,t)=>n+(normalize(m.title+' '+m.text+' '+(m.keywords||'')).split(/[^a-z0-9]+/).some(w=>w===t||t.length>4&&w.startsWith(t))?1:0),0)}));
 // Short follow-ups inherit the last identifiable topic, not unrelated previous text.
 if(!explicit&&(/^(y |y los |y las |cuanto |cuales |que requisitos|esta vigente|es ley|ya puedo|puedo solicitar)/.test(query)||!tokens.length)){
  for(let i=messages.length-2;i>=0;i--){if(messages[i].role!=='user')continue;const prev=normalize(messages[i].content);explicit=topic(prev);if(explicit)break;}
 }
 if(explicit)scored=scored.filter(x=>x.m.group===explicit);
 scored.sort((a,b)=>b.score-a.score);
 let chosen;
 const overview=/que (es|propone)|explicame todas|resumen|como funcionaria/.test(query);
 if(broad)chosen=measures;
 else if(explicit&&(overview||scored[0]?.score===0))chosen=measures.filter(m=>m.group===explicit);
 else chosen=scored.filter(x=>x.score>0).slice(0,4).map(x=>x.m);
 if(!chosen.length)return null;
 const asksCurrent=/vigente|es ley|aprobado|aprobada|ya puedo|puedo solicitar|solicitarlo|en vigor|actualmente|hoy/.test(query);
 const groupKey=explicit||chosen[0].group;
 const groupTitle=groups[groupKey].title;
 const intent=`Voy a consultar la propuesta de ${groupTitle} en el programa de España.es.`;
 const disclaimer=asksCurrent?'Estas son **propuestas** del proyecto de Alex Martín, no derechos ni ayudas vigentes. Esta web no permite solicitar ayudas ni presentar trámites.\n\n':'';
 const body=chosen.map(m=>`## ${m.title}\n\n${m.text}`).join('\n\n');
 const text=`${disclaimer}${body}`;
 return {text,intent,group:groupKey,sources:chosen.map(m=>({url:groups[m.group].url+'#'+m.id,title:m.title+' · Propuesta'}))};
}
async function* answer({messages,signal}){
 const result=retrieve(messages);if(!result)return;
 const g=groups[result.group];
 if(signal?.aborted)throw new DOMException('Cancelado','AbortError');
 yield {type:'intent',text:result.intent||`Voy a consultar la propuesta de ${g.title} en el programa de España.es.`};
 yield {type:'status',text:'Preparando tu respuesta…',logos:[g.logo,'favicon.svg']};
 yield {type:'identity',name:g.title+' · Propuesta',logo:g.logo};
 for(const paragraph of result.text.split('\n\n')){
  if(signal?.aborted)throw new DOMException('Cancelado','AbortError');
  yield {type:'delta',text:paragraph+'\n\n'};
 }
 yield {type:'sources',sources:result.sources};
}
globalThis.EspanaPropuestas=Object.freeze({groups,measures,retrieve,answer});
})();
