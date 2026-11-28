import {handleFeedback} from '../backend/feedback.mjs';
import {readBody,toWebRequest,sendWebResponse} from './_lib/http.mjs';

export default async function handler(req,res){
 try{
  const body=['GET','HEAD'].includes(req.method||'')?undefined:await readBody(req,16000);
  const request=toWebRequest(req,body);
  const response=await handleFeedback(request,{...process.env,FEEDBACK_STORAGE:'supabase'});
  await sendWebResponse(res,response);
 }catch(err){
  if(err.code==='too_large'){
   res.statusCode=413;
   res.setHeader('Content-Type','application/json; charset=utf-8');
   res.end(JSON.stringify({error:'El comentario es demasiado largo.'}));
   return;
  }
  console.error(JSON.stringify({event:'vercel_feedback_exception',message:String(err.message||'').slice(0,200)}));
  res.statusCode=500;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.end(JSON.stringify({error:'No se ha podido guardar el comentario.'}));
 }
}
