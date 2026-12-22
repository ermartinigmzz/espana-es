# Barra móvil de La Moncloa

La barra fija aparece hasta 720 px de ancho. Es un complemento de la
navegación superior y contiene Inicio, Traspaso, Actualidad, Ejecutivo y Agenda.

- La sección visible mueve la lente y se indica con `aria-current="location"`.
- Se puede seleccionar cada destino con un toque, un clic o el teclado.
  El arrastre horizontal desplaza la lente y navega al soltarla. El gesto
  vertical queda disponible para desplazar la página.
- El fondo transparente usa desenfoque cuando está disponible y conserva
  un fondo legible sin él. El margen inferior tiene en cuenta el área segura.
- Con movimiento reducido se desactivan las transiciones y la lente salta
  entre posiciones sin estirarse.

Para revisar, abrir `/moncloa/` a 320 y 390 px, desplazarse entre secciones,
probar toque y arrastre, y repetir con movimiento reducido activado.

La estructura está en [index.html](../../public/moncloa/index.html), el aspecto
en [moncloa.css](../../public/moncloa/moncloa.css) y los gestos en
[moncloa.js](../../public/moncloa/moncloa.js).
