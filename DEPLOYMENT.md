# Despliegue automático de España.es

La publicación se ejecuta mediante una automatización de ChatGPT al fusionar una pull request de `ermartinigmzz/espana-es` en `main`. El destino es el proyecto Sites existente `appgprj_6abc19ce43808191beed61e86e4ad25e`, conservando su URL y sus permisos.

## Flujo de trabajo

1. Crear una rama y hacer los cambios.
2. Abrir una pull request contra `main`.
3. Revisar y fusionar la pull request.
4. La automatización recupera la revisión actual de `main`, aplica los cambios sobre el código de Sites y ejecuta `npm test`, `npm run build` y la comprobación de sintaxis del Worker.
5. Solo si las comprobaciones terminan bien, publica esa revisión y comprueba el resultado del despliegue. Si fallan, mantiene la versión publicada y comunica el error.

La ejecución es un trabajo de ChatGPT activado por el evento de GitHub, no un despliegue inmediato de GitHub Actions. Puede tardar varios minutos. Los `push` directos a `main` no disparan esta automatización; sus cambios se incluirán en la siguiente publicación que active una pull request fusionada.

## Estado y reintentos

El código fuente gestionado por Sites conserva `.openai/github-sync.json` con el repositorio, la rama y el SHA de GitHub incorporado en cada despliegue. Si ese SHA ya coincide, no se vuelve a publicar. La revisión de origen de la primera importación es `996ec55e5a04dfd47c66865c60b9ae2859aebf8e`.

Antes de publicar se comprueba de nuevo la cabecera de `main` para no publicar una revisión que ya haya quedado obsoleta. Un fallo no debe marcarse como publicación correcta. Para reintentar una revisión fallida se puede pedir a Codex que publique la revisión actual o fusionar una pull request que corrija la incidencia.

## Accesos

La automatización necesita que sigan conectadas las integraciones de GitHub y Sites y que disponga de un entorno capaz de ejecutar Node.js. No se guardan tokens en GitHub. No modifica la visibilidad del repositorio ni los permisos de la web.

El archivo `.openai/hosting.json` debe seguir apuntando al mismo proyecto Sites. Cambiar la identidad del proyecto no es parte del despliegue.
