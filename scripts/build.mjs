import './seo.mjs';
import {readFile,writeFile,mkdir,rm,readdir,cp} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {extname} from 'node:path';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ttf':'font/ttf','.otf':'font/otf','.txt':'text/plain','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.ico':'image/x-icon'};
const files={};async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const path=dir+'/'+e.name;if(e.isDirectory())await walk(path);else{files['/'+path.slice(7)]={type:mime[extname(path)]||'application/octet-stream',data:gzipSync(await readFile(path)).toString('base64')}}}}await walk('public');
const sedesInventory=await readFile('data/admin-sedes-sources.json','utf8');
const jonChartsCatalog=await readFile('data/jon-gonzalez-charts.json','utf8');
const pablogguzCatalog=await readFile('data/pablogguz-links.json','utf8');
const searchQualityModule=(await readFile('backend/search-quality.mjs','utf8'))
 .replace(/^export \{[^}]+\};\n?/m,'')
 .replace(/export /g,'');
const gobiernoAlertaCatalog=await readFile('data/gobiernoalerta.json','utf8');
const sedesModule=(await readFile('backend/sedes.mjs','utf8'))
 .replace(/import \{readFileSync\} from 'node:fs';\nimport \{fileURLToPath\} from 'node:url';\nimport \{dirname,join\} from 'node:path';\n/,'')
 .replace(/import \{\n procedureKind,expandAdminToken,catalogKindScoreDelta,\n isAltaCatalogTitle,isVolanteCatalogTitle,inventoryOfficialBoost,\n knownProcedureLinks\n\} from '\.\/search-quality\.mjs';\n\n/,'')
 .replace(/const ROOT=dirname\(fileURLToPath\(import\.meta\.url\)\);\n/,'')
 .replace(/function loadInventory\(\)\{\n if\(globalThis\.ADMIN_SEDES_INVENTORY\)return globalThis\.ADMIN_SEDES_INVENTORY;\n try\{\n  return JSON\.parse\(readFileSync\(join\(ROOT,'\.\.\/data\/admin-sedes-sources\.json'\),'utf8'\)\);\n \}catch\{\n  return \{version:0,complete:false,notes:'Inventario no disponible\.',sources:\[\]\};\n \}\n\}\n/,'function loadInventory(){return globalThis.ADMIN_SEDES_INVENTORY||{version:0,complete:false,notes:"Inventario no disponible.",sources:[]};}\n');
const jonChartsModule=(await readFile('backend/jon-charts.mjs','utf8'))
 .replace(/import \{readFileSync\} from 'node:fs';\nimport \{fileURLToPath\} from 'node:url';\nimport \{dirname,join\} from 'node:path';\n\n/,'')
 .replace(/const ROOT=dirname\(fileURLToPath\(import\.meta\.url\)\);\n/,'')
 .replace(/function loadCatalog\(\)\{\n if\(globalThis\.JON_GONZALEZ_CHARTS\)return globalThis\.JON_GONZALEZ_CHARTS;\n try\{\n  return JSON\.parse\(readFileSync\(join\(ROOT,'\.\.\/data\/jon-gonzalez-charts\.json'\),'utf8'\)\);\n \}catch\{\n  return \{charts:\[\],attribution:JON_ATTRIBUTION\};\n \}\n\}\n/,'function loadCatalog(){return globalThis.JON_GONZALEZ_CHARTS||{charts:[],attribution:JON_ATTRIBUTION};}\n');
const pablogguzModule=(await readFile('backend/pablogguz-links.mjs','utf8'))
 .replace(/import \{readFileSync\} from 'node:fs';\nimport \{fileURLToPath\} from 'node:url';\nimport \{dirname,join\} from 'node:path';\n\n/,'')
 .replace(/const ROOT=dirname\(fileURLToPath\(import\.meta\.url\)\);\n/,'')
 .replace(/function loadCatalog\(\)\{\n if\(globalThis\.PABLOGGUZ_LINKS\)return globalThis\.PABLOGGUZ_LINKS;\n try\{\n  return JSON\.parse\(readFileSync\(join\(ROOT,'\.\.\/data\/pablogguz-links\.json'\),'utf8'\)\);\n \}catch\{\n  return \{attribution:PABLOGGUZ_ATTRIBUTION,links:\[\]\};\n \}\n\}\n/,'function loadCatalog(){return globalThis.PABLOGGUZ_LINKS||{attribution:PABLOGGUZ_ATTRIBUTION,links:[]};}\n');
const gobiernoAlertaModule=(await readFile('backend/gobiernoalerta.mjs','utf8'))
 .replace(/import \{readFileSync\} from 'node:fs';\nimport \{fileURLToPath\} from 'node:url';\nimport \{dirname,join\} from 'node:path';\n\n/,'')
 .replace(/const ROOT=dirname\(fileURLToPath\(import\.meta\.url\)\);\n/,'')
 .replace(/function loadCatalog\(\)\{\n if\(globalThis\.GOBIERNOALERTA_SOURCE\)return globalThis\.GOBIERNOALERTA_SOURCE;\n try\{\n  return JSON\.parse\(readFileSync\(join\(ROOT,'\.\.\/data\/gobiernoalerta\.json'\),'utf8'\)\);\n \}catch\{\n  return \{id:'gobiernoalerta',handle:GOBIERNOALERTA_ATTRIBUTION,title:'GobiernoAlerta',url:'https:\/\/x\.com\/GobiernoAlerta',blurb:'Los movimientos en redes sociales de cuentas institucionales y de miembros actuales y pasados de las administraciones en España',attribution:GOBIERNOALERTA_ATTRIBUTION,posts:\[\]\};\n \}\n\}\n/,'function loadCatalog(){return globalThis.GOBIERNOALERTA_SOURCE||{id:"gobiernoalerta",handle:GOBIERNOALERTA_ATTRIBUTION,title:"GobiernoAlerta",url:"https://x.com/GobiernoAlerta",blurb:"Los movimientos en redes sociales de cuentas institucionales y de miembros actuales y pasados de las administraciones en España",attribution:GOBIERNOALERTA_ATTRIBUTION,posts:[]};}\n');
const cacheModule=await readFile('backend/response-cache.mjs','utf8');
const cacheExports=[...cacheModule.matchAll(/export (?:async )?(?:function|const) (\w+)/g)].map(m=>m[1]);
const cacheWorker="import {createHash} from 'node:crypto';\n"+`const {${cacheExports.join(',')}}=(()=>{\n`+cacheModule.replace("import {createHash} from 'node:crypto';\n",'').replace(/export /g,'')+`\nreturn {${cacheExports.join(',')}};})();\n`;
const notifyModule=await readFile('backend/notify-feedback.mjs','utf8');
const notifyExports=[...notifyModule.matchAll(/export (?:async )?(?:function|const) (\w+)/g)].map(m=>m[1]);
const notifyWorker=`const {${notifyExports.join(',')}}=(()=>{\n`+notifyModule.replace(/export /g,'')+`\nreturn {${notifyExports.join(',')}};})();\n`;
const chat=cacheWorker+notifyWorker+`globalThis.ADMIN_SEDES_INVENTORY=${sedesInventory};\nglobalThis.JON_GONZALEZ_CHARTS=${jonChartsCatalog};\nglobalThis.PABLOGGUZ_LINKS=${pablogguzCatalog};\nglobalThis.GOBIERNOALERTA_SOURCE=${gobiernoAlertaCatalog};\n`
 +(await readFile('public/proposals.js','utf8'))
 +(await readFile('backend/simulator.mjs','utf8')).replace("import '../public/proposals.js';\n",'').replace("import {gatherSedesContext,prefersOfficialSedes} from './sedes.mjs';\n",'')
 +searchQualityModule
 +sedesModule
 +(await readFile('backend/reforma.mjs','utf8'))
 +(await readFile('backend/spain-mcp.mjs','utf8'))
 +jonChartsModule
 +pablogguzModule
 +gobiernoAlertaModule
 +(await readFile('backend/chat.mjs','utf8')).replace(/^import .* from '\.\/response-cache.mjs';\n/gm,'').replace(/^import .* from '\.\/election.mjs';\n/gm,'').replace(/^import .* from '\.\/brechas.mjs';\n/gm,'').replace("import {simulateChat} from './simulator.mjs';\n",'').replace("import {gatherReformaContext,reformaLikely,REFORMA_LOGO,REFORMA_STATUS} from './reforma.mjs';\n",'').replace("import {gatherSpainMcpContext,spainMcpLikely,planSpainMcpJobs,SPAIN_MCP_STATUS} from './spain-mcp.mjs';\n",'').replace("import {gatherJonChartContext,jonChartLikely,JON_CHART_LOGO,JON_CHART_STATUS} from './jon-charts.mjs';\n",'').replace("import {gatherPablogguzLinksContext,pablogguzLinksLikely,PABLOGGUZ_STATUS} from './pablogguz-links.mjs';\n",'').replace("import {gatherGobiernoAlertaContext,gobiernoAlertaLikely,GOBIERNOALERTA_LOGO,GOBIERNOALERTA_STATUS} from './gobiernoalerta.mjs';\n",'').replace("import {gatherSedesContext,prefersOfficialSedes,padronProcedureIntent} from './sedes.mjs';\n",'').replace(/import \{\n buildLiveSearchPlan,liveSearchAddon,answerStructureAddon,broadenSearchAddon,\n rankOfficialWebSources,procedureKind,looksLikeEmptyFichaAnswer\n\} from '\.\/search-quality\.mjs';\n/,'');
const feedback=(await readFile('backend/feedback.mjs','utf8')).replace(/^import .* from '\.\/.*';\n/gm,'');
const election=await readFile('backend/election.mjs','utf8');
const brechas=(await readFile('backend/municipios-mapa.mjs','utf8'))+(await readFile('backend/brechas.mjs','utf8')).replace(/^import .* from '\.\/municipios-mapa.mjs';\n/m,'');
// Mismo código para el navegador: se usa si brechas.es no atiende a nuestro servidor.
await writeFile('public/cncia/brechas-directo.js','// Generado por scripts/build.mjs a partir de backend/brechas.mjs. No editar a mano.\n'+brechas);
const worker=chat+feedback+election+brechas+`\nconst assets=${JSON.stringify(files)};\nconst buckets=new Map();\nexport default {async fetch(request,env){const url=new URL(request.url);if(url.pathname==='/api/feedback')return handleFeedback(request,env);if(url.pathname==='/api/status')return handleStatus(request,env);if(url.pathname==='/api/election')return handleElection(request,env);if(url.pathname==='/api/brechas')return handleBrechas(request,env);if(url.pathname==='/api/chat'){const now=Date.now(),key=request.headers.get('cf-connecting-ip')||'local';let b=buckets.get(key);if(!b||b.until<now)b={count:0,until:now+60000};buckets.set(key,b);if(++b.count>8)return Response.json({error:'Demasiadas preguntas. Espera un minuto.'},{status:429,headers:{'Retry-After':'60'}});if(buckets.size>5000)for(const [k,v] of buckets)if(v.until<now)buckets.delete(k);return handleChat(request,env)}if(!['GET','HEAD'].includes(request.method))return new Response('Método no permitido',{status:405});const path=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;const asset=assets[path];if(!asset){const missing=assets['/404.html'];const bytes=Uint8Array.from(atob(missing.data),c=>c.charCodeAt(0));return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),{status:404,headers:{'Content-Type':'text/html; charset=utf-8'}});}const headers={'Content-Type':asset.type,'Cache-Control':/\\.(html|js|css)$/.test(path)?'no-cache':'public,max-age=3600','X-Content-Type-Options':'nosniff'};if(request.method==='HEAD')return new Response(null,{headers});const bytes=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));return new Response(stream,{headers})}};`;
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});await writeFile('dist/server/index.js',worker);await writeFile('dist/.openai/hosting.json',await readFile('.openai/hosting.json'));await cp('drizzle','dist/.openai/drizzle',{recursive:true});console.log('Worker generado con recursos, buscador y buzón D1.');
