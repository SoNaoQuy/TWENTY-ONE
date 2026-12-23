'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-test-'));process.env.DATA_DIR=dir;
delete process.env.DATABASE_URL;
delete process.env.RENDER;
process.env.TRUST_PROXY='1';
const accounts=require('./accounts.cjs');
const {server}=require('./server.cjs');
(async()=>{
 await accounts.init();
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const call=async(p,b,t,signal)=>{const r=await fetch(base+p,{method:b===undefined?'GET':'POST',
   headers:{'X-Forwarded-For':p==='/api/join'&&b?.accountToken&&b.accountToken!==globalThis.hostToken?'198.51.100.2':'198.51.100.1',...(b===undefined?{}:{'Content-Type':'application/json'}),...(t?{Authorization:'Bearer '+t}:{})},
   body:b===undefined?undefined:JSON.stringify(b),signal});
   return {status:r.status,data:r.status===204?null:await r.json()};};
 try{
 const a=(await call('/api/account/register',{name:'AceOne',password:'test-pass-123'})).data;
 const b=(await call('/api/account/register',{name:'AceTwo',password:'test-pass-456'})).data;
 assert(a.token&&b.token);assert.equal((await call('/api/account/login',{name:'AceOne',password:'bad-password'})).status,401);
 assert.equal((await call('/api/account/login',{name:'AceOne',password:'test-pass-123'})).status,200);
 assert.equal((await call('/api/create',{ranked:true,name:'Guest'})).status,400);
 const host=(await call('/api/create',{ranked:true,accountToken:a.token})).data,id=host.state.id;
 assert.equal((await call('/api/join',{id,name:'Guest'})).status,400);
 assert.equal((await call('/api/join',{id,accountToken:a.token})).status,400);
 globalThis.hostToken=a.token;
 const guest=(await call('/api/join',{id,accountToken:b.token})).data;
 let st=(await call('/api/action?room='+id,{kind:'start',version:guest.state.version},host.token)).data.state;
 assert(st.ranked);assert.equal(st.players[1].hidden,null);assert.equal(st.players[1].open.length,1);assert.equal(st.rules.visibility,'classic');
 const poll=call('/api/state?room='+id+'&since='+st.version+'&pv='+st.presenceVersion,undefined,guest.token,AbortSignal.timeout(3000));
 assert.equal((await call('/api/pose?room='+id,{x:.25,y:.75,pose:'spin',card:st.players[0].open[0]},host.token)).status,204);
 const update=(await poll).data;assert.equal(update.version,st.version);assert.equal(update.pose.pose,'spin');assert.equal(update.pose.x,.25);
 st=(await call('/api/action?room='+id,{kind:'hit',version:st.version},host.token)).data.state;
 const seen=(await call('/api/state?room='+id+'&since=-1',undefined,guest.token)).data;
 assert(seen.fx.some(e=>e.kind==='draw'&&e.actor===1));assert.equal(seen.players[1].hidden,null);assert.equal(seen.players[1].open[1],-2);
 await call('/api/leave?room='+id,{},host.token);
 const ranks=(await call('/api/leaderboard')).data;
 assert.equal(ranks[0].name,'AceTwo');assert.equal(ranks[0].wins,1);assert.equal(ranks[1].losses,1);
 assert(fs.existsSync(path.join(dir,'accounts.json')));
 await call('/api/account/logout',{},a.token);assert.equal((await call('/api/account/me',undefined,a.token)).status,401);
 console.log('PASS: accounts, login, ranked access, pose, private cards, action effects, Elo, logout, persistence');
 }finally{server.close();server.closeAllConnections();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
