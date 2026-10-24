import {el} from './dom.js?v=nested-lists-55';
import {entrySummary} from './entry-assessment.js';
export function entryOutcome(course,block,study,{progress,onComplete,index=0}={}){
 if(!course)return el('p',{class:'check-hint'},'Результат входного тестирования учитывается при прохождении курса.');
 const summary=entrySummary(course,block,study),all=progress?progress.allCompleted():summary.all,remaining=course.chapters.filter((ch,i)=>progress?!progress.isCompleted(i):!summary.credited.some(c=>c.id===ch.id)),box=el('section',{class:'entry-outcome',role:'status','aria-label':'Зачёт материала курса'});
 box.append(el('h3',{},all?'Материал курса полностью засчитан':summary.credited.length?'Часть материала засчитана':'Продолжите изучение курса'),el('p',{},all?(summary.all?'Курс пройден, так как вы полностью завершили входное тестирование и подтвердили знание материала. Нажмите «Завершить курс». Засчитанный материал можно посмотреть в любое время.':'Все главы пройдены или засчитаны по входному тестированию. Нажмите «Завершить курс».'):summary.credited.length?`Часть материала засчитана как пройденная. Для завершения курса изучите оставшиеся главы: ${remaining.length}.`:'По ответам в этой попытке новые главы не засчитаны. Продолжите изучать материал курса.'));
 if(summary.credited.length)box.append(el('p',{class:'entry-outcome-count'},`Зачтено этим тестом: ${summary.credited.length} из ${summary.total}`),el('ul',{},...summary.credited.map(ch=>el('li',{},(ch.kind==='final-test'?'⊙ ':'✓ ')+ch.title))));
 if(course.navigation?.showMenu)box.append(el('p',{class:'inline-help'},'Засчитанный материал и оставшиеся главы отмечены в меню курса.'));
 if(all&&onComplete){const button=el('button',{type:'button',class:'check-button is-primary chapter-finish',onclick:onComplete},progress?.finished?'Курс пройден ✓':'Завершить курс');button.disabled=!!progress?.finished;box.append(button);}return box;
}
