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

 // Huella: la recorre una luz, se convierte en un tic verde y al rato vuelve
 const fingerprint=document.querySelector('.fingerprint');
 if(fingerprint){
  const beam=document.createElement('span');beam.className='scan-beam';beam.setAttribute('aria-hidden','true');
  const mark=document.createElement('span');mark.className='check-mark';mark.setAttribute('aria-hidden','true');mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path pathLength="1" d="m4.5 12.8 5 5L19.5 6.6"/></svg>';
  fingerprint.append(beam,mark);
  let busy=false;
  const scan=()=>{
   if(busy)return;busy=true;fingerprint.classList.add('is-scanning');
   setTimeout(()=>{fingerprint.classList.remove('is-scanning');fingerprint.classList.add('is-checked')},reduced.matches?0:550);
   setTimeout(()=>{fingerprint.classList.remove('is-checked');setTimeout(()=>{busy=false},450)},3000);
  };
  fingerprint.addEventListener('click',scan);
  fingerprint.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!reduced.matches)scan()});
 }

 // Logos: cambian uno detrás de otro, solos o al pulsar
 const sealButton=document.querySelector('.seals-inline');
 if(sealButton){
  const sealSources=['agencia-tributaria.webp','TGSS.png','DGT.png','INSS.png','clave.png','CATASTRO.png','carpeta-ciudadana.png','icon-SEPE.jpg','icon-age.png'].map(n=>'assets/logos-gub/'+n);
  const places=[...sealButton.querySelectorAll('span')];let sealIndex=0,sealTimer;
  sealSources.forEach(src=>{const image=new Image();image.src=src});
  const cycleSeals=()=>{
   sealIndex=(sealIndex+3)%sealSources.length;
   places.forEach((place,i)=>{
    const old=place.querySelector('img:last-child'),next=new Image();next.alt='';next.src=sealSources[(sealIndex+i)%sealSources.length];
    if(reduced.matches){place.replaceChildren(next);return}
    place.append(next);const time={duration:240,delay:i*110,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'};
    old.animate([{opacity:1},{opacity:0}],time);
    next.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],time).finished.then(()=>{while(place.firstChild!==next)place.firstChild.remove()},()=>{});
   });
  };
  const startSeals=()=>{clearInterval(sealTimer);if(!reduced.matches)sealTimer=setInterval(()=>{const r=sealButton.getBoundingClientRect();if(!document.hidden&&r.bottom>0&&r.top<innerHeight)cycleSeals()},3200)};
  sealButton.addEventListener('click',()=>{cycleSeals();startSeals()});startSeals();reduced.addEventListener('change',startSeals);
 }

 // Frase: las palabras aparecen en orden de lectura cuando llega, y se recogen si se vuelve a subir
 const statementText=document.querySelector('.statement-text');
 if(statementText&&!reduced.matches){
  const words=[];
  [...statementText.childNodes].forEach(node=>{
   if(node.nodeType===1){const chip=document.createElement('span');chip.className='word chip';node.replaceWith(chip);chip.append(node);words.push(chip);return}
   if(node.nodeType!==3||!node.textContent.trim())return;
   const parts=document.createDocumentFragment();
   node.textContent.split(/([ \n\t]+)/).forEach(part=>{if(!part)return;if(!part.trim()){parts.append(part);return}const span=document.createElement('span');span.className='word';span.textContent=part;parts.append(span);words.push(span)});
   node.replaceWith(parts);
  });
  const ridges=[...(fingerprint?.querySelectorAll(':scope>svg path')||[])],clamp=v=>Math.max(0,Math.min(1,v)),quint=v=>1-(1-v)**5,SPAN=.3,TIME=1800;
  let value=0,target=0,from=0,start=0,frame=0;
  const paint=()=>{
   words.forEach((word,i)=>{
    const at=i/(words.length-1)*(1-SPAN),v=clamp((value-at)/SPAN),chip=word.classList.contains('chip');
    word.style.opacity=v;word.style.transform=v===1?'none':chip?`scale(${.95+.05*v})`:`translateY(${8-8*v}px) scale(${.95+.05*v})`;
    word.style.filter=v===1||chip?'none':`blur(${6-6*v}px)`;
    if(word.firstElementChild===sealButton)sealButton.style.setProperty('--abre',clamp((value-at)/(1-at)));
   });
   ridges.forEach((ridge,i)=>{ridge.style.opacity=clamp((value-.72)/.28*ridges.length-i)});
  };
  const step=now=>{const t=clamp((now-start)/Math.max(1,Math.abs(target-from)*TIME));value=t===1?target:from+(target-from)*quint(t);paint();frame=t<1?requestAnimationFrame(step):0};
  const check=()=>{
   const next=statementText.getBoundingClientRect().top<innerHeight*(innerWidth<768?.95:.8)?1:0;
   if(next===target)return;target=next;from=value;start=performance.now();cancelAnimationFrame(frame);frame=requestAnimationFrame(step);
  };
  paint();check();addEventListener('scroll',check,{passive:true});addEventListener('resize',check);
 }

 // Cabecera: se esconde al bajar y vuelve al subir
 const header=document.querySelector('.home-header');
 if(header){
  const rest=header.offsetTop;let last=scrollY,fixed=false;
  const place=()=>{
   const y=Math.max(0,scrollY),moved=y-last;
   if(fixed&&y<=rest){fixed=false;header.classList.remove('fija','a-la-vista')}
   else if(!fixed&&y>rest+header.offsetHeight+20){fixed=true;header.classList.add('fija');last=y;return}
   if(Math.abs(moved)<6)return;last=y;if(fixed)header.classList.toggle('a-la-vista',moved<0||header.contains(document.activeElement)&&header.matches(':focus-within:has(:focus-visible)'));
  };
  addEventListener('scroll',place,{passive:true});place();
  header.addEventListener('focusin',()=>{if(fixed)header.classList.add('a-la-vista')});
 }

 // Animaciones al bajar. Sin JavaScript o con «reducir movimiento», todo se ve quieto y completo.
 if(!reduced.matches&&'IntersectionObserver' in window){
  const all=s=>[...document.querySelectorAll(s)];
  all('.gestiones>h2,.gestion,.features .visual-box,.features .copy,.proposal-intro>*,.institutions>h2,.institutions-note,.institution,.section-heading>*').forEach(e=>e.classList.add('aparece'));
  const stagger=s=>all(s).forEach(e=>e.style.setProperty('--d',`${[...e.parentElement.children].indexOf(e)%2*110}ms`));
  stagger('.gestion');stagger('.institution');all('.proposal-intro>*,.section-heading>*').forEach(e=>e.style.setProperty('--d',`${[...e.parentElement.children].indexOf(e)*70}ms`));
  document.documentElement.classList.add('anima');
  const once=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('dentro');once.unobserve(e.target)}}),{threshold:.2,rootMargin:'0px 0px -6% 0px'});
  all('.aparece,.sources,.privacy-universe,.turno').forEach(e=>once.observe(e));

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
