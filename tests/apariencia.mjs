import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('el modo noche se aplica antes de los estilos y comparte preferencia con España.es',async () => {
 const guion = await readFile('public/apariencia.js','utf8'), portada = await readFile('public/site.js','utf8');
 assert.match(guion,/'espana-theme'/); assert.match(portada,/'espana-theme'/);
 for(const pagina of ['moncloa/index.html','estudio/index.html','estudio/nosotros/index.html','estudio/cuaderno/index.html','cncia/index.html','cncia/centro/index.html','cncia/formacion/index.html','cncia/empleo/index.html','cncia/fuerza/index.html','cncia/plan/index.html','casa47/index.html','epadron/index.html','nuevaera/index.html','helmantia/index.html','santa-marta/index.html','santa-marta/taller/index.html']) {
  const html = await readFile('public/'+pagina,'utf8');
  assert.ok(html.indexOf('src="/apariencia.js"')<html.indexOf('rel="stylesheet"'),pagina);
  assert.match(html,/<script src="\/apariencia\.js"><\/script>/);
  assert.equal(html.match(/data-apariencia/g)?.length,1,pagina);
 }
});
