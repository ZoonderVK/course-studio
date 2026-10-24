import {el} from './dom.js?v=nested-lists-55';
import {richRun} from './rich-interactions.js?v=nested-lists-55';
import {validRichDoc} from './rich-model.js?v=nested-lists-55';
export function textElement(tag,plain,rich,path,editing=false){
 const node=el(tag,{'data-rich-path':path,style:{textAlign:'left'}});
 if(validRichDoc(rich)){rich.forEach((p,index)=>{const inline=['h1','h2','h3','span','figcaption'].includes(tag),target=inline&&rich.length===1?node:el(inline?'span':['ul','ol'].includes(tag)?'li':'p',{style:{...(inline?{display:'block'}:{}),textAlign:p.align||'left'}});target.style.textAlign=p.align||'left';for(const run of p.runs)target.append(richRun(run,{editing}));if(target!==node)node.append(target);});}
 else if(['h1','h2','h3','span','figcaption'].includes(tag))node.textContent=plain;else for(const text of plain.split(/\n\n+/))node.append(el('p',{},text));
 if(editing){node.setAttribute('contenteditable','true');node.setAttribute('spellcheck','true');node.setAttribute('role','textbox');node.setAttribute('aria-label',path.endsWith('heading')||path.endsWith('title')?'Заголовок блока':'Текст блока');node.classList.add('inline-rich');}
 return node;
}

