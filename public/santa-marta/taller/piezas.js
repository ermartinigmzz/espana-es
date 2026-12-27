// Dibuja en un lienzo las piezas de la propuesta: X, Instagram, historias, bandos y placas de calle.
const AZUL='#0071bc',AMARILLO='#fbdc08',BLANCO='#ffffff',TINTA='#10222f',NEGRO='#000000';
export const MEDIDAS={x:[1600,900],instagram:[1080,1350],historia:[1080,1920],bando:[2480,3508],placa:[2400,1200]};
export const COLORES={x:['amarillo','azul','blanco'],instagram:['amarillo','azul','blanco'],historia:['amarillo','azul','blanco'],bando:['blanco','azul','bn'],placa:['azul','blanco']};
const TEMAS={
 amarillo:{fondo:AMARILLO,titulo:TINTA,lugar:TINTA,texto:TINTA,logo:TINTA},
 azul:{fondo:AZUL,titulo:BLANCO,lugar:AMARILLO,texto:BLANCO,logo:BLANCO,raya:AMARILLO,linea:'#ffffff66',placa:BLANCO,escudo:AZUL},
 blanco:{fondo:BLANCO,titulo:AZUL,lugar:AZUL,texto:AZUL,logo:AZUL,raya:AMARILLO,linea:'#d5dfe6',placa:AZUL,escudo:BLANCO},
 bn:{fondo:BLANCO,titulo:NEGRO,texto:NEGRO,logo:NEGRO,raya:NEGRO,linea:'#000000',placa:NEGRO,escudo:BLANCO}
};
const cargar=ruta=>new Promise((bien,mal)=>{const i=new Image();i.onload=()=>bien(i);i.onerror=mal;i.src=ruta;});
let recursos;
export const preparar=()=>recursos??=Promise.all([cargar('/santa-marta/assets/escudo.svg'),cargar('/santa-marta/assets/logo-horizontal.svg?v=4'),cargar('/santa-marta/assets/ciguena-san-blas.svg'),cargar('/santa-marta/assets/ciguena-cinta.svg'),cargar('/santa-marta/assets/santa-marta-patrona.svg'),cargar('/santa-marta/assets/santa-marta-luces.svg'),cargar('/santa-marta/assets/santa-marta-corona.svg'),cargar('/santa-marta/assets/farola-santa-marta.svg'),cargar('/santa-marta/assets/farola-luz.svg'),cargar('/santa-marta/assets/martin-pescador.svg'),cargar('/santa-marta/assets/pajaro-carpintero.svg'),cargar('/santa-marta/assets/bandada.svg'),...['','-luces','-acento','-aspa','-noche','-noche-linea'].map(capa=>cargar(`/santa-marta/assets/campamento${capa}.svg`)),document.fonts.load('750 40px Figtree'),document.fonts.load('400 40px Figtree')]).then(([escudo,logo,ciguena,cinta,patrona,luces,corona,farola,farolaLuz,martin,carpintero,bandada,carpa,carpaLuces,carpaAcento,carpaAspa,carpaNoche,carpaLinea])=>({escudo,logo,ciguena,cinta,patrona,luces,corona,farola,farolaLuz,martin,carpintero,bandada,carpa,carpaLuces,carpaAcento,carpaAspa,carpaNoche,carpaLinea}));

// Iconos de lugares y bichos: el trozo del dibujo que se usa. Solo se carga el elegido.
// La pasarela se corta en sus pilares: el río lo ponen las ondas del cartel.
const ICONOS={ayuntamiento:[26,149,548,308],'sociocultural-frontal':[24,144,551,310],'puente-soto-aldehuela':[25,140,546,229],llaves:[33,73,534,446],aviocar:[20,201,560,214],'moto-historica':[39,147,535,310],libelula:[12,122,575,326],mosquito:[0,102,581,402],mariposa:[63,57,513,445],gusano:[46,111,513,377]};
const vistos={};
const icono=n=>vistos[n]??=cargar(`/santa-marta/assets/iconos/${n}.svg`).then(i=>{i.recorte=ICONOS[n];return i;}).catch(e=>{delete vistos[n];throw e;});

function tenir(ctx,imagen,x,y,alto,color,union) {
 const [rx,ry,rw,rh]=imagen.recorte||[0,0,imagen.width,imagen.height],ancho=alto*rw/rh,e=alto/rh,c=document.createElement('canvas');c.width=Math.ceil(ancho);c.height=Math.ceil(alto);
 const o=c.getContext('2d');o.drawImage(imagen,-rx*e,-ry*e,imagen.width*e,imagen.height*e);
 if(union) {const k=alto/519;for(const py of [173,196,215])o.fillRect((206-70)*k,(py-9)*k,2*k,6*k);}// cierra la unión de las dos mitades de la corona
 o.globalCompositeOperation='source-in';o.fillStyle=color;o.fillRect(0,0,c.width,c.height);ctx.drawImage(c,x,y,ancho,alto);return ancho;
}
function aspa(ctx,x,y,w,h,{bn=false,mitad=false}={}) {
 const bw=mitad?480:960,k=Math.max(w/bw,h/640);
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle=bn?BLANCO:AMARILLO;ctx.fillRect(x,y,w,h);
 ctx.translate(x+w/2,y+h/2);if(mitad)ctx.scale(w/480,h/640);else ctx.scale(k,k);ctx.translate(-bw/2,-320);
 // En blanco y negro, el amarillo se representa con puntos, como manda la heráldica.
 if(bn) {ctx.fillStyle=NEGRO;for(let f=0,py=6;py<640;py+=13,f++)for(let px=(f%2)*6.5+3;px<960;px+=13){ctx.beginPath();ctx.arc(px,py,1.7,0,7);ctx.fill();}}
 for(const [ancho,color] of [[183,bn?NEGRO:AZUL],[130,BLANCO]]) {ctx.lineWidth=ancho;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(-120,-80);ctx.lineTo(1080,720);ctx.moveTo(1080,-80);ctx.lineTo(-120,720);ctx.stroke();}
 ctx.restore();
}
const curva=(w,k)=>'M-46.8 0'+'c10 0 13 8 23.4 8s13.4-8 23.4-8'.repeat(Math.ceil(w/k/46.8)+2);
function ondas(ctx,x,y,w,k,color) {
 ctx.save();ctx.beginPath();ctx.rect(x,y-20*k,w,70*k);ctx.clip();ctx.translate(x,y);ctx.scale(k,k);ctx.lineWidth=9.5;ctx.strokeStyle=color;
 const p=new Path2D(curva(w,k));ctx.stroke(p);ctx.translate(0,22);ctx.stroke(p);ctx.restore();
}
// Punto de partida para que las ondas de fuera sigan a las del escudo.
const fase=(xe,k)=>{const x=xe+20*k,p=46.8*k;return x-p*Math.ceil(x/p);};
let pesoActual=400,cuerpoActual=16;
const letra=(ctx,px,peso,junta=0)=>{pesoActual=peso;cuerpoActual=px;ctx.font=`${peso} ${px}px Figtree, sans-serif`;ctx.letterSpacing=`${junta*px}px`;};
// Alinea por el borde visible de la primera letra: su hueco propio crece con el tamaño y descuadra los titulares.
// Las letras redondas solo tocan el margen en un punto: sin asomar un poco parecen metidas hacia dentro.
const REDONDAS=/^[CGOQSacdegoqs6890ÓÖóéáàèòúç]/,asomo=.018;
const huecos=new Map();
function hueco(texto) {
 const peso=pesoActual,clave=peso+texto[0];
 if(!huecos.has(clave)) {
  // Se mide sobre el dibujo: la medida que da el navegador falla con los pesos variables.
  const lienzo=document.createElement('canvas');lienzo.width=600;lienzo.height=500;
  const c=lienzo.getContext('2d',{willReadFrequently:true});c.font=`${peso} 400px Figtree, sans-serif`;c.fillText(texto[0]||' ',100,380);
  const {data}=c.getImageData(0,0,600,500);let x=100;
  busca:for(let i=0;i<600;i++)for(let j=0;j<500;j++)if(data[(j*600+i)*4+3]>127){x=i;break busca;}
  huecos.set(clave,(x-100)/400+(REDONDAS.test(texto)?asomo:0));
 }
 return huecos.get(clave)*cuerpoActual;
}
// En los titulares apretados la «r» y la «t» se tocan: se separan como el resto de las letras.
const APARTE=.041;
function poner(ctx,texto,x,y) {
 x-=hueco(texto);
 const junta=parseFloat(ctx.letterSpacing)||0,aparte=junta<0?APARTE*cuerpoActual:0;
 for(const trozo of aparte?texto.split(/(?<=r)(?=t)/):[texto]){ctx.fillText(trozo,x,y);x+=ctx.measureText(trozo).width+aparte;}
}
// El escudo empieza 11 unidades dentro de su dibujo; así su borde coincide con el del texto.
const firmar=(ctx,imagen,x,y,alto,color)=>tenir(ctx,imagen,x-alto*11/519,y,alto,color);
function partir(ctx,texto,ancho) {
 const lineas=[];
 for(const parrafo of String(texto).split('\n')) {
  let linea='';
  for(const palabra of parrafo.split(/\s+/).filter(Boolean)) {
   const prueba=linea?linea+' '+palabra:palabra;
   if(linea&&ctx.measureText(prueba).width>ancho) {
    // «la», «de», «San»… bajan con la palabra a la que acompañan
    const [,antes,cola]=linea.match(/^(.+?)((?:\s(?:el|la|los|las|un|una|de|del|a|al|en|y|o|por|con|entre|San|Santa))+)$/)||[,linea,''];
    lineas.push(antes);linea=(cola.trim()+' '+palabra).trim();
   } else linea=prueba;
  }
  if(linea)lineas.push(linea);
 }
 return lineas;
}
// Prueba tamaños cada vez menores hasta que todo el texto cabe.
function encajar(ctx,bloques,ancho,alto) {
 let plan;
 for(let k=1;k>.3;k-=.04) {
  let total=0,cabe=true;
  plan=bloques.filter(b=>b.texto).map(b=>{letra(ctx,b.px*k,b.peso,b.junta);const lineas=partir(ctx,b.texto,ancho);if(lineas.some(l=>ctx.measureText(l).width>ancho))cabe=false;total+=lineas.length*b.px*k*b.alto+(b.aire||0)*k;return {...b,px:b.px*k,aire:(b.aire||0)*k,lineas};});
  if(cabe&&total<=alto)break;
 }
 return plan;
}
function escribir(ctx,plan,x,y) {
 for(const b of plan) {letra(ctx,b.px,b.peso,b.junta);ctx.fillStyle=b.color;for(const l of b.lineas) {poner(ctx,l,x,y+b.px*.8);y+=b.px*b.alto;}y+=b.aire;}
 return y;
}
function sello(ctx,derecha,centro,px,color,fondo) {
 letra(ctx,px,700);const w=ctx.measureText('Ejemplo').width+px*1.5,h=px*1.75;
 ctx.beginPath();ctx.roundRect(derecha-w,centro-h/2,w,h,h/2);if(fondo){ctx.fillStyle=fondo;ctx.fill();}ctx.lineWidth=px*.12;ctx.strokeStyle=color;ctx.stroke();ctx.fillStyle=color;ctx.fillText('Ejemplo',derecha-w+px*.75,centro+px*.35);
}
function red(ctx,r,formato,d,W,H) {
 const t=TEMAS[d.color],apaisada=formato==='x',m=W*(apaisada?.055:.075);
 ctx.fillStyle=t.fondo;ctx.fillRect(0,0,W,H);
 let arriba,ancho=W-2*m,abajo,logo;
 if(apaisada) {
  const lado=W*.29;arriba=H*.075;logo=W*.115;abajo=H*.94;
  if(d.color==='amarillo'){aspa(ctx,W-lado,0,lado,H,{mitad:true});ancho=W-lado-m*1.4;}
  if(d.color==='azul'){ondas(ctx,W*.64,H*.47,W*.36,3.4,AMARILLO);ancho=W*.57;}
  if(d.color==='blanco'){ctx.fillStyle=AMARILLO;ctx.fillRect(W*.955,0,W*.045,H);ancho=W*.87;}
 } else {
  const historia=formato==='historia',alto=H*(historia?.38:.4);
  // en las historias, el borde de arriba queda liso: ahí va el nombre de la cuenta
  if(d.color==='amarillo'){const y=historia?H*.115:0;aspa(ctx,0,y,W,alto-y);}
  else {
   const e=alto*(historia?.62:.8),y=historia?alto*.33:alto*.12,k=e/519,claro=d.color==='blanco';
   if(claro){ctx.fillStyle=AMARILLO;ctx.fillRect(0,0,W,alto);}
   const xe=(W-e*274/519)/2,x0=fase(xe,k);ondas(ctx,x0,y+(463-9)*k,W-x0,k,claro?BLANCO:AMARILLO);
   // el fondo del escudo tapa las ondas que pasan por detrás
   ctx.save();ctx.translate(xe-70*k,y-9*k);ctx.scale(k,k);ctx.fillStyle=claro?AMARILLO:AZUL;ctx.fill(new Path2D('M84 223.5H330V386C330 462 276 515 207 515S84 462 84 386Z'));ctx.restore();
   tenir(ctx,r.escudo,xe,y,e,claro?AZUL:BLANCO,true);
  }
  arriba=alto+H*.045;logo=W*.17;abajo=H*(historia?.83:.945);
 }
 const u=apaisada?W:W*1.32;
 const plan=encajar(ctx,[{texto:d.titulo,px:u*.09,peso:750,junta:-.045,alto:1,aire:u*.022,color:t.titulo},{texto:d.lugar,px:u*.066,peso:700,junta:-.03,alto:1.1,aire:u*.012,color:t.lugar},{texto:d.cuando,px:u*.046,peso:600,alto:1.25,color:t.texto}],ancho,abajo-logo-arriba-H*.02);
 escribir(ctx,plan,m,arriba);firmar(ctx,r.logo,m,abajo-logo,logo,t.logo);
 sello(ctx,apaisada&&d.color==='blanco'?W*.9:W-m,abajo-logo*.22,W*(apaisada?.021:.03),t.logo,t.fondo);
}
// Cada dibujo de fiestas: su proporción, cuánto alto ocupa, dónde acaba su base y las capas de color según el fondo.
const DIBUJOS={
 ciguena:{ancho:960/1512,alto:.88,base:.977,claro:[['ciguena',AZUL]],azul:[['ciguena',BLANCO],['cinta',AMARILLO]]},
 // sobre azul se pintan las luces, no las líneas: en negativo la cara no se reconoce
 'santa-marta':{ancho:.5,alto:1.06,base:.987,claro:[['luces',BLANCO],['patrona',AZUL]],azul:[['luces',BLANCO],['corona',AMARILLO]]},
 farola:{ancho:800/1900,alto:1.1,base:.977,claro:[['farolaLuz',AMARILLO],['farola',AZUL]],amarillo:[['farolaLuz',BLANCO],['farola',AZUL]],azul:[['farolaLuz',AMARILLO],['farola',BLANCO]]},
 // la bandada vuela: su base queda por encima del agua
 martin:{ancho:800/960,alto:.74,base:.95,claro:[['martin',AZUL]],azul:[['martin',BLANCO]]},
 carpintero:{ancho:800/960,alto:.74,base:.935,claro:[['carpintero',AZUL]],azul:[['carpintero',BLANCO]]},
 bandada:{ancho:800/960,alto:.74,base:1.08,claro:[['bandada',AZUL]],azul:[['bandada',BLANCO]]},
 campamento:{ancho:1000/930,alto:.5,base:.976,claro:[['carpaLuces',BLANCO],['carpaAcento',AMARILLO],['carpaAspa',BLANCO],['carpa',AZUL]],azul:[['carpaNoche',BLANCO],['carpaAcento',AMARILLO],['carpaAspa',BLANCO],['carpaLinea',AZUL]]}};
// la mariposa vuela; lo demás se apoya en el agua
for(const [n,[,,w,h]] of Object.entries(ICONOS))DIBUJOS[n]={ancho:w/h,alto:.68,base:n==='mariposa'?1.08:1,claro:[['icono',AZUL]],azul:[['icono',BLANCO]]};
// Fiestas: el titular arriba, los datos a la izquierda y el dibujo de pie sobre el río.
function fiesta(ctx,r,formato,d,W,H) {
 const t=TEMAS[d.color],dibujo=DIBUJOS[d.dibujo],apaisada=formato==='x',m=W*(apaisada?.055:.075),u=apaisada?W:W*1.32,raya=d.color==='amarillo'?BLANCO:AMARILLO;
 const logo=W*(apaisada?.115:.15),abajo=H*(apaisada?.94:formato==='historia'?.86:.955),suelo=apaisada?H*.87:abajo-logo-W*.09;
 let y=H*(apaisada?.075:formato==='historia'?.14:.06);
 ctx.fillStyle=t.fondo;ctx.fillRect(0,0,W,H);
 y=escribir(ctx,encajar(ctx,[{texto:d.titulo,px:u*(apaisada?.09:.092),peso:750,junta:-.045,alto:1,aire:u*.022,color:t.titulo}],apaisada?W*.52:W-2*m,H*.3),m,y);
 // un dibujo ancho no deja sitio al lado: los datos van encima, a todo el ancho
 const debajo=!apaisada&&dibujo.ancho>1,bloques=[{texto:d.lugar,px:u*.058,peso:700,junta:-.03,alto:1.1,aire:u*.014,color:t.lugar},{texto:d.cuando,px:u*.044,peso:600,alto:1.25,color:t.texto}];
 if(debajo)y=escribir(ctx,encajar(ctx,bloques,W-2*m,H*.2),m,y);
 const alto=apaisada?Math.min(H*.81,W*.4/dibujo.ancho)/Math.max(1,dibujo.base):Math.min(suelo-y+H*(debajo?-.01:.02),W*(debajo?.68:dibujo.alto)/Math.max(1,dibujo.base),(W-2*m)/dibujo.ancho),ancho=alto*dibujo.ancho,x=debajo?(W-ancho)/2:W-m*.7-ancho;
 // El dibujo baja hasta el valle de la primera onda y se recorta por su curva: así nace del agua, sin hueco.
 const xo=apaisada?W*.56:0,k=W*(apaisada?.0016:.0022);
 ctx.save();ctx.translate(xo,suelo);ctx.scale(k,k);ctx.clip(new Path2D(curva(W,k)+'V-9999H-46.8Z'));ctx.scale(1/k,1/k);ctx.translate(-xo,-suelo);
 for(const [capa,tinta] of (dibujo[d.color]||dibujo.claro))tenir(ctx,r[capa],x,suelo+9*k-alto*dibujo.base,alto,tinta);
 ctx.restore();ondas(ctx,xo,suelo,W,k,raya);
 if(!debajo)escribir(ctx,encajar(ctx,bloques,(apaisada?Math.min(W*.58,x-m*.3):x)-m*1.2,(apaisada?abajo-logo:suelo)-y-H*.02),m,y);
 firmar(ctx,r.logo,m,abajo-logo,logo,t.logo);sello(ctx,apaisada?W*.5:W-m,abajo-logo*.22,W*(apaisada?.021:.03),t.logo,t.fondo);
}
// Placa de calle: las ondas nacen en el escudo y cruzan toda la placa, como el Tormes.
function placa(ctx,r,d,W,H) {
 const azul=d.color==='azul',panel=W*.25,e=H*.74,k=e/519,y=H*.1,xe=(panel-274*k)/2,m=W*.055,tinta=azul?BLANCO:AZUL;
 ctx.clearRect(0,0,W,H);ctx.save();ctx.beginPath();ctx.roundRect(0,0,W,H,H*.05);ctx.clip();
 ctx.fillStyle=azul?AZUL:BLANCO;ctx.fillRect(0,0,W,H);
 ctx.fillStyle=azul?AMARILLO:AZUL;ctx.fillRect(0,0,panel,H);
 const x0=fase(xe,k);ctx.save();ctx.beginPath();ctx.rect(panel,0,W,H);ctx.clip();ondas(ctx,x0,y+454*k,W-x0,k,AMARILLO);ctx.restore();
 // dentro del panel, las mismas ondas con el color del escudo
 const dentro=azul?AZUL:BLANCO;ondas(ctx,x0,y+454*k,panel-x0,k,dentro);
 ctx.save();ctx.translate(xe-70*k,y-9*k);ctx.scale(k,k);ctx.fillStyle=azul?AMARILLO:AZUL;ctx.fill(new Path2D('M84 223.5H330V386C330 462 276 515 207 515S84 462 84 386Z'));ctx.restore();
 tenir(ctx,r.escudo,xe,y,e,dentro,true);
 const x=panel+m,ancho=W-x-m*.8,plan=encajar(ctx,[{texto:d.via,px:H*.135,peso:500,junta:-.02,alto:1.1,color:azul?AMARILLO:AZUL},{texto:d.nombre,px:H*.47,peso:750,junta:-.05,alto:.98,color:tinta}],ancho,H*.62);
 const alto=plan.reduce((s,b)=>s+b.lineas.length*b.px*b.alto+b.aire,0);escribir(ctx,plan,x,H*.08+(H*.62-alto)*.5);
 letra(ctx,H*.05,600);ctx.fillStyle=tinta;poner(ctx,'Santa Marta de Tormes',x,H*.93);sello(ctx,W-m*.8,H*.912,H*.034,tinta,azul?AZUL:BLANCO);
 if(!azul){ctx.lineWidth=H*.02;ctx.strokeStyle=AZUL;ctx.beginPath();ctx.roundRect(H*.01,H*.01,W-H*.02,H*.98,H*.045);ctx.stroke();}
 ctx.restore();
}
function bando(ctx,r,d,W,H) {
 const t=TEMAS[d.color],u=W/100,m=7*u;
 ctx.fillStyle=t.fondo;ctx.fillRect(0,0,W,H);aspa(ctx,0,0,W,23*u,{bn:d.color==='bn'});
 ctx.fillStyle=t.placa;ctx.fillRect(m,0,21*u,30*u);tenir(ctx,r.escudo,m+(21-25*274/519)/2*u,2.5*u,25*u,t.escudo,true);
 letra(ctx,3.4*u,700);ctx.fillStyle=t.texto===AZUL?TINTA:t.texto;poner(ctx,'Bando',32*u,29.5*u);const b=ctx.measureText('Bando ').width;letra(ctx,3.4*u,400);ctx.fillText(d.numero,32*u+b,29.5*u);sello(ctx,W-m,28.4*u,2.5*u,ctx.fillStyle,t.fondo);
 const tinta=ctx.fillStyle,filas=d.filas.filter(f=>f[1]);
 let y=36*u;y=escribir(ctx,encajar(ctx,[{texto:d.titulo,px:10.4*u,peso:750,junta:-.045,alto:1,color:t.titulo}],W-2*m,42*u),m,y)+3*u;
 ctx.fillStyle=t.raya;ctx.fillRect(m,y,W-2*m,1.2*u);y+=1.2*u;
 const fin=H-(d.firma?33:28)*u,x2=m+23*u;let px=3.7*u,planes;
 for(;;) {
  planes=filas.map(([a,c])=>{letra(ctx,px,700);const A=partir(ctx,a,21*u);letra(ctx,px,400);return [A,partir(ctx,c,W-m-x2)];});
  if(px<1.6*u||planes.reduce((s,[a,c])=>s+Math.max(a.length,c.length)*px*1.3+5*u,y)<=fin)break;px*=.95;
 }
 for(const [a,c] of planes) {
  y+=2.5*u;const n=Math.max(a.length,c.length);ctx.fillStyle=tinta;letra(ctx,px,700);a.forEach((l,i)=>poner(ctx,l,m,y+px*(.95+i*1.3)));letra(ctx,px,400);c.forEach((l,i)=>poner(ctx,l,x2,y+px*(.95+i*1.3)));
  y+=n*px*1.3+2.5*u;ctx.fillStyle=t.linea;ctx.fillRect(m,y,W-2*m,u*.2);
 }
 if(d.firma) {ctx.fillStyle=tinta;letra(ctx,3.4*u,600);poner(ctx,d.firma,m,y+6*u);}
 firmar(ctx,r.logo,m,H-25*u,12*u,t.logo);ondas(ctx,0,H-9*u,W,u/6,t.raya);
}
export async function dibujar(lienzo,formato,datos) {
 const conIcono=['x','instagram','historia'].includes(formato)&&Object.hasOwn(ICONOS,datos.dibujo||''),base=await preparar(),r=conIcono?{...base,icono:await icono(datos.dibujo)}:base,[W,H]=MEDIDAS[formato],ctx=lienzo.getContext('2d');
 if(lienzo.width!==W||lienzo.height!==H){lienzo.width=W;lienzo.height=H;}
 ctx.setTransform(1,0,0,1,0,0);ctx.textBaseline='alphabetic';
 if(formato==='bando')bando(ctx,r,datos,W,H);else if(formato==='placa')placa(ctx,r,datos,W,H);else if(Object.hasOwn(DIBUJOS,datos.dibujo||''))fiesta(ctx,r,formato,datos,W,H);else red(ctx,r,formato,datos,W,H);
}
