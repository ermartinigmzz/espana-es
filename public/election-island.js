(()=>{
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
 function updateGate(){const now=Date.now();island.hidden=!visible(now);if(!island.hidden){$('electionPhase').textContent=phase(now)==='participación'?'Seguimiento de participación':'Escrutinio en curso';$('electionResults').hidden=now<resultsStart}return now}
 function setSource(label,url){const link=$('electionSource'),href=safeSource(url);if(href){link.href=href;link.textContent='Fuente: '+(safeText(label,80)||'oficial');link.hidden=false}else{link.removeAttribute('href');link.hidden=true}}
 function setEmptyParticipation(message){$('participationValue').textContent='—';$('participationMeta').textContent=message;$('participationBar').style.width='0%'}
 function renderParticipation(data){
  if(!data||!validNumber(data.participacion_pct)){setEmptyParticipation('El dato de participación aún no se ha publicado.');return}
  const pct=Number(data.participacion_pct);if(pct<0||pct>100){setEmptyParticipation('El dato de participación no es válido.');return}
  $('participationValue').textContent=number(pct,2)+'%';$('participationBar').style.width=pct+'%';
  const variation=validNumber(data.variacion_pp)?` · ${Number(data.variacion_pp)>0?'+':''}${number(data.variacion_pp,2)} puntos respecto a la referencia`:'';
  const cut=safeText(String(data.hora_corte||'').slice(0,5),5);
  $('participationMeta').textContent=`Corte de las ${cut||'14:00'}${variation}`;
  $('electionUpdated').textContent=data.fecha_dato?`Actualizado ${dateFormat.format(new Date(data.fecha_dato))}`:'Datos publicados';
  setSource(data.fuente,data.fuente_url);
 }
 function renderResults(data,catalog){
  const list=$('electionParties');list.replaceChildren();
  const pct=data&&validNumber(data.escrutinio_pct)?Number(data.escrutinio_pct):null;
  if(pct===null||pct<0||pct>100||!Array.isArray(data.partidos)||data.partidos.length===0){
   const empty=document.createElement('p');empty.className='election-empty';empty.textContent='El escrutinio aún no se ha publicado. Los resultados aparecerán cuando se incorpore un corte verificable.';list.append(empty);$('countedValue').textContent='—';$('resultsMeta').textContent='A la espera de datos oficiales';return;
  }
  $('countedValue').textContent=number(pct,1)+'%';$('resultsMeta').textContent='Escrutinio contabilizado';
  const byId=new Map(catalog.map(item=>[item.id,item]));
  const rows=data.partidos.filter(row=>row&&typeof row==='object'&&validNumber(row.porcentaje)&&Number(row.porcentaje)>=0&&Number(row.porcentaje)<=100)
   .map(row=>{const welfare=byId.get(safeText(row.welfare_id,80));return {row,welfare}})
   .sort((a,b)=>(Number(b.row.escanos)||0)-(Number(a.row.escanos)||0)||Number(b.row.porcentaje)-Number(a.row.porcentaje)).slice(0,12);
  const max=Math.max(...rows.map(({row})=>Number(row.porcentaje)),1);
  for(const {row,welfare} of rows){
   const item=document.createElement('div');item.className='election-party';
   const logo=document.createElement('img');if(welfare)logo.src=welfare.image;logo.alt='';logo.width=24;logo.height=24;logo.loading='lazy';
   const name=document.createElement('span');name.className='party-name';name.textContent=safeText(row.siglas,20)||safeText(row.nombre,50)||'Partido';
   const track=document.createElement('span');track.className='party-bar';track.style.color=welfare?.color||'#8792a8';const fill=document.createElement('i');fill.style.width=`${Math.max(3,Number(row.porcentaje)/max*100)}%`;fill.style.backgroundColor=welfare?.color||'#8792a8';track.append(fill);
   const share=document.createElement('span');share.className='party-pct';share.textContent=number(row.porcentaje,1)+'%';
   const seats=document.createElement('span');seats.className='party-seats';seats.textContent=validNumber(row.escanos)?`${Math.max(0,Math.floor(Number(row.escanos)))} escaños`:'— escaños';
   item.append(logo,name,track,share,seats);list.append(item);
  }
  if(!rows.length){const empty=document.createElement('p');empty.className='election-empty';empty.textContent='No hay filas de partido válidas en el corte publicado.';list.append(empty)}
  $('electionUpdated').textContent=data.fecha_dato?`Actualizado ${dateFormat.format(new Date(data.fecha_dato))}`:'Datos publicados';setSource(data.fuente,data.fuente_url);
 }
 async function refresh(){
  const now=updateGate();if(!visible(now))return;
  const results=$('electionResults');results.hidden=now<resultsStart;
  try{const response=await fetch('/api/election',{headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)throw new Error('unavailable');const payload=await response.json();renderParticipation(payload.participacion);if(now>=resultsStart)renderResults(payload.resultados,await localPartyCatalog)}
  catch{setEmptyParticipation('No se han podido cargar los datos ahora. Volveremos a intentarlo.');if(now>=resultsStart){$('electionParties').textContent='No se ha podido cargar el escrutinio. Volveremos a intentarlo.';$('countedValue').textContent='—';$('resultsMeta').textContent='Conexión temporalmente no disponible'}}
 }
 refresh();setInterval(refresh,60000);addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();
