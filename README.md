# España.es

Prototipo independiente de una puerta única para relacionarse con las administraciones públicas de España. No es un portal oficial ni permite realizar trámites reales.

Incluye las propuestas de Alex Martín para CASA47, Mi Carpeta Ciudadana y ePadrón, y el Ministerio de Transformación Nacional, Reto Digital, Juvenil y de la Vivienda.

## Ejecutar y comprobar

Requiere Node.js 22 o superior. No necesita instalar dependencias de terceros.

```sh
git clone https://github.com/ermartinigmzz/espana-es.git
cd espana-es
npm run dev
```

Abre `http://localhost:3000`. Para validar y compilar:

```sh
node tests/proposals.mjs
npm run build
```

La compilación genera `dist/server/index.js`, un Worker con los recursos incorporados. `dist/` se regenera y no se guarda en este repositorio.

## Dónde editar

| Archivo o carpeta | Contenido |
| --- | --- |
| `public/index.html` | Portada y secciones |
| `public/renewal.css` | Diseño actual y adaptación a móvil |
| `public/style.css` | Estilos base y animaciones |
| `public/proposals.js` | Propuestas y recuperación de respuestas |
| `public/proposals-ui.js` | Medidas desplegables y vista de Mi Carpeta Ciudadana |
| `public/chat.js` | Interfaz de conversación |
| `public/transport.js` | Buscador local y guía de demostración |
| `public/theme.js` | Apariencia clara, oscura o del sistema |
| `public/assets/` | Fotos, logotipos y fuentes locales |
| `backend/` | Servidor de desarrollo y API de demostración |
| `scripts/build.mjs` | Compilación para Sites |
| `tests/proposals.mjs` | Pruebas del contenido, contexto y API |

El buscador utiliza contenido preparado y cita las medidas del proyecto. La consulta general con IA está inactiva. No introducir claves API en los archivos; antes de activar una integración real hay que revisar el transporte y los textos de privacidad.

## Guardar cambios

```sh
git pull --ff-only origin main
# Editar los archivos
node tests/proposals.mjs
npm run build
git add .
git commit -m "Describe el cambio"
git push origin main
```

También se pueden editar archivos de texto desde GitHub. Para cambios grandes, conviene utilizar una rama y una pull request.

## Publicación en Sites

Web desplegada: https://espana-es-concepto.maartiiniik.chatgpt.site

Este repositorio contiene el código de trabajo. Los commits de GitHub no publican automáticamente la web de Sites. Tras actualizarlo, se debe importar y validar la revisión elegida, compilarla y publicarla mediante el flujo de Sites, conservando su configuración y permisos. Puedes pedir a Codex que actualice España.es desde este repositorio.

`.openai/hosting.json` conserva el identificador del proyecto existente. No crear otro proyecto al actualizar. El repositorio comienza con una copia de la versión publicada cuyo commit de origen es `f49556372ff44e2cbea0a5ee97a352e377149157`.

Los logotipos y otros recursos de terceros conservan sus derechos y licencias correspondientes.
