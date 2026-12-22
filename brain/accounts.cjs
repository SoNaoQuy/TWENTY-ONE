'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt),file=path.join(process.env.DATA_DIR||path.join(__dirname,'data'),'accounts.json');
let db={users:[],sessions:[]};
if(fs.existsSync(file)){
 db=JSON.parse(fs.readFileSync(file,'utf8'));
 if(!Array.isArray(db.users)||!Array.isArray(db.sessions))throw Error('Dữ liệu tài khoản không hợp lệ.');
}
function save(){
 fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
 const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(db),{mode:0o600});fs.renameSync(tmp,file);
}
const hash=t=>crypto.createHash('sha256').update(String(t)).digest('hex');
function identify(t){
 if(typeof t!=='string'||t.length!==64)return null;
 const s=db.sessions.find(s=>s.hash===hash(t)&&s.expires>Date.now());
 return s?db.users.find(u=>u.id===s.userId)||null:null;
}
function profile(u){return u?{name:u.name,rating:u.rating,wins:u.wins,losses:u.losses,draws:u.draws}:null;}
function session(u){
 const token=crypto.randomBytes(32).toString('hex');
 db.sessions=db.sessions.filter(s=>s.expires>Date.now());
 const own=db.sessions.filter(s=>s.userId===u.id);
 if(own.length>=5)db.sessions=db.sessions.filter(s=>s!==own[0]);
 db.sessions.push({hash:hash(token),userId:u.id,expires:Date.now()+30*86400000});save();
 return {token,profile:profile(u)};
}
const attempts=new Map();
async function handle(req,res,p,body,send){
 if(p==='/api/leaderboard'&&req.method==='GET'){
   const list=db.users.filter(u=>u.wins+u.losses+u.draws>0)
     .sort((a,b)=>b.rating-a.rating||b.wins-a.wins||a.name.localeCompare(b.name)).slice(0,50).map(profile);
   send(res,200,list);return true;
 }
 if(!p.startsWith('/api/account/'))return false;
 const token=(req.headers.authorization||'').replace(/^Bearer /,'');
 if(p==='/api/account/me'&&req.method==='GET'){
   const u=identify(token);send(res,u?200:401,u?profile(u):{error:'Phiên đăng nhập hết hạn.'});return true;
 }
 if(p==='/api/account/logout'&&req.method==='POST'){
   db.sessions=db.sessions.filter(s=>s.hash!==hash(token));save();send(res,200,{ok:true});return true;
 }
 if(!['/api/account/register','/api/account/login'].includes(p)||req.method!=='POST'){
   send(res,404,{error:'Không tìm thấy.'});return true;
 }
 const ip=process.env.TRUST_PROXY==='1'?(String(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress):req.socket.remoteAddress;
 const now=Date.now(),a=attempts.get(ip)||{at:now,n:0};
 if(now-a.at>60000){a.at=now;a.n=0;}a.n++;attempts.set(ip,a);
 if(a.n>15){send(res,429,{error:'Thử lại sau một phút.'});return true;}
 const b=await body(req),name=String(b.name||'').trim(),pass=typeof b.password==='string'?b.password:'';
 if(!/^[a-zA-Z0-9_]{3,20}$/.test(name)||pass.length<8||pass.length>128){
   send(res,400,{error:'Tên 3–20 ký tự A–Z, 0–9, gạch dưới. Mật khẩu 8–128 ký tự.'});return true;
 }
 let u=db.users.find(x=>x.name.toLowerCase()===name.toLowerCase());
 if(p.endsWith('/register')){
   if(u){send(res,409,{error:'Tên tài khoản đã tồn tại.'});return true;}
   const salt=crypto.randomBytes(16).toString('hex'),key=(await scrypt(pass,salt,64)).toString('hex');
   // Recheck after asynchronous hashing to prevent duplicate registration.
   if(db.users.some(x=>x.name.toLowerCase()===name.toLowerCase())){send(res,409,{error:'Tên tài khoản đã tồn tại.'});return true;}
   u={id:crypto.randomUUID(),name,salt,key,rating:1000,wins:0,losses:0,draws:0};
   db.users.push(u);send(res,200,session(u));return true;
 }
 const key=await scrypt(pass,u?u.salt:'00000000000000000000000000000000',64);
 if(!u||!crypto.timingSafeEqual(key,Buffer.from(u.key,'hex'))){send(res,401,{error:'Sai tên hoặc mật khẩu.'});return true;}
 send(res,200,session(u));return true;
}
function settle(players,winner){
 const a=db.users.find(u=>u.id===players[0].accountId),b=db.users.find(u=>u.id===players[1].accountId);
 if(!a||!b||a===b)return false;
 const before=[a,b].map(u=>({rating:u.rating,wins:u.wins,losses:u.losses,draws:u.draws}));
 const expected=1/(1+Math.pow(10,(b.rating-a.rating)/400)),score=winner<0?.5:winner===0?1:0;
 const delta=Math.round(24*(score-expected));a.rating=Math.max(0,a.rating+delta);b.rating=Math.max(0,b.rating-delta);
 if(winner<0){a.draws++;b.draws++;}else{db.users.find(u=>u.id===players[winner].accountId).wins++;db.users.find(u=>u.id===players[1-winner].accountId).losses++;}
 try{save();return true;}catch(e){
   Object.assign(a,before[0]);Object.assign(b,before[1]);
   console.error('Không lưu được kết quả xếp hạng:',e.message);return false;
 }
}
setInterval(()=>{const now=Date.now();for(const [ip,a] of attempts)if(now-a.at>120000)attempts.delete(ip);},60000).unref();
module.exports={handle,identify,profile,settle};
