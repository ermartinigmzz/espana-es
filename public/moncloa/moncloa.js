import {gabinete} from './gabinete.js';

const $ = (selector, root = document) => root.querySelector(selector);
const el = (tag, text, cls) => {
 const node = document.createElement(tag);
 if (text) node.textContent = text;
 if (cls) node.className = cls;
 return node;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const stage = $('#stage');
const flip = $('#flip');
let current = 0, reversed = false, drag = null;
const card = (member, slot) => {
 const article = el('article', '', 'card');
 article.style.setProperty('--slot', slot);
 if (slot) article.setAttribute('aria-hidden', 'true');
 else article.dataset.front = '';
 if (!slot && reversed) {
  const panel = el('div', '', 'card-back');
  const link = el('a', 'Ficha en La Moncloa ↗'); link.href = member.bio;
  panel.append(el('span', 'XV Legislatura', 'eyebrow'), el('h3', member.name), el('p', member.role), link);
  article.append(panel);
 } else {
  const initials = member.name.split(' ').slice(0, 2).map(word => word[0]).join('');
  const photo = el('img'); photo.src = member.photo; photo.alt = ''; photo.decoding = 'async';
  photo.addEventListener('error', () => photo.remove(), {once:true});
  const label = el('div', '', 'card-label');
  label.append(el('strong', member.name), el('small', member.role));
  article.append(el('div', initials, 'initials'), photo, label);
 }
 return article;
};
const roster = $('#roster');
for (const member of gabinete) {
 const item = el('li');
 const link = el('a', member.name); link.href = member.bio;
 item.append(link, el('small', member.role)); roster.append(item);
}
const renderDeck = () => {
 const member = gabinete[current];
 stage.replaceChildren(...[0, 1, 2].map(slot => card(gabinete[(current + slot) % gabinete.length], slot)));
 flip.setAttribute('aria-pressed', String(reversed));
 flip.textContent = reversed ? 'Ver retrato' : 'Girar carta';
 $('#deck-status').textContent = (current + 1) + ' / ' + gabinete.length + ' · ' + member.name;
};
function step(delta) {
 const before = $('[data-front]', stage);
 current = (current + delta + gabinete.length) % gabinete.length;
 reversed = false;
 renderDeck();
 if (!reduced.matches && before && typeof before.animate === 'function') {
  const front = $('[data-front]', stage);
  front.animate([{transform:'translate3d(11px,-8px,-38px) rotate(3deg)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'});
 }
}
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
flip.addEventListener('click', () => { reversed = !reversed; renderDeck(); });
stage.addEventListener('pointerdown', event => {
 const front = event.target.closest('[data-front]');
 if (!front || event.target.closest('a') || event.button !== 0 || !event.isPrimary) return;
 stage.setPointerCapture(event.pointerId);
 drag = {id:event.pointerId,x:event.clientX,front};
 front.classList.add('dragging');
});
stage.addEventListener('pointermove', event => {
 if (drag?.id !== event.pointerId) return;
 const distance = event.clientX - drag.x;
 if (!reduced.matches) {
  drag.front.style.setProperty('--drag', Math.max(-180, Math.min(180, distance)) + 'px');
  drag.front.style.setProperty('--tilt', Math.max(-12, Math.min(12, distance / 14)) + 'deg');
 }
});
function endCard(event) {
 if (drag?.id !== event.pointerId) return;
 const {front,x} = drag; drag = null;
 front.classList.remove('dragging');
 front.style.removeProperty('--drag'); front.style.removeProperty('--tilt');
 const distance = event.clientX - x;
 if (event.type === 'pointerup' && Math.abs(distance) > 42) step(distance < 0 ? 1 : -1);
}
stage.addEventListener('pointerup', endCard);
stage.addEventListener('pointercancel', endCard);
renderDeck();

const events = {
 '2026-12-01':[
  ['09:30','Consejo','Reunión del Consejo de Ministros','Pedro Sánchez','Complejo de La Moncloa, Madrid'],
  ['11:30','Congreso','Observatorio contra la violencia de género y doméstica','Fernando Grande-Marlaska','Senado, Madrid'],
  ['12:30','Cultura','Consejo Estatal de las Artes Escénicas y de la Música','Ernest Urtasun','Ministerio de Cultura, Madrid']
 ],
 '2026-12-02':[
  ['09:30','Viaje','Reunión ministerial de la OTAN','José Manuel Albares','Bruselas'],
  ['12:30','Encuentro','Encuentro con jóvenes sobre la Constitución','Félix Bolaños','Complejo de La Moncloa, Madrid']
 ],
 '2026-12-03':[
  ['10:30','Consejo','Comisión General de Secretarios de Estado y Subsecretarios','Félix Bolaños','Complejo de La Moncloa, Madrid'],
  ['13:00','Cultura','Anuncio de la Capital Europea de la Cultura 2031','Ernest Urtasun','Museo Arqueológico Nacional, Madrid'],
  ['18:00','Congreso','Clausura de CONAMA 2026','Sara Aagesen','IFEMA Madrid']
 ],
 '2026-12-04':[['11:00','Reunión','Encuentro con operadores de gas y petróleo','Sara Aagesen','Ministerio para la Transición Ecológica, Madrid']],
 '2026-12-06':[['12:00','Acto','48.º aniversario de la Constitución','Pedro Sánchez','Congreso de los Diputados, Madrid']]
};
const icons = {Consejo:'▣',Congreso:'✦',Viaje:'↗',Encuentro:'✎',Acto:'★',Cultura:'♫',Reunión:'●'};
const fmt = new Intl.DateTimeFormat('es-ES',{dateStyle:'full',timeZone:'UTC'});
const monthFmt = new Intl.DateTimeFormat('es-ES',{month:'long',year:'numeric',timeZone:'UTC'});
const makeDate = (y,m,d) => new Date(Date.UTC(y,m,d));
const shift = (date,days) => makeDate(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+days);
const monday = date => shift(date,-((date.getUTCDay()+6)%7));
const iso = date => date.toISOString().slice(0,10);
let selected = makeDate(2026,11,1), showMonth = false;
const renderAgenda = () => {
 const calendar = $('#calendar');
 const first = makeDate(selected.getUTCFullYear(), selected.getUTCMonth(), 1);
 const following = makeDate(selected.getUTCFullYear(), selected.getUTCMonth()+1, 1);
 const start = showMonth ? monday(first) : monday(selected);
 const stop = showMonth ? Math.ceil((following - start) / 86400000 / 7) * 7 : 7;
 $('#periodo').textContent = showMonth ? monthFmt.format(selected) : 'Semana del ' + start.getUTCDate() + ' · ' + monthFmt.format(shift(start,3));
 $('#agenda-mode').textContent = showMonth ? 'Ver semana' : 'Ver mes';
 $('#agenda-mode').setAttribute('aria-pressed', String(showMonth));
 calendar.replaceChildren(...['Lu','Ma','Mi','Ju','Vi','Sá','Do'].map(day => el('span',day)));
 for (let i=0;i<stop;i++) {
  const date = shift(start,i);
  if (showMonth && date.getUTCMonth() !== selected.getUTCMonth()) { calendar.append(el('span')); continue; }
  const key = iso(date);
  const cell = el('button', String(date.getUTCDate())); cell.type = 'button';
  cell.setAttribute('aria-label', fmt.format(date) + (events[key] ? ', con actos' : ''));
  cell.setAttribute('aria-pressed', String(key === iso(selected)));
  if (events[key]) cell.dataset.event = '';
  cell.addEventListener('click', () => { selected = date; renderAgenda(); $('[aria-pressed=true]',calendar)?.focus(); });
  calendar.append(cell);
 }
 $('#day-title').textContent = fmt.format(selected);
 const list = $('#events'); list.replaceChildren();
 const key = iso(selected);
 for (const [time,type,title,who,where] of events[key] || []) {
  const article = el('article','','event');
  const sticker = el('span', '', 'sticker'); const badge = el('img'); badge.alt=''; badge.src='./assets/moncloa.svg';
  sticker.append(badge, document.createTextNode((icons[type] || '•') + ' ' + type));
  const link = el('a','Fuente oficial ↗'); link.href='https://www.lamoncloa.gob.es/gobierno/agenda/Paginas/agenda.aspx?d='+key.replaceAll('-','');
  article.append(sticker, el('h5', title), el('p', time + ' · ' + who), el('p', where), link); list.append(article);
 }
 if (!list.childElementCount) list.append(el('p','No hay actos de la selección para este día.'));
};
function changePeriod(delta) {
 selected = showMonth ? makeDate(selected.getUTCFullYear(),selected.getUTCMonth()+delta,1) : shift(selected,7*delta);
 renderAgenda();
}
$('#agenda-prev').addEventListener('click', () => changePeriod(-1));
$('#agenda-next').addEventListener('click', () => changePeriod(1));
$('#agenda-mode').addEventListener('click', () => { showMonth = !showMonth; renderAgenda(); });
renderAgenda();

const formats = {
 x:['Comunicados para X','Una cabecera y una plantilla de comunicado con una lectura clara en el timeline.','avatar, cabecera y tarjeta de comunicado','Consejo\nde Ministros','Comunicado · 16:9'],
 ig:['Carruseles para Instagram','Una portada fuerte, seguida de fichas que resumen las medidas en lenguaje claro.','avatar, portada de carrusel y plantilla de fichas','La semana\nen Moncloa','Carrusel · 4:5'],
 video:['Portadas de vídeo vertical','Titulares y subtítulos dentro de la zona segura del vídeo, con una cabecera que identifica la pieza.','portada, rótulo y cierre','Agenda\nen un minuto','Vídeo vertical · 9:16']
};
for (const button of document.querySelectorAll('[data-social]')) button.addEventListener('click', () => {
 const key = button.dataset.social;
 const [name, description, pieces, title, label] = formats[key];
 for (const item of document.querySelectorAll('[data-social]')) item.setAttribute('aria-pressed',String(item===button));
 $('.social-art').dataset.format = key;
 $('#social-name').textContent=name; $('#social-description').textContent=description; $('#social-pieces').textContent=pieces;
 $('#social-art-text').replaceChildren(title.split('\n')[0],el('br'),title.split('\n')[1]); $('#social-art-label').textContent=label;
});

const mobile = $('.mobile'), mobileLinks = [...mobile.querySelectorAll('a')], desktopLinks = [...document.querySelectorAll('.desktop a')];
 mobileLinks.forEach(link => { link.draggable = false; });
mobile.addEventListener('dragstart', event => event.preventDefault());
const sections = mobileLinks.map(a => $(a.getAttribute('href')));
let active = 0, motion = null, suppressClick = false;
const moveLens = (x, lift=1) => {
 mobile.style.setProperty('--x', x + 'px');
 mobile.style.setProperty('--lift', lift);
};
function selectTab(index) {
 active = index;
 for (const links of [mobileLinks,desktopLinks]) links.forEach((link,i) => {
  if (i===index) link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 });
 if (!motion) moveLens(mobileLinks[index].offsetLeft-4);
}
let scrollFrame = 0;
const syncScroll = () => {
 scrollFrame = 0;
 let index = 0;
 sections.forEach((section,i) => {if(section.getBoundingClientRect().top <= Math.min(160, innerHeight/3)) index=i;});
 selectTab(index);
};
const queueScroll = () => { if (!scrollFrame) scrollFrame=requestAnimationFrame(syncScroll); };
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',queueScroll);
mobile.addEventListener('pointerdown',event => {
 if (event.button !== 0 || !event.isPrimary) return;
 motion = {id:event.pointerId,start:event.clientX,dragging:false};
});
mobile.addEventListener('pointermove',event => {
 if (motion?.id!==event.pointerId) return;
 const distance = event.clientX-motion.start;
 if (!motion.dragging && Math.abs(distance)<8) return;
 if (!motion.dragging) mobile.setPointerCapture(event.pointerId);
 motion.dragging = true;
 mobile.classList.add('dragging');
 const width = mobileLinks[0].offsetWidth;
 const x = event.clientX-mobile.getBoundingClientRect().left-4-width/2;
 const max=width*4;
 const position = Math.min(max,Math.max(0,x));
 const stretch = reduced.matches ? 0 : Math.sign(x-position)*13*(1-Math.exp(-Math.abs(x-position)/42));
 moveLens(reduced.matches ? Math.round(position/width)*width : position+stretch,reduced.matches ? 1 : 1.13);
});
for (const name of ['pointerup','pointercancel','pointerleave']) mobile.addEventListener(name,event => {
 if (motion?.id!==event.pointerId || (name==='pointerleave' && motion.dragging)) return;
 const wasDragging = motion.dragging; motion=null; mobile.classList.remove('dragging');
 if (wasDragging && name==='pointerup') {
  const width = mobileLinks[0].offsetWidth;
  const index = Math.max(0,Math.min(4,Math.floor((event.clientX-mobile.getBoundingClientRect().left-4)/width)));
  suppressClick=true; setTimeout(() => {suppressClick=false;},100);
  location.hash = sections[index].id; selectTab(index);
 } else selectTab(active);
});
mobile.addEventListener('click',event => { if (suppressClick) event.preventDefault(); });
syncScroll();

const seal = $('.seal'), svg = $('#seal-image'), canvas = $('#seal-canvas'), ctx = canvas.getContext('2d');
const RAMP = ' .:-=+*#%@';
let cells = [], frame = 0, last = 0, size = 0;
function draw(time=0) {
 frame = 0;
 const dt = last ? Math.min(.09,(time-last)/1000) : .016; last=time;
 ctx.clearRect(0,0,size,size);
 ctx.font = '12px ui-monospace, monospace'; ctx.textAlign='center'; ctx.textBaseline='middle';
 let live=false;
 for (const cell of cells) {
  cell.heat *= Math.exp(-dt*3/1.05);
  ctx.fillStyle=cell.color;
  if (cell.heat < .04) { ctx.beginPath(); ctx.arc(cell.x,cell.y,cell.radius,0,Math.PI*2); ctx.fill(); }
  else {live=true;ctx.fillStyle='#fff1cc';ctx.fillText(RAMP[Math.max(1,Math.round(cell.heat*9))],cell.x,cell.y);}
 }
 if (live) frame=requestAnimationFrame(draw);
 else last=0;
}
function prepareSeal() {
 if (!ctx || !svg.naturalWidth || reduced.matches) {
  if (frame) cancelAnimationFrame(frame);
  frame=0; last=0; canvas.hidden=true; seal.classList.remove('live'); return;
 }
 if (frame) cancelAnimationFrame(frame);
 frame=0; last=0;
 size = Math.round(seal.clientWidth);
 if (!size) return;
 const ratio=Math.min(2,devicePixelRatio||1);
 canvas.width=size*ratio; canvas.height=size*ratio; ctx.setTransform(ratio,0,0,ratio,0,0);
 const stamp=document.createElement('canvas'); const n=Math.max(24,Math.round(size/5.6)); stamp.width=stamp.height=n;
 const sample=stamp.getContext('2d',{willReadFrequently:true});
 const factor=(n*.81)/Math.max(svg.naturalWidth,svg.naturalHeight);
 const w=svg.naturalWidth*factor,h=svg.naturalHeight*factor;
 sample.drawImage(svg,(n-w)/2,(n-h)/2,w,h);
 const rgba=sample.getImageData(0,0,n,n).data;
 cells=[];
 for(let y=0;y<n;y++) for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  if(rgba[i+3]<45) continue;
  const tint=[0,1,2].map(k=>Math.round(rgba[i+k]*.66+87));
  cells.push({x:(x+.5)*size/n,y:(y+.5)*size/n,radius:Math.min(1.7,.73+rgba[i+3]/255),color:'rgb('+tint.join(',')+')',heat:0});
 }
 if (!cells.length) return;
 canvas.hidden=false; seal.classList.add('live'); draw();
}
if (ctx) {
 if (svg.complete) prepareSeal();
 else svg.addEventListener('load',prepareSeal,{once:true});
 new ResizeObserver(prepareSeal).observe(seal);
 reduced.addEventListener('change',prepareSeal);
 canvas.addEventListener('pointermove',event => {
  if (reduced.matches) return;
  const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,radius=Math.max(24,size*.18);
  for (const cell of cells) {
   const d=Math.hypot(cell.x-x,cell.y-y);
   if(d<radius)cell.heat=Math.min(1,cell.heat+(1-d/radius)*.95);
  }
  if(!frame)frame=requestAnimationFrame(draw);
 });
}
