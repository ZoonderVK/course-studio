export const variableTypes={text:'Текст',number:'Число',currency:'Сумма',percent:'Процент',date:'Дата'};
export const variableGroups={custom:'Пользовательские',course:'Из курса',device:'С устройства',lms:'Из LMS'};
export const maxCourseVariables=200;
export const builtinVariables=Object.freeze([
 {name:'CourseTitle',label:'Название курса',source:'course'},
 {name:'ChapterTitle',label:'Название главы',source:'course'},
 {name:'ChapterNumber',label:'Номер главы',source:'course'},
 {name:'CurrentDate',label:'Текущая дата',source:'device'},
 {name:'CurrentTime',label:'Текущее время',source:'device'},
 {name:'CurrentDateTime',label:'Дата и время',source:'device'},
 {name:'LearnerName',label:'Имя обучающегося',source:'lms'},
 {name:'LearnerId',label:'Идентификатор обучающегося',source:'lms'}
]);

export const normalizeVariableName=name=>name.normalize('NFC').trim().replace(/\s+/gu,' ');
export const variableKey=name=>normalizeVariableName(name).toLowerCase();
export const variableToken=name=>'{{'+name+'}}';
const validName=name=>typeof name==='string'&&name===normalizeVariableName(name)&&/^[\p{L}_][\p{L}\p{M}\p{N}_. -]{0,63}$/u.test(name);
const reservedNames=new Set(builtinVariables.map(v=>variableKey(v.name)));

export function validCourseVariables(variables){
 if(!Array.isArray(variables)||variables.length>maxCourseVariables)return false;
 const names=new Set(reservedNames);
 for(const item of variables){
  if(!item||!validName(item.name)||!Object.hasOwn(variableTypes,item.type)||names.has(variableKey(item.name)))return false;
  const {name,type,value,currency}=item;
  if(Object.keys(item).some(key=>!['name','type','value',...(type==='currency'?['currency']:[])].includes(key)))return false;
  if(type==='text'&&(typeof value!=='string'||value.length>4000))return false;
  if(type==='date'){
   if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
   const date=new Date(value+'T00:00:00Z');
   if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)return false;
  }
  if(['number','percent','currency'].includes(type)&&(!Number.isFinite(value)||Math.abs(value)>1e12))return false;
  if(type==='currency'&&(typeof currency!=='string'||!(/^[A-Z]{3}$/).test(currency)))return false;
  names.add(variableKey(name));
 }
 return true;
}

export function variableMatches(text){
 return [...text.matchAll(/\{\{([^{}\r\n]{1,82})\}\}/gu)].flatMap(match=>{
  const name=normalizeVariableName(match[1]);
  return validName(name)?[{from:match.index,to:match.index+match[0].length,key:variableKey(name),token:match[0]}]:[];
 });
}

export function formatVariable(variable,locale){
 const {type,value,currency}=variable;
 if(type==='text')return value;
 if(type==='date')return new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value+'T00:00:00Z'));
 if(type==='currency')return new Intl.NumberFormat(locale,{style:'currency',currency}).format(value);
 if(type==='percent')return new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:8}).format(value/100);
 return new Intl.NumberFormat(locale,{maximumFractionDigits:8}).format(value);
}

export function variableLocale(course){
 try{return Intl.getCanonicalLocales(course.exportSettings?.language||'ru')[0]||'ru';}
 catch{return 'ru';}
}

export function courseVariableValues(course,chapterIndex,{learnerName='',learnerId='',now=new Date()}={}){
 const locale=variableLocale(course);
 const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium'}).format(now);
 const time=new Intl.DateTimeFormat(locale,{timeStyle:'short'}).format(now);
 const baseline={
  CourseTitle:course.title,ChapterTitle:course.chapters[chapterIndex]?.title||'',ChapterNumber:String(chapterIndex+1),
  CurrentDate:date,CurrentTime:time,CurrentDateTime:new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short'}).format(now),
  LearnerName:learnerName,LearnerId:learnerId
 };
 return new Map([
  ...Object.entries(baseline).map(([name,value])=>[variableKey(name),String(value??'')]),
  ...(course.variables||[]).map(item=>[variableKey(item.name),formatVariable(item,locale)])
 ]);
}

export function courseVariableResolver(course,index,context){
 const values=courseVariableValues(course,index,context);
 return text=>{
  if(!text.includes('{{'))return text;
  const matches=variableMatches(text);
  let result='',offset=0;
  for(const match of matches){
   result+=text.slice(offset,match.from)+(values.get(match.key)??match.token);
   offset=match.to;
  }
  return result+text.slice(offset);
 };
}
