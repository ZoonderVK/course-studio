import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {runMigrations} from './migrations.js';
export function openStore(file) {
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  try{runMigrations(db);}catch(e){db.close();throw e;}
  return db;
}
export function transaction(db,fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}
export function courseAccess(db,id,user){
  if(db.prepare('SELECT 1 FROM settings WHERE key=?').get('archive:'+id))return null;
  const row=db.prepare(`SELECT c.*,m.role AS member_role FROM courses c LEFT JOIN members m ON m.course_id=c.id AND m.user_id=? WHERE c.id=?`).get(user.id,id);
  if(!row)return null;
  const owner=row.owner_id===user.id;const admin=user.role==='admin';
  if(!owner&&!admin&&!row.member_role)return null;
  return {...row,canEdit:owner||admin||row.member_role==='editor',canManage:owner||admin};
}
export function saveCourse(db,row,document,expectedRevision,authorId,mutation=null){
  return transaction(db,()=>{
    const next=expectedRevision+1,at=new Date().toISOString();
    const result=db.prepare('UPDATE courses SET document=?,revision=?,updated_at=? WHERE id=? AND revision=? AND NOT EXISTS(SELECT 1 FROM settings WHERE key=?)').run(JSON.stringify(document),next,at,row.id,expectedRevision,'archive:'+row.id);
    if(result.changes!==1)return null;
    mutation?.();
    db.prepare('INSERT INTO revisions VALUES(?,?,?,?,?)').run(row.id,next,JSON.stringify(document),authorId,at);return {revision:next,updatedAt:at};
  });
}
