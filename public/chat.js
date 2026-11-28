(()=>{
 const view=document.getElementById('chatView'),list=view.querySelector('.chat-messages'),scroll=view.querySelector('.chat-scroll'),form=view.querySelector('form'),input=form.querySelector('textarea'),send=form.querySelector('button'),status=view.querySelector('.chat-status'),welcome=view.querySelector('.chat-welcome');
 let transport=null,controller=null,history=[],run=0;
 let followOutput=true;scroll.addEventListener('scroll',()=>{followOutput=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<140;},{passive:true});
 const EXTERNAL_ICON='<svg class="chat-ext" aria-hidden="true" viewBox="0 0 24 24" width="12" height="12"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M8 16 18 6m0 0h-6m6 0v6"/></svg>';

 function bottom(){if(followOutput)scroll.scrollTo({top:scroll.scrollHeight,behavior:'instant'})}
 function escapeHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
 function normalizeHref(href){
  let raw=String(href||'').trim().replace(/[.,;:!?)]+$/,'');
  if(!raw)return '';
  if(/^\/(?!\/)/.test(raw)||raw.startsWith('#')||raw.startsWith('?'))return raw;
  if(/^www\./i.test(raw))raw='https://'+raw;
  return raw;
 }
 function safeHref(href){
  try{
   const url=new URL(normalizeHref(href),location.href);
   if(url.origin===location.origin)return url.href;
   if(url.protocol==='https:'||url.protocol==='http:')return url.href;
  }catch{}
  return null;
 }
 const SEDE_GENERIC='assets/logos-gub/sede-generica.svg';
 // Hosts cuyo favicon externo falla (DDG/gstatic 404): siempre local.
 const LOCAL_FAVICONS={
  'aytosalamanca.gob.es':'assets/logos-gub/ayuntamiento-salamanca.png',
  'www.aytosalamanca.gob.es':'assets/logos-gub/ayuntamiento-salamanca.png',
  'sede.diputaciondesalamanca.gob.es':'assets/logos-gub/ayuntamiento-salamanca.png',
  'diputaciondesalamanca.gob.es':'assets/logos-gub/ayuntamiento-salamanca.png',
  'oager.com':'assets/logos-gub/ayuntamiento-salamanca.png',
  'www.oager.com':'assets/logos-gub/ayuntamiento-salamanca.png',
  'oager.net':'assets/logos-gub/ayuntamiento-salamanca.png',
  'seu.tarragona.cat':SEDE_GENERIC,
  'www.seu.tarragona.cat':SEDE_GENERIC,
  'tarragona.cat':SEDE_GENERIC,
  'seuelectronica.dipta.cat':SEDE_GENERIC,
  'dipta.cat':SEDE_GENERIC,
  'seuelectronica.ajuntament.barcelona.cat':SEDE_GENERIC,
  'ajuntament.barcelona.cat':SEDE_GENERIC,
  'barcelona.cat':'assets/logos-gub/icon-age.png',
  'www.barcelona.cat':'assets/logos-gub/icon-age.png',
  'sede.madrid.es':SEDE_GENERIC,
  'madrid.es':SEDE_GENERIC,
  'bilbao.eus':SEDE_GENERIC,
  'www.bilbao.eus':SEDE_GENERIC,
  'sede.agenciatributaria.gob.es':'assets/logos-gub/AEAT.webp',
  'agenciatributaria.gob.es':'assets/logos-gub/AEAT.webp',
  'sede.dgt.gob.es':'assets/logos-gub/DGT.png',
  'dgt.es':'assets/logos-gub/DGT.png',
  'sede.sepe.gob.es':'assets/logos-gub/icon-SEPE.jpg',
  'sepe.es':'assets/logos-gub/icon-SEPE.jpg',
  'seg-social.es':'assets/logos-gub/TGSS.png',
  'www.seg-social.es':'assets/logos-gub/TGSS.png',
  'sede.seg-social.gob.es':'assets/logos-gub/TGSS.png',
  'reforma-digital.es':'assets/reforma-digital.svg'
 };
 function lookupLocalFavicon(hostname){
  const full=String(hostname||'').toLowerCase();
  const host=full.replace(/^www\./,'');
  if(LOCAL_FAVICONS[full])return LOCAL_FAVICONS[full];
  if(LOCAL_FAVICONS[host])return LOCAL_FAVICONS[host];
  for(const [key,path] of Object.entries(LOCAL_FAVICONS)){
   const bare=key.replace(/^www\./,'');
   if(host===bare||host.endsWith('.'+bare))return path;
  }
  // Sedes .gob.es / .cat / .eus sin mapa: icono local (evita 404 de DDG).
  if(/\.(gob\.es|cat|eus|spain\.gov)$/i.test(host)||/^(sede|seu|seuelectronica)\./i.test(host))return SEDE_GENERIC;
  return null;
 }
 function resolveIcon(href){
  try{
   const url=new URL(href,location.href);
   if(url.origin===location.origin){
    if(/\.(svg|png|jpe?g|webp|ico)(\?|$)/i.test(url.pathname))return url.href;
    return new URL('favicon.svg',location.href).href;
   }
   const mapped=lookupLocalFavicon(url.hostname);
   if(mapped)return new URL(mapped,location.href).href;
   if(/reforma-digital\.es$/i.test(url.hostname))return new URL('assets/reforma-digital.svg',location.href).href;
   // Solo DDG para el resto; onerror cae a favicon.svg sin reintentos.
   return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(url.hostname.replace(/^www\./i,'').toLowerCase())}.ico`;
  }catch{return new URL('favicon.svg',location.href).href}
 }
 function linkHtml(href,label){
  const safe=safeHref(href);if(!safe)return escapeHtml(label||href);
  const external=!safe.startsWith(location.origin);
  const text=escapeHtml(label||href);
  if(external)return `<a class="chat-link" href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${text}${EXTERNAL_ICON}</a>`;
  return `<a class="chat-link chat-link-internal" href="${escapeHtml(safe)}">${text}</a>`;
 }
 function inlineFormat(text){
  let s=escapeHtml(String(text).replace(/\[\[(\d+)\]\]\(/g,'[$1]('));
  // Enlaces markdown completos (https, http, www. o rutas relativas).
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|www\.[^)\s]+|\/?[^)\s]+)\)/gi,(_,label,href)=>linkHtml(href,label));
  // Enlaces markdown truncados sin cierre: [texto](www.ejemplo...
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)<]+|www\.[^\s)<]+)(?=$|[\s<])/gi,(_,label,href)=>linkHtml(href,label));
  s=s.replace(/(^|[\s(])(https:\/\/[^\s<]+)(?=$|[\s).,;!?])/g,(_,pre,url)=>pre+linkHtml(url,url.replace(/^https:\/\//,'').slice(0,48)+(url.length>48?'…':'')));
  s=s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  s=s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g,'$1<em>$2</em>');
  return s;
 }
 function renderMarkdown(md){
  const lines=String(md||'').replace(/\r\n/g,'\n').split('\n');
  const out=[];let list=null;
  const flush=()=>{if(!list)return;out.push(`<${list.tag}>${list.items.join('')}</${list.tag}>`);list=null};
  for(const raw of lines){
   const line=raw.trimEnd();
   if(!line.trim()){flush();continue}
   const heading=line.match(/^(#{1,3})\s+(.+)$/);
   if(heading){flush();const level=heading[1].length;out.push(`<h${level+1}>${inlineFormat(heading[2].trim())}</h${level+1}>`);continue}
   const ol=line.match(/^\d+\.\s+(.+)$/);
   if(ol){if(!list||list.tag!=='ol'){flush();list={tag:'ol',items:[]}}list.items.push(`<li>${inlineFormat(ol[1])}</li>`);continue}
   const ul=line.match(/^[-•*]\s+(.+)$/);
   if(ul){if(!list||list.tag!=='ul'){flush();list={tag:'ul',items:[]}}list.items.push(`<li>${inlineFormat(ul[1])}</li>`);continue}
   flush();
   out.push(`<p>${inlineFormat(line.trim())}</p>`);
  }
  flush();
  return out.join('')||'<p></p>';
 }
 function faviconStack(urls){
  const wrap=document.createElement('div');
  wrap.className='chat-favicons';
  const seen=new Set();
  const fallback=new URL('favicon.svg',location.href).href;
  for(const href of urls||[]){
   const src=resolveIcon(href);
   if(!src||seen.has(src))continue;
   seen.add(src);
   if(seen.size>5)break;
   const img=document.createElement('img');
   img.src=src;img.alt='';img.width=22;img.height=22;img.loading='lazy';img.decoding='async';
   img.referrerPolicy='no-referrer';
   img.onerror=()=>{
    if(img.dataset.fallback==='1'){img.remove();return}
    img.dataset.fallback='1';
    img.src=fallback;
   };
   wrap.append(img);
  }
  const pulse=document.createElement('span');
  pulse.className='chat-favicon-pulse';
  pulse.setAttribute('aria-hidden','true');
  wrap.append(pulse);
  return wrap;
 }
 function safeLogo(logo){
  try{const url=new URL(logo,location.href);if(url.origin===location.origin)return url.href}catch{}
  return null;
 }
 function provisionalSedeLogos(text){
  const q=(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const logos=[];
  if(/\bsalamanca\b/.test(q)||/\boager\b/.test(q))logos.push('https://www.aytosalamanca.gob.es');
  if(/\boager\b/.test(q)||(/\bsalamanca\b/.test(q)&&/\b(ibi|plusvalia|recaudacion|impuesto|tributo)\b/.test(q)))logos.push('https://www.oager.com/');
  if(/\bbarcelona\b/.test(q))logos.push('https://www.barcelona.cat','https://seuelectronica.ajuntament.barcelona.cat');
  if(/\bmadrid\b/.test(q))logos.push('https://sede.madrid.es');
  if(/\btarragona\b/.test(q))logos.push('https://seu.tarragona.cat');
  if(/\baeat\b/.test(q))logos.push('https://sede.agenciatributaria.gob.es');
  if(/\bdgt\b|\btrafico\b/.test(q))logos.push('https://sede.dgt.gob.es');
  if(/\bsepe\b/.test(q))logos.push('https://sede.sepe.gob.es');
  return logos;
 }
 function provisionalIntent(text){
  const q=(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(/\b(renfe|ave|cercanias|retraso)/.test(q))return 'Voy a consultar los datos públicos de Renfe y retrasos.';
  if(/\boager\b/.test(q)||(/\bsalamanca\b/.test(q)&&/\b(ibi|plusvalia|recaudacion|impuesto|tributo)\b/.test(q)))return 'Voy a consultar OAGER y la recaudación municipal de Salamanca.';
  if(/\b(sede|sedes|aeat|dgt|sepe|catastro|ayuntamiento|salamanca|barcelona|madrid|tarragona)\b/.test(q)&&/\b(tramite|sede|catalogo|portal|empadron)\b/.test(q))return 'Voy a consultar sedes y portales del inventario público.';
  if(/\b(epadron|padron|empadron|domicilio|mudanz)/.test(q))return 'Voy a consultar la propuesta de ePadrón y las fuentes oficiales del padrón.';
  if(/\b(casa\s?47|vpo|vivienda)/.test(q))return 'Voy a consultar la propuesta de CASA47 en el programa de España.es.';
  if(/\b(carpeta|enacion)/.test(q))return 'Voy a consultar la propuesta de Mi Carpeta Ciudadana.';
  if(/\b(pvpc|precio de la luz|electricidad)/.test(q))return 'Voy a consultar el precio de la luz (PVPC) en datos públicos.';
  if(/\b(reforma digital|boe|ine|trafico|subvenci)/.test(q))return 'Voy a consultar datos públicos de Reforma Digital.';
  if(/\bsimulador\b/.test(q))return 'Voy a preparar la guía de demostración del empadronamiento en Salamanca.';
  return 'Voy a consultar el programa de España.es y las fuentes públicas disponibles.';
 }
 function waitingMessage(intent,logos){
  welcome.hidden=true;
  const article=document.createElement('article');
  article.className='chat-message assistant chat-wait';
  article.setAttribute('aria-label','España.es está pensando');
  const intentEl=document.createElement('p');
  intentEl.className='chat-intent';
  intentEl.textContent=intent;
  const think=document.createElement('div');
  think.className='chat-thinking';
  think.innerHTML='<span class="chat-thinking-dots" aria-hidden="true"><i></i><i></i><i></i></span><p class="chat-thinking-label">Pensando…</p>';
  const row=document.createElement('div');
  row.className='chat-preparing';
  row.append(faviconStack(logos&&logos.length?logos:['favicon.svg']));
  // Una sola línea de estado (thinking). Los favicons van sin texto duplicado.
  article.append(intentEl,think,row);
  list.append(article);
  bottom();
  return article;
 }
 function setWaiting(article,{intent,text,logos,thinking}={}){
  if(intent){const el=article.querySelector('.chat-intent');if(el)el.textContent=intent}
  const label=thinking||text;
  if(label){
   const el=article.querySelector('.chat-thinking-label');
   if(el)el.textContent=label;
  }
  if(logos?.length){
   const row=article.querySelector('.chat-preparing');
   const old=row?.querySelector('.chat-favicons');
   if(row&&old){const next=faviconStack(logos);next.querySelector('.chat-favicon-pulse')||next;row.replaceChild(next,old)}
  }
 }
 function message(role,text){
  welcome.hidden=true;
  const article=document.createElement('article');
  article.className='chat-message '+role;
  article.setAttribute('aria-label',role==='user'?'Tu pregunta':'España.es');
  if(role==='user'){
   const p=document.createElement('p');p.textContent=text;article.append(p);
  }else{
   const body=document.createElement('div');
   body.className='chat-body';
   body.innerHTML=renderMarkdown(text||'');
   article.append(body);
  }
  list.append(article);bottom();return article;
 }
 function setAssistantText(article,md){
  let body=article.querySelector('.chat-body');
  if(!body){body=document.createElement('div');body.className='chat-body';article.prepend(body)}
  // Quita bloques «Fuentes leídas» del modelo: las fuentes van en el panel estructurado.
  const cleaned=String(md||'').replace(/(?:^|\n)#{0,3}\s*Fuentes(?:\s+le[ií]das)?\s*:?\s*\n(?:[-*•].*\n?)+/gi,'\n');
  body.innerHTML=renderMarkdown(cleaned);
  body.querySelectorAll('a.chat-link-internal').forEach(a=>a.addEventListener('click',()=>view.close()));
 }
 function softNotice(article,text){
  if(!article||!text)return;
  let note=article.querySelector('.chat-notice');
  if(!note){
   note=document.createElement('p');
   note.className='chat-notice';
   note.setAttribute('role','status');
   const footer=article.querySelector('.chat-footer');
   if(footer)article.insertBefore(note,footer);else article.append(note);
  }
  note.textContent=text;
 }
 function cacheHint(article,age){
  if(!article)return;
  let hint=article.querySelector('.chat-cache-hint');
  if(!hint){
   hint=document.createElement('p');
   hint.className='chat-cache-hint';
   hint.setAttribute('role','status');
   const footer=article.querySelector('.chat-footer');
   if(footer)article.insertBefore(hint,footer);else article.append(hint);
  }
  hint.textContent=age?`Respuesta reciente · ${age}`:'Respuesta reciente';
 }
 function plainText(article){
  const body=article.querySelector('.chat-body');
  return body?body.innerText:article.textContent||'';
 }
 function mergeSources(...groups){
  const unique=new Map();
  for(const source of groups.flat()){
   if(!source||typeof source.url!=='string')continue;
   try{
    const url=new URL(source.url,location.href);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password)continue;
    url.hash='';
    const previous=unique.get(url.href);
    const title=typeof source.title==='string'&&source.title.trim()&&!/^\d+$/.test(source.title.trim())?source.title.trim():previous?.title||url.hostname;
    unique.set(url.href,{...previous,...source,url:url.href,title});
   }catch{}
  }
  return [...unique.values()];
 }
 function sourcesPill(article,sources){
  sources=mergeSources(sources);
  if(!sources.length)return;
  let footer=article.querySelector('.chat-footer');
  if(!footer){footer=document.createElement('div');footer.className='chat-footer';article.append(footer)}
  const oldPanel=article.querySelector('.chat-sources-panel');
  const expanded=oldPanel?!oldPanel.hidden:true;
  const panelId=oldPanel?.id||'chat-sources-'+crypto.randomUUID();
  footer.querySelector('.chat-sources-pill')?.remove();
  oldPanel?.remove();
  const pill=document.createElement('button');
  pill.type='button';pill.className='chat-sources-pill';
  pill.setAttribute('aria-expanded',String(expanded));pill.setAttribute('aria-controls',panelId);
  const stack=faviconStack(sources.map(s=>s.url));
  stack.querySelector('.chat-favicon-pulse')?.remove();
  const label=document.createElement('span');label.textContent='Fuentes · '+sources.length;
  pill.append(stack,label);
  const panel=document.createElement('div');
  panel.id=panelId;panel.className='chat-sources-panel';panel.hidden=!expanded;
  panel.setAttribute('role','region');panel.setAttribute('aria-label','Fuentes de esta respuesta');
  for(const source of sources){
   const url=new URL(source.url),internal=url.origin===location.origin;
   const a=document.createElement('a');a.className='chat-source-item';
   const img=document.createElement('img');img.src=resolveIcon(url.href)||'favicon.svg';img.alt='';img.width=16;img.height=16;img.referrerPolicy='no-referrer';
   img.onerror=()=>{if(img.dataset.fallback==='1'){img.remove();return}img.dataset.fallback='1';img.src='favicon.svg'};
   const text=document.createElement('span');text.className='chat-source-text';
   const title=document.createElement('span');title.textContent=source.title;
   const domain=document.createElement('small');domain.textContent=url.hostname+(source.origin==='web'?' · Búsqueda de Grok':'');
   text.append(title,domain);a.append(img,text);a.href=url.href;
   if(internal)a.addEventListener('click',()=>view.close());
   else{a.target='_blank';a.rel='noopener noreferrer';a.insertAdjacentHTML('beforeend',EXTERNAL_ICON)}
   panel.append(a);
  }
  pill.onclick=()=>{const open=panel.hidden;panel.hidden=!open;pill.setAttribute('aria-expanded',String(open))};
  footer.prepend(pill);article.append(panel);
 }
 function lastUserQuestion(){
  for(let i=history.length-1;i>=0;i--)if(history[i].role==='user')return String(history[i].content||'');
  return '';
 }
 function reportAnswer(article,{preferProblem=false}={}){
  const bot=plainText(article).slice(0,8000);
  const user=lastUserQuestion().slice(0,6000);
  window.EspanaUI.openFeedback({
   category:preferProblem?'problem':'answer',
   context:{user_message:user,bot_response:bot}
  });
 }
 function tools(article){
  let footer=article.querySelector('.chat-footer');
  if(!footer){footer=document.createElement('div');footer.className='chat-footer';article.append(footer)}
  if(footer.querySelector('.chat-tools'))return;
  const bar=document.createElement('div');
  bar.className='chat-tools';
  const text=()=>plainText(article);
  for(const [key,label] of [['thumb-up','Me gusta'],['thumb-down','No me gusta'],['copy','Copiar respuesta'],['download','Descargar respuesta']]){
   const b=document.createElement('button');
   b.type='button';b.setAttribute('aria-label',label);b.title=label;b.innerHTML=icon(key);
   b.onclick=async()=>{
    if(key==='copy'){
     try{await navigator.clipboard.writeText(text());status.textContent='Respuesta copiada.';b.innerHTML=icon('check');setTimeout(()=>b.innerHTML=icon('copy'),1600)}
     catch{status.textContent='No se pudo copiar. Puedes seleccionar el texto.'}
    }else if(key==='download'){
     const blob=new Blob([text()],{type:'text/plain;charset=utf-8'});
     const a=document.createElement('a');
     a.href=URL.createObjectURL(blob);a.download='espana-es-respuesta.txt';a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),1500);
     status.textContent='Respuesta descargada.';
    }else reportAnswer(article,{preferProblem:key==='thumb-down'});
   };
   bar.append(b);
  }
  const report=document.createElement('button');
  report.type='button';
  report.className='chat-report';
  report.textContent='Reportar error';
  report.title='Enviar esta respuesta a revisión';
  report.setAttribute('aria-label','Reportar error en esta respuesta');
  report.onclick=()=>reportAnswer(article,{preferProblem:true});
  bar.append(report);
  footer.append(bar);
 }
 function busy(value){send.disabled=!value&&!input.value.trim();send.innerHTML=value?icon('close'):icon('send');send.setAttribute('aria-label',value?'Detener respuesta':'Enviar pregunta');list.setAttribute('aria-busy',String(value))}

 async function ask(text){
  text=text.trim().slice(0,6000);if(!text)return;
  if(controller)controller.abort();
  const ownRun=++run;controller=new AbortController();const signal=controller.signal;
  followOutput=true;message('user',text);
  history.push({role:'user',content:text});history=history.slice(-20);
  input.value='';input.style.height='';busy(true);
  const focusText=[...history.filter(m=>m.role==='user').slice(-4).map(m=>m.content),text].filter(Boolean).join(' ');
  const provisionalLogos=provisionalSedeLogos(focusText);
  const waiting=waitingMessage(
   provisionalIntent(focusText),
   provisionalLogos.length?provisionalLogos:['favicon.svg']
  );
  const slowTimer=setTimeout(()=>{
   if(waiting.isConnected)setWaiting(waiting,{thinking:'Sigo buscando en fuentes oficiales… Esto puede tardar'});
  },2800);
  const slowerTimer=setTimeout(()=>{
   if(waiting.isConnected)setWaiting(waiting,{thinking:'La búsqueda sigue en curso…'});
  },12000);
   let answer=null,identity=null,reforma=null,buffer='',pendingSources=null,fromCache=null;
   try{
   if(!transport)throw Error('El buscador no está disponible en este momento. Vuelve a intentarlo.');
   for await(const event of transport({messages:history.map(x=>({...x})),signal})){
    if(signal.aborted)throw new DOMException('Cancelado','AbortError');
    if(event.type==='cache'){
     fromCache={age:String(event.age||''),from:event.from};
     setWaiting(waiting,{thinking:'Respuesta reciente reutilizada…'});
    }else if(event.type==='intent'){
     setWaiting(waiting,{intent:String(event.text||''),thinking:'Orientando la consulta…'});
    }else if(event.type==='thinking'){
     setWaiting(waiting,{thinking:String(event.text||'Pensando…')});
    }else if(event.type==='identity'){
     const logo=safeLogo(event.logo);
     if(logo){identity={name:String(event.name),logo};setWaiting(waiting,{logos:[logo]})}
    }else if(event.type==='reforma'){
     const logo=safeLogo(event.logo);
     if(logo){reforma={name:String(event.name||'Reforma Digital'),logo};setWaiting(waiting,{logos:[logo],thinking:event.status||'Consultando datos públicos…'})}
    }else if(event.type==='status'){
     setWaiting(waiting,{thinking:event.text,logos:event.logos});
    }else if(event.type==='delta'){
     if(!answer){
      waiting.remove();
      answer=message('assistant','');
      if(reforma)answer.classList.add('chat-from-reforma');
      if(fromCache){answer.classList.add('chat-from-cache');cacheHint(answer,fromCache.age)}
     }
     buffer+=event.text;
     setAssistantText(answer,buffer);
     bottom();
    }else if(event.type==='notice'){
     // La etiqueta de caché va en .chat-cache-hint; no duplicar con .chat-notice.
     if(fromCache&&/cach[eé]/i.test(String(event.text||'')))continue;
     if(answer)softNotice(answer,String(event.text||''));
     else status.textContent=String(event.text||'');
    }else if(event.type==='sources'){
     pendingSources=mergeSources(pendingSources||[],event.sources||[]);
     if(answer){
      let hasReforma=!!reforma;
      for(const source of pendingSources){
       try{const url=new URL(source.url,location.href);if(/reforma-digital\.es$/i.test(url.hostname)||url.hostname.endsWith('.reforma-digital.es'))hasReforma=true}catch{}
      }
      if(hasReforma){answer.classList.add('chat-from-reforma');if(!reforma){const logo=safeLogo('assets/reforma-digital.svg');if(logo)reforma={name:'Reforma Digital',logo}}}
      sourcesPill(answer,pendingSources);
     }
    }
   }
   if(!answer)throw Error('No hemos recibido contenido. Vuelve a intentarlo.');
   if(answer){
    history.push({role:'assistant',content:buffer});
    if(pendingSources?.length)sourcesPill(answer,pendingSources);
    tools(answer);
   }
  }catch(err){
   if(ownRun!==run)return;
   if(err.name==='AbortError'){status.textContent='Respuesta detenida.';if(answer){if(pendingSources?.length)sourcesPill(answer,pendingSources);tools(answer)}}
   else if(answer){
    softNotice(answer,err.message||'La respuesta puede estar incompleta. Vuelve a intentarlo.');
    if(pendingSources?.length)sourcesPill(answer,pendingSources);
    tools(answer);
    if(buffer)history.push({role:'assistant',content:buffer});
   }else{
    const fail=message('assistant',err.message||'No se ha podido obtener la respuesta. Vuelve a intentarlo.');
    fail.classList.add('chat-message-error');
   }
  }finally{
   clearTimeout(slowTimer);clearTimeout(slowerTimer);
   waiting.remove();
   if(ownRun===run){controller=null;busy(false);if(view.open)input.focus();bottom()}
  }
 }

 function open(text){if(!view.open)view.showModal();window.EspanaUI.lock();if(text)ask(text);else input.focus()}
 document.querySelectorAll('.demo-form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const i=f.querySelector('input');if(i.value.trim()){open(i.value);i.value=''}else i.focus()}));
 form.addEventListener('submit',e=>{e.preventDefault();if(controller)controller.abort();else ask(input.value)});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!controller)ask(input.value)}});
 input.addEventListener('input',()=>{if(!controller)send.disabled=!input.value.trim();input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px'});
 view.querySelector('[data-chat-home]').onclick=e=>{e.preventDefault();view.close()};
 view.querySelector('.chat-close').onclick=()=>view.close();
 view.addEventListener('close',()=>{controller?.abort();window.EspanaUI.lock()});
 function reset(){++run;controller?.abort();controller=null;history=[];list.replaceChildren();welcome.hidden=false;input.value='';input.style.height='';busy(false);status.textContent='Nueva conversación.';input.focus()}
 view.querySelector('.chat-reset').onclick=reset;busy(false);
 window.EspanaChat=Object.freeze({open,setTransport(fn){if(typeof fn!=='function'&&fn!==null)throw new TypeError('Transporte no válido');transport=fn},reset});
})();
