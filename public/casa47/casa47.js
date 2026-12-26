// El edificio tiene 47 ventanas. Se encienden una a una al llegar y se pueden apagar o encender tocándolas.
const casa = document.querySelector('.edificio'), ventanas = [...casa.querySelectorAll('[data-v]')];
if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
 ventanas.forEach(v => v.classList.remove('luz'));
 const orden = ventanas.map(v => [Math.random(),v]).sort((a,b) => a[0]-b[0]).map(([,v]) => v);
 orden.forEach((v,i) => setTimeout(() => v.classList.add('luz'),500+i*75));
}
casa.addEventListener('click',event => event.target.closest('[data-v]')?.classList.toggle('luz'));
const precio = document.querySelector('#precio'), euros = n => Math.round(n).toLocaleString('es-ES',{useGrouping:'always'})+' €';
function calcular() {
 const valor = Number(precio.value);
 precio.setAttribute('aria-valuetext',euros(valor));
 precio.style.setProperty('--lleno',(valor-precio.min)/(precio.max-precio.min)*100+'%');
 document.querySelector('#precio-valor').textContent = euros(valor);
 document.querySelector('#aval').textContent = euros(valor*.25);
}
precio.addEventListener('input',calcular); calcular();
