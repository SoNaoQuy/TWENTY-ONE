'use strict';
// Run with the game stopped. Never overwrites an existing account database.
const fs=require('node:fs');
const {Pool}=require('pg');
async function main(){
 if(!process.env.DATABASE_URL||!process.argv[2])throw Error('Dùng DATABASE_URL và node migrate.cjs /duong/dan/accounts.json');
 const data=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 if(!Array.isArray(data.users)||!Array.isArray(data.sessions))throw Error('File JSON không hợp lệ.');
 const pool=new Pool({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:15000,max:1});
 try{
  const c=await pool.connect();
  try{
   await c.query('BEGIN');
   await c.query('CREATE TABLE IF NOT EXISTS twenty_one_accounts (id integer PRIMARY KEY, data jsonb NOT NULL)');
   await c.query('INSERT INTO twenty_one_accounts(id,data) VALUES(1,$1::jsonb) ON CONFLICT(id) DO NOTHING',[JSON.stringify({users:[],sessions:[]})]);
   const result=await c.query('SELECT data FROM twenty_one_accounts WHERE id=1 FOR UPDATE');
   if(result.rows[0].data.users.length||result.rows[0].data.sessions.length)throw Error('Neon đã có dữ liệu. Không ghi đè.');
   await c.query('UPDATE twenty_one_accounts SET data=$1::jsonb WHERE id=1',[JSON.stringify(data)]);
   await c.query('COMMIT');console.log('Đã nhập '+data.users.length+' tài khoản.');
  }catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}
 }finally{await pool.end();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
