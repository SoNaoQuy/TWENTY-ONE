'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-verdict-'));process.env.DATA_DIR=dir;
process.env.MATCH_START_DELAY_MS='4700';delete process.env.DATABASE_URL;delete process.env.RENDER;
const accounts=require('./accounts.cjs'),{server,rules}=require('./server.cjs');
(async()=>{
 assert.equal(rules({preset:'classic',device:'saw'}).device,'saw');
 assert.equal(rules({device:'invalid'}).device,'electric');
 await accounts.init();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(url,body,token){
   const res=await fetch(base+url,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
   return {status:res.status,data:await res.json()};
 }
 try{
   const h=(await call('/api/create',{name:'Host',rules:{preset:'classic',device:'saw'}})).data,id=h.state.id;
   const g=(await call('/api/join',{id,name:'Guest'})).data;
   const start=(await call('/api/action?room='+id,{kind:'start',version:g.state.version},h.token)).data.state;
   assert.equal(start.rules.device,'saw');assert(start.turnDeadline-start.serverNow>60000);
   assert.equal((await call('/api/action?room='+id,{kind:'hit',version:start.version},h.token)).status,400);
   await call('/api/leave?room='+id,{},g.token);
   const end=(await call('/api/state?room='+id+'&since=-1',undefined,h.token)).data;
   assert(end.forfeit);assert.equal(end.result.loser,1);assert(end.fx.some(f=>f.kind==='verdict'&&f.actor===1));
   console.log('PASS: device selection, opening delay, forfeit event');
 }finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
