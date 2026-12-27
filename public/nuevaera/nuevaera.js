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

// Redes: un ministerio cambia a la vez el avatar, el perfil y las piezas.
const elige=document.querySelector('.uno select'),redes=document.querySelector('#redes');
function vestir() {
 const d=elige.selectedOptions[0].dataset,corto=d.corto.split('|');
 for(const a of redes.querySelectorAll('.muro .av')){a.style.setProperty('--f',d.f);a.querySelector('b').replaceChildren(...corto.flatMap((t,i)=>i?[document.createElement('br'),t]:[t]));}
 for(const n of redes.querySelectorAll('.muro [data-corto]')){n.replaceChildren(...corto.flatMap((t,i)=>i?[document.createElement('br'),t]:[t]));n.parentElement.style.setProperty('--r',d.r);n.parentElement.style.setProperty('--d',d.d);}
 for(const n of redes.querySelectorAll('.muro [data-largo]'))n.textContent=d.largo;
 for(const t of redes.querySelectorAll('.tit')){const em=t.querySelector('em'),m=d.m.split(',');em.textContent=d.cur;em.style.setProperty('--s',d.s);
  t.querySelector('b').replaceChildren(...d.may.split('|').flatMap((l,i)=>{const n=document.createElement('span');n.textContent=l;n.style.setProperty('--s',m[i]);return i?[' ',n]:[n]}));}
}
elige.addEventListener('input',vestir);document.querySelector('.uno').addEventListener('submit',e=>e.preventDefault());vestir();
