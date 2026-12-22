// Artículos de muestra: resúmenes propios a partir de notas oficiales. Cada uno enlaza a su fuente.
const web = 'https://www.lamoncloa.gob.es/';
export const noticias = {
 'escudo-social': {
  tema:'Consejo de Ministros', fecha:'2026-12-21', titulo:'El escudo social se prorroga hasta el 31 de enero',
  entradilla:'El Consejo de Ministros alarga un mes la protección de los suministros básicos y los descuentos del bono social eléctrico.',
  imagen:{src:'/moncloa/assets/consejo-ministros.webp',alt:'El Consejo de Ministros reunido alrededor de la mesa, presidido por Pedro Sánchez',pie:'Último Consejo de Ministros de 2026, el 21 de diciembre. Foto: Pool Moncloa.',foco:'50% 45%'},
  claves:['No se puede cortar el agua, la luz ni el gas a consumidores vulnerables.','El bono social eléctrico mantiene sus descuentos extraordinarios.','Las medidas se aplican durante enero de 2027.'],
  cuerpo:[
   ['Qué se ha aprobado',['El Gobierno ha prorrogado varias medidas del Plan Integral de Respuesta a la Crisis en Oriente Medio. La más directa para los hogares es la prohibición de cortar los suministros básicos a los consumidores vulnerables, que sigue vigente hasta el 31 de enero.','Siguen además las ayudas a los sectores agrario, pesquero y del transporte por carretera.','En enero se mantiene también la rebaja de los carburantes: 15 céntimos por litro en la gasolina sin plomo y 20 en el gasóleo de automoción.']],
   ['Inversión extranjera y RTVE',['El Consejo ha aprobado además una norma sobre inversión extranjera. Busca combinar la apertura a los inversores con la protección de los sectores estratégicos.','Otra medida aclara el tratamiento fiscal de RTVE a efectos de su financiación. Según la portavoz, no cambia sus obligaciones tributarias ni condona deudas.']],
   ['Qué falta',['Los reales decretos leyes necesitan la convalidación del Congreso, que se constituye el 23 de diciembre.']]
  ],
  fuentes:[['Resumen del Consejo de Ministros',web+'consejodeministros/resumenes/paginas/2026/211226-rueda-prensa-ministros.aspx']]
 },
 'fondos-europeos': {
  tema:'Economía', fecha:'2026-12-22', titulo:'España recibe el último pago del Plan de Recuperación',
  entradilla:'La Comisión Europea ha abonado 21.322,6 millones de euros. Es el séptimo y último desembolso, tras validar 141 hitos y objetivos.',
  cifras:[['21.322,6 M€','Importe del último pago'],['98.923,5 M€','Total recibido por España'],['141','Hitos y objetivos validados']],
  cuerpo:[
   ['De qué se compone el pago',['España recibe 17.192,3 millones de euros en transferencias y 4.130,3 millones en préstamos. Había presentado la solicitud el 30 de septiembre.']],
   ['En qué se ha usado',['Entre los objetivos validados hay cerca de 16.000 viviendas sociales construidas o rehabilitadas y más de 53.000 viviendas con mejoras energéticas.','También figuran más de 116.300 puntos de recarga para vehículos eléctricos y la renovación de 825 kilómetros de vías de tren.']],
   ['Qué falta',['La Comisión considera que algunos objetivos solo se han cumplido en parte. España tiene dos meses para presentar observaciones y documentación.']]
  ],
  fuentes:[['Nota de Economía, Comercio y Empresa en La Moncloa',web+'serviciosdeprensa/notasprensa/economia-comercio-empresa/paginas/2026/221226-ultimo-desembolso-plan-recuperacion.aspx']]
 },
 'becas-educacion': {
  tema:'Educación', fecha:'2026-12-22', titulo:'Las becas llegan a más de tres millones de estudiantes',
  entradilla:'El gasto público en educación creció un 4,9 % en el curso 2024-2025. El dinero para becas y ayudas subió un 6,4 %.',
  imagen:{src:'/moncloa/assets/aula-informatica.webp',alt:'Estudiantes de espaldas ante los ordenadores de un aula',pie:'Alumnado en una clase. Imagen de archivo de La Moncloa.',foco:'50% 60%'},
  cifras:[['71.396,2 M€','Gasto público en educación'],['3.991,6 M€','Becas y ayudas'],['3.082.328','Estudiantes beneficiados']],
  cuerpo:[
   ['Más docentes',['El curso 2024-2025 contó con 992.839 docentes, 13.691 más que el anterior. En los centros no universitarios de régimen general hay 10,9 alumnos por profesor; antes eran 11,1.']],
   ['Más estudiantes',['El sistema educativo suma 11.079.313 estudiantes. La universidad es donde más crece, con 72.379 más.']],
   ['Abandono escolar',['El abandono educativo temprano baja del 13 % al 12,8 %. Entre las mujeres se queda en el 9,5 %; entre los hombres sube una décima, hasta el 15,9 %.']]
  ],
  fuentes:[['Nota de Educación en La Moncloa',web+'serviciosdeprensa/notasprensa/educacion-fp-deportes/paginas/2026/221226-gasto-publico-educacion.aspx']]
 },
 'pensiones-2027': {
  tema:'Seguridad Social', fecha:'2026-12-17', titulo:'Las pensiones contributivas subirán un 3,5 % en 2027',
  entradilla:'La subida se aplica desde el 1 de enero. Es mayor en las pensiones mínimas, las no contributivas y el ingreso mínimo vital.',
  imagen:{src:'/moncloa/assets/saiz-pensiones.webp',alt:'Elma Saiz habla ante el micrófono en la sala de prensa de La Moncloa',pie:'Elma Saiz presenta la subida de las pensiones el 15 de diciembre. Foto: Pool Moncloa.',foco:'50% 30%'},
  cifras:[['3,5 %','Pensiones contributivas'],['8,8 %','Pensiones mínimas, aproximadamente'],['14,1 %','No contributivas e ingreso mínimo vital']],
  cuerpo:[
   ['Cómo se calcula',['La subida de las contributivas sigue la inflación media entre diciembre de 2025 y noviembre de 2026, según la fórmula de la Ley 21/2021. Afecta a más de 10,6 millones de pensiones.']],
   ['Cuánto suben las mínimas',['La pensión mínima de jubilación a partir de los 65 años, sin cónyuge, pasa de 13.106,80 a 14.266 euros al año.','El aumento llega al 14,2 % en las pensiones con cónyuge a cargo y en las de viudedad con cargas familiares.']],
   ['Ya está convalidada',['El Consejo de Ministros aprobó el real decreto ley el 15 de diciembre y el BOE lo publicó al día siguiente. La Diputación Permanente del Congreso lo convalidó el 22 de diciembre, según EFE.']]
  ],
  fuentes:[['Nota de la Seguridad Social en La Moncloa',web+'serviciosdeprensa/notasprensa/inclusion/paginas/2026/171226-revalorizacion-pensiones.aspx'],['Ministerio de Inclusión, Seguridad Social y Migraciones','https://www.inclusion.gob.es/w/mas-de-10-6-millones-de-pensiones-contributivas-subiran-el-3-5-y-las-minimas-y-no-contributivas-lo-haran-entre-el-8-8-y-el-14-2-en-2027'],['Agenda del Gobierno del 22 de diciembre',web+'gobierno/agenda/paginas/agenda.aspx?d=20261222'],['Consejo de Ministros del 15 de diciembre',web+'consejodeministros/resumenes/paginas/2026/151226-rueda-prensa-ministros.aspx']]
 },
 'operacion-navidad': {
  tema:'Interior', fecha:'2026-12-17', titulo:'Tráfico prevé 24 millones de viajes por Navidad',
  entradilla:'La operación especial de la DGT dura hasta la medianoche del 6 de enero. Las tardes del 23 y del 30 de diciembre son los peores momentos para salir.',
  imagen:{src:'/moncloa/assets/trafico-navidad.webp',alt:'Coches en una autovía rodeada de pinos, con una ciudad al fondo',pie:'Imagen difundida por La Moncloa con el anuncio de la operación especial.',foco:'50% 60%'},
  claves:['Navidad: del 23 al 27 de diciembre.','Año Nuevo: del 30 de diciembre al 3 de enero.','Reyes: 5 y 6 de enero.'],
  cuerpo:[
   ['Cuándo evitar la carretera',['Para salir, la DGT espera las peores horas entre las 16:00 y las 22:00 del 23 y del 30 de diciembre.','La vuelta se concentra el 27 de diciembre, el 3 de enero y el 6 de enero, sobre todo entre las 16:00 y las 23:00.']],
   ['Novedades de este año',['Si el tráfico se detiene en una autopista o autovía y se acerca un vehículo de emergencia, hay que apartarse y dejar un carril libre.','Cuando la nieve dificulte la circulación en estas vías, está prohibido adelantar y hay que ir por el carril derecho.']]
  ],
  fuentes:[['Nota de Interior en La Moncloa',web+'serviciosdeprensa/notasprensa/interior/Paginas/2026/171226-operacion-especial-navidad.aspx']]
 },
 'consejo-europeo': {
  tema:'Presidencia', fecha:'2026-12-16', titulo:'Sánchez asiste al Consejo Europeo en Bruselas',
  entradilla:'El presidente en funciones participó en la reunión de los líderes de la Unión Europea, a la que también acudió el primer ministro de la India, Narendra Modi.',
  imagen:{src:'/moncloa/assets/consejo-europeo.webp',alt:'Foto de familia de los líderes de la Unión Europea con Narendra Modi',pie:'Foto de familia del Consejo Europeo, el 16 de diciembre en Bruselas. Foto: Pool Moncloa y Pool UE.',foco:'50% 60%'},
  cuerpo:[
   ['Qué se sabe de la reunión',['El Consejo Europeo se reunió en Bruselas el 16 de diciembre. Pedro Sánchez intervino en la sesión y participó en la foto de familia con Narendra Modi.','Según las imágenes que ha publicado La Moncloa, saludó al presidente del Consejo Europeo, António Costa; al presidente francés, Emmanuel Macron, y al primer ministro de Finlandia, Petteri Orpo.']],
   ['Por qué asistió en funciones',['El Gobierno sigue en funciones desde las elecciones generales del 29 de noviembre y hasta que tome posesión el siguiente.']]
  ],
  enlace:['Seguir el traspaso paso a paso','?vista=traspaso'],
  fuentes:[['Galería de La Moncloa',web+'multimedia/galeriasfotograficas/presidente/Paginas/2026/161226-sanchez-consejo-europeo.aspx'],['Vídeo de La Moncloa',web+'multimedia/videos/presidente/Paginas/2026/161226-sanchez-consejo-europeo.aspx']]
 },
 'reunion-traspaso': {
  tema:'Presidencia', fecha:'2026-12-14', titulo:'Sánchez y Feijóo abren el traspaso de poderes',
  entradilla:'El presidente en funciones recibió en La Moncloa al presidente del Partido Popular para facilitar el relevo en el Gobierno.',
  imagen:{src:'/moncloa/assets/sanchez-feijoo.webp',alt:'Pedro Sánchez y Alberto Núñez Feijóo se dan la mano a la entrada del Palacio de la Moncloa',pie:'Pedro Sánchez y Alberto Núñez Feijóo, en La Moncloa el 14 de diciembre. Foto: Pool Moncloa.',foco:'50% 0'},
  cuerpo:[
   ['Para qué sirvió la reunión',['Pedro Sánchez y Alberto Núñez Feijóo se reunieron el 14 de diciembre. Según La Moncloa, el objetivo era facilitar el traspaso de poderes a un nuevo Gobierno tras las elecciones generales del 29 de noviembre.']],
   ['Los siguientes pasos',['Los equipos se citaron por primera vez el 17 de diciembre. La agenda oficial incluye otras dos reuniones el 22, a las 17:00 y a las 18:30. El Congreso y el Senado se constituyen el 23.','Después llegan las consultas del Rey, el debate de investidura y la toma de posesión. Esas fechas aún no se han anunciado.']]
  ],
  enlace:['Seguir el traspaso paso a paso','?vista=traspaso'],
  fuentes:[['Nota de La Moncloa',web+'presidente/actividades/paginas/2026/141226-sanchez-reuni-n-feijoo.aspx'],['Agenda del Gobierno',web+'gobierno/agenda/paginas/agenda.aspx']]
 },
 'ley-universitaria': {
  tema:'Consejo de Ministros', fecha:'2026-12-01', titulo:'El Gobierno recurrirá la ley universitaria andaluza',
  entradilla:'El recurso de inconstitucionalidad afecta a nueve artículos de la Ley 1/2026, Universitaria para Andalucía.',
  imagen:{src:'/moncloa/assets/saiz-universidad.webp',alt:'Elma Saiz en la rueda de prensa posterior al Consejo de Ministros',pie:'Elma Saiz, tras el Consejo de Ministros del 1 de diciembre. Foto: Pool Moncloa.',foco:'50% 12%'},
  claves:['El Gobierno sostiene que la ley invade competencias del Estado.','También considera que afecta a la autonomía de las universidades.','El acuerdo pide suspender los artículos recurridos.'],
  cuerpo:[
   ['Los motivos',['El Gobierno se apoya en un informe del Consejo de Estado. Considera que la norma entra en materias estatales: Seguridad Social, legislación laboral y normativa básica universitaria.','Entre los puntos discutidos están las nuevas modalidades de contratación de personal docente e investigador, que quedan fuera del catálogo de la Ley Orgánica 2/2023.']],
   ['La autonomía universitaria',['Según el Gobierno, la ley regula asuntos que corresponden a los estatutos y a los órganos propios de cada universidad.']],
   ['Qué puede pasar ahora',['El acuerdo invoca el artículo 161.2 de la Constitución para pedir la suspensión de los preceptos impugnados. La decisión de fondo corresponde al Tribunal Constitucional.']]
  ],
  fuentes:[['Resumen del Consejo de Ministros',web+'consejodeministros/resumenes/Paginas/2026/011226-rueda-prensa-ministros.aspx'],['Referencia del Consejo de Ministros',web+'consejodeministros/referencias/paginas/2026/20261201-referencia-rueda-de-prensa-ministros.aspx']]
 },
 'espana-brasil': {
  tema:'Presidencia', fecha:'2026-11-16', titulo:'España y Brasil refuerzan su relación bilateral',
  entradilla:'Pedro Sánchez recibió en La Moncloa a Luiz Inácio Lula da Silva, en su primera visita a un país europeo desde su reelección.',
  imagen:{src:'/moncloa/assets/sanchez-lula.webp',alt:'Luiz Inácio Lula da Silva y Pedro Sánchez se dan la mano ante las banderas de Brasil, España y la Unión Europea',pie:'Lula da Silva y Pedro Sánchez, en La Moncloa el 16 de noviembre. Foto: Pool Moncloa.',foco:'50% 0'},
  cuerpo:[
   ['De qué hablaron',['Los dos presidentes repasaron la agenda bilateral, con el objetivo de reforzar los vínculos económicos y sociales.','También trataron el futuro de las Naciones Unidas y la defensa de las instituciones democráticas. Sánchez destacó el derecho internacional y el multilateralismo.']],
   ['El precedente',['En abril de 2026 ambos presidieron en Barcelona la primera Cumbre España-Brasil.']]
  ],
  fuentes:[['Nota de La Moncloa',web+'presidente/actividades/paginas/2026/161126-sanchez-encuentro-lula.aspx'],['I Cumbre España-Brasil',web+'presidente/actividades/Paginas/2026/170426-sanchez-cumbre-espana-brasil.aspx']]
 },
 'videollamada-mexico': {
  tema:'Presidencia', fecha:'2026-11-12', titulo:'Conversación con México tras la Cumbre Iberoamericana',
  entradilla:'Pedro Sánchez y la presidenta de México, Claudia Sheinbaum, repasaron por videollamada la cumbre de Madrid y la relación entre los dos países.',
  imagen:{src:'/moncloa/assets/sanchez-sheinbaum.webp',alt:'Pedro Sánchez, sentado en su mesa, habla con Claudia Sheinbaum, que aparece en una pantalla',pie:'Videollamada del 12 de noviembre. Foto: Pool Moncloa.'},
  claves:['La cumbre de Madrid aprobó una declaración conjunta y cinco acuerdos.','Los acuerdos tratan materias como protección civil o inteligencia artificial.','En 2027 se cumplen 50 años del restablecimiento de las relaciones diplomáticas.'],
  cuerpo:[
   ['De qué hablaron',['La conversación trató la relación bilateral y los resultados de la XXX Cumbre Iberoamericana, celebrada en Madrid.','Sánchez destacó la importancia de los lazos entre ambos países y su apoyo a la democracia y al multilateralismo.']],
   ['El vínculo cultural',['El presidente recordó la exposición «México: tierra de acogida. Arte del exilio y diálogos de ultramar», en la Biblioteca Nacional. Está dedicada a la acogida mexicana del exilio republicano y a lo que los exiliados aportaron al país.']]
  ],
  fuentes:[['Nota de La Moncloa',web+'presidente/actividades/Paginas/2026/121126-sanchez-videollamada-sheinbaum.aspx']]
 }
};
