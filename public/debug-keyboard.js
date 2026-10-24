// Exact English uppercase sequence, held Shift. No UI registration outside the learner player.
export function createDebugSequence({now=Date.now,onMatch=()=>{}}={}){
 const sequence='VFUBZ';let buffer='',last=0,input=null;
 return event=>{
  if(event.repeat||event.isComposing||event.defaultPrevented)return;
  if(['Shift','Control','Alt','Meta','CapsLock'].includes(event.key))return;
  if(!event.shiftKey||event.ctrlKey||event.metaKey||event.altKey||!/^[A-Z]$/.test(event.key)){buffer='';input=null;return;}
  const time=now();if(time-last>5000){buffer='';input=null;}last=time;
  if(event.key!==sequence[buffer.length]){buffer='';input=null;}
  if(!buffer&&event.key==='V'){const target=event.target;if(target&&['INPUT','TEXTAREA'].includes(target.tagName)&&typeof target.selectionStart==='number')input={target,value:target.value,start:target.selectionStart,end:target.selectionEnd};}
  if(event.key===sequence[buffer.length])buffer+=event.key;
  if(buffer!==sequence)return;
  event.preventDefault();event.stopPropagation();
  if(input&&event.target===input.target){const {target,value,start,end}=input,expected=value.slice(0,start)+sequence.slice(0,-1)+value.slice(end);if(target.value===expected){target.value=value;target.setSelectionRange?.(start,end);target.dispatchEvent(new Event('input',{bubbles:true}));}}
  buffer='';input=null;onMatch();
 };
}
