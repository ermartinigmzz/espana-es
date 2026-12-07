# España.es · backend y demostración

`node scripts/build.mjs` genera el Worker de Sites con sus recursos en `dist/server/index.js`. `npm run dev` sirve el proyecto para desarrollo y admite el puerto que proporciona Sites Preview.

## Chat

El transporte del navegador (`public/transport.js`) llama a `/api/chat`.

- **Con `XAI_API_KEY`**: el servidor consulta Grok (`api.x.ai`), inyecta el corpus de propuestas (`public/proposals.js`) cuando encaja la pregunta, resuelve sedes/portales del inventario (`data/admin-sedes-sources.json`) y, si procede, datos públicos de [Reforma Digital](https://reforma-digital.es/developers/mcp.md) (Instinct HTTP, sin clave) más [Cómo va España](https://comovaespana.es/mcp) y [A dónde van mis impuestos](https://adonde-van-mis-impuestos.vercel.app/api/mcp) (`backend/spain-mcp.mjs`). INE/DGT oficiales vía uvx solo en Desktop (`es-ine`, `dgt`); el chat de producción sigue con Reforma `/ine` y `/trafico`. SpainOS sin MCP por ahora.
- **Sin clave**: responde con el corpus local, coincidencias del inventario de sedes (y catálogo de Salamanca si aplica) y la guía de Salamanca (`simulador`).
- Modelo opcional: `XAI_MODEL` (por defecto `grok-4.7`).

No guardar claves en el repositorio. Usa `.env.example` como plantilla. En Vercel, declara `XAI_API_KEY` (y opcionalmente `XAI_MODEL=grok-4.7`) en Environment Variables (Production/Preview) y redespliega. Las funciones viven en `/api` (`api/chat.js`); `vercel.json` incluye `data/` para el inventario. El inventario está incompleto: no scrapear hosts con `listed_host_not_live_checked`.

La conversación permanece en memoria del navegador. Las opiniones van a Supabase (`espana_feedback`) o a SQLite/D1 en local. Los reportes desde el chat adjuntan pregunta, respuesta, URL, user-agent y timestamp para revisión del Project (issue `user-feedback` / webhook). La API valida origen y mensajes y limita peticiones por instancia.

## Validación

`npm test` comprueba corpus, API y buzón. Consulta `db/README.md` para el esquema.
