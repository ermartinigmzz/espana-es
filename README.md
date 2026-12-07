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
| `backend/` | Servidor, Grok, propuestas, sedes, Reforma Digital, gráficos Jon González, enlaces @pablogguz_ y @GobiernoAlerta |
| `data/admin-sedes-sources.json` | Inventario incompleto de sedes/portales (enrutado del chat) |
| `data/jon-gonzalez-charts.json` | Catálogo vendored de gráficos económicos de Jon González (@jongonzlz) |
| `data/pablogguz-links.json` | Catálogo curado de enlaces exploratorios de @pablogguz_ |
| `data/gobiernoalerta.json` | Perfil curado de @GobiernoAlerta (avisos / redes institucionales) |
| `scripts/build.mjs` | Compilación para Sites |
| `tests/` | Pruebas de propuestas, sedes, API, persistencia e idempotencia |
| `drizzle/` | Migraciones de la base de opiniones |
| `.cursor/mcp.json` | Servidores MCP (Reforma Digital + datos públicos España) |
| `.vscode/mcp.json` | Los mismos servidores MCP para VS Code |

El buscador llama a `/api/chat`. Con el secreto `XAI_API_KEY` responde con Grok, el programa propuesto, coincidencias del inventario de sedes (lectura en vivo de catálogos activados: Salamanca, Barcelona, Madrid y Tarragona) y datos públicos de Reforma Digital más, cuando encaja, Cómo va España y A dónde van mis impuestos. En preguntas económicas con encaje fuerte (salarios, IRPF, pensiones, vivienda, deuda, etc.) puede adjuntar **como máximo 1–2** gráficos de Jon González (@jongonzlz) desde el archivo público. En preguntas con encaje fuerte (barrios, renta/ingresos, población extranjera, NTA, criminalidad, qué estudiar) puede adjuntar **como máximo 1–2** enlaces curados de @pablogguz_. En preguntas sobre avisos o actividad de cuentas institucionales en redes, alertas ciudadanas o incidencias digitales públicas puede adjuntar **como máximo 1** chip de @GobiernoAlerta (perfil en X). Trámites (padrón, TIE, etc.) no fuerzan gráficos, enlaces exploratorios ni GobiernoAlerta. Sin clave, usa el corpus local, el inventario de sedes y la guía de Salamanca. No introducir claves en los archivos.

### Gráficos Jon González

Catálogo local: `data/jon-gonzalez-charts.json` (246 entradas: `n`, `cat`, `title`, `takeaway`, `url`, `image`). Origen del snapshot: archivo público https://graficos-jongonzlz.vercel.app/ (deep link `#grafico-{n}`) e imágenes en https://elequidistante.github.io/graficos-jongonzlz/. La base Notion del autor no es el feed en vivo (login wall en este entorno). Para refrescar: re-scrapear el archivo Vercel/GitHub Pages y regenerar el JSON; el matcher está en `backend/jon-charts.mjs`.

### Enlaces @pablogguz_

Catálogo local: `data/pablogguz-links.json` (7 entradas: `id`, `title`, `url`, `blurb`, `tags`). Matcher en `backend/pablogguz-links.mjs`: solo sugiere cuando la relevancia es alta; nunca lista el catálogo entero. Aparecen en el contexto de Grok y en el panel de fuentes con atribución `@pablogguz_`.

### @GobiernoAlerta

Perfil curado: `data/gobiernoalerta.json` (`handle`, `url`, `blurb`, `avatar`, `posts` vacío por ahora). Matcher en `backend/gobiernoalerta.mjs`: solo cuando la pregunta trata redes/avisos institucionales, alertas o caídas de servicios públicos digitales; **máximo 1** fuente (el perfil https://x.com/GobiernoAlerta). No hay fetch de timeline en producción (X MCP es de Cursor, no del runtime de la app); `posts[]` queda listo para un feed oficial/API futuro. Trámites y padrón no activan esta fuente.

### Servidores MCP

En `.cursor/mcp.json` y `.vscode/mcp.json`:

- **17 de Reforma Digital** (HTTP Instinct, sin clave): guía https://reforma-digital.es/developers/mcp.md
- **Cómo va España** (`como-va-espana`): `https://comovaespana.es/mcp` — indicadores y resumen; el chat lo consulta por HTTP
- **A dónde van mis impuestos** (`adonde-van-mis-impuestos`): `https://adonde-van-mis-impuestos.vercel.app/api/mcp` — impuestos, gasto, IPC, salarios, presupuestos municipales; el chat lo consulta por HTTP
- **INE oficial** (`es-ine`, stdio): `uvx --with 'mcp>=1.6,<1.12' --with 'pydantic<2.12' --from ine-mcp ine_mcp` (requiere [uv](https://docs.astral.sh/uv/)). Clave distinta de Reforma `ine`. En producción el chat sigue usando Reforma `/ine` (HTTP); Desktop Cursor usa `es-ine` vía uvx
- **DGT** (`dgt`, stdio): `uvx --with 'mcp>=1.6,<1.12' --with 'pydantic<2.12' --from 'dgt-cli[mcp]' dgt mcp`. En producción el chat sigue usando Reforma `/trafico` para incidencias HTTP
- **Renfe CLI** (`renfe-cli`, stdio Desktop): wrapper local `scripts/renfe-mcp.mjs` sobre [luisgonzaleznf/renfe-cli](https://github.com/luisgonzaleznf/renfe-cli) (CLI JSON-first; **no** trae MCP ni URL remota). Instala el binario con `uv tool install git+https://github.com/luisgonzaleznf/renfe-cli` (o `RENFE_BIN`; el shim puede caer a `uvx --from git+… renfe`). Clave distinta de Reforma `renfe`. Herramientas de solo lectura: `stations`, `search`, `delays`, `status`. En producción el chat **sigue** usando Reforma `/renfe` (retrasos HTTP); no conviene llamar al CLI desde Vercel/serverless
- **SpainOS**: no hay MCP (`/mcp` 404) y los términos impiden usar `/api` desde fuera. Logo en `public/assets/spainos.png` para uso futuro. Citación solo vía https://spainos.com/llms.txt hasta que publiquen MCP o den acceso (info@spainos.com)

Logotipos en `public/assets/`: `como-va-espana.png`, `adonde-van-mis-impuestos.png`, `es-ine.png`, `dgt.png`, `renfe-cli.png`, `spainos.png`. En Cursor Desktop, recarga MCP tras abrir el repo.

## Despliegue en Vercel

Sitio en producción: https://espana-es.vercel.app

El directorio `public/` es la web estática y `api/` las funciones serverless (`/api/chat`, `/api/status`, `/api/feedback`). La función de chat incluye `backend/`, `public/proposals.js` y `data/` (inventario de sedes).

1. Importa el repositorio en Vercel (root del repo, no un subdirectorio).
2. En **Settings → Environment Variables** añade `XAI_API_KEY` (Production y Preview). Plantilla: `.env.example`.
3. Opcional: `XAI_MODEL=grok-4.7` (ese es el valor por defecto si no lo defines).
4. Redesplega tras cambiar variables. Comprueba:
   - `GET /api/status` → «Asistente con Grok» en `unknown` si la clave está (no se hace una llamada de pago) e `inactive` si falta.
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

El formulario `Enviar opinión` (y el enlace discreto **Reportar error** del chat) usa `POST /api/feedback`. Persiste en Supabase mgzsocial (`espana_feedback`) o, en desarrollo local, en SQLite/D1. No guarda IP ni identidad. Devuelve una referencia al confirmar el guardado y permite reintentar sin duplicados.

Desde el chat, el reporte incluye contexto para revisión automática: pregunta del usuario, respuesta del bot, URL, user-agent y timestamp. Esos campos son opcionales en envíos generales desde el pie de página.

### Vía de notificación al Project

Tras un alta nueva, el servidor intenta avisar al Project **españa-es Reforma Digital**:

1. **Principal:** crea un issue en `ermartinigmzz/espana-es` con la etiqueta `user-feedback` (secreto `GITHUB_FEEDBACK_TOKEN`). El coordinador puede suscribirse a issues con esa etiqueta o a un webhook de GitHub/automation.
2. **Opcional:** `POST` JSON a `FEEDBACK_PROJECT_WEBHOOK_URL` (endpoint del Project o Cursor automation).
3. **Cola:** si la notificación falla, la fila queda con `notification_status=pending` (misma cola que la automatización Gmail / worker de caché de pendientes).

Payload típico del aviso: `message`, `user_message`, `bot_response`, `url`, `user_agent`, `timestamp`, `id`, `category`.

`GET /api/status` comprueba el acceso al buzón. El servidor de desarrollo aplica migraciones SQLite en `.local/`. Consulta `db/README.md` y `.env.example` (solo nombres de secretos a bind; no inventar valores).

## Añadir propuestas al buscador
En `public/proposals.js`, añade el grupo a `groups` con `title`, `url`, `logo`, `anchor` y `aliases`, y sus medidas a `measures` con `id` único, `group`, `title`, `text` y `keywords`. Crea la página referenciada y sus anclas. La recuperación indexa título, texto y palabras clave automáticamente, tanto en el modo local como en el contexto para Grok. No hay que modificar rutas de temas en el motor. Ejecuta `npm test` y `npm run build` antes de publicar. Las medidas son propuestas, nunca prestaciones vigentes.

## Buzón Supabase
La función `espana-feedback` del proyecto mgzsocial guarda opiniones con RLS y sin lectura pública. Sites usa `FEEDBACK_STORAGE=supabase`; los adaptadores Vercel lo seleccionan automáticamente.

**Secretos a declarar (bind; no pegar valores en el repo):**

| Nombre | Dónde | Uso |
| --- | --- | --- |
| `SUPABASE_FEEDBACK_ANON_KEY` | Vercel / Sites | Cliente → Edge Function |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel (chat cache) + Edge Function | REST `espana_chat_cache` + insert/update feedback |
| `GITHUB_FEEDBACK_TOKEN` | Edge Function (+ Vercel si usas D1 local) | Issues `user-feedback` |
| `FEEDBACK_PROJECT_WEBHOOK_URL` | Edge Function (opcional) | POST al Project/automation |
| `XAI_API_KEY` | Vercel / Sites | Chat con Grok |

Las filas pendientes (`notification_status=pending`) siguen siendo procesables por la automatización Gmail autorizada como respaldo.

## Caché de respuestas (Supabase mgzsocial)

Para acelerar preguntas repetidas, el backend guarda respuestas live completas en la tabla `espana_chat_cache` del proyecto **mgzsocial** (org MGZ Corporative) y las reutiliza si el hit es fresco y no es una consulta volátil (p. ej. retrasos «hoy», PVPC).

- **Fresco** (por defecto menos de ~180 días / 6 meses): sirve la caché.
- **Stale** (≥ TTL): no sirve solo el cached; lanza búsqueda live, detecta cambios y **actualiza** la fila (`chat_cache_stale_refresh` en logs). Configurable con `ESPANA_CACHE_TTL_DAYS` o `ESPANA_CACHE_TTL_MS`.

### Configurar

1. En el [dashboard de Supabase](https://supabase.com/dashboard/project/vwejghgsnibjbqkuhklv) (mgzsocial), ejecuta el SQL de `db/espana-chat-cache.sql` (ya aplicado si usaste la migración del agente).
2. En Vercel → Settings → Environment Variables (Production y Preview):
   - `SUPABASE_URL` (también `SUPABASE_PROJECT_URL` / `PUBLIC_SUPABASE_URL`)
   - `SUPABASE_SERVICE_ROLE_KEY` (también `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_KEY` / JSON `SUPABASE_SECRET_KEYS`)
3. Redesplega. Comprueba `/api/status`: «Caché de respuestas» `operational` y `ttlDays`. Sin secretos resolubles: `unavailable` + log `chat_cache_unconfigured`.
4. Dry-run: `npm run cache:dry-run`.

La UI muestra «Respuesta reciente» en hits frescos. Miss/stale siguen el flujo live.

Plantilla local: `.env.example`. SQL: `db/espana-chat-cache.sql`. Script: `scripts/cache-dry-run.mjs`.


## Fuentes municipales y búsqueda de procedimientos
El índice territorial incorpora los 8.132 municipios del nomenclátor INE a 1 de enero de 2026, con provincia y código INE. No implica que se hayan verificado 8.132 sedes ni sus requisitos. Se conserva la URL de procedencia, fecha y SHA-256 del XLSX. Para actualizarlo: `python scripts/refresh-municipalities.py [URL_XLSX_OFICIAL_INE]`. La actualización valida las 52 provincias, el tamaño y códigos únicos antes de sustituir los datos. No deriva códigos DIR3 ni fabrica dominios municipales.

Las consultas de trámites usan búsqueda web con Grok aunque se haya encontrado un catálogo o un dato de Reforma Digital: un listado de títulos no acredita requisitos, documentos ni plazos. Se separan de las propuestas del proyecto. Las fuentes municipales desconocidas se localizan mediante los directorios oficiales y búsqueda del procedimiento concreto; se deben verificar titularidad, municipio y vigencia. Los bloqueos 403 no se eluden y nunca se presentan como lecturas correctas. Sin clave de xAI o ante un fallo del proveedor solo se ofrece la información local, indicando esa limitación.

Bilbao dispone de rutas explícitas al catálogo, padrón y PDF de inventario. Su lector admite únicamente enlaces de procedimientos del mismo dominio y rechaza redirecciones externas. Para Seguridad Social hay entradas a las guías TGSS de Régimen General, obligaciones empresariales y Sistema RED; el asistente distingue estos casos de RETA y empleo del hogar sin fijar plazos legales en código.

## Isla electoral del 29N

La portada muestra una isla de resultados entre el 29 de noviembre de 2026 a las 14:00 y el 5 de diciembre inclusive. Desde las 14:00 consulta participación; desde las 21:00 añade el escrutinio. El 6 de diciembre deja de mostrarse. La interfaz solo presenta filas publicadas en Supabase y mantiene un estado pendiente si no hay datos; no usa el ejemplo gráfico como resultado real.

Los datos se guardan en `public.espana_29n_participacion` y `public.espana_29n_resultados`. Ambas tablas tienen RLS; el rol público solo puede leer filas con `publicado = true`, y no puede insertar, actualizar ni borrar. Los datos se cargan desde herramientas administrativas de Supabase. Cada corte debe indicar su fecha, su fuente y un enlace HTTPS verificable antes de marcarlo como publicado.

En `partidos`, cada objeto usa `welfare_id` (el identificador del catálogo local de logos Welfare), `siglas`, `nombre`, `porcentaje` y `escanos`. `votos` es opcional. `escrutinio_pct` indica el porcentaje escrutado del corte completo. Para que un lote sea coherente, incluye en una sola fila todos los partidos de ese mismo corte. La aplicación ordena por escaños y porcentaje; los colores y emblemas se resuelven desde el catálogo del motor Welfare y no desde HTML o URLs aportadas por los datos.
