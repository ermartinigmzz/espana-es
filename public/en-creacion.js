// Buzón compartido por las webs en creación (CASA47, ePadrón, Helmantia y Santa Marta). Usa el servicio de opiniones de España.es.
const buzon = document.querySelector('.buzon');
if(buzon) {
 const idea = buzon.elements.mensaje, estado = buzon.querySelector('[role=status]'), enviar = buzon.querySelector('button');
 let referencia = '', anterior = '';
 buzon.addEventListener('submit',async event => {
  event.preventDefault();
  const mensaje = idea.value.trim();
  if(mensaje.length<10) {estado.textContent='Cuéntanos un poco más: al menos 10 caracteres.';idea.focus();return;}
  // Un reintento con el mismo texto conserva la referencia y no se duplica.
  if(mensaje!==anterior) {anterior=mensaje;referencia=crypto.randomUUID();}
  enviar.disabled = true; estado.textContent = 'Enviando…';
  try {
   const respuesta = await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',signal:AbortSignal.timeout(20000),
    body:JSON.stringify({id:referencia,category:'idea',message:mensaje,page:location.pathname,website:buzon.elements.website.value})});
   const datos = await respuesta.json().catch(() => ({}));
   if(!respuesta.ok || !datos.id) throw Error(datos.error);
   buzon.reset(); anterior = ''; estado.textContent = 'Recibido. Gracias por contarlo.';
  } catch(error) {
   estado.textContent = (error.name==='Error' && error.message) || 'No se ha podido enviar. Tu texto sigue aquí: vuelve a intentarlo.';
  } finally {enviar.disabled = false;}
 });
}
