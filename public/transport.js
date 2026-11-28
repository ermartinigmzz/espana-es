// Same-origin API. With XAI_API_KEY the server uses Grok + propuestas + Reforma Digital.
window.EspanaChat.setTransport(async function*({messages,signal}){
 const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({messages}),signal});
 if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.error||'El asistente no está disponible.')}
 const reader=response.body.getReader(),decoder=new TextDecoder();let pending='';
 try{while(true){const {done,value}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});let index;while((index=pending.indexOf('\n'))>=0){const line=pending.slice(0,index);pending=pending.slice(index+1);if(!line.trim())continue;const event=JSON.parse(line);if(event.type==='error')throw new Error(event.text);if(event.type!=='done')yield event}}}finally{await reader.cancel().catch(()=>{})}
});
