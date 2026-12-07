import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {handleChat,collectGrokSources} from '../backend/chat.mjs';
const url='https://www.seg-social.es/wps/portal/alta';
const events=[
 {type:'response.output_text.delta',delta:'El alta se solicita antes de empezar.'},
 {type:'response.output_text.annotation.added',annotation:{type:'url_citation',url,title:'TGSS · Alta'}},
 {type:'response.output_item.done',item:{content:[{type:'output_text',annotations:[{url,title:'TGSS · Alta'}]}]}},
 {type:'response.completed',response:{citations:[url,'https://sede.seg-social.gob.es/','javascript:alert(1)','https://user:pass@example.com/', 'https://[bad'],output:[]}}
];
assert.equal(collectGrokSources(events[3]).length,2);
assert.equal(collectGrokSources(events[1])[0].title,'TGSS · Alta');
for(const data of [events,[events[0],events[3]]]){
 const response=await handleChat(new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:'Cómo dar de alta en la seg. social a un trabajador'}]})}),{XAI_API_KEY:'test'},async u=>{
  if(!String(u).includes('api.x.ai'))return new Response('No disponible',{status:403});
  return new Response(data.map(e=>'data: '+JSON.stringify(e)+'\n\n').join(''));
 });
 const out=(await response.text()).trim().split('\n').map(JSON.parse);
 const sourceEvents=out.filter(e=>e.type==='sources');assert.ok(sourceEvents.length>0);
 const sources=sourceEvents.at(-1).sources;
 assert.ok(sources.some(s=>s.url===url&&s.origin==='web'));
 assert.equal(sources.filter(s=>s.url===url).length,1);
 assert.ok(sources.every(s=>!s.url.startsWith('javascript:')));
 assert.equal(out.at(-1).type,'done');
}
// DOM contract: one footer/panel per answer, accumulated sources and accessible toggle.
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.hidden=false;this.className='';this.classList={add:(...xs)=>{for(const x of xs){if(!this.className.split(/\s+/).includes(x))this.className=(this.className+' '+x).trim()}}}}
 append(...els){for(const el of els){el.remove?.();el.parent=this;this.children.push(el)}}
 prepend(el){el.remove?.();el.parent=this;this.children.unshift(el)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(el=>el!==this);this.parent=null}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(){} insertAdjacentHTML(){}
 querySelector(selector){const c=selector.slice(1);for(const el of this.children){if(el.className?.split(' ').includes(c))return el;const found=el.querySelector?.(selector);if(found)return found}return null}
}
const code=readFileSync('public/chat.js','utf8');
const helpers=code.slice(code.indexOf(' function ensureFooter('),code.indexOf(' function tools('));
const ctx={document:{createElement:t=>new Element(t)},location:new URL('https://example.test/'),URL,crypto:{randomUUID:()=> 'test'},resolveIcon:()=>'',faviconStack:()=>new Element('span'),EXTERNAL_ICON:'',view:{close(){}}};
vm.createContext(ctx);vm.runInContext(helpers,ctx);
const article=new Element('article');
let sources=ctx.mergeSources([{url,title:'TGSS · Alta'}],[{url,title:'TGSS · Alta'},{url:'https://www.bilbao.eus/',title:'Bilbao',origin:'web'},{url:'javascript:alert(1)'}]);
ctx.sourcesPill(article,sources);
let panel=article.querySelector('.chat-sources-panel'),pill=article.querySelector('.chat-sources-pill');
// Fuentes panel starts collapsed (BoardUI chrome); chips remain visible in the meta strip.
assert.equal(panel.hidden,true);assert.equal(panel.children.length,2);assert.equal(pill.attrs['aria-expanded'],'false');
pill.onclick();assert.equal(panel.hidden,false);assert.equal(pill.attrs['aria-expanded'],'true');
ctx.sourcesPill(article,sources);panel=article.querySelector('.chat-sources-panel');
assert.ok(article.querySelector('.chat-sources-panel'));assert.equal(panel.hidden,false);
article.querySelector('.chat-sources-pill').onclick();assert.equal(panel.hidden,true);
const bilbao=panel.children.find?.(el=>el.href?.includes('bilbao'))||panel.children[1];
assert.match(String(bilbao?.children?.[1]?.children?.[1]?.textContent||''),/bilbao\.eus/);
console.log('Fuentes finales y parciales de Grok, deduplicación y panel inferior verificados.');
