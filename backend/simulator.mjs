import '../public/proposals.js';
import {gatherSedesContext,prefersOfficialSedes} from './sedes.mjs';

// Temporary local demonstration. No request is sent to the AI service.
export async function* simulateChat({messages,signal,fetcher=fetch}){
 const text=messages.at(-1)?.content||'';
 if(/reforma digital/i.test(text)){yield {type:'delta',text:'Reforma Digital es una iniciativa independiente que facilita consultar datos públicos de España. España.es usa sus servidores MCP mediante una interfaz HTTP de solo lectura para temas como BOE, INE, Congreso, transporte y datos municipales. No presenta trámites ni accede a expedientes personales. Puedes conocer sus fuentes y equipo en [Cómo funciona](como-funciona.html#origenes) o en [Reforma Digital](https://reforma-digital.es/).'};yield {type:'sources',sources:[{title:'Reforma Digital',url:'https://reforma-digital.es/'}]};return;}
 const sedesFirst=prefersOfficialSedes(text);
 if(!/\bsimulador\b/i.test(text)&&!sedesFirst&&globalThis.EspanaPropuestas.retrieve(messages)){yield* globalThis.EspanaPropuestas.answer({messages,signal});return;}
 if(!/\bsimulador\b/i.test(text)){
  let sedes=null;
  try{sedes=await gatherSedesContext(text,fetcher,signal)}catch{}
  if(sedes){
   const sedeLogos=(sedes.logos?.length?sedes.logos:sedes.sources?.map(s=>s.url).filter(Boolean)||[]).slice(0,5);
   yield {type:'status',text:'Consultando inventario de sedes…',logos:sedeLogos};
   const body=`Según el inventario local de sedes y portales (incompleto; la mayoría de hosts no están validados en vivo):\n\n${sedes.text}\n\nPara la guía de empadronamiento de demostración en Salamanca, escribe «simulador». Cuando la conexión está disponible, el chat puede contrastar la información con Grok y Reforma Digital.`;
   for(const paragraph of body.split('\n\n')){
    if(signal?.aborted)throw new DOMException('Cancelado','AbortError');
    yield {type:'delta',text:paragraph+'\n\n'};
   }
   if(sedes.sources?.length)yield {type:'sources',sources:sedes.sources};
   return;
  }
  if(!sedesFirst&&globalThis.EspanaPropuestas.retrieve(messages)){yield* globalThis.EspanaPropuestas.answer({messages,signal});return;}
  yield {type:'delta',text:'Puedo explicarte las propuestas de CASA47, Mi Carpeta Ciudadana, ePadrón, el CNCIA y el Estudio Nacional de Diseño, o ayudarte a localizar sedes/portales del inventario (p. ej. «sede AEAT» o «trámites empadronamiento Salamanca»). Prueba «¿Qué propone CASA47?» o escribe «simulador» para la guía de Salamanca. Ahora mismo solo puedo ofrecerte la información local disponible.'};return;
 }
 yield {type:'intent',text:'Voy a consultar la guía de demostración del empadronamiento en Salamanca.'};
 yield {type:'identity',name:'Ayuntamiento de Salamanca · Simulador',logo:'assets/logos-gub/ayuntamiento-salamanca.png'};
 yield {type:'status',text:'Preparando tu respuesta…',logos:['assets/logos-gub/ayuntamiento-salamanca.png','https://www.aytosalamanca.gob.es']};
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
  await new Promise((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(new DOMException('Cancelado','AbortError'))};const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve()},110);signal.addEventListener('abort',abort,{once:true})});
 }
 yield {type:'sources',sources:[{title:'Formularios · Ayuntamiento de Salamanca',url:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/doEvent?APP_CODE=STA&PAGE_CODE=ASAL_DES_FOR'},{title:'Hoja de inscripción y documentación (PDF)',url:'https://aytosalamanca.es/documents/20119/671211/Hoja%2Bde%2Binscripcion/a89eccd8-6d8f-b531-8afb-c6eaf45525cf?t=1715620718481'},{title:'Catálogo de procedimientos · Salamanca',url:'https://www.aytosalamanca.gob.es/sta/CarpetaPublic/?APP_CODE=STA&PAGE_CODE=CATALOGO'}]};
}
