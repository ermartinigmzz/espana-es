// La mudanza: las cuatro cajas cruzan juntas al portal nuevo. Sin movimiento, ya están allí.
const calle = document.querySelector('.calle'), otra = document.querySelector('.otra');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
function mudar(espera) {
 calle.classList.add('sin-paso'); calle.classList.remove('mudado');
 calle.getBoundingClientRect(); calle.classList.remove('sin-paso');
 setTimeout(() => calle.classList.add('mudado'),espera);
}
if(!quieto.matches) {otra.hidden = false; otra.addEventListener('click',() => mudar(500)); mudar(1100);}
// Cuenta de avisos: el padrón siempre, y lo demás según lo que marques.
const hoy = document.querySelector('#hoy'), casillas = [...document.querySelectorAll('.cuenta input')];
function contar() {
 for(const c of casillas) document.querySelector(`[data-de="${c.name}"]`).hidden = !c.checked;
 hoy.textContent = 1+casillas.filter(c => c.checked).length;
}
casillas.forEach(c => c.addEventListener('change',contar)); contar();
