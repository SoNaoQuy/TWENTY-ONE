'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-clock-'));
process.env.DATA_DIR=dir;process.env.TURN_TIMEOUT_MS='2200';process.env.DISCONNECT_TIMEOUT_MS='15000';
delete process.env.DATABASE_URL;delete process.env.RENDER;
const accounts=require('./accounts.cjs'),{server}=require('./server.cjs');
(async()=>{
 await accounts.init();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(p,b,t){
  const r=await fetch(base+p,{method:b===undefined?'GET':'POST',headers:{...(b===undefined?{}:{'Content-Type':'application/json'}),...(t?{Authorization:'Bearer '+t}:{})},body:b===undefined?undefined:JSON.stringify(b)});
  return {status:r.status,data:r.status===204?null:await r.json()};
 }
 try{
  const a=(await call('/api/create',{name:'A'})).data,id=a.state.id;
  const b=(await call('/api/join',{id,name:'B'})).data;
  const act=(t,kind,v)=>call('/api/action?room='+id,{kind,version:v},t);
  let s=(await act(a.token,'start',b.state.version)).data.state;
  assert(s.turnDeadline>s.serverNow);const deadline=s.turnDeadline;
  await call('/api/pose?room='+id,{x:.3,y:.5,pose:'spin',card:s.players[0].open[0],spin:1},a.token);
  let other=(await call('/api/state?room='+id+'&since=-1',undefined,b.token)).data;
  assert.equal(other.pose.card,s.players[0].open[0]);assert.equal(other.players[1].hidden,null);
  await new Promise(r=>setTimeout(r,100));
  s=(await call('/api/action?room='+id,{kind:'hit',version:s.version},a.token)).data.state;
  await call('/api/pose?room='+id,{x:.3,y:.5,pose:'spin',card:-2,spin:2},a.token);
  other=(await call('/api/state?room='+id+'&since=-1',undefined,b.token)).data;assert.equal(other.pose.card,-2);
  
  s=(await call('/api/state?room='+id+'&since=-1',undefined,a.token)).data;
  assert.equal(s.turnDeadline,deadline);
  s=(await act(a.token,'pass',s.version)).data.state;assert.equal(s.turn,1);assert(s.turnDeadline>=deadline);
  await new Promise(r=>setTimeout(r,2500));
  s=(await call('/api/state?room='+id+'&since=-1',undefined,a.token)).data;
  assert.equal(s.phase,'end');assert.equal(s.forfeitReason,'timeout');assert.equal(s.result.winner,0);
  await call('/api/leave?room='+id,{},a.token);
  console.log('PASS: public and private spin, fixed turn deadline, next turn and timeout forfeit');
 }finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
