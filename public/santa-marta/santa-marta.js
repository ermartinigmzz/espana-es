// Señala en el escudo la pieza elegida. Pulsarla otra vez las muestra todas.
const lupa=document.querySelector('.lupa svg'),botones=[...document.querySelectorAll('[data-ver]')];
function ver(pieza){
 lupa.dataset.ver=pieza;
 for(const g of lupa.querySelectorAll('[data-pieza]'))g.classList.toggle('activa',g.dataset.pieza===pieza);
 for(const b of botones)b.setAttribute('aria-pressed',String(b.dataset.ver===pieza));
}
for(const b of botones)b.addEventListener('click',()=>ver(b.getAttribute('aria-pressed')==='true'?'':b.dataset.ver));
