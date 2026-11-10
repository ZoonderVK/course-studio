import {randomUUID} from 'node:crypto';
import {validateCourse,remapCourseMedia} from '../../public/core.js';
import {remapSimulationReferences} from '../../public/simulation-model.js';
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
