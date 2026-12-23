'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-disconnect-'));
process.env.DATA_DIR=dir;process.env.DISCONNECT_TIMEOUT_MS='1800';delete process.env.DATABASE_URL;delete process.env.RENDER;
const accounts=require('./accounts.cjs'),{server}=require('./server.cjs');
(async()=>{
 await accounts.init();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(p,b,t){
  const res=await fetch(base+p,{method:b===undefined?'GET':'POST',headers:{...(b===undefined?{}:{'Content-Type':'application/json'}),...(t?{Authorization:'Bearer '+t}:{})},body:b===undefined?undefined:JSON.stringify(b)});
  assert.equal(res.status,200);return res.json();
 }
 try{
  const host=await call('/api/create',{name:'Host'}),id=host.state.id;
  const guest=await call('/api/join',{id,name:'Guest'});
  await call('/api/action?room='+id,{kind:'start',version:guest.state.version},host.token);
  let state;
  for(let n=0;n<12;n++){
   await new Promise(r=>setTimeout(r,350));
   state=await call('/api/state?room='+id+'&since=-1',undefined,host.token);
   if(state.phase==='end')break;
  }
  assert.equal(state.phase,'end');assert.equal(state.forfeit,true);
  assert.equal(state.result.winner,0);assert.equal(state.players[1].hp,0);
  assert.equal((await fetch(base+'/api/state?room='+id+'&since=-1',{headers:{Authorization:'Bearer '+guest.token}})).status,401);
  await call('/api/leave?room='+id,{},host.token);
  console.log('PASS: disconnected opponent forfeits while active player stays connected');
 }finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
