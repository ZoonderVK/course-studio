import {el} from './dom.js';
export function libraryHeading(title,description,actions=[]){return el('div',{class:'heading-row library-heading'},el('div',{class:'library-heading-copy'},el('h1',{class:'page-title'},title),el('p',{class:'subtitle'},description)),el('div',{class:'actions library-heading-actions'},...actions));}
