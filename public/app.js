(()=>{
 const card=document.querySelector('.hero-card'),photo=card.querySelector('img'),ask=document.querySelector('#floatingAsk'),field=ask.querySelector('input'),caption=card.querySelector('.photo-caption');
 const slides=[
  ['assets/carousel/slide-1.png','¿Cómo me ayudaría CASA47 a acceder a una vivienda?','Vivienda · CASA47'],
  ['assets/carousel/slide-2.png','¿Qué integraría Mi Carpeta Ciudadana?','Servicios públicos · Mi Carpeta Ciudadana'],
  ['assets/carousel/slide-3.png','¿Cómo funcionaría un cambio de domicilio con ePadrón?','Un solo registro · ePadrón'],
  ['assets/carousel/slide-4.png','¿Qué propone el programa para el alquiler joven?','Nuevas oportunidades · Vivienda'],
  ['assets/carousel/slide-5.png','¿Cómo podría consultar el gasto público?','Información accesible · Transparencia']
 ];
 let index=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,timer,startX=null;
 const pause=document.getElementById('pausePrompts');
 function render(){const [src,prompt,label]=slides[index];photo.src=src;photo.alt=label;field.placeholder=prompt;if(caption)caption.textContent=label;card.classList.remove('changing');requestAnimationFrame(()=>card.classList.add('changing'));pause.innerHTML=icon(paused?'play':'pause');pause.setAttribute('aria-label',paused?'Reanudar imágenes':'Pausar imágenes');pause.setAttribute('aria-pressed',String(paused))}
 function schedule(){clearInterval(timer);if(!paused)timer=setInterval(()=>{if(document.hidden||card.contains(document.activeElement))return;index=(index+1)%slides.length;render()},6500)}
 function advance(delta){index=(index+delta+slides.length)%slides.length;render();schedule()}
 document.getElementById('previousPrompt').onclick=()=>advance(-1);document.getElementById('nextPrompt').onclick=()=>advance(1);pause.onclick=()=>{paused=!paused;render();schedule()};card.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX},{passive:true});card.addEventListener('touchend',e=>{if(startX!==null&&Math.abs(e.changedTouches[0].clientX-startX)>60)advance(e.changedTouches[0].clientX>startX?-1:1);startX=null},{passive:true});render();schedule();
 // Move the actual composer outside the clipped photograph when it becomes floating.
 const placeholder=document.createComment('hero composer');ask.before(placeholder);let floating=false,scheduled=false;
 function updateFloating(){scheduled=false;const next=card.getBoundingClientRect().top+100<0;if(next===floating)return;floating=next;ask.classList.toggle('floating',next);if(next)document.body.append(ask);else placeholder.after(ask)}
 addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(updateFloating)}},{passive:true});addEventListener('resize',updateFloating);updateFloating();
 const mural=document.querySelector('.site-wall'),muralButton=document.querySelector('.web-orbit .pause');let muralPaused=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function setMural(){if(!mural)return;mural.classList.toggle('paused',muralPaused);mural.style.animationPlayState=muralPaused?'paused':'running';mural.querySelectorAll('.site-track').forEach(c=>c.style.animationPlayState=muralPaused?'paused':'running');if(muralButton){muralButton.innerHTML=icon(muralPaused?'play':'pause');muralButton.setAttribute('aria-label',muralPaused?'Reanudar animación':'Pausar animación');muralButton.setAttribute('aria-pressed',String(muralPaused))}}
 if(muralButton)muralButton.onclick=()=>{muralPaused=!muralPaused;setMural()};setMural();
 document.querySelector('.fingerprint')?.addEventListener('click',()=>location.href='privacidad.html');const seals=document.querySelector('.seals-inline');if(seals){seals.setAttribute('aria-label','Conocer las fuentes');seals.addEventListener('click',()=>location.href='como-funciona.html#fuentes')}
 const sealButton=document.querySelector('.seals-inline'),sealImages=sealButton?[...sealButton.querySelectorAll('img')]:[];
 const sealSources=['assets/logos-gub/AEAT.webp','assets/logos-gub/TGSS.png','assets/logos-gub/DGT.png','assets/logos-gub/INSS.png','assets/logos-gub/clave.png','assets/logos-gub/CATASTRO.png','assets/logos-gub/carpeta-ciudadana.png','assets/logos-gub/icon-SEPE.jpg','assets/logos-gub/icon-age.png'];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let sealIndex=0,sealTimer;
 sealSources.forEach(src=>{const image=new Image();image.src=src});
 function cycleSeals(){if(document.hidden||reduced.matches||!sealButton)return;const rect=sealButton.getBoundingClientRect();if(rect.bottom<0||rect.top>innerHeight)return;sealButton.classList.add('changing');setTimeout(()=>{sealIndex=(sealIndex+3)%sealSources.length;sealImages.forEach((img,i)=>img.src=sealSources[(sealIndex+i)%sealSources.length]);sealButton.classList.remove('changing')},230)}
 function startSeals(){clearInterval(sealTimer);if(!reduced.matches)sealTimer=setInterval(cycleSeals,3200)}startSeals();reduced.addEventListener('change',startSeals);
 const statement=document.querySelector('.statement');if(statement){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){statement.classList.add('visible');observer.disconnect()}},{threshold:.15});observer.observe(statement)}
})();
