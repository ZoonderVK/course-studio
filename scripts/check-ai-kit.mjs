import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {aiKitVersion} from '../public/ai-kit-version.js';
import {unzipSync} from '../public/vendor/fflate.js';
import {blockRegistry,validateCourse} from '../public/core.js';
import {questionTypes} from '../public/assessment-model.js';
import {advanceTrainer,trainerResult} from '../public/trainer-model.js';
import {trainerPackageErrors} from '../public/trainer-import-model.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const json=path=>JSON.parse(read(path));
const {version}=json('package.json');
assert.equal(aiKitVersion,version);
const plugin=unzipSync(read('public/course-studio-codex-plugin.zip'));
const skill=unzipSync(read('public/course-studio-course-skill.zip'));
for(const target of ['codex','claude']){
 const manifest=JSON.parse(Buffer.from(plugin['.'+target+'-plugin/plugin.json']));
 assert.equal(manifest.version,version,target);
}
for(const [name,bytes] of Object.entries(skill))assert.deepEqual(plugin['skills/'+name],bytes,name);
function checkFile(name,path){
 const bytes=skill['course-studio-course/'+name];
 assert.ok(bytes && read(path).equals(bytes),name+' missing or stale');
}
checkFile('SKILL.md','docs/skills/course-studio-course/SKILL.md');
function checkKit(kind,prefix,exampleKey){
 const base='public/'+prefix;
 const guide=json(base+'-guide.json');
 assert.equal(guide.constructorVersion,version);
 assert.equal(guide.promptTemplate,read(base+'-prompt.txt').toString());
 assert.deepEqual(guide[exampleKey],json(base+'-example.json'));
 checkFile('references/'+prefix+'-guide.json',base+'-guide.json');
 checkFile('briefs/'+kind+'.txt',base+'-prompt.txt');
 checkFile('examples/'+kind+'.json',base+'-example.json');
 return guide;
}
const course=checkKit('course','course-studio-ai','referenceCourse');
assert.deepEqual(course.schema,json('docs/course.schema.json'));
assert.deepEqual(course.blockCatalog.map(b=>b.type),[...blockRegistry.keys()].filter(type=>!course.manualOnlyBlockTypes.includes(type)));
assert.deepEqual(course.assessments.questionCatalog.map(q=>q.type),[...questionTypes.keys()]);
assert.deepEqual(validateCourse(course.referenceCourse.course),[]);
const trainer=checkKit('trainer','course-studio-trainer-ai','example');
assert.deepEqual(trainerPackageErrors(trainer.example),[]);
assert.ok(trainer.schema.required.includes('kind'));
const content=trainer.example.course.chapters[0].blocks[0].content;
const route=trainer.routeExample;
assert.equal(route.passScore,content.passScore);
let state={cardId:content.startId,earned:[]},index=0;
for(let step=0;step<content.cards.length && !trainerResult(content,state).finished;step++){
 const card=content.cards.find(item=>item.id===state.cardId);
 state=advanceTrainer(content,state,card.type==='choice'?route.decisions[index++]:undefined);
}
const result=trainerResult(content,state);
assert.equal(index,route.decisions.length);
assert.equal(result.score,route.score);
assert.ok(result.passed);
console.log('Verified Course Studio AI kit '+version);
