import {adaptScorm12,scorm12Interaction} from './scorm12-api.js';
import {scormDuration,scormTimestamp,scormText} from './scorm-interactions.js';
export function findScormAPI(start=window,format='scorm2004'){
 const legacy=format==='scorm12',key=legacy?'API':'API_1484_11',visited=new Set();
 const functions=legacy
  ?['LMSInitialize','LMSGetValue','LMSSetValue','LMSCommit','LMSFinish','LMSGetLastError']
  :['Initialize','GetValue','SetValue','Commit','Terminate','GetLastError'];
 function climb(node){
  for(let i=0;node&&i<50;i++){
   if(visited.has(node))return null;
   visited.add(node);
   try{
    const api=node[key];if(api&&functions.every(name=>typeof api[name]==='function'))return api;
    const next=node.parent;if(!next||next===node)break;
    node=next;
   }catch{break;}
  }
  return null;
 }
 const parentAPI=climb(start);if(parentAPI)return parentAPI;
 try{return climb(start.opener);}catch{return null;}
}
export function createScormAPI(api,{onError=()=>{},now=Date.now,format='scorm2004'}={}){
 const legacy=format==='scorm12';if(legacy)api=adaptScorm12(api);
 let supportsInteractions=true,supportsObjectives=true;
 let active=false,closed=false,started=0,failures=0;const cache=new Map(),interactions=new Map(),objectives=new Map(),comments=new Map(),sent=new Set(),pendingComments=new Map();let interactionCount=0,objectiveCount=0,commentCount=0,lastCommit=null,serial=0;const events=[],listeners=new Set();
 function trace(action,field='',value='',ok=true,code='',detail=''){const entry={sequence:++serial,time:new Date(now()).toISOString(),action,field,value:field==='cmi.suspend_data'?'['+String(value).length+' символов]':String(value),ok,code,detail};events.push(entry);if(events.length>250)events.shift();if(action==='Commit')lastCommit={time:entry.time,ok};for(const listener of listeners)try{listener();}catch{}}

 function error(action,field='',cause,operation='Error',value=''){failures++;let code='',detail='';try{code=String(api.GetLastError());detail=api.GetErrorString?.(code)||'';}catch{}const message='LMS: '+action+(field?' · '+field:'')+(code&&code!=='0'?' (код '+code+')':'')+(detail?': '+detail:'')+(cause?': '+cause.message:'');trace(operation,field,value,false,code,detail+(cause?': '+cause.message:''));onError(message);return false;}
 function read(field){if(!active)return '';try{const result=String(api.GetValue(field)??'');return String(api.GetLastError())==='0'?result:'';}catch{return '';}}
 function write(field,value){if(!active||closed)return false;try{const string=field.endsWith('.timestamp')?scormTimestamp(value):field.endsWith('.description')?scormText(value).slice(0,250).replace(/[\uD800-\uDBFF]$/,''):field.endsWith('.comment')?scormText(value).slice(0,4000).replace(/[\uD800-\uDBFF]$/,''):String(value);if(cache.get(field)===string)return true;if(String(api.SetValue(field,string)).toLowerCase()!=='true')return error('не удалось передать',field,undefined,'SetValue',string);cache.set(field,string);if(legacy&&field.endsWith('.completion_status'))cache.delete(field.replace(/completion_status$/,'success_status'));trace('SetValue',field,string);return true;}catch(e){return error('не удалось передать',field,e,'SetValue',value);}}
 function loadArray(name,map,key){const count=Math.max(0,Number(read('cmi.'+name+'._count'))||0);for(let i=Math.max(0,count-10000);i<count;i++){const id=read('cmi.'+name+'.'+i+'.'+key);if(id)map.set(id,i);}return count;}
 return {
  initialize(){if(active)return true;if(closed||!api)return false;try{if(String(api.Initialize('')).toLowerCase()!=='true')return error('не удалось открыть сессию','',undefined,'Initialize');trace('Initialize');active=true;started=now();if(legacy){
    const count=read('cmi.interactions._count');
    supportsInteractions=!!count;interactionCount=Math.max(0,Number(count)||0);
    supportsObjectives=!!read('cmi.objectives._count');
   }else{
    interactionCount=loadArray('interactions',interactions,'id');
    commentCount=loadArray('comments_from_learner',comments,'location');
   }
   if(supportsObjectives)objectiveCount=loadArray('objectives',objectives,'id');return true;}catch(e){return error('не удалось открыть сессию','',e);}},
  format,read,write,subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},diagnostics(){return {active:active&&!closed,failures,lastCommit:lastCommit?{...lastCommit}:null,values:Object.fromEntries(['cmi.completion_status','cmi.success_status','cmi.progress_measure','cmi.score.raw','cmi.score.min','cmi.score.max','cmi.score.scaled','cmi.location','cmi.exit','cmi.session_time'].map(key=>[key,['cmi.exit','cmi.session_time'].includes(key)?cache.get(key)||'':read(key)||cache.get(key)||''])),events:events.map(e=>({...e})),serial};},get active(){return active&&!closed;},get failures(){return failures;},
  commit(){if(!active||closed)return false;write('cmi.session_time',scormDuration(now()-started));try{if(String(api.Commit('')).toLowerCase()!=='true')return error('не удалось сохранить результат','',undefined,'Commit');trace('Commit');return true;}catch(e){return error('не удалось сохранить результат','',e,'Commit');}},
  terminate({review=false}={}){if(!active||closed)return true;if(!review){write('cmi.exit','suspend');this.commit();}try{const ok=String(api.Terminate('')).toLowerCase()==='true';if(!ok)return error('не удалось закрыть сессию','',undefined,'Terminate');trace('Terminate');closed=true;active=false;return true;}catch(e){return error('не удалось закрыть сессию','',e);}},
  objective(id,{description,completion='incomplete',success='unknown',score=null}={}){if(!supportsObjectives)return true;let index=objectives.get(id);if(index===undefined){index=objectiveCount;if(!write('cmi.objectives.'+index+'.id',id))return false;objectives.set(id,index);objectiveCount++;}const p='cmi.objectives.'+index+'.';let ok=write(p+'description',String(description||id).slice(0,250).replace(/[\uD800-\uDBFF]$/,''));ok=write(p+'completion_status',completion)&&ok;ok=write(p+'success_status',success)&&ok;if(score!==null)for(const [key,value]of Object.entries({min:0,max:100,raw:score,scaled:score/100}))ok=write(p+'score.'+key,value)&&ok;return ok;},
  interaction(data){if(!supportsInteractions||sent.has(data.id))return true;if(legacy)data=scorm12Interaction(data);let index=interactions.get(data.id),known=index!==undefined;if(!known){index=interactionCount;if(!write('cmi.interactions.'+index+'.id',data.id))return false;interactions.set(data.id,index);interactionCount++;}
   const p='cmi.interactions.'+index+'.';let ok=write(p+'type',data.type);ok=write(p+'description',data.description)&&ok;ok=write(p+'timestamp',data.timestamp)&&ok;ok=write(p+'weighting',1)&&ok;
   for(const [i,pattern]of data.patterns.entries())ok=write(p+'correct_responses.'+i+'.pattern',pattern)&&ok;
   ok=write(p+'learner_response',data.learnerResponse)&&ok;ok=write(p+'latency',data.latency)&&ok;
   if(supportsObjectives){
    if(!objectives.has(data.objectiveId))this.objective(data.objectiveId);
    ok=write(p+'objectives.0.id',data.objectiveId)&&ok;
   }
   // Write result only after every core field succeeded; resumed rows reuse their stable ID.
   if(ok)ok=write(p+'result',data.result);
   if(legacy){if(ok)sent.add(data.id);return ok;}
   let ci=comments.get(data.id);if(ci===undefined){ci=commentCount;comments.set(data.id,ci);commentCount++;}pendingComments.set(data.id,{index:ci,data});if(ok)sent.add(data.id);this.flushComments();return ok;
  },
  flushComments(){let ok=true;for(const [id,{index,data}]of pendingComments){const p='cmi.comments_from_learner.'+index+'.';let done=write(p+'comment',data.comment);done=write(p+'location',id)&&done;done=write(p+'timestamp',data.timestamp)&&done;if(done)pendingComments.delete(id);else ok=false;}return ok;}
 };
}
