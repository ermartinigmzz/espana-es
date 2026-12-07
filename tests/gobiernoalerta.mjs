import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gatherGobiernoAlertaContext,planGobiernoAlerta,gobiernoAlertaLikely} from '../backend/gobiernoalerta.mjs';

const catalog=JSON.parse(readFileSync(new URL('../data/gobiernoalerta.json',import.meta.url),'utf8'));
assert.equal(catalog.handle,'@GobiernoAlerta');
assert.equal(catalog.userId,'1299503617850966016');
assert.equal(catalog.url,'https://x.com/GobiernoAlerta');
assert.match(catalog.blurb,/movimientos en redes sociales de cuentas institucionales/i);
assert.equal(catalog.attribution,'@GobiernoAlerta');
assert.ok(Array.isArray(catalog.posts));

const positives=[
 '¿Qué ha dicho el gobierno en redes esta semana?',
 'Seguimiento de cuentas institucionales en X',
 'Avisos de cuentas públicas en redes sociales',
 'Alertas del gobierno en redes institucionales',
 'Alertas de ciberseguridad para ciudadanos',
 'Caída de servicios digitales del gobierno',
 'Movimientos en redes de cuentas institucionales',
 'Actividad en redes del gobierno y ministerios',
 'GobiernoAlerta qué publican las cuentas públicas',
 'Monitorizar redes institucionales españolas'
];

for(const q of positives){
 assert.equal(gobiernoAlertaLikely(q),true,q);
 const plan=planGobiernoAlerta(q);
 assert.ok(plan?.source,q);
 assert.equal(plan.source.url,'https://x.com/GobiernoAlerta',q);
 assert.equal(plan.attribution,'@GobiernoAlerta',q);
 const ctx=gatherGobiernoAlertaContext(q);
 assert.ok(ctx?.text,q);
 assert.match(ctx.text,/@GobiernoAlerta/);
 assert.match(ctx.text,/movimientos en redes sociales/i);
 assert.equal(ctx.sources.length,1,q);
 assert.equal(ctx.sources[0].origin,'gobiernoalerta');
 assert.equal(ctx.sources[0].url,'https://x.com/GobiernoAlerta');
 assert.equal(ctx.sources[0].attribution,'@GobiernoAlerta');
}

const negatives=[
 'Cómo sacar el volante de padrón en Salamanca',
 'trámites de empadronamiento en Madrid',
 'Renovación del TIE',
 'cita previa para el DNI',
 'Cómo pedir cita en la sede electrónica de la AEAT',
 'hola',
 'gracias',
 'qué tiempo hace mañana',
 'datos de mi barrio en Madrid',
 'comparar mi renta con España'
];

for(const q of negatives){
 assert.equal(planGobiernoAlerta(q),null,q);
 assert.equal(gobiernoAlertaLikely(q),false,q);
 assert.equal(gatherGobiernoAlertaContext(q),null,q);
}

// Máximo un chip aunque el tema pegue fuerte.
const ctx=gatherGobiernoAlertaContext('Alertas institucionales y cuentas públicas en redes del gobierno');
assert.equal(ctx.sources.length,1);

console.log('Matcher @GobiernoAlerta: positivos de redes/avisos y bloqueo padrón/trámites verificados.');
