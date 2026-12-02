import {randomUUID} from 'node:crypto';
import {courseMediaEntries,newBlock,newCourse,validateCourse,remapCourseMedia} from '../../public/core.js';
import {remapSimulationReferences} from '../../public/simulation-model.js';
import {courseAccess,saveCourse} from './store.js';

const dialogueLinkKey=(courseId,blockId)=>'trainer-link:'+courseId+':'+blockId;
const httpError=(status,message)=>Object.assign(Error(message),{status});
export function prepareEmbeddedDialogue(target,block,assetMetadata=new Map(target.assets.map(a=>[a.id,a]))){
 const course=newCourse(block.content.title);
 course.kind='dialogue-trainer';
 const trainer=newBlock('dialogue-trainer');
 // Scene and answer identities also belong to the embedded snapshot's playback state.
 trainer.content=structuredClone(block.content);
 course.chapters[0].blocks=[trainer];
 const assetIds=new Map();
 for(const {holder,key}of courseMediaEntries(course)){
  if(!holder[key].startsWith('asset:'))continue;
  const targetId=holder[key].slice(6);
  if(!assetIds.has(targetId)){
   const meta=assetMetadata.get(targetId);
   if(!meta)throw httpError(422,'Материал диалога отсутствует в библиотеке курса');
   const id=randomUUID();
   assetIds.set(targetId,id);course.assets.push({...meta,id});
  }
  holder[key]='asset:'+assetIds.get(targetId);
 }
 block.trainerSource={id:course.id,revision:1};
 const link={sourceId:course.id,targetId:target.id,blockId:block.id,assets:Object.fromEntries([...assetIds].map(([targetId,sourceId])=>[sourceId,targetId]))};
 return {course,link};
}

// Called inside the target course's transaction. Media bytes are shared by the media store.
export async function insertEmbeddedDialogue(db,{course,link},{ownerId,authorId,at,addAsset,findAsset}){
 await db.run('INSERT INTO courses VALUES(?,?,?,?,?)',course.id,ownerId,1,JSON.stringify(course),at);
 await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',course.id,1,JSON.stringify(course),authorId,at);
 for(const [id,targetAssetId]of Object.entries(link.assets)){
  const asset=await findAsset(targetAssetId);
  if(!asset)throw httpError(409,'Файл диалога отсутствует в библиотеке курса');
  await addAsset(asset,id,course.id);
 }
 await db.run('INSERT INTO settings(`key`,value) VALUES(?,?)',dialogueLinkKey(link.targetId,link.blockId),JSON.stringify(link));
}

export async function openEmbeddedDialogue(db,{targetId,blockId,revision,user,addAsset}){
 const row=await courseAccess(db,targetId,user);
 if(!row?.canEdit)throw httpError(403,'Нет доступа к редактированию курса');
 const target=JSON.parse(row.document),block=target.chapters.flatMap(ch=>ch.blocks).find(b=>b.id===blockId);
 if((target.kind||'course')!=='course'||block?.type!=='dialogue-trainer')throw httpError(404,'Диалоговый тренажёр не найден в курсе');
 const existing=await db.get('SELECT value FROM settings WHERE `key`=?',dialogueLinkKey(targetId,blockId));
 if(existing){
  const {sourceId}=JSON.parse(existing.value),source=await courseAccess(db,sourceId,user);
  if(!source?.canEdit)throw httpError(403,'Тренажёр в архиве или у вас нет доступа к его редактированию');
  return {id:sourceId,created:false};
 }
 if(row.revision!==revision)throw httpError(409,'Курс изменился. Обновите его и повторите попытку.');
 const prepared=prepareEmbeddedDialogue(target,block);
 const saved=await saveCourse(db,row,target,revision,user.id,async()=>{
  await insertEmbeddedDialogue(db,prepared,{ownerId:row.owner_id,authorId:user.id,at:new Date().toISOString(),addAsset,
   findAsset:id=>db.get('SELECT * FROM assets WHERE id=? AND course_id=?',id,targetId)});
  if(!row.canManage)await db.run('INSERT INTO members VALUES(?,?,?)',prepared.course.id,user.id,'editor');
 });
 if(!saved)throw httpError(409,'Курс изменился. Обновите его и повторите попытку.');
 return {id:prepared.course.id,created:true};
}
// Retain each embedded simulation's own identities when its source is updated.
export function simulationLinkEntities(source,target){const map={};source.slides.forEach((s,i)=>{const t=target.slides[i];if(!t)return;map[s.id]=t.id;s.elements.forEach((e,j)=>{if(t.elements[j])map[e.id]=t.elements[j].id;});});return map;}
function linkedSimulationContent(content,link){const copy=structuredClone(content),old=link.entities||{},ids=new Map();for(const s of copy.slides)for(const value of [s,...s.elements]){const sourceId=value.id;value.id=old[sourceId]||randomUUID();ids.set(sourceId,value.id);}remapSimulationReferences({chapters:[{blocks:[{type:'software-simulation',content:copy}]}]},ids);link.entities=Object.fromEntries(ids);return copy;}
// Run inside the source save transaction. Link creation is permission checked by the attach route;
// user-supplied JSON metadata never establishes a trusted subscription.
export async function syncTrainerLinks(db,source,revision,authorId,{addAsset,quota}){
 const type=source.kind==='software-simulation'?'software-simulation':'dialogue-trainer',prefix=type==='software-simulation'?'simulation-link:':'trainer-link:';
 const links=(await db.all("SELECT `key`,value FROM settings WHERE `key` LIKE ? AND JSON_UNQUOTE(JSON_EXTRACT(value,'$.sourceId'))=?",prefix+'%',source.id)),sourceContent=source.chapters[0].blocks[0].content;
 const targets=new Map();for(const row of links){const link=JSON.parse(row.value);if(!targets.has(link.targetId))targets.set(link.targetId,[]);targets.get(link.targetId).push({key:row.key,link});}
 for(const [targetId,subscriptions]of targets){const row=(await db.get("SELECT * FROM courses WHERE id=? AND NOT EXISTS(SELECT 1 FROM settings WHERE `key`=CONCAT('archive:',courses.id)) FOR UPDATE",targetId));if(!row)continue;const doc=JSON.parse(row.document);let changed=false;
 for(const {key,link}of subscriptions){const block=doc.chapters.flatMap(ch=>ch.blocks).find(b=>b.id===link.blockId&&b.type===type);if(!block){(await db.run('DELETE FROM settings WHERE `key`=?',key));continue;}
 const map=new Map(Object.entries(link.assets||{}));for(const meta of source.assets){let dest=map.get(meta.id);if(!dest||!(await db.get('SELECT 1 FROM assets WHERE id=? AND course_id=?',dest,targetId))){dest=randomUUID();map.set(meta.id,dest);const a=(await db.get('SELECT * FROM assets WHERE id=? AND course_id=?',meta.id,source.id));if(!a)throw Object.assign(Error('Не найден материал тренажёра'),{status:409});await addAsset(a,dest,targetId);}if(!doc.assets.some(a=>a.id===dest))doc.assets.push({...meta,id:dest});}
 await quota(targetId,0);block.content=type==='software-simulation'?linkedSimulationContent(sourceContent,link):structuredClone(sourceContent);remapCourseMedia({chapters:[{blocks:[block]}]},map);block.trainerSource={id:source.id,revision};link.assets=Object.fromEntries(map);(await db.run('UPDATE settings SET value=? WHERE `key`=?',JSON.stringify(link),key));changed=true;
 }
 if(!changed)continue;const errors=validateCourse(doc);if(errors.length)throw Object.assign(Error('Связанный курс нельзя обновить: '+errors[0].message),{status:422});const next=row.revision+1,at=new Date().toISOString();(await db.run('UPDATE courses SET document=?,revision=?,updated_at=? WHERE id=?',JSON.stringify(doc),next,at,targetId));(await db.run('INSERT INTO revisions VALUES(?,?,?,?,?)',targetId,next,JSON.stringify(doc),authorId,at));
 }
}

// Duplicated chapters/blocks can subscribe only through an existing, trusted link
// in this target. Merely supplying source IDs in imported JSON grants no access.
export async function inheritTrainerLinks(db,doc){
 for(const [type,prefix]of [['dialogue-trainer','trainer-link:'],['software-simulation','simulation-link:']]){
  const known=(await db.all("SELECT value FROM settings WHERE `key` LIKE ?",prefix+doc.id+':%')).map(r=>JSON.parse(r.value));
  for(const block of doc.chapters.flatMap(ch=>ch.blocks)){if(block.type!==type||!block.trainerSource)continue;const key=prefix+doc.id+':'+block.id;if(await db.get('SELECT 1 FROM settings WHERE `key`=?',key))continue;const parent=known.find(l=>l.sourceId===block.trainerSource.id);if(!parent)continue;const inherited={...parent,blockId:block.id};if(type==='software-simulation'){const original=doc.chapters.flatMap(ch=>ch.blocks).find(b=>b.id===parent.blockId&&b.type===type);if(!original)continue;const replacements=simulationLinkEntities(original.content,block.content);inherited.entities=Object.fromEntries(Object.entries(parent.entities||{}).map(([source,target])=>[source,replacements[target]||randomUUID()]));}await db.run('INSERT INTO settings(`key`,value) VALUES(?,?)',key,JSON.stringify(inherited));}
 }
}
