/* Calculadoras del Fondo Soberano Nacional y del cambio de casas por impuesto. Todo se calcula en el navegador. */
(()=>{
 const IMPUESTO=1423e6,NACIMIENTOS=321684,CHEQUE=1000,VALOR_CASA=120000;
 // Euros de hoy: la rentabilidad ya descuenta la subida de precios
 function crece(inicial,mes,anos,anual){const i=(1+anual)**(1/12)-1,n=Math.round(anos*12),f=(1+i)**n,total=inicial*f+(i?mes*(f-1)/i:mes*n),puesto=inicial+mes*n;return {total,puesto,ganado:total-puesto}}
 function banca(parte){const casas=IMPUESTO*parte,dinero=IMPUESTO-casas,futuro=Math.min(dinero,NACIMIENTOS*CHEQUE);return {casas,viviendas:Math.round(casas/VALOR_CASA),dinero,futuro,vida:dinero-futuro}}
 globalThis.EspanaFondo=Object.freeze({crece,banca});
 if(typeof document==='undefined')return;
 const num=n=>Math.round(n).toLocaleString('es-ES',{useGrouping:'always'}),euros=n=>num(n)+' €',millones=n=>num(n/1e6)+' M€',cien=n=>Math.round(n/100)*100;
 const formas={
  futuro:v=>{const r=crece(v.estado,v.mes,v.edad,v.renta/100);return {edad:String(v.edad),total:euros(cien(r.total)),puesto:euros(r.puesto),ganado:euros(cien(r.total)-r.puesto),barra:[r.puesto,Math.max(0,r.ganado)]}},
  vida:v=>{const r=crece(0,v.mes+v.empresa,67-v.edad,v.renta/100);return {total:euros(cien(r.total)),puesto:euros(r.puesto),ganado:euros(cien(r.total)-r.puesto),mensual:euros(cien(r.total)/240),barra:[r.puesto,Math.max(0,r.ganado)]}},
  banca:v=>{const r=banca(v.parte/100);return {casas:millones(r.casas),viviendas:num(cien(r.viviendas)),dinero:millones(r.dinero),futuro:millones(r.futuro),vida:millones(r.vida),barra:[r.casas,r.futuro,r.vida]}}
 };
 document.querySelectorAll('[data-calculo]').forEach(caja=>{
  const mandos=[...caja.querySelectorAll('input[type=range]')];
  const pinta=()=>{
   const v={};mandos.forEach(m=>{v[m.name]=Number(m.value);const texto=num(m.value)+(m.dataset.unidad||'');m.closest('label').querySelector('output').textContent=texto;m.setAttribute('aria-valuetext',texto);m.style.setProperty('--lleno',(m.value-m.min)/(m.max-m.min)*100+'%')});
   const r=formas[caja.dataset.calculo](v);
   caja.querySelectorAll('[data-dato]').forEach(e=>{e.textContent=r[e.dataset.dato]});
   caja.querySelectorAll('.reparto i').forEach((e,i)=>{e.style.flexGrow=r.barra[i];e.hidden=!r.barra[i]});
  };
  caja.addEventListener('input',pinta);pinta();
 });
})();
