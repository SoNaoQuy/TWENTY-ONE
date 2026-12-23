'use strict';
process.env.MATCH_START_DELAY_MS='0';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
const a=html.indexOf('function clearFidget(){'),b=html.indexOf('function clickableTarget(',a);
let now=100,spins=0,sounds=0,restarts=0;
function card(id,x,kind='c'){
 const classes=new Set([kind==='t'?'mine':'own']);
 return {_k:kind,dataset:{v:String(id)},classList:{contains:c=>classes.has(c),add:c=>classes.add(c),remove:c=>classes.delete(c)},
  getBoundingClientRect:()=>({left:x,right:x+50,top:0,bottom:70})};
}
const one=card(6,0),two=card(9,70),sono=card(1,140,'t');
const heldFace={style:{set animation(v){if(v==='none')restarts++;}},classList:{toggle(){}}};
const heldCard={hidden:true},S={viewer:0,turn:0,state:'PLAYER_TURN',showPrivate:true,sealed:false,players:[{trumps:[{uid:1,type:'shield'}]}]};
const box=vm.createContext({S,playing:true,gamePaused:false,Tut:{paused:false},reducedMotion:{matches:false},
 $:()=>({hidden:true}),document:{body:{classList:{contains:()=>false}}},
 performance:{now:()=>now},clearTimeout,heldCard,heldFace,tip:{},TEX:{front:{6:'six',9:'nine'},trump:{shield:'shield'},back:'back'},
 cardEls:new Map([[6,one],[9,two]]),trEls:new Map([[1,sono]]),publicCard:()=>true,
 T:x=>x,Net:{spin:()=>spins++,move(){}},Aud:{shuffleCard:()=>sounds++}});
vm.runInContext('let fidgetCard=null,fidgetScan=0,fidgetTimer=0;'+html.slice(a,b)+';globalThis.scan=scanFidget;globalThis.current=()=>fidgetCard;',box);
box.scan(25,35);assert.equal(box.current(),one);
now+=30;box.scan(95,35);assert.equal(box.current(),two);
now+=30;box.scan(165,35);assert.equal(box.current(),sono);
assert.equal(spins,3);assert.equal(sounds,3);assert.equal(restarts,3);
now+=30;box.scan(165,35);assert.equal(restarts,3);
console.log('PASS: each card switch restarts spin and shuffle, including Sono');
