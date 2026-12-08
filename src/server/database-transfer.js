import {createHash} from 'node:crypto';
import {createReadStream} from 'node:fs';
// Order respects foreign keys; text is LONGTEXT, preserving authored JSON bytes.
export const transferTables=[
 {name:'users',columns:['id','email','name','password_hash','role','created_at'],keys:['id']},
 {name:'sessions',columns:['token_hash','user_id','expires_at','csrf'],keys:['token_hash']},
 {name:'courses',columns:['id','owner_id','revision','document','updated_at'],keys:['id']},
 {name:'members',columns:['course_id','user_id','role'],keys:['course_id','user_id']},
 {name:'revisions',columns:['course_id','revision','document','author_id','created_at'],keys:['course_id','revision']},
 {name:'assets',columns:['id','course_id','name','mime','storage_key','sha256','size'],keys:['id']},
 {name:'theme_presets',columns:['id','user_id','name','theme'],keys:['id']},
 {name:'settings',columns:['key','value'],keys:['key']}
];
export const quoted=name=>'`'+name+'`';
export const tableSelect=t=>'SELECT '+t.columns.map(quoted).join(',')+' FROM '+quoted(t.name);
export function rowBytes(t,row){return JSON.stringify(t.columns.map(k=>row[k]))+'\n';}
export async function* tableRows(db,t){
 let cursor=null;
 for(;;){const args=[],where=[];
  if(cursor)for(let i=0;i<t.keys.length;i++){const parts=[];for(let j=0;j<i;j++){parts.push(quoted(t.keys[j])+'=?');args.push(cursor[j]);}parts.push(quoted(t.keys[i])+'>?');args.push(cursor[i]);where.push('('+parts.join(' AND ')+')');}
  const row=await db.get(tableSelect(t)+(cursor?' WHERE '+where.join(' OR '):'')+' ORDER BY '+t.keys.map(quoted).join(',')+' LIMIT 1',...args);if(!row)return;
  yield row;cursor=t.keys.map(k=>row[k]);
 }
}
export async function tableDigests(db){const tables={};for(const t of transferTables){const h=createHash('sha256');let count=0;for await(const row of tableRows(db,t)){h.update(rowBytes(t,row));count++;}tables[t.name]={count,sha256:h.digest('hex')};}return tables;}
export function sqliteDigests(db){const tables={};for(const t of transferTables){const h=createHash('sha256');let count=0;for(const row of db.prepare(tableSelect(t)+' ORDER BY '+t.keys.map(quoted).join(',')).iterate()){h.update(rowBytes(t,row));count++;}tables[t.name]={count,sha256:h.digest('hex')};}return tables;}
export async function requireEmpty(db){for(const t of transferTables)if(await db.get('SELECT 1 FROM '+quoted(t.name)+' LIMIT 1'))throw Error('Target database is not empty; existing data will not be overwritten.');}
export async function insertRow(db,t,row){
 if(!row||typeof row!=='object'||t.columns.some(k=>!Object.hasOwn(row,k))||Object.keys(row).some(k=>!t.columns.includes(k)))throw Error('Invalid backup row in '+t.name);
 await db.run('INSERT INTO '+quoted(t.name)+'('+t.columns.map(quoted).join(',')+') VALUES('+t.columns.map(()=>'?').join(',')+')',...t.columns.map(k=>row[k]));
}
export async function* jsonlLines(file){
 // U+2028 and U+2029 are valid inside JSON strings. Only LF ends a record.
 let remainder='';
 for await(const chunk of createReadStream(file,{encoding:'utf8'})){
  const rows=(remainder+chunk).split('\n');
  remainder=rows.pop();
  for(const row of rows)yield row.endsWith('\r')?row.slice(0,-1):row;
 }
 if(remainder)yield remainder;
}
export async function* backupRows(file){for await(const line of jsonlLines(file))if(line)yield JSON.parse(line);}
export function sameDigests(a,b){return transferTables.every(t=>a[t.name]?.count===b[t.name]?.count&&a[t.name]?.sha256===b[t.name]?.sha256);}
export async function fileDigest(path){const h=createHash('sha256');let size=0;for await(const bytes of createReadStream(path)){h.update(bytes);size+=bytes.length;}return {sha256:h.digest('hex'),size};}
