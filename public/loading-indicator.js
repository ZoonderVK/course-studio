import {el} from './dom.js?v=nested-lists-55';
// No timers, canvas or network dependencies; the caller owns its lifetime.
export function loadingIndicator(label='Загружаем курс'){
 return el('div',{class:'course-loading-indicator',role:'status','aria-live':'polite','aria-busy':'true'},el('div',{class:'course-loading-art','aria-hidden':'true'},...[1,2,3].map(()=>el('span',{}))),el('p',{},label+'…'));
}
