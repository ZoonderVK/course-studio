import {removeDialog} from '../public/dom.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {applyTheme} from '../public/renderer.js?v=nested-lists-55';
import {readFileSync} from 'node:fs';
import {newCourse,addCourseChapter} from '../public/core.js';
import {contentStamp} from '../public/learning-state.js?v=nested-lists-55';
import {encodeSuspend,decodeSuspend} from '../public/suspend-codec.js';
import {createScormAPI} from '../public/scorm-api.js';
import {createScormReporter} from '../public/scorm-reporting.js';
import {ScormMock} from './scorm-api-mock.mjs';

const launch=readFileSync(new URL('../public/package-launch.js',import.meta.url),'utf8').replace(/\r\n/g,'\n').replace(/^import .*;\n/gm,'');
const flush=async()=>{for(let i=0;i<6;i++)await Promise.resolve();};
async function fixture({policy='ask',mode='normal',entry='ab-initio',saved=true,stale=false}={}){
 const course=newCourse();addCourseChapter(course,{title:'Вторая'});addCourseChapter(course,{title:'Итог'});
 const stamp=contentStamp(course.chapters.map(ch=>({id:ch.id,blocks:ch.blocks.map(b=>({id:b.id,content:b.content,required:b.required}))}))),snapshot={version:1,courseId:course.id,stamp:stale?'older':stamp,current:2,completed:course.chapters.slice(0,2).map(ch=>ch.id),seen:[],finished:false,study:[],position:{top:31,offset:226}},raw=saved?encodeSuspend(course,{snapshot,meta:{run:'saved-attempt'},savedAt:1}):'';
 const api=new ScormMock({'cmi.entry':entry,'cmi.mode':mode,'cmi.suspend_data':raw}),dialogs=[],players=[],notice={dataset:{},textContent:''},host={style:{setProperty(){}},replaceChildren(){}},listeners={};
 function el(tag,attrs={},...children){const n={tag,attrs,children:children.flat().filter(Boolean),listeners:{},append(...items){this.children.push(...items);},addEventListener(type,fn){this.listeners[type]=fn;},showModal(){this.open=true;},close(){this.open=false;this.listeners.close?.();},remove(){}};return n;}
 const context={crypto,console,Date,JSON,Promise,createScormAPI,findScormAPI:()=>api,createScormReporter,encodeSuspend,decodeSuspend,contentStamp,el,removeDialog,applyTheme,loadingIndicator:label=>el('div',{},label),document:{querySelector:s=>s==='#course-root'?host:notice,body:{append:d=>dialogs.push(d)},addEventListener:(type,fn)=>listeners[type]=fn},setTimeout(){return 1;},clearTimeout(){},setInterval(){return 1;},clearInterval(){},localStorage:{getItem(){throw Error('SCORM must not use cross-assignment browser storage');},setItem(){throw Error('SCORM must not use cross-assignment browser storage');}},createCoursePlayer(c,options){players.push(options);return {element:{},snapshot:()=>options.snapshot||{...snapshot,current:0,completed:[]}};}};
 context.window={API_1484_11:api,COURSE_STUDIO_PACKAGE:{course,settings:{format:'scorm2004',identifier:'test',resume:policy,completionRule:'finish',successRule:'finish-pass'}},addEventListener:(type,fn)=>listeners[type]=fn};context.window.parent=context.window;
 vm.runInNewContext(launch,context);await flush();return {course,api,dialogs,players,notice,raw};
}
function choose(dialog,label){for(const n of dialog.children){if(n.tag==='button'&&n.children.includes(label)){n.attrs.onclick();return;}for(const b of n.children||[])if(b.tag==='button'&&b.children.includes(label)){b.attrs.onclick();return;}}throw Error('Missing choice: '+label);}

test('ask preserves LMS snapshot with ab-initio until user chooses, then restores chapter and completed material',async()=>{
 const f=await fixture();assert.equal(f.dialogs.length,1);assert.equal(f.dialogs[0].open,true);assert.equal(f.players.length,0);assert.equal(f.api.values['cmi.suspend_data'],f.raw);assert.equal(f.api.calls.filter(c=>c[0]==='SetValue').length,0);
 choose(f.dialogs[0],'Продолжить');await flush();assert.equal(f.players.length,1);assert.equal(f.players[0].snapshot.current,2);assert.equal(f.players[0].snapshot.completed.length,2);assert.equal(decodeSuspend(f.course,f.api.values['cmi.suspend_data']).snapshot.current,2);
});
test('explicit start-over and always-restart create fresh progress; automatic resume keeps the LMS assignment state',async()=>{
 const ask=await fixture();choose(ask.dialogs[0],'Начать сначала');await flush();assert.equal(ask.players[0].snapshot,undefined);
 const restart=await fixture({policy:'restart'});assert.equal(restart.dialogs.length,0);assert.equal(restart.players[0].snapshot,undefined);
 for(const entry of ['ab-initio','resume','']){const f=await fixture({policy:'resume',entry});assert.equal(f.dialogs.length,0);assert.equal(f.players[0].snapshot.current,2);}
});
test('empty or stale state never offers resume; LMS review restores without overwriting results',async()=>{
 for(const options of [{saved:false},{stale:true}]){const f=await fixture(options);assert.equal(f.dialogs.length,0);assert.equal(f.players[0].snapshot,undefined);}
 const f=await fixture({policy:'restart',mode:'review'});assert.equal(f.dialogs.length,0);assert.equal(f.players[0].snapshot.current,2);assert.equal(f.api.calls.filter(c=>c[0]==='SetValue').length,0);assert.equal(f.api.values['cmi.suspend_data'],f.raw);
});

test('SCORM debug controls persist manual results in suspend_data and remain disabled in LMS review',async()=>{
 const f=await fixture({saved:false}),debug=f.players[0].debugTransport;assert.equal(debug.inspect().writable,true);assert.equal(debug.sendStatus('passed'),true);assert.equal(f.api.values['cmi.success_status'],'passed');assert.equal(f.api.values['cmi.completion_status'],'incomplete');assert.equal(decodeSuspend(f.course,f.api.values['cmi.suspend_data']).meta.debugOverride.success,'passed');assert.equal(debug.sendStatus('completed'),true);assert.equal(f.api.values['cmi.completion_status'],'completed');assert.equal(f.api.values['cmi.success_status'],'passed');assert.equal(debug.inspect().lastCommit.ok,true);f.api.rejectCommit=true;assert.equal(debug.sendStatus('passed'),false);assert.equal(debug.inspect().lastCommit.ok,false);
 const review=await fixture({mode:'review'}),control=review.players[0].debugTransport,count=review.api.calls.filter(c=>c[0]==='SetValue').length;assert.equal(control.inspect().writable,false);assert.equal(control.sendStatus('passed'),false);assert.equal(review.api.calls.filter(c=>c[0]==='SetValue').length,count);
});
