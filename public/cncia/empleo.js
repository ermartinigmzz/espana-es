// Comprobador de becas y primer empleo. Todo se calcula en el dispositivo: no se envía ni se guarda nada.
export const TITULOS={medio:'FP de grado medio',superior:'FP de grado superior',especializacion:'curso de especialización de FP',grado:'grado universitario',master:'máster universitario'};
const SEGUIR={medio:'un grado superior o un curso de especialización',superior:'un curso de especialización o un grado universitario',especializacion:'otro curso de especialización o un grado universitario',grado:'un máster en ciberseguridad o inteligencia artificial',master:'un segundo máster o el paso al doctorado'};
const fecha=d=>d.toLocaleDateString('es-ES',{month:'long',year:'numeric',timeZone:'UTC'});
/** El contrato de práctica profesional se firma en los 3 años siguientes a terminar, 5 con discapacidad (art. 11.3 del Estatuto de los Trabajadores). */
export function comprobar({estudios,mes,anio,discapacidad=false,prefiere='trabajar'},hoy=new Date()){
 const titulo=TITULOS[estudios];if(!titulo||!(mes>=1&&mes<=12)||!(anio>=1950))return null;
 const ahora=hoy.getUTCFullYear()*12+hoy.getUTCMonth(),fin=anio*12+mes-1,anos=discapacidad?5:3;
 const limite=new Date(Date.UTC(anio+anos,mes-1,1));
 const papeles=['Tu título, o el justificante de haberlo pedido','Tu DNI o NIE',...(discapacidad?['El certificado de discapacidad']:[])];
 if(fin>ahora)return {tipo:'espera',titulo:'Primero, termina',texto:`Cuando acabes el ${titulo}, en ${fecha(new Date(Date.UTC(anio,mes-1,1)))}, tendrías hasta ${fecha(limite)} para pedir la beca o el puesto de un año.`,papeles:[],enlace:['/cncia/formacion#trabajo','Ver las prácticas para estudiantes']};
 if(ahora-fin>anos*12)return {tipo:'fuera',titulo:'Se te ha pasado el plazo',texto:`El primer empleo es para quien terminó hace ${anos} años o menos. El tuyo acabó en ${fecha(limite)}. Encajarías en la Fuerza Tecnológica, que no mira cuándo terminaste.`,papeles:[],enlace:['/cncia/fuerza','Ver la Fuerza Tecnológica']};
 if(prefiere==='estudiar')return {tipo:'beca',titulo:'Encajarías en la beca',texto:`Con tu ${titulo} podrías hacer ${SEGUIR[estudios]}, con la matrícula pagada y una ayuda mensual durante un curso. Podrías pedirla hasta ${fecha(limite)}.`,papeles:[...papeles,'La admisión en los estudios que elijas'],enlace:['/cncia/empleo#comparar','Comparar con el puesto']};
 return {tipo:'puesto',titulo:'Encajarías en el puesto de un año',texto:`Con tu ${titulo} podrías firmar un contrato de un año a jornada completa. Tendrías hasta ${fecha(limite)} para firmarlo.${ahora-fin===anos*12?' Es tu último mes.':''}`,papeles:[...papeles,'Una prueba práctica; no se pide experiencia'],enlace:['/cncia/empleo#comparar','Comparar con la beca']};
}
if(typeof document!=='undefined'){
 const form=document.querySelector('[data-comprobar]'),caja=document.querySelector('[data-resultado]');
 const hoy=new Date(),anio=form.elements.anio;
 for(let a=hoy.getFullYear()+3;a>=hoy.getFullYear()-12;a--)anio.add(new Option(a,a));
 anio.value=hoy.getFullYear();form.elements.mes.value=6;form.hidden=false;
 const crear=(e,t,m={})=>Object.assign(document.createElement(e),{textContent:t},m);
 const quitar=()=>{caja.hidden=true};
 form.addEventListener('input',quitar);
 form.addEventListener('submit',e=>{
  e.preventDefault();const d=new FormData(form);
  const r=comprobar({estudios:d.get('estudios'),mes:+d.get('mes'),anio:+d.get('anio'),discapacidad:d.has('discapacidad'),prefiere:d.get('prefiere')},hoy);if(!r)return;
  const h=crear('h3',r.titulo,{tabIndex:-1}),partes=[h,crear('p',r.texto)];
  if(r.papeles.length){const l=crear('ul','');l.append(...r.papeles.map(p=>crear('li',p)));partes.push(crear('h4','Lo que tendrías que presentar'),l)}
  const fila=crear('p','',{className:'pasos'}),imprimir=crear('button','Imprimir o guardar en PDF',{type:'button',className:'boton'});
  imprimir.addEventListener('click',()=>print());
  fila.append(imprimir,crear('a',r.enlace[1],{href:r.enlace[0]}));
  partes.push(crear('p','Es una simulación. Hoy no se puede solicitar: el CNCIA no existe y no hay convocatoria.',{className:'nota'}),fila);
  caja.replaceChildren(...partes);caja.hidden=false;h.focus();
 });
}
