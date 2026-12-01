import {textEntries} from './course-search-model.js';
import {nonbreakingRichSpaces,richPlainText,validRichDoc} from './rich-model.js';

export function applyCourseNonbreakingSpaces(course){
 let fields=0;
 textEntries(course,{visitTypography(holder,key,kind,path){
  if(kind==='gaps'){
   // Evaluate across segment boundaries while retaining IDs and answer text.
   const runs=holder.segments.map(segment=>({text:segment.text,marks:{}}));
   const [next]=nonbreakingRichSpaces([{runs}]);
   let changed=false;
   for(const [index,segment] of holder.segments.entries()){
    if(segment.blank||next.runs[index].text===segment.text)continue;
    segment.text=next.runs[index].text;
    changed=true;
   }
   if(changed)fields++;
   return;
  }
  // Gap distractors participate in exact text comparisons during grading.
  if(path.includes('distractors'))return;
  const rich=holder.rich?.[key];
  if(validRichDoc(rich)){
   const next=nonbreakingRichSpaces(rich),plain=richPlainText(next);
   if(plain===richPlainText(rich))return;
   holder.rich[key]=next;
   holder[key]=plain;
  }else{
   const text=holder[key];
   if(typeof text!=='string'||!/[ \t]/.test(text))return;
   const [next]=nonbreakingRichSpaces([{runs:[{text,marks:{}}]}]);
   if(next.runs[0].text===text)return;
   holder[key]=next.runs[0].text;
  }
  fields++;
 }});
 return fields;
}
