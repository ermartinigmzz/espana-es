// [hora, tipo, título, quién, dónde, fuente]. La hora vacía significa que no consta; sin fuente, se enlaza la agenda oficial del día.
const audiencia = 'https://www.casareal.es/ES/Actividades/Paginas/actividades_actividades_detalle.aspx?data=';
export const events = {
 '2026-12-01':[
  ['09:30','Consejo','Reunión del Consejo de Ministros','Pedro Sánchez','Complejo de La Moncloa, Madrid'],
  ['11:30','Jornada','Observatorio contra la violencia de género y doméstica','Fernando Grande-Marlaska','Senado, Madrid'],
  ['12:30','Cultura','Consejo Estatal de las Artes Escénicas y de la Música','Ernest Urtasun','Ministerio de Cultura, Madrid']
 ],
 '2026-12-02':[
  ['09:30','Viaje','Reunión ministerial de la OTAN','José Manuel Albares','Bruselas'],
  ['12:30','Encuentro','Encuentro con jóvenes sobre la Constitución','Félix Bolaños','Complejo de La Moncloa, Madrid']
 ],
 '2026-12-03':[
  ['10:30','Consejo','Comisión General de Secretarios de Estado y Subsecretarios','Félix Bolaños','Complejo de La Moncloa, Madrid'],
  ['13:00','Cultura','Anuncio de la Capital Europea de la Cultura 2031','Ernest Urtasun','Museo Arqueológico Nacional, Madrid'],
  ['18:00','Jornada','Clausura de CONAMA 2026','Sara Aagesen','IFEMA Madrid']
 ],
 '2026-12-04':[['11:00','Reunión','Encuentro con operadores de gas y petróleo','Sara Aagesen','Ministerio para la Transición Ecológica, Madrid']],
 '2026-12-06':[['12:00','Acto','48.º aniversario de la Constitución','Pedro Sánchez','Congreso de los Diputados, Madrid']],
 '2026-12-09':[
  ['08:30','Reunión','Comité de Situación sobre Ceuta','Ángel Víctor Torres','Complejo de La Moncloa, Madrid'],
  ['09:30','Consejo','Reunión del Consejo de Ministros','Pedro Sánchez','Complejo de La Moncloa, Madrid'],
  ['10:30','Acto','Premios de la Fundación Víctimas del Terrorismo','Fernando Grande-Marlaska','Mutua Madrileña, Madrid']
 ],
 '2026-12-10':[
  ['11:00','Viaje','Consejo de Energía de la Unión Europea','Sara Aagesen','Bruselas'],
  ['11:00','Consejo','Comisión General de Secretarios de Estado y Subsecretarios','Félix Bolaños','Complejo de La Moncloa, Madrid'],
  ['15:00','Viaje','Reunión del Eurogrupo','Carlos Cuerpo','Bruselas']
 ],
 '2026-12-11':[
  ['09:00','Viaje','Reunión del Ecofin','Carlos Cuerpo','Bruselas'],
  ['12:00','Acto','Nueva sede de la Fiscalía General del Estado','Félix Bolaños','Paseo de la Castellana, 19, Madrid']
 ],
 '2026-12-14':[['10:00','Traspaso','Reunión para el traspaso de poderes','Pedro Sánchez y Alberto Núñez Feijóo','Complejo de La Moncloa, Madrid']],
 '2026-12-15':[
  ['09:00','Reunión','Consejo de Política Exterior','Pedro Sánchez','Complejo de La Moncloa, Madrid'],
  ['09:30','Consejo','Reunión del Consejo de Ministros','Pedro Sánchez','Complejo de La Moncloa, Madrid']
 ],
 '2026-12-16':[
  ['14:25','Acto','Visita a la capilla ardiente de Pasqual Maragall','Pedro Sánchez','Palau de la Generalitat, Barcelona'],
  ['20:00','Viaje','Cena del Consejo Europeo con Narendra Modi','Pedro Sánchez','Edificio Europa, Bruselas'],
  ['21:45','Viaje','Reunión del Consejo Europeo','Pedro Sánchez','Bruselas']
 ],
 '2026-12-17':[
  ['12:00','Consejo','Comisión General de Secretarios de Estado y Subsecretarios','Félix Bolaños','Complejo de La Moncloa, Madrid'],
  ['12:30','Acto','Premios de la Alianza STEAM 2026','Milagros Tolón','Ministerio de Educación, Madrid'],
  ['16:00','Traspaso','Primera reunión de equipos para el traspaso de poderes','Félix Bolaños y Diego Rubio','Complejo de La Moncloa, Madrid']
 ],
 '2026-12-18':[
  ['09:30','Reunión','Plan de Acción del Sistema Ferroviario','Carlos Cuerpo','Ministerio de Transportes, Madrid'],
  ['17:30','Acto','Nueva sede de Casa Asia','José Manuel Albares','Barcelona']
 ],
 '2026-12-21':[
  ['08:45','Consejo','Consejo de Seguridad Nacional','Pedro Sánchez','Complejo de La Moncloa, Madrid'],
  ['09:30','Consejo','Último Consejo de Ministros del año','Pedro Sánchez','Complejo de La Moncloa, Madrid']
 ],
 '2026-12-22':[
  ['10:00','Cortes','Decretos ante la Diputación Permanente','Yolanda Díaz, Arcadi España y Elma Saiz','Congreso de los Diputados, Madrid'],
  ['11:00','Acto','Homenaje a las víctimas del Patronato de Protección a la Mujer','Félix Bolaños','Palacio de Parcent, Madrid'],
  ['17:00','Traspaso','Reunión para el traspaso de poderes','Félix Bolaños y José Manuel Albares','Complejo de La Moncloa, Madrid'],
  ['18:30','Traspaso','Reunión de equipos para el traspaso de poderes','Carlos Cuerpo, Félix Bolaños, José Manuel Albares y Arcadi España','Complejo de La Moncloa, Madrid']
 ],
 '2026-12-23':[['10:00','Cortes','Constitución del Congreso y del Senado','Asisten Félix Bolaños, José Manuel Albares y otros miembros del Gobierno en funciones','Congreso y Senado, Madrid']],
 '2026-12-24':[['09:00','Reunión','Videoconferencia con las tropas en el exterior','Pedro Sánchez, Margarita Robles y el jefe del Estado Mayor de la Defensa','','https://www.lamoncloa.gob.es/presidente/actividades/Paginas/2026/241226-sanchez-videoconferencia-tropas.aspx']],
 '2026-12-28':[
  ['10:30','Casa Real','Consultas del Rey: UPN','Felipe VI y Cristina Ibarrola','Palacio de La Zarzuela, Madrid',audiencia+17197],
  ['11:30','Casa Real','Consultas del Rey: Coalición Canaria','Felipe VI y Cristina Valido','Palacio de La Zarzuela, Madrid',audiencia+17198],
  ['12:30','Casa Real','Consultas del Rey: Primero Canarias','Felipe VI y Teodoro Sosa','Palacio de La Zarzuela, Madrid',audiencia+17199],
  ['13:30','Casa Real','Consultas del Rey: PNV','Felipe VI y Maribel Vaquero','Palacio de La Zarzuela, Madrid',audiencia+17200],
  ['16:30','Casa Real','Consultas del Rey: Compromís','Felipe VI y Àgueda Micó','Palacio de La Zarzuela, Madrid',audiencia+17201],
  ['17:30','Casa Real','Consultas del Rey: Frente Amplio','Felipe VI y Ada Colau','Palacio de La Zarzuela, Madrid',audiencia+17202]
 ],
 '2026-12-29':[
  ['10:00','Casa Real','Consultas del Rey: Vox','Felipe VI y Santiago Abascal','Palacio de La Zarzuela, Madrid',audiencia+17203],
  ['11:00','Casa Real','Consultas del Rey: PSOE','Felipe VI y Francina Armengol','Palacio de La Zarzuela, Madrid',audiencia+17204],
  ['12:00','Casa Real','Consultas del Rey: PP','Felipe VI y Alberto Núñez Feijóo','Palacio de La Zarzuela, Madrid',audiencia+17205]
 ],
 '2027-01-12':[['','Cortes','Debate de investidura','Alberto Núñez Feijóo, candidato propuesto por el Rey','Congreso de los Diputados, Madrid','https://www.infobae.com/espana/2026/12/29/cayetana-alvarez-de-toledo-convoca-la-investidura-de-feijoo-para-los-dias-12-y-13-de-enero/']],
 '2027-01-13':[['','Cortes','Votación de investidura','Alberto Núñez Feijóo, candidato propuesto por el Rey','Congreso de los Diputados, Madrid','https://www.infobae.com/espana/2026/12/29/cayetana-alvarez-de-toledo-convoca-la-investidura-de-feijoo-para-los-dias-12-y-13-de-enero/']]
};
