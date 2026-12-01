import {el} from './dom.js?v=nested-lists-55';
import {richRun} from './rich-interactions.js?v=nested-lists-55';
import {validRichDoc} from './rich-model.js?v=nested-lists-55';
export function styleRichParagraph(node,paragraph){
 if(paragraph.type){node.setAttribute('data-rich-type',paragraph.type);node.classList.add('rich-paragraph');if(paragraph.type!=='p'&&!/^(H[123]|LI)$/.test(node.tagName)){node.setAttribute('role','heading');node.setAttribute('aria-level',paragraph.type.slice(1));}}
 if(paragraph.fontSize)node.style.fontSize=paragraph.fontSize+'px';
 node.style.textAlign=paragraph.align||'left';return node;
}
export const supportsRichLists=tag=>['div','td','th','figcaption'].includes(tag.toLowerCase());
export function richParagraphNodes(field){
 return Array.from(field.children).flatMap(node=>node.classList.contains('rich-list')?Array.from(node.children):[node]);
}
export function textElement(tag,plain,rich,path,editing=false){
 const node=el(tag,{'data-rich-path':path,style:{textAlign:'left'}});
 if(validRichDoc(rich)){
  let list=null;
  for(const p of rich){
   const kind=supportsRichLists(tag)?p.list:null;
   const inline=['h1','h2','h3','span','figcaption'].includes(tag);
   if(kind){
    if(list?.localName!==kind){
     list=el(kind,{class:'rich-list'});
     node.append(list);
    }
   }else list=null;
   const target=kind?el('li'):inline&&rich.length===1&&!p.type?node:el(inline?'span':['ul','ol'].includes(tag)?'li':p.type||'p',inline?{style:{display:'block'}}:{});
   styleRichParagraph(target,p);
   for(const run of p.runs)target.append(richRun(run,{editing}));
   if(editing&&!p.runs.some(run=>run.text))target.append(el('br'));
   if(target!==node)(list||node).append(target);
  }
 }
 else if(['h1','h2','h3','span','figcaption'].includes(tag))node.textContent=plain;else for(const text of plain.split(/\n\n+/))node.append(el('p',{},text));
 if(['h1','h2','h3'].includes(tag)&&validRichDoc(rich)&&rich.some(p=>p.type))node.setAttribute('role','presentation');
 if(editing){node.setAttribute('contenteditable','true');node.setAttribute('spellcheck','true');node.setAttribute('role','textbox');node.setAttribute('aria-label',path.endsWith('heading')||path.endsWith('title')?'Заголовок блока':'Текст блока');node.classList.add('inline-rich');}
 return node;
}

