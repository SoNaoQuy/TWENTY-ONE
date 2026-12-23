'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-visibility-'));
process.env.DATA_DIR=dir;delete process.env.DATABASE_URL;delete process.env.RENDER;
const accounts=require('./accounts.cjs'),{server}=require('./server.cjs');
(async()=>{
 await accounts.init();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(p,b,t){
  const r=await fetch(base+p,{method:b===undefined?'GET':'POST',headers:{...(b===undefined?{}:{'Content-Type':'application/json'}),...(t?{Authorization:'Bearer '+t}:{})},body:b===undefined?undefined:JSON.stringify(b)});
  return {status:r.status,data:r.status===204?null:await r.json()};
 }
 try{
  for(const preset of ['classic','one']){
   const a=(await call('/api/create',{name:'A',rules:{preset}})).data,id=a.state.id;
   const b=(await call('/api/join',{id,name:'B'})).data;
   const act=async(t,kind,v)=>(await call('/api/action?room='+id,{kind,version:v},t)).data.state;
   const state=async t=>(await call('/api/state?room='+id+'&since=-1',undefined,t)).data;
   let s=await act(a.token,'start',b.state.version);
   assert.deepEqual(s.players.map(p=>p.open.length),[1,1]);assert.equal(s.publicCards.length,2);
   s=await act(a.token,'hit',s.version);const remote=await state(b.token);
   assert(s.players[0].open[1]===-101 || s.players[0].open[1]>0);
   assert.equal(s.players[0].open[1]===-101,preset==='one');
   assert.equal(remote.players[1].open[1],-2);
   assert.equal(remote.publicCards.length,2);
   await call('/api/pose?room='+id,{pose:'spin',card:preset==='one'?-101:-2,x:.5,y:.5,spin:1},a.token);
   assert.equal((await state(b.token)).pose.card,-2);
   await new Promise(r=>setTimeout(r,100));
   await call('/api/pose?room='+id,{pose:'spin',card:-1000,x:.5,y:.5,spin:2},a.token);
   assert.equal((await state(b.token)).pose.card,-1000);
   s=await act(a.token,'pass',s.version);
   let q=await state(b.token);q=await act(b.token,'stand',q.version);q=await act(b.token,'pass',q.version);
   s=await state(a.token);s=await act(a.token,'stand',s.version);s=await act(a.token,'pass',s.version);
   assert.equal(s.phase,'reveal');assert(s.players.every(p=>p.open.every(v=>v>0)));
   await call('/api/leave?room='+id,{},a.token);
  }
  const u=(await call('/api/account/register',{name:'RankTester',password:'testing-1234'})).data;
  const ranked=(await call('/api/create',{ranked:true,accountToken:u.token,rules:{preset:'one'}})).data;
  assert.equal(ranked.state.rules.visibility,'classic');
  await call('/api/leave?room='+ranked.state.id,{},ranked.token);
  console.log('PASS: opening cards, private and sealed draws, spin privacy, showdown, ranked classic');
 }finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
