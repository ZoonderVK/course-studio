import {finalResults} from './final-assessment.js';
import {entryCredits} from './entry-assessment.js';
import {courseNavigation} from './core.js?v=nested-lists-55';
export function contentStamp(value){let hash=2166136261;const text=JSON.stringify(value);for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}return (hash>>>0).toString(36)+':'+text.length;}
export function createCourseProgress(course,snapshot,study){
 const stamp=contentStamp(course.chapters.map(ch=>({id:ch.id,blocks:ch.blocks.map(b=>({id:b.id,content:b.content,required:b.required}))}))),valid=snapshot?.version===1&&snapshot.courseId===course.id&&snapshot.stamp===stamp;
 const completed=new Set(),seen=new Set();let current=0,credits=entryCredits(course,study),finished=false,debugAccess=valid&&snapshot.debugAccess===true;
 if(valid){for(const ch of course.chapters){if(snapshot.completed?.includes(ch.id))completed.add(ch.id);for(const block of ch.blocks)if(snapshot.seen?.includes(block.id))seen.add(block.id);}current=Math.max(0,Math.min(course.chapters.length-1,Number.isInteger(snapshot.current)?snapshot.current:0));}
 const done=index=>completed.has(course.chapters[index]?.id)||credits.has(course.chapters[index]?.id);
 const allDone=()=>course.chapters.every((_,i)=>done(i));
 const allowed=index=>index>=0&&index<course.chapters.length&&(debugAccess||credits.has(course.chapters[index].id)||courseNavigation(course).mode!=='sequential'||index===0||course.chapters.slice(0,index).every((_,i)=>done(i)));
 const ready=(index,session)=>allowed(index)&&(debugAccess||credits.has(course.chapters[index].id)||!session||!course.chapters[index].blocks.some(b=>session.isRequired(b)&&!session.status(b).complete));
 if(!allowed(current))current=0;finished=valid&&snapshot.finished===true&&allDone();
 return {
  get accessUnlocked(){return debugAccess;},unlockAll(){debugAccess=true;},get current(){return current;},get finished(){return finished;},canOpen:allowed,
  syncCredits(session){credits=entryCredits(course,session);if(!allDone())finished=false;},
  isCredited:index=>credits.has(course.chapters[index]?.id),creditSources:index=>credits.get(course.chapters[index]?.id)||[],
  allCompleted:allDone,
  canFinish(index,session){return ready(index,session)&&(debugAccess||course.chapters.every((_,i)=>i===index||done(i)));},
  finish(index,session){if(!this.canFinish(index,session))return false;if(debugAccess)for(const ch of course.chapters)completed.add(ch.id);completed.add(course.chapters[index].id);finished=true;return true;},
  open(index){if(!allowed(index))return false;current=index;return true;},
  complete(index,session){if(!ready(index,session))return false;if(!credits.has(course.chapters[index].id))completed.add(course.chapters[index].id);return true;},
  isCompleted:done,
  see(blockId){if(course.chapters.some(ch=>ch.blocks.some(b=>b.id===blockId)))seen.add(blockId);},
  fraction(index,session){const ch=course.chapters[index];if(done(index))return 1;if(!ch.blocks.length)return 0;return ch.blocks.reduce((sum,b)=>sum+(session?.isRequired(b)?(()=>{const s=session.status(b);return s.total?s.visited.size/s.total:1;})():seen.has(b.id)?1:0),0)/ch.blocks.length;},
  snapshot(session){if(session)this.syncCredits(session);return {version:1,courseId:course.id,stamp,current,...(debugAccess?{debugAccess:true}:{}),completed:[...completed],seen:[...seen],finished,credits:[...credits].map(([chapterId,sources])=>({chapterId,sources})),...(session?{study:session.snapshot(),assessments:finalResults(course,session)}: {})};}
 };
}
