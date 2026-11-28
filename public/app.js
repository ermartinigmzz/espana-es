const icons={arrow:'<path d="M10 3 8.6 4.4 13.2 9H3v2h10.2l-4.6 4.6L10 17l7-7Z" fill="currentColor"/>',left:'<path d="m12 4-6 6 6 6"/>',right:'<path d="m8 4 6 6-6 6"/>',pause:'<path d="M6 4v12M14 4v12" stroke-width="3"/>',play:'<path d="m6 3 12 7-12 7Z" fill="currentColor" stroke="none"/>',attach:'<path d="M7 6v8a3 3 0 0 0 6 0V5a2 2 0 0 0-4 0v8a1 1 0 0 0 2 0V6"/>',mic:'<rect x="8" y="2" width="4" height="10" rx="2"/><path d="M5 9v1a5 5 0 0 0 10 0V9M10 15v3M7 18h6"/>',close:'<path d="m5 5 10 10M15 5 5 15"/>'};
const icon=name=>`<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
document.querySelectorAll('.ask-send,.blue-disc').forEach(b=>b.innerHTML=icon('arrow'));
document.querySelectorAll('.close').forEach(b=>b.innerHTML=icon('close'));
document.querySelectorAll('.demo-form input').forEach(i=>{if(!i.hasAttribute('aria-label'))i.setAttribute('aria-label','Pregunta a España.es')});
document.querySelectorAll('.ask-send').forEach(b=>{b.type='submit';b.setAttribute('aria-label','Enviar pregunta')});
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const drawer=document.getElementById('drawer'),scrim=document.getElementById('scrim'),menuButton=document.getElementById('openMenu');
function setMenu(open){drawer.classList.toggle('open',open);scrim.classList.toggle('show',open);drawer.setAttribute('aria-hidden',String(!open));drawer.inert=!open;menuButton.setAttribute('aria-expanded',String(open));document.body.style.overflow=open?'hidden':'';if(open)document.getElementById('closeMenu').focus();else menuButton.focus()}
menuButton.addEventListener('click',()=>setMenu(true));document.getElementById('closeMenu').addEventListener('click',()=>setMenu(false));scrim.addEventListener('click',()=>setMenu(false));
drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('keydown',e=>{if(!drawer.classList.contains('open'))return;if(e.key==='Escape')setMenu(false);if(e.key==='Tab'){const items=[...drawer.querySelectorAll('a,button')];const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
const slides=[
 {src:'assets/carousel/slide-1.png',alt:'Reparación de una bicicleta en un taller',prompt:'¿Qué integraría Mi Carpeta Ciudadana?',position:'50% 50%'},
 {src:'assets/carousel/slide-2.png',alt:'Interior de un bar con mesas y taburetes',prompt:'¿Cómo ayudaría CASA47 al alquiler?',position:'50% 50%'},
 {src:'assets/carousel/slide-3.png',alt:'Una madre y un niño entre cajas de mudanza',prompt:'¿Cómo funcionaría ePadrón al mudarme?',position:'50% 65%'},
 {src:'assets/carousel/slide-4.png',alt:'Un niño observa los aviones desde una terminal de aeropuerto',prompt:'¿Qué propone el aval público del 25%?',position:'50% 48%'},
 {src:'assets/carousel/slide-5.png',alt:'Atril institucional con las banderas de España y la Unión Europea',prompt:'¿Cómo consultaríamos gastos y contratos?',position:'50% 55%'}
];
const prompts=slides.map(slide=>slide.prompt);
slides.forEach(slide=>{const image=new Image();image.src=slide.src});
let current=0,playing=!reducedMotion.matches,timer;
const promptInput=document.querySelector('.askbar input'),pauseButton=document.getElementById('pausePrompts'),heroCard=document.querySelector('.hero-card');
function showPrompt(delta){
 current=(current+delta+slides.length)%slides.length;
 const slide=slides[current],image=heroCard.querySelector('img');
 promptInput.placeholder=slides[current].prompt;
 image.alt=slide.alt;image.style.objectPosition=slide.position;
 heroCard.classList.remove('changing');image.src=slide.src;
 requestAnimationFrame(()=>heroCard.classList.add('changing'));
}
heroCard.addEventListener('keydown',event=>{if(event.target.closest('form'))return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();showPrompt(event.key==='ArrowLeft'?-1:1);startTimer()}});
function renderPlayback(){pauseButton.innerHTML=icon(playing?'pause':'play');pauseButton.setAttribute('aria-label',playing?'Pausar carrusel':'Reanudar carrusel');pauseButton.setAttribute('aria-pressed',String(!playing))}
function startTimer(){clearInterval(timer);timer=setInterval(()=>{if(playing&&!document.hidden&&document.activeElement!==promptInput&&!promptInput.value)showPrompt(1)},5000)}
document.getElementById('previousPrompt').innerHTML=icon('left');document.getElementById('nextPrompt').innerHTML=icon('right');
document.getElementById('previousPrompt').addEventListener('click',()=>{showPrompt(-1);startTimer()});document.getElementById('nextPrompt').addEventListener('click',()=>{showPrompt(1);startTimer()});pauseButton.addEventListener('click',()=>{playing=!playing;renderPlayback();startTimer()});renderPlayback();startTimer();
let touchX=null;heroCard.addEventListener('touchstart',e=>{if(e.target.closest('form'))return;touchX=e.touches[0].clientX},{passive:true});heroCard.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].clientX-touchX;touchX=null;if(Math.abs(dx)>45){showPrompt(dx<0?1:-1);startTimer()}},{passive:true});
const wall=document.querySelector('.site-wall'),wallPause=document.querySelector('.pause');wallPause.innerHTML=icon('pause');wallPause.addEventListener('click',()=>{const paused=wall.classList.toggle('paused');wallPause.innerHTML=icon(paused?'play':'pause');wallPause.setAttribute('aria-pressed',String(paused));wallPause.setAttribute('aria-label',paused?'Reanudar animación de sedes':'Pausar animación de sedes')});
const manifesto=document.querySelector('.statement'),text=document.querySelector('.statement-text');
// Word-by-word blur entrance follows the state found in the supplied HTML.
[...text.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE).forEach(node=>{const frag=document.createDocumentFragment();node.textContent.split(/(\s+)/).forEach(word=>{if(!word.trim())frag.append(document.createTextNode(word));else{const span=document.createElement('span');span.className='word';span.textContent=word;frag.append(span)}});node.replaceWith(frag)});
text.querySelectorAll('.word').forEach((word,i)=>word.style.setProperty('--delay',`${Math.min(i*25,650)}ms`));
if(!reducedMotion.matches){
 manifesto.classList.add('enhanced');
 const words=[...text.querySelectorAll('.word')];
 const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){manifesto.classList.add('visible');observer.disconnect()}},{threshold:.08,rootMargin:'0px 0px -28% 0px'});
 observer.observe(text);
 // america.gov-style progressive ink as the statement crosses the viewport.
 let manifestoTick=false;
 function paintManifesto(){
  const rect=text.getBoundingClientRect(),vh=innerHeight||1;
  const start=vh*0.72,end=vh*0.28;
  words.forEach((word,index)=>{
   const mid=word.getBoundingClientRect().top+word.offsetHeight*0.35;
   const local=Math.min(1,Math.max(0,(start-mid)/(start-end)));
   const stagger=Math.min(1,Math.max(0,local-(index%7)*0.015));
   word.style.setProperty('--ink-progress',stagger.toFixed(3));
  });
  manifestoTick=false;
 }
 function queueManifesto(){if(!manifestoTick){manifestoTick=true;requestAnimationFrame(paintManifesto)}}
 addEventListener('scroll',queueManifesto,{passive:true});addEventListener('resize',queueManifesto);queueManifesto();
}
const seals=['assets/logos-gub/AEAT.webp','assets/logos-gub/TGSS.png','assets/logos-gub/DGT.png','assets/logos-gub/INSS.png','assets/logos-gub/clave.png','assets/logos-gub/CATASTRO.png','assets/logos-gub/carpeta-ciudadana.png','assets/logos-gub/icon-SEPE.jpg','assets/logos-gub/icon-age.png'];let sealIndex=0;
document.querySelector('.seals-inline').addEventListener('click',()=>{sealIndex=(sealIndex+3)%seals.length;document.querySelectorAll('.seals-inline img').forEach((img,i)=>img.src=seals[(sealIndex+i)%seals.length])});
const dialog=document.getElementById('infoDialog'),title=document.getElementById('dialogTitle'),body=document.getElementById('dialogBody');
const panels={
 faq:['Preguntas frecuentes','<details open><summary>¿Qué es España.es?</summary><p>Una propuesta de puerta única para relacionarse con las administraciones públicas. Esta web muestra su diseño y sus futuros servicios.</p></details><details><summary>¿Puedo hacer trámites aquí?</summary><p>Este prototipo todavía no permite tramitar, identificarse ni consultar expedientes reales.</p></details><details><summary>¿Cómo se obtendrán las respuestas?</summary><p>Esta demostración responde con las propuestas del proyecto y muestra enlaces a sus medidas. La futura consulta general con IA deberá distinguir fuentes oficiales y propuestas.</p></details>'],
 privacy:['Privacidad','<p>Las preguntas al buscador de propuestas se procesan en tu navegador y no se envían a OpenAI. El historial se mantiene solo en memoria y desaparece al recargar.</p><p>No introduzcas información sensible. La web no permite adjuntar documentos en el chat.</p>'],
 terms:['Términos de uso','<p>España.es es un prototipo conceptual independiente. No es un portal oficial de la Administración.</p><p>Las pantallas representan servicios propuestos. No emiten documentos, no presentan solicitudes y no sustituyen a las sedes electrónicas oficiales.</p>'],
 identity:['Nueva Cl@ve','<p>La propuesta reúne DNIe, certificado digital, Cl@ve Móvil y Cl@ve Permanente en un acceso único.</p><p>La identificación no está conectada en este prototipo. No introduzcas contraseñas ni datos de identificación.</p>'],
 upcoming:['Servicios públicos conectados','<p>El proyecto contempla completar formularios, aportar documentación y seguir el estado de los trámites desde un mismo lugar.</p><ul><li>Expediente matrimonial.</li><li>Registro de nacimiento y trámites asociados.</li><li>Cambio de domicilio coordinado.</li><li>Identidad digital con Nueva Cl@ve.</li><li>Declaración responsable de obra.</li></ul><p>Son funciones propuestas, sin disponibilidad oficial confirmada.</p>'],
 sources:['Fuentes oficiales','<p>La propuesta de España.es reúne información de la Administración General del Estado, comunidades autónomas y entidades locales.</p><p>Los organismos representados incluyen la Agencia Tributaria, Seguridad Social, DGT, Catastro, SEPE y Mi Carpeta Ciudadana.</p>'],
 feedback:['Enviar opinión','<p>El canal de opiniones todavía no está conectado en este prototipo.</p><p>Puedes compartir tus cambios y comentarios en la conversación donde se está desarrollando España.es.</p>']
};
function openPanel(name){const panel=panels[name];if(!panel)return;title.textContent=panel[0];body.innerHTML=panel[1];dialog.showModal()}
document.querySelectorAll('[data-dialog]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();openPanel(link.dataset.dialog)}));document.querySelector('.fingerprint').addEventListener('click',()=>openPanel('privacy'));
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
reducedMotion.addEventListener('change',e=>{if(e.matches){playing=false;renderPlayback();manifesto.classList.add('visible')}});


heroCard.querySelector("img").alt=slides[0].alt;

// One persistent form: in the carousel, along the page, then at the footer.
const askForm=document.getElementById('floatingAsk'),footer=document.querySelector('.footer');
const askAnchor=document.createElement('div');askAnchor.className='ask-anchor';heroCard.append(askAnchor);
let askTick=false;
function positionAsk(){
 const card=heroCard.getBoundingClientRect(),mobile=innerWidth<768;
 const inset=mobile?10:16;
 // america.gov: bar sits in the photo until its natural top scrolls off, then stays floating.
 const leaveCard=card.top+inset<(mobile?8:12);
 if(leaveCard){
  if(askForm.parentElement!==document.body)document.body.append(askForm);
  askForm.classList.add('floating');
  const dock=document.documentElement.scrollHeight-100;
  const reachesBottom=scrollY+innerHeight-24>=dock;
  askForm.classList.toggle('docked',reachesBottom);
  askForm.style.setProperty('--dock-top',`${dock-72}px`);
 }else{
  askForm.classList.remove('floating','docked');
  if(askForm.parentElement!==heroCard)heroCard.append(askForm);
 }
 askTick=false;
}
function queueAsk(){if(!askTick){askTick=true;requestAnimationFrame(positionAsk)}}
addEventListener('scroll',queueAsk,{passive:true});addEventListener('resize',queueAsk);addEventListener('load',queueAsk);positionAsk();
const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('in-view');revealObserver.unobserve(entry.target)}}),{threshold:.12});
if(!reducedMotion.matches)document.querySelectorAll('.split,.future-head,.float,.link-cloud nav,.dark-band h2,.dark-band .lead,.privacy-card,.early-preview').forEach(element=>{element.classList.add('reveal');revealObserver.observe(element)});
reducedMotion.addEventListener('change',event=>{if(event.matches)document.querySelectorAll('.reveal').forEach(element=>element.classList.add('in-view'))});

if(!reducedMotion.matches){
 document.querySelectorAll('.future-canvas .float').forEach((element,index)=>element.style.setProperty('--reveal-delay',`${index%3*90}ms`));
 document.querySelectorAll('.footer .wordmark,.footer .meta,.footer .bottom-links').forEach(element=>{element.classList.add('reveal');revealObserver.observe(element)});
 document.querySelectorAll('.privacy-card').forEach((card,index)=>card.style.setProperty('--reveal-delay',`${index%3*110}ms`));
}

// Early-2027 share panel: staggered spinners, then one resolves to ready.
const pendingRows=[...document.querySelectorAll('.share-state.pending')];
if(pendingRows.length&&!reducedMotion.matches){
 pendingRows.forEach((row,index)=>row.style.setProperty('--spin-delay',`${index*0.35}s`));
 const first=pendingRows[0];
 setTimeout(()=>{
  first.classList.remove('pending');
  first.classList.add('ok');
  first.innerHTML='<span class="dot">✓</span> Listo';
  const label=first.closest('.share-row')?.querySelector('span');
  if(label)label.textContent='Información recuperada';
 },2200);
}

// Animate each visual only while it is near the viewport.
const motionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('motion-active',entry.isIntersecting)),{threshold:.15});
document.querySelectorAll('.visual-box').forEach(element=>motionObserver.observe(element));
