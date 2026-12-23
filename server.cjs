'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {EventEmitter}=require('node:events');
const accounts=require('./accounts.cjs');
const TYPES=['perfect','return','remove','swap','oneup','twoup','shield','goal17','goal24','love','reroll','steal','echo','tax','surge','recycle','goal20','strike','skip','reclaim','insulate','heal','retreat','ace'];
const rooms=new Map(), events=new EventEmitter();events.setMaxListeners(0);
const rand=n=>crypto.randomInt(n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
const number=(x,d,min,max)=>Number.isFinite(Number(x))?Math.max(min,Math.min(max,Math.round(Number(x)))):d;
function rules(x={}){const device=x?.device==='saw'?'saw':'electric';if(!x||x.preset==='classic')x={};return {
 device,
 hp:number(x.hp??5,5,3,20),bet:number(x.bet??1,1,1,10),goal:number(x.goal??21,21,15,35),
 minDamage:number(x.minDamage??1,1,0,5),sonoPerRound:number(x.sonoPerRound??1,1,0,3),
 handLimit:number(x.handLimit??5,5,1,5),sono:x.sono!==false,
 visibility:x.visibility==='open'||x.preset==='open'?'open':x.visibility==='one'||x.preset==='one'?'one':'classic',
 types:Array.isArray(x.types)?TYPES.filter(t=>x.types.includes(t)):TYPES.slice()
};}
function name(x){return String(x||'Người chơi').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,16)||'Người chơi';}
function token(){return crypto.randomBytes(32).toString('hex');}
function code(){const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';do{s='';for(let i=0;i<6;i++)s+=chars[rand(chars.length)];}while(rooms.has(s));return s;}
function touch(r){r.version++;r.updated=Date.now();events.emit(r.id);}
function motionTouch(r,i){r.presenceVersion=(r.presenceVersion||0)+1;events.emit(r.id+':pose:'+(1-i));}
function effect(r,actor,kind,type){
 const e={id:r.fxSeq=(r.fxSeq||0)+1,actor,kind};
 if(type)e.type=type;
 (r.fx||(r.fx=[])).push(e);if(r.fx.length>16)r.fx.shift();
}
function member(n,account,ipKey){return {ipKey,name:account?account.name:name(n),accountId:account?.id||null,rating:account?.rating??null,token:token(),lastSeen:Date.now(),left:false,hp:0,hidden:null,open:[],trumps:[],used:[],shield:0,fullShields:0,insulated:false,skip:false,stood:false,wins:0,dealt:0};}
const cardValue=(v,high)=>high&&v===1?11:(v||0);
function total(p){return cardValue(p.hidden,p.aceHigh)+p.open.reduce((a,b)=>a+cardValue(b,p.aceHigh),0);}
function retreatIndex(p,goal){
 let best=-1,score=-Infinity;
 for(let i=0;i<p.open.length;i++){const n=total(p)-cardValue(p.open[i],p.aceHigh);if(n<=goal&&n>score){best=i;score=n;}}
 return total(p)>goal?best:-1;
}
function pick(r){const a=r.rules.types;if(!r.rules.sono||!a.length)return null;return {uid:++r.uid,type:a[rand(a.length)]};}
// The server owns the deadline. Pointer movement and Sono selection never extend it.
const turnMs=Math.max(1200,Number(process.env.TURN_TIMEOUT_MS)||60000);
function beginTurn(r){
 clearTimeout(r.turnTimer);const delay=Math.max(0,(r.readyAt||0)-Date.now());r.deadline=Date.now()+delay+turnMs;
 const deadline=r.deadline;
 r.turnTimer=setTimeout(()=>{
   if(r.phase==='turn'&&r.deadline===deadline)
     leaveRoom(r,r.turn,'timeout').catch(e=>console.error('Lỗi hết giờ:',e.message));
 },turnMs+delay);
 r.turnTimer.unref();
}
function stopTurn(r){clearTimeout(r.turnTimer);r.deadline=null;}
function round(r){
 r.round++;r.turn=(r.round-1)%2;r.goal=r.rules.goal;r.bet=r.rules.bet;r.removed=[];r.streak=0;r.acted=false;r.result=null;
 r.deck=shuffle(Array.from({length:11},(_,i)=>i+1));
 r.faceUp=new Set();r.presenceVersion=(r.presenceVersion||0)+1;
 for(const p of r.players){p.hidden=null;p.open=[];p.used=[];p.aceHigh=false;p.shield=0;p.fullShields=0;p.insulated=false;p.skip=false;p.stood=false;p.pose=null;}
 for(const p of r.players){const v=r.deck.pop();p.open.push(v);r.faceUp.add(v);}
 for(const p of r.players)for(let i=0;i<r.rules.sonoPerRound&&p.trumps.length<r.rules.handLimit;i++){const t=pick(r);if(t)p.trumps.push(t);}
 r.phase='turn';beginTurn(r);touch(r);
}
function start(r){r.players.forEach(p=>{if(p.accountId)p.rating=accounts.publicInfo(p.accountId)?.rating??p.rating;});r.rankSettled=false;r.rankError=false;r.forfeit=false;r.forfeitReason=null;r.players.forEach(p=>{p.lastSeen=Date.now();p.pose=null;p.hp=r.rules.hp;p.hidden=null;p.open=[];p.trumps=[];p.used=[];p.shield=0;p.stood=false;p.wins=0;p.dealt=0;});r.round=0;r.uid=0;r.presenceVersion=(r.presenceVersion||0)+1;round(r);}
function reason(r,p,o,t){
 switch(t){
 case 'perfect':case 'love':case 'surge':return !!r.deck.length;
 case 'return':return !!p.open.length;
 case 'remove':return !!o.open.length;
 case 'swap':return !!p.open.length&&!!o.open.length;
 case 'reroll':return !!p.open.length&&!!r.deck.length;
 case 'steal':return o.shield>0;
 case 'tax':return r.bet>0;
 case 'strike':return p.hp>0&&o.hp>0;
 case 'heal':return p.hp<r.rules.hp;
 case 'retreat':return retreatIndex(p,r.goal)>=0;
 case 'ace':return !p.aceHigh;
 case 'reclaim':return false;
 case 'insulate':return !p.insulated;
 case 'skip':return !o.skip;
 case 'recycle':return !!r.removed.length;
 case 'goal17':return r.goal!==17;
 case 'goal24':return r.goal!==24;
 case 'goal20':return r.goal!==20;
 default:return true;
 }
}
function use(r,p,o,t){
 switch(t){
 case 'perfect':{let best=null;for(const v of r.deck)if(total(p)+v<=r.goal&&(best===null||v>best))best=v;
 if(best===null)best=Math.min(...r.deck);r.deck.splice(r.deck.indexOf(best),1);p.open.push(best);break;}
 case 'return':{const v=p.open.pop();r.faceUp?.delete(v);r.deck.splice(rand(r.deck.length+1),0,v);break;}
 case 'remove':r.removed.push(o.open.pop());break;
 case 'swap':{const a=p.open.pop(),b=o.open.pop();p.open.push(b);o.open.push(a);break;}
 case 'oneup':r.bet=Math.min(99,r.bet+1);break;
 case 'twoup':r.bet=Math.min(99,r.bet+2);break;
 case 'shield':p.shield++;break;
 case 'goal17':r.goal=17;break;
 case 'goal24':r.goal=24;break;
 case 'goal20':r.goal=20;break;
 case 'love':o.open.push(r.deck.pop());break;
 case 'reroll':{const old=p.open.pop();r.faceUp?.delete(old);const v=r.deck.splice(rand(r.deck.length),1)[0];r.deck.splice(rand(r.deck.length+1),0,old);p.open.push(v);break;}
 case 'steal':p.shield+=o.shield;o.shield=0;o.fullShields=0;break;
 case 'echo':p.shield+=2;break;
 case 'tax':r.bet=Math.max(0,r.bet-1);break;
 case 'strike':if(p.shield>0){p.shield--;if(p.fullShields>0)p.fullShields--;}else p.hp--;o.hp--;p.dealt++;break;
 case 'heal':p.hp=Math.min(r.rules.hp,p.hp+1+p.shield);p.shield=0;p.fullShields=0;break;
 case 'retreat':{const k=retreatIndex(p,r.goal);if(k>=0)r.removed.push(...p.open.splice(k,1));break;}
 case 'ace':r.players.forEach(q=>q.aceHigh=true);break;
 case 'skip':o.skip=true;break;
 case 'insulate':p.insulated=true;break;
 case 'surge':for(let i=0;i<2&&r.deck.length;i++)o.open.push(r.deck.pop());break;
 case 'recycle':p.open.push(r.removed.pop());break;
 }
}
function winner(r){const a=total(r.players[0]),b=total(r.players[1]),g=r.goal;if(a===b)return -1;
 if(a>g&&b>g)return a<b?0:1;if(a>g)return 1;if(b>g)return 0;return a>b?0:1;}
async function settleRank(r,w){
 if(!r.ranked||r.rankSettled)return;
 r.rankSettled=true;r.rankError=!await accounts.settle(r.players,w);
}
async function resolve(r){
 stopTurn(r);r.phase='reveal';const w=winner(r);let damage=0,loser=-1;
 if(w>=0){loser=1-w;const p=r.players[loser];damage=p.insulated||r.bet===0?0:Math.max(0,Math.max(r.rules.minDamage,r.bet)-p.shield);
 const actual=Math.min(p.hp,damage);p.hp-=actual;r.players[w].wins++;r.players[w].dealt+=actual;}
 r.result={winner:w,loser,damage};if(loser>=0&&damage>0)effect(r,loser,'shock');
 if(r.ranked&&r.players.some(p=>p.hp<=0)&&!r.rankSettled){
   await settleRank(r,r.players[0].hp>0?0:1);
 }
 touch(r);
 clearTimeout(r.timer);r.timer=setTimeout(async()=>{if(r.phase!=='reveal')return;
 if(r.players.some(p=>p.hp<=0)){r.phase='end';
   if(r.ranked&&!r.rankSettled){await settleRank(r,r.players[0].hp>0?0:1);}
   touch(r);}else round(r);
 },3600);r.timer.unref();
}
async function action(r,i,a){
 if(r.phase!=='turn'||r.turn!==i)throw Error('Chưa đến lượt của bạn.');
 if(r.deadline&&Date.now()>=r.deadline){await leaveRoom(r,i,'timeout');throw Error('Bạn đã hết giờ.');}
 const p=r.players[i],o=r.players[1-i];
 if(a.kind==='pass'){
   if(!r.acted)throw Error('Hãy rút hoặc dừng trước.');
   r.acted=false;if(r.streak>=2){await resolve(r);return;}const next=1-i;if(o.skip){o.skip=false;effect(r,next,'skip');r.turn=i;}else r.turn=next;beginTurn(r);touch(r);return;
 }
 if(r.acted)throw Error('Bạn đã hành động trong lượt này.');
 if(a.kind==='discard'){
   const n=p.trumps.findIndex(t=>t.uid===a.uid);if(n<0)throw Error('Không có lá Sono này.');
   p.trumps.splice(n,1);p.used.push('discard');effect(r,i,'discard');
 }else if(a.kind==='hit'){if(!r.deck.length)throw Error('Nọc đã hết.');p.open.push(r.deck.pop());effect(r,i,'draw');r.streak=0;r.players.forEach(q=>q.stood=false);r.acted=true;}
 else if(a.kind==='stand'){effect(r,i,'stand');p.stood=true;r.streak++;r.acted=true;}
 else if(a.kind==='sono'){
   const n=p.trumps.findIndex(t=>t.uid===a.uid);if(n<0)throw Error('Không có lá Sono này.');
   const t=p.trumps[n];if(!reason(r,p,o,t.type))throw Error('Chưa đủ điều kiện dùng lá Sono.');
   p.trumps.splice(n,1);p.used.push(t.type);
   const guard=['remove','swap','steal'].includes(t.type)?o.trumps.findIndex(q=>q.type==='reclaim'):-1;
   if(guard>=0){o.trumps.splice(guard,1);o.used.push('reclaim');effect(r,1-i,'sono','reclaim');}
   else {
     use(r,p,o,t.type);effect(r,i,'sono',t.type);
     if(t.type==='strike'&&(p.hp<=0||o.hp<=0)){
       const w=p.hp<=0?1-i:i;stopTurn(r);r.phase='end';r.result={winner:w,loser:1-w,damage:1};
       await settleRank(r,w);
     }
   }
 }else throw Error('Hành động không hợp lệ.');
 touch(r);
}
const party=require('./party.cjs')({beginTurn,stopTurn,touch,shuffle,pick,reason,use,total,effect});
function view(r,i){
 if(r.capacity>2)return party.view(r,i);
 const order=[i,1-i].filter(j=>r.players[j]),revealed=r.phase==='reveal'||r.phase==='end';
 return {id:r.id,version:r.version,presenceVersion:r.presenceVersion||0,
  pose:(()=>{const p=r.players[1-i]?.pose;return p?{...p,age:Date.now()-p.at}:null;})(),
  fx:(r.fx||[]).map(e=>({...e,actor:e.actor===i?0:1})),
  publicCards:r.rules.visibility==='open'?[...new Set([...r.players.flatMap(p=>p.open),...r.removed])]:[...(r.faceUp||[])],host:i===0,forfeit:!!r.forfeit,forfeitReason:r.forfeitReason||null,serverNow:Date.now(),turnDeadline:r.deadline||null,phase:r.phase,public:r.public,ranked:!!r.ranked,rankError:!!r.rankError,rules:r.rules,
  aceHigh:!!r.players[i]?.aceHigh,turn:r.turn===i?0:1,acted:r.acted,round:r.round,goal:r.goal,bet:r.bet,deckCount:r.deck.length,
  removed:r.removed.map((v,k)=>revealed||r.faceUp?.has(v)?v:-200-k),result:r.result?{...r.result,winner:r.result.winner<0?-1:r.result.winner===i?0:1,loser:r.result.loser<0?-1:r.result.loser===i?0:1}:null,
  players:order.map((j)=>{const p=r.players[j];return {name:p.name,account:!!p.accountId,rating:p.accountId?(accounts.publicInfo(p.accountId)?.rating??p.rating):p.rating,
   ratingDelta:r.ranked&&r.rankSettled&&!r.rankError&&p.accountId?(accounts.publicInfo(p.accountId)?.rating??p.rating)-p.rating:null,...(p.accountId?{role:accounts.publicInfo(p.accountId)?.role,rank:accounts.publicInfo(p.accountId)?.rank}:{}),hp:p.hp,max:r.rules.hp,hidden:j===i||revealed||r.rules.visibility==='open'?p.hidden:p.hidden===null?null:0,
   open:p.open.map((v,k)=>revealed||r.rules.visibility==='open'||r.faceUp?.has(v)?v:j===i?(r.rules.visibility==='one'?-100-k:v):-(k+1)),trumps:j===i||r.rules.visibility==='open'?p.trumps.map(t=>({...t})):Array.from({length:p.trumps.length},(_,k)=>({uid:-1-k,type:'shield'})),
   used:p.used.slice(),shield:p.shield,fullShields:p.fullShields||0,insulated:p.insulated,skip:p.skip,stood:p.stood,wins:p.wins,dealt:p.dealt};})};
}
function lobbyReset(r){stopTurn(r);clearTimeout(r.timer);r.phase='lobby';r.turn=0;r.round=0;r.goal=r.rules.goal;r.bet=r.rules.bet;r.deck=[];r.removed=[];r.result=null;r.acted=false;r.streak=0;
 r.players.forEach(p=>Object.assign(p,{hp:r.rules.hp,hidden:null,open:[],trumps:[],used:[],shield:0,fullShields:0,insulated:false,skip:false,stood:false,wins:0,dealt:0}));touch(r);}
// Keep a finished room available to the remaining player so they can see the result.
async function leaveRoom(r,i,reason='leave'){
 if(!rooms.has(r.id)||r.players[i]?.left)return;
 if(r.capacity>2&&['turn','reveal'].includes(r.phase)){await party.leave(r,i,reason);return;}
 if((r.phase==='turn'||r.phase==='reveal')&&r.players.length===2){
   // A lethal reveal has already decided the match.
   if(r.players.some(p=>p.hp<=0))return;
   stopTurn(r);clearTimeout(r.timer);r.players[i].left=true;r.players[i].pose=null;
   r.players[i].hp=0;r.phase='end';r.forfeit=true;r.forfeitReason=reason;effect(r,i,'verdict');
   r.result={winner:1-i,loser:i,damage:0};
   await settleRank(r,1-i);touch(r);return;
 }
 if(r.phase==='lobby'&&i!==0){r.players.splice(i,1);touch(r);return;}
 stopTurn(r);clearTimeout(r.timer);rooms.delete(r.id);events.emit(r.id);
}
const disconnectMs=Math.max(1200,Number(process.env.DISCONNECT_TIMEOUT_MS)||60000);
const watchdog=setInterval(()=>{
 const now=Date.now();
 for(const r of rooms.values()){
   if(!['turn','reveal'].includes(r.phase))continue;
   if(r.capacity>2){
     r.players.forEach((p,i)=>{if(!p.left&&p.hp>0&&now-p.lastSeen>disconnectMs)party.leave(r,i,'disconnect').catch(console.error);});continue;
   }
   if(r.players.length!==2||r.players.some(p=>p.hp<=0))continue;
   const stale=r.players.map(p=>now-p.lastSeen>disconnectMs);
   if(stale[0]&&stale[1]){stopTurn(r);clearTimeout(r.timer);rooms.delete(r.id);events.emit(r.id);}
   else if(stale[0]||stale[1])leaveRoom(r,stale[0]?0:1).catch(e=>console.error('Lỗi xử lý ngắt kết nối:',e.message));
 }
},Math.min(5000,Math.max(500,Math.floor(disconnectMs/3))));watchdog.unref();
function send(res,status,data){if(res.destroyed||res.writableEnded)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data===undefined?'':JSON.stringify(data));}
async function body(req){let s='';for await(const c of req){s+=c;if(s.length>8192)throw Error('Dữ liệu quá lớn.');}return s?JSON.parse(s):{};}
function auth(req,id){const r=rooms.get(id),t=(req.headers.authorization||'').replace(/^Bearer /,'');if(!r||!t)return null;const i=r.players.findIndex(p=>p.token===t&&!p.left);if(i<0)return null;r.players[i].lastSeen=Date.now();return {r,i};}
function poll(req,res,r,i,since,pv){
 if(r.version!==since||(r.presenceVersion||0)!==pv){send(res,200,view(r,i));return;}
 const finish=()=>{clearTimeout(timer);events.off(r.id,changed);events.off(r.id+':pose:'+i,changed);res.off('close',close);};
 const changed=()=>{finish();if(!rooms.has(r.id)||!r.players[i]||r.players[i].left)send(res,410,{error:'Phòng đã đóng.'});else send(res,200,view(r,i));};
 const close=()=>finish();
 const timer=setTimeout(()=>{finish();send(res,204);},20000);
 events.once(r.id,changed);events.once(r.id+':pose:'+i,changed);res.once('close',close);
}
const limits=new Map();
const allowedOrigins=new Set((process.env.ALLOWED_ORIGINS||'https://twentyone.edgeone.dev').split(',').map(x=>x.trim()).filter(Boolean));
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 if(origin){
   let same=false;try{same=new URL(origin).host===req.headers.host;}catch(e){}
   if(!same&&!allowedOrigins.has(origin)){send(res,403,{error:'Origin không hợp lệ.'});return;}
   res.setHeader('Access-Control-Allow-Origin',origin);
   res.setHeader('Vary','Origin');
   res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
   res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
   res.setHeader('Access-Control-Max-Age','600');
 }
 if(req.method==='OPTIONS'){res.writeHead(204);res.end();return;}
 try{
 const u=new URL(req.url,'http://localhost'),p=u.pathname;
 if(req.method==='GET'&&(p==='/'||p==='/index.html')){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});fs.createReadStream(path.join(__dirname,'index.html')).pipe(res);return;
 }
 if(req.method==='GET'&&p==='/intro.mp3'){
  res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'public, max-age=86400'});fs.createReadStream(path.join(__dirname,'intro.mp3')).pipe(res);return;
 }
 if(req.method==='GET'&&(p==='/favicon.svg'||p==='/favicon.ico')){
  res.writeHead(200,{'Content-Type':p.endsWith('.svg')?'image/svg+xml':'image/x-icon','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'});
  fs.createReadStream(path.join(__dirname,p.slice(1))).pipe(res);return;
 }
 if(!p.startsWith('/api/')){send(res,404,{error:'Không tìm thấy.'});return;}
 if(req.method==='POST'&&p!=='/api/pose'){
  const ip=accounts.clientIp(req),now=Date.now(),l=limits.get(ip)||{at:now,n:0};if(now-l.at>60000){l.at=now;l.n=0;}l.n++;limits.set(ip,l);
  if(l.n>180){send(res,429,{error:'Thao tác quá nhanh.'});return;}
 }
 if(await accounts.handle(req,res,p,body,send))return;
 if(p==='/api/rooms'&&req.method==='GET'){
  send(res,200,[...rooms.values()].filter(r=>r.public&&r.phase==='lobby'&&r.players.length<(r.capacity||2)).map(r=>({id:r.id,host:r.players[0].name,ranked:!!r.ranked,rules:r.rules})));return;
 }
 if(p==='/api/create'&&req.method==='POST'){
  const b=await body(req);if(rooms.size>=500)throw Error('Máy chủ đã đầy.');
  const account=b.accountToken?accounts.identify(b.accountToken):null;
  if(b.accountToken&&!account)throw Error('Phiên đăng nhập hết hạn.');
  if(b.ranked&&!account)throw Error('Cần đăng nhập để tạo phòng xếp hạng.');
  const r={id:code(),capacity:b.ranked?2:number(b.capacity??2,2,2,4),players:[member(b.name,account,accounts.ipKey(req))],ranked:b.ranked===true,rankSettled:false,rules:rules(b.ranked?{preset:'classic',device:b.rules?.device}:b.rules),public:b.public!==false,phase:'lobby',version:0,updated:Date.now(),round:0,turn:0,deck:[],removed:[],result:null,bet:1,goal:21,acted:false,uid:0};
  rooms.set(r.id,r);touch(r);send(res,200,{token:r.players[0].token,state:view(r,0)});return;
 }
 if(p==='/api/join'&&req.method==='POST'){
  const b=await body(req),r=rooms.get(String(b.id||'').trim().toUpperCase());
  if(!r||r.phase!=='lobby'||r.players.length>=(r.capacity||2))throw Error('Phòng không tồn tại hoặc đã đầy.');
  const account=b.accountToken?accounts.identify(b.accountToken):null;
  if(b.accountToken&&!account)throw Error('Phiên đăng nhập hết hạn.');
  if(r.ranked&&(!account||account.id===r.players[0].accountId))throw Error('Phòng xếp hạng cần hai tài khoản khác nhau.');
  r.players.push(member(b.name,account,accounts.ipKey(req)));touch(r);const j=r.players.length-1;send(res,200,{token:r.players[j].token,state:view(r,j)});return;
 }
 const id=String(u.searchParams.get('room')||'').toUpperCase(),a=auth(req,id);
 if(!a){send(res,401,{error:'Phiên phòng không hợp lệ.'});return;}
 const {r,i}=a;
 if(p==='/api/state'&&req.method==='GET'){poll(req,res,r,i,Number(u.searchParams.get('since')),Number(u.searchParams.get('pv')||0));return;}
 if(req.method!=='POST'){send(res,405,{error:'Sai phương thức.'});return;}
 const b=await body(req);
 if(p==='/api/pose'){
   if(r.phase!=='turn'&&r.phase!=='reveal'){send(res,204);return;}
   const player=r.players[i],now=Date.now();
   if(now-(player.lastPoseAt||0)<75){send(res,204);return;}
   const poses=['open','point','grip','spin','idle'];
   if(!poses.includes(b.pose)||!Number.isFinite(b.x)||!Number.isFinite(b.y)){send(res,400,{error:'Tư thế không hợp lệ.'});return;}
   player.lastPoseAt=now;
   let card=null;
   if(b.pose==='spin'){
     if(Number.isInteger(b.card)&&b.card<=-1000&&b.card>=-1004){
       const k=-b.card-1000;if(player.trumps[k])card=-1000-k;
     }
     else if(b.card===0&&player.hidden!==null)card=0;
     else if(Number.isInteger(b.card)&&b.card>0&&player.open.includes(b.card)&&
       (r.rules.visibility==='open'||r.faceUp?.has(b.card)))card=b.card;
     else if(Number.isInteger(b.card)&&b.card<0){
       const k=b.card<=-100?-b.card-100:-b.card-1;
       const v=player.open[k];if(v!=null&&!r.faceUp?.has(v))card=-(k+1);
     }
   }
   player.pose=b.pose==='idle'?null:{card,x:Math.max(0,Math.min(1,b.x)),y:Math.max(0,Math.min(1,b.y)),pose:b.pose==='spin'&&card===null?'open':b.pose,spin:Number.isSafeInteger(b.spin)&&b.spin>=0&&b.spin<=1000000000?b.spin:0,at:now};
   motionTouch(r,i);send(res,204);return;
 }
 if(p==='/api/leave'){
  await leaveRoom(r,i);send(res,200,{ok:true});return;
 }
 if(p==='/api/action'){
  if(b.kind!=='start'&&r.readyAt>Date.now())throw Error('Đang mở cửa vào bàn chơi.');
  if(b.version!==r.version){send(res,409,{error:'Trạng thái đã thay đổi.',state:view(r,i)});return;}
  if(b.kind==='start'){
   if(i!==0||r.phase!=='lobby'||r.players.length!==(r.capacity||2)||r.starting)throw Error('Chủ phòng chỉ có thể bắt đầu khi phòng đủ người.');
   r.starting=true;
   try{
     if(r.ranked){r.players[0].ipKey=accounts.ipKey(req);await accounts.reserveRank(r.players.map(p=>p.accountId),r.players.map(p=>p.ipKey));}
     if(!rooms.has(r.id)||r.players.length!==(r.capacity||2)||r.phase!=='lobby')throw Error('Phòng đã thay đổi.');
     r.readyAt=Date.now()+Math.max(0,Number(process.env.MATCH_START_DELAY_MS??4700));
     if(r.capacity>2)party.start(r);else start(r);
   }finally{r.starting=false;}
 }
  else if(b.kind==='rematch'){if(i!==0||r.phase!=='end'||r.players.some(p=>p.left))throw Error('Chỉ chủ phòng có thể mở ván mới.');lobbyReset(r);}
  else if(r.capacity>2)await party.action(r,i,b);else await action(r,i,b);
  send(res,200,{state:view(r,i)});return;
 }
 send(res,404,{error:'Không tìm thấy.'});
 }catch(e){send(res,400,{error:e.message||'Có lỗi.'});}
});
setInterval(()=>{const now=Date.now();for(const [id,r] of rooms)if(now-r.updated>2*60*60*1000){clearTimeout(r.timer);rooms.delete(id);events.emit(id);}for(const [ip,l] of limits)if(now-l.at>120000)limits.delete(ip);},60000).unref();
if(require.main===module)accounts.init().then(()=>server.listen(Number(process.env.PORT)||3000,process.env.HOST||'0.0.0.0',()=>console.log('TWENTY-ONE: http://localhost:'+(process.env.PORT||3000)))).catch(()=>{console.error('Không khởi tạo được kho tài khoản. Kiểm tra DATABASE_URL và quyền PostgreSQL.');process.exit(1);});
module.exports={server,rules,reason,use,winner,action,view,round,resolve,TYPES};
