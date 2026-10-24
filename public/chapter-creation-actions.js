import {el} from './dom.js?v=nested-lists-55';
import {canAddCourseChapter} from './core.js?v=nested-lists-55';
export function chapterCreationActions(course,{onChapter,onFinalTest,icon}){
 const box=el('div',{class:'chapter-creation-actions'}),full=!canAddCourseChapter(course),add=el('button',{type:'button',class:'add-chapter',onclick:()=>{if(canAddCourseChapter(course))onChapter();}},course.mode==='single'?'+ Добавить лонгрид':'+ Добавить главу'),test=el('button',{type:'button',class:'add-chapter add-final-test',onclick:()=>{if(canAddCourseChapter(course))onFinalTest();}},icon('exam'),'Добавить итоговый тест');
 add.disabled=test.disabled=full;box.append(add,test);if(course.mode==='single')box.append(el('p',{class:'inline-help'},full?'В этом формате доступен один лонгрид или один итоговый тест. Для замены удалите текущий материал.':'Выберите один лонгрид или один итоговый тест. Формат курса останется прежним.'));return box;
}
