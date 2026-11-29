(()=>{
 const model=globalThis.WelfareElection;
 let expanded=false;
 const compactLimit=6;
 function updateExpansion(){const list=document.getElementById('electionParties'),button=document.getElementById('electionExpand');if(!list||!button)return;const items=[...list.children];items.forEach((item,index)=>item.hidden=!expanded&&index>=compactLimit);button.hidden=items.length<=compactLimit;button.setAttribute('aria-expanded',String(expanded));button.textContent=expanded?'Ver menos':'Ver los '+items.length+' partidos'}
 const island=document.getElementById('electionIsland');
 if(!island)return;
 const start=Date.parse('2026-11-29T14:00:00+01:00');
 const end=Date.parse('2026-12-06T00:00:00+01:00');
 const resultsStart=Date.parse('2026-11-29T21:00:00+01:00');
 const dateFormat=new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Madrid'});
 const localPartyCatalog=fetch('welfare/motor/logos.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
 const $=id=>document.getElementById(id);
 const safeText=(value,max=120)=>typeof value==='string'?value.slice(0,max):'';
 const validNumber=value=>value!==null&&value!==''&&Number.isFinite(Number(value));
 const number=(value,digits=1)=>new Intl.NumberFormat('es-ES',{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(Number(value));
 const safeSource=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null}catch{return null}};
 function phase(now){return now>=resultsStart?'escrutinio':'participación'}
 function visible(now){return now>=start&&now<end}
 function updateGate(){const now=Date.now();island.hidden=!visible(now);return now}
 document.getElementById('electionExpand')?.addEventListener('click',()=>{expanded=!expanded;updateExpansion()});
 function setSource(label,url){const link=$('electionSource'),href=safeSource(url);if(href){link.href=href;link.textContent='Fuente: '+(/^SONDEO\b/i.test(label||'')?'Sigma Dos · RTVE/FORTA':safeText(label,48)||'oficial');link.title=safeText(label,240);link.hidden=false}else{link.removeAttribute('href');link.hidden=true}}
 function setEmptyParticipation(message){$('participationValue').textContent='—';$('participationMeta').textContent=message;$('participationBar').style.width='0%'}
 function renderParticipation(data){
  if(!data||!validNumber(data.participacion_pct)){setEmptyParticipation('El dato de participación aún no se ha publicado.');return}
  const pct=Number(data.participacion_pct);if(pct<0||pct>100){setEmptyParticipation('El dato de participación no es válido.');return}
  $('participationValue').textContent=number(pct,2)+'%';$('participationBar').style.width=pct+'%';
  const variation=validNumber(data.variacion_pp)?` · ${Number(data.variacion_pp)>0?'+':''}${number(data.variacion_pp,2)} puntos respecto a la referencia`:'';
  const cut=safeText(String(data.hora_corte||'').slice(0,5),5);
  $('participationTitle').textContent='PARTICIPACIÓN · '+(cut||'14:00');
  $('participationMeta').textContent=`Corte de las ${cut||'14:00'}${variation}`;
  $('electionUpdated').textContent=data.fecha_dato?`Actualizado ${dateFormat.format(new Date(data.fecha_dato))}`:'Datos publicados';
  setSource(data.fuente,data.fuente_url);
 }
 function renderResults(data,catalog){
  const list=$('electionParties');list.replaceChildren();
  const poll=model.isPoll(data),pct=model.number(data?.escrutinio_pct),rows=model.rows(data);
  list.classList.toggle('without-percentages',rows.every(row=>model.number(row.porcentaje)===null));
  $('resultsTitle').textContent=poll?'SONDEO · PRUEBA':'RESULTADOS · ESCRUTINIO';
  $('electionPhase').textContent=poll?'Sondeo · prueba':'Escrutinio en curso';
  $('resultsMeta').textContent=poll?'Estimación de escaños · no es recuento oficial':'Escrutinio contabilizado';
  $('countedValue').textContent=poll?'ESTIMACIÓN':pct!==null&&pct>=0&&pct<=100?number(pct,1)+'%':'—';
  if(!rows.length){const empty=document.createElement('p');empty.className='election-empty';empty.textContent='A la espera de datos publicados.';list.append(empty);return}
  const byId=new Map(catalog.map(item=>[item.id,item]));
  const maxSeats=Math.max(...rows.map(row=>model.seats(row)?.max||0),1);
  for(const row of rows){
   const welfare=byId.get(safeText(row.welfare_id,80)),range=model.seats(row),pct=model.number(row.porcentaje);
   const item=document.createElement('div');item.className='election-party';
   let logo;if(welfare){logo=document.createElement('img');logo.src=welfare.image;logo.alt='';logo.width=24;logo.height=24;logo.loading='lazy'}else{logo=document.createElement('span');logo.className='party-logo-fallback';logo.textContent=safeText(row.siglas,1)||'·';logo.setAttribute('aria-hidden','true')}
   const name=document.createElement('span');name.className='party-name';name.textContent=safeText(row.siglas,20)||safeText(row.nombre,50)||'Partido';name.title=safeText(row.nombre,80);
   const track=document.createElement('span');track.className='party-bar';const fill=document.createElement('i');
   const bar=poll&&range?range.max/maxSeats*100:pct!==null&&pct>=0&&pct<=100?pct:0;
   fill.style.width=bar+'%';fill.style.backgroundColor=welfare?.color||'#8792a8';
   if(poll&&range&&range.max>range.min)fill.style.background=`linear-gradient(to right,${welfare?.color||'#8792a8'} ${range.min/range.max*100}%,${welfare?.color||'#8792a8'}66 ${range.min/range.max*100}%)`;
   track.append(fill);
   const share=document.createElement('span');share.className='party-pct';share.textContent=pct!==null&&pct>=0&&pct<=100?number(pct,1)+'%':'—';share.title=pct===null?'El sondeo no publica porcentaje de voto':'';
   const seat=document.createElement('span');seat.className='party-seats';seat.textContent=range?range.label+(range.min===1&&range.max===1?' escaño':' escaños'):'— escaños';
   item.append(logo,name,track,share,seat);list.append(item);
  }
  updateExpansion();
  const date=new Date(data.fecha_dato);$('electionUpdated').textContent=Number.isNaN(date.getTime())?'Datos publicados':`Actualizado ${dateFormat.format(date)}`;setSource(data.fuente,data.fuente_url);
 }
 async function refresh(){
  const now=updateGate();if(!visible(now))return;
  const results=$('electionResults');
  try{const response=await fetch('/api/election',{headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)throw new Error('unavailable');const payload=await response.json();renderParticipation(payload.participacion);const show=model.showResults(payload.resultados,now);results.hidden=!show;if(show)renderResults(payload.resultados,await localPartyCatalog);else $('electionPhase').textContent='Seguimiento de participación'}
  catch{setEmptyParticipation('No se han podido cargar los datos ahora. Volveremos a intentarlo.');if(!results.hidden){$('electionParties').textContent='No se ha podido cargar el escrutinio. Volveremos a intentarlo.';$('countedValue').textContent='—';$('resultsMeta').textContent='Conexión temporalmente no disponible'}}
 }
 refresh();setInterval(refresh,60000);addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();
