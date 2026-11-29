(function(root){
 const number=value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))?Number(value):null;
 const isPoll=data=>/^SONDEO\b/i.test(String(data?.fuente||'').trim());
 function seats(row){
  const exact=number(row?.escanos),min=number(row?.escanos_min),max=number(row?.escanos_max);
  if(min!==null&&max!==null&&Number.isInteger(min)&&Number.isInteger(max)&&min>=0&&max<=350&&min<=max)return {min,max,label:min===max?String(min):`${min}–${max}`};
  return exact!==null&&Number.isInteger(exact)&&exact>=0&&exact<=350?{min:exact,max:exact,label:String(exact)}:null;
 }
 function rows(data){return (Array.isArray(data?.partidos)?data.partidos:[]).filter(r=>r&&typeof r==='object'&&(seats(r)||number(r.porcentaje)!==null)).sort((a,b)=>(seats(b)?.max??0)-(seats(a)?.max??0)||(number(b.porcentaje)??0)-(number(a.porcentaje)??0)).slice(0,40)}
 root.WelfareElection={number,isPoll,seats,rows,showResults:(data,now)=>isPoll(data)||now>=Date.parse('2026-11-29T21:00:00+01:00')};
})(globalThis);
