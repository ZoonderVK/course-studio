import {variableMatches} from './course-variables-model.js';

const excluded='script,style,textarea,input,option,[contenteditable="true"]';
const boundary='[data-rich-path],p,li,h1,h2,h3,h4,h5,h6,figcaption,td,th,div,button,summary';

export function renderCourseVariables(root,resolve,substituted){
 if(!root.textContent?.includes('{{'))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let nodes=[],group=null;
 function apply(){
  if(!nodes.length)return;
  let offset=0;
  const spans=nodes.map(node=>{const from=offset;offset+=node.length;return {node,from,to:offset};});
  const text=nodes.map(node=>node.data).join('');
  for(const match of variableMatches(text).reverse()){
   const value=resolve(match.token);
   if(value===match.token)continue;
   let first=true;
   for(const {node,from,to}of spans){
    if(to<=match.from||from>=match.to)continue;
    const start=Math.max(0,match.from-from),end=Math.min(to,match.to)-from;
    node.replaceData(start,end-start,first?value:'');
    substituted.add(node);first=false;
   }
  }
  nodes=[];
 }
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const parent=node.parentElement,next=parent.closest(boundary)||root;
  if(group!==next||substituted.has(node)||parent.closest(excluded))apply();
  group=next;
  if(!substituted.has(node)&&!parent.closest(excluded))nodes.push(node);
 }
 apply();
}
