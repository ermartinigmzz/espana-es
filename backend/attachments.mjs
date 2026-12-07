/** Límites y saneado de adjuntos del chat (imágenes + PDF texto). */

export const ATTACH_LIMITS={
 maxFiles:3,
 maxBodyBytes:1_500_000,
 maxImageDataUrl:900_000,
 maxPdfText:12_000,
 maxName:120,
 allowedImageMime:new Set(['image/jpeg','image/png','image/webp','image/gif']),
};

const DATA_URL_RE=/^data:(image\/(?:jpeg|png|webp|gif));base64,[A-Za-z0-9+/=\s]+$/;

export function sanitizeAttachmentName(name){
 return String(name||'archivo')
  .replace(/[\u0000-\u001f\u007f]/g,'')
  .replace(/[\\/<>:"|?*]+/g,'_')
  .trim()
  .slice(0,ATTACH_LIMITS.maxName)||'archivo';
}

/** Valida el array `attachments` del POST. Devuelve {ok,attachments,error}. */
export function normalizeAttachments(raw){
 if(raw==null)return {ok:true,attachments:[]};
 if(!Array.isArray(raw))return {ok:false,error:'Adjuntos inválidos.'};
 if(raw.length>ATTACH_LIMITS.maxFiles)return {ok:false,error:`Máximo ${ATTACH_LIMITS.maxFiles} adjuntos por mensaje.`};
 const out=[];
 for(const item of raw){
  if(!item||typeof item!=='object')return {ok:false,error:'Adjunto inválido.'};
  const kind=item.kind==='pdf'?'pdf':item.kind==='image'?'image':null;
  if(!kind)return {ok:false,error:'Tipo de adjunto no permitido.'};
  const name=sanitizeAttachmentName(item.name);
  if(kind==='image'){
   const mime=String(item.mime||'').toLowerCase();
   if(!ATTACH_LIMITS.allowedImageMime.has(mime))return {ok:false,error:'Solo se admiten imágenes JPEG, PNG, WebP o GIF.'};
   const dataUrl=String(item.dataUrl||'').replace(/\s+/g,'');
   if(!DATA_URL_RE.test(dataUrl))return {ok:false,error:'Imagen adjuntada no válida.'};
   if(!dataUrl.startsWith(`data:${mime};base64,`))return {ok:false,error:'El tipo de imagen no coincide.'};
   if(dataUrl.length>ATTACH_LIMITS.maxImageDataUrl)return {ok:false,error:'La imagen es demasiado grande. Prueba una foto más ligera.'};
   out.push({kind:'image',name,mime,dataUrl});
  }else{
   const text=String(item.text||'').replace(/\u0000/g,'').trim();
   if(!text)return {ok:false,error:'Este PDF no tiene texto legible. Prueba una captura o un PDF con texto seleccionable.'};
   out.push({kind:'pdf',name,text:text.slice(0,ATTACH_LIMITS.maxPdfText)});
  }
 }
 return {ok:true,attachments:out};
}

/** Enriquece el texto del usuario con extractos PDF (sin base64). */
export function mergePdfTextIntoContent(content,attachments){
 const pdfs=(attachments||[]).filter(a=>a.kind==='pdf');
 if(!pdfs.length)return String(content||'');
 const blocks=pdfs.map(a=>`[Documento PDF: ${a.name}]\n${a.text}`);
 const base=String(content||'').trim()||'Resume y explica el documento adjunto.';
 return `${blocks.join('\n\n')}\n\nPregunta del ciudadano:\n${base}`.slice(0,24000);
}

/** Mapea historial + adjuntos al formato de mensajes de xAI (chat/completions o responses). */
export function buildGrokInputMessages(messages,{attachments=[],mode='completions'}={}){
 const images=(attachments||[]).filter(a=>a.kind==='image');
 const mapped=messages.map((m,index)=>{
  const isLast=index===messages.length-1&&m.role==='user';
  if(!isLast||!images.length)return {role:m.role,content:m.content};
  if(mode==='responses'){
   const parts=[{type:'input_text',text:String(m.content||'')}];
   for(const img of images)parts.push({type:'input_image',image_url:img.dataUrl});
   return {role:'user',content:parts};
  }
  const parts=[{type:'text',text:String(m.content||'')}];
  for(const img of images)parts.push({type:'image_url',image_url:{url:img.dataUrl}});
  return {role:'user',content:parts};
 });
 return mapped;
}

export function attachmentSystemHint(attachments){
 const list=attachments||[];
 if(!list.length)return '';
 const names=list.map(a=>`- ${a.kind==='image'?'Imagen':'PDF'}: ${a.name}`).join('\n');
 return `\n\n## Adjuntos del ciudadano\nEl usuario ha adjuntado archivos en este turno:\n${names}\n`+
  `Razona sobre su contenido. Si es una imagen, descríbela solo en la medida en que ayude al trámite o a la pregunta. `+
  `Si es un PDF, usa el texto extraído. No inventes datos que no se vean. No pidas subir de nuevo el mismo archivo. `+
  `Si el modelo menciona un archivo generado, descríbelo en texto; no inventes URLs de descarga.`;
}
