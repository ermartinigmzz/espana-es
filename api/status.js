import {handleStatus} from '../backend/feedback.mjs';
import {toWebRequest,sendWebResponse} from './_lib/http.mjs';

export default async function handler(req,res){
 try{
  const request=toWebRequest(req);
  const response=await handleStatus(request,{...process.env,FEEDBACK_STORAGE:'supabase'});
  await sendWebResponse(res,response);
 }catch(err){
  console.error(JSON.stringify({event:'vercel_status_exception',message:String(err.message||'').slice(0,200)}));
  res.statusCode=500;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.end(JSON.stringify({error:'No se ha podido comprobar el estado.'}));
 }
}
