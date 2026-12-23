'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-party-'));process.env.DATA_DIR=dir;
delete process.env.DATABASE_URL;delete process.env.RENDER;
const accounts=require('./accounts.cjs'),{server,rules,reason,use}=require('./server.cjs');
(async()=>{
 await accounts.init();await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 async function call(url,body,token){
   const r=await fetch(base+url,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
   return {status:r.status,data:await r.json()};
 }
 try{
   const r=rules({hp:5}),a={hp:2,shield:2,open:[9,8],aceHigh:false},b={hp:5,shield:0,open:[1],aceHigh:false};
   use({rules:r,players:[a,b],goal:21},a,b,'heal');assert.equal(a.hp,5);assert.equal(a.shield,0);
   assert(!reason({rules:r},a,b,'heal'));
   a.open=[10,9,5];assert(reason({goal:21},a,b,'retreat'));const rr={goal:21,removed:[]};
   use(rr,a,b,'retreat');assert.deepEqual(a.open,[10,9]);assert.deepEqual(rr.removed,[5]);
   use({players:[a,b]},a,b,'ace');assert(a.aceHigh&&b.aceHigh);
   const host=(await call('/api/create',{name:'Host',capacity:4,rules:{visibility:'classic',types:['shield']}})).data;
   const id=host.state.id,auth=[host.token];
   const action=async(i,kind,more={})=>{const st=(await call('/api/state?room='+id+'&since=-1',undefined,auth[i])).data;const res=await call('/api/action?room='+id,{kind,version:st.version,...more},auth[i]);if(process.env.DEBUG_PARTY)console.log(i,kind,st.turn,res.status,res.data.state?.turn,res.data.state?.phase);if(res.status!==200)throw Error(JSON.stringify({i,kind,res}));return res;};
   await assert.rejects(action(0,'start'));
   for(let i=1;i<4;i++){const x=await call('/api/join',{id,name:'Player '+i});assert.equal(x.status,200);auth.push(x.data.token);}
   assert.equal((await call('/api/join',{id,name:'Extra'})).status,400);
   let s=(await action(0,'start')).data.state;assert(s.party);assert.equal(s.players.length,4);assert.equal(s.turn,0);
   assert(s.players.every(p=>p.open[0]>0));
   const uid=s.players[0].trumps[0].uid;
   s=(await action(0,'discard',{uid})).data.state;assert.equal(s.players[0].trumps.length,0);
   s=(await action(0,'hit')).data.state;assert.equal(s.players[0].open.length,2);
   const other=(await call('/api/state?room='+id+'&since=-1',undefined,auth[1])).data;
   assert(other.players[0].open[0]>0);assert(other.players[0].open[1]<0);
   s=(await action(0,'pass')).data.state;assert.equal(s.turn,1);
   for(let i=1;i<4;i++){s=(await action(i,'stand')).data.state;s=(await action(i,'pass')).data.state;}
   assert.equal(s.turn,0);s=(await action(0,'stand')).data.state;s=(await action(0,'pass')).data.state;
   assert.equal(s.phase,'reveal');assert(s.result.winners.length);
   await call('/api/leave?room='+id,{},auth[2]);
   const updated=(await call('/api/state?room='+id+'&since=-1',undefined,auth[0])).data;
   assert(updated.players[2].left);
   console.log('PASS: heal, retreat, ace, four seats, capacity, discard, privacy, turns, reveal, disconnect');
 }finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
