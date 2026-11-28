// Prefers /api/chat (Grok + propuestas + sedes + Reforma Digital). Falls back to local corpus.
async function* localDemo({messages,signal}){
 const text=messages.at(-1)?.content||'';
 if(/reforma digital/i.test(text)){yield {type:'delta',text:'Reforma Digital es una iniciativa independiente que facilita consultar datos públicos de España. España.es usa sus servidores MCP mediante una interfaz HTTP de solo lectura para temas como BOE, INE, Congreso, transporte y datos municipales. No presenta trámites ni accede a expedientes personales. Puedes conocer sus fuentes y equipo en [Cómo funciona](como-funciona.html#origenes) o en [Reforma Digital](https://reforma-digital.es/).'};yield {type:'sources',sources:[{title:'Reforma Digital',url:'https://reforma-digital.es/'}]};return;}
 if(!/\bsimulador\b/i.test(text)&&window.EspanaPropuestas?.retrieve(messages)){
  yield* window.EspanaPropuestas.answer({messages,signal});return;
 }
 if(!/\bsimulador\b/i.test(text)){
  yield {type:'intent',text:'Voy a consultar el programa de España.es.'};
  yield {type:'delta',text:'Voy a consultar el programa de España.es.\n\nPuedo explicarte las propuestas de **CASA47** (VPO, avales y alquiler), **Mi Carpeta Ciudadana** y **ePadrón**. Prueba «¿Qué propone CASA47?» o escribe «simulador» para la guía de Salamanca.'};return;
 }
 yield {type:'intent',text:'Voy a consultar la guía de demostración del empadronamiento en Salamanca.'};
 yield {type:'identity',name:'Ayuntamiento de Salamanca · Simulador',logo:'assets/logos-gub/ayuntamiento-salamanca.png'};
 yield {type:'status',text:'Preparando tu respuesta…',logos:['assets/logos-gub/ayuntamiento-salamanca.png','favicon.svg']};
 const guide=`Voy a consultar la guía de demostración del empadronamiento en Salamanca.

## Cómo empadronarte en Salamanca capital

Demostración con información preparada previamente. **No presenta ninguna solicitud.**

## 1. Hoja de inscripción — Modelo 0304

Rellénala claramente si llegas desde otro municipio o país. Las personas mayores de 16 años incluidas deben firmarla.

## 2. Identidad: original y en vigor

- **Personas españolas:** DNI (obligatorio desde los 14 años) o pasaporte.
- **UE, EEE y Suiza:** certificado de registro de ciudadano de la UE con NIE, junto con documento de identidad o pasaporte.
- **Resto de extranjeros:** TIE o, en su defecto, pasaporte.

## 3. Documentación de la vivienda

- **Propietario:** escritura, contrato de compraventa, nota del Registro u otro título admitido.
- **Inquilino:** contrato vigente más el último recibo de alquiler o una factura reciente de teléfono fijo, agua, electricidad o gas.
- **Si no está a tu nombre:** autorización de la persona propietaria o de alguien empadronado allí, documentación de la vivienda a nombre de quien autoriza y copia de su documento de identidad.

## 4. Si hay menores

Aporta Libro de Familia o certificado de nacimiento y la documentación que acredite su representación. Si se empadronan con un solo progenitor, puede hacer falta autorización del otro, resolución de custodia o declaración responsable.

Consulta los formularios y requisitos vigentes en los enlaces oficiales antes de presentar la documentación.`;
 for(const paragraph of guide.split('\n\n')){
  if(signal.aborted)throw new DOMException('Cancelado','AbortError');
  yield {type:'delta',text:paragraph+'\n\n'};
 }
 yield {type:'sources',sources:[{title:'Formularios · Ayuntamiento de Salamanca',url:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/doEvent?APP_CODE=STA&PAGE_CODE=ASAL_DES_FOR'},{title:'Hoja de inscripción y documentación (PDF)',url:'https://aytosalamanca.es/documents/20119/671211/Hoja%2Bde%2Binscripcion/a89eccd8-6d8f-b531-8afb-c6eaf45525cf?t=1715620718481'}]};
}

async function* fromApi({messages,signal}){
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({messages}),signal});
 if(!response.ok){
  const error=await response.json().catch(()=>({}));
  throw new Error(error.error||`El asistente no respondió (${response.status}).`);
 }
 if(!response.body)throw new Error('El asistente no devolvió una respuesta.');
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',completed=false,started=false;
 try{
  while(true){
   const {done,value}=await reader.read();
   pending+=done?decoder.decode()+'\n':decoder.decode(value,{stream:true});
   let index;while((index=pending.indexOf('\n'))>=0){
    const line=pending.slice(0,index);pending=pending.slice(index+1);
    if(!line.trim())continue;
    const event=JSON.parse(line);
    if(event.type==='error')throw new Error(event.text||'No se ha podido completar la respuesta.');
    if(event.type==='done')completed=true;
    else{
     if(event.type==='delta')started=true;
     yield event;
    }
   }
   if(done)break;
  }
  if(!completed){
   if(started){yield {type:'notice',text:'La respuesta se ha cerrado antes de tiempo. Puedes volver a preguntar si falta algún detalle.'};return}
   throw Error('La respuesta se ha interrumpido. Vuelve a intentarlo.');
  }
 }finally{await reader.cancel().catch(()=>{})}
}

window.EspanaChat.setTransport(async function*({messages,signal}){
 let started=false;
 try{
  for await(const event of fromApi({messages,signal})){if(event.type==='delta')started=true;yield event;}
 }catch(err){
  if(err.name==='AbortError')throw err;
  if(started){yield {type:'notice',text:err.message||'La respuesta puede estar incompleta. Vuelve a intentarlo si lo necesitas.'};return}
  yield {type:'delta',text:'La conexión no está disponible. Esta es la información local del proyecto.\n\n'};
  // API ausente, Sites sin Worker actualizado, o Grok caído → corpus local.
  yield* localDemo({messages,signal});
 }
});
