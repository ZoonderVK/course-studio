import test from 'node:test';
import assert from 'node:assert/strict';
import {newCourse,newBlock} from '../public/core.js';
import {coursePackageEntries} from '../public/export-package.js';
import {findScormAPI,createScormAPI} from '../public/scorm-api.js';
import {createScormReporter} from '../public/scorm-reporting.js';
import {deliveryResources} from '../src/domain/package-resources.js';
import {newQuestion,correctResponse,beginAttempt,submitAnswer,nextQuestion} from '../public/assessment-model.js';
import {scormInteraction} from '../public/scorm-interactions.js';
import {encodeSuspend,decodeSuspend} from '../public/suspend-codec.js';


test('SCORM 1.2 ZIP describes a 1.2 SCO with matching schemas and player settings',async()=>{
 const course=newCourse('Курс');course.chapters[0].blocks.push(newBlock('text'));
 const files=new Map();
 for await(const entry of coursePackageEntries(course,{resources:deliveryResources,format:'scorm12'}))files.set(entry.name,entry.bytes);
 const xml=Buffer.from(files.get('imsmanifest.xml')).toString();
 assert.match(xml,/<schemaversion>1\.2<\/schemaversion>/);
 assert.match(xml,/adlcp:scormtype="sco"/);
 assert.ok(files.has('adlcp_rootv1p2.xsd'));
 assert.equal(files.has('imsss_v1p0.xsd'),false);
 assert.match(Buffer.from(files.get('course-data.js')).toString(),/"format":"scorm12"/);
});

test('SCORM 1.2 uses native API names, keeps progress before finish and submits the final result',()=>{
 const values=new Map(),lms={LMSInitialize:()=> 'true',LMSFinish:()=> 'true',LMSCommit:()=> 'true',LMSGetLastError:()=> '0',LMSGetValue:key=>values.get(key)||'',LMSSetValue:(key,value)=>{values.set(key,value);return 'true';}};
 const api=createScormAPI(findScormAPI({API:lms},'scorm12'),{format:'scorm12',now:()=>1000});
 assert.equal(api.initialize(),true);
 const course=newCourse('Курс'),reporter=createScormReporter(course,api);
 reporter.update({finished:false});assert.equal(values.get('cmi.core.lesson_status'),'incomplete');
 reporter.update({finished:true});assert.equal(values.get('cmi.core.lesson_status'),'passed');
 assert.equal(values.get('cmi.core.score.raw'),'100');
 api.terminate();assert.equal(values.get('cmi.core.session_time'),'0000:00:00.00');
 assert.equal(values.get('cmi.core.exit'),'suspend');
 assert.ok([...values.keys()].every(key=>key.startsWith('cmi.core.')));
});

function strictLegacyLms(){
 const values=new Map(),interactions=new Set(),objectives=new Set(),attempts=[];
 return {values,interactions,attempts,api:{
  LMSInitialize:()=> 'true',LMSFinish:()=> 'true',LMSCommit:()=> 'true',LMSGetLastError:()=> '0',
  LMSGetValue:key=>{
   assert.doesNotMatch(key,/^cmi\.interactions\.\d+\./);
   if(key==='cmi.interactions._count')return String(interactions.size);
   if(key==='cmi.objectives._count')return String(objectives.size);
   return values.get(key)||'';
  },
  LMSSetValue:(key,value)=>{
   attempts.push(key);
   assert.doesNotMatch(key,/learner_response|timestamp|comments_from_learner|completion_status|success_status|progress_measure|scaled|description/);
   const match=key.match(/^cmi\.(interactions|objectives)\.(\d+)\.(.*)$/);
   if(match){
    const [,group,index,field]=match,rows=group==='interactions'?interactions:objectives;
    if(field==='id'){assert.ok(+index<=rows.size);rows.add(+index);}
    else assert.ok(rows.has(+index));
    if(field==='result')assert.match(value,/^(correct|wrong)$/);
    if(field==='time')assert.match(value,/^\d{2}:\d{2}:\d{2}$/);
    if(field==='latency')assert.match(value,/^\d{4}:\d{2}:\d{2}\.\d{2}$/);
    if(field==='student_response'||field.endsWith('.pattern')){
     assert.ok(value.length<=255);
     const type=values.get(`cmi.interactions.${index}.type`);
     if(type==='choice'||type==='sequencing')assert.match(value,/^[a-z0-9](,[a-z0-9])*$/i);
     if(type==='matching')assert.match(value,/^[a-z0-9]\.[a-z0-9](,[a-z0-9]\.[a-z0-9])*$/i);
    }
   }
   values.set(key,value);return 'true';
  }
 }};
}

test('SCORM 1.2 sends seven answer types using its own names, values and delimiters',()=>{
 const lms=strictLegacyLms(),api=createScormAPI(lms.api,{format:'scorm12'});
 assert.equal(api.initialize(),true);
 const block=newBlock('check-test');
 for(const [index,type]of ['single','multiple','short-answer','ranking','matching','sorting','gaps'].entries()){
  const q=newQuestion(type);
  const answer=type==='gaps'?Object.fromEntries(q.segments.filter(s=>s.blank).map(s=>[s.id,s.id])):type==='short-answer'?q.options[0].body:correctResponse(q);
  const data=scormInteraction(block,q,answer,{run:'test',attempt:1,timestamp:'2026-01-02T10:20:30Z',latency:1234});
  assert.equal(api.interaction({...data,result:'incorrect'}),true,type);
  assert.equal(lms.values.get('cmi.interactions.'+index+'.result'),'wrong');
 }
 assert.equal(api.failures,0);
 assert.equal(lms.interactions.size,7);
});

test('SCORM 1.2 restores test reporting metadata without appending the same interaction',()=>{
 const lms=strictLegacyLms(),api=createScormAPI(lms.api,{format:'scorm12'});
 api.initialize();
 const course=newCourse('Тест'),block=newBlock('check-test'),[question]=block.content.questions;
 course.chapters[0].blocks.push(block);
 let quiz=beginAttempt(block.content,{used:0,unlocked:false,attempt:null},()=>.5);
 quiz=nextQuestion(block.content,submitAnswer(block.content,quiz,correctResponse(question)));
 const snapshot={courseId:course.id,finished:false,study:[{id:block.id,quiz}]};
 const reporter=createScormReporter(course,api);
 assert.equal(reporter.update(snapshot),true);assert.equal(lms.interactions.size,1);
 const packed=encodeSuspend(course,{snapshot,meta:reporter.metadata()},{limit:4096});
 const restored=decodeSuspend(course,packed,{limit:4096});
 const resumed=createScormAPI(lms.api,{format:'scorm12'});
 assert.equal(resumed.initialize(),true);
 const next=createScormReporter(course,resumed,{meta:restored.meta});
 assert.equal(next.update(restored.snapshot),true);
 assert.equal(lms.interactions.size,1);
 assert.equal(resumed.failures,0);
});
