# España.es · backend y demostración

`node scripts/build.mjs` genera el Worker de Sites con sus recursos en `dist/server/index.js`. `npm run dev` sirve el proyecto para desarrollo y admite el puerto que proporciona Sites Preview.

## Chat

El transporte del navegador (`public/transport.js`) llama a `/api/chat`.

- **Con `XAI_API_KEY`**: el servidor consulta Grok (`api.x.ai`), inyecta el corpus de propuestas (`public/proposals.js`) cuando encaja la pregunta y, si procede, datos públicos de [Reforma Digital](https://reforma-digital.es/developers/mcp.md) (Instinct HTTP, sin clave).
- **Sin clave**: responde con el corpus local y la guía de Salamanca (`simulador`).
- Modelo opcional: `XAI_MODEL` (por defecto `grok-3-mini`).

No guardar claves en el repositorio. En Cursor, declara `XAI_API_KEY` como secreto de la app.

La conversación permanece en memoria del navegador. Las opiniones van a D1, sin historial del chat. La API valida origen y mensajes y limita peticiones por instancia.

## Validación

`npm test` comprueba corpus, API y buzón. Consulta `db/README.md` para el esquema.
