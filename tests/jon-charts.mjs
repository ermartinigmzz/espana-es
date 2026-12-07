import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gatherJonChartContext,planJonChart,jonChartLikely} from '../backend/jon-charts.mjs';

const catalog=JSON.parse(readFileSync(new URL('../data/jon-gonzalez-charts.json',import.meta.url),'utf8'));
assert.equal(catalog.charts.length,246);
assert.ok(catalog.charts.every(c=>c.n&&c.cat&&c.title&&c.url&&c.image));

const positives=[
 ['¿Cuál es la pensión media en España?','pensiones'],
 ['Comparación del IRPF 2018-2025','impuestos_y_fiscalidad'],
 ['¿Cómo ha evolucionado el precio de la vivienda?','vivienda'],
 ['evolución de la deuda pública','deuda_y_deficit'],
 ['salario medio y empleo en España','salarios_y_empleo']
];

for(const [q,cat] of positives){
 assert.equal(jonChartLikely(q),true,q);
 const plan=planJonChart(q);
 assert.ok(plan?.charts?.length>=1&&plan.charts.length<=2,q);
 assert.ok(plan.charts.some(c=>c.cat===cat),`${q} → ${cat}`);
 const ctx=gatherJonChartContext(q);
 assert.ok(ctx?.text);
 assert.match(ctx.text,/@jongonzlz/);
 assert.ok(ctx.sources[0].image);
 assert.ok(ctx.sources[0].url.includes('#grafico-'));
 assert.doesNotMatch(ctx.text,/\bq\b:\s*"/);
}

const negatives=[
 'Cómo sacar el volante de padrón en Salamanca',
 'Renovación del TIE',
 'trámites de empadronamiento en Madrid',
 'cita previa para el DNI',
 'hola',
 'gracias'
];

for(const q of negatives){
 assert.equal(planJonChart(q),null,q);
 assert.equal(jonChartLikely(q),false,q);
 assert.equal(gatherJonChartContext(q),null,q);
}

console.log('Matcher Jon González: positivos económicos y bloqueo de padrón/TIE/trámites verificados.');
