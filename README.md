# España.es

Prototipo independiente de una puerta única para relacionarse con las administraciones públicas de España. No es un portal oficial ni permite realizar trámites reales.

Incluye las propuestas de Alex Martín para CASA47, Mi Carpeta Ciudadana y ePadrón, y el Ministerio de Transformación Nacional, Reto Digital, Juvenil y de la Vivienda.

## Ejecutar y comprobar

Requiere Node.js 22 o superior en local (SQLite integrado via `node:sqlite`). En Vercel basta Node 20+. No necesita instalar dependencias de terceros.

```sh
git clone https://github.com/ermartinigmzz/espana-es.git
cd espana-es
npm run dev
```

Abre `http://localhost:3000`. Para validar y compilar:

```sh
npm test
npm run build
```

La compilación genera `dist/server/index.js`, un Worker con los recursos incorporados. `dist/` se regenera y no se guarda en este repositorio.

## Dónde editar

| Archivo o carpeta | Contenido |
| --- | --- |
| `public/index.html` | Portada y secciones |
| `public/site.css` | Diseño compartido, cristal, temas y adaptación a móvil |
| `public/*.html` | Privacidad, funcionamiento, preguntas, proyecto y próximos servicios |
| `public/site.js` | Menú, apariencia, opiniones y estado |
| `public/proposals.js` | Propuestas y recuperación de respuestas |
| `public/proposals-ui.js` | Medidas desplegables y vista de Mi Carpeta Ciudadana |
| `public/chat.js` | Interfaz de conversación |
| `public/transport.js` | Cliente de `/api/chat` |
| `public/assets/` | Fotos, logotipos y fuentes locales |
| `backend/` | Servidor, Grok, propuestas, sedes y Reforma Digital |
| `data/admin-sedes-sources.json` | Inventario incompleto de sedes/portales (enrutado del chat) |
| `scripts/build.mjs` | Compilación para Sites |
| `tests/` | Pruebas de propuestas, sedes, API, persistencia e idempotencia |
| `drizzle/` | Migraciones de la base de opiniones |
| `.cursor/mcp.json` | Servidores MCP de Reforma Digital (Cursor Desktop) |
| `.vscode/mcp.json` | Los mismos servidores MCP para VS Code |

El buscador llama a `/api/chat`. Con el secreto `XAI_API_KEY` responde con Grok, el programa propuesto, coincidencias del inventario de sedes (lectura en vivo de catálogos activados: Salamanca, Barcelona, Madrid y Tarragona) y datos públicos de Reforma Digital. Sin clave, usa el corpus local, el inventario de sedes y la guía de Salamanca. No introducir claves en los archivos.

Los 17 servidores MCP de Reforma Digital están en `.cursor/mcp.json` y `.vscode/mcp.json` (guía: https://reforma-digital.es/developers/mcp.md). En Cursor Desktop, recarga MCP tras abrir el repo.

## Despliegue en Vercel

Sitio en producción: https://espana-es.vercel.app

El directorio `public/` es la web estática y `api/` las funciones serverless (`/api/chat`, `/api/status`, `/api/feedback`). La función de chat incluye `backend/`, `public/proposals.js` y `data/` (inventario de sedes).

1. Importa el repositorio en Vercel (root del repo, no un subdirectorio).
2. En **Settings → Environment Variables** añade `XAI_API_KEY` (Production y Preview). Plantilla: `.env.example`.
3. Opcional: `XAI_MODEL=grok-4.7` (ese es el valor por defecto si no lo defines).
4. Redesplega tras cambiar variables. Comprueba:
   - `GET /api/status` → el servicio «Asistente con Grok» en `operational` si la clave está.
   - `POST /api/chat` con `{"messages":[{"role":"user","content":"¿Qué propone CASA47?"}]}` → NDJSON con `intent`/`delta`/`done` (no 404 ni solo el error de conexión).

Sin `XAI_API_KEY` en Vercel el endpoint sigue existiendo y responde con el corpus local + inventario de sedes.

## Guardar cambios

```sh
git pull --ff-only origin main
# Editar los archivos
npm test
npm run build
git add .
git commit -m "Describe el cambio"
git push origin main
```

También se pueden editar archivos de texto desde GitHub. Para cambios grandes, conviene utilizar una rama y una pull request.

## Publicación en Sites

Web desplegada: https://espana-es-concepto.maartiiniik.chatgpt.site

La publicación automática se activa al fusionar una pull request en `main`: una automatización de ChatGPT ejecuta las pruebas, compila y publica en el proyecto Sites existente. Los push directos a `main` no la disparan. Consulta [DEPLOYMENT.md](DEPLOYMENT.md) para conocer el flujo, los requisitos y los reintentos.

`.openai/hosting.json` conserva el identificador del proyecto existente. No crear otro proyecto al actualizar. El repositorio comienza con una copia de la versión publicada cuyo commit de origen es `f49556372ff44e2cbea0a5ee97a352e377149157`.

Los logotipos y otros recursos de terceros conservan sus derechos y licencias correspondientes.

## Opiniones y estado

El formulario `Enviar opinión` usa `POST /api/feedback` y guarda los comentarios en D1 (`DB`) sin recopilar identidad, IP ni conversaciones. Devuelve una referencia al confirmar el guardado y permite reintentar sin duplicados. Los errores de almacenamiento no se muestran como éxitos. Los comentarios solo son accesibles con los permisos actuales del Site; no se mandan correos ni mensajes externos.

`GET /api/status` comprueba el acceso al buzón y distingue las funciones disponibles de las integraciones futuras. El servidor de desarrollo aplica las migraciones en SQLite local, dentro de `.local/`, que no se sube. El despliegue aplica el mismo esquema a D1. Consulta `db/README.md`.

## Añadir propuestas al buscador
En `public/proposals.js`, añade el grupo a `groups` con `title`, `url`, `logo`, `anchor` y `aliases`, y sus medidas a `measures` con `id` único, `group`, `title`, `text` y `keywords`. Crea la página referenciada y sus anclas. La recuperación indexa título, texto y palabras clave automáticamente, tanto en el modo local como en el contexto para Grok. No hay que modificar rutas de temas en el motor. Ejecuta `npm test` y `npm run build` antes de publicar. Las medidas son propuestas, nunca prestaciones vigentes.

## Buzón Supabase
La función `espana-feedback` del proyecto mgzsocial guarda opiniones con RLS y sin lectura pública. Sites usa FEEDBACK_STORAGE=supabase; los adaptadores Vercel lo seleccionan automáticamente. La clave de acceso se guarda únicamente en el entorno con SUPABASE_FEEDBACK_ANON_KEY. En Vercel debe añadirse esta variable desde el panel y volver a desplegar. La clave administrativa solo existe en el entorno de la Edge Function. Las notificaciones pendientes se procesan mediante la automatización Gmail autorizada.
