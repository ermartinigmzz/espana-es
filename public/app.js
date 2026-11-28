(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const card=document.querySelector('.hero-card'),photo=card.querySelector('img'),ask=document.querySelector('#floatingAsk'),field=ask.querySelector('input'),caption=card.querySelector('.photo-caption');
 const slides=[
  ['assets/carousel/slide-1.png','¿Cómo me ayudaría CASA47 a acceder a una vivienda?','Vivienda · CASA47'],
  ['assets/carousel/slide-2.png','¿Qué integraría Mi Carpeta Ciudadana?','Servicios públicos · Mi Carpeta Ciudadana'],
  ['assets/carousel/slide-3.png','¿Cómo funcionaría un cambio de domicilio con ePadrón?','Un solo registro · ePadrón'],
  ['assets/carousel/slide-4.png','¿Qué propone el programa para el alquiler joven?','Nuevas oportunidades · Vivienda'],
  ['assets/carousel/slide-5.png','¿Cómo podría consultar el gasto público?','Información accesible · Transparencia']
 ];
 let index=0,paused=reduced.matches,timer,startX=null;
 const pause=document.getElementById('pausePrompts');
 function render(){const [src,prompt,label]=slides[index];photo.src=src;photo.alt=label;field.placeholder=prompt;if(caption)caption.textContent=label;card.classList.remove('changing');requestAnimationFrame(()=>card.classList.add('changing'));pause.innerHTML=icon(paused?'play':'pause');pause.setAttribute('aria-label',paused?'Reanudar imágenes':'Pausar imágenes');pause.setAttribute('aria-pressed',String(paused))}
 function schedule(){clearInterval(timer);if(!paused)timer=setInterval(()=>{if(document.hidden||card.contains(document.activeElement))return;index=(index+1)%slides.length;render()},6500)}
 function advance(delta){index=(index+delta+slides.length)%slides.length;render();schedule()}
 document.getElementById('previousPrompt').onclick=()=>advance(-1);document.getElementById('nextPrompt').onclick=()=>advance(1);pause.onclick=()=>{paused=!paused;render();schedule()};card.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX},{passive:true});card.addEventListener('touchend',e=>{if(startX!==null&&Math.abs(e.changedTouches[0].clientX-startX)>60)advance(e.changedTouches[0].clientX>startX?-1:1);startX=null},{passive:true});render();schedule();

 // Floating ask bar: america.gov material enter (blur + scale)
 const placeholder=document.createComment('hero composer');ask.before(placeholder);let floating=false,scheduled=false;
 function updateFloating(){scheduled=false;const next=card.getBoundingClientRect().top+100<0;if(next===floating)return;floating=next;if(next){ask.classList.add('floating','floating-enter');ask.classList.remove('floating-ready');document.body.append(ask);requestAnimationFrame(()=>requestAnimationFrame(()=>{ask.classList.remove('floating-enter');ask.classList.add('floating-ready')}))}else{ask.classList.remove('floating','floating-enter','floating-ready');placeholder.after(ask)}}
 addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(updateFloating)}},{passive:true});addEventListener('resize',updateFloating);updateFloating();

 // Ambient mural motion only while in view
 const mural=document.querySelector('.site-wall'),orbit=document.querySelector('.web-orbit'),muralButton=document.querySelector('.web-orbit .pause');let muralPaused=reduced.matches;
 function setMural(){if(!mural)return;mural.classList.toggle('paused',muralPaused);mural.style.animationPlayState=muralPaused?'paused':'running';mural.querySelectorAll('.site-track').forEach(c=>c.style.animationPlayState=muralPaused?'paused':'running');if(muralButton){muralButton.innerHTML=icon(muralPaused?'play':'pause');muralButton.setAttribute('aria-label',muralPaused?'Reanudar animación':'Pausar animación');muralButton.setAttribute('aria-pressed',String(muralPaused))}}
 if(muralButton)muralButton.onclick=()=>{muralPaused=!muralPaused;setMural()};setMural();
 if(orbit&&!reduced.matches){const orbitWatch=new IntersectionObserver(entries=>{entries.forEach(e=>orbit.classList.toggle('motion-active',e.isIntersecting&&!muralPaused))},{threshold:.2});orbitWatch.observe(orbit)}
 const universe=document.querySelector('.privacy-universe');
 if(universe&&!reduced.matches){const uniWatch=new IntersectionObserver(entries=>{entries.forEach(e=>universe.classList.toggle('motion-active',e.isIntersecting))},{threshold:.25});uniWatch.observe(universe)}

 // Fingerprint: scan beam → check → navigate (america.gov)
 const fingerprint=document.querySelector('.fingerprint');
 if(fingerprint){
  const beam=document.createElement('span');beam.className='scan-beam';beam.setAttribute('aria-hidden','true');
  const mark=document.createElement('span');mark.className='check-mark';mark.setAttribute('aria-hidden','true');mark.innerHTML=icon('check');
  fingerprint.append(beam,mark);
  let scanning=false;
  fingerprint.addEventListener('click',()=>{
   if(scanning||reduced.matches){location.href='privacidad.html';return}
   scanning=true;fingerprint.classList.add('is-scanning');
   setTimeout(()=>{fingerprint.classList.add('is-checked');fingerprint.classList.remove('is-scanning')},520);
   setTimeout(()=>{location.href='privacidad.html'},1450);
  });
 }

 const seals=document.querySelector('.seals-inline');if(seals){seals.setAttribute('aria-label','Conocer las fuentes');seals.addEventListener('click',()=>location.href='como-funciona.html#fuentes')}
 const sealButton=document.querySelector('.seals-inline'),sealImages=sealButton?[...sealButton.querySelectorAll('img')]:[];
 const sealSources=['assets/logos-gub/AEAT.webp','assets/logos-gub/TGSS.png','assets/logos-gub/DGT.png','assets/logos-gub/INSS.png','assets/logos-gub/clave.png','assets/logos-gub/CATASTRO.png','assets/logos-gub/carpeta-ciudadana.png','assets/logos-gub/icon-SEPE.jpg','assets/logos-gub/icon-age.png'];
 let sealIndex=0,sealTimer;
 sealSources.forEach(src=>{const image=new Image();image.src=src});
 function cycleSeals(){if(document.hidden||reduced.matches||!sealButton)return;const rect=sealButton.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;sealButton.classList.add('changing');setTimeout(()=>{sealIndex=(sealIndex+3)%sealSources.length;sealImages.forEach((img,i)=>img.src=sealSources[(sealIndex+i)%sealSources.length]);sealButton.classList.remove('changing')},230)}
 function startSeals(){clearInterval(sealTimer);if(!reduced.matches)sealTimer=setInterval(cycleSeals,3200)}startSeals();reduced.addEventListener('change',startSeals);

 // Statement: one-shot word reveal (blur / translateY / scale), ~17ms stagger
 const statement=document.querySelector('.statement');
 const statementText=statement?.querySelector('.statement-text');
 if(statement&&statementText){
  function wrapWords(root){
   const keep=new Set(['statement-disc','seals-inline','fingerprint']);
   const nodes=[...root.childNodes];
   let order=0;
   nodes.forEach(node=>{
    if(node.nodeType===1){
     const el=node;
     if([...el.classList].some(c=>keep.has(c))){
      const chip=document.createElement('span');
      chip.className='word chip';
      chip.style.setProperty('--word-delay',`${order*17}ms`);
      el.replaceWith(chip);chip.append(el);order+=1;return;
     }
     wrapWords(el);return;
    }
    if(node.nodeType!==3)return;
    const text=node.textContent;if(!text||!text.trim())return;
    const frag=document.createDocumentFragment();
    text.split(/(\s+)/).forEach(part=>{
     if(!part)return;
     if(/^\s+$/.test(part)){frag.append(document.createTextNode(part));return}
     const span=document.createElement('span');
     span.className='word';
     span.textContent=part;
     span.style.setProperty('--word-delay',`${order*17}ms`);
     frag.append(span);order+=1;
    });
    node.replaceWith(frag);
   });
  }
  if(!reduced.matches){wrapWords(statementText);statement.classList.add('enhanced')}
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return;
   statement.classList.add('visible');
   observer.disconnect();
  },{threshold:.18,rootMargin:'0px 0px -8% 0px'});
  observer.observe(statement);
 }
})();
