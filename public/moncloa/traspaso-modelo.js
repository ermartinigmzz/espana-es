// Reglas del seguimiento. Un hito solo consta como hecho si se confirma en traspaso.json:
// que pase la hora prevista no demuestra que haya ocurrido.
const DIA = 86400000;
const conHora = hito => Boolean(hito.fecha) && hito.fecha.includes('T');
const diaMadrid = ms => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid'}).format(ms);
export function estadoHito(hito, ahora) {
 if(hito.hecho) return 'hecho';
 if(!hito.fecha) return 'sin-fecha';
 if(conHora(hito) && Date.parse(hito.fecha) <= ahora) return 'por-confirmar';
 const dia = conHora(hito) ? diaMadrid(Date.parse(hito.fecha)) : hito.fecha;
 const hoy = diaMadrid(ahora);
 return dia === hoy ? 'hoy' : dia < hoy ? 'por-confirmar' : 'proximo';
}
export function siguienteHito(hitos, ahora) {
 return hitos.find(hito => ['hoy','proximo'].includes(estadoHito(hito,ahora)))
  ?? hitos.find(hito => estadoHito(hito,ahora) === 'sin-fecha') ?? null;
}
export function cuentaAtras(hito, ahora) {
 if(!hito || !conHora(hito)) return null;
 const resto = Date.parse(hito.fecha) - ahora;
 if(resto <= 0) return null;
 return {dias:Math.floor(resto/DIA), horas:Math.floor(resto/3600000)%24, minutos:Math.floor(resto/60000)%60, segundos:Math.floor(resto/1000)%60};
}
// Tras dos días sin revisión, la página deja de anunciarse como seguimiento en vivo.
export const estaAlDia = (revisado, ahora) => ahora - Date.parse(revisado) < 2*DIA;
export function esValido(datos) {
 return Number.isFinite(Date.parse(datos?.revisado)) && Array.isArray(datos.hitos) && datos.hitos.length > 0
  && datos.hitos.every(h => typeof h?.titulo === 'string' && typeof h.detalle === 'string'
   && (h.fecha === null || Number.isFinite(Date.parse(h.fecha))) && /^https:\/\//.test(h.fuente?.url ?? ''));
}
