'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{promisify}=require('node:util');
const scrypt=promisify(crypto.scrypt),file=path.join(process.env.DATA_DIR||path.join(__dirname,'data'),'accounts.json');
let db={users:[],sessions:[]};
const databaseUrl=process.env.DATABASE_URL;
let pool=null,ready=false,writeQueue=Promise.resolve(),storageFailed=false;
function validate(data){
 if(!data||!Array.isArray(data.users)||!Array.isArray(data.sessions))throw Error('Dữ liệu tài khoản không hợp lệ.');
 return data;
}
async function init(){
 if(process.env.RENDER&&!databaseUrl)throw Error('Render cần DATABASE_URL.');
 if(databaseUrl){
   const {Pool}=require('pg');
   pool=new Pool({connectionString:databaseUrl,max:3,connectionTimeoutMillis:15000,idleTimeoutMillis:30000});
   pool.on('error',()=>{console.error('Lỗi kết nối PostgreSQL.');});
   await pool.query('CREATE TABLE IF NOT EXISTS twenty_one_accounts (id integer PRIMARY KEY, data jsonb NOT NULL)');
   await pool.query('INSERT INTO twenty_one_accounts(id,data) VALUES(1,$1::jsonb) ON CONFLICT(id) DO NOTHING',[JSON.stringify({users:[],sessions:[]})]);
   const result=await pool.query('SELECT data FROM twenty_one_accounts WHERE id=1');
   db=validate(result.rows[0].data);
   console.log('Neon/PostgreSQL: kết nối thành công.');
 }else{
   if(fs.existsSync(file))db=validate(JSON.parse(fs.readFileSync(file,'utf8')));
   console.log('Lưu tài khoản bằng JSON cục bộ.');
 }
 ready=true;
 // Pin an existing account once. New registrations never acquire OWNER by name.
 if(!db.ownerInitialized){
   const owner=db.users.find(u=>u.name.toLowerCase()==='sonaoquy');
   db.ownerId=owner?.id||null;db.ownerInitialized=true;await save();
 }
}
function save(){
 if(!ready||storageFailed)return Promise.reject(Error('Kho tài khoản chưa sẵn sàng.'));
 const snapshot=JSON.stringify(db);
 if(!databaseUrl){
   fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
   const tmp=file+'.tmp';fs.writeFileSync(tmp,snapshot,{mode:0o600});fs.renameSync(tmp,file);
   return Promise.resolve();
 }
 const pending=writeQueue.then(async()=>{
   if(storageFailed)throw Error('Kho tài khoản chưa sẵn sàng.');
   await pool.query('UPDATE twenty_one_accounts SET data=$1::jsonb WHERE id=1',[snapshot]);
 });
 writeQueue=pending.catch(()=>{storageFailed=true;console.error('Không lưu được PostgreSQL. Hãy khởi động lại Brain sau khi kiểm tra kết nối.');});
 return pending.catch(()=>{throw Error('Không lưu được dữ liệu tài khoản.');});
}
const hash=t=>crypto.createHash('sha256').update(String(t)).digest('hex');
function identify(t){
 if(typeof t!=='string'||t.length!==64)return null;
 const s=db.sessions.find(s=>s.hash===hash(t)&&s.expires>Date.now());
 return s?db.users.find(u=>u.id===s.userId)||null:null;
}
function role(u){return u&&u.id===(process.env.OWNER_ACCOUNT_ID||db.ownerId)?'OWNER':null;}
function rankedUsers(){return db.users.filter(u=>u.wins+u.losses+u.draws>0).sort((a,b)=>b.rating-a.rating||b.wins-a.wins||a.name.localeCompare(b.name));}
function profile(u){
 if(!u)return null;
 const index=rankedUsers().findIndex(x=>x.id===u.id);
 return {name:u.name,rating:u.rating,wins:u.wins,losses:u.losses,draws:u.draws,role:role(u),rank:index<0?null:index+1};
}
function publicInfo(id){return profile(db.users.find(u=>u.id===id));}
const net=require('node:net');
function clientIp(req){
 // Render supplies X-Forwarded-For. Use the last valid hop appended by the ingress.
 if(process.env.RENDER||process.env.TRUST_PROXY==='1'){
   const hops=String(req.headers['x-forwarded-for']||'').split(',').map(x=>x.trim()).filter(x=>net.isIP(x));
   if(hops.length)return hops.at(-1).replace(/^::ffff:/,'');
 }
 return String(req.socket.remoteAddress||'').replace(/^::ffff:/,'');
}
const ipSecret=process.env.RANK_IP_SECRET||databaseUrl||crypto.randomBytes(32).toString('hex');
function ipKey(req){const ip=clientIp(req);return ip?crypto.createHmac('sha256',ipSecret).update(ip).digest('hex'):null;}
async function reserveRank(ids,keys){
 if(ids.length!==2||ids.some(x=>!x)||ids[0]===ids[1]||keys.some(x=>!x))throw Error('Cần hai tài khoản và địa chỉ mạng hợp lệ.');
 if(keys[0]===keys[1])throw Error('Hai người cùng IP không thể đấu xếp hạng.');
 const now=Date.now(),day=86400000;
 db.rankIps=(db.rankIps||[]).filter(x=>now-x.at<day);
 db.rankPairs=(db.rankPairs||[]).filter(x=>now-x.at<day);
 for(let i=0;i<2;i++)if(db.rankIps.some(x=>x.key===keys[i]&&x.id!==ids[i]))throw Error('IP này đã dùng tài khoản khác để đấu xếp hạng trong 24 giờ.');
 const pair=ids.slice().sort().join(':');
 if(db.rankPairs.filter(x=>x.pair===pair).length>=3)throw Error('Hai tài khoản đã đấu xếp hạng với nhau 3 lần trong 24 giờ.');
 for(let i=0;i<2;i++)if(!db.rankIps.some(x=>x.key===keys[i]&&x.id===ids[i]))db.rankIps.push({key:keys[i],id:ids[i],at:now});
 db.rankPairs.push({pair,at:now});await save();
}
async function session(u){
 const token=crypto.randomBytes(32).toString('hex');
 db.sessions=db.sessions.filter(s=>s.expires>Date.now());
 const own=db.sessions.filter(s=>s.userId===u.id);
 if(own.length>=5)db.sessions=db.sessions.filter(s=>s!==own[0]);
 db.sessions.push({hash:hash(token),userId:u.id,expires:Date.now()+30*86400000});await save();
 return {token,profile:profile(u)};
}
const attempts=new Map();
async function handle(req,res,p,body,send){
 if(p==='/api/leaderboard'&&req.method==='GET'){
   const list=rankedUsers().slice(0,50).map(profile);
   send(res,200,list);return true;
 }
 if(!p.startsWith('/api/account/'))return false;
 const token=(req.headers.authorization||'').replace(/^Bearer /,'');
 if(p==='/api/account/me'&&req.method==='GET'){
   const u=identify(token);send(res,u?200:401,u?profile(u):{error:'Phiên đăng nhập hết hạn.'});return true;
 }
 if(p==='/api/account/logout'&&req.method==='POST'){
   db.sessions=db.sessions.filter(s=>s.hash!==hash(token));await save();send(res,200,{ok:true});return true;
 }
 if(!['/api/account/register','/api/account/login'].includes(p)||req.method!=='POST'){
   send(res,404,{error:'Không tìm thấy.'});return true;
 }
 const ip=clientIp(req);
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
   db.users.push(u);send(res,200,await session(u));return true;
 }
 const key=await scrypt(pass,u?u.salt:'00000000000000000000000000000000',64);
 if(!u||!crypto.timingSafeEqual(key,Buffer.from(u.key,'hex'))){send(res,401,{error:'Sai tên hoặc mật khẩu.'});return true;}
 send(res,200,await session(u));return true;
}
async function settle(players,winner){
 const a=db.users.find(u=>u.id===players[0].accountId),b=db.users.find(u=>u.id===players[1].accountId);
 if(!a||!b||a===b)return false;
 const before=[a,b].map(u=>({rating:u.rating,wins:u.wins,losses:u.losses,draws:u.draws}));
 const expected=1/(1+Math.pow(10,(b.rating-a.rating)/400)),score=winner<0?.5:winner===0?1:0;
 const delta=Math.round(24*(score-expected));a.rating=Math.max(0,a.rating+delta);b.rating=Math.max(0,b.rating-delta);
 if(winner<0){a.draws++;b.draws++;}else{db.users.find(u=>u.id===players[winner].accountId).wins++;db.users.find(u=>u.id===players[1-winner].accountId).losses++;}
 try{await save();return true;}catch(e){
   Object.assign(a,before[0]);Object.assign(b,before[1]);
   console.error('Không lưu được kết quả xếp hạng:',e.message);return false;
 }
}
setInterval(()=>{const now=Date.now();for(const [ip,a] of attempts)if(now-a.at>120000)attempts.delete(ip);},60000).unref();
module.exports={init,handle,identify,profile,publicInfo,ipKey,clientIp,reserveRank,settle};
