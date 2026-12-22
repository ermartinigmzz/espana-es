// Modo noche de La Moncloa y del Estudio. Comparte la preferencia con España.es (site.js).
// Se carga sin «defer» para aplicar el tema antes de pintar la página.
(() => {
 const CLAVE = 'espana-theme', sistema = matchMedia('(prefers-color-scheme: dark)'), raiz = document.documentElement;
 let elegido = 'light';
 const leer = () => { try { const v = localStorage.getItem(CLAVE); elegido = ['light','dark','system'].includes(v) ? v : 'light'; } catch {} };
 const aplicar = () => {
  const noche = elegido==='dark' || (elegido==='system' && sistema.matches);
  const cambia = raiz.dataset.theme!==(noche ? 'dark' : 'light');
  raiz.dataset.theme = noche ? 'dark' : 'light';
  const color = document.querySelector('meta[name=theme-color][data-noche]');
  if(color) { color.dataset.dia ||= color.content; color.content = noche ? color.dataset.noche : color.dataset.dia; }
  for(const boton of document.querySelectorAll('[data-apariencia]')) {
   boton.hidden = false;
   boton.setAttribute('aria-label',noche ? 'Cambiar a modo día' : 'Cambiar a modo noche');
   boton.querySelector('span').textContent = noche ? 'Modo día' : 'Modo noche';
  }
  if(cambia) dispatchEvent(new Event('apariencia'));
 };
 leer(); aplicar();
 document.addEventListener('DOMContentLoaded',() => {
  aplicar();
  for(const boton of document.querySelectorAll('[data-apariencia]')) boton.addEventListener('click',() => {
   elegido = raiz.dataset.theme==='dark' ? 'light' : 'dark';
   try { localStorage.setItem(CLAVE,elegido); } catch {}
   aplicar();
  });
 });
 sistema.addEventListener('change',aplicar);
 addEventListener('storage',event => { if(event.key===CLAVE) { leer(); aplicar(); } });
 addEventListener('pageshow',event => { if(event.persisted) { leer(); aplicar(); } });
})();
