# España.es · backend y demostración

`node scripts/build.mjs` genera el Worker de Sites con sus recursos en `dist/server/index.js`. `npm run dev` sirve el proyecto para desarrollo y admite el puerto que proporciona Sites Preview.

El transporte activo del navegador (`public/transport.js`) usa el corpus compartido `public/proposals.js` para responder sobre CASA47, Mi Carpeta Ciudadana y ePadrón. No llama a OpenAI. La API `/api/chat` también usa este corpus y conserva la simulación de Salamanca como demostración. Las medidas se identifican como propuestas y enlazan a sus secciones.

La conversación permanece en memoria. La preferencia de apariencia se guarda en el navegador. Las opiniones enviadas de forma explícita se conservan en D1, por separado y sin historial del chat. La ruta de API valida origen y mensajes y limita las peticiones por instancia; no es una cuota global.

El código de conexión futura a OpenAI permanece inactivo después del retorno de demostración en `backend/chat.mjs`; no basta con añadir una clave para activarlo. Antes de activarlo se debe integrar el programa con su atribución, diferenciarlo de las fuentes oficiales vigentes y actualizar los textos de privacidad y términos. No guardar claves en el repositorio.

Validación del corpus, API y buzón: `npm test`. Consulta `db/README.md` para el esquema y las migraciones.
