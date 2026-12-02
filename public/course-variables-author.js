import {textEntries,resolveTextEntry,replaceRichRange} from './course-search-model.js';
import {richPlainText} from './rich-model.js';
import {validCourseVariables,variableKey,variableMatches,variableToken} from './course-variables-model.js';

export function courseVariableReferenceIndex(course){
 const index=new Map();
 for(const entry of textEntries(course)){
  if(entry.kind!=='text'||entry.path.at(-1)==='filename')continue;
  const matches=new Map();
  for(const match of variableMatches(entry.text)){
   if(!matches.has(match.key))matches.set(match.key,[]);
   matches.get(match.key).push(match);
  }
  for(const [key,occurrences]of matches){
   if(!index.has(key))index.set(key,[]);
   index.get(key).push({entry,matches:occurrences});
  }
 }
 return index;
}

export function courseVariableUses(course,name){
 return courseVariableReferenceIndex(course).get(variableKey(name))||[];
}

export function changeCourseVariable(course,next,previous){
 const variables=[...(course.variables||[])];
 const index=previous?variables.indexOf(previous):-1;
 if(previous&&index<0)throw Error('Переменная уже была изменена. Откройте её снова.');
 if(previous)variables[index]=next;else variables.push(next);
 if(!validCourseVariables(variables))throw Error('Проверьте имя и значение переменной. Имена должны быть уникальными, включая встроенные.');
 if(previous&&previous.name!==next.name)renameReferences(course,courseVariableUses(course,previous.name),next.name);
 course.variables=variables;
}

function renameReferences(course,uses,name){
 const token=variableToken(name);
 for(const {entry,matches}of uses){
  const {holder,key}=resolveTextEntry(course,entry);
  if(entry.rich){
   let rich=entry.rich;
   for(const {from,to}of [...matches].reverse())rich=replaceRichRange(rich,from,to,token);
   holder.rich[key]=rich;holder[key]=richPlainText(rich);
  }else{
   let text=holder[key];
   for(const {from,to}of [...matches].reverse())text=text.slice(0,from)+token+text.slice(to);
   holder[key]=text;
  }
 }
}

export function transferChapterVariables(source,target,chapter){
 if(!source.variables?.length)return;
 const fragment={title:'',description:'',chapters:[chapter]},uses=courseVariableReferenceIndex(fragment);
 const variables=[...(target.variables||[])],byName=new Map(variables.map(item=>[variableKey(item.name),item]));
 const incoming=source.variables.filter(item=>uses.has(variableKey(item.name)));
 // Preserve original names for every variable that can be copied without a conflict.
 const reserved=new Set([...byName.keys(),...incoming.map(item=>variableKey(item.name))]);
 for(const item of incoming){
  const key=variableKey(item.name),existing=byName.get(key);
  if(!existing){variables.push({...item});continue;}
  if(existing.type===item.type&&existing.value===item.value&&existing.currency===item.currency)continue;
  let index=2,name;
  do{
   const suffix=' '+index++;
   name=item.name.slice(0,64-suffix.length).trimEnd()+suffix;
  }while(reserved.has(variableKey(name)));
  reserved.add(variableKey(name));
  renameReferences(fragment,uses.get(key),name);
  variables.push({...item,name});
 }
 if(incoming.length)target.variables=variables;
}
