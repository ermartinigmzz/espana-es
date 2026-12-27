import {COLORES,MEDIDAS,dibujar} from './piezas.js?v=20261230a';
const f=document.querySelector('.mesa'),lienzo=document.querySelector('.vista canvas'),estado=document.querySelector('.vista [role=status]');
const REDES={
 'Corte de tráfico':['amarillo','Corte de tráfico','Bajada del Río','Lunes 11 de enero\nDe 8:00 a 14:00'],
 'Corte de agua':['azul','Corte de agua','Plaza de España','Martes 12 de enero\nDe 9:00 a 13:00'],
 'Corte de luz':['azul','Corte de luz','Barrio del Carmen','Jueves 14 de enero\nDe 9:00 a 11:00','farola'],
 'Parque cerrado':['amarillo','Parque cerrado','Hoy hay viento fuerte','Abrirá cuando pase el aviso'],
 'Fiestas de San Blas':['amarillo','Por San Blas, la cigüeña verás','Fiestas patronales','Miércoles 3 de febrero','ciguena'],
 'Fiestas de Santa Marta':['azul','Santa Marta, nuestra patrona','Fiestas patronales','Jueves 29 de julio','santa-marta'],
 'Campamento de las peñas':['amarillo','El campamento de las peñas','Camino del Monte','Fiestas de Santa Marta','campamento'],
 'Paseo con aves':['azul','Ven a ver las aves de hierro','Ruta de Arte Emboscado','Domingo 24 de enero\nA las 11:00','martin'],
 'Ruta de los bichos':['amarillo','Busca los bichos del Soto','Isla del Soto','Domingo 31 de enero\nA las 12:00','libelula'],
 'Visita al museo':['azul','Una tarde entre motos','Museo de la Moto Histórica','Sábado 30 de enero\nA las 18:00','moto-historica'],
 'Actividad':['blanco','Cine en familia','Entrada gratis','Sábado 16 de enero\nA las 18:00']};
const BANDOS={
 'Poda':['blanco','No aparques en la Bajada del Río',[['Cuándo','Del lunes 11 al viernes 15 de enero, de 8:00 a 15:00.'],['Por qué','Vamos a podar los árboles.'],['Qué hacer','Deja el coche en otra calle antes del lunes.']]],
 'Huertos':['azul','Apúntate a los huertos municipales',[['Plazo','Hasta el viernes 29 de enero.'],['Quién','Cualquier persona empadronada.'],['Cómo','En el Ayuntamiento o por internet.']]],
 'Corte de agua':['bn','Guarda agua para el martes',[['Cuándo','Martes 12 de enero, de 9:00 a 13:00.'],['Dónde','Plaza de España y calles cercanas.'],['Por qué','Vamos a cambiar una tubería.']]]};
const PLACAS={'Bajada del Río':['azul','Bajada del','Río'],'Plaza de España':['azul','Plaza de','España'],'Calle de San Blas':['blanco','Calle de','San Blas']};
let color='amarillo',pedido=0;
const formato=()=>f.elements.formato.value,esBando=()=>formato()==='bando',esPlaca=()=>formato()==='placa';
function datos() {
 const e=f.elements;
 if(esPlaca())return {color,titulo:`${e.via.value.trim()} ${e.nombre.value.trim()}`,via:e.via.value.trim(),nombre:e.nombre.value.trim()};
 return esBando()?{color,titulo:e.b_titulo.value.trim(),numero:e.numero.value.trim(),firma:e.firma.value.trim(),filas:[1,2,3].map(i=>[e['a'+i].value.trim(),e['t'+i].value.trim()])}:{color,titulo:e.titulo.value.trim(),lugar:e.lugar.value.trim(),cuando:e.cuando.value.trim(),dibujo:e.dibujo.value};
}
function pintar() {
 const n=++pedido;
 requestAnimationFrame(async()=>{
  if(n!==pedido)return;
  const d=datos();
  try {await dibujar(lienzo,formato(),d);lienzo.setAttribute('aria-label',['Vista previa',d.titulo,d.lugar,d.cuando,...(d.filas||[]).flat()].filter(Boolean).join('. '));}
  catch {estado.textContent='No se ha podido dibujar la pieza. Recarga la página.';}
 });
}
function colores() {
 const lista=COLORES[formato()];if(!lista.includes(color))color=lista[0];
 for(const c of f.querySelectorAll('[name=color]')) {c.closest('label').hidden=!lista.includes(c.value);c.checked=c.value===color;}
}
function ejemplo(nombre) {
 const e=f.elements;
 if(esBando()) {const [c,t,filas]=BANDOS[nombre];color=c;e.b_titulo.value=t;filas.forEach(([a,b],i)=>{e['a'+(i+1)].value=a;e['t'+(i+1)].value=b;});}
 else if(esPlaca())[color,e.via.value,e.nombre.value]=PLACAS[nombre];
 else [color,e.titulo.value,e.lugar.value,e.cuando.value,e.dibujo.value='bandera']=REDES[nombre];
 colores();pintar();
}
function cambiar(inicial) {
 const caja=f.querySelector('.ejemplos div'),lista=esBando()?BANDOS:esPlaca()?PLACAS:REDES;
 f.querySelector('.de-red').hidden=esBando()||esPlaca();f.querySelector('.de-placa').hidden=!esPlaca();f.querySelector('.de-bando').hidden=!esBando();
 caja.replaceChildren(...Object.keys(lista).map(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.addEventListener('click',()=>ejemplo(n));return b;}));
 const [w,h]=MEDIDAS[formato()];f.querySelector('.medida').textContent=esBando()?'A4 para imprimir, a 300 puntos por pulgada.':`${w} × ${h} píxeles.`;
 lienzo.dataset.formato=formato();estado.textContent='';colores();
 if(inicial&&!f.elements.b_titulo.value){const n=Object.keys(BANDOS)[0],[,t,filas]=BANDOS[n];f.elements.b_titulo.value=t;filas.forEach(([a,b],i)=>{f.elements['a'+(i+1)].value=a;f.elements['t'+(i+1)].value=b;});}
 pintar();
}
f.addEventListener('input',e=>{if(e.target.name==='color')color=e.target.value;if(e.target.name==='formato')cambiar();else pintar();});
f.addEventListener('submit',async e=>{
 e.preventDefault();const boton=f.querySelector('[type=submit]');boton.disabled=true;
 try {
  await dibujar(lienzo,formato(),datos());
  const blob=await new Promise(r=>lienzo.toBlob(r,'image/png'));if(!blob)throw Error();
  const a=document.createElement('a'),nombre=datos().titulo.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'pieza';
  a.href=URL.createObjectURL(blob);a.download=`ejemplo-${formato()}-${nombre}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);estado.textContent='Imagen descargada.';
 } catch {estado.textContent='No se ha podido crear la imagen. Vuelve a intentarlo.';}
 finally {boton.disabled=false;}
});
const pedidoUrl=new URLSearchParams(location.search).get('formato');if(MEDIDAS[pedidoUrl])f.elements.formato.value=pedidoUrl;
cambiar(true);
const inicio=new URLSearchParams(location.search).get('ejemplo');if(!esBando()&&!esPlaca()&&Object.hasOwn(REDES,inicio))ejemplo(inicio);
