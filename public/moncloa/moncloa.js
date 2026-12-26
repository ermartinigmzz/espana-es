import {events} from './archivo.js';
import {gabinete} from './gabinete.js';
import {noticias} from './noticias.js';

const $ = (selector, root = document) => root.querySelector(selector);
const el = (tag, text, cls) => {
 const node = document.createElement(tag);
 if (text) node.textContent = text;
 if (cls) node.className = cls;
 return node;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const viewLabels = new Map([
 ['actualidad','Actualidad'], ['ejecutivo','El Gobierno'], ['noticia','Noticia'], ['agenda','Agenda'], ['redes','Estudio de redes'], ['traspaso','Traspaso de poderes'], ['propuesta','La propuesta']
]);
const params = new URLSearchParams(location.search);
const requestedView = params.get('vista');
const view = viewLabels.has(requestedView) ? requestedView : null;
function viewLink(href, date) {
 if(!href.startsWith('#')) return href;
 const destination = href.slice(1);
 if(destination==='inicio') return view ? '/moncloa/' : href;
 if(!viewLabels.has(destination)) return href;
 if(destination===view && !date) return '#contenido';
 const target = new URLSearchParams({vista:destination});
 if(date) target.set('fecha',date);
 return '?'+target.toString();
}
// Las tarjetas enlazan a la nota oficial en el HTML y, con JavaScript, a la página propia.
for(const article of document.querySelectorAll('[data-noticia]')) $('a',article).href='?vista=noticia&id='+article.dataset.noticia;
const newsDate = new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeZone:'UTC'});
const newsLink = (text,href,cls) => {const a=el('a',text,cls);a.href=href;return a;};
function renderNews() {
 const slug = params.get('id'), item = Object.hasOwn(noticias,slug) ? noticias[slug] : null, page = $('#noticia');
 const heading = el('header','','noticia-cabecera');
 page.append(heading);
 if(!item) {
  heading.append(el('h2','No encontramos esta noticia'),el('p','Puede que el enlace esté incompleto.','noticia-entradilla'),newsLink('Ver toda la actualidad','?vista=actualidad','boton-oscuro'));
  return;
 }
 const meta = el('p','','press-meta'), date = el('time',newsDate.format(new Date(item.fecha)));
 date.dateTime = item.fecha;
 meta.append(el('span',item.tema),date);
 heading.append(meta,el('h2',item.titulo),el('p',item.entradilla,'noticia-entradilla'));
 if(item.imagen) {
  const figure = el('figure','','noticia-imagen'), image = el('img');
  image.src = item.imagen.src; image.alt = item.imagen.alt;
  if(item.imagen.foco) image.style.objectPosition = item.imagen.foco;
  figure.append(image,el('figcaption',item.imagen.pie));
  page.append(figure);
 }
 if(item.cifras) {
  const figures = el('dl','','noticia-cifras');
  for(const [value,label] of item.cifras) {const pair=el('div');pair.append(el('dt',label),el('dd',value));figures.append(pair);}
  page.append(figures);
 }
 const layout = el('div','','noticia-columnas'), body = el('div','','noticia-texto'), aside = el('aside','','noticia-lateral');
 for(const [title,paragraphs] of item.cuerpo) body.append(el('h3',title),...paragraphs.map(text => el('p',text)));
 if(item.enlace) body.append(newsLink(...item.enlace,'boton-oscuro'));
 if(item.claves) {
  const keys = el('ul'); keys.append(...item.claves.map(text => el('li',text)));
  aside.append(el('h3','En claro'),keys);
 }
 const sources = el('ul','','noticia-fuentes');
 sources.append(...item.fuentes.map(([name,href]) => {const li=el('li');li.append(newsLink(name+' ↗',href));return li;}));
 aside.append(el('h3','Fuentes oficiales'),sources,el('p','Texto de muestra de España.es a partir de las notas enlazadas. No es una publicación de La Moncloa.','noticia-aviso'));
 layout.append(body,aside);
 const more = el('section','','noticia-mas'), list = el('ul');
 list.append(...Object.entries(noticias).filter(([key,other]) => key!==slug && other.imagen).slice(0,3).map(([key,other]) => {
  const li = el('li'), title = el('h3'); title.append(newsLink(other.titulo,'?vista=noticia&id='+key));
  if(other.imagen) li.append(Object.assign(el('img'),{src:other.imagen.src,alt:'',loading:'lazy'}));
  li.append(el('p',other.tema+' · '+newsDate.format(new Date(other.fecha))),title); return li;
 }));
 more.append(el('h2','Más noticias'),list);
 page.append(layout,more);
}
if(view==='noticia') renderNews();
// La noticia pertenece a Actualidad en los menús.
const menuView = view==='noticia' ? 'actualidad' : view;
if(view) {
 document.body.dataset.view = view;
 const pageName = $('h2',document.getElementById(view)).textContent;
 document.title = (view==='noticia' ? pageName : viewLabels.get(view))+' · La Moncloa · España.es';
 for(const section of document.querySelectorAll('main > section, #noticia')) section.hidden=section.id!==view;
 $('.view-path').hidden=false;
 if(view==='noticia') $('.view-path a').after(Object.assign(el('span','/'),{ariaHidden:'true'}),newsLink('Actualidad','?vista=actualidad'));
 $('#view-label').textContent=viewLabels.get(view);
 const sectionHeading = $('h2',document.getElementById(view));
 const pageHeading = el('h1',sectionHeading.textContent);
 if(sectionHeading.id) pageHeading.id=sectionHeading.id;
 sectionHeading.replaceWith(pageHeading);
 $('.mast-brand').href='/moncloa/';
 $('.footer-base a').href='#contenido';
}

const masthead = $('.masthead');
const mastLinks = $('#mast-links');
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
 ejecutivo: [['Presidente del Gobierno',gabinete[0].bio], ['Gobierno completo','?vista=ejecutivo'], ['Composición oficial','https://www.lamoncloa.gob.es/gobierno/composiciondelgobierno/Paginas/index.aspx']],
 actualidad: [['Sala de prensa','#actualidad'], ['Últimas noticias de La Moncloa','https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/Paginas/index.aspx']],
 agenda: [['Cuaderno de Moncloa','#agenda'], ['Agenda oficial','https://www.lamoncloa.gob.es/gobierno/agenda/Paginas/index.aspx']],
 redes: [['Estudio de redes','?vista=redes']],
 traspaso: [['Seguimiento paso a paso','#traspaso'], ['Constitución: el nombramiento del Gobierno','https://www.lamoncloa.gob.es/espana/leyfundamental/paginas/titulo_cuarto.aspx']],
 propuesta: [['Sobre la propuesta','#propuesta'], ['España.es','/'], ['Web oficial','https://www.lamoncloa.gob.es/Paginas/index.aspx']]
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
const searchLabels = {section:'Sección', news:'Noticia', member:'Gobierno', agenda:'Agenda'};
const searchFilters = [...document.querySelectorAll('[data-search-kind]')];
const sectionIndex = [
 {name:'Sala de prensa',href:'#actualidad',detail:'Actualidad y noticias'},
 {name:'El Gobierno',href:'?vista=ejecutivo',detail:'Gobierno, ministros y cargos'},
 {name:'Cuaderno de Moncloa',href:'#agenda',detail:'Calendario y actos'},
 {name:'Traspaso de poderes',href:'#traspaso',detail:'Pasos, fechas y fuentes del relevo de Gobierno'},
 {name:'Estudio de redes',href:'?vista=redes',detail:'X, Instagram y vídeo'},
 {name:'Sobre la propuesta',href:'#propuesta',detail:'Proyecto de España.es'}
].map(item => ({...item,kind:'section'}));
let searchIndex;
let searchKind = 'all';
function getSearchIndex() {
 return searchIndex ??= [
  ...sectionIndex,
  ...[...document.querySelectorAll('.news article')].map(article => ({name:$('a',article).textContent, detail:[...$('.press-meta',article).children].map(n=>n.textContent).join(' · '), keywords:article.dataset.claves+' '+$('.press-resumen',article).textContent+' '+(noticias[article.dataset.noticia]?.entradilla??''), href:$('a',article).href, kind:'news'})),
  ...gabinete.map(member => ({name:member.name, detail:member.role, href:member.bio,kind:'member'})),
  ...Object.entries(events).flatMap(([date,acts]) => acts.map(([time,type,name,who,where]) => ({
   name,detail:`${fmt.format(agendaDate(date))} · ${[time,who,where].filter(Boolean).join(' · ')}`,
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
const inertAreas = [$('.skip'), $('.aviso'), $('.edition'), $('main'), $('footer'), $('.mobile')];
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
  masthead.style.setProperty('--panel-height',innerHeight-masthead.getBoundingClientRect().bottom+'px');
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
 if(target.id==='agenda' && Object.hasOwn(events,link.dataset.agendaDate)) {
  selected = agendaDate(link.dataset.agendaDate);
  renderAgenda(true);
 }
 if(location.hash!==link.hash) history.pushState(null,'',link.hash);
 target.scrollIntoView();
 const heading = $('h1,h2,summary',target.id==='contenido' && view ? document.getElementById(view) : target);
 if(heading) {heading.tabIndex = -1; heading.focus({preventScroll:true});}
});
const roster = $('#roster');
const rosterSearch = $('#roster-search');
const rosterEntries = gabinete.map((member, index) => {
 const item = el('li'), link = el('a'), photo = el('img'), name = el('h3',member.name);
 link.href = member.bio; photo.src = member.photo; photo.alt = ''; photo.width = 500; photo.height = 333; photo.loading = 'lazy';
 link.append(photo,name); item.append(link,el('p',member.role.replace(/ en funciones$/,'')));
 if(index>3) item.dataset.full = '';
 roster.append(item);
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

const filters = [...document.querySelectorAll('[data-filtro]')], articles = [...document.querySelectorAll('.news article')];
$('.filtros').hidden = false;
for(const button of filters) button.addEventListener('click',() => {
 const topic = button.dataset.filtro;
 filters.forEach(item => item.setAttribute('aria-pressed',String(item===button)));
 articles.forEach(article => {article.hidden = topic!=='todo' && !article.dataset.tema.split(' ').includes(topic);});
 $('.news-grid').toggleAttribute('data-filtrada',topic!=='todo');
 $('.news-grid').toggleAttribute('data-sin-portada',articles[0].hidden);
 const total = articles.filter(article => !article.hidden).length;
 $('#filtro-estado').textContent = total===1 ? '1 noticia' : total+' noticias';
});

const icons = {Consejo:'▣',Jornada:'✦',Traspaso:'⇄',Viaje:'↗',Encuentro:'✎',Acto:'★',Cultura:'♫',Reunión:'●'};
const fmt = new Intl.DateTimeFormat('es-ES',{dateStyle:'full',timeZone:'UTC'});
const rangeFmt = new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const monthFmt = new Intl.DateTimeFormat('es-ES',{month:'long',year:'numeric',timeZone:'UTC'});
const makeDate = (y,m,d) => new Date(Date.UTC(y,m,d));
const agendaDate = iso => new Date(iso+'T00:00:00Z');
const shift = (date,days) => makeDate(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+days);
const monday = date => shift(date,-((date.getUTCDay()+6)%7));
const iso = date => date.toISOString().slice(0,10);
const requestedDate = params.get('fecha');
const validDate = /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && Number.isFinite(+agendaDate(requestedDate)) && iso(agendaDate(requestedDate))===requestedDate;
const archiveDays=Object.keys(events).sort();
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(new Date());
const defaultDay=archiveDays.find(day=>day>=today) ?? archiveDays.at(-1);
let selected = view==='agenda' && validDate ? agendaDate(requestedDate) : agendaDate(defaultDay), showMonth = false;
const officialAgenda = key => 'https://www.lamoncloa.gob.es/gobierno/agenda/Paginas/agenda.aspx?d='+key.replaceAll('-','');
// Los actos de las Cortes Generales llevan su propio escudo en lugar del logotipo de La Moncloa.
const esCortes = ([,type,title,who]) => type==='Cortes' || /cortes generales/i.test(title+' '+who);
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
 const soloCortes = dayEvents.length>0 && dayEvents.every(esCortes), stamp = $('.agenda-stamp');
 stamp.toggleAttribute('data-cortes',soloCortes);
 const soloRey = dayEvents.length>0 && dayEvents.every(act => act[1]==='Casa Real');
 $('img',stamp).src = soloCortes ? '/moncloa/assets/cortes-generales.webp' : soloRey ? '/moncloa/assets/escudo.svg' : '/moncloa/assets/moncloa.svg';
 $('span',stamp).textContent = soloCortes ? 'Cortes Generales' : soloRey ? 'Casa Real' : 'La Moncloa';
 for (const act of dayEvents) {
  const [time,type,title,who,where,source] = act, cortes = esCortes(act);
  const article = el('article','','event');
  const sticker = el('span', '', 'sticker'); const badge = el('img'); badge.alt=''; badge.src=cortes ? '/moncloa/assets/cortes-generales.webp' : type==='Casa Real' ? '/moncloa/assets/escudo.svg' : '/moncloa/assets/moncloa.svg';
  sticker.toggleAttribute('data-cortes',cortes);
  sticker.append(badge, document.createTextNode(cortes ? 'Cortes Generales' : (icons[type] || '•') + ' ' + type));
  const link = el('a',source && !/\.(gob|congreso|senado|casareal)\.es\//.test(source) ? 'Fuente: prensa ↗' : 'Fuente oficial ↗'); link.href=source || officialAgenda(key);
  const hour = el(time?'time':'span',time||'Sin hora','event-time'); if(time) hour.dateTime = time;
  const top = el('div','','event-top'); top.append(sticker,hour);
  article.append(top, el('h5', title), el('p', who), ...(where ? [el('p', where,'event-place')] : []), link); list.append(article);
 }
 if (view==='agenda' && animate) {
  const url=new URL(location.href);
  url.searchParams.set('fecha',key);
  history.replaceState(history.state,'',url);
 }
 if (!dayEvents.length) {
  const empty=el('div','','event-empty');
  empty.append(el('p','No hay actos de la selección para este día.'));
  const before=archiveDays.filter(day=>day<key).at(-1);
  const after=archiveDays.find(day=>day>key);
  for(const day of [before,after].filter(Boolean)){
   const jump=el('button',(day===before?'← ':'')+rangeFmt.format(agendaDate(day))+(day===after?' →':''));
   jump.type='button';
   jump.addEventListener('click',()=>{
    selected=agendaDate(day);renderAgenda(true);
    $('#calendar [aria-pressed=true]').focus();
   });
   empty.append(jump);
  }
  list.append(empty);
 }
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

// En la portada se ven los tres actos más próximos; si ya han pasado todos, los tres últimos.
const upcoming = archiveDays.flatMap(day => events[day].map(act => [day,...act]));
// Los actos de hoy salen del resumen una hora después de empezar.
const haceUnaHora = new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'}).format(Date.now()-3600000);
const firstUpcoming = upcoming.findIndex(([day,time]) => day>today || (day===today && (!time || time>=haceUnaHora || haceUnaHora>='23:00')));
const summaryStart = Math.max(0,Math.min(firstUpcoming<0 ? Infinity : firstUpcoming, upcoming.length-3));
$('#agenda-resumen').replaceChildren(...upcoming.slice(summaryStart,summaryStart+3).map(([day,time,,title,who,where]) => {
 const item = el('li'), when = el('time',new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(agendaDate(day)));
 when.dateTime = day;
 const link = el('a',title); link.href = '?vista=agenda&fecha='+day;
 const heading = el('h3'); heading.append(link);
 item.append(when,heading,el('p',[day===today?'Hoy':'',time||'Sin hora',who,where].filter(Boolean).join(' · ')));
 return item;
}));

const mobile = $('.mobile'), mobileLinks = [...mobile.querySelectorAll('a')], desktopLinks = [...mastLinks.querySelectorAll('a')];
 mobileLinks.forEach(link => { link.draggable = false; });
mobile.addEventListener('dragstart', event => event.preventDefault());
const sectionHashes = mobileLinks.map(link=>link.hash);
const sections = sectionHashes.map(hash=>$(hash));
const desktopSections = desktopLinks.map(link=>$(link.hash));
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
 mobile.toggleAttribute('data-fuera',index<0);
 active = Math.max(0,index);
 index = active;
 const hash = sectionHashes[index];
 const reached = desktopSections.filter(section => section.getBoundingClientRect().top<=Math.min(160, innerHeight/3)).at(-1);
 const desktopHash = view ? '#'+menuView : reached ? '#'+reached.id : '#inicio';
 for (const [links,currentHash] of [[mobileLinks,mobile.hasAttribute('data-fuera') ? '' : hash],[desktopLinks,desktopHash]]) for (const link of links) {
  if (link.dataset.sectionHash === currentHash) link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 }
 if (!motion) moveLens(mobileLinks[index].offsetLeft-4);
}
let scrollFrame = 0;
const syncScroll = () => {
 scrollFrame = 0;
 if(view) {selectTab(sections.findIndex(section=>section.id===menuView)); return;}
 let index = 0;
 sections.forEach((section,i) => {if(section.getBoundingClientRect().top <= Math.min(160, innerHeight/3)) index=i;});
 selectTab(index);
};
const queueScroll = () => { if (!scrollFrame) scrollFrame=requestAnimationFrame(syncScroll); };
// La cinta repite su texto para avanzar sin huecos. Solo la primera copia es accesible.
const ribbon = $('.cinta');
ribbon.after(...Array.from({length:7},() => {const copy=ribbon.cloneNode(true);copy.ariaHidden='true';return copy;}));
// La cabecera va sobre la foto y pasa a blanca y compacta al desplazarse.
const syncMasthead = () => {
 // Margen entre encoger y crecer, para que no parpadee si la página se detiene en el límite.
 const pinned = $('.aviso').offsetHeight + $('.edition').offsetHeight;
 masthead.toggleAttribute('data-stuck',scrollY > pinned + (masthead.hasAttribute('data-stuck') ? 4 : 24));
};
addEventListener('scroll',syncMasthead,{passive:true});
syncMasthead();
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
