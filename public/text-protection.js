const editableInput=target=>{const input=target?.closest?.('input,textarea,[contenteditable="true"]');return !!input&&!(input.tagName==='INPUT'&&['checkbox','radio','range','file','button','submit','reset','color'].includes(input.type));};
// A browser copy deterrent, not encryption or DRM. It leaves learner inputs usable.
export function protectCourseText(root,enabled=false){
 if(!enabled)return ()=>{};root.classList.add('course-copy-protected');
 const doc=root.ownerDocument||globalThis.document;
 function selectedHere(){const selection=doc.getSelection?.();if(!selection||selection.isCollapsed)return false;for(let i=0;i<selection.rangeCount;i++)try{if(selection.getRangeAt(i).intersectsNode(root))return true;}catch{}return false;}
 const stop=event=>{event.preventDefault();event.stopImmediatePropagation?.();};
 const copy=event=>{if(!root.isConnected||!root.contains(event.target)&&!selectedHere())return;try{event.clipboardData?.setData('text/plain','');}catch{}stop(event);};
 const select=event=>{if(!editableInput(event.target))stop(event);};
 const menu=event=>{if(!editableInput(event.target))stop(event);};
 const key=event=>{if(!(event.ctrlKey||event.metaKey)||event.altKey)return;const value=event.key.toLowerCase();if(['c','x'].includes(value)||value==='insert'||value==='a'&&!editableInput(event.target))stop(event);};
 root.addEventListener('selectstart',select,true);root.addEventListener('contextmenu',menu,true);root.addEventListener('keydown',key,true);doc.addEventListener('copy',copy,true);doc.addEventListener('cut',copy,true);
 return ()=>{root.classList.remove('course-copy-protected');root.removeEventListener('selectstart',select,true);root.removeEventListener('contextmenu',menu,true);root.removeEventListener('keydown',key,true);doc.removeEventListener('copy',copy,true);doc.removeEventListener('cut',copy,true);};
}
export function inheritTextProtection(panel,anchor){return protectCourseText(panel,!!anchor?.closest?.('.course-copy-protected'));}
