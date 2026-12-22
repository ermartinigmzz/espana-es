import {events} from './archivo.js';
const root = document.querySelector('#social-editor');
const canvas = document.querySelector('#social-canvas');
const ctx = canvas?.getContext('2d');
const presets = {
 x:{name:'X', w:1600,h:900,ratio:'16:9',kicker:'Sala de prensa',title:'Consejo de Ministros',detail:'Texto de ejemplo para probar la plantilla.',edition:'Ejemplo de diseño',layout:'photo',palette:'navy',image:'press',x:52,y:39},
 ig:{name:'Instagram',w:1080,h:1350,ratio:'4:5',kicker:'Resumen semanal',title:'La semana en Moncloa',detail:'Una selección de actos y noticias.',edition:'Carrusel · 01 / 04',layout:'split',palette:'wine',image:'building',x:57,y:48},
 video:{name:'Portada de vídeo',w:1080,h:1920,ratio:'9:16',kicker:'Agenda de Gobierno',title:'La agenda en un minuto',detail:'',edition:'Edición 01',layout:'photo',palette:'green',image:'building',x:58,y:49}
};
for(const preset of Object.values(presets)) preset.zoom=100;
const palettes = {
 navy:{base:'#101d30',second:'#253e5c',ink:'#142534',paper:'#f8f2e5',light:'#fffaf0',accent:'#ffcf83',line:'#9db3c7'},
 wine:{base:'#301824',second:'#6a3240',ink:'#432334',paper:'#fff1eb',light:'#fff5ed',accent:'#ffc8a7',line:'#e6aca4'},
 green:{base:'#142923',second:'#35564c',ink:'#1a352d',paper:'#edf3e6',light:'#f6fff5',accent:'#c9dfa5',line:'#aac5b4'}
};
const defaults = {building:'/moncloa/assets/hero.webp',press:'/moncloa/assets/prensa.webp'};
const fieldLimits = {kicker:45,title:100,detail:150,edition:45};
const storeKey = 'espanaes:moncloa-redes:2';
let saved;
try {saved = JSON.parse(localStorage.getItem(storeKey));} catch {}
const isChoice = (value,choices) => typeof value==='string' && choices.includes(value);
const clampPosition = (value,fallback) => typeof value==='number' && Number.isFinite(value) ? Math.min(100,Math.max(0,value)) : fallback;
function readDraft(key) {
 const base=presets[key], draft=saved?.[key];
 if(!draft || typeof draft!=='object') return {...base};
 const result={...base};
 for(const [name,max] of Object.entries(fieldLimits)) if(typeof draft[name]==='string') result[name]=draft[name].slice(0,max);
 if(isChoice(draft.layout,['photo','split','type'])) result.layout=draft.layout;
 if(isChoice(draft.palette,Object.keys(palettes))) result.palette=draft.palette;
 if(isChoice(draft.image,['building','press','none'])) result.image=draft.image;
 for(const name of ['x','y']) result[name]=clampPosition(draft[name],base[name]);
 if(Number.isFinite(draft.zoom)) result.zoom=Math.max(100,Math.min(250,draft.zoom));
 return result;
}
const drafts = Object.fromEntries(Object.keys(presets).map(key=>[key,readDraft(key)]));
const customImages = new Map(), imageCache = new Map(), uploadGeneration = new Map();
const fields = Object.fromEntries([...Object.keys(fieldLimits),'layout','palette','image','x','y','zoom'].map(key=>[key,document.querySelector('#social-'+key)]));
const status=document.querySelector('#social-status');
let selected='x', frame=0, revision=0, downloading=false;

function loadImage(url) {
 if(!imageCache.has(url)) imageCache.set(url,new Promise((resolve,reject)=>{
  const img = new Image();
  img.onload=()=>resolve(img);
  img.onerror=reject;
  img.src=url;
 }));
 return imageCache.get(url);
}
const fonts = Promise.all(['400 20px "Instrument Serif"','400 20px Inter','700 20px Inter'].map(f=>document.fonts.load(f))).catch(()=>{});
const logo = () => loadImage('/moncloa/assets/moncloa.svg').catch(()=>null);
function notify(message,error=false) {
 status.textContent=message;
 status.toggleAttribute('data-error',error);
}
function saveDrafts() {
 try {localStorage.setItem(storeKey,JSON.stringify(Object.fromEntries(Object.entries(drafts).map(([key,draft])=>[key,{...draft,image:draft.image==='custom'?presets[key].image:draft.image}]))));} catch {}
}
function font(size, serif=false, weight=400) {
 return weight+' '+Math.round(size)+'px '+(serif?'"Instrument Serif", Georgia, serif':'Inter, system-ui, sans-serif');
}
function trimLine(line,width) {
 if(ctx.measureText(line).width<=width) return line;
 const chars=Array.from(line);
 while(chars.length && ctx.measureText(chars.join('')+'…').width>width) chars.pop();
 return chars.join('')+'…';
}
function wrap(text,width) {
 const lines=[];
 for(const raw of text.trim().split(/\n/)){
  let line='';
  for(const word of raw.trim().split(/\s+/).filter(Boolean)){
   const combined=line ? line+' '+word : word;
   if(ctx.measureText(combined).width<=width){line=combined;continue;}
   if(line){lines.push(line);line='';}
   for (const char of Array.from(word)) {
    if(ctx.measureText(line+char).width>width && line){lines.push(line);line='';}
    line+=char;
   }
  }
  lines.push(line);
 }
 return lines;
}
function setWrapped(text,width,maxLines,size,minimum,serif=false,weight=400) {
 let lines;
 do {
  ctx.font=font(size,serif,weight);
  lines=wrap(text,width);
  if(lines.length<=maxLines || size<=minimum) break;
  size=Math.max(minimum,size*.9);
 }while(true);
 const clipped=lines.length>maxLines;
 if(clipped) {
  lines=lines.slice(0,maxLines);
  lines[maxLines-1]=trimLine(lines[maxLines-1]+'…',width);
 }
 return {lines,size,clipped};
}
function paintPhoto(image,w,h,x,y,focusX,focusY,zoom) {
 if(!image) return;
 const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight)*zoom/100;
 const sw=w/scale, sh=h/scale;
 ctx.drawImage(image,(image.naturalWidth-sw)*focusX/100,(image.naturalHeight-sh)*focusY/100,sw,sh,x,y,w,h);
}
// La marca cruza toda la pieza para que no se pueda quitar recortando un borde.
function paintWatermark(w,h,color) {
 ctx.save();
 ctx.translate(w/2,h/2); ctx.rotate(-Math.PI/7);
 ctx.font=font(Math.min(w,h)*.062,false,700);
 ctx.fillStyle=color; ctx.globalAlpha=.24; ctx.textAlign='center'; ctx.textBaseline='middle';
 const text='PROTOTIPO NO OFICIAL', stepX=ctx.measureText(text).width*1.25, stepY=Math.min(w,h)*.26, reach=Math.hypot(w,h)/2;
 for(let row=-Math.ceil(reach/stepY);row<=Math.ceil(reach/stepY);row++)
  for(let col=-Math.ceil(reach/stepX)-1;col<=Math.ceil(reach/stepX)+1;col++) ctx.fillText(text,(col+(row%2 ? .5 : 0))*stepX,row*stepY);
 ctx.restore();
}
function drawPiece(key,draft,image,mark) {
 const {w,h}=presets[key], p=palettes[draft.palette];
 if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
 ctx.textBaseline='top';
 const x=Math.round(w*(key==='video'?.12:.082)), right=w-x;
 const width=right-x;
 const top=Math.round(h*(key==='video'?.125:.09));
 const bottom=Math.round(h*(key==='video'?.20:key==='x'?.125:.11));
 const type=draft.layout==='type';
 const split=draft.layout==='split' && image;
 const paper=split||type;
 const photoHeight=h*(key==='x'?.40:.48);
 const color=paper?p.ink:p.light;
 const small=w*(key==='x'?.015:.021);
 const blockTop=split ? photoHeight+h*.04 : type ? h*.27 : h*(key==='x'?.28:key==='video'?.41:.39);
 const bg=ctx.createLinearGradient(0,0,w,h);
 bg.addColorStop(0,p.second); bg.addColorStop(1,p.base);
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 if(split){
  paintPhoto(image,w,photoHeight,0,0,draft.x,draft.y,draft.zoom);
  ctx.fillStyle='#08152286';ctx.fillRect(0,0,w,photoHeight);
 } else if(!type && image){
  paintPhoto(image,w,h,0,0,draft.x,draft.y,draft.zoom);
  const veil=ctx.createLinearGradient(0,0,0,h);
  veil.addColorStop(0,'#0b1528b8');veil.addColorStop(.24,'#0b152873');veil.addColorStop(.48,p.base+'d9');veil.addColorStop(1,p.base);
  ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
 }
 if(paper){ctx.fillStyle=p.paper;ctx.fillRect(0,split?photoHeight:0,w,h);}
 if(type && mark) {
  ctx.save();
  ctx.globalAlpha=.055;
  const span=w*.67;
  ctx.drawImage(mark,w-span*.79,h-bottom-span*.63,span,span*.72);
  ctx.restore();
 }
 if(!paper && !image) {
  ctx.strokeStyle=p.line+'48';ctx.lineWidth=2;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(w*.93,h*.05,w*(.25+i*.045),0,Math.PI*2);ctx.stroke();}
 }
 ctx.strokeStyle=paper?p.ink+'53':p.line+'75';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(x,h-bottom-small*1.1);ctx.lineTo(right,h-bottom-small*1.1);ctx.stroke();
 const headerColor=type?p.ink:p.light;
 ctx.fillStyle=headerColor;
 if(mark) {
  const size=small*2.35;
  if(!type) ctx.filter='brightness(0) invert(1)';
  ctx.drawImage(mark,x,top,size,size*.72);
  ctx.filter='none';
 }
 ctx.font=font(small,false,750);
 ctx.fillText('LA MONCLOA · PROTOTIPO',x+(mark?small*2.8:0),top+small*.31);
 ctx.fillStyle=paper?p.ink:p.accent;
 ctx.fillRect(x,blockTop,small*2.2,Math.max(3,small*.15));
 if(draft.kicker.trim()){
  ctx.font=font(small*.95,false,760);
  ctx.fillText(trimLine(draft.kicker.trim().toLocaleUpperCase('es'),width),x,blockTop+small*.7);
 }
 const titleY=blockTop+small*(draft.kicker.trim()?2.45:1.55);
 const textBottom=h-bottom-small*2.35;
 const bodySize=small*1.22;
 const {lines:bodyLines,clipped:bodyClipped}=setWrapped(draft.detail,width,3,bodySize,bodySize*.8);
 const bodySpace=draft.detail.trim() ? bodyLines.length*bodySize*1.16+small*.85 : 0;
 const titleSpace=Math.max(small*2,textBottom-titleY-bodySpace);
 let titleSize=Math.min(w*(key==='x'?.080:.105),titleSpace*.88);
 const titleText=draft.title.trim();
 const minTitle=small*1.25;
 let fitted;
 do {
  fitted=setWrapped(titleText,width,4,titleSize,Math.min(titleSize,minTitle),true);
  if(fitted.size*1.045*fitted.lines.length<=titleSpace || titleSize<=minTitle) break;
  titleSize=Math.max(minTitle,titleSize*.86);
 }while(true);
 ctx.fillStyle=color;
 ctx.font=font(fitted.size,true);
 let y=titleY;
 for(const line of fitted.lines){ctx.fillText(line,x,y);y+=fitted.size*1.045;}
 if(draft.detail.trim()){
  y+=small*.7;
  const body=setWrapped(draft.detail,width,3,bodySize,bodySize*.8);
  ctx.font=font(body.size);
  for(const line of body.lines){ctx.fillText(line,x,y);y+=body.size*1.18;}
 }
 ctx.font=font(small*.94,false,760);
 const edition=trimLine(draft.edition.trim(),width*.46);
 ctx.fillText(edition,x,h-bottom);
 const warning=document.querySelector('#social-warning');
 warning.hidden=!(bodyClipped || fitted.clipped || edition!==draft.edition.trim());
 warning.textContent=warning.hidden?'':'Parte del texto se acorta con puntos suspensivos. Revisa la pieza antes de descargar.';
 ctx.textAlign='right';
 ctx.fillText('NO OFICIAL',right,h-bottom);
 ctx.textAlign='left';
 paintWatermark(w,h,paper?p.ink:p.light);
 canvas.setAttribute('aria-label',presets[key].name+' · '+(titleText||'Sin titular')+' · Propuesta no oficial');
}
function requestDraw() {
 revision++;
 if(frame) cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{frame=0;void renderLatest();});
}
function renderLatest() {
 const version=++revision, key=selected, draft={...drafts[key]};
 const url=draft.layout==='type' ? null : draft.image==='custom' ? customImages.get(key) : defaults[draft.image];
 return Promise.all([url ? loadImage(url).catch(()=>null) : null,logo(),fonts]).then(([image,mark])=>{
  if(version!==revision) return false;
  drawPiece(key,draft,image,mark);
  return true;
 });
}
function syncControls() {
 const draft=drafts[selected], {w,h,ratio}=presets[selected];
 for(const [key,input] of Object.entries(fields)) input.value=draft[key];
 fields.image.querySelector('[value=custom]').hidden=!customImages.has(selected);
 document.querySelector('#social-ratio').textContent=ratio;
 document.querySelector('#social-size').textContent=w+' × '+h+' px';
 document.querySelector('.social-art').dataset.format=selected;
 document.querySelector('#social-position').hidden=draft.layout==='type'||draft.image==='none';
 document.querySelector('#social-zoom-row').hidden=document.querySelector('#social-position').hidden;
 document.querySelector('#zoom-value').textContent=draft.zoom+' %';
 if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
}
if(root && ctx && new URLSearchParams(location.search).get('vista')==='redes') {
 root.hidden=false;
 const undo=root.querySelector('#social-undo');
 const source=root.querySelector('#social-source'), apply=root.querySelector('#social-apply');
 const summary=root.querySelector('#social-summary');
 const historyByFormat={x:[],ig:[],video:[]};
 let editing=null;
 function checkpoint(field=null) {
  if(field && editing===field) return;
  editing=field;
  const stack=historyByFormat[selected];
  stack.push({...drafts[selected]});
  if(stack.length>30) stack.shift();
  undo.disabled=false;
 }
 undo.addEventListener('click',()=>{
  const stack=historyByFormat[selected];
  if(!stack.length) return;
  editing=null;
  uploadGeneration.set(selected,(uploadGeneration.get(selected)||0)+1);
  drafts[selected]=stack.pop();
  undo.disabled=!stack.length;
  syncControls();saveDrafts();requestDraw();
  notify('Último cambio deshecho.');
 });
 const sources=new Map();
 function addGroup(label,items){
  const group=document.createElement('optgroup');group.label=label;
  for(const [id,item] of items){
   sources.set(id,item);
   group.append(new Option(item.label,id));
  }
  source.append(group);
 }
 addGroup('Otros formatos',Object.keys(presets).map(key=>['draft-'+key,{label:presets[key].name,read:()=>drafts[key]}]));
 addGroup('Actualidad',[...document.querySelectorAll('.news-grid article')].map((article,i)=>{
  const title=article.querySelector('a').textContent;
  const kicker=article.querySelector('.press-meta span').textContent;
  const edition='Archivo · '+article.querySelector('time').textContent;
  return ['news-'+i,{label:title,read:()=>({title,kicker,edition,detail:''})}];
 }));
 const dateFmt=new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeZone:'UTC'});
 addGroup('Agenda',Object.entries(events).flatMap(([day,acts])=>acts.map(([time,type,title,who,where],i)=>{
  const date=dateFmt.format(new Date(day+'T00:00:00Z'));
  return [day+'-'+i,{label:date+' · '+title,read:()=>({title,kicker:type,edition:'Archivo · '+date,detail:[time,who,where].filter(Boolean).join(' · ')})}];
 })));
 function resetSource(){
  source.value='';apply.disabled=true;summary.textContent='';
  for(const option of source.options) option.disabled=option.value==='draft-'+selected;
  undo.disabled=!historyByFormat[selected].length;
  editing=null;
 }
 resetSource();
 source.addEventListener('change',()=>{
  const item=sources.get(source.value)?.read();
  apply.disabled=!item;
  summary.textContent=item?[item.title,item.detail,item.edition].filter(Boolean).join(' · '):'';
 });
 apply.addEventListener('click',()=>{
  const item=sources.get(source.value)?.read();
  if(!item) return;
  checkpoint();
  for(const [name,max] of Object.entries(fieldLimits)) drafts[selected][name]=item[name].slice(0,max);
  resetSource();syncControls();saveDrafts();requestDraw();
  notify('Textos aplicados. Se conservan el diseño y la imagen.');
 });
 const buttons=[...root.querySelectorAll('[data-social]')];
 for(const button of buttons) button.addEventListener('click',()=>{
  if(button.dataset.social===selected) return;
  selected=button.dataset.social;resetSource();
  buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
  syncControls();
  notify(presets[selected].name+' · '+presets[selected].w+' × '+presets[selected].h+' px');
  requestDraw();
 });
 for(const [key,input] of Object.entries(fields)) input.addEventListener('input',()=>{
  checkpoint(input.tagName==='SELECT'?null:input);
  drafts[selected][key]=input.type==='range'?Number(input.value):input.value;
  if(key==='zoom') document.querySelector('#zoom-value').textContent=input.value+' %';
  if(key==='layout'||key==='image') syncControls();
  saveDrafts();
  requestDraw();
 });
 root.addEventListener('focusout',()=>{editing=null;});
 root.querySelector('form').addEventListener('submit',event=>event.preventDefault());
 root.querySelector('#social-guide').addEventListener('change',event=>{
  root.querySelector('.social-safe').hidden=!event.target.checked;
 });
 const releaseCustom = key => {
  const url=customImages.get(key);
  if(url){URL.revokeObjectURL(url);imageCache.delete(url);customImages.delete(key);}
 };
 root.querySelector('#social-file').addEventListener('change',async event=>{
  const file=event.target.files?.[0], key=selected;
  event.target.value='';
  if(!file) return;
  if(!isChoice(file.type,['image/jpeg','image/png','image/webp'])||file.size>12*1024*1024){
   notify('Elige una imagen JPG, PNG o WebP de hasta 12 MB.',true);
   return;
  }
  const token=(uploadGeneration.get(key)||0)+1;
  uploadGeneration.set(key,token);
  const url=URL.createObjectURL(file);
  try {
   const img=await loadImage(url);
   if(img.naturalWidth*img.naturalHeight>32000000) throw Error();
   if(uploadGeneration.get(key)!==token){URL.revokeObjectURL(url);imageCache.delete(url);return;}
   if(customImages.has(key)){
    historyByFormat[key]=historyByFormat[key].filter(d=>d.image!=='custom');
   }
   if(selected===key && drafts[key].image!=='custom') checkpoint();
   releaseCustom(key);
   customImages.set(key,url);
   drafts[key].image='custom';
   if(drafts[key].layout==='type') drafts[key].layout='photo';
   saveDrafts();
   if(selected===key){
    undo.disabled=!historyByFormat[key].length;
    syncControls(); requestDraw();
    notify('Imagen añadida. Puedes ajustar el encuadre.');
   }
  } catch {
   URL.revokeObjectURL(url);imageCache.delete(url);
   if(selected===key && uploadGeneration.get(key)===token) notify('No se pudo abrir la imagen. Prueba otra imagen de hasta 32 megapíxeles.',true);
  }
 });
 root.querySelector('#social-reset').addEventListener('click',()=>{
  uploadGeneration.set(selected,(uploadGeneration.get(selected)||0)+1);
  checkpoint();
  drafts[selected]={...presets[selected]};
  saveDrafts();syncControls();requestDraw();
  notify('Plantilla de '+presets[selected].name+' restaurada.');
 });
 root.querySelector('#social-download').addEventListener('click',async ()=>{
  if(downloading) return;
  downloading=true;
  const key=selected;
  try {
   if(frame){cancelAnimationFrame(frame);frame=0;}
   if(!await renderLatest()||selected!==key) return;
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob) throw Error();
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');
   a.href=url;
   a.download='moncloa-'+key+'-'+presets[key].w+'x'+presets[key].h+'.png';
   a.click();
   setTimeout(()=>URL.revokeObjectURL(url),20000);
   notify('PNG preparado para descargar.');
  } catch {notify('No se pudo preparar el PNG. Inténtalo otra vez.',true);}
  finally {downloading=false;}
 });
 syncControls();
 requestDraw();
}
