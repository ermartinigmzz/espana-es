import {estadoHito,siguienteHito,cuentaAtras,estaAlDia,esValido} from './traspaso-modelo.js';
const $ = selector => document.querySelector(selector);
const nodo = (tag,text,cls) => {const n=document.createElement(tag);if(text) n.textContent=text;if(cls) n.className=cls;return n;};
const zona = {timeZone:'Europe/Madrid'};
const fecha = new Intl.DateTimeFormat('es-ES',{...zona,day:'numeric',month:'short',year:'numeric'});
const hora = new Intl.DateTimeFormat('es-ES',{...zona,hour:'2-digit',minute:'2-digit'});
const etiquetas = {hecho:'Hecho',hoy:'Hoy',proximo:'Próximo','por-confirmar':'Pendiente de confirmar','sin-fecha':'Sin fecha'};
const poner = (selector,texto) => {const n=$(selector);if(n.textContent!==texto) n.textContent=texto;};
const cuando = hito => !hito.fecha ? 'Fecha por anunciar'
 : fecha.format(new Date(hito.fecha)) + (hito.fecha.includes('T') ? ' · '+hora.format(new Date(hito.fecha)) : '');
let datos = null, firma = '';

function pintar() {
 if(!datos) return;
 const ahora = Date.now(), siguiente = siguienteHito(datos.hitos,ahora);
 const estados = datos.hitos.map(hito => estadoHito(hito,ahora));
 const alDia = estaAlDia(datos.revisado,ahora);
 const resto = cuentaAtras(siguiente,ahora);
 $('#traspaso-reloj').hidden = !resto;
 if(resto) for(const [clave,valor] of Object.entries(resto)) poner('#reloj-'+clave,String(valor).padStart(2,'0'));
 const nuevaFirma = estados.join()+alDia+datos.revisado+siguiente?.titulo+siguiente?.fecha;
 if(nuevaFirma === firma) return;
 firma = nuevaFirma;
 $('#traspaso').dataset.vivo = String(alDia);
 poner('#traspaso-vivo',alDia ? 'En vivo' : 'Sin novedades recientes');
 poner('#traspaso-etiqueta',siguiente ? 'Siguiente paso' : 'Estado');
 poner('#traspaso-siguiente',siguiente?.titulo ?? 'Pendiente de confirmación');
 poner('#traspaso-cuando',siguiente ? cuando(siguiente) : '');
 poner('#traspaso-revisado',`Datos revisados el ${fecha.format(new Date(datos.revisado))}, ${hora.format(new Date(datos.revisado))}. Esta página busca cambios cada minuto.`);
 $('#traspaso-hitos').replaceChildren(...datos.hitos.map((hito,i) => {
  const li = nodo('li','','hito'); li.dataset.estado = estados[i];
  const enlace = nodo('a',hito.fuente.nombre+' ↗'); enlace.href = hito.fuente.url;
  li.append(nodo('span',etiquetas[estados[i]],'hito-estado'),nodo('h3',hito.titulo),nodo('p',cuando(hito),'hito-fecha'),nodo('p',hito.detalle),enlace);
  return li;
 }));
 for(const n of document.querySelectorAll('[data-ticker]')) n.textContent = siguiente ? siguiente.titulo+' · '+cuando(siguiente) : 'Pendiente de confirmación';
}
async function actualizar() {
 try {
  const respuesta = await fetch('/moncloa/traspaso.json',{cache:'no-store'});
  if(!respuesta.ok) throw Error();
  const nuevos = await respuesta.json();
  if(!esValido(nuevos)) throw Error();
  datos = nuevos; $('#traspaso-error').hidden = true; pintar();
 } catch {$('#traspaso-error').hidden = false;}
}
actualizar();
setInterval(pintar,1000);
setInterval(() => {if(!document.hidden) actualizar();},60000);
document.addEventListener('visibilitychange',() => {if(!document.hidden) actualizar();});
