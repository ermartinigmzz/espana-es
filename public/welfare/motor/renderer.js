(function(root){
'use strict';
const formats={wide:[1600,900],square:[1080,1080],portrait:[1080,1350],story:[1080,1920]};
function number(value,precision){return new Intl.NumberFormat('es-ES',{minimumFractionDigits:precision,maximumFractionDigits:precision,notation:Math.abs(value)>=1000000?'compact':'standard'}).format(value);}
const chamberTemplates=['parliament','pact'];
function chamberState(rows){
 const errors=[];let total=0,yes=0,no=0,abstain=0;
 for(const r of rows){if(!Number.isInteger(r.value)||r.value<0||r.value>350){errors.push('Cada partido necesita un número entero de escaños entre 0 y 350.');continue;}total+=r.value;if(r.vote==='yes')yes+=r.value;else if(r.vote==='abstain')abstain+=r.value;else no+=r.value;}
 if(total>350)errors.push('La suma supera los 350 escaños. Corrige el reparto para exportar.');
 return {total,yes,no,abstain,remaining:Math.max(0,350-total),majority:176,missing:Math.max(0,176-yes),absolute:yes>=176,simple:yes>no,complete:total===350,errors:[...new Set(errors)]};
}
function seatPositions(){const points=[];[32,38,44,50,56,62,68].forEach((count,ring)=>{const radius=.46+ring*.09;for(let i=0;i<count;i++){const angle=Math.PI*(1-i/(count-1));points.push({x:Math.cos(angle)*radius,y:-Math.sin(angle)*radius,angle,ring});}});return points.sort((a,b)=>b.angle-a.angle||a.ring-b.ring);}
const congressRanks={"pp-c6302c":5.0,"psoe-31a037":-3.0,"vox-40efe4":8.0,"sumar-b2b469":-6.0,"fa-0cb36f":-7.0,"pod-b68803":-8.0,"seacabolafiesta-4fd7fd":7.0,"erc-83e9ac":-5.0,"bildu-fd4a68":-7.0,"pnv-15603f":3.0,"junts-587272":4.0,"bng-2673c9":-6.0,"adelante-andalucia-19671c":-8.0,"ciudadanos-48a787":4.0,"coalicioncanaria-69a2ee":2.0,"compromis-58dd90":-5.0,"comuns-300150":-7.0,"cup-0eccf5":-9.0,"d21-logo-a06042":1.0,"mas-madrid-016325":-6.0,"p-lib-a0b431":9.0,"p-lib-905483":9.0,"pacma-107f69":-4.0,"upn-b07397":6.0};
function orderChamberRows(rows,mode){const copy=rows.map(r=>({...r}));if(mode==='size')copy.sort((a,b)=>b.value-a.value);else if(mode==='congress')copy.sort((a,b)=>(congressRanks[a.party]??100)-(congressRanks[b.party]??100));return copy;}
function render(canvas,model,images){
 const [W,H]=formats[model.format]||formats.wide;canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d');const k=W/1080,story=model.format==='story',square=model.format==='square';const pad=54*k,top=story?140:50*k,foot=story?H-310:H-130*k;const white='#f7f7fa',gray='#aaaab4';const mapNodes=[];let mapBounds=null;const warnings=[],chamber=chamberTemplates.includes(model.template),stats=chamber?chamberState(model.rows):null,compact=chamber||['map','cards'].includes(model.template);let rows=chamber?orderChamberRows(model.rows,model.hemicycleOrder||(model.sorted?'size':'manual')):model.rows.map(r=>({...r}));if(!chamber&&model.sorted&&model.template!=='map')rows.sort((a,b)=>b.value-a.value);
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.textBaseline='alphabetic';
 function font(size,weight=600){ctx.font=`${weight} ${size}px Poppins, Arial, sans-serif`;}
 function text(value,x,y,size=24*k,color=white,weight=600,align='left'){font(size,weight);ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(String(value),x,y);ctx.textAlign='left';}
 function lines(value,width,size,weight=500){font(size,weight);const result=[];for(const para of String(value||'').split('\n')){let line='';for(const word of para.split(/\s+/).filter(Boolean)){if(ctx.measureText(word).width>width){let part='';if(line){result.push(line);line='';}for(const ch of word){if(ctx.measureText(part+ch).width>width&&part){result.push(part);part='';}part+=ch;}line=part;}else if(ctx.measureText((line?line+' ':'')+word).width>width&&line){result.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)result.push(line);}return result;}
 function wrap(value,x,y,width,size,color,weight,max=3){const ls=lines(value,width,size,weight);if(ls.length>max)warnings.push('Hay texto que no cabe. Acorta el título, subtítulo o nota.');ls.slice(0,max).forEach((l,i)=>text(l,x,y+i*size*1.38,size,color,weight));return Math.min(ls.length,max)*size*1.38;}
 function fitted(value,x,y,maxWidth,size,color=white,weight=700,align='left',ellipsis=false){font(size,weight);while(ctx.measureText(value).width>maxWidth&&size>12*k){size-=k;font(size,weight);}if(ellipsis&&ctx.measureText(value).width>maxWidth){let short=String(value);while(short.length&&ctx.measureText(short+'…').width>maxWidth)short=short.slice(0,-1);value=short+'…';}text(value,x,y,size,color,weight,align);}
 function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,Math.max(0,w),Math.max(0,h),r);ctx.fill();}
 function line(x1,y1,x2,y2,color='#303038',dash=[]){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=k;ctx.setLineDash(dash);ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);}
 function logo(id,x,y,w,h){const img=images[id];if(!img){rect(x,y,w,h,'#23232a',8*k);text('?',x+w/2,y+h*.7,h*.55,gray,700,'center');return;}const factor=Math.min(w/img.width,h/img.height),dw=img.width*factor,dh=img.height*factor,dx=x+(w-dw)/2,dy=y+(h-dh)/2;ctx.save();if(id!=='welfare'){ctx.beginPath();ctx.roundRect(dx,dy,dw,dh,Math.min(dw,dh)*.14);ctx.clip();}ctx.drawImage(img,dx,dy,dw,dh);ctx.restore();}
 const suffix=chamber?' escaños':model.unit?' '+model.unit:'';const val=v=>number(v,Number(model.precision))+suffix;const hasComparison=model.comparison&&model.template!=='map'&&!chamber;const hasName=r=>model.showNames!==false&&r.showName!==false;
 text(model.tag||'WELFARE / DATOS',pad,top,16*k,gray,600);if(model.date)text(model.date.split('-').reverse().join('.'),W-pad,top,16*k,gray,500,'right');
 let titleSize=(compact?(story?54:40):story?64:square?55:52)*k;while(lines(model.title,W-pad*2,titleSize,900).length>2&&titleSize>28*k)titleSize-=2*k;
 const titleY=top+(compact?54:68)*k;const titleHeight=wrap(model.title,pad,titleY,W-pad*2,titleSize,white,900,2);let subtitleY=titleY+Math.max(0,titleHeight-titleSize*1.38)+(compact?28:35)*k;const subtitleHeight=wrap(model.subtitle,pad,subtitleY,W-pad*2,20*k,gray,400,3);const graphTop=subtitleY+Math.max(0,subtitleHeight-20*k*1.38)+(compact?28:45)*k,graphBottom=foot-24*k,graphHeight=graphBottom-graphTop;
 if(graphHeight<140*k)warnings.push('El encabezado ocupa demasiado espacio. Acorta el texto.');
 if(chamber&&model.hemicycleOrder==='congress'&&rows.some(r=>congressRanks[r.party]===undefined))warnings.push('Hay partidos sin referencia de orden: aparecen al final. Usa el orden manual para situarlos.');
 const max=Math.max(1,...rows.map(r=>r.value),...(hasComparison?rows.map(r=>r.previous):[]),model.threshold||0)*1.10;
 if(!rows.length){text('Añade un partido para empezar.',W/2,(graphTop+graphBottom)/2,24*k,gray,500,'center');}
 else if(model.template==='vertical'){
  if(rows.length>12&&rows.some(hasName))warnings.push('Con más de 12 barras, oculta los nombres o usa barras horizontales para mantener la legibilidad.');
  const col=(W-pad*2)/rows.length,logoSize=Math.min(62*k,col*.6),baseline=graphBottom-(rows.some(hasName)?105:80)*k,chartH=Math.max(20*k,baseline-graphTop-25*k);
  [0,.25,.5,.75,1].forEach(p=>line(pad,baseline-chartH*p,W-pad,baseline-chartH*p,'#222228'));
  if(model.threshold>0){const y=baseline-chartH*model.threshold/max;line(pad,y,W-pad,y,'#aaaab4',[6*k,6*k]);text((model.thresholdLabel||'Referencia')+' '+number(model.threshold,0),W-pad,y-8*k,14*k,gray,500,'right');}
  rows.forEach((r,i)=>{const x=pad+i*col+col*.18,width=col*.64,h=chartH*r.value/max;rect(x,baseline-h,width,h,r.color,Math.min(8*k,width/8));if(hasComparison){const prevH=chartH*r.previous/max;rect(x+width*.72,baseline-prevH,width*.28,prevH,'#ffffff65',3*k);}fitted(val(r.value),x+width/2,baseline-h-15*k,col*.95,24*k,white,800,'center');line(x,baseline+9*k,x+width,baseline+9*k,r.color);logo(r.party,x+width/2-logoSize/2,baseline+24*k,logoSize,logoSize);if(hasName(r))fitted(r.label,x+width/2,baseline+logoSize+40*k,col*.93,16*k,white,600,'center',true);});
 }else if(model.template==='horizontal'){
  const columns=(!story&&rows.length>12)?2:1;const perCol=Math.ceil(rows.length/columns),cw=(W-pad*2-(columns-1)*36*k)/columns;const rh=graphHeight/perCol,fs=Math.min(26*k,rh*.40),logoSize=Math.min(44*k,rh*.63);const labelW=rows.some(hasName)?Math.min(155*k,cw*.24):0,valueW=Math.min(140*k,cw*.23),barW=cw-labelW-logoSize-20*k-valueW;
  rows.forEach((r,i)=>{const ci=Math.floor(i/perCol),ri=i%perCol,x=pad+ci*(cw+36*k),y=graphTop+ri*rh;logo(r.party,x,y+(rh-logoSize)/2,logoSize,logoSize);if(hasName(r))fitted(r.label,x+logoSize+12*k,y+rh*.47,labelW-12*k,fs,white,600,'left',true);const bx=x+logoSize+labelW+10*k,bh=Math.min(32*k,rh*.48),by=y+rh*.23;rect(bx,by,barW,bh,'#1d1d23',4*k);rect(bx,by,barW*r.value/max,bh,r.color,4*k);if(hasComparison){rect(bx,by+bh+5*k,barW*r.previous/max,Math.max(3*k,bh*.18),'#ffffff70',2*k);}fitted(val(r.value),x+cw,y+rh*.47,valueW,fs,white,800,'right');if(hasComparison)fitted('Anterior '+val(r.previous),x+cw,y+rh*.78,valueW,Math.min(15*k,rh*.23),gray,500,'right');if(model.threshold>0){const tx=bx+barW*model.threshold/max;line(tx,by-2*k,tx,by+bh+4*k,'#f7f7fa',[3*k,3*k]);}});
  if(model.threshold>0)text('Línea: '+(model.thresholdLabel||'referencia')+' '+number(model.threshold,Number(model.precision))+suffix,pad,graphBottom+18*k,14*k,gray,400);
 }else if(model.template==='cards'){
  const wide=model.format==='wide',columns=wide?Math.min(rows.length<=6?rows.length:5,rows.length):Math.min(story?3:3,rows.length),nr=Math.ceil(rows.length/columns),gap=(wide?14:18)*k,cw=(W-2*pad-gap*(columns-1))/columns,ch=(graphHeight-gap*(nr-1))/nr;
  if(ch<65*k)warnings.push('Hay demasiadas tarjetas para este formato. Prueba un formato más alto.');
  rows.forEach((r,i)=>{const x=pad+i%columns*(cw+gap),y=graphTop+Math.floor(i/columns)*(ch+gap),small=ch<210*k,sz=Math.min((small?32:48)*k,ch*(small?.25:.30),cw*.3),valueSize=Math.min(46*k,ch*.32),labelSize=Math.min(16*k,ch*.14);
   rect(x,y,cw,ch,'#141418',12*k);rect(x+14*k,y+10*k,28*k,3*k,r.color,1.5*k);
   if(small){logo(r.party,x+14*k,y+18*k,sz,sz);if(hasName(r))fitted(r.label,x+sz+24*k,y+18*k+sz*.7,cw-sz-38*k,labelSize,gray,500,'left',true);}
   else{logo(r.party,x+cw/2-sz/2,y+ch*.10,sz,sz);if(hasName(r))fitted(r.label,x+cw/2,y+ch*.10+sz+labelSize*1.3,cw-22*k,labelSize,gray,500,'center',true);}
   const vx=small?x+16*k:x+cw/2,align=small?'left':'center',vy=y+ch*(hasComparison?.70:.76);fitted(number(r.value,Number(model.precision)),vx,vy,cw-30*k,valueSize,white,800,align);
   if(hasComparison){const diff=r.value-r.previous;fitted((diff>0?'+':'')+number(diff,Number(model.precision))+(model.unit==='%'?' pp':suffix),small?x+cw-14*k:vx,y+ch*.90,cw-28*k,Math.min(14*k,ch*.11),diff>=0?'#d691a4':'#ff9a9a',600,small?'right':'center');}else if(model.unit)fitted(model.unit,vx,y+ch*.91,cw-28*k,Math.min(14*k,ch*.11),gray,500,align);
  });

 }else if(chamber){
  const pact=model.template==='pact',wide=model.format==='wide',densePact=pact&&wide&&rows.length>10,gap=20*k,usable=W-2*pad;
  const votes={yes:['SÍ','#d8ff67'],no:['NO','#ff9696'],abstain:['ABST.','#b7b7c5']};
  const conclusion=stats.errors.length?'Revisa el reparto':!stats.complete?stats.remaining+' escaños sin asignar':stats.absolute?'Mayoría absoluta':stats.simple?'Más síes que noes':'Sin mayoría a favor';
  const detail=stats.complete?(stats.absolute?'Se alcanza el umbral de 176.':stats.missing+(stats.missing===1?' voto para alcanzar 176.':' votos para alcanzar 176.')):'Completa los 350 escaños.';
  const legendCols=wide?(rows.length>9||pact?2:1):2,legendRows=Math.ceil(rows.length/legendCols);
  const legendRowH=Math.min((wide?52:story?70:58)*k,Math.max(16*k,(graphHeight-(pact?(wide?(densePact?45:140):190):45)*k)/legendRows));
  const legendH=legendRows*legendRowH,summaryH=pact?190*k:0;
  const chartW=wide?usable*.62:usable,sideX=pad+chartW+30*k,sideW=W-pad-sideX;
  const baseSpace=(densePact?108:64)*k;const available=wide?graphHeight-baseSpace:graphHeight-legendH-summaryH-55*k;
  const radius=Math.max(30*k,Math.min(chartW/2-10*k,available)),cx=pad+chartW/2;
  const offset=wide?Math.max(0,(graphHeight-radius-baseSpace)/2):Math.max(0,(available-radius)/2);
  const cy=graphTop+offset+radius,dot=radius*.019;
  if(available<130*k||legendRowH<28*k)warnings.push('Este reparto necesita más espacio. Usa un formato más alto o acorta el encabezado.');
  const seats=[];rows.forEach(r=>{for(let i=0;i<Math.min(350,Math.max(0,Math.floor(r.value)));i++)seats.push(r);});
  seatPositions().forEach((p,i)=>{const r=seats[i];ctx.beginPath();ctx.arc(cx+p.x*radius,cy+p.y*radius,dot,0,Math.PI*2);ctx.fillStyle=r?r.color:'#303037';ctx.fill();});
  // Keep all type inside a safe area of the inner semicircle.
  const centerSize=Math.min(74*k,radius*.235),centerY=cy-radius*.155;
  fitted(number(pact?stats.yes:Math.min(350,stats.total),0),cx,centerY,radius*.62,centerSize,pact?'#d8ff67':white,800,'center');
  text(pact?'SÍ':'ESCAÑOS',cx,cy-radius*.045,Math.min(16*k,radius*.057),pact?'#d8ff67':gray,600,'center');
  const majorityY=cy+(densePact?80:29)*k;
  rect(cx-128*k,majorityY-19*k,256*k,37*k,'#151519',18*k);
  text('MAYORÍA ABSOLUTA',cx-17*k,majorityY+5*k,12*k,gray,500,'center');text('176',cx+94*k,majorityY+5*k,16*k,'#d691a4',700,'center');
  let lx=wide?sideX:pad,ly=wide?graphTop:cy+75*k,lw=wide?sideW:usable;
  if(densePact){
   const chipW=Math.min(206*k,chartW*.43),chipGap=14*k,chipY=cy+13*k;[[stats.no,'NO','#ff9696'],[stats.abstain,'ABSTENCIONES','#b7b7c5']].forEach(([v,label,color],i)=>{const x=cx-chipW-chipGap/2+i*(chipW+chipGap);rect(x,chipY,chipW,44*k,'#141418',8*k);text(label,x+13*k,chipY+27*k,12*k,gray,500);fitted(number(v,0),x+chipW-13*k,chipY+29*k,chipW*.35,25*k,color,700,'right');});
   fitted(conclusion,lx,ly+14*k,lw,22*k,stats.absolute&&stats.complete?'#d8ff67':white,700);ly+=42*k;
  }else if(pact){
   const statW=(lw-2*12*k)/3,statH=(wide?55:92)*k;
   [[stats.yes,'SÍ','#d8ff67'],[stats.no,'NO','#ff9696'],[stats.abstain,'ABST.','#b7b7c5']].forEach(([v,label,color],i)=>{const x=lx+i*(statW+12*k);rect(x,ly,statW,statH,'#141418',9*k);text(label,x+13*k,ly+18*k,11*k,gray,500);fitted(number(v,0),x+13*k,ly+statH-10*k,statW-26*k,(wide?29:32)*k,color,800);});
   let railY=ly+statH+(wide?16:22)*k;rect(lx,railY,lw,6*k,'#303037',3*k);let acc=0;[[stats.yes,'#d8ff67'],[stats.no,'#ff9696'],[stats.abstain,'#aaaab4']].forEach(([v,color])=>{const width=lw*Math.min(v,350-acc)/350;rect(lx+lw*acc/350,railY,width,6*k,color,2*k);acc+=v;});line(lx+lw*176/350,railY-5*k,lx+lw*176/350,railY+11*k,'#fff');
   fitted(conclusion,lx,railY+(wide?29:42)*k,lw,(wide?22:24)*k,stats.absolute&&stats.complete?'#d8ff67':white,700);fitted(detail,lx,railY+(wide?47:65)*k,lw,14*k,gray,400);
   ly=railY+(wide?63:91)*k;
  }else if(wide){text('REPARTO DE ESCAÑOS',lx,ly+10*k,13*k,gray,600);ly+=35*k;}
  const legendParties=orderChamberRows(model.rows,'size');
  const legendGap=18*k,cellW=(lw-(legendCols-1)*legendGap)/legendCols;
  legendParties.forEach((r,i)=>{const x=lx+(i%legendCols)*(cellW+legendGap),y=ly+Math.floor(i/legendCols)*legendRowH,sz=Math.min((wide?29:story?38:32)*k,legendRowH*.66),tx=x+sz+12*k,valueW=42*k,dense=legendRowH<42*k;
   line(x,y+legendRowH-3*k,x+cellW,y+legendRowH-3*k,'#232329');logo(r.party,x,y+3*k,sz,sz);
   const fs=Math.min((wide?14:19)*k,legendRowH*.35),ty=dense?y+legendRowH*.59:y+(pact?18:24)*k;
   if(hasName(r))fitted(r.label,tx,ty,cellW-sz-valueW-(pact&&dense?48:20)*k,fs,white,500,'left',true);
   if(pact){const [label,color]=votes[r.vote||'no']||votes.no;if(dense){text(label,x+cellW-valueW-7*k,ty,Math.min(10*k,legendRowH*.3),color,600,'right');}else text(label,tx,y+(hasName(r)?36:24)*k,11*k,color,600);}
   fitted(number(r.value,0),hasName(r)||pact?x+cellW:tx,dense?ty:y+26*k,hasName(r)||pact?valueW:cellW-sz-15*k,Math.min((wide?22:26)*k,legendRowH*.46),white,700,hasName(r)||pact?'right':'left');
  });
  if(stats.remaining&&!pact)text(stats.remaining+' sin asignar · gris',lx,ly+legendH+18*k,14*k,gray,400);
 }else if(model.template==='map'){
  const mx=pad+44*k,my=graphTop+30*k,mw=W-2*pad-88*k,mh=Math.max(60*k,graphHeight-70*k),size=Math.min(52*k,mh*.16);
  mapBounds={x:mx+size/2,y:my+size/2,width:mw-size,height:mh-size};
  rect(mx,my,mw/2,mh/2,'#161417',0);rect(mx+mw/2,my,mw/2,mh/2,'#12181a',0);rect(mx,my+mh/2,mw/2,mh/2,'#171315',0);rect(mx+mw/2,my+mh/2,mw/2,mh/2,'#15151b',0);
  for(let i=0;i<=4;i++){line(mx+mw*i/4,my,mx+mw*i/4,my+mh,'#2b2b32');line(mx,my+mh*i/4,mx+mw,my+mh*i/4,'#2b2b32');}line(mx+mw/2,my,mx+mw/2,my+mh,'#777782');line(mx,my+mh/2,mx+mw,my+mh/2,'#777782');
  text(model.axisTop,mx+mw/2,my-13*k,15*k,gray,600,'center');text(model.axisBottom,mx+mw/2,my+mh+26*k,15*k,gray,600,'center');ctx.save();ctx.translate(mx-17*k,my+mh/2);ctx.rotate(-Math.PI/2);text(model.axisLeft,0,0,15*k,gray,600,'center');ctx.restore();ctx.save();ctx.translate(mx+mw+25*k,my+mh/2);ctx.rotate(Math.PI/2);text(model.axisRight,0,0,15*k,gray,600,'center');ctx.restore();
  const placed=[],pending=[];
  rows.forEach((r,index)=>{if(r.mapPlaced===false){pending.push(r);return;}const ax=mapBounds.x+(r.x+10)/20*mapBounds.width,ay=mapBounds.y+(10-r.y)/20*mapBounds.height;let x=ax,y=ay;
   if(placed.some(n=>Math.hypot(n.x-x,n.y-y)<size+5*k)){let found=false;for(let ring=1;ring<=5&&!found;ring++)for(let t=0;t<16;t++){const angle=t*Math.PI/8,xx=Math.min(mx+mw-size/2,Math.max(mx+size/2,ax+Math.cos(angle)*ring*size*.6)),yy=Math.min(my+mh-size/2,Math.max(my+size/2,ay+Math.sin(angle)*ring*size*.6));if(placed.every(n=>Math.hypot(n.x-xx,n.y-yy)>=size+5*k)){x=xx;y=yy;found=true;break;}}if(!found)warnings.push('Hay demasiados logos juntos. Separa sus coordenadas.');}
   if(Math.hypot(x-ax,y-ay)>2*k){line(ax,ay,x,y,'#85858e');ctx.beginPath();ctx.arc(ax,ay,2.5*k,0,Math.PI*2);ctx.fillStyle=r.color;ctx.fill();}
   rect(x-size/2-3*k,y-size/2-3*k,size+6*k,size+6*k,'#111111',10*k);logo(r.party,x-size/2,y-size/2,size,size);placed.push({x,y});mapNodes.push({index,x,y,size});
  });
  const py=my+mh+49*k;text('Distribución editorial orientativa · posiciones editables',pad,py,12*k,gray,400);
  if(pending.length)fitted('Sin posición de referencia: '+pending.map(r=>r.label).join(', '),W-pad,py,W-pad*2-410*k,12*k,gray,400,'right',true);
 }

 if(hasComparison&&model.template==='vertical')text('Barra clara: dato anterior',pad,graphBottom+18*k,14*k,gray,400);
 line(pad,foot,W-pad,foot,'#35353e');let fy=foot+30*k;fy+=wrap('Fuente: '+(model.source||'No indicada'),pad,fy,W-pad*2-250*k,14*k,gray,400,2);if(model.note)wrap(model.note,pad,fy+5*k,W-pad*2-250*k,13*k,gray,400,story?2:1);
 const welfare=images.welfare;if(welfare){const ww=210*k,hh=70*k;logo('welfare',W-pad-ww,H-(story?150:28*k)-hh,ww,hh);}text('HECHOS. DATOS. CONTEXTO.',pad,H-(story?155:28*k),12*k,'#777782',600);
 return {mapNodes,mapBounds,warnings,errors:stats?.errors||[],stats,width:W,height:H};
}
const api={render,formats,number,chamberState,seatPositions,orderChamberRows};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.WelfareMotor=api;
})(typeof window!=='undefined'?window:globalThis);
