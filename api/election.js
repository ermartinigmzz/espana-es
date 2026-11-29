import {handleElection} from '../backend/election.mjs';
import {toWebRequest,sendWebResponse} from './_lib/http.mjs';
export default async function handler(req,res){
 try{await sendWebResponse(res,await handleElection(toWebRequest(req),process.env));}
 catch{res.statusCode=500;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify({error:'No se han podido cargar los datos electorales.'}));}
}
