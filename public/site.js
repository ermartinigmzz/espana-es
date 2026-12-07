'use strict';
const iconNames=new Set('close send chevron-left chevron-right chevron-down pause play info search sun moon monitor phone tablet lock shield eye-off location message folder home building users heart file file-check check circle check-circle refresh plus copy download external alert sparkles passport-chip laurel thumb-up thumb-down attachment file-pdf'.split(' '));
const neatIcons=new Set('close send search plus copy download check thumb-up thumb-down attachment file-pdf'.split(' '));
const ICON_SPRITE='assets/icons.svg?v=20261128z';
const NEAT_SPRITE='assets/neat-icons.svg?v=20261207c';
function icon(name){
 if(!iconNames.has(name))name='circle';
 const sprite=neatIcons.has(name)?NEAT_SPRITE:ICON_SPRITE;
 return `<svg class="ui-icon" aria-hidden="true"><use href="${sprite}#${name}"></use></svg>`;
}
(()=>{
 const menu=document.getElementById('siteMenu'),feedback=document.getElementById('feedbackDialog');
 let theme='light';try{theme=localStorage.getItem('espana-theme')||'light'}catch{}
 const system=matchMedia('(prefers-color-scheme: dark)');
 function applyTheme(value){theme=['light','dark','system'].includes(value)?value:'light';document.documentElement.dataset.theme=theme==='system'?(system.matches?'dark':'light'):theme;document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===theme)));document.querySelector('meta[name="theme-color"]')?.setAttribute('content',document.documentElement.dataset.theme==='dark'?'#0b0d10':'#ffffff')}
 applyTheme(theme);system.addEventListener('change',()=>{if(theme==='system')applyTheme(theme)});
 document.querySelectorAll('[data-theme-choice]').forEach(b=>b.onclick=()=>{applyTheme(b.dataset.themeChoice);try{localStorage.setItem('espana-theme',theme)}catch{}});
 function lock(){document.body.style.overflow=document.querySelector('dialog[open]')?'hidden':''}
 function show(dialog){if(!dialog.open)dialog.showModal();lock()}
 function openMenu(){show(menu)}
 [menu,feedback].forEach(d=>{d.addEventListener('close',lock);d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}})});
 document.getElementById('openMenu').onclick=openMenu;
 menu.querySelector('[data-close-menu]').onclick=()=>menu.close();
 menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menu.close()));
 const form=document.getElementById('feedbackForm'),message=document.getElementById('feedbackMessage'),category=document.getElementById('feedbackCategory'),counter=document.getElementById('feedbackCount'),error=document.getElementById('feedbackError'),send=document.getElementById('feedbackSend'),success=document.getElementById('feedbackSuccess');
 let pendingId=null,lastPayload='',sending=false,chatContext=null;
 function syncFeedbackCategory(){form.querySelector('.field-meta small').textContent=category.value==='join'?'Facilita solo el contacto que quieras compartir. No incluyas datos sensibles.':'No incluyas datos personales ni contraseñas.';message.placeholder=category.value==='join'?'Cuéntanos cómo te gustaría participar y deja un correo o usuario de contacto…':category.value==='answer'?'Describe el error o qué falló en la respuesta…':'Cuéntanos qué mejorarías…';form.querySelector('.form-note').textContent=category.value==='join'?'Solicitud para participar en el conjunto del proyecto España.es. Incluye solo el contacto que quieras facilitar para que podamos responderte.':category.value==='answer'?'Se enviará con el contexto del chat (pregunta, respuesta, URL) para revisión automática.':'El comentario se guarda para mejorar este proyecto.'}
 category.addEventListener('change',syncFeedbackCategory);syncFeedbackCategory();
 function openFeedback(value){
  if(menu.open)menu.close();
  if(success.hidden===false){success.hidden=true;form.hidden=false;form.reset();counter.textContent='0 / 3000';pendingId=null;lastPayload=''}
  chatContext=null;
  if(value&&typeof value==='object'){
   if(value.category)category.value=value.category;
   if(value.context&&typeof value.context==='object')chatContext={
    user_message:typeof value.context.user_message==='string'?value.context.user_message.slice(0,6000):'',
    bot_response:typeof value.context.bot_response==='string'?value.context.bot_response.slice(0,8000):''
   };
  }else if(typeof value==='string'&&value)category.value=value;
  syncFeedbackCategory();error.hidden=true;show(feedback);message.focus()
 }
 feedback.querySelectorAll('[data-close-feedback]').forEach(b=>b.onclick=()=>feedback.close());
 message.addEventListener('input',()=>{counter.textContent=`${message.value.length} / 3000`;message.setCustomValidity('');error.hidden=true});
 form.addEventListener('submit',async e=>{e.preventDefault();if(sending)return;const text=message.value.trim();if(text.length<10){message.setCustomValidity('Escribe al menos 10 caracteres.');message.reportValidity();return}message.setCustomValidity('');if(!form.reportValidity())return;
  const payload={
   category:category.value==='join'?'idea':category.value,
   message:category.value==='join'?'[UNIRME AL PROYECTO COMPLETO] '+text:text,
   page:location.pathname,
   url:location.href.slice(0,500),
   user_agent:navigator.userAgent.slice(0,500),
   timestamp:new Date().toISOString(),
   website:form.elements.website.value
  };
  if(chatContext?.user_message)payload.user_message=chatContext.user_message;
  if(chatContext?.bot_response)payload.bot_response=chatContext.bot_response;
  const serialized=JSON.stringify(payload);if(serialized!==lastPayload||!pendingId){pendingId=crypto.randomUUID();lastPayload=serialized}sending=true;send.disabled=true;send.textContent='Enviando…';error.hidden=true;
  try{const response=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({...payload,id:pendingId}),signal:AbortSignal.timeout(20000)});let data;try{data=await response.json()}catch{throw Error('No hemos recibido confirmación. Vuelve a intentarlo.')}if(!response.ok||!data.id)throw Error(data.error||'No se ha podido guardar tu comentario. Vuelve a intentarlo.');form.hidden=true;success.hidden=false;document.getElementById('feedbackReference').textContent=`Referencia: ${data.id}`;success.focus();document.getElementById('announcement').textContent='Tu opinión se ha guardado correctamente.';chatContext=null}
  catch(err){error.textContent=err.name==='TimeoutError'?'La confirmación ha tardado demasiado. Puedes reintentar el envío sin duplicarlo.':err.message||'No se ha podido enviar. Comprueba la conexión.';error.hidden=false}
  finally{sending=false;send.disabled=false;send.textContent='Enviar opinión'}
 });
 document.addEventListener('click',e=>{const b=e.target.closest('[data-feedback],[data-open-menu],[data-open-chat],[data-ask]');if(!b)return;if(b.hasAttribute('data-feedback')){e.preventDefault();openFeedback()}else if(b.hasAttribute('data-open-menu'))openMenu();else if(b.hasAttribute('data-open-chat')){e.preventDefault();window.EspanaChat?.open()}else window.EspanaChat?.open(b.dataset.ask)});
 document.querySelectorAll('[data-walkthrough]').forEach(section=>{const buttons=[...section.querySelectorAll('[data-step]')];buttons.forEach(b=>b.onclick=()=>{const step=Number(b.dataset.step);buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));section.querySelector('.walk-description').textContent=b.dataset.description;section.querySelectorAll('.walk-indicator').forEach((x,i)=>{const complete=i<=step;x.classList.toggle('complete',complete);x.innerHTML=complete?icon('check'):icon('circle');x.setAttribute('aria-label',complete?'Completado en la demostración':'Pendiente en la demostración')})})});
 function revealHash(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}const target=document.getElementById(id);if(target?.tagName==='DETAILS'){target.open=true;requestAnimationFrame(()=>target.scrollIntoView({block:'center'}))}}
 addEventListener('hashchange',revealHash);revealHash();
 const statusList=document.getElementById('serviceList');
 async function checkStatus(){const button=document.getElementById('refreshStatus'),banner=document.getElementById('serviceBanner');button.disabled=true;banner.textContent='Comprobando el servicio…';banner.classList.remove('degraded');try{const response=await fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();const data=await response.json();statusList.replaceChildren();data.services.forEach(s=>{const row=document.createElement('div');row.className='service-item';const mark=document.createElement('span');mark.className='service-symbol';mark.innerHTML=icon(s.state==='operational'?'check-circle':s.state==='inactive'?'circle':'alert');const body=document.createElement('div'),name=document.createElement('strong'),description=document.createElement('p'),tag=document.createElement('span');name.textContent=s.name;description.textContent=s.description;tag.className='service-tag '+s.state;tag.textContent={operational:'Operativo',inactive:'Próximamente',unavailable:'No disponible',unknown:'Sin verificar'}[s.state]||'Sin comprobar';body.append(name,description);row.append(mark,body,tag);statusList.append(row)});const degraded=data.services.some(s=>s.state==='unavailable');banner.textContent=degraded?'Hay una incidencia en el prototipo.':'Comprobación local completada. Las conexiones externas se indican por separado.';banner.classList.toggle('degraded',degraded);document.getElementById('statusChecked').textContent=`Última comprobación: ${new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeStyle:'medium'}).format(new Date(data.checked_at))}.`}
 catch{banner.textContent='No se ha podido comprobar el servicio. Vuelve a intentarlo.';banner.classList.add('degraded');document.getElementById('statusChecked').textContent='No hay una comprobación reciente disponible.'}
 finally{button.disabled=false}}
 if(statusList){document.getElementById('refreshStatus').onclick=checkStatus;checkStatus()}
 window.EspanaUI=Object.freeze({icon,openMenu,openFeedback,lock});
})();
