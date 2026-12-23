'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict');
const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const testDir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-basic-'));process.env.DATA_DIR=testDir;
delete process.env.DATABASE_URL;
delete process.env.RENDER;
const accounts=require('./accounts.cjs');
const {server}=require('./server.cjs');
(async()=>{
 await accounts.init();process.on('exit',()=>fs.rmSync(testDir,{recursive:true,force:true}));
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 async function call(p,body,token){const r=await fetch(base+p,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:r.status===204?null:await r.json()};}
 try{
 const a=(await call('/api/create',{name:'Alice',public:true,rules:{hp:7,goal:23,bet:2}})).data;
 assert.equal(a.state.rules.hp,7);assert.equal(a.state.phase,'lobby');const id=a.state.id;
 assert((await call('/api/rooms')).data.some(x=>x.id===id));
 const b=(await call('/api/join',{id,name:'Bob'})).data;
 assert.equal((await call('/api/join',{id,name:'Eve'})).status,400);
 const act=(who,kind,version,extra={})=>call('/api/action?room='+id,{kind,version,...extra},who.token);
 assert.equal((await act(b,'start',b.state.version)).status,400);
 const st=(await act(a,'start',b.state.version)).data.state;assert.equal(st.phase,'turn');assert.equal(st.players[1].hidden,null);assert.equal(st.players[1].open.length,1);assert(st.publicCards.includes(st.players[1].open[0]));
 const bs=(await call('/api/state?room='+id+'&since=-1',undefined,b.token)).data;
 assert.equal(bs.players[1].hidden,null);assert.equal(bs.players[1].open[0],st.players[0].open[0]);
 assert.equal((await act(b,'hit',bs.version)).status,400);
 assert.equal((await act(a,'hit',-1)).status,409);
 assert.equal((await call('/api/state?room='+id+'&since=-1',undefined,'wrong')).status,401);
 let av=(await act(a,'stand',st.version)).data.state;
 av=(await act(a,'pass',av.version)).data.state;
 let bv=(await call('/api/state?room='+id+'&since=-1',undefined,b.token)).data;
 bv=(await act(b,'stand',bv.version)).data.state;
 bv=(await act(b,'pass',bv.version)).data.state;
 assert.equal(bv.phase,'reveal');assert.notEqual(bv.players[1].hidden,0);
 await new Promise(r=>setTimeout(r,3800));
 const next=(await call('/api/state?room='+id+'&since=-1',undefined,a.token)).data;
 assert.equal(next.round,2);assert.equal(next.turn,1);
 await call('/api/leave?room='+id,{},a.token);
 const finished=(await call('/api/state?room='+id+'&since=-1',undefined,b.token)).data;
 assert.equal(finished.phase,'end');assert.equal(finished.forfeit,true);assert.equal(finished.players[1].hp,0);
 assert.equal((await call('/api/state?room='+id+'&since=-1',undefined,a.token)).status,401);
 await call('/api/leave?room='+id,{},b.token);
 const c=(await call('/api/create',{name:'Private',public:false,rules:{preset:'classic'}})).data;
 assert(!(await call('/api/rooms')).data.some(x=>x.id===c.state.id));
 assert.equal(c.state.rules.goal,21);await call('/api/leave?room='+c.state.id,{},c.token);
 console.log('PASS: create, discovery, join, privacy, authorization, turn order, stale revisions, reveal, next round, leave, classic preset');
 }finally{server.close();server.closeAllConnections();}
})().catch(e=>{console.error(e);process.exitCode=1;});
