'use strict';
// Authoritative free-for-all rooms. Seats keep their indices throughout a match.
module.exports=function createParty({beginTurn,stopTurn,touch,shuffle,pick,reason,use,total,effect}){
 const alive=r=>r.players.map((p,i)=>p.hp>0&&!p.left?i:-1).filter(i=>i>=0);
 function next(r,i){
   const live=alive(r);if(!live.length)return -1;
   for(let k=1;k<=r.players.length;k++){
     const j=(i+k)%r.players.length;if(!live.includes(j))continue;
     if(r.players[j].skip){r.players[j].skip=false;continue;}return j;
   }
   return live.includes(i)?i:live[0];
 }
 function finish(r){
   const live=alive(r);if(live.length>1)return false;
   stopTurn(r);clearTimeout(r.timer);r.phase='end';r.result={winner:live[0]??-1,loser:-1,damage:0};touch(r);return true;
 }
 function round(r){
   r.round++;r.goal=r.rules.goal;r.bet=r.rules.bet;r.removed=[];r.result=null;r.acted=false;
   r.deck=shuffle(Array.from({length:11},(_,i)=>i+1));r.faceUp=new Set();
   for(const p of r.players){p.hidden=null;p.open=[];p.used=[];p.shield=0;p.fullShields=0;p.insulated=false;p.skip=false;p.stood=false;p.aceHigh=false;}
   for(const i of alive(r)){const v=r.deck.pop();r.players[i].open.push(v);r.faceUp.add(v);}
   for(const i of alive(r)){const p=r.players[i];for(let k=0;k<r.rules.sonoPerRound&&p.trumps.length<r.rules.handLimit;k++){const t=pick(r);if(t)p.trumps.push(t);}}
   const live=alive(r);r.turn=live[(r.round-1)%live.length];r.phase='turn';beginTurn(r);touch(r);
 }
 function start(r){
   r.round=0;r.uid=0;r.forfeit=false;r.result=null;r.fx=[];r.fxSeq=0;
   r.players.forEach(p=>Object.assign(p,{hp:r.rules.hp,hidden:null,open:[],trumps:[],used:[],shield:0,fullShields:0,insulated:false,skip:false,stood:false,wins:0,dealt:0,aceHigh:false}));
   round(r);
 }
 function compare(a,b,g){
   const x=total(a),y=total(b);if(x===y)return 0;
   if(x>g&&y>g)return x<y?1:-1;
   if(x>g)return -1;if(y>g)return 1;return x>y?1:-1;
 }
 function resolve(r){
   stopTurn(r);r.phase='reveal';const live=alive(r);
   let best=live[0];for(const i of live)if(compare(r.players[i],r.players[best],r.goal)>0)best=i;
   const winners=live.filter(i=>compare(r.players[i],r.players[best],r.goal)===0),damage={};
   for(const i of live){
     const p=r.players[i];if(winners.includes(i)){p.wins++;continue;}
     const d=p.insulated||r.bet===0?0:Math.max(0,Math.max(r.rules.minDamage,r.bet)-p.shield);
     damage[i]=Math.min(p.hp,d);p.hp-=damage[i];if(damage[i])effect(r,i,'shock');
   }
   r.result={winners,damage,winner:winners.length===1?winners[0]:-1,loser:-1};touch(r);
   clearTimeout(r.timer);r.timer=setTimeout(()=>{if(r.phase!=='reveal')return;if(!finish(r))round(r);},3600);r.timer.unref();
 }
 function advance(r,i){
   if(finish(r))return;
   const live=alive(r);
   if(live.every(j=>r.players[j].stood)){resolve(r);return;}
   r.turn=next(r,i);r.acted=false;beginTurn(r);touch(r);
 }
 async function action(r,i,a){
   if(r.phase!=='turn'||r.turn!==i)throw Error('Chưa đến lượt của bạn.');
   if(r.deadline&&Date.now()>=r.deadline){await leave(r,i,'timeout');throw Error('Bạn đã hết giờ.');}
   const p=r.players[i];
   if(a.kind==='pass'){if(!r.acted)throw Error('Hãy rút hoặc dừng trước.');advance(r,i);return;}
   if(r.acted)throw Error('Bạn đã hành động trong lượt này.');
   if(a.kind==='hit'){
     if(!r.deck.length)throw Error('Nọc đã hết.');p.open.push(r.deck.pop());r.players.forEach(q=>q.stood=false);r.acted=true;effect(r,i,'draw');
   }else if(a.kind==='stand'){p.stood=true;r.acted=true;effect(r,i,'stand');}
   else if(a.kind==='discard'||a.kind==='sono'){
     const n=p.trumps.findIndex(t=>t.uid===a.uid);if(n<0)throw Error('Không có lá Sono này.');
     const t=p.trumps[n];
     if(a.kind==='discard'){p.trumps.splice(n,1);p.used.push('discard');}
     else{
       const live=alive(r),target=Number.isInteger(a.target)&&live.includes(a.target)&&a.target!==i?a.target:live.find(j=>j!==i);
       if(target===undefined)throw Error('Không có đối thủ.');
       const o=r.players[target];if(!reason(r,p,o,t.type))throw Error('Chưa đủ điều kiện dùng lá Sono.');
       p.trumps.splice(n,1);p.used.push(t.type);
       const guard=['remove','swap','steal'].includes(t.type)?o.trumps.findIndex(q=>q.type==='reclaim'):-1;
       if(guard>=0){o.trumps.splice(guard,1);o.used.push('reclaim');effect(r,target,'sono','reclaim');}
       else{use(r,p,o,t.type);effect(r,i,'sono',t.type);}
       if(finish(r))return;
       if(p.hp<=0){advance(r,i);return;}
     }
   }else throw Error('Hành động không hợp lệ.');
   touch(r);
 }
 async function leave(r,i,why){
   const p=r.players[i];if(!p||p.left)return;
   p.left=true;p.hp=0;p.pose=null;p.skip=false;effect(r,i,'verdict');
   if(finish(r))return;
   if(r.phase==='turn'&&r.turn===i)advance(r,i);else touch(r);
 }
 function view(r,i){
   const reveal=r.phase==='reveal'||r.phase==='end',open=r.rules.visibility==='open';
   return {party:true,capacity:r.capacity,id:r.id,version:r.version,host:i===0,you:i,phase:r.phase,public:r.public,ranked:false,rules:r.rules,
    serverNow:Date.now(),turnDeadline:r.deadline||null,turn:r.turn,acted:r.acted,round:r.round,goal:r.goal,bet:r.bet,deckCount:r.deck.length,
    aceHigh:!!r.players[i]?.aceHigh,result:r.result,fx:r.fx||[],
    players:r.players.map((p,j)=>({name:p.name,hp:p.hp,max:r.rules.hp,account:!!p.accountId,rating:p.rating,shield:p.shield,insulated:p.insulated,skip:p.skip,stood:p.stood,left:p.left,
     open:p.open.map((v,k)=>reveal||open||r.faceUp?.has(v)?v:j===i&&r.rules.visibility!=='one'?v:-1-k),
     trumps:j===i||open?p.trumps.map(t=>({...t})):p.trumps.map(()=>({type:null})),
     used:p.used.slice(),wins:p.wins,dealt:p.dealt}))};
 }
 return {start,round,action,leave,view};
};
