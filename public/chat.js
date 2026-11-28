(()=>{
 const view=document.getElementById('chatView'),list=view.querySelector('.chat-messages'),scroll=view.querySelector('.chat-scroll'),form=view.querySelector('form'),input=form.querySelector('textarea'),send=form.querySelector('button'),status=view.querySelector('.chat-status'),welcome=view.querySelector('.chat-welcome');
 let transport=null,controller=null,history=[],run=0;
 function bottom(){scroll.scrollTo({top:scroll.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
 function message(role,text){welcome.hidden=true;const article=document.createElement('article');article.className='chat-message '+role;article.setAttribute('aria-label',role==='user'?'Tu pregunta':'España.es');const p=document.createElement('p');p.textContent=text;article.append(p);list.append(article);bottom();return article}
 function waitingMessage(text){
  welcome.hidden=true;
  const article=document.createElement('article');
  article.className='chat-message assistant chat-wait';
  article.setAttribute('aria-label','España.es');
  const row=document.createElement('div');
  row.className='chat-preparing';
  row.innerHTML=icon('refresh');
  const p=document.createElement('p');
  p.textContent=text;
  row.append(p);
  article.append(row);
  list.append(article);
  bottom();
  return article;
 }
 function setWaitingText(article,text){
  const p=article.querySelector('.chat-preparing p')||article.querySelector('p');
  if(p)p.textContent=text;
 }
 function safeLogo(logo){
  try{const url=new URL(logo,location.href);if(url.origin===location.origin)return url.href}catch{}
  return null;
 }
 function addIdentity(article,identity){
  if(!identity||article.querySelector('.chat-organism'))return;
  const header=document.createElement('div');
  header.className='chat-organism';
  const image=document.createElement('img');
  image.src=identity.logo;image.alt=identity.name;image.width=44;image.height=44;
  const name=document.createElement('strong');
  name.textContent=identity.name;
  header.append(image,name);
  article.prepend(header);
 }
 function markReforma(article,reforma){
  if(!reforma||article.querySelector('.chat-reforma-mark'))return;
  article.classList.add('chat-from-reforma');
  if(article.querySelector('.chat-organism')){
   const mark=document.createElement('div');
   mark.className='chat-reforma-mark';
   const image=document.createElement('img');
   image.src=reforma.logo;image.alt='';image.width=22;image.height=29;
   const label=document.createElement('span');
   label.textContent='Datos de Reforma Digital';
   mark.append(image,label);
   const body=article.querySelector('p');
   if(body)article.insertBefore(mark,body);else article.prepend(mark);
  }else{
   addIdentity(article,{name:reforma.name||'Reforma Digital',logo:reforma.logo});
  }
 }
 function tools(article){const bar=document.createElement('div');bar.className='chat-tools';for(const [key,label] of [['thumb-up','Comentar esta respuesta'],['thumb-down','Informar de un problema'],['copy','Copiar respuesta']]){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.title=label;b.innerHTML=icon(key);b.onclick=async()=>{if(key==='copy'){try{await navigator.clipboard.writeText(article.querySelector('p').textContent);status.textContent='Respuesta copiada.';b.innerHTML=icon('check');setTimeout(()=>b.innerHTML=icon('copy'),1600)}catch{status.textContent='No se pudo copiar. Puedes seleccionar el texto.'}}else window.EspanaUI.openFeedback('answer')};bar.append(b)}article.append(bar)}
 function busy(value){send.disabled=!value&&!input.value.trim();send.innerHTML=value?icon('close'):icon('send');send.setAttribute('aria-label',value?'Detener respuesta':'Enviar pregunta');list.setAttribute('aria-busy',String(value))}
 async function ask(text){text=text.trim().slice(0,6000);if(!text)return;if(controller)controller.abort();const ownRun=++run;controller=new AbortController();const signal=controller.signal;message('user',text);history.push({role:'user',content:text});history=history.slice(-20);input.value='';input.style.height='';busy(true);const waiting=waitingMessage('Consultando el programa…');let answer=null,identity=null,reforma=null;
  try{if(!transport)throw Error('El buscador no está disponible en este momento. Vuelve a intentarlo.');for await(const event of transport({messages:history.map(x=>({...x})),signal})){if(signal.aborted)throw new DOMException('Cancelado','AbortError');if(event.type==='identity'){const logo=safeLogo(event.logo);if(logo){identity={name:String(event.name),logo};if(answer)addIdentity(answer,identity)}}else if(event.type==='reforma'){const logo=safeLogo(event.logo);if(logo){reforma={name:String(event.name||'Reforma Digital'),logo};if(answer)markReforma(answer,reforma)}}else if(event.type==='status')setWaitingText(waiting,event.text);else if(event.type==='delta'){if(!answer){waiting.remove();answer=message('assistant','');addIdentity(answer,identity);markReforma(answer,reforma)}answer.querySelector('p').textContent+=event.text;bottom()}else if(event.type==='sources'&&answer){const sources=document.createElement('div');sources.className='chat-sources';let hasReforma=!!reforma;for(const source of event.sources){try{const url=new URL(source.url,location.href),internal=url.origin===location.origin&&url.hash;if(!internal&&url.protocol!=='https:')continue;if(/reforma-digital\.es$/i.test(url.hostname)||url.hostname.endsWith('.reforma-digital.es'))hasReforma=true;const a=document.createElement('a');a.textContent=source.title;if(internal){a.href=url.href;a.addEventListener('click',()=>view.close())}else{a.href=url.href;a.target='_blank';a.rel='noopener noreferrer'}sources.append(a)}catch{}}answer.append(sources);if(hasReforma){if(!reforma){const logo=safeLogo('assets/reforma-digital.svg');if(logo)reforma={name:'Reforma Digital',logo}}markReforma(answer,reforma)}}if(answer){history.push({role:'assistant',content:answer.querySelector('p').textContent});tools(answer)}}
  catch(err){if(ownRun!==run)return;if(err.name==='AbortError'){status.textContent='Respuesta detenida.';if(answer)tools(answer)}else message('assistant',err.message||'No se ha podido obtener la respuesta. Vuelve a intentarlo.')}
  finally{waiting.remove();if(ownRun===run){controller=null;busy(false);if(view.open)input.focus();bottom()}}
 }
 function open(text){if(!view.open)view.showModal();window.EspanaUI.lock();if(text)ask(text);else input.focus()}
 document.querySelectorAll('.demo-form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const i=f.querySelector('input');if(i.value.trim()){open(i.value);i.value=''}else i.focus()}));
 form.addEventListener('submit',e=>{e.preventDefault();if(controller)controller.abort();else ask(input.value)});input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!controller)ask(input.value)}});input.addEventListener('input',()=>{if(!controller)send.disabled=!input.value.trim();input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px'});
 view.querySelector('[data-chat-home]').onclick=e=>{e.preventDefault();view.close()};view.querySelector('.chat-close').onclick=()=>view.close();view.addEventListener('close',()=>{controller?.abort();window.EspanaUI.lock()});
 function reset(){++run;controller?.abort();controller=null;history=[];list.replaceChildren();welcome.hidden=false;input.value='';input.style.height='';busy(false);status.textContent='Nueva conversación.';input.focus()}
 view.querySelector('.chat-reset').onclick=reset;busy(false);window.EspanaChat=Object.freeze({open,setTransport(fn){if(typeof fn!=='function'&&fn!==null)throw new TypeError('Transporte no válido');transport=fn},reset});
})();
