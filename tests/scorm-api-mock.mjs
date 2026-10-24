// A strict synchronous SCORM 2004 test API. This is not a certified LMS.
export class ScormMock {
 constructor(values={}){this.values={'cmi.entry':'ab-initio','cmi.mode':'normal','cmi.credit':'credit',...values};this.calls=[];this.error='0';this.active=false;this.terminated=false;this.reject=null;this.rejectCommit=false;}
 fail(code,result='false'){this.error=String(code);return result;}
 Initialize(arg){this.calls.push(['Initialize',arg]);if(arg!=='')return this.fail(201);if(this.active)return this.fail(103);if(this.terminated)return this.fail(104);this.active=true;this.error='0';return 'true';}
 GetLastError(){return this.error;}
 GetErrorString(code){return ({'0':'No error','403':'Value not initialized','406':'Type mismatch','407':'Value out of range','408':'Dependency not established'})[code]||'SCORM error';}
 GetDiagnostic(){return this.error;}
 count(path){const child=path.replace(/\._count$/,''),suffix=child==='cmi.comments_from_learner'?'comment':child.endsWith('correct_responses')?'pattern':'id',re=new RegExp('^'+child.replaceAll('.','\\.')+'\\.(\\d+)\\.'+suffix+'$');return Object.keys(this.values).filter(k=>re.test(k)).length;}
 GetValue(path){this.calls.push(['GetValue',path]);if(!this.active||this.terminated)return this.fail(122,'');if(path==='cmi.exit'||path==='cmi.session_time')return this.fail(405,'');if(path.endsWith('._count')){this.error='0';return String(this.count(path));}if(!Object.hasOwn(this.values,path))return this.fail(403,'');this.error='0';return this.values[path];}
 SetValue(path,value){this.calls.push(['SetValue',path,value]);if(!this.active||this.terminated)return this.fail(132);if(this.reject?.(path,value))return this.fail(351);if(['cmi.entry','cmi.mode','cmi.credit','cmi.learner_id','cmi.learner_name','cmi.total_time','cmi.scaled_passing_score'].includes(path)||path.endsWith('._count'))return this.fail(404);
 const match=path.match(/^cmi\.(interactions|objectives)\.(\d+)\.(.+)$/);if(match){const [,group,index,field]=match,p='cmi.'+group+'.'+index+'.';if(field!=='id'&&!this.values[p+'id'])return this.fail(408);if(field==='id'&&+index>this.count('cmi.'+group+'._count'))return this.fail(351);if(group==='interactions'&&!['id','type','description','timestamp','weighting'].includes(field)&&!this.values[p+'type'])return this.fail(408);}
 if(/(?:completion_status)$/.test(path)&&!['completed','incomplete','not attempted','unknown'].includes(value))return this.fail(406);
 if(/(?:success_status)$/.test(path)&&!['passed','failed','unknown'].includes(value))return this.fail(406);
 if(path.endsWith('.result')&&!['correct','incorrect','neutral','unanticipated'].includes(value)&&!Number.isFinite(Number(value)))return this.fail(406);
 if(path.endsWith('.type')&&!['true-false','choice','fill-in','long-fill-in','matching','performance','sequencing','likert','numeric','other'].includes(value))return this.fail(406);
 if(/\.score\.(raw|min|max|scaled)$/.test(path)&&(!Number.isFinite(Number(value))||path.endsWith('.scaled')&&(Number(value)<-1||Number(value)>1)))return this.fail(407);
 if(path==='cmi.progress_measure'&&(!Number.isFinite(Number(value))||Number(value)<0||Number(value)>1))return this.fail(407);
 if(path==='cmi.suspend_data'&&value.length>64000||path==='cmi.location'&&value.length>1000||path.endsWith('.description')&&value.length>250||path.includes('.comments_from_learner.')&&path.endsWith('.location')&&value.length>250)return this.fail(407);
 if((path.endsWith('.latency')||path==='cmi.session_time')&&!/^PT\d+(?:\.\d{1,2})?S$/.test(value))return this.fail(406);
 // This mock covers the full date/time form emitted by our player, including
 // the SCORM limit of two fractional digits (Date.parse alone accepts three).
 if(path.endsWith('.timestamp')&&(!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,2})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?$/.test(value)||Number.isNaN(Date.parse(value))))return this.fail(406);
 if(path==='cmi.exit'&&!['','time-out','suspend','logout','normal'].includes(value))return this.fail(406);
 this.values[path]=value;this.error='0';return 'true';
 }
 Commit(arg){this.calls.push(['Commit',arg]);if(!this.active||this.terminated)return this.fail(142);if(this.rejectCommit)return this.fail(391);this.error='0';return 'true';}
 Terminate(arg){this.calls.push(['Terminate',arg]);if(!this.active||this.terminated)return this.fail(112);this.terminated=true;this.active=false;this.error='0';return 'true';}
}
