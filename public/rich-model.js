export function safeRichLink(value){if(typeof value!=='string'||value.length>4096)return false;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password;}catch{return false;}}
const richLists=['ol','ul'];
const boolMarks=['bold','italic','underline','strike'];
export function validRichDoc(doc){
 if(!Array.isArray(doc)||doc.length>1000)return false;let count=0,length=0;
 for(const p of doc){if(!p||!Array.isArray(p.runs)||(p.list!==undefined&&!richLists.includes(p.list))||(p.type!==undefined&&!['p','h1','h2','h3'].includes(p.type))||(p.fontSize!==undefined&&(!Number.isInteger(p.fontSize)||p.fontSize<12||p.fontSize>96))||(p.align!==undefined&&!['left','center','right','justify'].includes(p.align)))return false;for(const r of p.runs){
  if(!r||typeof r.text!=='string'||!r.marks||typeof r.marks!=='object'||Array.isArray(r.marks))return false;
  count++;length+=r.text.length;
  for(const [k,v]of Object.entries(r.marks))if(boolMarks.includes(k)?typeof v!=='boolean':['color','highlight'].includes(k)?!/^#[0-9a-f]{6}$/i.test(v):k==='vertical'?!['sub','sup'].includes(v):k==='spoiler'?!(v===true||v===false||typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)):k==='link'?!safeRichLink(v):k==='note'?!(typeof v==='string'&&v.trim().length>0&&v.length<=5000):true)return false;
 }}return count<=10000&&length<=100000;
}
export function validRichFields(value,allowed){return value===undefined||(value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([k,v])=>allowed.includes(k)&&validRichDoc(v)));}
export function richPlainText(doc){return doc.map(p=>p.runs.map(r=>r.text).join('')).join('\n\n');}
export function colorHex(value){
 if(typeof value!=='string')return null;value=value.trim().toLowerCase();if(/^#[0-9a-f]{6}$/.test(value))return value;
 if(/^#[0-9a-f]{3}$/.test(value))return '#'+[...value.slice(1)].map(x=>x+x).join('');
 const m=value.match(/^rgb\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)\s*\)$/);return m&&m.slice(1).every(x=>Number(x)<=255)?'#'+m.slice(1).map(x=>Number(x).toString(16).padStart(2,'0')).join(''):null;
}
export function readRichDOM(root,{positions}={}){
 const out=[];let runs=[],align=root.style?.textAlign||'left',type=null,fontSize=null,list=null;
 const flush=()=>{out.push({runs,...(align!=='left'?{align}:{}),...(type?{type}:{}),...(fontSize?{fontSize}:{}),...(list?{list}:{})});runs=[];type=null;fontSize=null;list=null;};
 const walk=(node,marks={},inheritedAlign=root.style?.textAlign||'left',inheritedType=root.getAttribute?.('data-rich-type')||null,inheritedSize=/^\d+px$/.test(root.style?.fontSize||'')?parseInt(root.style.fontSize,10):null,inheritedList=null)=>{
  if(positions?.has(node)){positions.set(node,out.reduce((n,p)=>n+p.runs.reduce((m,r)=>m+r.text.length,0)+2,0)+runs.reduce((n,r)=>n+r.text.length,0));return;}
  if(node.nodeType===3){if(!runs.length){align=inheritedAlign;type=inheritedType;fontSize=inheritedSize;list=inheritedList;}const text=node.nodeValue||'';if(text)runs.push({text,marks:{...marks}});return;}
  if(node.nodeType!==1)return;const tag=node.tagName.toUpperCase();if(['SCRIPT','STYLE','IFRAME','OBJECT','SVG','IMG'].includes(tag))return;
  if(tag==='BR'){
   // An editor keeps a trailing placeholder break in an empty list item.
   if(inheritedList){
    if(node.nextSibling)runs.push({text:'\n',marks:{...marks}});
   }else flush();
   return;
  }
  if(tag==='UL'||tag==='OL'){
   if(runs.length)flush();
   for(const child of node.childNodes)walk(child,marks,inheritedAlign,inheritedType,inheritedSize,tag.toLowerCase());
   return;
  }
  const s=node.style||{},block=['P','DIV','LI','H1','H2','H3','BLOCKQUOTE'].includes(tag)||s.display==='block';if(block&&runs.length)flush();const nextAlign=['left','center','right','justify'].includes(s.textAlign)?s.textAlign:inheritedAlign;const kind=node.getAttribute('data-rich-type'),nextType=['p','h1','h2','h3'].includes(kind)?kind:/^H[123]$/.test(tag)?tag.toLowerCase():inheritedType,size=/^\d+px$/.test(s.fontSize||'')?parseInt(s.fontSize,10):null,nextSize=size>=12&&size<=96?size:inheritedSize;if(!runs.length){align=nextAlign;type=nextType;fontSize=nextSize;list=inheritedList;}const m={...marks};
  if(['B','STRONG'].includes(tag)||s.fontWeight==='bold'||Number(s.fontWeight)>=600)m.bold=true;
  if(['I','EM'].includes(tag)||s.fontStyle==='italic')m.italic=true;
  const decoration=s.textDecorationLine||s.textDecoration||'';if(tag==='U'||decoration.includes('underline'))m.underline=true;
  if(['S','STRIKE','DEL'].includes(tag)||decoration.includes('line-through'))m.strike=true;
  if(tag==='SUB'||tag==='SUP')m.vertical=tag.toLowerCase();if(s.verticalAlign==='sub')m.vertical='sub';if(s.verticalAlign==='super')m.vertical='sup';if(s.verticalAlign==='baseline')delete m.vertical;
  if(s.fontWeight==='normal'||s.fontWeight==='400')delete m.bold;if(s.fontStyle==='normal')delete m.italic;if(decoration==='none'){delete m.underline;delete m.strike;}
  const link=node.getAttribute('href'),note=node.getAttribute('data-rich-note'),spoiler=node.getAttribute('data-rich-spoiler');
  if(tag==='A'&&safeRichLink(link))m.link=link;if(note&&note.length<=5000)m.note=note;if(spoiler==='true')m.spoiler=true;else if(spoiler&&/^[a-f0-9-]{36}$/.test(spoiler))m.spoiler=spoiler;
  const color=colorHex(s.color||node.getAttribute('color')||''),highlight=colorHex(s.backgroundColor||'');if(color)m.color=color;if(highlight)m.highlight=highlight;
  const first=out.length;
  for(const child of node.childNodes)walk(child,m,nextAlign,nextType,nextSize,inheritedList);
  if(block){
   if(runs.length||out.length===first)flush();
   align=inheritedAlign;
  }
 };
 for(const child of root.childNodes)walk(child);if(runs.length||!out.length)flush();
 while(out.length>1&&!out.at(-1).runs.length&&!out.at(-1).list)out.pop();return out;
}

export function applyRichMark(doc,from,to,key,value){
 if(!validRichDoc(doc)||!['link','note','spoiler','clear'].includes(key)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<=from||to>richPlainText(doc).length)throw Error('Выделите текст в одном поле');
 if(value!==null&&!validRichDoc([{runs:[{text:'x',marks:{[key]:value}}]}]))throw Error('Проверьте значение форматирования');
 if(key==='spoiler'&&value===true)value=crypto.randomUUID();
 let position=0;return doc.map((paragraph,index)=>{
  const runs=[];for(const run of paragraph.runs){const start=position,end=start+run.text.length,cutA=Math.max(start,from),cutB=Math.min(end,to);position=end;
   if(cutA>=cutB){runs.push(structuredClone(run));continue;}
   if(start<cutA)runs.push({text:run.text.slice(0,cutA-start),marks:{...run.marks}});
   const marks=key==='clear'?{}:{...run.marks};if(value===null)delete marks[key];else{marks[key]=value;if(key==='link')delete marks.note;if(key==='note')delete marks.link;}
   runs.push({text:run.text.slice(cutA-start,cutB-start),marks});if(cutB<end)runs.push({text:run.text.slice(cutB-start),marks:{...run.marks}});
  }if(index<doc.length-1)position+=2;return {...paragraph,runs};
 });
}
export function readRichSelection(root,range,{allowCollapsed=false}={}){
 if(!range||(!allowCollapsed&&range.collapsed)||!root.contains(range.startContainer)||!root.contains(range.endContainer))throw Error('Сначала выделите текст');
 const start=document.createElement('span'),end=document.createElement('span'),positions=new Map([[start,null],[end,null]]),startRange=range.cloneRange(),endRange=range.cloneRange();
 try{endRange.collapse(false);endRange.insertNode(end);startRange.collapse(true);startRange.insertNode(start);const doc=readRichDOM(root,{positions}),length=richPlainText(doc).length;return {doc,from:Math.min(length,positions.get(start)??0),to:Math.min(length,positions.get(end)??length)};}
 finally{start.remove();end.remove();}
}

export function selectedRichRuns(doc,from,to){let offset=0;const selected=[];doc.forEach((p,index)=>{for(const run of p.runs){const start=offset;offset+=run.text.length;if(offset>from&&start<to)selected.push(run);}if(index<doc.length-1)offset+=2;});return selected;}

export function alignRichParagraphs(doc,from,to,align){
 if(!validRichDoc(doc)||!['left','center','right','justify'].includes(align))throw Error('Проверьте выравнивание');
 let offset=0;return doc.map((p,index)=>{const start=offset,end=start+p.runs.reduce((n,r)=>n+r.text.length,0);offset=end+(index<doc.length-1?2:0);const selected=from===to?from>=start&&from<=end:from<end&&to>start;return {...structuredClone(p),...(selected?{align}:{})};});
}
// Deliberate command, not automatic rewriting: preserve author punctuation,
// line breaks, URLs, all rich marks, and one character per replaced space.
export function nonbreakingRichSpaces(doc,from=0,to=richPlainText(doc).length){
 const short='а|и|но|да|в|во|к|ко|с|со|о|об|обо|у|на|не|ни|от|до|из|за|по|без|для|над|под|при|про|через';
 const rule=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+short+')[ \t]+(?=[\\p{L}\\p{N}«„“"(])','giu');
 let offset=0;return doc.map((p,index)=>{const text=p.runs.map(r=>r.text).join(''),replace=new Set();
  for(const m of text.matchAll(rule)){const spaces=m[0].match(/[ \t]+$/)[0];for(let j=m.index+m[0].length-spaces.length;j<m.index+m[0].length;j++)replace.add(j);}
  for(const pattern of [/[А-ЯЁA-Z]\.[ \t]+(?=[А-ЯЁA-Z])/gu,/\d[ \t]+(?=(?:₽|%|кг|г|мг|км|см|мм|м|л|мл|руб\.|мин|сек)(?=$|[^\p{L}]))/gu])for(const m of text.matchAll(pattern))for(let j=m.index+1;j<m.index+m[0].length;j++)if(/[ \t]/.test(text[j]))replace.add(j);
  let local=0;const runs=p.runs.map(r=>{let value='';for(const ch of r.text){const at=offset+local;value+=replace.has(local)&&at>=from&&at<to?'\u00a0':ch;local+=ch.length;}return {...structuredClone(r),text:value};});offset+=text.length+(index<doc.length-1?2:0);return {...structuredClone(p),runs};
 });
}

// Paragraph formatting is additive; plain text and character marks are unchanged.
function paragraphRange(doc,from,to){
 if(!validRichDoc(doc)||!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<from||to>richPlainText(doc).length)throw Error('Выберите абзац в одном поле');
 let offset=0;return doc.map((p,index)=>{const start=offset,end=start+p.runs.reduce((n,r)=>n+r.text.length,0);offset=end+(index<doc.length-1?2:0);return {index,start,end,selected:from===to?from>=start&&from<=end:from<end&&to>start||start===end&&from<=start&&to>start};});
}
export function formatRichParagraphs(doc,from,to,format){
 if(Object.entries(format).some(([k,v])=>k==='type'?!['p','h1','h2','h3'].includes(v):k==='fontSize'?v!==null&&(!Number.isInteger(v)||v<12||v>96):true))throw Error('Проверьте формат абзаца');
 const selected=new Set(paragraphRange(doc,from,to).filter(p=>p.selected).map(p=>p.index));
 return doc.map((p,index)=>{const next=structuredClone(p);if(selected.has(index))for(const [key,value]of Object.entries(format)){if(value===null)delete next[key];else next[key]=value;}return next;});
}
export function toggleRichList(doc,from,to,list){
 if(!richLists.includes(list))throw Error('Выберите тип списка');
 const selected=new Set(paragraphRange(doc,from,to).filter(p=>p.selected).map(p=>p.index));
 const remove=[...selected].every(index=>doc[index].list===list);
 return doc.map((paragraph,index)=>{
  const next=structuredClone(paragraph);
  if(selected.has(index)){
   if(remove)delete next.list;
   else next.list=list;
  }
  return next;
 });
}
export function moveRichParagraphs(doc,from,to,direction){
 if(![-1,1].includes(direction))throw Error('Проверьте направление');const ranges=paragraphRange(doc,from,to),selected=ranges.filter(p=>p.selected),next=structuredClone(doc);
 if(!selected.length)return {doc:next,from,to};const first=selected[0].index,last=selected.at(-1).index;
 if(first+direction<0||last+direction>=doc.length)return {doc:next,from,to};
 const delta=direction<0?-(ranges[first-1].end-ranges[first-1].start+2):ranges[last+1].end-ranges[last+1].start+2;
 if(direction<0){const previous=next.splice(first-1,1)[0];next.splice(last,0,previous);}else{const following=next.splice(last+1,1)[0];next.splice(first,0,following);}
 return {doc:next,from:from+delta,to:to+delta};
}

// Explicit, undoable upgrade of a legacy text block; never runs during import/open.
export function unifyTextContent(content){
 const next=structuredClone(content);if(!next.heading)return next;
 const paragraphs=(key)=>validRichDoc(next.rich?.[key])?structuredClone(next.rich[key]):String(next[key]||'').split('\n\n').map(text=>({runs:[{text,marks:{}}]}));
 const body=[...paragraphs('heading').map(p=>({...p,type:p.type||'h2'})),...paragraphs('body')];
 next.heading='';next.body=richPlainText(body);next.rich={...next.rich,body};delete next.rich.heading;return next;
}
