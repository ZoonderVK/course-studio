import {learnerStorage} from './learner-storage.js?v=nested-lists-55';
import {createCoursePlayer} from './course-player.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
const root=document.querySelector('#course-view'),token=root?.dataset.shareToken||location.pathname.match(/\/view\/([a-f0-9]{64})$/)?.[1];
if(root){
 document.documentElement.classList.add('course-view-open');
 if(!token)root.replaceChildren(el('p',{class:'shared-course-loading'},'Ссылка на курс недействительна.'));
 else fetch('/api/public/'+token,{credentials:'omit',cache:'no-store'}).then(async response=>{const value=await response.json();if(!response.ok)throw Error(value.error||'Курс недоступен');document.title=value.course.title+' — Course Studio';const storage=learnerStorage(token),player=createCoursePlayer(value.course,{snapshot:storage.read(),onChange:(_,snapshot)=>storage.save(snapshot)});root.replaceChildren(player.element);root.className='shared-course-shell';addEventListener('pagehide',()=>player.destroy(),{once:true});}).catch(error=>root.replaceChildren(el('section',{class:'shared-course-error'},el('h1',{},'Курс недоступен'),el('p',{},error.message))));
}
