'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
function section(start,end){
 const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
 assert(a>=0&&b>a);return html.slice(a,b);
}
const source=[
 'const P=i=>S.players[i]; const cardValue=v=>v||0;',
 section('const sumOpen=','const newP='),
 section('function seenFor(','let chipN='),
 section('function outcomeValue(','function hiddenSums('),
 section('function sealedEstimate(','function sealedBotTrump('),
 'globalThis.estimate=sealedEstimate;'
].join('\n');
const S={blind:true,sealed:true,revealed:false,faceUp:new Set([6,9]),removed:[],goal:21,
 players:[{hidden:null,open:[6,2]},{hidden:null,open:[9,4]}]};
const ctx=vm.createContext({S,Uint8Array,Uint16Array,Math});
vm.runInContext(source,ctx);
const a=JSON.stringify(ctx.estimate());
S.players[0].open[1]=4;S.players[1].open[1]=2;
assert.equal(JSON.stringify(ctx.estimate()),a);
S.players[0].open[1]=11;S.players[1].open[1]=1;
assert.equal(JSON.stringify(ctx.estimate()),a);
const e=ctx.estimate();assert(e.stay>=0&&e.stay<=1&&e.hit>=0&&e.hit<=1);
console.log('PASS: sealed bot estimates do not depend on hidden card values');
