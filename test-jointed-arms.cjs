'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const a=html.indexOf('function armElbow('),b=html.indexOf('function loop(now)',a);
assert.ok(a>=0&&b>a);
const ctx=vm.createContext({Math});
vm.runInContext(html.slice(a,b),ctx);
for(const [ax,ay,bx,by] of [[0,100,0,0],[100,200,500,20],[20,20,20,20],[-20,0,2000,700]]){
 for(const side of [-1,1]){
  const rest=ctx.armElbow(ax,ay,bx,by,side,0);
  assert.equal(rest.x,(ax+bx)/2);assert.equal(rest.y,(ay+by)/2);
  const bent=ctx.armElbow(ax,ay,bx,by,side,1);
  assert.ok(Number.isFinite(bent.x)&&Number.isFinite(bent.y));
  assert.ok(Math.hypot(bent.x-rest.x,bent.y-rest.y)<=24.00001);
 }
}
const arm={};for(let i=0;i<100;i++)ctx.armFlex(arm,true,.2);assert.equal(arm.flex,1);
for(let i=0;i<100;i++)ctx.armFlex(arm,false,.2);assert.equal(arm.flex,0);
assert.match(html,/armFlex\(arm,active&&\(pointing\|\|gripping\)/);
assert.match(html,/armFlex\(arm,active&&!!motion\?\.kind,step\)/);
console.log('PASS: straight resting arms, bounded flex and smooth return');
