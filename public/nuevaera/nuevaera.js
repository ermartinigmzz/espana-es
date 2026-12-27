// La frase y la versión cambian en todas las piezas a la vez.
const mandos=document.querySelector('.mandos'),banco=document.querySelector('.banco');
function probar() {
 const {frase,fondo}=Object.fromEntries(new FormData(mandos)),texto=frase.trim()||'Hoy empezamos';
 banco.dataset.fondo=fondo;
 for(const n of banco.querySelectorAll('[data-frase]')){n.textContent=texto;encajar(n);}
}
// La frase baja de tamaño hasta que cabe: ninguna palabra se parte ni pisa el lema.
function encajar(n) {
 const lema=n.parentElement.querySelector('.lema').getBoundingClientRect(),caja=n.parentElement.getBoundingClientRect();
 for(let k=1;k>.2;k-=.04){
  n.style.setProperty('--k',k.toFixed(2));
  const r=document.createRange();r.selectNodeContents(n);const q=r.getBoundingClientRect();
  const margen=q.left-caja.left;
  if(q.right<=caja.right-margen&&q.bottom<=caja.bottom-Math.max(margen,34)&&!(q.right>lema.left-12&&q.bottom>lema.top-12))break;
 }
}
document.fonts?.ready.then(probar);addEventListener('resize',probar);
mandos.addEventListener('input',probar);mandos.addEventListener('submit',e=>e.preventDefault());probar();
