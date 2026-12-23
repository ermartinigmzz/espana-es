(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!document.querySelector('.hero-card'))return;
 const card=document.querySelector('.hero-card'),photo=card.querySelector('img'),slot=document.querySelector('.ask-slot'),ask=document.querySelector('#floatingAsk'),field=ask.querySelector('input'),caption=card.querySelector('.photo-caption');
 const slides=[
  ['assets/carousel/foto-1.webp','¿Cómo me doy de alta como autónomo?','Trabajar por tu cuenta','Una persona repara una bicicleta en su taller'],
  ['assets/carousel/foto-2.webp','¿Qué necesito para abrir un bar?','Abrir un negocio','El interior de un bar'],
  ['assets/carousel/foto-3.webp','Me he mudado, ¿cómo me empadrono?','Mudarse de casa','Una familia entre cajas de mudanza'],
  ['assets/carousel/foto-4.webp','¿Cómo saco el pasaporte de mi hijo?','Viajar con niños','Un niño mira los aviones desde la terminal'],
  ['assets/carousel/foto-5.webp','¿En qué se gasta el dinero público?','Saber qué hace el Gobierno','Un atril oficial junto a las banderas de España y de la Unión Europea']
 ];
 let index=0,paused=reduced.matches,timer,typer,startX=null,floating=false;
 const pause=document.getElementById('pausePrompts');
 slides.forEach(([src])=>{const image=new Image();image.src=src});
 // El ejemplo se escribe solo, letra a letra, dentro de la caja
 function write(text,instant){clearInterval(typer);if(floating)return;if(instant||reduced.matches){field.placeholder=text;return}let n=0;typer=setInterval(()=>{n+=1;field.placeholder=text.slice(0,n);if(n>=text.length||floating)clearInterval(typer)},32)}
 function render(first){
  const [src,prompt,label,alt]=slides[index];
  if(!first){
   if(!reduced.matches){card.querySelectorAll('.saliente').forEach(e=>e.remove());const old=photo.cloneNode();old.className='saliente';old.alt='';old.removeAttribute('fetchpriority');old.setAttribute('aria-hidden','true');photo.after(old);old.addEventListener('animationend',()=>old.remove())}
   photo.src=src;photo.alt=alt;caption.textContent=label;card.classList.remove('changing');void card.offsetWidth;card.classList.add('changing');
  }
  write(prompt,paused&&!first);
  pause.innerHTML=icon(paused?'play':'pause');pause.setAttribute('aria-label',paused?'Reanudar imágenes':'Pausar imágenes');pause.setAttribute('aria-pressed',String(paused));
 }
 function schedule(){clearInterval(timer);if(!paused)timer=setInterval(()=>{if(document.hidden||floating||ask.contains(document.activeElement)||card.contains(document.activeElement))return;index=(index+1)%slides.length;render()},6500)}
 function advance(delta){index=(index+delta+slides.length)%slides.length;render();schedule()}
 document.getElementById('previousPrompt').onclick=()=>advance(-1);document.getElementById('nextPrompt').onclick=()=>advance(1);
 pause.onclick=()=>{paused=!paused;pause.innerHTML=icon(paused?'play':'pause');pause.setAttribute('aria-label',paused?'Reanudar imágenes':'Pausar imágenes');pause.setAttribute('aria-pressed',String(paused));if(paused)write(slides[index][1],true);schedule()};
 card.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advance(e.key==='ArrowLeft'?-1:1)}});
 card.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX},{passive:true});card.addEventListener('touchend',e=>{if(startX!==null&&Math.abs(e.changedTouches[0].clientX-startX)>60)advance(e.changedTouches[0].clientX>startX?-1:1);startX=null},{passive:true});
 render(true);schedule();

 // Adjuntar y dictar desde la portada
 ask.querySelector('[data-adjuntar]').addEventListener('click',()=>{window.EspanaChat?.open();const box=document.querySelector('.chat-composer textarea');if(box&&field.value.trim()){box.value=field.value;field.value='';box.dispatchEvent(new Event('input',{bubbles:true}))}document.querySelector('.chat-attach')?.click()});
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition,mic=ask.querySelector('[data-dictar]'),notice=document.querySelector('.ask-aviso');
 if(Speech){
  mic.hidden=false;let listening=null;
  const say=text=>{notice.textContent=text;notice.hidden=!text};
  mic.addEventListener('click',()=>{
   if(listening){listening.stop();return}
   const voice=new Speech();voice.lang='es-ES';voice.interimResults=true;listening=voice;mic.classList.add('escuchando');mic.setAttribute('aria-pressed','true');mic.setAttribute('aria-label','Dejar de dictar');say('Te escuchamos. Habla con normalidad.');
   voice.onresult=e=>{field.value=[...e.results].map(r=>r[0].transcript).join('')};
   voice.onerror=e=>{listening=null;say(e.error==='not-allowed'||e.error==='service-not-allowed'?'No hay permiso para usar el micrófono. Puedes escribir la pregunta.':e.error==='aborted'?'':'No se ha oído bien. Prueba otra vez o escribe la pregunta.')};
   voice.onend=()=>{const ok=!!listening;listening=null;mic.classList.remove('escuchando');mic.setAttribute('aria-pressed','false');mic.setAttribute('aria-label','Dictar la pregunta');if(ok)say('');if(field.value)field.focus()};
   try{voice.start()}catch{voice.onend()}
  });
 }

 // La caja acompaña al bajar: entra y sale con desenfoque, como en america.gov
 let scheduled=false,leaving;
 function updateFloating(){
  scheduled=false;const next=slot.getBoundingClientRect().bottom<0;if(next===floating)return;floating=next;clearTimeout(leaving);
  if(next){clearInterval(typer);ask.classList.add('puesta','floating','floating-enter');ask.classList.remove('floating-ready');field.placeholder='Pregunta lo que necesites';document.body.append(ask);requestAnimationFrame(()=>requestAnimationFrame(()=>{ask.classList.remove('floating-enter');if(floating)ask.classList.add('floating-ready')}))}
  else{const back=()=>{ask.classList.remove('floating','floating-enter','floating-ready');slot.append(ask);write(slides[index][1],paused)};if(reduced.matches)back();else{ask.classList.remove('floating-ready');ask.classList.add('floating-enter');leaving=setTimeout(back,170)}}
 }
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

 // Animaciones al bajar. Sin JavaScript o con «reducir movimiento», todo se ve quieto y completo.
 if(!reduced.matches&&'IntersectionObserver' in window){
  const all=s=>[...document.querySelectorAll(s)];
  const mark=document.querySelector('.footer .wordmark');
  if(mark){const text=mark.textContent;mark.setAttribute('role','img');mark.setAttribute('aria-label',text);mark.replaceChildren(...[...text].map((c,i)=>{const l=document.createElement('span');l.textContent=c;l.style.setProperty('--n',i);return l}))}
  all('.gestiones>h2,.gestion,.features .visual-box,.features .copy,.proposal-intro>*,.institutions>h2,.institutions-note,.institution,.section-heading>*').forEach(e=>e.classList.add('aparece'));
  const stagger=s=>all(s).forEach(e=>e.style.setProperty('--d',`${[...e.parentElement.children].indexOf(e)%2*110}ms`));
  stagger('.gestion');stagger('.institution');all('.proposal-intro>*,.section-heading>*').forEach(e=>e.style.setProperty('--d',`${[...e.parentElement.children].indexOf(e)*70}ms`));
  document.documentElement.classList.add('anima');
  const once=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('dentro');once.unobserve(e.target)}}),{threshold:.2,rootMargin:'0px 0px -6% 0px'});
  all('.aparece,.sources,.privacy-universe,.footer .wordmark').forEach(e=>once.observe(e));

  // «Sin instalar nada»: la misma página pasa de ordenador a tableta y a móvil
  const device=document.querySelector('.device-visual');
  if(device){
   const label=device.querySelector('.mini-texto'),icons=[...device.querySelectorAll('.device-icons svg')],modes=['ordenador','tableta','movil'],texts=['renovar el DNI','pedir el paro','empadronarme'];
   let step=-1,clock,typing;
   const type=t=>{clearInterval(typing);let n=0;typing=setInterval(()=>{n+=1;label.textContent=t.slice(0,n);if(n>=t.length)clearInterval(typing)},45)};
   const show=m=>{device.dataset.modo=modes[m];icons.forEach((s,i)=>s.classList.toggle('activo',i===m));type(texts[m])};
   const stop=()=>{clearInterval(clock);clock=0};
   new IntersectionObserver(([e])=>{if(!e.isIntersecting){stop();step=-1;return}if(clock)return;const next=()=>{step+=1;show(step%3);if(step>=6)stop()};clock=setInterval(next,2300);next()},{threshold:.5}).observe(device);
  }

  // Piezas ligadas al scroll: la foto se abre y las tarjetas de «Todo conectado» se juntan
  const collage=document.querySelector('.service-collage');let asked=false;
  const unit=v=>Math.max(0,Math.min(1,v));
  function track(){asked=false;const h=innerHeight,c=card.getBoundingClientRect();card.style.setProperty('--abre',unit((h-c.top)/(h*.62)).toFixed(3));if(collage){const g=collage.getBoundingClientRect();collage.style.setProperty('--junta',unit((h*1.02-g.top)/(h*.6)).toFixed(3))}}
  const request=()=>{if(!asked){asked=true;requestAnimationFrame(track)}};
  addEventListener('scroll',request,{passive:true});addEventListener('resize',request);track();

  // Pasaporte y DNI se inclinan hacia el puntero
  if(matchMedia('(hover:hover) and (pointer:fine)').matches)[['.passport-cover','.service-collage'],['.dni','.g-dni']].forEach(([piece,area])=>{
   const p=document.querySelector(piece),z=document.querySelector(area);if(!p||!z)return;
   z.addEventListener('pointermove',e=>{const r=p.getBoundingClientRect();p.style.setProperty('--gy',`${(unit((e.clientX-r.left+r.width)/(r.width*3))*24-12).toFixed(1)}deg`);p.style.setProperty('--gx',`${(12-unit((e.clientY-r.top+r.height)/(r.height*3))*24).toFixed(1)}deg`)});
   z.addEventListener('pointerleave',()=>{p.style.removeProperty('--gx');p.style.removeProperty('--gy')});
  });
 }
})();
