// Menú en pantallas estrechas. Sin JavaScript, los enlaces quedan siempre a la vista.
const cabecera = document.querySelector('.cabecera'), boton = document.querySelector('.abrir'), menu = document.querySelector('#menu');
const alternar = abierto => {
 menu.classList.toggle('abierto',abierto);
 boton.setAttribute('aria-expanded',abierto);
 boton.textContent = abierto ? 'Cerrar' : 'Menú';
};
cabecera.classList.add('con-menu');
boton.hidden = false;
boton.addEventListener('click',() => alternar(!menu.classList.contains('abierto')));
menu.addEventListener('click',event => { if(event.target.closest('a')) alternar(false); });
addEventListener('keydown',event => { if(event.key==='Escape' && menu.classList.contains('abierto')) {alternar(false);boton.focus();} });

// La bandera se dibuja en directo. Si no hay WebGL o se prefiere menos movimiento, queda la imagen fija.
const lienzo = document.querySelector('.bandera canvas');
const vertice = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const fragmento = `precision highp float;
uniform vec2 r;uniform float t;
float ruido(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float suave(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ruido(i),ruido(i+vec2(1,0)),f.x),mix(ruido(i+vec2(0,1)),ruido(i+vec2(1,1)),f.x),f.y);}
float nubes(vec2 p){return suave(p)*.5+suave(p*2.1)*.25+suave(p*4.3)*.125+suave(p*8.7)*.06;}
// Altura de la tela: ondas que crecen al alejarse del mástil.
float tela(vec2 p){
 float a=smoothstep(0.,.5,p.x);
 return a*(.55*sin(p.x*5.2-t*2.1+p.y*1.7)+.27*sin(p.x*9.7-t*3.2-p.y*2.6+1.3)+.13*sin(p.x*17.-t*4.6+p.y*5.1)+.35*(suave(vec2(p.x*3.4-t*.9,p.y*2.2+t*.15))-.5));
}
void main(){
 vec2 u=gl_FragCoord.xy/r;float asp=r.x/r.y;
 vec3 cielo=mix(vec3(.64,.78,.87),vec3(.24,.47,.66),u.y);
 cielo=mix(cielo,vec3(.93,.95,.96),smoothstep(.42,.78,nubes(vec2(u.x*asp*1.3-t*.012,u.y*2.3)))*.55*(1.-u.y*.5));
 vec3 c=cielo;
 float x0=asp>1.?.24*asp:.12;
 vec2 q=vec2((u.x*asp-x0)/1.28,(u.y-.5)/.72);
 float h=tela(q);
 vec2 s=q;s.y+=h*.075+.10*q.x*q.x*.6;s.x+=h*.02;
 float borde=1.5/r.y;
 float fin=1.17+.03*tela(vec2(1.1,q.y));
 float dentro=smoothstep(-borde,borde,s.x)*smoothstep(-borde,borde,fin-s.x)*smoothstep(-borde,borde,.5-abs(s.y));
 float e=.006;
 vec2 g=vec2(tela(q+vec2(e,0.))-h,tela(q+vec2(0.,e))-h)/e;
 vec3 n=normalize(vec3(-g*.16,1.));
 float luz=max(dot(n,normalize(vec3(-.55,.5,.75))),0.);
 float brillo=pow(max(dot(n,normalize(vec3(-.3,.32,1.))),0.),26.);
 float f=smoothstep(.25-borde,.25+borde,abs(s.y));
 vec3 tinte=mix(vec3(.985,.735,.06),vec3(.70,.055,.075),f);
 float hilo=.985+.03*ruido(floor(gl_FragCoord.xy*.5));
 float costura=1.-.13*smoothstep(.004,.0,abs(abs(s.y)-.488))-.13*smoothstep(.004,.0,abs(fin-.016-s.x));
 // Sombras cálidas: el amarillo tira a ocre, no a verde.
 vec3 sombra=mix(vec3(.80,.42,.02),vec3(.36,.02,.06),f);
 vec3 paño=mix(sombra,tinte*1.12,smoothstep(.12,.92,luz))*hilo*costura+vec3(1.,.93,.82)*brillo*.10;
 c=mix(c,paño,dentro);
 float m=(u.x*asp-x0+.018)/.018;
 float palo=smoothstep(1.,.9,abs(m))*step(u.y,.93);
 c=mix(c,mix(vec3(.96),vec3(.42,.45,.48),smoothstep(-.6,1.,m)),palo);
 float bola=length(vec2(u.x*asp-x0+.018,u.y-.94));
 c=mix(c,mix(vec3(.98,.86,.5),vec3(.55,.38,.1),smoothstep(-.02,.03,(u.x*asp-x0+.018)-(u.y-.94))),smoothstep(.028,.026,bola));
 c+=(ruido(gl_FragCoord.xy+fract(t))-.5)*.018;
 gl_FragColor=vec4(c,1.);
}`.replaceAll('paño','pano');
function izar() {
 const gl = lienzo.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
 if(!gl) return;
 const programa = gl.createProgram();
 for(const [tipo,codigo] of [[gl.VERTEX_SHADER,vertice],[gl.FRAGMENT_SHADER,fragmento]]) {
  const pieza = gl.createShader(tipo); gl.shaderSource(pieza,codigo); gl.compileShader(pieza); gl.attachShader(programa,pieza);
 }
 gl.linkProgram(programa);
 if(!gl.getProgramParameter(programa,gl.LINK_STATUS)) return;
 gl.useProgram(programa);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(0); gl.bindAttribLocation(programa,0,'p'); gl.vertexAttribPointer(gl.getAttribLocation(programa,'p'),2,gl.FLOAT,false,0,0);
 const medida = gl.getUniformLocation(programa,'r'), tiempo = gl.getUniformLocation(programa,'t');
 const ajustar = () => {
  const escala = Math.min(devicePixelRatio,1.5,1920/lienzo.clientWidth);
  lienzo.width = lienzo.clientWidth*escala; lienzo.height = lienzo.clientHeight*escala;
  gl.viewport(0,0,lienzo.width,lienzo.height); gl.uniform2f(medida,lienzo.width,lienzo.height);
 };
 let turno = 0;
 const pintar = ms => { gl.uniform1f(tiempo,4+ms/1000); gl.drawArrays(gl.TRIANGLES,0,3); turno = requestAnimationFrame(pintar); };
 new ResizeObserver(ajustar).observe(lienzo); ajustar();
 lienzo.addEventListener('webglcontextlost',() => {cancelAnimationFrame(turno);lienzo.classList.remove('viva');});
 // Solo trabaja mientras se ve.
 new IntersectionObserver(([entrada]) => {
  cancelAnimationFrame(turno);
  if(entrada.isIntersecting) {turno = requestAnimationFrame(pintar); lienzo.classList.add('viva');}
 }).observe(lienzo);
}
if(lienzo && !matchMedia('(prefers-reduced-motion: reduce)').matches) izar();

// Buzón: usa el mismo servicio que las opiniones de España.es.
const buzon = document.querySelector('.buzon'), idea = buzon.elements.tramite, estado = document.querySelector('#buzon-estado'), enviar = buzon.querySelector('button');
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
  const propio = error.name==='Error' && error.message;
  estado.textContent = propio || 'No se ha podido enviar. Tu texto sigue aquí: vuelve a intentarlo.';
 } finally {enviar.disabled = false;}
});
for(const enlace of document.querySelectorAll('a[href="#participa"]')) enlace.addEventListener('click',() => idea.focus({preventScroll:true}));
