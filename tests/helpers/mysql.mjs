import {after} from 'node:test';
import {randomUUID} from 'node:crypto';
import mysql from '../../src/vendor/mysql2.cjs';
import {createApp as application} from '../../src/server/app.js';
import {loadConfig} from '../../src/server/config.js';
const databases=new Map(),apps=new Set();
export function testMysql(){
 if(!process.env.TEST_MYSQL_URL)throw Error('Integration tests require TEST_MYSQL_URL pointing to a dedicated MySQL test server; production settings are never used.');
 const url=new URL(process.env.TEST_MYSQL_URL);if(url.protocol!=='mysql:')throw Error('Invalid TEST_MYSQL_URL');
 return {host:url.hostname,port:Number(url.port||3306),user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),charset:'utf8mb4'};
}
export async function testConfig(base={},engine=base.dbEngine||'mysql'){
 if(engine==='sqlite')return {...loadConfig({}),...base,dbEngine:'sqlite'};
 const admin=await mysql.createConnection(testMysql()),database='studio_test_'+randomUUID().replaceAll('-','');
 try{await admin.query('CREATE DATABASE `'+database+'` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin');}finally{await admin.end();}
 const c={...loadConfig({}),...base,dbEngine:'mysql',mysql:{...testMysql(),database,poolSize:10}};databases.set(database,c);return c;
}
const configs=new Map();
export async function createApp(options={}){
 let c=options.config,key=options.dbFile||c?.dbFile;
 if(configs.has(key))c=configs.get(key);else{
  const engine=process.env.TEST_DB_ENGINE||(process.env.TEST_MYSQL_URL?'mysql':'sqlite');c=await testConfig(c||loadConfig({DB_FILE:options.dbFile}),engine);if(options.config)Object.assign(options.config,c);configs.set(key,c);
 }
 const previous=[...apps].filter(app=>app.db.config.database===c.mysql.database);for(const app of previous)if(!app.server.listening)await app.closed();
 const app=await application({...options,config:c});const close=app.server.close.bind(app.server);app.server.close=callback=>close(error=>{app.closed().then(()=>callback?.(error)).catch(e=>callback?.(e));});apps.add(app);return app;
}
export async function dropTestDatabase(c){if(!c.mysql.database.startsWith('studio_test_'))throw Error('Not a test database');const conn=await mysql.createConnection(testMysql());try{await conn.query('DROP DATABASE `'+c.mysql.database+'`');databases.delete(c.mysql.database);}finally{await conn.end();}}
after(async()=>{for(const app of apps){if(app.server.listening)await new Promise(r=>app.server.close(r));await app.closed();}for(const c of databases.values())await dropTestDatabase(c);});
