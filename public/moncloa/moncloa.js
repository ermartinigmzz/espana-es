import {gabinete} from './gabinete.js';

const $ = (selector, root = document) => root.querySelector(selector);
const el = (tag, text, cls) => {
 const node = document.createElement(tag);
 if (text) node.textContent = text;
 if (cls) node.className = cls;
 return node;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const viewLabels = new Map([
 ['actualidad','Actualidad'], ['ejecutivo','El Ejecutivo'], ['agenda','Agenda'], ['redes','Moncloa en redes']
]);
const params = new URLSearchParams(location.search);
const requestedView = params.get('vista');
const view = viewLabels.has(requestedView) ? requestedView : null;
function viewLink(href, date) {
 if(!href.startsWith('#')) return href;
 const id = href.slice(1);
 const destination = id==='directorio' ? 'ejecutivo' : id;
 if(destination==='inicio') return view ? './' : href;
 if(!viewLabels.has(destination)) return href;
 if(destination===view && !date) return id==='directorio' ? href : '#contenido';
 const target = new URLSearchParams({vista:destination});
 if(date) target.set('fecha',date);
 return '?'+target.toString()+(id==='directorio' ? '#directorio' : '');
}
if(view) {
 document.body.dataset.view = view;
 document.title = viewLabels.get(view)+' · La Moncloa · España.es';
 for(const section of document.querySelectorAll('main > section')) section.hidden=section.id!==view;
 $('.front-guide').hidden=true;
 $('.view-path').hidden=false;
 $('#view-label').textContent=viewLabels.get(view);
 const sectionHeading = $('h2',document.getElementById(view));
 const pageHeading = el('h1',sectionHeading.textContent);
 if(sectionHeading.id) pageHeading.id=sectionHeading.id;
 sectionHeading.replaceWith(pageHeading);
 $('.mast-brand').href='./';
 $('.footer-base a').href='#contenido';
 if(location.hash==='#directorio' && view==='ejecutivo') $('#directorio').open=true;
} else {
 for(const link of document.querySelectorAll('.front-guide a')) link.hash='';
}

const edition = $('.edition'), editionToggle = $('.edition-toggle');
const syncEdition = () => {
 editionToggle.hidden = reduced.matches;
 edition.classList.toggle('is-running', !reduced.matches && editionToggle.dataset.paused !== 'true');
};
editionToggle.addEventListener('click', () => {
 const paused = editionToggle.dataset.paused !== 'true';
 editionToggle.dataset.paused = String(paused);
 editionToggle.setAttribute('aria-label', paused ? 'Reanudar la franja' : 'Pausar la franja');
 syncEdition();
});
reduced.addEventListener('change', syncEdition);
syncEdition();

const masthead = $('.masthead');
const mastLinks = $('#mast-links');
const moreLinks = $('.mast-more');
const menuLinks = $('#menu-links');
const menuDetails = $('#menu-details');
const menuLayout = $('.menu-layout');
const compactMenu = matchMedia('(max-width: 720px)');
const portraits = $('#menu-portraits');
const categories = [...document.querySelectorAll('[data-menu]')];
const query = $('#site-query');
const results = $('#search-results');
const status = $('#search-status');
const panels = {
 menu: {panel: $('#site-menu'), trigger: $('#menu-trigger'), name:'menú'},
 search: {panel: $('#site-search'), trigger: $('#search-trigger'), name:'buscador'}
};
const menuItems = {
 ejecutivo: [['Presidente del Gobierno',gabinete[0].bio], ['Vicepresidencias', '#directorio'], ['Consejo de Ministros','#ejecutivo'], ['Directorio del Ejecutivo','#directorio']],
 actualidad: [['Sala de prensa','#actualidad'], ['Últimas noticias de La Moncloa','https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/Paginas/index.aspx']],
 agenda: [['Cuaderno de Moncloa','#agenda'], ['Agenda oficial','https://www.lamoncloa.gob.es/gobierno/agenda/Paginas/index.aspx']],
 redes: [['Moncloa en redes','#redes']],
 sobre: [['Sobre la propuesta','#sobre'], ['España.es','/'], ['Web oficial','https://www.lamoncloa.gob.es/Paginas/index.aspx']]
};
const makeLink = (name, href, date) => {const a = el('a',name); a.href = view ? viewLink(href,date) : href; return a;};
let selectedCategory = 'ejecutivo';
let expandedCategory = null;
function selectCategory(category) {
 if (compactMenu.matches) expandedCategory = expandedCategory===category ? null : category;
 else selectedCategory = category;
 renderMenu();
}
function renderMenu() {
 const compact = compactMenu.matches;
 const category = compact ? expandedCategory : selectedCategory;
 const selected = categories.find(button => button.dataset.menu===category);
 if (compact && selected) selected.after(menuDetails);
 else menuLayout.append(menuDetails);
 for (const button of categories) {
  button.removeAttribute(compact?'aria-pressed':'aria-expanded');
  button.setAttribute(compact?'aria-expanded':'aria-pressed',String(button===selected));
  if(!compact || button===selected) button.setAttribute('aria-controls','menu-details');
  else button.removeAttribute('aria-controls');
 }
 menuDetails.hidden = !category;
 if(!category) return;
 menuLinks.replaceChildren(...menuItems[category].map(([name,href]) => makeLink(name,href)));
 portraits.replaceChildren();
 if (category==='ejecutivo') {
  for (const member of gabinete.slice(0,2)) {
   const a = makeLink('', member.bio);
   const img = el('img'); img.src = member.photo; img.alt = ''; img.decoding = 'async';
   a.append(img,el('div',member.name),el('span',member.role));
   portraits.append(a);
  }
 }
}
renderMenu();
compactMenu.addEventListener('change', () => {
 const hadDetailFocus = menuDetails.contains(document.activeElement);
 renderMenu();
 if(hadDetailFocus && openPanel==='menu') (categories.find(button => button.dataset.menu===(compactMenu.matches ? expandedCategory : selectedCategory)) || categories[0]).focus();
});
categories.forEach(button => button.addEventListener('click', () => selectCategory(button.dataset.menu)));

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const searchLabels = {section:'Sección', news:'Noticia', member:'Ejecutivo', agenda:'Agenda'};
const searchFilters = [...document.querySelectorAll('[data-search-kind]')];
const sectionIndex = [
 {name:'Sala de prensa',href:'#actualidad',detail:'Actualidad y noticias'},
 {name:'Directorio del Ejecutivo',href:'#directorio',detail:'Gobierno, ministros y cargos'},
 {name:'Cuaderno de Moncloa',href:'#agenda',detail:'Calendario y actos'},
 {name:'Moncloa en redes',href:'#redes',detail:'X, Instagram y vídeo'},
 {name:'Sobre la propuesta',href:'#sobre',detail:'Proyecto de España.es'}
].map(item => ({...item,kind:'section'}));
let searchIndex;
let searchKind = 'all';
function getSearchIndex() {
 return searchIndex ??= [
  ...sectionIndex,
  ...[...document.querySelectorAll('.news article')].map(article => ({name:$('a',article).textContent, detail:$('.press-meta',article).innerText.trim().replace(/\s+/g,' '), href:$('a',article).href, kind:'news'})),
  ...gabinete.map(member => ({name:member.name, detail:member.role, href:member.bio,kind:'member'})),
  ...Object.entries(events).flatMap(([date,acts]) => acts.map(([time,type,name,who,where]) => ({
   name,detail:`${fmt.format(agendaDate(date))} · ${time} · ${who} · ${where}`,
   keywords:type,href:'#agenda',date,kind:'agenda'
  })))
 ].map(item=>({...item, titleKey:normalize(item.name), searchKey:normalize(item.name+' '+item.detail+' '+(item.keywords??''))}));
}
function renderSearch() {
 const term = normalize(query.value.trim()).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const words = term ? term.split(/\s+/) : [];
 const matches = [];
 if(words.length) {
  for (const item of getSearchIndex()) {
   if ((searchKind!=='all' && item.kind!==searchKind) || !words.every(word=>item.searchKey.includes(word))) continue;
   const rank = (item.titleKey===term ? 100 : item.titleKey.startsWith(term) ? 30 : item.titleKey.includes(term) ? 15 : 0)
    + words.filter(word=>item.titleKey.includes(word)).length*5;
   matches.push({item,rank});
  }
  matches.sort((a,b)=>b.rank-a.rank);
 } else if(searchKind==='all'||searchKind==='section') {
  matches.push(...sectionIndex.map(item=>({item,rank:0})));
 }
 status.textContent = !words.length ? (matches.length ? 'Accesos rápidos' : 'Escribe para buscar en '+searchLabels[searchKind].toLowerCase()+'.')
  : !matches.length ? 'No hay resultados.' : matches.length===1 ? '1 resultado.' : matches.length+' resultados.';
 results.replaceChildren(...matches.map(({item:{name,href,detail,kind,date}}) => {
  const item = el('li');
  const a = makeLink('',href,date);
  if(date) a.dataset.agendaDate=date;
  const copy = el('span','','search-result-copy');
  copy.append(el('strong',name),el('small',detail));
  a.append(copy,el('span',searchLabels[kind],'search-result-kind'));
  item.append(a);
  return item;
 }));
}
query.addEventListener('input',renderSearch);
for (const button of searchFilters) button.addEventListener('click',()=>{
 searchKind = button.dataset.searchKind;
 searchFilters.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
 renderSearch();
});
$('#site-search-form').addEventListener('submit',event=>{
 event.preventDefault();
 ($('a',results)||query).focus();
});

let openPanel = null;
const inertAreas = [$('.skip'), $('.edition'), $('main'), $('footer'), $('.mobile')];
function setPanel(next, restore = true) {
 const previous = openPanel;
 openPanel = next;
 for(const [key,{panel,trigger,name}] of Object.entries(panels)) {
  const shown = key===next;
  panel.hidden = !shown;
  trigger.setAttribute('aria-expanded',String(shown));
  trigger.setAttribute('aria-label',(shown?'Cerrar ':'Abrir ')+name);
  $('span',trigger).textContent = shown ? 'Cerrar' : key==='menu' ? 'Menú' : 'Buscar';
 }
 inertAreas.forEach(area => {area.inert = Boolean(next);});
 if(next) {
  masthead.dataset.panel = next;
  if(next==='search') {renderSearch(); query.focus();}
  else (categories.find(button => button.dataset.menu===(compactMenu.matches ? expandedCategory : selectedCategory)) || categories[0]).focus();
 } else {
  delete masthead.dataset.panel;
  if(previous && restore) panels[previous].trigger.focus();
 }
}
for(const [key,{trigger}] of Object.entries(panels)) trigger.addEventListener('click',() => setPanel(openPanel===key ? null : key));
document.addEventListener('keydown', event => {
 if(!openPanel) return;
 if(event.key==='Escape') {event.preventDefault(); setPanel(null); return;}
 if(event.key!=='Tab') return;
 const focusable = [...masthead.querySelectorAll('a[href],button:not([disabled]),input:not([disabled])')]
  .filter(node => node.tabIndex>=0 && node.getClientRects().length);
 const edge = event.shiftKey ? focusable[0] : focusable.at(-1);
 if(document.activeElement!==edge) return;
 event.preventDefault();
 (event.shiftKey ? focusable.at(-1) : focusable[0]).focus();
});
masthead.addEventListener('click', event => {
 const link = event.target.closest('a');
 if(!openPanel || !link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button!==0) return;
 const samePage = link.origin===location.origin && link.pathname===location.pathname && link.search===location.search;
 const target = samePage && link.hash ? document.getElementById(link.hash.slice(1)) : null;
 setPanel(null,!target);
 if(!target) return;
 event.preventDefault();
 if(target.id==='directorio') target.open = true;
 if(target.id==='agenda' && Object.hasOwn(events,link.dataset.agendaDate)) {
  selected = agendaDate(link.dataset.agendaDate);
  renderAgenda(true);
 }
 if(location.hash!==link.hash) history.pushState(null,'',link.hash);
 target.scrollIntoView();
 const heading = $('h1,h2,summary',target.id==='contenido' && view ? document.getElementById(view) : target);
 if(heading) {heading.tabIndex = -1; heading.focus({preventScroll:true});}
});
function updateMastOverflow() {
 const overflow = mastLinks.scrollWidth > mastLinks.clientWidth + 3;
 // Include the button's width when it is visible to avoid a resize feedback loop.
 moreLinks.hidden = !overflow || mastLinks.scrollWidth <= mastLinks.clientWidth + (moreLinks.hidden ? 0 : moreLinks.offsetWidth) + 3;
 if(moreLinks.hidden) return;
 const atEnd = mastLinks.scrollLeft + mastLinks.clientWidth >= mastLinks.scrollWidth - 3;
 moreLinks.dataset.end = String(atEnd);
 moreLinks.setAttribute('aria-label',atEnd?'Volver al inicio de la navegación':'Ver más enlaces de navegación');
}
moreLinks.addEventListener('click',() => mastLinks.scrollBy({left:(moreLinks.dataset.end==='true'?-1:1)*mastLinks.clientWidth,behavior:reduced.matches?'auto':'smooth'}));
mastLinks.addEventListener('scroll',updateMastOverflow,{passive:true});
new ResizeObserver(updateMastOverflow).observe($('.mast-nav'));
updateMastOverflow();

const stage = $('#stage');
const flip = $('#flip');
let current = 0, reversed = false, drag = null;
const card = (member, slot, index) => {
 const article = el('article', '', 'card');
 article.style.setProperty('--slot', slot);
 if (slot) article.setAttribute('aria-hidden', 'true');
 else article.dataset.front = '';
 const axis = el('div', '', 'card-axis');
 const face = el('div', '', 'card-face');
 const initials = member.name.split(' ').slice(0, 2).map(word => word[0]).join('');
 const photo = el('img'); photo.src = member.photo; photo.alt = ''; photo.decoding = 'async';
 photo.addEventListener('error', () => photo.remove(), {once:true});
 const imprint = el('div', '', 'card-imprint'); imprint.setAttribute('aria-hidden','true');
 imprint.append(el('span','La Moncloa'),el('span','N.º '+String(index+1).padStart(2,'0')));
 const portrait = el('div','','card-portrait');
 portrait.append(el('div', initials, 'initials'),photo);
 const label = el('div', '', 'card-label');
 label.append(el('span',slot ? '' : 'Colección del Ejecutivo','card-kicker'),el('strong', member.name),el('small', member.role));
 face.append(imprint,portrait,label);
 axis.append(face);
 if (!slot) {
  const panel = el('div', '', 'card-back');
  const mark = el('img'); mark.src = './assets/moncloa.svg'; mark.alt = '';
  const link = el('a', 'Consultar ficha oficial'); link.href = member.bio;
  const number = el('span','N.º '+String(index+1).padStart(2,'0'),'card-number'); number.setAttribute('aria-hidden','true');
  panel.append(number,mark,el('span', 'XV Legislatura', 'eyebrow'), el('h3', member.name), el('p', member.role), link);
  axis.append(panel);
 }
 article.append(axis);
 return article;
};
const roster = $('#roster');
const rosterSearch = $('#roster-search');
const rosterEntries = gabinete.map((member, index) => {
 const item = el('li');
 const link = el('a', member.name); link.href = member.bio;
 const show = el('button', 'Ver carta'); show.type = 'button';
 show.setAttribute('aria-label','Ver carta de '+member.name);
 show.addEventListener('click', () => {
  selectCard(index);
  stage.focus({preventScroll:true});
  stage.scrollIntoView({block:'center',behavior:reduced.matches?'auto':'smooth'});
 });
 item.append(link, el('small', member.role), show); roster.append(item);
 return {item, text:normalize(member.name+' '+member.role)};
});
$('.roster-tools').hidden = false;
function filterRoster() {
 const words = normalize(rosterSearch.value.trim()).split(/\s+/).filter(Boolean);
 let count = 0;
 for (const {item,text} of rosterEntries) {
  item.hidden = !words.every(word => text.includes(word));
  if(!item.hidden) count++;
 }
 $('#roster-status').textContent = count===1 ? '1 integrante' : count+' integrantes';
}
rosterSearch.addEventListener('input',filterRoster);
filterRoster();

function syncFlip() {
 const front = $('[data-front]', stage);
 front.toggleAttribute('data-reversed', reversed);
 $('.card-face', front).inert = reversed;
 $('.card-back', front).inert = !reversed;
 flip.setAttribute('aria-pressed', String(reversed));
 flip.textContent = reversed ? 'Ver retrato' : 'Girar carta';
}
function renderDeck() {
 const member = gabinete[current];
 stage.replaceChildren(...[0, 1, 2].map(slot => {
  const index=(current+slot)%gabinete.length;
  return card(gabinete[index],slot,index);
 }));
 syncFlip();
 $('#deck-status').textContent = (current + 1) + ' / ' + gabinete.length + ' · ' + member.name;
}
function selectCard(index, direction = 0, release = 0) {
 const moving = direction && !reduced.matches;
 const leaving = moving ? $('[data-front]',stage) : null;
 current = (index + gabinete.length) % gabinete.length;
 reversed = false;
 if (stage.contains(document.activeElement) && document.activeElement!==stage) stage.focus({preventScroll:true});
 renderDeck();
 if (!leaving) return;
 leaving.removeAttribute('data-front');
 leaving.classList.add('card-leaving');
 leaving.inert = true;
 leaving.setAttribute('aria-hidden','true');
 stage.append(leaving);
 const shift = Math.min(115,Math.abs(release));
 const distance = Math.min(132,shift+64);
 const animation = leaving.animate([
  {transform:`translateX(${-direction*shift}px) rotate(${-direction*shift/16}deg)`,opacity:1},
  {transform:`translateX(${-direction*distance}px) rotate(${-direction*13}deg) scale(.93)`,opacity:0}
 ],{duration:270,easing:'ease-out'});
 animation.onfinish = animation.oncancel = () => leaving.remove();
 const arriving = $('[data-front]',stage);
 arriving.animate([
  {transform:`translate3d(${direction*22}px,-11px,-38px) rotate(${direction*4}deg)`,opacity:.82},
  {transform:'none',opacity:1}
 ],{duration:380,easing:'cubic-bezier(.22,1,.36,1)'});
}
function step(delta, release = 0) { selectCard(current+delta,delta,release); }
stage.addEventListener('keydown', event => {
 if(event.target!==stage || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
 event.preventDefault();
 if(event.key==='Home') selectCard(0);
 else if(event.key==='End') selectCard(gabinete.length-1);
 else step(event.key==='ArrowLeft'?-1:1);
});
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
flip.addEventListener('click', () => { reversed = !reversed; syncFlip(); });
stage.addEventListener('pointerdown', event => {
 const front = event.target.closest('[data-front]');
 if (!front || event.target.closest('a') || event.button !== 0 || !event.isPrimary) return;
 stage.setPointerCapture(event.pointerId);
 drag = {id:event.pointerId,x:event.clientX,front};
 front.classList.add('dragging');
});
stage.addEventListener('pointermove', event => {
 if (drag?.id !== event.pointerId) {
  if (reduced.matches || event.pointerType!=='mouse') return;
  const front = event.target.closest('[data-front]');
  if (!front) return;
  const rect = stage.getBoundingClientRect();
  front.style.setProperty('--foil-x',100*(event.clientX-rect.left)/rect.width+'%');
  front.style.setProperty('--foil-y',100*(event.clientY-rect.top)/rect.height+'%');
  return;
 }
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
 if (event.type === 'pointerup' && Math.abs(distance) > 42) step(distance < 0 ? 1 : -1,distance);
}
stage.addEventListener('pointerup', endCard);
stage.addEventListener('pointercancel', endCard);
stage.addEventListener('lostpointercapture', endCard);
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
const rangeFmt = new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const monthFmt = new Intl.DateTimeFormat('es-ES',{month:'long',year:'numeric',timeZone:'UTC'});
const makeDate = (y,m,d) => new Date(Date.UTC(y,m,d));
const agendaDate = iso => new Date(iso+'T00:00:00Z');
const shift = (date,days) => makeDate(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+days);
const monday = date => shift(date,-((date.getUTCDay()+6)%7));
const iso = date => date.toISOString().slice(0,10);
const requestedDate = params.get('fecha');
let selected = view==='agenda' && Object.hasOwn(events,requestedDate) ? agendaDate(requestedDate) : makeDate(2026,11,1), showMonth = false;
const renderAgenda = (animate = false) => {
 const calendar = $('#calendar');
 const first = makeDate(selected.getUTCFullYear(), selected.getUTCMonth(), 1);
 const following = makeDate(selected.getUTCFullYear(), selected.getUTCMonth()+1, 1);
 const start = showMonth ? monday(first) : monday(selected);
 const stop = showMonth ? Math.ceil((following - start) / 86400000 / 7) * 7 : 7;
 $('#periodo').textContent = showMonth ? monthFmt.format(selected) : 'Vista semanal';
 $('#agenda-range').textContent = showMonth ? 'Selecciona un día para abrir sus apuntes.' : rangeFmt.formatRange(start,shift(start,6));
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
  cell.tabIndex = key===iso(selected) ? 0 : -1;
  if (events[key]) cell.dataset.event = '';
  cell.addEventListener('click', () => { selected = date; renderAgenda(true); $('[aria-pressed=true]',calendar)?.focus(); });
  calendar.append(cell);
 }
 $('#day-title').textContent = fmt.format(selected);
 const list = $('#events'); list.replaceChildren();
 const key = iso(selected);
 const dayEvents = events[key] || [];
 $('#event-count').textContent = dayEvents.length === 1 ? '1 acto' : dayEvents.length + ' actos';
 for (const [time,type,title,who,where] of dayEvents) {
  const article = el('article','','event');
  const sticker = el('span', '', 'sticker'); const badge = el('img'); badge.alt=''; badge.src='./assets/moncloa.svg';
  sticker.append(badge, document.createTextNode((icons[type] || '•') + ' ' + type));
  const link = el('a','Fuente oficial ↗'); link.href='https://www.lamoncloa.gob.es/gobierno/agenda/Paginas/agenda.aspx?d='+key.replaceAll('-','');
  const hour = el('time',time,'event-time'); hour.dateTime = time;
  const top = el('div','','event-top'); top.append(sticker,hour);
  article.append(top, el('h5', title), el('p', who), el('p', where,'event-place'), link); list.append(article);
 }
 if (!list.childElementCount) list.append(el('p','No hay actos de la selección para este día.','event-empty'));
 if (animate && !reduced.matches) {
  [...list.children].forEach((item,index) => item.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:270,delay:index*35,easing:'ease-out',fill:'backwards'}));
 }
};
$('#calendar').addEventListener('keydown',event=>{
 if(!event.target.matches('button') || event.altKey || event.ctrlKey || event.metaKey) return;
 const step = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
 if (Object.hasOwn(step,event.key)) selected = shift(selected,step[event.key]);
 else if(event.key==='Home') selected = monday(selected);
 else if(event.key==='End') selected = shift(monday(selected),6);
 else return;
 event.preventDefault();
 renderAgenda(true);
 $('#calendar [aria-pressed=true]')?.focus();
});
function changePeriod(delta) {
 selected = showMonth ? makeDate(selected.getUTCFullYear(),selected.getUTCMonth()+delta,1) : shift(selected,7*delta);
 renderAgenda(true);
}
$('#agenda-prev').addEventListener('click', () => changePeriod(-1));
$('#agenda-next').addEventListener('click', () => changePeriod(1));
$('#agenda-mode').addEventListener('click', () => { showMonth = !showMonth; renderAgenda(true); });
renderAgenda();

const formats = {
 x:['Comunicados para X','Una pieza horizontal para titulares breves y anuncios del Consejo de Ministros.','avatar, cabecera y tarjeta de comunicado','Consejo\nde Ministros','Comunicado','Sala de prensa','16:9'],
 ig:['Carruseles para Instagram','Una portada a toda altura y fichas que explican cada medida en lenguaje claro.','avatar, portada de carrusel y plantilla de fichas','La semana\nen Moncloa','01 / 04 · Desliza','Resumen semanal','4:5'],
 video:['Portadas de vídeo vertical','El titular, los rótulos y los subtítulos se mantienen alejados de los controles de la aplicación.','portada, rótulo y cierre','Agenda\nen un minuto','Edición 01','Agenda de Gobierno','9:16']
};
const socialButtons = [...document.querySelectorAll('[data-social]')];
const socialArt = $('.social-art');
for (const button of socialButtons) button.addEventListener('click', () => {
 const key = button.dataset.social;
 if(socialArt.dataset.format===key) return;
 const [name, description, pieces, title, label, kicker, ratio] = formats[key];
 for (const item of socialButtons) item.setAttribute('aria-pressed',String(item===button));
 socialArt.dataset.format = key;
 $('#social-name').textContent=name; $('#social-description').textContent=description; $('#social-pieces').textContent=pieces;
 $('#social-art-text').replaceChildren(title.split('\n')[0],el('br'),title.split('\n')[1]); $('#social-art-label').textContent=label;
 $('#social-art-kicker').textContent=kicker; $('#social-ratio').textContent=ratio;
 $('#social-status').textContent=name+' · '+ratio;
 if(!reduced.matches) {
  const copy = $('.social-art-copy',socialArt);
  copy.getAnimations().forEach(animation => animation.cancel());
  copy.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'ease-out'});
 }
});

const mobile = $('.mobile'), mobileLinks = [...mobile.querySelectorAll('a')], desktopLinks = [...mastLinks.querySelectorAll('a')];
 mobileLinks.forEach(link => { link.draggable = false; });
mobile.addEventListener('dragstart', event => event.preventDefault());
const sectionHashes = mobileLinks.map(link=>link.hash);
const sections = sectionHashes.map(hash=>$(hash));
for(const link of [...mobileLinks,...desktopLinks]) {
 if(!link.getAttribute('href').startsWith('#')) continue;
 link.dataset.sectionHash=link.hash;
 if(view) link.href=viewLink(link.dataset.sectionHash);
}
let active = 0, motion = null, suppressClick = false;
const moveLens = (x, lift=1) => {
 mobile.style.setProperty('--x', x + 'px');
 mobile.style.setProperty('--lift', lift);
};
function selectTab(index) {
 active = index;
 const hash = sectionHashes[index];
 const desktopHash = $('#sobre').getBoundingClientRect().top<=Math.min(160, innerHeight/3) ? '#sobre' : hash;
 for (const [links,currentHash] of [[mobileLinks,hash],[desktopLinks,desktopHash]]) for (const link of links) {
  if (link.dataset.sectionHash === currentHash) link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 }
 if (!motion) moveLens(mobileLinks[index].offsetLeft-4);
}
let scrollFrame = 0;
const syncScroll = () => {
 scrollFrame = 0;
 if(view) {selectTab(sections.findIndex(section=>section.id===view)); return;}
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
  if(view) location.href=mobileLinks[index].href;
  else location.hash = sections[index].id;
  selectTab(index);
 } else selectTab(active);
});
mobile.addEventListener('click',event => { if (suppressClick) event.preventDefault(); });
syncScroll();

const seal = $('.seal'), svg = $('#seal-image'), canvas = $('#seal-canvas'), ctx = canvas.getContext('2d');
const RAMP = ' .:-=+*#%@';
const dots = document.createElement('canvas'), dotCtx = dots.getContext('2d');
const warmed = new Set();
let cells = [], frame = 0, last = 0, size = 0, spacing = 0;
function draw(time=0) {
 frame = 0;
 const dt = last ? Math.min(.09,(time-last)/1000) : .016; last=time;
 ctx.clearRect(0,0,size,size);
 ctx.drawImage(dots,0,0,size,size);
 ctx.font = Math.max(4, spacing*1.25) + 'px ui-monospace, monospace';
 ctx.textAlign='center'; ctx.textBaseline='middle';
 for (const cell of warmed) {
  cell.heat *= Math.exp(-dt*3/1.05);
  if (cell.heat < .04) { warmed.delete(cell); continue; }
  ctx.clearRect(cell.x-spacing/2,cell.y-spacing/2,spacing,spacing);
  ctx.fillStyle='#ffedc8';
  ctx.fillText(RAMP[Math.max(1,Math.round(cell.heat*9))],cell.x,cell.y);
 }
 if (warmed.size) frame=requestAnimationFrame(draw);
 else last=0;
}
function prepareSeal() {
 if (!ctx || !dotCtx || !svg.naturalWidth) return;
 if (frame) cancelAnimationFrame(frame);
 frame=0; last=0; warmed.clear();
 size = Math.round(seal.clientWidth);
 if (!size) return;
 const ratio=Math.min(3,devicePixelRatio||1);
 canvas.width=dots.width=Math.round(size*ratio);
 canvas.height=dots.height=Math.round(size*ratio);
 ctx.setTransform(canvas.width/size,0,0,canvas.height/size,0,0);
 dotCtx.setTransform(dots.width/size,0,0,dots.height/size,0,0);
 // Oversample the original linework before deciding the strength of each dot.
 const stamp=document.createElement('canvas'), n=Math.max(70,Math.round(size/3.6)), oversample=3;
 spacing=size/n;
 stamp.width=stamp.height=n*oversample;
 const sample=stamp.getContext('2d',{willReadFrequently:true});
 const factor=(stamp.width*.94)/Math.max(svg.naturalWidth,svg.naturalHeight);
 const w=svg.naturalWidth*factor,h=svg.naturalHeight*factor;
 sample.drawImage(svg,(stamp.width-w)/2,(stamp.height-h)/2,w,h);
 const rgba=sample.getImageData(0,0,stamp.width,stamp.height).data;
 cells=[];
 for(let y=0;y<n;y++) for(let x=0;x<n;x++){
  let coverage=0, light=0;
  for(let dy=0;dy<oversample;dy++) for(let dx=0;dx<oversample;dx++){
   const i=((y*oversample+dy)*stamp.width+x*oversample+dx)*4;
   const alpha=rgba[i+3]/255;
   coverage+=alpha;
   light+=alpha*(rgba[i]*.21+rgba[i+1]*.72+rgba[i+2]*.07)/255;
  }
  if(coverage<.9) continue;
  const tone=light/coverage;
  const opacity=coverage/(oversample*oversample);
  const cell={x:(x+.5)*spacing,y:(y+.5)*spacing,heat:0};
  cells.push(cell);
  dotCtx.fillStyle='rgba(232,240,255,'+((.23+.77*tone)*Math.sqrt(opacity))+')';
  dotCtx.beginPath();
  dotCtx.arc(cell.x,cell.y,spacing*(.21+.18*tone)*Math.sqrt(opacity),0,Math.PI*2);
  dotCtx.fill();
 }
 if (!cells.length) return;
 canvas.hidden=false; seal.classList.add('live'); draw();
}
if (ctx && dotCtx) {
 if (svg.complete) prepareSeal();
 else svg.addEventListener('load',prepareSeal,{once:true});
 new ResizeObserver(prepareSeal).observe(seal);
 reduced.addEventListener('change',prepareSeal);
 canvas.addEventListener('pointermove',event => {
  if (reduced.matches) return;
  const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top,radius=Math.max(20,size*.115);
  for (const cell of cells) {
   const d=Math.hypot(cell.x-x,cell.y-y);
   if(d<radius) {
    cell.heat=Math.min(1,cell.heat+(1-d/radius)*.95);
    warmed.add(cell);
   }
  }
  if(warmed.size && !frame)frame=requestAnimationFrame(draw);
 });
}
