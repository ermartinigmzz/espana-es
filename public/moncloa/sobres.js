// Sobres del Ejecutivo: elegir en el anillo, rasgar la solapa y descubrir las cartas una a una.
import {gabinete} from './gabinete.js';
const $ = (selector,root=document) => root.querySelector(selector);
const nodo = (tag,cls,text) => {const n=document.createElement(tag);if(cls) n.className=cls;if(text) n.textContent=text;return n;};
const reducido = matchMedia('(prefers-reduced-motion: reduce)');
export const sobres = [
 {nombre:'Presidencia',tono:'azul',cartas:[0,1,2,3]},
 {nombre:'Estado y seguridad',tono:'granate',cartas:[4,5,6,7,8]},
 {nombre:'Industria y territorio',tono:'verde',cartas:[10,11,12,13]},
 {nombre:'Derechos y bienestar',tono:'violeta',cartas:[15,16,18,19,21]},
 {nombre:'Cultura y conocimiento',tono:'cobre',cartas:[9,14,17,20]}
];
const CLAVE = 'espanaes:moncloa-cartas:1';
const vistas = new Set();
try {for(const nombre of JSON.parse(localStorage.getItem(CLAVE))) if(gabinete.some(m => m.name===nombre)) vistas.add(nombre);} catch {}
function guardar(indice) {
 vistas.add(gabinete[indice].name);
 try {localStorage.setItem(CLAVE,JSON.stringify([...vistas]));} catch {}
 pintarColeccion();
}

function dibujoSobre(sobre) {
 const cara = nodo('span','sobre-cara'); cara.dataset.tono = sobre.tono; cara.setAttribute('aria-hidden','true');
 const logo = nodo('img'); logo.src = './assets/moncloa.svg'; logo.alt = '';
 cara.append(nodo('span','sobre-marca','La Moncloa'),logo,nodo('strong','',sobre.nombre),nodo('span','sobre-numero',sobre.cartas.length+' cartas'));
 return cara;
}
function carta(indice) {
 const miembro = gabinete[indice];
 const raiz = nodo('article','carta'); raiz.dataset.rango = indice===0 ? 'oro' : indice<4 ? 'plata' : 'base';
 const eje = nodo('div','carta-eje'), frente = nodo('div','carta-frente'), dorso = nodo('div','carta-dorso');
 const foto = nodo('img'); foto.src = miembro.photo; foto.alt = ''; foto.draggable = false;
 const sello = nodo('img'); sello.src = './assets/moncloa.svg'; sello.alt = ''; sello.draggable = false;
 const texto = nodo('div','carta-texto');
 texto.append(nodo('h3','',miembro.name),nodo('p','',miembro.role));
 const numero = nodo('span','carta-numero',String(indice+1).padStart(2,'0')+' / '+gabinete.length);
 frente.append(foto,nodo('span','carta-brillo'),texto,numero);
 dorso.append(sello); dorso.setAttribute('aria-hidden','true');
 eje.append(frente,dorso); raiz.append(eje);
 return raiz;
}

/* Anillo de selección */
const caja = $('.sobres'), anillo = $('#anillo');
let activo = 0, arrastre = null, omitirClic = false;
const botones = sobres.map((sobre,i) => {
 const boton = nodo('button','sobre'); boton.type = 'button';
 boton.append(dibujoSobre(sobre));
 boton.addEventListener('click',() => {if(omitirClic) return; if(i===activo) abrirSobre(i); else elegir(i);});
 anillo.append(boton);
 return boton;
});
caja.hidden = false;
function elegir(indice) {
 const total = sobres.length;
 activo = (indice+total)%total;
 botones.forEach((boton,i) => {
  let d = (i-activo+total)%total; if(d>total/2) d -= total;
  boton.style.setProperty('--d',d); boton.style.setProperty('--lejos',Math.abs(d));
  boton.tabIndex = d ? -1 : 0;
  boton.setAttribute('aria-label',(d ? 'Elegir' : 'Abrir')+' el sobre '+sobres[i].nombre);
 });
 $('#sobre-nombre').textContent = `${sobres[activo].nombre} · ${sobres[activo].cartas.length} cartas`;
}
function pintarColeccion() {
 $('#coleccion').textContent = vistas.size ? `Has descubierto ${vistas.size} de ${gabinete.length} cartas.` : '';
 sobres.forEach((sobre,i) => botones[i].toggleAttribute('data-abierto',sobre.cartas.every(c => vistas.has(gabinete[c].name))));
}
$('#sobre-prev').addEventListener('click',() => elegir(activo-1));
$('#sobre-next').addEventListener('click',() => elegir(activo+1));
$('#sobre-abrir').addEventListener('click',() => abrirSobre(activo));
anillo.addEventListener('keydown',event => {
 const paso = {ArrowLeft:-1,ArrowRight:1}[event.key];
 if(!paso) return;
 event.preventDefault(); elegir(activo+paso); botones[activo].focus({preventScroll:true});
});
anillo.addEventListener('pointerdown',event => {if(event.isPrimary && event.button===0) arrastre = {id:event.pointerId,x:event.clientX};});
addEventListener('pointerup',event => {
 if(arrastre?.id!==event.pointerId) return;
 const d = event.clientX-arrastre.x; arrastre = null;
 if(Math.abs(d)<36) return;
 omitirClic = true; setTimeout(() => {omitirClic=false;},60);
 elegir(activo+(d<0?1:-1));
});
addEventListener('pointercancel',() => {arrastre=null;});
elegir(0); pintarColeccion();

/* Apertura a pantalla completa */
const dialogo = $('#apertura'), escena = $('#ap-escena'), accion = $('#ap-accion'), saltar = $('#ap-saltar'), estado = $('#ap-estado');
let fase = 'cerrado', cola = [], posicion = 0, sobreActual = null, turno = 0;
const esperar = ms => new Promise(r => setTimeout(r,reducido.matches ? 0 : ms));
const animar = (n,cuadros,opciones) => reducido.matches ? null : n.animate(cuadros,{fill:'both',...opciones});
function mostrar(titulo) {
 turno++; $('#apertura-titulo').textContent = titulo;
 if(!dialogo.open) dialogo.showModal();
 document.documentElement.classList.add('sin-desplazamiento');
}
$('#ap-cerrar').addEventListener('click',() => dialogo.close());
dialogo.addEventListener('close',() => {
 turno++; fase = 'cerrado'; escena.replaceChildren();
 document.documentElement.classList.remove('sin-desplazamiento');
});
function pie(texto,boton,puedeSaltar) {
 estado.textContent = texto; accion.textContent = boton; saltar.hidden = !puedeSaltar;
}

export function abrirSobre(indice) {
 const sobre = sobres[indice];
 mostrar(sobre.nombre);
 sobreActual = sobre; cola = sobre.cartas; posicion = 0; fase = 'rasgar';
 const paquete = nodo('div','paquete');
 const cuerpo = nodo('div','paquete-cuerpo'), solapa = nodo('div','paquete-solapa'), corte = nodo('div','paquete-corte');
 cuerpo.append(dibujoSobre(sobre)); solapa.append(dibujoSobre(sobre));
 paquete.append(nodo('div','paquete-luz'),cuerpo,solapa,corte);
 escena.replaceChildren(paquete);
 animar(paquete,[{transform:'translateY(60px) scale(.7) rotateY(-50deg)',opacity:0},{transform:'none',opacity:1}],{duration:560,easing:'cubic-bezier(.2,.9,.25,1)'});
 let gesto = null;
 paquete.addEventListener('pointerdown',event => {
  if(fase!=='rasgar' || !event.isPrimary || event.button!==0) return;
  gesto = {id:event.pointerId,x:event.clientX}; paquete.setPointerCapture(event.pointerId); paquete.classList.add('rasgando');
 });
 paquete.addEventListener('pointermove',event => {
  if(gesto?.id!==event.pointerId || fase!=='rasgar') return;
  const avance = Math.min(1,Math.abs(event.clientX-gesto.x)/(paquete.offsetWidth*.8));
  paquete.classList.toggle('desde-derecha',event.clientX<gesto.x);
  paquete.style.setProperty('--corte',avance);
  if(avance===1) {gesto=null; rasgar();}
 });
 const soltar = event => {
  if(gesto?.id!==event.pointerId) return;
  gesto = null; paquete.classList.remove('rasgando');
  if(Number(paquete.style.getPropertyValue('--corte'))>.55) rasgar();
  else paquete.style.setProperty('--corte',0);
 };
 paquete.addEventListener('pointerup',soltar); paquete.addEventListener('pointercancel',soltar);
 pie('Desliza por la línea para rasgar el sobre.','Rasgar',true);
 accion.focus({preventScroll:true});
}
async function rasgar() {
 if(fase!=='rasgar') return;
 fase = 'animando'; const mio = turno;
 const paquete = $('.paquete',escena);
 paquete.style.setProperty('--corte',1); paquete.classList.add('abierto');
 estado.textContent = '';
 const lado = paquete.classList.contains('desde-derecha') ? -1 : 1;
 animar($('.paquete-solapa',paquete),[{transform:'none',opacity:1},{transform:`translate(${lado*70}%,-55%) rotate(${lado*38}deg)`,opacity:0}],{duration:560,delay:120,easing:'cubic-bezier(.3,.1,.5,1)'});
 await esperar(480); if(mio!==turno) return;
 animar($('.paquete-cuerpo',paquete),[{transform:'none',opacity:1},{transform:'translateY(75%) scale(.92)',opacity:0}],{duration:480,easing:'ease-in'});
 await esperar(340); if(mio!==turno) return;
 montarPila();
}
function montarPila() {
 fase = 'oculta';
 const pila = nodo('div','pila');
 pila.append(...cola.slice(posicion).map((indice,i) => {
  const c = carta(indice); c.dataset.oculta = ''; c.style.setProperty('--capa',i);
  c.inert = i>0; return c;
 }));
 escena.replaceChildren(pila);
 animar(pila,[{transform:'translateY(70px) scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.9,.25,1)'});
 let gesto = null;
 pila.addEventListener('pointerdown',event => {
  if(!event.isPrimary || event.button!==0 || event.target.closest('a')) return;
  gesto = {id:event.pointerId,x:event.clientX}; pila.setPointerCapture(event.pointerId);
 });
 pila.addEventListener('pointermove',event => {
  const c = pila.firstElementChild; if(!c) return;
  if(gesto?.id===event.pointerId) {if(fase==='vista') c.style.setProperty('--arrastre',event.clientX-gesto.x+'px'); return;}
  if(event.pointerType==='mouse' && !reducido.matches) inclinar(c,event);
 });
 const soltar = event => {
  if(gesto?.id!==event.pointerId) return;
  const d = event.clientX-gesto.x; gesto = null;
  if(event.type==='pointercancel') {pila.firstElementChild?.style.setProperty('--arrastre','0px'); return;}
  if(fase==='oculta') revelar();
  else if(fase==='vista') siguiente(d<0?-1:1,d);
 };
 pila.addEventListener('pointerup',soltar); pila.addEventListener('pointercancel',soltar);
 pie(`Carta 1 de ${cola.length}. Toca para descubrirla.`,'Descubrir',true);
}
function inclinar(c,event) {
 const r = c.getBoundingClientRect(), x = (event.clientX-r.left)/r.width-.5, y = (event.clientY-r.top)/r.height-.5;
 c.style.setProperty('--ry',Math.max(-.6,Math.min(.6,x))*16+'deg'); c.style.setProperty('--rx',Math.max(-.6,Math.min(.6,y))*-12+'deg');
 c.style.setProperty('--luz',(x+.5)*100+'%');
}
async function revelar() {
 if(fase!=='oculta') return;
 fase = 'animando'; const mio = turno;
 const indice = cola[posicion], c = $('.pila',escena).firstElementChild;
 delete c.dataset.oculta; c.classList.add('destello');
 guardar(indice);
 const miembro = gabinete[indice];
 pie(`${miembro.name}. ${miembro.role}.`,posicion+1<cola.length ? 'Siguiente carta' : 'Ver las cartas',true);
 await esperar(420); if(mio===turno) fase = 'vista';
}
async function siguiente(lado = -1,desde = 0) {
 if(fase!=='vista') return;
 fase = 'animando'; const mio = turno;
 const pila = $('.pila',escena), sale = pila.firstElementChild;
 posicion++;
 if(posicion>=cola.length) {resumen(); return;}
 animar(sale,[{transform:`translateX(${desde}px)`,opacity:1},{transform:`translateX(${lado*130}%) rotate(${lado*18}deg)`,opacity:0}],{duration:300,easing:'ease-in'});
 await esperar(230); if(mio!==turno) return;
 sale.remove();
 [...pila.children].forEach((c,i) => {c.style.setProperty('--capa',i); c.inert = i>0;});
 fase = 'oculta';
 pie(`Carta ${posicion+1} de ${cola.length}. Toca para descubrirla.`,'Descubrir',true);
}
function resumen() {
 turno++; fase = 'resumen';
 cola.forEach(guardar);
 const lista = nodo('ul','resumen'); lista.dataset.total = cola.length;
 lista.append(...cola.map((indice,i) => {
  const li = nodo('li'), enlace = nodo('a','','Ficha oficial ↗'); enlace.href = gabinete[indice].bio;
  enlace.setAttribute('aria-label','Ficha oficial de '+gabinete[indice].name);
  li.append(carta(indice),enlace);
  animar(li,[{transform:'translateY(40px) scale(.85)',opacity:0},{transform:'none',opacity:1}],{duration:380,delay:i*70,easing:'cubic-bezier(.2,.9,.25,1)'});
  return li;
 }));
 lista.addEventListener('pointermove',event => {const c=event.target.closest('.carta'); if(c && event.pointerType==='mouse' && !reducido.matches) inclinar(c,event);});
 escena.replaceChildren(lista); escena.scrollTop = 0;
 pie(cola.length>1 ? 'Sobre completo.' : '',sobreActual ? 'Elegir otro sobre' : 'Volver al directorio',false);
 accion.focus({preventScroll:true});
}
export function abrirCarta(indice) {
 mostrar(gabinete[indice].name);
 sobreActual = null; cola = [indice]; resumen();
}
accion.addEventListener('click',() => ({rasgar:rasgar,oculta:revelar,vista:() => siguiente(),resumen:() => dialogo.close()})[fase]?.());
saltar.addEventListener('click',resumen);
