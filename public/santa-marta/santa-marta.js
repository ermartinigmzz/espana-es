// Señala en el escudo la pieza elegida. Pulsarla otra vez las muestra todas.
const lupa=document.querySelector('.lupa svg'),botones=[...document.querySelectorAll('[data-ver]')];
function ver(pieza){
 lupa.dataset.ver=pieza;
 for(const g of lupa.querySelectorAll('[data-pieza]')){
  const activa=g.dataset.pieza===pieza;g.classList.toggle('activa',activa);
  if(activa)lupa.querySelector('.toque').before(g);// la elegida, por encima de las demás
 }
 for(const b of botones)b.setAttribute('aria-pressed',String(b.dataset.ver===pieza));
}
const alternar=pieza=>ver(lupa.dataset.ver===pieza?'':pieza);
for(const b of botones)b.addEventListener('click',()=>alternar(b.dataset.ver));
for(const t of lupa.querySelectorAll('[data-toca]'))t.addEventListener('click',()=>alternar(t.dataset.toca));
// Titulares: cada línea se alinea por el borde visible de su primera letra, no solo la primera.
const HUECOS={"A":0.008,"B":0.072,"C":0.05,"D":0.072,"E":0.072,"F":0.072,"G":0.05,"H":0.072,"I":0.072,"J":0.009,"K":0.072,"L":0.072,"M":0.072,"N":0.072,"O":0.05,"P":0.072,"Q":0.05,"R":0.072,"S":0.055,"T":0.015,"U":0.062,"V":0.008,"W":0.008,"X":0.01,"Y":0.006,"Z":0.036,"Á":0.008,"É":0.072,"Í":0.06,"Ó":0.05,"Ú":0.062,"Ñ":0.072,"a":0.045,"b":0.054,"c":0.045,"d":0.045,"e":0.045,"f":0.023,"g":0.045,"h":0.055,"i":0.052,"j":-0.064,"k":0.054,"l":0.054,"m":0.054,"n":0.054,"o":0.045,"p":0.059,"q":0.045,"r":0.054,"s":0.047,"t":0.013,"u":0.046,"v":0.006,"w":0.01,"x":0.01,"y":0.003,"z":0.029,"á":0.045,"é":0.045,"í":0.047,"ó":0.045,"ú":0.064,"ñ":0.054,"ü":0.046,"0":0.05,"1":0.044,"2":0.023,"3":0.034,"4":0.022,"5":0.04,"6":0.053,"7":0.031,"8":0.057,"9":0.048};
for(const t of document.querySelectorAll('[data-margen]')){
 const nodos=[],w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT);while(w.nextNode())nodos.push(w.currentNode);
 for(const n of nodos)n.replaceWith(...n.data.split(/( +)/).map(p=>{if(!p.trim())return p;const s=document.createElement('span');s.className='pal';s.textContent=p;return s;}));
}
function alinear(){
 for(const t of document.querySelectorAll('[data-margen]')){
  t.style.left='0';const palabras=[...t.querySelectorAll('.pal')];for(const p of palabras)p.style.marginLeft='';
  let y=-1e9;const primeras=palabras.filter(p=>{const r=p.getClientRects()[0],nueva=r&&r.top>y+r.height/2;if(nueva)y=r.top;return nueva;});
  for(const p of primeras)p.style.marginLeft=-(HUECOS[p.textContent[0]]??0)+'em';
 }
}
document.fonts.ready.then(alinear);let espera;addEventListener('resize',()=>{cancelAnimationFrame(espera);espera=requestAnimationFrame(alinear);});
