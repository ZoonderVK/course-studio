import {el} from './dom.js?v=nested-lists-55';

export function deleteControl(label,action){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [key,value]of Object.entries({viewBox:'0 0 24 24',width:'15',height:'15',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,value);
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7');svg.append(path);
 return el('button',{type:'button',class:'canvas-delete',title:label,'aria-label':label,onpointerdown:event=>event.stopPropagation?.(),onclick:event=>{event.preventDefault?.();event.stopPropagation?.();action();}},svg);
}
