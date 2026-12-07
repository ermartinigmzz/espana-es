import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gatherPablogguzLinksContext,planPablogguzLinks,pablogguzLinksLikely} from '../backend/pablogguz-links.mjs';

const catalog=JSON.parse(readFileSync(new URL('../data/pablogguz-links.json',import.meta.url),'utf8'));
assert.equal(catalog.attribution,'@pablogguz_');
assert.equal(catalog.links.length,7);
assert.ok(catalog.links.every(l=>l.id&&l.title&&l.url&&l.blurb&&Array.isArray(l.tags)&&l.tags.length));

const positives=[
 ['Datos de mi barrio en Madrid','wikibarrio'],
 ['Quiero comparar mi ingreso con el resto de España','compara-tu-ingreso'],
 ['¿De dónde viene la población extranjera en España?','dedonde'],
 ['Observatorio de las condiciones de vida y renta','observatorio-renta'],
 ['Explorador NTA España transferencias por edad','nta-spain'],
 ['estadísticas de criminalidad en España','datoscrimen'],
 ['¿Qué estudiar según salidas laborales?','que-estudio']
];

for(const [q,id] of positives){
 assert.equal(pablogguzLinksLikely(q),true,q);
 const plan=planPablogguzLinks(q);
 assert.ok(plan?.links?.length>=1&&plan.links.length<=2,q);
 assert.equal(plan.links[0].id,id,`${q} → ${id} (got ${plan.links.map(l=>l.id).join(',')})`);
 const ctx=gatherPablogguzLinksContext(q);
 assert.ok(ctx?.text);
 assert.match(ctx.text,/@pablogguz_/);
 assert.equal(ctx.sources[0].origin,'pablogguz');
 assert.ok(ctx.sources[0].url.startsWith('https://'));
 assert.ok(ctx.sources.length<=2);
}

const negatives=[
 'Cómo sacar el volante de padrón en Salamanca',
 'Renovación del TIE',
 'trámites de empadronamiento en Madrid',
 'cita previa para el DNI',
 'hola',
 'gracias',
 'qué tiempo hace mañana'
];

for(const q of negatives){
 assert.equal(planPablogguzLinks(q),null,q);
 assert.equal(pablogguzLinksLikely(q),false,q);
 assert.equal(gatherPablogguzLinksContext(q),null,q);
}

// Nunca volcar el catálogo entero ante una pregunta genérica débil.
assert.equal(planPablogguzLinks('datos de España'),null);

console.log('Matcher @pablogguz_: positivos temáticos y bloqueo padrón/TIE/trámites verificados.');
