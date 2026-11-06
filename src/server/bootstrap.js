import {existsSync} from 'node:fs';
import {startLocalMysql} from './local-mysql.js';
import {openStore} from './store.js';
import {createApp} from './app.js';
export async function startStudio(config){
 const stopDatabase=await startLocalMysql(config);let app;
 try{
  if(config.mysqlMode==='local'&&existsSync(config.dbFile)){
   const db=await openStore(config);try{
    if(!await db.get('SELECT 1 FROM settings WHERE `key`=?','storage:sqlite-migration')){
     console.log('Migrating existing SQLite installation to local MySQL. Keep this window open.');
     const {migrateSqlite}=await import('../../scripts/migrate-mysql.mjs');const result=await migrateSqlite(config,{db});console.log('Migration verified. SQLite backup: '+result.backup);
    }
   }finally{await db.close();}
  }
  app=await createApp({config});
  return {...app,async stopDatabase(){await app.closed();await stopDatabase();}};
 }catch(e){await app?.closed();await stopDatabase();throw e;}
}
