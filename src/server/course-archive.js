export const ARCHIVE_DAYS=7,ARCHIVE_TTL=7*86400000;
const error=(status,message)=>Object.assign(new Error(message),{status});
export async function archiveCourse(row,revision,user,{get,all,run,now=Date.now()}){
 if(!row.canManage)throw error(403,'Удалять курс может владелец или администратор');
 if(row.revision!==revision)throw error(409,'Курс изменился. Обновите страницу.');
 const key='archive:'+row.id,value=JSON.stringify({courseId:row.id,deletedAt:now,purgeAt:now+ARCHIVE_TTL,deletedBy:user.id,assetKeys:[]});
 const result=await run('INSERT INTO settings(`key`,value) SELECT ?,? FROM courses WHERE id=? AND revision=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=?)',key,value,row.id,revision,key);
 if((result?.meta?.changes??result?.changes)!==1)throw error(409,'Курс изменился или уже находится в архиве');
 return {ok:true,purgeAt:now+ARCHIVE_TTL};
}
export async function archiveList(user,{all,now=Date.now()}){
 const rows=await all("SELECT c.id,c.owner_id,c.document,u.name AS owner_name,s.value FROM courses c JOIN settings s ON s.`key`=CONCAT('archive:',c.id) JOIN users u ON u.id=c.owner_id WHERE c.owner_id=? OR ?='admin'",user.id,user.role);
 return rows.map(r=>{const a=JSON.parse(r.value),d=JSON.parse(r.document);return {id:r.id,kind:d.kind||'course',title:d.title,ownerName:r.owner_name,deletedAt:a.deletedAt,purgeAt:a.purgeAt};}).filter(a=>a.purgeAt>now).sort((a,b)=>b.deletedAt-a.deletedAt);
}
async function purge(row,{get,run,deleteAssets=async()=>{}}){
 const a=JSON.parse(row.value);const removed=await run('DELETE FROM courses WHERE id=? AND EXISTS(SELECT 1 FROM settings WHERE `key`=? AND value=?)',a.courseId,row.key,row.value);
 if((removed?.meta?.changes??removed?.changes)!==1&&await get('SELECT id FROM courses WHERE id=?',a.courseId))return false;
 // Keep the tombstone until blob cleanup succeeds, so failures can be retried.
 await deleteAssets(a.assetKeys||[]);
 await run('DELETE FROM settings WHERE `key`=? AND value=?',row.key,row.value);
 await run('DELETE FROM settings WHERE `key`=?','course-share:'+a.courseId);
 return true;
}
export async function purgeExpiredArchive(io){
 const rows=await io.all("SELECT `key`,value FROM settings WHERE `key` LIKE 'archive:%' AND CAST(JSON_UNQUOTE(JSON_EXTRACT(value,'$.purgeAt')) AS UNSIGNED)<=?",io.now??Date.now());let count=0;
 for(const row of rows)if(await purge(row,io))count++;return count;
}
export async function restoreArchivedCourse(id,user,io){
 const row=await io.get("SELECT c.owner_id,s.value FROM courses c JOIN settings s ON s.`key`=CONCAT('archive:',c.id) WHERE c.id=?",id);
 if(!row||(row.owner_id!==user.id&&user.role!=='admin'))throw error(404,'Курс в архиве не найден');
 if(JSON.parse(row.value).purgeAt<=(io.now??Date.now()))throw error(410,'Срок хранения курса в архиве истёк');
 const result=await io.run('DELETE FROM settings WHERE `key`=? AND value=? AND EXISTS(SELECT 1 FROM courses WHERE id=?)','archive:'+id,row.value,id);
 if((result?.meta?.changes??result?.changes)!==1)throw error(409,'Состояние курса изменилось');return {ok:true};
}
export async function emptyCourseArchive(user,io){
 const rows=await io.all("SELECT s.`key`,s.value FROM settings s JOIN courses c ON s.`key`=CONCAT('archive:',c.id) WHERE c.owner_id=? OR ?='admin'",user.id,user.role);let count=0;
 for(const row of rows)if(await purge(row,io))count++;return {ok:true,count};
}
