# CNCIA

Propuesta de un Centro Nacional de Ciberseguridad e Inteligencia Artificial, en `/cncia`.

- Cuatro páginas estáticas: propuesta, centro, formación y plan. Estilos en `public/cncia/cncia.css`; modo noche con `public/apariencia.js`.
- Los textos y las cifras parten del documento del autor. Las cifras del 017 y de incidentes de 2025 son del balance de INCIBE, consultado en prensa.
- El 22 dic 2026 no se pudieron abrir desde el entorno las webs del BOE, INCIBE, Ivie y los ministerios: los enlaces de `/cncia/plan#fuentes` están sin comprobar uno a uno.
- Tipografía Archivo (licencia OFL).
- Mapa: relieve de Terrain Tiles (AWS Open Data) en proyección cónica conforme, con límites de es-atlas (MIT, datos del IGN, CC BY 4.0). La imagen es `public/cncia/assets/mapa-relieve.webp`.
- Avisos en vivo: `/api/brechas` (`backend/brechas.mjs`) consulta el servidor MCP público de brechas.es y su JSON de la AEPD, y guarda la respuesta cinco minutos. El aviso legal de brechas.es permite citar sus fichas y pide, sin obligar, que se enlace la fuente.
- En el mapa solo salen ayuntamientos, diputaciones y universidades con el lugar en el nombre. El registro no da ubicaciones, así que las empresas no se sitúan.
- Las preguntas se interpretan con reglas, sin IA generativa: empresa, dato, fecha o sector.
