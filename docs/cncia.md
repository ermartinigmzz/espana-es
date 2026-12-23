# CNCIA

Propuesta de un Centro Nacional de Ciberseguridad e Inteligencia Artificial, en `/cncia`.

- Seis páginas estáticas: propuesta, centro, formación, becas y empleo, Fuerza Tecnológica y plan. Estilos en `public/cncia/cncia.css`; modo noche con `public/apariencia.js`.
- Los textos y las cifras parten del documento del autor. Las cifras del 017 y de incidentes de 2025 son del balance de INCIBE, consultado en prensa.
- El 22 dic 2026 no se pudieron abrir desde el entorno las webs del BOE, INCIBE, Ivie y los ministerios: los enlaces de `/cncia/plan#fuentes` están sin comprobar uno a uno.
- Tipografía Archivo (licencia OFL).
- Mapa: relieve de Terrain Tiles (AWS Open Data) en proyección cónica conforme, con límites de es-atlas (MIT, datos del IGN, CC BY 4.0). La imagen es `public/cncia/assets/mapa-relieve.webp`.
- Avisos en vivo: `/api/brechas` (`backend/brechas.mjs`) consulta el servidor MCP público de brechas.es y su JSON de la AEPD, y guarda la respuesta cinco minutos. El aviso legal de brechas.es permite citar sus fichas y pide, sin obligar, que se enlace la fuente.
- En el mapa solo salen ayuntamientos, diputaciones y universidades con el lugar en el nombre. El registro no da ubicaciones, así que las empresas no se sitúan.
- Las preguntas se interpretan con reglas, sin IA generativa: empresa, dato, fecha o sector.
- El chat de España.es usa el mismo registro: `preguntaDeBrechas` decide si la pregunta va de brechas y `gatherBrechasContext` pasa los avisos al modelo. Esas respuestas no se guardan en la caché. Sin modelo configurado, el chat responde directamente con los avisos.
- Entrada de la portada: solo CSS, una vez, al ver el mapa. Con movimiento reducido no hay animación. Los tiempos salen de `.claude/skills/showcase-motion`.
- Fuerza Tecnológica (`/cncia/fuerza`): adapta US Tech Force. techforce.gov rechaza las visitas automáticas, así que los datos salen de la prensa especializada enlazada en las fuentes. Las 150 plazas son una propuesta nuestra: 1.000 por la relación de población entre España y Estados Unidos (unos 49 y 340 millones).
- Becas y primer empleo (`/cncia/empleo`): `public/cncia/empleo.js` calcula en el dispositivo en qué opción encaja cada persona. El plazo de tres años (cinco con discapacidad) es el del artículo 11.3 del Estatuto de los Trabajadores. Las 500 becas, los 300 puestos y su coste son una propuesta nuestra.
- El chat conoce el CNCIA y el END por `public/proposals.js`. Si alguien pregunta por becas o primer empleo en tecnología sin nombrar el CNCIA, el chat busca opciones reales y la propuesta solo se menciona al final (`complementa`).
- Un enlace a `/#pregunta=…` abre el chat con esa pregunta. Se envía sola únicamente si viene de esta misma web.
- `/api/brechas` devuelve un `motivo` si falla. En ese caso la portada y el chat consultan el servidor MCP público desde el navegador con `public/cncia/brechas-directo.js`, que `npm run build` genera a partir de `backend/brechas.mjs`.
