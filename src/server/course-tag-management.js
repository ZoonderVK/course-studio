import {createHash} from 'node:crypto';
import {normalizeTagName,tagKey,validTagName,mergeTags} from '../../public/course-tags.js';
import {transaction} from './store.js';
const fail=(status,message)=>Object.assign(Error(message),{status});
async function snapshot(db,user,{lock=false}={}){
 const prefix=user.catalogShared?'course-tag:shared:':`course-tag:${user.id}:`,own=(await db.all('SELECT `key`,value FROM settings WHERE `key`>=? AND `key`<?'+(lock?' FOR UPDATE':''),user.catalogShared?'course-tag:':prefix,user.catalogShared?'course-tag;':`course-tag:${user.id};`));
 const courses=(await db.all("SELECT c.id,c.owner_id,c.revision,c.document,m.role AS member_role FROM courses c LEFT JOIN members m ON m.course_id=c.id AND m.user_id=? WHERE NOT EXISTS(SELECT 1 FROM settings WHERE `key`=CONCAT('archive:',c.id)) AND (c.owner_id=? OR m.user_id=? OR ?='admin') ORDER BY c.id"+(lock?' FOR UPDATE':''),user.id,user.id,user.id,user.role)).map(row=>({...row,course:JSON.parse(row.document),canEdit:user.role==='admin'||row.owner_id===user.id||row.member_role==='editor'}));
 const names=mergeTags(own.map(r=>JSON.parse(r.value).name),...courses.map(r=>r.course.tags||[]));
 const entries=names.map(name=>{const key=tagKey(name),catalog=own.find(r=>tagKey(JSON.parse(r.value).name)===key),assigned=courses.filter(r=>(r.course.tags||[]).some(t=>tagKey(t)===key)),editable=assigned.filter(r=>r.canEdit);
  return {name,editableCourses:editable.length,readOnlyCourses:assigned.length-editable.length,canManage:!!catalog||editable.length>0,version:createHash('sha256').update(JSON.stringify([catalog?.value||null,assigned.map(r=>[r.id,r.revision,r.canEdit])])).digest('hex')};
 });return {entries,courses,prefix,own};
}
export const listManagedTags=async(db,user)=>(await snapshot(db,user)).entries;
export async function changeManagedTag(db,user,input,remove=false){
 const {name,nextName,version}=input&&typeof input==='object'&&!Array.isArray(input)?input:{};
 const original=normalizeTagName(name),next=normalizeTagName(nextName);if(!validTagName(original)||!remove&&!validTagName(next))throw fail(422,'Название тега: от 1 до 60 символов');
 return await transaction(db,async()=>{const {entries,courses,prefix,own}=await snapshot(db,user,{lock:true}),entry=entries.find(e=>tagKey(e.name)===tagKey(original));
  if(!entry)throw fail(404,'Тег больше не существует');if(!entry.canManage)throw fail(403,'Нет прав на изменение этого тега');if(version!==entry.version)throw fail(409,'Теги или курсы изменились. Список обновлён — повторите действие.');
  if(!remove&&tagKey(next)!==tagKey(original)&&entries.some(e=>tagKey(e.name)===tagKey(next)))throw fail(409,'Тег с таким названием уже существует');
  let changed=0;const at=new Date().toISOString();
  for(const row of courses){if(!row.canEdit||!(row.course.tags||[]).some(t=>tagKey(t)===tagKey(original)))continue;
   row.course.tags=mergeTags(row.course.tags.flatMap(t=>tagKey(t)===tagKey(original)?remove?[]:[next]:[t]));
   const result=(await db.run('UPDATE courses SET document=?,revision=?,updated_at=? WHERE id=? AND revision=?',JSON.stringify(row.course),row.revision+1,at,row.id,row.revision));
   if(result.changes!==1)throw fail(409,'Курс изменился. Обновите список и повторите действие');
   (await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',row.id,row.revision+1,JSON.stringify(row.course),user.id,at));changed++;
  }
  if(user.catalogShared){for(const row of own)if(tagKey(JSON.parse(row.value).name)===tagKey(original))await db.run('DELETE FROM settings WHERE `key`=?',row.key);}else await db.run('DELETE FROM settings WHERE `key`=?',prefix+encodeURIComponent(tagKey(original)));
  if(!remove)(await db.run('INSERT INTO settings(`key`,value) VALUES(?,?) AS incoming ON DUPLICATE KEY UPDATE value=incoming.value',prefix+encodeURIComponent(tagKey(next)),JSON.stringify({name:next})));
  return {name:entry.name,...(!remove?{nextName:next}:{}),changedCourses:changed,readOnlyCourses:entry.readOnlyCourses};
 });
}
