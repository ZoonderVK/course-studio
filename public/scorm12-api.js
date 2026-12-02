const methods={
 Initialize:'LMSInitialize',Terminate:'LMSFinish',Commit:'LMSCommit',
 GetValue:'LMSGetValue',SetValue:'LMSSetValue',GetLastError:'LMSGetLastError',
 GetErrorString:'LMSGetErrorString'
};
const coreFields={
 'cmi.learner_name':'cmi.core.student_name','cmi.learner_id':'cmi.core.student_id',
 'cmi.mode':'cmi.core.lesson_mode','cmi.entry':'cmi.core.entry',
 'cmi.location':'cmi.core.lesson_location','cmi.exit':'cmi.core.exit',
 'cmi.session_time':'cmi.core.session_time'
};
const clip=(value,length)=>value.slice(0,length).replace(/[\uD800-\uDBFF]$/,'');
const statusFor=(completion,success)=>completion==='completed'
 ? success==='passed'||success==='failed'?success:'completed'
 : success==='failed'?'failed':'incomplete';

function timeInterval(seconds){
 const hundredths=Math.min(3599999999,Math.max(0,Math.round(seconds*100)));
 const hours=Math.floor(hundredths/360000);
 const minutes=Math.floor(hundredths/6000)%60;
 const rest=(hundredths%6000/100).toFixed(2);
 return String(hours).padStart(4,'0')+':'+String(minutes).padStart(2,'0')+':'+rest.padStart(5,'0');
}

export function scorm12Interaction(data){
 const shorten=value=>clip(value,255);
 if(data.type==='fill-in'){
  return {...data,learnerResponse:shorten(data.learnerResponse),
   patterns:data.patterns.map(value=>shorten(value.replace(/^\{case_matters=false\}\{order_matters=false\}/,'')))};
 }
 // 1.2 uses one character per choice or matching identifier.
 const tokens=new Map(),alphabet='abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 function convert(value){
  return value.split('[,]').map(item=>item.split('[.]').map(token=>{
   if(!tokens.has(token))tokens.set(token,alphabet[tokens.size]);
   return tokens.get(token)||'';
  }).join('.')).join(',');
 }
 const patterns=data.patterns.map(convert),learnerResponse=convert(data.learnerResponse);
 if(tokens.size>alphabet.length||learnerResponse.length>255||patterns.some(value=>value.length>255)){
  return {...data,type:'fill-in',patterns:[],learnerResponse:shorten(data.learnerResponse)};
 }
 return {...data,patterns,learnerResponse};
}

export function adaptScorm12(api){
 if(!api)return null;
 const bound=Object.fromEntries(Object.entries(methods).filter(([,name])=>typeof api[name]==='function').map(([key,name])=>[key,api[name].bind(api)]));
 const statuses=new Map();
 function fieldFor(field){
  if(field.startsWith('cmi.score.'))return field.replace('cmi.score.','cmi.core.score.');
  return coreFields[field]||field.replace(/\.learner_response$/,'.student_response').replace(/\.timestamp$/,'.time');
 }
 const statusField=field=>field.replace(/(?:completion|success)_status$/,'lesson_status').replace(/^cmi\.lesson_status$/,'cmi.core.lesson_status').replace(/^(cmi\.objectives\.\d+)\.lesson_status$/,'$1.status');
 const isStatus=field=>/\.(?:completion|success)_status$/.test(field);
 return {
  ...bound,
  GetValue(field){
   if(!isStatus(field))return bound.GetValue(fieldFor(field));
   const value=bound.GetValue(statusField(field));
   if(field.endsWith('success_status'))return ['passed','failed'].includes(value)?value:'unknown';
   return ['completed','passed','failed'].includes(value)?'completed':'incomplete';
  },
  SetValue(field,value){
   if(field==='cmi.progress_measure'||field.endsWith('.scaled')||field.endsWith('.description')||field.startsWith('cmi.comments_from_learner.'))return 'true';
   if(isStatus(field)){
    const path=statusField(field),record=statuses.get(path)||{completion:'incomplete',success:'unknown'};
    if(field.endsWith('completion_status')){record.completion=value;statuses.set(path,record);return 'true';}
    record.success=value;statuses.set(path,record);
    return bound.SetValue(path,statusFor(record.completion,record.success));
   }
   if(field==='cmi.location')value=clip(value,255);
   if(field.endsWith('.timestamp'))value=value.slice(11,19);
   if(field.endsWith('.session_time')||field.endsWith('.latency'))value=timeInterval(Number(value.slice(2,-1)));
   if(field.endsWith('.result')&&value==='incorrect')value='wrong';
   return bound.SetValue(fieldFor(field),value);
  }
 };
}
