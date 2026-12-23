'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const start=html.indexOf('const Aud={'),end=html.indexOf('\n};',start)+3;
const sources=[],gains=[];let now=100;
const ctx={state:'running',currentTime:0,createGain(){
 const g={gain:{value:1},connect(){},disconnect(){}};gains.push(g);return g;
},createBufferSource(){
 const s={connect(){},disconnect(){},start(){this.started=true;},stop(){this.stopped=true;}};sources.push(s);return s;
}};
const box=vm.createContext({clipData:{place:1,shuffle:1},S:{players:[]},performance:{now:()=>now}});
vm.runInContext(html.slice(start,end)+';globalThis.audio=Aud;',box);
const a=box.audio;a.ctx=ctx;a.master={};a.buffers={place:'place',shuffle:'shuffle'};
a.beginMatch();a.placeCard();a.placeCard();assert.equal(sources.length,1);assert.equal(gains[0].gain.value,.65);
now+=120;a.placeCard();assert.equal(sources.length,2);
a.shuffleCard();const first=sources.at(-1);a.shuffleCard();assert(first.stopped);
assert.equal(sources.at(-1).buffer,'shuffle');
a.endMatch();const n=sources.length;a.shuffleCard();a.placeCard();assert.equal(sources.length,n);
console.log('PASS: card placement throttling, independent shuffle restart and match cleanup');
