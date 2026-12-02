import {hasContinueButton} from './course-buttons-model.js';
import {simulationState,simulationResult} from './simulation-model.js';
import {trainerState,trainerResult} from './trainer-model.js';
import {restoreEntryEvidence,collectEntryEvidence} from './entry-assessment.js';
import {initialStep,validStepPosition} from './steps-model.js';
import {restoreCheckState,canContinue,resultFor} from './assessment-model.js';
import {contentStamp} from './learning-state.js?v=nested-lists-55';
import {blockRegistry,supportsRequired} from './core.js?v=nested-lists-55';
// One learner session. State survives chapter navigation/device changes, but content edits reset it.
// Future interactive renderers report unit indices through options.onVisit(index).
export function createStudySession(){
 const records=new Map();
 function record(block){const key=contentStamp(block),old=records.get(block.id);if(old?.key===key){if(['check-test','final-test'].includes(block.type)&&!old.quizReady){old.quiz=restoreCheckState(block.content,old.quiz);old.quizReady=true;old.entryEvidence=restoreEntryEvidence(block.content,old.entryEvidence);}return old;}const def=blockRegistry.get(block.type),total=supportsRequired(def)?def.studyUnits(block.content):0;const next={key,total,visited:new Set(),...(['check-test','final-test'].includes(block.type)?{quiz:restoreCheckState(block.content,null),quizReady:true}:{})};records.set(block.id,next);return next;}
 return {
  snapshot(){return [...records].map(([id,r])=>({id,key:r.key,total:r.total,visited:[...r.visited],...(r.quiz?{quiz:r.quiz,entryEvidence:r.entryEvidence||{}}:{}),...(r.trainer?{trainer:r.trainer}:{}),...(r.simulation?{simulation:r.simulation}:{}),...(r.media?{media:r.media}:{}),...(Number.isInteger(r.lastVisited)?{lastVisited:r.lastVisited}:{}),...(typeof r.stepsPosition==='string'&&r.stepsPosition.length<=36?{stepsPosition:r.stepsPosition}:{})}));},
  restore(value){if(!Array.isArray(value)||value.length>2000)return;for(const r of value){if(typeof r?.id!=='string'||typeof r.key!=='string'||r.key.length>100||!Number.isInteger(r.total)||r.total<0||r.total>2000||!Array.isArray(r.visited))continue;records.set(r.id,{key:r.key,total:r.total,visited:new Set(r.visited.filter(n=>Number.isInteger(n)&&n>=0&&n<r.total)),...(r.quiz?{quiz:r.quiz,entryEvidence:r.entryEvidence||{}}:{}),...(r.trainer?{trainer:r.trainer}:{}),...(r.simulation?{simulation:r.simulation}:{}),...(r.media&&['time','frontier','rate'].every(k=>Number.isFinite(r.media[k])&&r.media[k]>=0&&r.media[k]<=604800)?{media:r.media}:{}),...(Number.isInteger(r.lastVisited)&&r.lastVisited>=0&&r.lastVisited<r.total?{lastVisited:r.lastVisited}:{}),...(typeof r.stepsPosition==='string'&&r.stepsPosition.length<=36?{stepsPosition:r.stepsPosition}:{})});}},
  status(block){const r=record(block);if(block.type==='software-simulation'){const complete=simulationResult(block.content,r.simulation).passed||r.visited.has(0);return {total:1,visited:new Set(complete?[0]:[]),complete};}if(block.type==='dialogue-trainer'){const complete=trainerResult(block.content,r.trainer).passed||r.visited.has(0);return {total:1,visited:new Set(complete?[0]:[]),complete};}if(['check-test','final-test'].includes(block.type))return {total:1,visited:new Set(canContinue(block.content,r.quiz)?[0]:[]),complete:canContinue(block.content,r.quiz)};return {total:r.total,visited:new Set(r.visited),complete:r.visited.size>=r.total};},
  visit(block,index){const r=record(block);if(Number.isInteger(index)&&index>=0&&index<r.total){r.visited.add(index);r.lastVisited=index;}return this.status(block);},
  simulation(block){return simulationState(block.content,record(block).simulation);},
  setSimulation(block,value){record(block).simulation=simulationState(block.content,value);},
  trainer(block){return trainerState(block.content,record(block).trainer);},
  setTrainer(block,value){record(block).trainer=trainerState(block.content,value);},
  lastVisited(block){return record(block).lastVisited;},
  media(block){return record(block).media||{};},
  setMedia(block,value){const next={time:Math.round(Math.max(0,Math.min(604800,value.time||0))*10)/10,frontier:Math.round(Math.max(0,Math.min(604800,value.frontier||0))*10)/10,rate:Number.isFinite(value.rate)?Math.max(.5,Math.min(2,value.rate)):1},r=record(block);if(JSON.stringify(r.media)===JSON.stringify(next))return false;r.media=next;return true;},
  stepsPosition(block){const r=record(block);return validStepPosition(block.content,r.stepsPosition)?r.stepsPosition:initialStep(block.content);},
  setStepsPosition(block,value){if(validStepPosition(block.content,value))record(block).stepsPosition=value;},
  assessmentResult(block){const state=record(block).quiz,result=resultFor(block.content,state?.attempt);return {attempts:state?.used||0,result,passed:!!result?.passed};},
  quiz(block){return record(block).quiz;},
  entryEvidence(block){const r=record(block);r.entryEvidence=collectEntryEvidence(block.content,r.quiz,r.entryEvidence);return structuredClone(r.entryEvidence);},
  setQuiz(block,value){const r=record(block);r.quiz=value;r.entryEvidence=collectEntryEvidence(block.content,value,r.entryEvidence);},
  isRequired(block){if(block.type==='button')return hasContinueButton(block.content);return ['check-test','final-test'].includes(block.type)||block.required===true&&supportsRequired(blockRegistry.get(block.type));}
 };
}
export const STUDY_OPEN_DELAY=350;
export const STUDY_REVEAL_DELAY=650;
