(()=>{
 const view=document.getElementById('chatView'),list=view.querySelector('.chat-messages'),scroll=view.querySelector('.chat-scroll'),form=view.querySelector('form.chat-composer'),input=form.querySelector('textarea'),send=form.querySelector('.ask-send'),status=view.querySelector('.chat-status'),welcome=view.querySelector('.chat-welcome');
 const attachBtn=form.querySelector('.chat-attach'),attachInput=form.querySelector('.chat-attach-input'),attachTray=view.querySelector('.chat-attach-tray');
 let transport=null,controller=null,history=[],run=0,pendingAttachments=[];
 const prefersReducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let followOutput=true;scroll.addEventListener('scroll',()=>{followOutput=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<140;},{passive:true});
 const EXTERNAL_ICON='<svg class="chat-ext" aria-hidden="true" viewBox="0 0 24 24" width="12" height="12"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M8 16 18 6m0 0h-6m6 0v6"/></svg>';
 const ATTACH={maxFiles:3,maxImageBytes:8*1024*1024,maxPdfBytes:4*1024*1024,maxImageEdge:1280,jpegQuality:0.72,maxPdfText:12000,imageMime:new Set(['image/jpeg','image/png','image/webp','image/gif'])};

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
 function safeImageSrc(href){
  try{
   const url=new URL(normalizeHref(href),location.href);
   if(url.protocol==='javascript:'||url.protocol==='data:'||url.protocol==='blob:')return null;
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
  'sede.agenciatributaria.gob.es':'assets/logos-gub/agencia-tributaria.webp',
  'agenciatributaria.gob.es':'assets/logos-gub/agencia-tributaria.webp',
  'sede.dgt.gob.es':'assets/logos-gub/DGT.png',
  'dgt.es':'assets/logos-gub/DGT.png',
  'sede.sepe.gob.es':'assets/logos-gub/icon-SEPE.jpg',
  'sepe.es':'assets/logos-gub/icon-SEPE.jpg',
  'seg-social.es':'assets/logos-gub/TGSS.png',
  'www.seg-social.es':'assets/logos-gub/TGSS.png',
  'sede.seg-social.gob.es':'assets/logos-gub/TGSS.png',
  'reforma-digital.es':'assets/reforma-digital.svg',
  'comovaespana.es':'assets/como-va-espana.png',
  'www.comovaespana.es':'assets/como-va-espana.png',
  'adonde-van-mis-impuestos.vercel.app':'assets/adonde-van-mis-impuestos.png',
  'brechas.es':'assets/brechas-es.svg',
  'graficos-jongonzlz.vercel.app':'assets/jon-gonzalez.svg',
  'elequidistante.github.io':'assets/jon-gonzalez.svg'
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
   if(/comovaespana\.es$/i.test(url.hostname))return new URL('assets/como-va-espana.png',location.href).href;
   if(/adonde-van-mis-impuestos\.vercel\.app$/i.test(url.hostname))return new URL('assets/adonde-van-mis-impuestos.png',location.href).href;
   if(/graficos-jongonzlz\.vercel\.app$/i.test(url.hostname)||/elequidistante\.github\.io$/i.test(url.hostname))return new URL('assets/jon-gonzalez.svg',location.href).href;
   if(/^(x|twitter)\.com$/i.test(url.hostname)&&/^\/gobiernoalerta\/?$/i.test(url.pathname))return new URL('assets/gobiernoalerta.jpg',location.href).href;
   // Solo DDG para el resto; onerror cae a favicon.svg sin reintentos.
   return `https://icons.duckduckgo.com/ip3/${encodeURIComponent(url.hostname.replace(/^www\./i,'').toLowerCase())}.ico`;
  }catch{return new URL('favicon.svg',location.href).href}
 }
 function linkHtml(href,label,{chip=false}={}){
  const safe=safeHref(href);if(!safe)return escapeHtml(label||href);
  const external=!safe.startsWith(location.origin);
  const text=escapeHtml(label||href);
  const klass='chat-link'+(chip?' chat-link-chip':'')+(external?'':' chat-link-internal');
  if(external)return `<a class="${klass}" href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${text}${EXTERNAL_ICON}</a>`;
  return `<a class="${klass}" href="${escapeHtml(safe)}">${text}</a>`;
 }
 function inlineFormat(text,{chipLinks=false}={}){
  let s=escapeHtml(String(text).replace(/\[\[(\d+)\]\]\(/g,'[$1]('));
  // Enlaces markdown completos (https, http, www. o rutas relativas).
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|www\.[^)\s]+|\/?[^)\s]+)\)/gi,(_,label,href)=>linkHtml(href,label,{chip:chipLinks}));
  // Enlaces markdown truncados sin cierre: [texto](www.ejemplo...
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)<]+|www\.[^\s)<]+)(?=$|[\s<])/gi,(_,label,href)=>linkHtml(href,label,{chip:chipLinks}));
  s=s.replace(/(^|[\s(])(https:\/\/[^\s<]+)(?=$|[\s).,;!?])/g,(_,pre,url)=>pre+linkHtml(url,url.replace(/^https:\/\//,'').slice(0,48)+(url.length>48?'…':''),{chip:chipLinks}));
  s=s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  s=s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g,'$1<em>$2</em>');
  return s;
 }
 function isLinkOnlyBullet(text){
  const t=String(text||'').trim();
  return /^\[([^\]]+)\]\((https?:\/\/[^)\s]+|www\.[^)\s]+|\/?[^)\s]+)\)$/i.test(t)
   || /^\*\*\[([^\]]+)\]\((https?:\/\/[^)\s]+|www\.[^)\s]+|\/?[^)\s]+)\)\*\*$/i.test(t);
 }
 function renderListItem(text,{nested=false}={}){
  const chip=isLinkOnlyBullet(text);
  const body=inlineFormat(text,{chipLinks:chip});
  const nestClass=nested?' class="chat-li-nested'+(chip?' chat-li-chip':'')+'"':(chip?' class="chat-li-chip"':'');
  return `<li${nestClass}>${body}</li>`;
 }
 function renderMarkdown(md){
  const lines=String(md||'').replace(/\r\n/g,'\n').split('\n');
  const out=[];let list=null;let leadUsed=false;
  const flush=()=>{
   if(!list)return;
   if(list.nested?.length&&list.items.length){
    list.items[list.items.length-1]=list.items[list.items.length-1].replace(/<\/li>$/,`<ul class="chat-sublist">${list.nested.join('')}</ul></li>`);
   }
   out.push(`<${list.tag} class="chat-list">${list.items.join('')}</${list.tag}>`);
   list=null;
  };
  for(const raw of lines){
   const line=raw.trimEnd();
   if(!line.trim()){flush();continue}
   const heading=line.match(/^(#{1,3})\s+(.+)$/);
   if(heading){flush();const level=heading[1].length;out.push(`<h${level+1}>${inlineFormat(heading[2].trim())}</h${level+1}>`);continue}
   const mdImg=line.match(/^!\[([^\]]*)\]\((.+)\)$/);
   if(mdImg){
    flush();
    const src=safeImageSrc(mdImg[2].trim());
    if(src)out.push(`<figure class="chat-md-image"><img src="${escapeHtml(src)}" alt="${escapeHtml(mdImg[1]||'')}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></figure>`);
    else out.push(`<p>${inlineFormat(line.trim())}</p>`);
    continue;
   }
   const nestedUl=line.match(/^(?: {2,}|\t)[-•*]\s+(.+)$/);
   if(nestedUl&&list){
    if(!list.nested)list.nested=[];
    list.nested.push(renderListItem(nestedUl[1],{nested:true}));
    continue;
   }
   const ol=line.match(/^\d+\.\s+(.+)$/);
   if(ol){
    if(!list||list.tag!=='ol'){flush();list={tag:'ol',items:[],nested:[]}}
    else if(list.nested?.length){
     list.items[list.items.length-1]=list.items[list.items.length-1].replace(/<\/li>$/,`<ul class="chat-sublist">${list.nested.join('')}</ul></li>`);
     list.nested=[];
    }
    list.items.push(renderListItem(ol[1]));
    continue;
   }
   const ul=line.match(/^[-•*]\s+(.+)$/);
   if(ul){
    if(!list||list.tag!=='ul'){flush();list={tag:'ul',items:[],nested:[]}}
    else if(list.nested?.length){
     list.items[list.items.length-1]=list.items[list.items.length-1].replace(/<\/li>$/,`<ul class="chat-sublist">${list.nested.join('')}</ul></li>`);
     list.nested=[];
    }
    list.items.push(renderListItem(ul[1]));
    continue;
   }
   flush();
   const para=inlineFormat(line.trim());
   if(!leadUsed&&out.length===0){out.push(`<p class="chat-lead">${para}</p>`);leadUsed=true}
   else out.push(`<p>${para}</p>`);
  }
  flush();
  return out.join('')||'<p></p>';
 }
 function canSend(){return !!(input.value.trim()||pendingAttachments.length)}
 function syncSendEnabled(){if(!controller)send.disabled=!canSend()}
 function clearPendingAttachments(){
  for(const item of pendingAttachments){if(item.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(item.previewUrl)}
  pendingAttachments=[];
  renderAttachTray();
  syncSendEnabled();
 }
 function renderAttachTray(){
  if(!attachTray)return;
  attachTray.replaceChildren();
  if(!pendingAttachments.length){attachTray.hidden=true;return}
  attachTray.hidden=false;
  for(const item of pendingAttachments){
   const chip=document.createElement('div');
   chip.className='chat-attach-chip'+(item.kind==='image'?' is-image':' is-pdf');
   if(item.kind==='image'&&item.previewUrl){
    const img=document.createElement('img');
    img.src=item.previewUrl;img.alt='';img.width=44;img.height=44;
    chip.append(img);
   }else{
    const mark=document.createElement('span');
    mark.className='chat-attach-pdf-mark';
    mark.innerHTML=icon('file-pdf');
    chip.append(mark);
   }
   const meta=document.createElement('span');
   meta.className='chat-attach-name';
   meta.textContent=item.name;
   const remove=document.createElement('button');
   remove.type='button';
   remove.className='chat-attach-remove';
   remove.setAttribute('aria-label','Quitar '+item.name);
   remove.innerHTML=icon('close');
   remove.onclick=()=>{
    pendingAttachments=pendingAttachments.filter(x=>x!==item);
    if(item.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(item.previewUrl);
    renderAttachTray();syncSendEnabled();
   };
   chip.append(meta,remove);
   attachTray.append(chip);
  }
 }
 function compressImageFile(file){
  return new Promise((resolve,reject)=>{
   const url=URL.createObjectURL(file);
   const img=new Image();
   img.onload=()=>{
    try{
     const scale=Math.min(1,ATTACH.maxImageEdge/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height,1));
     const w=Math.max(1,Math.round((img.naturalWidth||img.width)*scale));
     const h=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));
     const canvas=document.createElement('canvas');
     canvas.width=w;canvas.height=h;
     const ctx=canvas.getContext('2d');
     if(!ctx){reject(Error('No se pudo procesar la imagen.'));return}
     ctx.drawImage(img,0,0,w,h);
     const dataUrl=canvas.toDataURL('image/jpeg',ATTACH.jpegQuality);
     URL.revokeObjectURL(url);
     if(!dataUrl.startsWith('data:image/jpeg;base64,')||dataUrl.length>900000){
      reject(Error('La imagen sigue siendo demasiado grande. Prueba otra más ligera.'));
      return;
     }
     resolve({kind:'image',name:file.name||'imagen.jpg',mime:'image/jpeg',dataUrl,previewUrl:dataUrl});
    }catch(err){URL.revokeObjectURL(url);reject(err)}
   };
   img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('No se pudo leer la imagen.'))};
   img.src=url;
  });
 }
 function decodePdfLiteral(raw){
  return String(raw||'')
   .replace(/\\n/g,'\n').replace(/\\r/g,'\r').replace(/\\t/g,'\t')
   .replace(/\\\(/g,'(').replace(/\\\)/g,')').replace(/\\\\/g,'\\')
   .replace(/\\([0-7]{1,3})/g,(_,oct)=>String.fromCharCode(parseInt(oct,8)));
 }
 function extractPdfTextFromBuffer(buffer){
  const bytes=new Uint8Array(buffer);
  const partsRaw=[];
  const chunk=0x4000;
  for(let i=0;i<bytes.length;i+=chunk){
   let piece='';
   const end=Math.min(bytes.length,i+chunk);
   for(let j=i;j<end;j++)piece+=String.fromCharCode(bytes[j]);
   partsRaw.push(piece);
  }
  const raw=partsRaw.join('');
  if(!/%PDF-/i.test(raw.slice(0,1024)))throw Error('El archivo no parece un PDF válido.');
  const parts=[];
  const streamRe=/stream\r?\n([\s\S]*?)endstream/g;
  let match;
  while((match=streamRe.exec(raw))){
   const body=match[1];
   if(/FlateDecode|DCTDecode|JPXDecode|JBIG2Decode/i.test(raw.slice(Math.max(0,match.index-180),match.index)))continue;
   const literals=[...body.matchAll(/\((?:\\.|[^\\)])*\)/g)].map(m=>decodePdfLiteral(m[0].slice(1,-1)));
   const joined=literals.join(' ').replace(/[^\S\n]+/g,' ').trim();
   if(joined.length>2)parts.push(joined);
  }
  // Fallback: literal strings anywhere (some PDFs keep text outside streams).
  if(!parts.length){
   const loose=[...raw.matchAll(/\((?:\\.|[^\\)]){3,}\)/g)]
    .map(m=>decodePdfLiteral(m[0].slice(1,-1)))
    .filter(t=>/[A-Za-zÁÉÍÓÚÑáéíóúñ0-9]{3,}/.test(t));
   if(loose.length)parts.push(loose.join('\n'));
  }
  const text=parts.join('\n').replace(/\n{3,}/g,'\n\n').trim().slice(0,ATTACH.maxPdfText);
  if(!text)throw Error('Este PDF no tiene texto seleccionable. Prueba una captura o un PDF con texto.');
  return text;
 }
 async function readPdfAttachment(file){
  const buffer=await file.arrayBuffer();
  const text=extractPdfTextFromBuffer(buffer);
  return {kind:'pdf',name:file.name||'documento.pdf',text};
 }
 function pasteImageName(mime){
  const type=String(mime||'').toLowerCase();
  if(type==='image/png')return 'pegado.png';
  if(type==='image/webp')return 'pegado.webp';
  if(type==='image/gif')return 'pegado.gif';
  return 'pegado.jpg';
 }
 /** Extrae imágenes del portapapeles (Ctrl/Cmd+V). Solo image/*; el texto sigue el pegado nativo. */
 function clipboardImageFiles(data){
  const out=[];
  if(!data)return out;
  const seen=new Set();
  const push=file=>{
   if(!file||seen.has(file))return;
   const mime=(file.type||'').toLowerCase();
   if(!(ATTACH.imageMime.has(mime)||/^image\//i.test(mime)))return;
   seen.add(file);
   if(file.name&&file.name.trim())out.push(file);
   else out.push(new File([file],pasteImageName(mime||file.type),{type:file.type||mime||'image/jpeg',lastModified:file.lastModified||Date.now()}));
  };
  for(const item of data.items||[]){
   if(item.kind!=='file')continue;
   if(!/^image\//i.test(item.type||''))continue;
   try{push(item.getAsFile())}catch{}
  }
  if(!out.length){
   for(const file of data.files||[])push(file);
  }
  return out;
 }
 async function addAttachmentFiles(fileList){
  const files=[...fileList||[]];
  if(!files.length)return;
  for(const file of files){
   if(pendingAttachments.length>=ATTACH.maxFiles){
    status.textContent=`Máximo ${ATTACH.maxFiles} adjuntos por mensaje.`;
    break;
   }
   const mime=(file.type||'').toLowerCase();
   const name=file.name||'archivo';
   try{
    if(mime==='application/pdf'||/\.pdf$/i.test(name)){
     if(file.size>ATTACH.maxPdfBytes){status.textContent='El PDF supera 4 MB.';continue}
     status.textContent='Leyendo PDF…';
     pendingAttachments.push(await readPdfAttachment(file));
    }else if(ATTACH.imageMime.has(mime)||/^image\//i.test(mime)){
     if(!ATTACH.imageMime.has(mime)&&!/\.(jpe?g|png|webp|gif)$/i.test(name)){
      status.textContent='Solo se admiten JPEG, PNG, WebP, GIF o PDF.';
      continue;
     }
     if(file.size>ATTACH.maxImageBytes){status.textContent='La imagen supera 8 MB.';continue}
     status.textContent='Preparando imagen…';
     pendingAttachments.push(await compressImageFile(file));
    }else{
     status.textContent='Solo se admiten imágenes (JPEG, PNG, WebP, GIF) o PDF.';
     continue;
    }
   }catch(err){
    status.textContent=err.message||'No se pudo adjuntar el archivo.';
   }
  }
  renderAttachTray();
  syncSendEnabled();
  if(pendingAttachments.length)status.textContent=`${pendingAttachments.length} adjunto${pendingAttachments.length>1?'s':''} listo${pendingAttachments.length>1?'s':''}.`;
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
  if(/\bsalamanca\b/.test(q)&&/\b(alta|procedimiento|empadron|padron)\b/.test(q)&&!/\b(volante|certificado)\b/.test(q))return 'Voy a consultar el procedimiento de alta/empadronamiento en el Ayuntamiento de Salamanca.';
  if(/\bsalamanca\b/.test(q)&&/\b(volante|certificado)\b/.test(q))return 'Voy a consultar la sede del Ayuntamiento de Salamanca para volante o certificado de padrón.';
  if(/\b(sede|sedes|aeat|dgt|sepe|catastro|ayuntamiento|salamanca|barcelona|madrid|tarragona)\b/.test(q)&&/\b(tramite|sede|catalogo|portal|empadron)\b/.test(q))return 'Voy a consultar sedes y portales del inventario público.';
  if(/\b(cncia|fuerza tecnologica|fondo espana ai)\b/.test(q))return 'Voy a consultar la propuesta del CNCIA.';
  if(/\bestudio nacional\b/.test(q))return 'Voy a consultar la propuesta del Estudio Nacional de Diseño.';
  if(/\b(epadron|padron|empadron|domicilio|mudanz)/.test(q))return 'Voy a consultar la propuesta de ePadrón y las fuentes oficiales del padrón.';
  if(/\b(casa\s?47|vpo|vivienda)/.test(q))return 'Voy a consultar la propuesta de CASA47 en el programa de España.es.';
  if(/\b(carpeta|enacion)/.test(q))return 'Voy a consultar la propuesta de Mi Carpeta Ciudadana.';
  if(/\b(pvpc|precio de la luz|electricidad)/.test(q))return 'Voy a consultar el precio de la luz (PVPC) en datos públicos.';
  if(/\b(reforma digital|boe|ine|trafico|subvenci)/.test(q))return 'Voy a consultar datos públicos de Reforma Digital.';
  if(/\bsimulador\b/.test(q))return 'Voy a preparar la guía de demostración del empadronamiento en Salamanca.';
  return 'Voy a consultar el programa de España.es y las fuentes públicas disponibles.';
 }
 function threadList(article){
  let ol=article.querySelector('.chat-thread');
  if(ol)return ol;
  ol=document.createElement('ol');
  ol.className='chat-thread';
  ol.setAttribute('aria-label','Progreso de la consulta');
  article.prepend(ol);
  return ol;
 }
 function makeThreadStep(text,{intent=false,active=false}={}){
  const li=document.createElement('li');
  li.className='chat-thread-step'+(intent?' chat-thread-intent':'')+(active?' is-active':' is-done');
  if(intent)li.dataset.role='intent';
  const label=document.createElement('p');
  label.className='chat-thread-label';
  label.textContent=text;
  if(active){
   const dots=document.createElement('span');
   dots.className='chat-thinking-dots';
   dots.setAttribute('aria-hidden','true');
   dots.innerHTML='<i></i><i></i><i></i>';
   li.append(dots,label);
  }else li.append(label);
  return li;
 }
 function markThreadDone(ol){
  ol.querySelectorAll('.chat-thread-step.is-active').forEach(step=>{
   step.classList.remove('is-active');
   step.classList.add('is-done');
   step.querySelector('.chat-thinking-dots')?.remove();
  });
 }
 function isPlaceholderStep(text){
  return /^(Pensando…|Orientando la consulta…|Sigo buscando|La búsqueda sigue en curso)/i.test(String(text||'').trim());
 }
 function activateStep(step){
  if(!step)return;
  step.classList.remove('is-done');
  step.classList.add('is-active');
  if(!step.querySelector('.chat-thinking-dots')){
   const dots=document.createElement('span');
   dots.className='chat-thinking-dots';
   dots.setAttribute('aria-hidden','true');
   dots.innerHTML='<i></i><i></i><i></i>';
   step.prepend(dots);
  }
 }
 function appendThreadStep(article,text,{intent=false,replaceActive=false}={}){
  const label=conciseStatusText(text);
  if(!label)return;
  const ol=threadList(article);
  if(intent){
   const existing=ol.querySelector('[data-role="intent"] .chat-thread-label');
   if(existing){existing.textContent=label;return}
   ol.prepend(makeThreadStep(label,{intent:true,active:false}));
   return;
  }
  const steps=[...ol.querySelectorAll('.chat-thread-step:not([data-role="intent"])')];
  const last=steps.at(-1);
  const lastText=last?.querySelector('.chat-thread-label')?.textContent?.trim()||'';
  const canonical=x=>String(x||'').toLowerCase().replace(/[.:…]/g,'').trim();
  if(canonical(lastText)===canonical(label))return;
  if(lastText===label){
   if(last&&!last.classList.contains('is-active')){
    markThreadDone(ol);
    activateStep(last);
   }
   return;
  }
  // Solo sustituye el paso activo si es un placeholder o el caller lo pide (timers).
  if(last&&(replaceActive||isPlaceholderStep(lastText))){
   const el=last.querySelector('.chat-thread-label');
   if(el)el.textContent=label;
   if(!last.classList.contains('is-active')){
    markThreadDone(ol);
    activateStep(last);
   }
   return;
  }
  markThreadDone(ol);
  ol.append(makeThreadStep(label,{active:true}));
  const extras=[...ol.querySelectorAll('.chat-thread-step:not([data-role="intent"])')];
  while(extras.length>6)extras.shift().remove();
 }
 function waitingMessage(intent,logos){
  welcome.hidden=true;
  const article=document.createElement('article');
  article.className='chat-message assistant chat-wait';
  article.setAttribute('aria-label','España.es está pensando');
  article.setAttribute('aria-live','polite');
  const ol=document.createElement('ol');
  ol.className='chat-thread';
  ol.setAttribute('aria-label','Progreso de la consulta');
  ol.append(
   makeThreadStep(intent,{intent:true,active:false}),
   makeThreadStep('Pensando…',{active:true})
  );
  const row=document.createElement('div');
  row.className='chat-preparing';
  row.append(faviconStack(logos&&logos.length?logos:['favicon.svg']));
  article.append(ol,row);
  list.append(article);
  bottom();
  return article;
 }
 function setWaiting(article,{intent,text,logos,thinking,replaceActive=false}={}){
  if(intent)appendThreadStep(article,intent,{intent:true});
  const label=thinking||text;
  if(label)appendThreadStep(article,label,{replaceActive});
  if(logos?.length){
   const row=article.querySelector('.chat-preparing');
   const old=row?.querySelector('.chat-favicons');
   if(row&&old)row.replaceChild(faviconStack(logos),old);
  }
  bottom();
 }
 function promoteWaiting(waiting){
  waiting.classList.remove('chat-wait');
  waiting.classList.add('chat-turn-ready');
  waiting.removeAttribute('aria-live');
  waiting.setAttribute('aria-label','España.es');
  // Drop status/thread UI so "Compruebo…" never remains as the visible answer body.
  waiting.querySelector('.chat-thread')?.remove();
  waiting.querySelector('.chat-preparing')?.remove();
  const body=document.createElement('div');
  body.className='chat-body is-streaming';
  waiting.append(body);
  return waiting;
 }
 function message(role,text,{attachments}={}){
  welcome.hidden=true;
  const article=document.createElement('article');
  article.className='chat-message '+role+(role==='user'?' chat-message-enter lg-surface':'');
  article.dataset.role=role;
  article.setAttribute('aria-label',role==='user'?'Tu pregunta':'España.es');
  if(role==='user'){
   if(attachments?.length){
    const files=document.createElement('div');
    files.className='chat-user-files';
    for(const item of attachments){
     if(item.kind==='image'&&(item.previewUrl||item.dataUrl)){
      const img=document.createElement('img');
      img.className='chat-user-thumb';
      img.src=item.previewUrl||item.dataUrl;
      img.alt=item.name||'Imagen adjunta';
      img.loading='lazy';
      files.append(img);
     }else{
      const chip=document.createElement('span');
      chip.className='chat-user-pdf';
      chip.innerHTML=icon('file-pdf')+`<span>${escapeHtml(item.name||'documento.pdf')}</span>`;
      files.append(chip);
     }
    }
    article.append(files);
   }
   if(text){const p=document.createElement('p');p.textContent=text;article.append(p)}
  }else{
   const body=document.createElement('div');
   body.className='chat-body';
   body.innerHTML=renderMarkdown(text||'');
   article.append(body);
  }
  list.append(article);bottom();return article;
 }
 function ensureFooter(article){
  let footer=article.querySelector('.chat-footer');
  if(!footer){
   footer=document.createElement('div');
   footer.className='chat-footer';
   article.append(footer);
  }
  let meta=footer.querySelector('.chat-meta');
  if(!meta){
   meta=document.createElement('div');
   meta.className='chat-meta lg-surface';
   footer.prepend(meta);
  }else meta.classList.add('lg-surface');
  return {footer,meta};
 }
 function setAssistantText(article,md,{streaming=false}={}){
  let body=article.querySelector('.chat-body');
  if(!body){
   body=document.createElement('div');
   body.className='chat-body';
   const footer=article.querySelector('.chat-footer');
   if(footer)article.insertBefore(body,footer);else article.append(body);
  }
  body.classList.toggle('is-streaming',!!streaming);
  // Quita bloques «Fuentes leídas» del modelo: las fuentes van en el panel estructurado.
  const cleaned=String(md||'')
   .replace(/(?:^|\n)#{0,3}\s*Fuentes(?:\s+le[ií]das)?\s*:?\s*\n(?:[-*•].*\n?)+/gi,'\n')
   .replace(/([A-Za-zÁÉÍÓÚÑáéíóúñ0-9])\.([A-ZÁÉÍÓÚÑ])/g,'$1. $2');
  body.innerHTML=renderMarkdown(cleaned);
  body.querySelectorAll('a.chat-link-internal').forEach(a=>a.addEventListener('click',()=>view.close()));
 }
function conciseStatusText(text){
  const raw=String(text||'').replace(/\s+/g,' ').trim();
  if(!raw)return '';
  const short=raw
   .replace(/^vista previa lista\.\s*ahora busco en fuentes oficiales…?$/i,'Buscando en fuentes oficiales…')
   .replace(/^esto puede tardar:\s*/i,'')
   .replace(/^reintentando consulta en fuentes oficiales…?$/i,'Reintentando verificación oficial…')
   .replace(/^completando verificacion en fuentes oficiales…?$/i,'Completando verificación…')
   .replace(/^consultando el motor welfare y resultados electorales publicados…?$/i,'Consultando datos electorales…');
  return short.length>72?short.slice(0,69).trimEnd()+'…':short;
}
 function articleStreamLive(article,md){
  article.classList.add('is-streaming');
  article._revealText=String(md||'');
  article._revealTarget=article._revealText;
  setAssistantText(article,article._revealText,{streaming:true});
  bottom();
 }
 function revealAssistantText(article,target,{immediate=false,onDone}={}){
  if(article._revealFrame){cancelAnimationFrame(article._revealFrame);article._revealFrame=0}
  const finish=()=>{
   setAssistantText(article,String(article._revealTarget||target||''),{streaming:false});
   article.classList.remove('is-streaming');
   onDone?.();
  };
  if(immediate||prefersReducedMotion?.matches){
   article._revealText=String(target||'');
   article._revealTarget=article._revealText;
   setAssistantText(article,article._revealText,{streaming:false});
   article.classList.remove('is-streaming');
   onDone?.();
   return;
  }
  const next=String(target||'');
  const current=String(article._revealText||'');
  article.classList.add('is-streaming');
  if(!next.startsWith(current)){
   article._revealText=next;
   article._revealTarget=next;
   setAssistantText(article,next,{streaming:true});
   finish();
   return;
  }
  const remaining=next.length-current.length;
  if(remaining<=0){finish();return}
  const maxStep=Math.min(48,Math.max(8,Math.floor(remaining/14)));
  const step=()=>{
   const shown=String(article._revealText||'');
   const targetNow=String(article._revealTarget||next);
   if(shown.length>=targetNow.length){
    article._revealFrame=0;
    finish();
    return;
   }
   const pace=Math.min(maxStep,Math.max(6,Math.floor((targetNow.length-shown.length)/12)));
   article._revealText=targetNow.slice(0,shown.length+pace);
   setAssistantText(article,article._revealText,{streaming:true});
   bottom();
   article._revealFrame=requestAnimationFrame(step);
  };
  article._revealTarget=next;
  article._revealText=current;
  article._revealFrame=requestAnimationFrame(step);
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
 function cacheHint(article,{age,mode}={}){
  if(!article)return;
  let hint=article.querySelector('.chat-cache-hint');
  if(!hint){
   hint=document.createElement('p');
   hint.className='chat-cache-hint';
   hint.setAttribute('role','status');
   const footer=article.querySelector('.chat-footer');
   if(footer)article.insertBefore(hint,footer);else article.append(hint);
  }
  if(mode==='live'){
   hint.classList.add('chat-cache-hint-live');
   hint.textContent='Respuesta actualizada ahora';
   return;
  }
  hint.classList.remove('chat-cache-hint-live');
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
    // Conservar #grafico-N del archivo de Jon González; el resto deduplica sin hash.
    const keepHash=source.origin==='jon-gonzalez'||/^#grafico-\d+/i.test(url.hash)||/graficos-jongonzlz\.vercel\.app$/i.test(url.hostname);
    if(!keepHash)url.hash='';
    const previous=unique.get(url.href);
    const title=typeof source.title==='string'&&source.title.trim()&&!/^\d+$/.test(source.title.trim())?source.title.trim():previous?.title||url.hostname;
    unique.set(url.href,{...previous,...source,url:url.href,title});
   }catch{}
  }
  return [...unique.values()];
 }
 function renderJonCharts(article,charts){
  if(!Array.isArray(charts)||!charts.length)return;
  article._jonCharts=charts.slice(0,2);
  article.querySelector('.chat-jon-charts')?.remove();
  const wrap=document.createElement('div');
  wrap.className='chat-jon-charts';
  wrap.setAttribute('aria-label','Gráfico de Jon González');
  for(const chart of article._jonCharts){
   if(!chart||typeof chart.url!=='string'||typeof chart.image!=='string')continue;
   const figure=document.createElement('figure');
   figure.className='chat-jon-chart';
   const link=document.createElement('a');
   link.href=chart.url;link.target='_blank';link.rel='noopener noreferrer';
   link.className='chat-jon-chart-link';
   const img=document.createElement('img');
   img.src=chart.image;img.alt=chart.title||'Gráfico económico';img.loading='lazy';img.referrerPolicy='no-referrer';
   img.onerror=()=>figure.remove();
   link.append(img);
   const cap=document.createElement('figcaption');
   const mark=document.createElement('img');
   mark.src='assets/jon-gonzalez.svg';mark.alt='';mark.width=16;mark.height=16;mark.className='chat-jon-chart-mark';
   const meta=document.createElement('div');meta.className='chat-jon-chart-meta';
   const title=document.createElement('strong');title.textContent=chart.title||'Gráfico';
   const take=document.createElement('span');
   take.textContent=chart.takeaway||'Jon González (@jongonzlz)';
   const credit=document.createElement('small');
   credit.textContent='Jon González (@jongonzlz)';
   meta.append(title);
   if(chart.takeaway)meta.append(take);
   meta.append(credit);
   cap.append(mark,meta);
   figure.append(link,cap);
   wrap.append(figure);
  }
  if(!wrap.children.length)return;
  const body=article.querySelector('.chat-body');
  if(body)body.after(wrap);
  else{
   const footer=article.querySelector('.chat-footer');
   if(footer)article.insertBefore(wrap,footer);
   else article.append(wrap);
  }
 }
 function sourceChipLabel(source,url){
  const title=String(source.title||'').trim();
  if(title&&title.length<=28&&!/^https?:/i.test(title))return title;
  if(source.origin==='jon-gonzalez')return 'Jon González';
  if(source.origin==='pablogguz'||source.attribution==='@pablogguz_')return '@pablogguz_';
  return url.hostname.replace(/^www\./i,'');
 }
 function sourcesPill(article,sources){
  sources=mergeSources(sources);
  if(!sources.length)return;
  article._sources=sources;
  const {footer,meta}=ensureFooter(article);
  const oldPanel=article.querySelector('.chat-sources-panel');
  const expanded=oldPanel?(!oldPanel.hidden):false;
  const panelId=oldPanel?.id||'chat-sources-'+crypto.randomUUID();
  meta.querySelector('.chat-sources-cluster')?.remove();
  oldPanel?.remove();
  const cluster=document.createElement('div');
  cluster.className='chat-sources-cluster';
  const pill=document.createElement('button');
  // Pill stays flat inside the glass meta bar (avoid nested frosted mush).
  pill.type='button';pill.className='chat-sources-pill';
  pill.setAttribute('aria-expanded',String(expanded));pill.setAttribute('aria-controls',panelId);
  const stack=faviconStack(sources.map(s=>s.url));
  stack.querySelector('.chat-favicon-pulse')?.remove();
  const label=document.createElement('span');label.textContent='Fuentes · '+sources.length;
  pill.append(stack,label);
  const chips=document.createElement('div');
  chips.className='chat-source-chips';
  chips.setAttribute('aria-label','Enlaces de fuentes');
  for(const [index,source] of sources.slice(0,4).entries()){
   try{
    const url=new URL(source.url),internal=url.origin===location.origin;
    const a=document.createElement('a');
    a.className='chat-source-chip';
    a.style.setProperty('--chip-delay',`${80+index*55}ms`);
    a.href=url.href;
    a.title=source.title||url.hostname;
    const img=document.createElement('img');
    img.src=resolveIcon(url.href)||'favicon.svg';img.alt='';img.width=14;img.height=14;img.referrerPolicy='no-referrer';
    img.onerror=()=>{if(img.dataset.fallback==='1'){img.remove();return}img.dataset.fallback='1';img.src='favicon.svg'};
    const span=document.createElement('span');span.textContent=sourceChipLabel(source,url);
    a.append(img,span);
    if(internal)a.addEventListener('click',()=>view.close());
    else{a.target='_blank';a.rel='noopener noreferrer'}
    chips.append(a);
   }catch{}
  }
  cluster.append(pill,chips);
  const panel=document.createElement('div');
  panel.id=panelId;panel.className='chat-sources-panel lg-surface';panel.hidden=!expanded;
  panel.setAttribute('role','region');panel.setAttribute('aria-label','Fuentes de esta respuesta');
  for(const source of sources){
   const url=new URL(source.url),internal=url.origin===location.origin;
   const a=document.createElement('a');a.className='chat-source-item';
   const img=document.createElement('img');
   const localImage=typeof source.image==='string'&&source.image&&!/^https?:/i.test(source.image)?new URL(source.image,location.href).href:null;
   img.src=(source.origin==='gobiernoalerta'&&localImage)||resolveIcon(url.href)||'favicon.svg';
   img.alt='';img.width=16;img.height=16;img.referrerPolicy='no-referrer';
   img.onerror=()=>{if(img.dataset.fallback==='1'){img.remove();return}img.dataset.fallback='1';img.src='favicon.svg'};
   const text=document.createElement('span');text.className='chat-source-text';
   const title=document.createElement('span');title.textContent=source.title;
   const domain=document.createElement('small');
   if(source.origin==='jon-gonzalez')domain.textContent='Jon González (@jongonzlz)';
   else if(source.origin==='gobiernoalerta'||source.attribution==='@GobiernoAlerta'){
    domain.textContent=source.blurb||'Los movimientos en redes sociales de cuentas institucionales y de miembros actuales y pasados de las administraciones en España';
   }else{
    const originNote=source.origin==='web'?' · Búsqueda de Grok'
     :(source.origin==='pablogguz'||source.attribution==='@pablogguz_')?' · @pablogguz_'
     :'';
    domain.textContent=url.hostname+originNote;
   }
   text.append(title,domain);a.append(img,text);a.href=url.href;
   if(internal)a.addEventListener('click',()=>view.close());
   else{a.target='_blank';a.rel='noopener noreferrer';a.insertAdjacentHTML('beforeend',EXTERNAL_ICON)}
   panel.append(a);
  }
  pill.onclick=()=>{const open=panel.hidden;panel.hidden=!open;pill.setAttribute('aria-expanded',String(open))};
  meta.prepend(cluster);
  footer.append(panel);
 }
 function answerSources(article){
  if(Array.isArray(article._sources)&&article._sources.length)return article._sources;
  return [...article.querySelectorAll('.chat-sources-panel a.chat-source-item')].map(a=>({
   url:a.href,
   title:a.querySelector('.chat-source-text > span')?.textContent||a.href
  }));
 }
 function downloadPdf(article){
  const bodyHtml=article.querySelector('.chat-body')?.innerHTML||`<p>${escapeHtml(plainText(article))}</p>`;
  const sources=answerSources(article);
  const fuentes=sources.length
   ?`<section class="pdf-sources"><h2>Fuentes</h2><ol>${sources.map(s=>`<li><strong>${escapeHtml(s.title||s.url)}</strong><br><a href="${escapeHtml(s.url)}">${escapeHtml(s.url)}</a></li>`).join('')}</ol></section>`
   :'';
  const stamped=new Date().toLocaleString('es-ES',{dateStyle:'long',timeStyle:'short'});
  const fontCss=`@font-face{font-family:Instrument;src:url('${new URL('assets/fonts/instrument-serif-400.ttf',location.href).href}') format('truetype');font-weight:400}@font-face{font-family:Inter;src:url('${new URL('assets/fonts/inter-400.ttf',location.href).href}') format('truetype');font-weight:400}@font-face{font-family:Inter;src:url('${new URL('assets/fonts/inter-500.ttf',location.href).href}') format('truetype');font-weight:500}@font-face{font-family:Inter;src:url('${new URL('assets/fonts/inter-700.ttf',location.href).href}') format('truetype');font-weight:700}`;
  const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Respuesta · España.es</title><style>${fontCss}
body{margin:0;color:#111b29;font:400 15px/1.65 Inter,Arial,sans-serif;background:#fff}
.wrap{max-width:720px;margin:0 auto;padding:36px 28px 48px}
header{display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid #e3e5e8;padding-bottom:18px;margin-bottom:28px}
.brand{font:400 28px/1 Instrument,Georgia,serif;letter-spacing:-1px}
.meta{font-size:12px;color:#626973;text-align:right;line-height:1.5}
.answer h2,.answer h3,.answer h4{font-family:Inter,Arial,sans-serif;font-weight:600;letter-spacing:-.02em;line-height:1.35;margin:22px 0 10px}
.answer h2{font-size:17px}.answer h3{font-size:16px}.answer h4{font-size:15px}
.answer p{margin:0 0 14px}.answer ul,.answer ol{margin:0 0 16px;padding-left:1.2em}
.answer li{margin:0 0 8px}.answer a{color:#3b82c4}
.pdf-sources{margin-top:36px;padding-top:22px;border-top:1px solid #e3e5e8}
.pdf-sources h2{font:600 15px/1.4 Inter,Arial,sans-serif;margin:0 0 14px}
.pdf-sources ol{margin:0;padding-left:1.2em}.pdf-sources li{margin:0 0 12px;font-size:13px;line-height:1.5}
.pdf-sources a{color:#3b82c4;word-break:break-all}
footer{margin-top:40px;font-size:11px;color:#626973;line-height:1.6}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.wrap{padding:0}@page{margin:18mm}}
</style></head><body><div class="wrap"><header><div class="brand">España.es</div><div class="meta">Respuesta del buscador<br>${escapeHtml(stamped)}</div></header><main class="answer">${bodyHtml}</main>${fuentes}<footer>Documento generado en el navegador desde España.es. No sustituye una notificación oficial ni un trámite.</footer></div></body></html>`;
  const frame=document.createElement('iframe');
  frame.className='chat-pdf-frame';
  frame.title='Vista previa para guardar PDF';
  frame.setAttribute('aria-hidden','true');
  document.body.append(frame);
  const doc=frame.contentDocument;
  doc.open();doc.write(html);doc.close();
  const finish=()=>{
   try{
    frame.contentWindow.focus();
    frame.contentWindow.print();
    status.textContent='Usa «Guardar como PDF» en el diálogo de impresión.';
   }catch{
    status.textContent='No se pudo abrir la impresión. Prueba de nuevo o copia la respuesta.';
   }
   setTimeout(()=>frame.remove(),1500);
  };
  const ready=async()=>{
   try{await frame.contentDocument.fonts.ready}catch{}
   setTimeout(finish,120);
  };
  if(frame.contentDocument.readyState==='complete')ready();
  else frame.onload=ready;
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
  const {meta}=ensureFooter(article);
  if(meta.querySelector('.chat-tools'))return;
  const bar=document.createElement('div');
  bar.className='chat-tools chat-tools-enter';
  const text=()=>plainText(article);
  for(const [key,label] of [['thumb-up','Me gusta'],['thumb-down','No me gusta'],['copy','Copiar respuesta'],['download','Descargar PDF']]){
   const b=document.createElement('button');
   b.type='button';b.setAttribute('aria-label',label);b.title=label;b.innerHTML=icon(key);
   b.onclick=async()=>{
    if(key==='copy'){
     try{await navigator.clipboard.writeText(text());status.textContent='Respuesta copiada.';b.innerHTML=icon('check');setTimeout(()=>b.innerHTML=icon('copy'),1600)}
     catch{status.textContent='No se pudo copiar. Puedes seleccionar el texto.'}
    }else if(key==='download'){
     downloadPdf(article);
    }else reportAnswer(article,{preferProblem:key==='thumb-down'});
   };
   bar.append(b);
  }
  const report=document.createElement('button');
  report.type='button';
  report.className='chat-report';
  report.textContent='Reportar';
  report.title='Enviar esta respuesta a revisión';
  report.setAttribute('aria-label','Reportar error en esta respuesta');
  report.onclick=()=>reportAnswer(article,{preferProblem:true});
  bar.append(report);
  meta.append(bar);
 }
 function busy(value){send.disabled=!value&&!canSend();send.innerHTML=value?icon('close'):icon('send');send.setAttribute('aria-label',value?'Detener respuesta':'Enviar pregunta');list.setAttribute('aria-busy',String(value));if(attachBtn)attachBtn.disabled=!!value}

 async function ask(text){
  text=String(text||'').trim().slice(0,6000);
  const turnAttachments=pendingAttachments.slice(0,ATTACH.maxFiles);
  if(!text&&!turnAttachments.length)return;
  if(!text)text=turnAttachments.some(a=>a.kind==='pdf')?'Resume y explica este documento.':'¿Qué ves en este adjunto? ¿Cómo me ayuda con mi consulta?';
  if(controller)controller.abort();
  const ownRun=++run;controller=new AbortController();const signal=controller.signal;
  followOutput=true;message('user',text,{attachments:turnAttachments});
  history.push({role:'user',content:text});history=history.slice(-20);
  input.value='';input.style.height='';
  pendingAttachments=[];renderAttachTray();
  busy(true);
  const apiAttachments=turnAttachments.map(item=>{
   if(item.kind==='image')return {kind:'image',name:item.name,mime:item.mime,dataUrl:item.dataUrl};
   return {kind:'pdf',name:item.name,text:item.text};
  });
  const focusText=[...history.filter(m=>m.role==='user').slice(-4).map(m=>m.content),text].filter(Boolean).join(' ');
  const provisionalLogos=provisionalSedeLogos(focusText);
  const waiting=waitingMessage(
   provisionalIntent(focusText),
   provisionalLogos.length?provisionalLogos:['favicon.svg']
  );
  if(apiAttachments.length)setWaiting(waiting,{thinking:apiAttachments.some(a=>a.kind==='image')?'Leyendo la imagen…':'Leyendo el documento…',replaceActive:true});
  const slowTimer=setTimeout(()=>{
   if(!waiting.isConnected||!waiting.classList.contains('chat-wait'))return;
   const active=waiting.querySelector('.chat-thread-step.is-active .chat-thread-label')?.textContent||'';
   if(active&&!isPlaceholderStep(active))return;
   setWaiting(waiting,{thinking:'Sigo buscando en fuentes oficiales… Esto puede tardar',replaceActive:true});
  },2800);
  const slowerTimer=setTimeout(()=>{
   if(!waiting.isConnected||!waiting.classList.contains('chat-wait'))return;
   const active=waiting.querySelector('.chat-thread-step.is-active .chat-thread-label')?.textContent||'';
   if(active&&!isPlaceholderStep(active))return;
   setWaiting(waiting,{thinking:'La búsqueda sigue en curso…',replaceActive:true});
  },12000);
   let answer=null,identity=null,reforma=null,buffer='',pendingSources=null,pendingCharts=null,fromCache=null,cacheMiss=false,revealFromCache=false;
   try{
   if(!transport)throw Error('El buscador no está disponible en este momento. Vuelve a intentarlo.');
   for await(const event of transport({messages:history.map(x=>({role:x.role,content:x.content})),attachments:apiAttachments,signal})){
    if(signal.aborted)throw new DOMException('Cancelado','AbortError');
    if(event.type==='cache'){
     if(event.hit){
      fromCache={age:String(event.age||''),from:event.from};
      cacheMiss=false;
      revealFromCache=true;
      setWaiting(waiting,{thinking:'Respuesta reciente reutilizada…',replaceActive:true});
     }else{
      cacheMiss=true;
      fromCache=null;
      setWaiting(waiting,{thinking:'Buscando respuesta actualizada…',replaceActive:true});
     }
    }else if(event.type==='intent'){
     setWaiting(waiting,{intent:String(event.text||''),thinking:'Orientando la consulta…',replaceActive:true});
    }else if(event.type==='thinking'){
     setWaiting(waiting,{thinking:String(event.text||'Pensando…'),replaceActive:isPlaceholderStep(event.text)});
    }else if(event.type==='identity'){
     const logo=safeLogo(event.logo);
     if(logo){identity={name:String(event.name),logo};setWaiting(waiting,{logos:[logo]})}
    }else if(event.type==='reforma'){
     const logo=safeLogo(event.logo);
     if(logo){reforma={name:String(event.name||'Reforma Digital'),logo};setWaiting(waiting,{logos:[logo],thinking:event.status||'Consultando datos públicos…'})}
    }else if(event.type==='chart'){
     pendingCharts=Array.isArray(event.charts)?event.charts.slice(0,2):null;
     if(answer&&pendingCharts?.length)renderJonCharts(answer,pendingCharts);
    }else if(event.type==='status'){
     // Status/thinking stays in the wait thread only — never append to the answer body.
     if(answer)continue;
     setWaiting(waiting,{thinking:event.text,logos:event.logos});
    }else if(event.type==='replace'){
     if(!answer){
      answer=waiting.isConnected?promoteWaiting(waiting):message('assistant','');
      answer.classList.add('is-streaming');
      if(reforma)answer.classList.add('chat-from-reforma');
      if(fromCache){answer.classList.add('chat-from-cache');cacheHint(answer,{age:fromCache.age,mode:'hit'})}
      if(pendingCharts?.length)renderJonCharts(answer,pendingCharts);
     }
     buffer=String(event.text||'');
     if(answer._revealFrame){cancelAnimationFrame(answer._revealFrame);answer._revealFrame=0}
     answer._revealText='';
     answer._revealTarget='';
     articleStreamLive(answer,buffer);
    }else if(event.type==='delta'){
     if(!answer){
      answer=waiting.isConnected?promoteWaiting(waiting):message('assistant','');
      answer.classList.add('is-streaming');
      if(reforma)answer.classList.add('chat-from-reforma');
      if(fromCache){answer.classList.add('chat-from-cache');cacheHint(answer,{age:fromCache.age,mode:'hit'})}
      if(pendingCharts?.length)renderJonCharts(answer,pendingCharts);
     }
     buffer+=event.text;
     if(revealFromCache){
      revealAssistantText(answer,buffer,{immediate:false});
     }else{
      articleStreamLive(answer,buffer);
     }
    }else if(event.type==='notice'){
     // La etiqueta de caché va en .chat-cache-hint; no duplicar con .chat-notice.
     if((fromCache||cacheMiss)&&/cach[eé]|respuesta reciente|actualizada ahora/i.test(String(event.text||'')))continue;
     if(answer)softNotice(answer,String(event.text||''));
     else status.textContent=String(event.text||'');
    }else if(event.type==='sources'){
     pendingSources=mergeSources(pendingSources||[],event.sources||[]);
     if(answer){
      let hasReforma=!!reforma;
      for(const source of pendingSources){
       try{
        const url=new URL(source.url,location.href);
        if(/reforma-digital\.es$/i.test(url.hostname)||url.hostname.endsWith('.reforma-digital.es'))hasReforma=true;
        if(/comovaespana\.es$/i.test(url.hostname)||/adonde-van-mis-impuestos\.vercel\.app$/i.test(url.hostname))hasReforma=true;
       }catch{}
      }
      if(hasReforma){answer.classList.add('chat-from-reforma');if(!reforma){const logo=safeLogo('assets/reforma-digital.svg');if(logo)reforma={name:'Reforma Digital',logo}}}
      sourcesPill(answer,pendingSources);
     }
    }
   }
   if(!answer)throw Error('No hemos recibido contenido. Vuelve a intentarlo.');
   if(answer){
    history.push({role:'assistant',content:buffer});
    if(pendingSources?.length){
     sourcesPill(answer,pendingSources);
     if(!pendingCharts?.length){
      const fromSources=pendingSources.filter(s=>s.origin==='jon-gonzalez'&&s.image).slice(0,2).map(s=>({
       title:s.title,takeaway:s.takeaway||null,url:s.url,image:s.image,attribution:s.attribution||'Jon González (@jongonzlz)'
      }));
      if(fromSources.length)pendingCharts=fromSources;
     }
    }
    if(pendingCharts?.length)renderJonCharts(answer,pendingCharts);
    if(cacheMiss&&!fromCache)cacheHint(answer,{mode:'live'});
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
   if(answer&&revealFromCache&&buffer){setAssistantText(answer,buffer,{streaming:false})}
   if(answer){
    answer.classList.remove('is-streaming');
    answer.querySelector('.chat-body')?.classList.remove('is-streaming');
   }
   if(answer?._revealFrame){cancelAnimationFrame(answer._revealFrame);answer._revealFrame=0}
   clearTimeout(slowTimer);clearTimeout(slowerTimer);
   if(waiting.classList.contains('chat-wait'))waiting.remove();
   if(ownRun===run){controller=null;busy(false);if(view.open)input.focus();bottom()}
  }
 }

 function open(text){if(!view.open)view.showModal();window.EspanaUI.lock();if(text)ask(text);else input.focus()}
 document.querySelectorAll('.demo-form').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();const i=f.querySelector('input');if(i.value.trim()){open(i.value);i.value=''}else i.focus()}));
 // «/#pregunta=…» abre el chat. Solo se envía sola si el enlace viene de esta misma web.
 function desdeEnlace(){
  if(!location.hash.startsWith('#pregunta='))return;
  let texto='';try{texto=decodeURIComponent(location.hash.slice(10)).trim().slice(0,300)}catch{}
  window.history.replaceState(null,'',location.pathname+location.search);if(!texto)return;
  let propio=false;try{propio=new URL(document.referrer).origin===location.origin}catch{}
  if(propio)open(texto);else{open();input.value=texto}
 }
 addEventListener('hashchange',desdeEnlace);
 // El transporte se carga después de este archivo.
 if(document.readyState==='complete')desdeEnlace();else addEventListener('load',desdeEnlace);
 form.addEventListener('submit',e=>{e.preventDefault();if(controller)controller.abort();else ask(input.value)});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!controller)ask(input.value)}});
 input.addEventListener('input',()=>{syncSendEnabled();input.style.height='auto';input.style.height=Math.min(input.scrollHeight,150)+'px'});
 if(attachBtn&&attachInput){
  attachBtn.addEventListener('click',()=>{if(!controller)attachInput.click()});
  attachInput.addEventListener('change',async()=>{
   const files=[...attachInput.files||[]];
   attachInput.value='';
   await addAttachmentFiles(files);
   if(view.open)input.focus();
  });
  // Arrastrar archivos al compositor (desktop).
  form.addEventListener('dragover',e=>{e.preventDefault();form.classList.add('is-drop')});
  form.addEventListener('dragleave',()=>form.classList.remove('is-drop'));
  form.addEventListener('drop',async e=>{
   e.preventDefault();form.classList.remove('is-drop');
   if(controller)return;
   await addAttachmentFiles(e.dataTransfer?.files);
  });
  // Pegar imagen (Ctrl/Cmd+V) → mismo pipeline que el file picker.
  form.addEventListener('paste',async e=>{
   if(controller)return;
   const images=clipboardImageFiles(e.clipboardData);
   if(!images.length)return;
   e.preventDefault();
   await addAttachmentFiles(images);
   if(view.open)input.focus();
  });
 }
 view.querySelectorAll('[data-chat-ask]').forEach(btn=>btn.addEventListener('click',()=>{
  const q=btn.getAttribute('data-chat-ask')||'';
  if(q.trim())ask(q);
 }));
 view.querySelector('[data-chat-home]').onclick=e=>{e.preventDefault();view.close()};
 view.querySelector('.chat-close').onclick=()=>view.close();
 view.addEventListener('close',()=>{controller?.abort();window.EspanaUI.lock()});
 function reset(){++run;controller?.abort();controller=null;history=[];clearPendingAttachments();list.replaceChildren();welcome.hidden=false;input.value='';input.style.height='';busy(false);status.textContent='Nueva conversación.';input.focus()}
 view.querySelector('.chat-reset').onclick=reset;busy(false);
 window.EspanaChat=Object.freeze({open,setTransport(fn){if(typeof fn!=='function'&&fn!==null)throw new TypeError('Transporte no válido');transport=fn},reset});
})();
