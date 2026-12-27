import {readFile,writeFile,readdir} from 'node:fs/promises';
const origin='https://www.xn--espaa-es-g3a.es';
const data={
 '404.html':['Página no encontrada · España.es','No encontramos esta página. Vuelve al inicio o pregunta a España.es.'],
 'index.html':['Hola, España · España.es','Lo que necesites de la Administración, empieza aquí. Una nueva forma de relacionarte con la Administración.','og.png','España.es · Hola, España'],
 'casa47.html':['CASA47 · Vivienda · España.es','Conoce la propuesta de CASA47: vivienda protegida, avales y una gestión común para comprar y alquilar.','assets/social/casa47.png','CASA47 · Un hogar.'],
 'fondo-soberano.html':['Fondo Soberano Nacional · España.es','Cuenta Futuro para cada bebé y Cuenta Vida para la jubilación. Calcula cuánto tendrías con la propuesta de España.es.','assets/social/fondo-soberano.png','Un fondo de todos · Cuenta Futuro y Cuenta Vida'],
 'mi-carpeta-ciudadana.html':['Mi Carpeta Ciudadana · España.es','Explora la propuesta de Mi Carpeta Ciudadana: documentos, expedientes, servicios públicos y transparencia en un mismo lugar.','assets/social/carpeta.png','Mi Carpeta Ciudadana · Todo lo tuyo.'],
 'epadron.html':['ePadrón · España.es','Un cambio de domicilio, todas las administraciones. Conoce la propuesta de padrón unificado de España.es.','assets/social/epadron.png','ePadrón · Un solo cambio.'],
 'proximamente.html':['Próximos servicios · España.es','Descubre los futuros servicios e integraciones de España.es: vivienda, documentos, padrón y seguimiento de gestiones.','assets/social/proximamente.png','España.es · Todo conectado.'],
 'welfare/index.html':['Bienvenido a Welfare · España.es','Accede al motor de Welfare para preparar tu porra electoral e infografías dentro de España.es.','assets/social/welfare.png','Bienvenido a Welfare · Motor electoral'],
 'welfare/motor/index.html':['Motor electoral · Welfare','Crea tu porra electoral con el motor de Welfare: hemiciclo de 350 escaños, pactómetro, mapas e infografías descargables.','assets/social/motor.png','Motor Welfare · Hemiciclo, pactómetro e infografías'],
 'estudio/index.html':['Estudio Nacional de Diseño · Una propuesta de España.es','Cómo sería una Administración que cuida el tiempo de la gente. Propuesta independiente, no es un organismo público.','assets/social/estudio.png','Estudio Nacional de Diseño, una propuesta de España.es'],
 'estudio/nosotros/index.html':['Nosotros · Estudio Nacional de Diseño','La idea, la misión y los principios de un estudio que no existe. Propuesta independiente de España.es.','assets/social/estudio.png','Estudio Nacional de Diseño, una propuesta de España.es'],
 'estudio/cuaderno/index.html':['Cuaderno · Estudio Nacional de Diseño','Notas sobre las decisiones que hay detrás de cada prototipo. Propuesta independiente de España.es.','assets/social/estudio.png','Estudio Nacional de Diseño, una propuesta de España.es'],
 'casa47/index.html':['CASA47 · Web en creación','La nueva web de CASA47 está en obras. Mira qué podrás hacer y prueba el cálculo del aval. Propuesta independiente de España.es.','assets/social/casa47-web.png','La nueva web de CASA47 está en obras'],
 'epadron/index.html':['ePadrón · Web en creación','Una mudanza, un solo trámite. Mira cuántos avisos te tocan hoy y qué cambiaría. Web en obras. Propuesta independiente de España.es.','assets/social/epadron-web.png','Cajas de mudanza cruzando de un portal a otro'],
 'helmantia/index.html':['Helmantia · Distrito tecnológico de Salamanca','El Silicon Valley salmantino ya tiene nombre. Una idea para que la tecnología se quede en Salamanca. Web en creación. Propuesta independiente de España.es.','assets/social/helmantia.png','Helmantia, distrito tecnológico de Salamanca'],
 'santa-marta/index.html':['Un logotipo para Santa Marta de Tormes','El escudo de siempre, en una sola tinta. Propuesta independiente de España.es, sin relación con el Ayuntamiento.','assets/social/santa-marta.png','Escudo propuesto para Santa Marta de Tormes'],
 'santa-marta/taller/index.html':['Crea avisos, bandos y placas · Santa Marta de Tormes','Escribe el texto, elige el color y descarga una publicación, una historia, un bando o una placa de ejemplo. Propuesta independiente de España.es.','assets/social/santa-marta.png','Escudo propuesto para Santa Marta de Tormes'],
 'santa-marta/index.html':['Un logotipo para Santa Marta de Tormes','El escudo de siempre, en una sola tinta. Propuesta independiente de España.es, sin relación con el Ayuntamiento.','assets/social/santa-marta.png','Escudo propuesto para Santa Marta de Tormes'],
 'cncia/index.html':['CNCIA · Una propuesta de España.es','Un Centro Nacional de Ciberseguridad e Inteligencia Artificial para unir lo que hoy está repartido. Propuesta independiente, no es un organismo público.','assets/social/cncia.png','CNCIA, una propuesta de España.es'],
 'cncia/centro/index.html':['El centro · CNCIA','Qué organismos se unirían, cuáles seguirían aparte y cómo se organizaría el CNCIA. Propuesta independiente de España.es.','assets/social/cncia.png','CNCIA, una propuesta de España.es'],
 'cncia/formacion/index.html':['Formación y Fondo España AI · CNCIA','Cuánta gente estudia ciberseguridad e IA en España y cómo formar a más desde la FP y la universidad. Propuesta independiente de España.es.','assets/social/cncia.png','CNCIA, una propuesta de España.es'],
 'cncia/empleo/index.html':['Becas y primer empleo · CNCIA','Una beca o un puesto de un año para quien acaba de terminar FP o universidad. Comprueba en cuál encajarías. Propuesta independiente de España.es.','assets/social/cncia.png','CNCIA, una propuesta de España.es'],
 'cncia/fuerza/index.html':['Fuerza Tecnológica · CNCIA','Profesionales de la tecnología trabajando dos años en la Administración, al estilo de US Tech Force. Propuesta independiente de España.es.','assets/social/cncia.png','CNCIA, una propuesta de España.es'],
 'cncia/plan/index.html':['El plan · CNCIA','Presupuesto orientativo, calendario, objetivos para 2035, leyes y fuentes del CNCIA. Propuesta independiente de España.es.','assets/social/cncia.png','CNCIA, una propuesta de España.es'],
 'privacidad.html':['Privacidad · España.es','Conoce cómo España.es trata tus preguntas, opiniones y datos de contacto. Tú mantienes el control.'],
 'politica-privacidad.html':['Política de privacidad · España.es','Información sobre el tratamiento de opiniones, solicitudes para unirse, contacto, almacenamiento y derechos.'],
 'acerca-de.html':['Acerca del proyecto · España.es','Una iniciativa independiente de Alex Martín para simplificar la relación con las administraciones públicas.'],
 'como-funciona.html':['Cómo funciona · España.es','Descubre el buscador de propuestas, sus fuentes y el funcionamiento del proyecto España.es.'],
 'preguntas-frecuentes.html':['Preguntas frecuentes · España.es','Resuelve tus dudas sobre España.es, sus propuestas, el buscador y las opiniones.'],
 'estado.html':['Estado de los servicios · España.es','Comprueba la disponibilidad del buscador de propuestas y del buzón de opiniones de España.es.'],
 'terminos.html':['Términos de uso · España.es','Condiciones de uso del proyecto independiente España.es y sus demostraciones.']
};
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
async function walk(dir){const paths=[];for(const e of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+e.name;if(e.isDirectory())paths.push(...await walk(path));else if(e.name.endsWith('.html'))paths.push(path)}return paths}
const urls=[];
// Páginas de prueba: conservan su noindex y no entran en el mapa del sitio.
const PRUEBAS=new Set(['nuevaera/index.html']);
for(const file of await walk('public')){
 const key=file.slice(7);if(PRUEBAS.has(key))continue;let html=await readFile(file,'utf8');const fallback=html.match(/<title>(.*?)<\/title>/s)?.[1]||'España.es';const [title,description,image='og.png',alt=title]=data[key]||[fallback,'Explora el proyecto independiente España.es.'];
 const path=key==='index.html'?'/':key.endsWith('/index.html')?'/'+key.slice(0,-10):'/'+key,url=origin+path;
 html=html.replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi,'').replace(/<meta\b[^>]*(?:property=["']og:[^"']+["']|name=["'](?:twitter:[^"']+|description|robots)["'])[^>]*>/gi,'').replace(/<title>.*?<\/title>/s,`<title>${esc(title)}</title>`);
 const meta=[`<link rel="canonical" href="${url}">`,`<meta name="description" content="${esc(description)}">`,`<meta name="robots" content="${key==='404.html'?'noindex,follow':'index,follow,max-image-preview:large'}">`,...Object.entries({'og:type':'website','og:url':url,'og:site_name':'España.es','og:locale':'es_ES','og:title':title,'og:description':description,'og:image':origin+'/'+image,'og:image:width':'1200','og:image:height':'630','og:image:type':'image/png','og:image:alt':alt}).map(([k,v])=>`<meta property="${k}" content="${esc(v)}">`),...Object.entries({'twitter:card':'summary_large_image','twitter:site':'@martinigmzz','twitter:creator':'@martinigmzz','twitter:title':title,'twitter:description':key==='index.html'?'Lo que necesites de la Administración, empieza aquí.':description,'twitter:image':origin+'/'+image,'twitter:image:alt':alt}).map(([k,v])=>`<meta name="${k}" content="${esc(v)}">`)];
 html=html.replace(/\s*<\/head>/,meta.join('\n')+'\n</head>');await writeFile(file,html);if(key!=='404.html')urls.push(url);
}
await writeFile('public/robots.txt',`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`);
await writeFile('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>`  <url><loc>${esc(url)}</loc></url>`).join('\n')+'\n</urlset>\n');
console.log(`SEO: ${urls.length} páginas con canonical y tarjetas X; sitemap y robots generados.`);
