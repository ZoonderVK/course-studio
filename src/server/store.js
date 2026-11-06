import mysql from '../vendor/mysql2.cjs';
import {AsyncLocalStorage} from 'node:async_hooks';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runMysqlMigrations,mysqlMigrations} from './mysql-schema.js';
export const databaseLeaseName=database=>'course-studio:'+createHash('sha256').update(database).digest('hex').slice(0,48);
export const maintenanceLeaseName=database=>'studio-maintenance:'+createHash('sha256').update(database).digest('hex').slice(0,40);
export async function openStore(config,options={}){
 if(config.workspaceDir){if(!config.offline||config.dbEngine!=='sqlite')throw Error('File workspaces require desktop SQLite mode');const {openWorkspaceStore}=await import('./workspace-store.js');return openWorkspaceStore(config);}
 if(config.dbEngine==='sqlite'){const {openSqliteStore}=await import('./sqlite-store.js');return openSqliteStore(config,options);}
 return openMysqlStore(config,options);
}
export async function openMysqlStore(config,{migrate=true,lease=true}={}){
 const c=config.mysql||config,context=new AsyncLocalStorage();
 const pool=mysql.createPool({host:c.host,port:c.port,user:c.user,password:c.password,database:c.database,charset:'utf8mb4',connectionLimit:c.poolSize||10,connectTimeout:c.connectTimeout||10000,enableKeepAlive:true,supportBigNumbers:true,decimalNumbers:true,dateStrings:true,multipleStatements:false,
  ...(c.ssl?{ssl:{rejectUnauthorized:true,verifyIdentity:true,...(c.caFile?{ca:readFileSync(c.caFile)}:{})}}:{})});
 pool.on('connection',conn=>conn.query('SET NAMES utf8mb4 COLLATE utf8mb4_0900_bin'));
 let leaseConnection,leaseLost=false,closing,heartbeat;
 const execute=async(sql,args=[])=>{if(leaseLost)throw Error('MySQL database lease was lost. Restart Course Studio.');try{return (await (context.getStore()||pool).execute(sql,args))[0];}catch(e){
  // Server errors may contain SQL and document values. Keep them out of HTTP logs.
  const err=Object.assign(Error('MySQL operation failed ('+(e.code||'connection')+')'),{code:e.code,cause:e});
  if(['ER_LOCK_DEADLOCK','ER_LOCK_WAIT_TIMEOUT'].includes(e.code))Object.assign(err,{status:409,message:'Данные изменяются другим запросом. Повторите действие.'});throw err;
 }};
 const db={dialect:'mysql',config:c,
  get:async(sql,...args)=>(await execute(sql,args))[0],all:(sql,...args)=>execute(sql,args),
  run:async(sql,...args)=>{const r=await execute(sql,args);return {changes:r.affectedRows,lastInsertRowid:r.insertId};},
  exec:sql=>execute(sql),
  async maintenance(fn){
   const conn=await pool.getConnection(),name=maintenanceLeaseName(c.database);let held=false,timer,lost=false;const onError=()=>{lost=true;};conn.on('error',onError);
   try{const [rows]=await conn.execute('SELECT GET_LOCK(?,0) AS acquired',[name]);held=rows[0].acquired===1;if(!held)throw Error('Another backup, migration or storage maintenance is running.');timer=setInterval(()=>{void conn.ping().catch(onError);},30000);timer.unref();const result=await fn();if(lost)throw Error('MySQL maintenance lease was lost. Verify the operation before retrying.');return result;}
   finally{clearInterval(timer);if(held)await conn.execute('SELECT RELEASE_LOCK(?)',[name]).catch(()=>{});conn.release();}
  },
  async transaction(fn,{readOnly=false}={}){
   if(context.getStore())return fn();
   const conn=await pool.getConnection();try{
    await conn.query(readOnly?'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ':'SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await conn.query(readOnly?'START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY':'START TRANSACTION');
    const result=await context.run(conn,fn);await conn.commit();return result;
   }catch(e){await conn.rollback().catch(()=>{});throw e;}finally{conn.release();}
  },
  close(){return closing||= (async()=>{clearInterval(heartbeat);try{if(leaseConnection)await leaseConnection.execute('SELECT RELEASE_LOCK(?)',[databaseLeaseName(c.database)]).catch(()=>{});}finally{leaseConnection?.release();await pool.end();}})();}
 };
 try{
  const row=await db.get('SELECT VERSION() AS version,@@max_allowed_packet AS packet');
  const [major,minor]=row.version.split('.').map(Number);
  if(/mariadb/i.test(row.version)||major<8||major===8&&minor<4)throw Error('MySQL 8.4 or newer is required (recommended: MySQL 9.7 LTS).');
  const required=(config.limits?.jsonBytes||40*1048576)+1048576;
  if(row.packet<required)throw Error('MySQL max_allowed_packet must be at least '+required+' bytes (recommended: 64M or larger).');
  if(lease){leaseConnection=await pool.getConnection();leaseConnection.on('error',()=>{leaseLost=true;});const [rows]=await leaseConnection.execute('SELECT GET_LOCK(?,0) AS acquired',[databaseLeaseName(c.database)]);if(rows[0].acquired!==1)throw Error('Course Studio is already using this MySQL database. Stop it before maintenance.');heartbeat=setInterval(()=>{void leaseConnection.ping().catch(()=>{leaseLost=true;});},30000);heartbeat.unref();}
  if(migrate)await runMysqlMigrations(db);
  else {const versions=await db.all('SELECT version FROM mysql_migrations ORDER BY version');if(versions.length!==mysqlMigrations.length||versions.some(v=>!mysqlMigrations.some(m=>m.version===v.version)))throw Error('Unsupported MySQL schema for backup; use the matching application version.');}
  return db;
 }catch(e){await db.close().catch(()=>{});throw e;}
}
export const transaction=(db,fn,options)=>db.transaction(fn,options);
export async function courseAccess(db,id,user){
 if(await db.get('SELECT 1 FROM settings WHERE `key`=?','archive:'+id))return null;
 const row=await db.get('SELECT c.*,m.role AS member_role FROM courses c LEFT JOIN members m ON m.course_id=c.id AND m.user_id=? WHERE c.id=?',user.id,id);
 if(!row)return null;const owner=row.owner_id===user.id,admin=user.role==='admin';if(!owner&&!admin&&!row.member_role)return null;
 return {...row,canEdit:owner||admin||row.member_role==='editor',canManage:owner||admin};
}
export async function saveCourse(db,row,document,expectedRevision,authorId,mutation=null){
 return transaction(db,async()=>{
  const next=expectedRevision+1,at=new Date().toISOString();
  const result=await db.run('UPDATE courses SET document=?,revision=?,updated_at=? WHERE id=? AND revision=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=?)',JSON.stringify(document),next,at,row.id,expectedRevision,'archive:'+row.id);
  if(result.changes!==1)return null;await mutation?.();
  await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',row.id,next,JSON.stringify(document),authorId,at);return {revision:next,updatedAt:at};
 });
}
