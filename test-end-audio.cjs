'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const start=html.indexOf('const Aud={'),end=html.indexOf('\n};',start)+3;
assert(start>=0&&end>start);
const sources=[];
const ctx={state:'running',currentTime:0,createBufferSource(){
 const src={buffer:null,loop:false,stopped:false,started:false,connect(){},disconnect(){},
  start(){this.started=true;},stop(){this.stopped=true;}};sources.push(src);return src;
}};
const box=vm.createContext({clipData:{death:1,breath:1,discharge:1,crackle:1,scream:1},
 S:{players:[]},clamp:(v,a,b)=>Math.max(a,Math.min(b,v))});
vm.runInContext(html.slice(start,end)+';globalThis.audio=Aud;',box);
(async()=>{
 const a=box.audio;a.ctx=ctx;a.master={};a.buffers={death:'death',breath:'breath',discharge:'discharge',crackle:'crackle',scream:'scream'};
 a.beginMatch();a.syncBreath(true);a.playLoss();
 const before=[...sources];assert(before.some(s=>s.loop));
 a.endMatch();
 assert(before.every(s=>s.stopped));
 const death=sources.filter(s=>s.buffer==='death');assert.equal(death.length,1);assert(death[0].started);
 a.syncBreath(true);a.endMatch();a.playLoss();
 assert.equal(sources.filter(s=>s.loop).length,1);
 assert.equal(sources.filter(s=>s.buffer==='death').length,1);
 let resolve;a.loading=new Promise(r=>resolve=r);delete a.buffers.scream;
 a.clip('scream');a.stopAll();a.buffers.scream='scream';resolve();await Promise.resolve();
 assert.equal(sources.filter(s=>s.buffer==='scream').length,1);
 a.beginMatch();a.syncBreath(true);assert.equal(sources.filter(s=>s.loop).length,2);
 console.log('PASS: end sound once, stopped loops and scheduled voices, no late playback, next match reset');
})().catch(e=>{console.error(e);process.exitCode=1;});
