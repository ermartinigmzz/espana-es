#!/usr/bin/env node
/**
 * Thin stdio MCP wrapper around luisgonzaleznf/renfe-cli.
 * renfe-cli itself is JSON-first CLI only (no built-in MCP / no remote URL).
 *
 * Prerequisite (Desktop):
 *   uv tool install git+https://github.com/luisgonzaleznf/renfe-cli
 * Or set RENFE_BIN to the renfe executable. Falls back to:
 *   uvx --from git+https://github.com/luisgonzaleznf/renfe-cli renfe …
 *
 * Desktop-only: spawning a local CLI is not suitable for Vercel/serverless.
 * Production chat keeps Reforma HTTP `renfe` for delays.
 */
import {spawn, spawnSync} from 'node:child_process';

const PROTOCOL_VERSION='2024-11-05';
const SERVER_INFO={name:'renfe-cli',version:'0.1.0'};
const SOURCE='https://github.com/luisgonzaleznf/renfe-cli';

const TOOLS=[
  {
    name:'stations',
    description:'List Renfe stations matching a name or code (accents/case ignored). JSON from `renfe stations`.',
    inputSchema:{
      type:'object',
      properties:{
        query:{type:'string',description:'Station name fragment or code (optional; omit to list many).'},
        refresh:{type:'boolean',description:'Ask Renfe for a fresh station list (`--refresh`).'},
      },
      additionalProperties:false,
    },
  },
  {
    name:'search',
    description:'Search Renfe trains and fares for a route and date. JSON from `renfe search`. Unofficial guest API; no booking.',
    inputSchema:{
      type:'object',
      properties:{
        origin:{type:'string',description:'Origin station name or code.'},
        destination:{type:'string',description:'Destination station name or code.'},
        date:{type:'string',description:'YYYY-MM-DD, today, or tomorrow (default: today).'},
        after:{type:'string',description:'Only trains departing at/after HH:MM.'},
        arrive_by:{type:'string',description:'Only journeys arriving by HH:MM (`--arrive-by`).'},
        limit:{type:'integer',description:'Max trains (default 10, up to 200).',minimum:1,maximum:200},
        no_fares:{type:'boolean',description:'Timetable only (`--no-fares`).'},
      },
      required:['origin','destination'],
      additionalProperties:false,
    },
  },
  {
    name:'delays',
    description:'Live delayed trains on Renfe’s long-/medium-distance map. JSON from `renfe delays`. Optional train number filter.',
    inputSchema:{
      type:'object',
      properties:{
        train:{type:'string',description:'Optional train / ticket number to filter.'},
      },
      additionalProperties:false,
    },
  },
  {
    name:'status',
    description:'Live delay and next station for one train. JSON from `renfe status`.',
    inputSchema:{
      type:'object',
      properties:{
        train:{type:'string',description:'Train or ticket number (leading zeros optional).'},
      },
      required:['train'],
      additionalProperties:false,
    },
  },
];

let renfeRunner=null;

function which(bin){
  const r=spawnSync(process.platform==='win32'?'where':'which',[bin],{encoding:'utf8'});
  if(r.status!==0)return null;
  return (r.stdout||'').split(/\r?\n/).map(s=>s.trim()).find(Boolean)||null;
}

function resolveRenfe(){
  if(process.env.RENFE_BIN){
    return {command:process.env.RENFE_BIN,prefixArgs:[],label:process.env.RENFE_BIN};
  }
  if(which('renfe')){
    return {command:'renfe',prefixArgs:[],label:'renfe'};
  }
  if(which('uvx')){
    return {
      command:'uvx',
      prefixArgs:['--from','git+https://github.com/luisgonzaleznf/renfe-cli','renfe'],
      label:'uvx --from git+… renfe',
    };
  }
  return null;
}

function send(msg){
  const body=Buffer.from(JSON.stringify(msg),'utf8');
  process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
  process.stdout.write(body);
}

function textResult(text,isError=false){
  return {content:[{type:'text',text}],isError};
}

function buildCliArgs(name,args={}){
  switch(name){
    case'stations':{
      const out=['stations'];
      if(args.refresh)out.push('--refresh');
      if(args.query)out.push(String(args.query));
      return out;
    }
    case'search':{
      if(!args.origin||!args.destination)throw new Error('origin and destination are required');
      const out=['search',String(args.origin),String(args.destination)];
      if(args.date)out.push('--date',String(args.date));
      if(args.after)out.push('--after',String(args.after));
      if(args.arrive_by)out.push('--arrive-by',String(args.arrive_by));
      if(args.limit!=null)out.push('--limit',String(args.limit));
      if(args.no_fares)out.push('--no-fares');
      return out;
    }
    case'delays':{
      const out=['delays'];
      if(args.train)out.push(String(args.train));
      return out;
    }
    case'status':{
      if(!args.train)throw new Error('train is required');
      return ['status',String(args.train)];
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function runRenfe(cliArgs){
  if(!renfeRunner){
    renfeRunner=resolveRenfe();
  }
  if(!renfeRunner){
    return Promise.resolve({
      ok:false,
      text:`renfe CLI not found. Install with:\n  uv tool install git+https://github.com/luisgonzaleznf/renfe-cli\nor set RENFE_BIN. Source: ${SOURCE}`,
      code:127,
    });
  }
  const {command,prefixArgs}=renfeRunner;
  return new Promise(resolve=>{
    const child=spawn(command,[...prefixArgs,...cliArgs],{
      env:process.env,
      stdio:['ignore','pipe','pipe'],
    });
    let stdout='';
    let stderr='';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data',c=>{stdout+=c;});
    child.stderr.on('data',c=>{stderr+=c;});
    child.on('error',err=>{
      resolve({ok:false,text:`Failed to spawn ${command}: ${err.message}`,code:1});
    });
    child.on('close',code=>{
      const out=(stdout||'').trim();
      const err=(stderr||'').trim();
      if(code===0){
        resolve({ok:true,text:out||'{}',code:0});
        return;
      }
      const parts=[out,err].filter(Boolean);
      resolve({
        ok:false,
        text:parts.join('\n')||`renfe exited with code ${code}`,
        code:code??1,
      });
    });
  });
}

async function callTool(name,args){
  const cliArgs=buildCliArgs(name,args||{});
  const result=await runRenfe(cliArgs);
  if(!result.ok)return textResult(result.text,true);
  return textResult(result.text,false);
}

async function handleRequest(msg){
  const {id,method,params}=msg;
  try{
    if(method==='initialize'){
      send({
        jsonrpc:'2.0',
        id,
        result:{
          protocolVersion:PROTOCOL_VERSION,
          capabilities:{tools:{}},
          serverInfo:SERVER_INFO,
          instructions:`Read-only Renfe timetable/fares/delays via local renfe-cli (${SOURCE}). Not affiliated with Renfe. Desktop stdio only; production chat should keep Reforma HTTP renfe for delays.`,
        },
      });
      return;
    }
    if(method==='ping'){
      send({jsonrpc:'2.0',id,result:{}});
      return;
    }
    if(method==='tools/list'){
      send({jsonrpc:'2.0',id,result:{tools:TOOLS}});
      return;
    }
    if(method==='tools/call'){
      const toolName=params?.name;
      const toolArgs=params?.arguments||{};
      if(!TOOLS.some(t=>t.name===toolName)){
        send({jsonrpc:'2.0',id,result:textResult(`Unknown tool: ${toolName}`,true)});
        return;
      }
      const result=await callTool(toolName,toolArgs);
      send({jsonrpc:'2.0',id,result});
      return;
    }
    send({
      jsonrpc:'2.0',
      id,
      error:{code:-32601,message:`Method not found: ${method}`},
    });
  }catch(err){
    send({
      jsonrpc:'2.0',
      id,
      error:{code:-32603,message:err?.message||String(err)},
    });
  }
}

function handleMessage(msg){
  if(!msg||typeof msg!=='object')return;
  if(msg.method&&msg.id===undefined){
    // notifications/initialized and similar — no reply
    return;
  }
  if(msg.method&&msg.id!==undefined){
    handleRequest(msg);
  }
}

/** MCP stdio: Content-Length framed JSON-RPC on stdin. */
function main(){
  let buffer=Buffer.alloc(0);
  process.stdin.on('data',chunk=>{
    buffer=Buffer.concat([buffer,chunk]);
    for(;;){
      const headerEnd=buffer.indexOf('\r\n\r\n');
      if(headerEnd===-1)break;
      const header=buffer.subarray(0,headerEnd).toString('utf8');
      const match=/Content-Length:\s*(\d+)/i.exec(header);
      if(!match){
        process.stderr.write('renfe-mcp: missing Content-Length\n');
        buffer=buffer.subarray(headerEnd+4);
        continue;
      }
      const length=Number(match[1]);
      const bodyStart=headerEnd+4;
      if(buffer.length<bodyStart+length)break;
      const body=buffer.subarray(bodyStart,bodyStart+length).toString('utf8');
      buffer=buffer.subarray(bodyStart+length);
      try{
        handleMessage(JSON.parse(body));
      }catch(err){
        process.stderr.write(`renfe-mcp: bad JSON: ${err.message}\n`);
      }
    }
  });
  process.stdin.on('end',()=>process.exit(0));
}

// Allow `node scripts/renfe-mcp.mjs --self-test` without MCP host.
if(process.argv.includes('--self-test')){
  (async()=>{
    const stations=await callTool('stations',{query:'Madrid'});
    if(stations.isError){
      process.stderr.write(stations.content[0].text+'\n');
      process.exit(1);
    }
    const parsed=JSON.parse(stations.content[0].text);
    if(!parsed.stations?.length){
      process.stderr.write('self-test: expected stations\n');
      process.exit(1);
    }
    process.stdout.write(`self-test ok: ${parsed.count} stations for Madrid via ${resolveRenfe()?.label}\n`);
  })().catch(err=>{
    process.stderr.write(String(err)+'\n');
    process.exit(1);
  });
}else{
  main();
}
