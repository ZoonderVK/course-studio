// Course history is independent of browser contenteditable undo stacks and DOM lifetimes.
export function createHistory({limit=100,maxBytes=30000000}={}){
 let entries=[],index=-1,lastGroup=null,lastAt=0;
 const encode=value=>JSON.stringify(value);
 return {
  reset(value){entries=[encode(value)];index=0;lastGroup=null;lastAt=0;},
  commit(value,{group=null,at=Date.now()}={}){
   const next=encode(value);if(entries[index]===next)return false;
   const merge=group&&group===lastGroup&&at-lastAt<700&&index===entries.length-1&&index>0;
   entries.splice(index+1);if(merge)entries[index]=next;else {entries.push(next);index++;}
   while(entries.length>1&&(entries.length>limit+1||entries.reduce((n,s)=>n+s.length*2,0)>maxBytes)){entries.shift();index--;}
   lastGroup=group;lastAt=at;return true;
  },
  rewrite(mutator){const next=[];let position=0;entries.forEach((raw,i)=>{const value=JSON.parse(raw);mutator(value);const rewritten=encode(value);if(next.at(-1)!==rewritten)next.push(rewritten);if(i<=index)position=next.length-1;});entries=next;index=position;lastGroup=null;},
  undo(){if(index<1)return null;lastGroup=null;return JSON.parse(entries[--index]);},
  redo(){if(index>=entries.length-1)return null;lastGroup=null;return JSON.parse(entries[++index]);},
  get canUndo(){return index>0;},get canRedo(){return index<entries.length-1;}
 };
}
export function removeBlock(chapter,id){if(chapter.kind==='final-test')return false;const index=chapter.blocks.findIndex(b=>b.id===id);if(index<0)return false;chapter.blocks.splice(index,1);return true;}
