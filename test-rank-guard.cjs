'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'t21-rank-'));
process.env.DATA_DIR=dir;delete process.env.DATABASE_URL;delete process.env.RENDER;
(async()=>{
 let accounts=require('./accounts.cjs');await accounts.init();
 await assert.rejects(accounts.reserveRank(['a','b'],['ip1','ip1']));
 await accounts.reserveRank(['a','b'],['ip1','ip2']);
 await assert.rejects(accounts.reserveRank(['c','d'],['ip1','ip3']));
 await accounts.reserveRank(['b','a'],['ip2','ip1']);
 await accounts.reserveRank(['a','b'],['ip1','ip2']);
 await assert.rejects(accounts.reserveRank(['a','b'],['ip1','ip2']));
 delete require.cache[require.resolve('./accounts.cjs')];
 accounts=require('./accounts.cjs');await accounts.init();
 await assert.rejects(accounts.reserveRank(['c','d'],['ip1','ip3']));
 console.log('PASS: IP guard, pair limit, persistence');
})().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1;});
