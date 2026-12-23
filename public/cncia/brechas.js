// Avisos en vivo de brechas.es: últimos avisos, preguntas y puntos del mapa.
const $=s=>document.querySelector(s);
const estado=$('[data-estado]'),lista=$('[data-avisos]'),volver=$('[data-volver]'),formulario=$('[data-pregunta]');
const RIESGO={very_high:'Riesgo muy alto',high:'Riesgo alto',medium:'Riesgo medio',low:'Riesgo bajo'};
const crear=(etiqueta,texto,clase)=>{const e=document.createElement(etiqueta);if(texto)e.textContent=texto;if(clase)e.className=clase;return e};
const enlace=(url,texto)=>{const a=crear('a',texto);a.href=url;return a};
const dia=fecha=>new Date(fecha+'T12:00:00Z').toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/Madrid'});
let estrenado=false,ultimo=null,vistos=null,turno=0,preguntando=false,consulta=0;

function ficha(aviso,nuevo) {
 const caja=crear('details'),cabeza=crear('summary'),texto=crear('span','','aviso-texto');caja.name='aviso';
 const empresa=crear('strong',aviso.empresa);if(nuevo)empresa.append(crear('em','Nuevo'));
 const tiempo=crear('time',dia(aviso.fecha));tiempo.dateTime=aviso.fecha;
 texto.append(empresa,crear('span',aviso.datos));
 const lado=crear('span','','aviso-lado');lado.append(tiempo,crear('span',RIESGO[aviso.riesgo]||'','riesgo '+(aviso.riesgo==='very_high'?'maximo':'')));
 cabeza.append(texto,lado);
 const cuerpo=crear('div');
 if(aviso.pendiente)cuerpo.append(crear('p','Alcance por confirmar.','pendiente'));
 cuerpo.append(crear('p',aviso.suceso));
 if(aviso.consejo){const p=crear('p');p.append(crear('strong','Qué hacer. '),aviso.consejo);cuerpo.append(p)}
 cuerpo.append(enlace(aviso.url,'Ver la ficha y sus fuentes'));
 caja.append(cabeza,cuerpo);return caja;
}
function pintar(avisos) {
 lista.replaceChildren(...avisos.map(a=>ficha(a,vistos&&!vistos.has(a.url))));
}
function pintarMapa(puntos) {
 const pines=$('[data-pines]'),puestos=[];
 // Los que caen casi encima de otro se apartan lo justo para poder señalarlos.
 puntos=puntos.map(p=>{let {x,y}=p;for(let i=0;i<8;i++){const o=puestos.find(o=>Math.hypot(o.x-x,o.y-y)<24);if(!o)break;const d=Math.hypot(x-o.x,y-o.y),a=d?Math.atan2(y-o.y,x-o.x):0;x=o.x+25*Math.cos(a+i*.7);y=o.y+25*Math.sin(a+i*.7)}puestos.push({x,y});return {...p,x,y}});
 pines.replaceChildren(...puntos.map(p=>{const li=crear('li'),a=enlace(p.url,'');li.style.left=p.x/10+'%';li.style.top=p.y/9.6+'%';if(p.x>620)li.className='izquierda';const s=crear('span');s.append(crear('strong',p.empresa),`${p.datos}. ${dia(p.fecha)}`);a.append(s);li.append(a);return li}));
 pines.hidden=$('[data-leyenda]').hidden=!puntos.length;
 // Entran una sola vez, cuando el mapa ha terminado de encenderse.
 if(estrenado){pines.classList.remove('estreno');return}
 const inicio=Number($('[data-mapa]').dataset.inicio),falta=inicio?Math.max(0,2.9-(performance.now()-inicio)/1000):2.9;
 $('[data-mapa]').parentElement.style.setProperty('--falta',falta.toFixed(2)+'s');
 [...pines.children].forEach((li,i)=>li.style.setProperty('--n',i));pines.classList.add('estreno');estrenado=true;
}
function mostrarUltimo() {
 preguntando=false;volver.hidden=true;
 if(!ultimo)return;
 const hora=new Date(ultimo.consultado).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Madrid'});
 estado.textContent=`Últimos avisos. Consultado a las ${hora}.`;estado.classList.add('vivo');
 pintar(ultimo.avisos);
}
// Primero, nuestro servidor. Si brechas.es no le atiende, la consulta sale del navegador, que su servidor público permite.
let directo=false;
async function leer(respuesta) {
 const datos=await respuesta.json();if(!respuesta.ok)throw new Error(datos.error);return datos;
}
async function pedir(ruta) {
 if(!directo)try{return await leer(await fetch('/api/brechas'+ruta,{signal:AbortSignal.timeout(20000)}))}catch{}
 const {handleBrechas}=await import('/cncia/brechas-directo.js?v=20261223a');
 // Las cifras de la AEPD no admiten consultas desde otra web.
 const datos=await leer(await handleBrechas(new Request(location.origin+'/api/brechas'+ruta),{},(url,opciones)=>url.endsWith('/mcp')?fetch(url,opciones):Promise.reject(new Error('Solo en el servidor'))));
 directo=true;return datos;
}
async function actualizar() {
 consulta=Date.now();
 try {
  const datos=await pedir('');
  const abierta=lista.querySelector('details[open]');
  if(ultimo)vistos??=new Set(ultimo.avisos.map(a=>a.url));
  ultimo=datos;pintarMapa(datos.mapa);
  if(datos.aepd) {
   const {hasta,total,anterior,ano}=datos.aepd,caja=$('[data-aepd]'),mes=new Date(hasta+'-15').toLocaleDateString('es-ES',{month:'long'});
   caja.querySelector('dt').textContent=total.toLocaleString('es-ES',{useGrouping:'always'});
   caja.querySelector('dd').textContent=`brechas notificaron las organizaciones a la AEPD ${mes==='enero'?'en enero':'de enero a '+mes} de ${hasta.slice(0,4)}. En todo ${ano} fueron ${anterior.toLocaleString('es-ES',{useGrouping:'always'})}.`;caja.hidden=false;
  }
  // Si alguien está leyendo un aviso o una respuesta, la lista no se le mueve.
  if(!preguntando&&!abierta)mostrarUltimo();
 } catch {
  if(ultimo||preguntando)return;
  estado.textContent='No se han podido cargar los avisos.';lista.replaceChildren(enlace('https://brechas.es/','Verlos en brechas.es'));
 }
}
async function preguntar(texto) {
 const mio=++turno;preguntando=true;volver.hidden=false;estado.classList.remove('vivo');estado.textContent='Buscando…';lista.replaceChildren();
 try {
  const r=await pedir('?pregunta='+encodeURIComponent(texto));if(mio!==turno||!preguntando)return;
  estado.textContent=r.frase;vistos=vistos&&new Set([...vistos,...r.avisos.map(a=>a.url)]);pintar(r.avisos);if(r.enlace)lista.append(enlace(r.enlace,'Ver esos avisos'));
 } catch {
  if(mio!==turno||!preguntando)return;
  estado.textContent='No se ha podido buscar. Prueba otra vez en un momento.';
 }
}
formulario.addEventListener('submit',e=>{e.preventDefault();const t=formulario.pregunta.value.trim();if(t)preguntar(t)});
$('.ejemplos').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;formulario.pregunta.value=b.textContent;preguntar(b.textContent)});
volver.addEventListener('click',()=>{formulario.reset();mostrarUltimo();formulario.pregunta.focus()});
actualizar();
setInterval(()=>{if(!document.hidden)actualizar()},300000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-consulta>300000)actualizar()});
