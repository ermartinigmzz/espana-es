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
  n.style.setProperty('--k',k.toFixed(2));n.style.setProperty('--i',/[ÁÉÍÓÚÜÑÇÀÈÒ]/i.test(n.textContent)?.98:.8);
  const r=document.createRange();r.selectNodeContents(n);const q=r.getBoundingClientRect();
  const margen=q.left-caja.left;
  if(q.right<=caja.right-margen&&q.bottom<=caja.bottom-Math.max(margen,34)&&!(q.right>lema.left-12&&q.bottom>lema.top-12))break;
 }
}
document.fonts?.ready.then(probar);addEventListener('resize',probar);
mandos.addEventListener('input',probar);mandos.addEventListener('submit',e=>e.preventDefault());probar();

// Comparativas: el lienzo que se ve es el mismo PNG que se descarga.
const crea=document.querySelector('.crea'),cf=crea.querySelector('form'),lienzo=crea.querySelector('canvas'),bajar=crea.querySelector('.baja button'),dice=crea.querySelector('[role=status]');
const imagen=src=>new Promise((si,no)=>{const i=new Image();i.onload=()=>si(i);i.onerror=no;i.src=src;});
let piezas,subida=null;
async function preparar() {
 // El escudo no trae medidas propias y sin ellas hay navegadores que no lo pintan en un lienzo.
 const svg=(await (await fetch('/assets/escudo-white.svg')).text()).replace('<svg ','<svg width="778" height="821" ');
 const [escudo,blanco,azul,interior,portugal,londres]=await Promise.all([imagen('data:image/svg+xml,'+encodeURIComponent(svg)),imagen('/nuevaera/assets/nueva-era-lema-blanco.svg'),imagen('/nuevaera/assets/nueva-era-lema-azul.svg'),...['interior','portugal','londres'].map(n=>imagen(`/nuevaera/assets/${n}-x-antes.webp`)),document.fonts.load('40px Bebas'),document.fonts.load('700 40px Atkinson'),document.fonts.load('italic 700 40px Cursiva')]);
 piezas={escudo,blanco,azul,previas:{interior,'embajada-portugal':portugal,'consulado-londres':londres}};
}
const AZUL='#032a63';
function bandera(c,cx,y,w) {
 const h=w*60.3/256.2,x=cx-w/2;
 c.fillStyle='#d3172b';c.fillRect(x,y,w,h);c.fillStyle='#ffcd06';c.fillRect(x+w*.2256,y,w*.5468,h);
}
function linea(c,t,x,y,tam,peso,color,max) {
 c.fillStyle=color;c.textAlign='left';c.font=`${peso} ${tam}px Atkinson, sans-serif`;const w=c.measureText(t).width;
 if(w>max)c.font=`${peso} ${tam*max/w}px Atkinson, sans-serif`;c.fillText(t,x,y);
}
// La propuesta, con las mismas medidas que el perfil real: u es la centésima parte del ancho.
function despues(c,x,y,w,d,cuadrado) {
 const marco=(cx,cy,r)=>{c.beginPath();if(!cuadrado)return c.arc(cx,cy,r,0,7);const e=r*.15;c.moveTo(cx-r+e,cy-r);c.arcTo(cx+r,cy-r,cx+r,cy+r,e);c.arcTo(cx+r,cy+r,cx-r,cy+r,e);c.arcTo(cx-r,cy+r,cx-r,cy-r,e);c.arcTo(cx-r,cy-r,cx+r,cy-r,e);c.closePath();};
 const u=w/100;c.save();c.beginPath();c.rect(x,y,w,w*522/733);c.clip();
 c.fillStyle='#000';c.fillRect(x,y,w,w);c.fillStyle=AZUL;c.fillRect(x,y,w,40.8*u);bandera(c,x+50*u,y,15.5*u);
 const lh=40.8*.6*u,lw=lh*387/330;c.drawImage(piezas.blanco,x+50*u-lw/2,y+40.8*.26*u,lw,lh);
 const D=21.9*u,ax=x+2.45*u,ay=y+29.9*u,cx=ax+D/2;
 c.fillStyle='#000';marco(cx,ay+D/2,D/2+.7*u);c.fill();
 c.save();marco(cx,ay+D/2,D/2);c.clip();c.fillStyle=AZUL;c.fillRect(ax,ay,D,D);
 c.drawImage(piezas.escudo,ax+.243*D,ay+.065*D,.514*D,.514*D*82.1/77.8);bandera(c,cx,ay+D-.432*D*60.3/256.2,.432*D);
 const l=d.corto.toUpperCase().split('|'),f=d.f*D/100,pie=d.h?.853:l.length>1?.858:.8;c.fillStyle='#fff';c.textAlign='center';
 if(d.h){c.font=`italic 700 ${.094*D}px Cursiva, "Times New Roman", serif`;c.fillText('consulado',cx,ay+D*pie-f*d.h);}
 c.font=`${f}px Bebas, Impact, sans-serif`;
 l.forEach((t,i)=>c.fillText(t,cx,ay+D*pie-(l.length-1-i)*.96*f));c.restore();
 linea(c,d.largo,x+1.7*u,y+57.85*u,3.45*u,700,'#fff',96*u);
 linea(c,'Perfil de ejemplo. No es la cuenta oficial',x+1.7*u,y+61.25*u,2.6*u,400,'#8b98a5',96*u);
 linea(c,d.largo+'. Gobierno de España.',x+1.7*u,y+66.7*u,2.65*u,400,'#fff',96*u);c.restore();
}
function antes(c,x,y,w,foto) {
 const h=w*522/733;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 if(foto){const k=Math.max(w/foto.width,h/foto.height)*(foto===subida?+cf.zoom.value:1),iw=foto.width*k,ih=foto.height*k,px=foto===subida?+cf.x.value:.5,py=foto===subida?+cf.y.value:0;c.drawImage(foto,x-(iw-w)*px,y-(ih-h)*py,iw,ih);}
 else{c.fillStyle='#e9eef6';c.fillRect(x,y,w,h);c.fillStyle='#435674';c.textAlign='center';c.font=`${w/26}px Atkinson, sans-serif`;c.fillText('Sube la captura del perfil actual',x+w/2,y+h/2);}
 c.restore();
}
function rotular(c,t,x,y,tam) {// la tinta de la letra empieza justo en x
 c.fillStyle=AZUL;c.textAlign='left';c.font=`${tam}px Bebas, Impact, sans-serif`;c.fillText(t,x+c.measureText(t).actualBoundingBoxLeft,y);
}
function componer() {
 if(!piezas)return;
 const d=cf.quien.selectedOptions[0].dataset,alto=cf.formato.value==='alto',foto=subida||piezas.previas[cf.quien.value]||null;
 const W=lienzo.width=alto?1080:1600,H=lienzo.height=alto?1920:900;lienzo.className=alto?'alto':'tumbado';
 const c=lienzo.getContext('2d'),m=60,w=alto?W-2*m:(W-2*m-40)/2,h=w*522/733,y1=alto?200:180,x2=alto?m:m+w+40,y2=alto?y1+h+125:y1;
 c.fillStyle='#fff';c.fillRect(0,0,W,H);bandera(c,W/2,0,alto?360:264);
 rotular(c,'ANTES',m,y1-24,alto?84:72);antes(c,m,y1,w,foto);rotular(c,'DESPUÉS',x2,y2-24,alto?84:72);despues(c,x2,y2,w,d,foto===piezas.previas['embajada-portugal']);
 // el lema y la nota se apoyan en la misma línea; el SVG deja 4 unidades de aire a cada lado
 const base=H-m,lw=alto?130:110,e=lw/387;c.drawImage(piezas.azul,W-m-lw+4.1*e,base-325.8*e,lw,lw*330/387);
 linea(c,'Propuesta de España.es. No es una imagen oficial.',m,base,alto?28:24,400,'#435674',W-2*m-lw-40);
 bajar.disabled=!foto;crea.querySelector('.encuadre').hidden=!subida;
}
const grupo=(t,l)=>{const g=document.createElement('optgroup');g.label=t;g.append(...l);return g;};
cf.quien.append(grupo('Ministerios',[...document.querySelector('.uno select').options].map(o=>o.cloneNode(true))),...[...document.querySelectorAll('[data-grupo]')].map(u=>grupo(u.dataset.grupo,[...u.children].map(li=>{
 const n=li.dataset.corto.replace('|',' '),o=new Option(n,(u.dataset.grupo.slice(0,-1)+'-'+n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ /g,'-'));Object.assign(o.dataset,li.dataset);return o;
}))));
cf.quien.value='interior';crea.hidden=false;
cf.addEventListener('submit',e=>e.preventDefault());cf.addEventListener('input',()=>{dice.textContent='';componer();});
cf.quien.addEventListener('change',()=>{if(subida){subida=null;cf.captura.value='';componer();}});
cf.captura.addEventListener('change',async()=>{
 const a=cf.captura.files[0];subida=null;dice.textContent='';
 if(a){const url=URL.createObjectURL(a);try{subida=await imagen(url);cf.zoom.value=1;cf.x.value=.5;cf.y.value=0;}catch{cf.captura.value='';dice.textContent='No se ha podido abrir esa imagen. Prueba con un PNG o un JPG.';}}
 componer();
});
bajar.addEventListener('click',()=>lienzo.toBlob(b=>{
 const a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=`antes-despues-${cf.quien.value}-${cf.formato.value==='alto'?'9x16':'16x9'}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(u),9000);dice.textContent='Comparativa descargada.';
},'image/png'));
preparar().then(componer,()=>{dice.textContent='No se ha podido preparar la comparativa. Recarga la página.';});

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
