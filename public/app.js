import {removeDialog} from './dom.js?v=nested-lists-55';
import {openHintAuthor} from './course-hint-author.js';
import {variableLibrary} from './course-variables-library.js';
import {changeCourseVariable,courseVariableUses} from './course-variables-author.js';
import {variableTypes,normalizeVariableName,maxCourseVariables} from './course-variables-model.js';
import {maxCourseButtons,newCourseButton} from './course-buttons-model.js';
import {courseButtonsEditor} from './course-buttons-author.js';
import {applyCourseNonbreakingSpaces} from './course-typography.js';
import {libraryHeading,readLibrarySort,writeLibrarySort} from './library-layout.js';
import {archiveLibraryBrowser} from './archive-library.js';
import {recordingDialog} from './simulation-recording.js';
import {cloneSimulationContent} from './simulation-model.js';
import {simulationEditor} from './simulation-author.js';
import {renderSimulation} from './simulation-player.js';
import {manageTagDialog} from './course-tag-manager.js';
import {unifyTextContent} from './rich-model.js?v=nested-lists-55';
import {loadingIndicator} from './loading-indicator.js';
import {trainerIcon} from './trainer-icon.js';
import {trainerLibraryBrowser} from './trainer-library.js';
import {openTrainerStockPicker} from './trainer-stock-picker.js';
import {importTrainerStock} from './trainer-stock.js';
import {trainerEditor} from './trainer-author.js';
import {renderTrainer} from './trainer-player.js';
import {addDemoToTrainer} from './trainer-demo.js';
import {configureLimits} from './client-config.js';
import {openSourceImport} from './source-import-dialog.js?v=ai-kit-version';
import {restoreSource} from './source-import.js?v=nested-lists-55';
import {parseEmbedInput,embedReferrers} from './embed-model.js';
import {courseSearchPage,openSearchTextEditor} from './course-search.js?v=nested-lists-55';
import {replaceEntryMatch,resolveTextEntry,textMatches} from './course-search-model.js';
import {courseLibraryBrowser} from './course-library.js';
import {tagKey,mergeTags,readLibraryView,writeLibraryView} from './course-tags.js';
import {tagBadges,createTagDialog,courseTagDialog} from './course-tags-ui.js';
import {openMobilePanel,closeMobilePanel,mobilePanelKind,mobilePanelScroll} from './mobile-panels.js';
import {deliveryDownloadDialog} from './delivery-download.js';
import {courseExportPage} from './export-page.js';
import {chapterCreationActions} from './chapter-creation-actions.js';
import {courseCardArt} from './course-card-art.js';
import {chapterRail} from './chapter-rail.js';
import {chapterCopyDialog} from './chapter-copy-dialog.js';
import {accordionArrowPicker} from './accordion-arrow-picker.js';
import {dialogueSettings} from './dialogue-author.js';
import {stepsEditor} from './steps-author.js?v=nested-lists-55';
import {courseTestSettings} from './assessment-settings.js?v=nested-lists-55';
import {workbookPayload} from './workbook-download.js';
import {synchronizeQuestions,linkedSourceStamp} from './final-assessment.js';
import {testLibraryPage} from './test-library.js?v=nested-lists-55';
import {findCourseTest,updateCourseTest,removeCourseTest} from './test-library-model.js?v=nested-lists-55';
import {openTestEditor} from './test-editor-dialog.js?v=nested-lists-55';
import {customizeQuestionFeedback} from './assessment-authoring.js';
import {checkTestEditor} from './check-editor.js?v=nested-lists-55';
import {newTableContent,insertTableAxis,deleteTableAxis,validTable} from './table-model.js';
import {fileBadge,renderVideo} from './video-block.js?v=nested-lists-55';
import {surfaceColor,blockAppearance,applyPageBackground} from './design.js?v=nested-lists-55';
import {catalogIcon,filterBlockGroups} from './studio-icons.js';
import {workshopArt,noteInsertion,paintInsertions,showLibraryLoading,librarySkeleton,rememberEntities,noteNewEntities,readEditorTabs,updateEditorTabs} from './studio-motion.js';
import {deleteControl} from './author-controls.js?v=nested-lists-55';
import {renderStartupError} from './startup-error.js?v=nested-lists-55';
import {appendCarouselSlide} from './media-blocks.js?v=nested-lists-55';
import {uploadPhotos,photoUploadCapacity} from './photo-upload.js?v=nested-lists-55';
import {captureViewport,restoreViewport} from './scroll-state.js?v=nested-lists-55';
import {createCoursePlayer} from './course-player.js?v=nested-lists-55';
import {courseImage,courseImageAccept,openLightbox} from './media-viewer.js?v=nested-lists-55';
import {createStudySession} from './study.js?v=nested-lists-55';
import {createHistory,removeBlock} from './history.js?v=nested-lists-55';
import {attachInlineEditor} from './inline-editor.js?v=nested-lists-55';
import {readSidebarPreference,writeSidebarPreference,reorderChapter,bindChapterDrag} from './editor-ui.js?v=nested-lists-55';
import {sessionTransport} from './session.js';
import {syncCourseViewport} from './course-viewport.js';
import {setCourseMode,canAddCourseChapter,addCourseChapter,removeCourseChapter,addFinalTest,newCourse,newBlock,themes,fonts,courseNavigation,sameTheme,uid,validateCourse,blockRegistry,coverLayouts,coverImageFits,newAccordionPart,partKinds,supportsRequired,contentTarget,courseMediaEntries,mediaUsage,replaceMedia,removeCourseAsset,ensureAccordionIds,duplicateAccordionItem,duplicateAccordionPart,calloutPresets,calloutIcons,setCalloutPreset,imageLayouts,listIcons,listIconLabels,newListItem,applyListItemStyle,dividerPresets,animatedDividerPresets,photoShares,groupedBlocks,insertBlockBefore,newFlipCard,duplicateFlipCard,designDefaults,texturePresets,duplicateChapter,newHotspot,hotspotIcons} from './core.js?v=nested-lists-55';
import {el,applyTheme,renderBlock,renderChapter,renderCover,renderDivider,dividerColor,waveMask,textElement} from './renderer.js?v=nested-lists-55';
const app=document.querySelector('#app');
let preferenceStorage;try{preferenceStorage=globalThis.localStorage;}catch{}
const state={sidebarCollapsed:readSidebarPreference(preferenceStorage),user:null,csrf:null,session:null,page:'library',courses:[],record:null,tab:'structure',chapterId:null,blockId:null,dirty:false,saving:false,conflict:false,error:null,saveTimer:null,savePromise:null,canvasTimer:null};
const paths={tag:'M20 13l-7 7L3 10V3h7z M7 7h.01',list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',send:'m22 2-7 20-4-9-9-4 20-7z M22 2 11 13',image:'M3 3h18v18H3z M3 16l5-5 4 4 3-3 6 6 M16 7h.01',panel:'M3 4h18v16H3z M9 4v16 M14 9l3 3-3 3',grip:'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',plus:'M12 5v14M5 12h14',arrow:'M5 12h14M13 6l6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',chevron:'M9 5l7 7-7 7',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',close:'m6 6 12 12M6 18 18 6',search:'M21 21l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M15 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',download:'M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4',upload:'M12 16V4m-5 5 5-5 5 5M5 17v4h14v-4',play:'m9 5 12 7-12 7z',save:'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2ZM7 3v6h10V3M7 21v-8h10v8',history:'M3 11a9 9 0 1 1 2.6 7M3 4v7h7M12 7v5l3 2',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',copy:'M9 9h12v12H9z M5 15H3V3h12v2',edit:'m16 3 5 5-12 12-6 1 1-6z',logout:'M9 3H3v18h6M10 12h11m-5-5 5 5-5 5',book:'M4 3h12a3 3 0 0 1 3 3v15H6a3 3 0 0 1 0-6h13M6 3v12',check:'m5 12 4 4L19 6',settings:'M4 7h16M4 17h16M8 4v6M16 14v6',desktop:'M3 3h18v14H3z M8 21h8M12 17v4',mobile:'M7 2h10v20H7z M11 18h2'};
function icon(name){if(name==='simulation')return catalogIcon('software-simulation');if(name==='dialogue')return trainerIcon();if(name==='exam'){const svg=catalogIcon('check-test');svg.setAttribute('class','studio-icon exam-symbol');return svg;}const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('class','studio-icon');s.setAttribute('width','18');s.setAttribute('height','18');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.7');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',paths[name]||paths.book);s.append(p);return s;}
const button=(label,action,kind='',ico)=>el('button',{class:'button '+kind,type:'button',onclick:action},ico?icon(ico):null,label);
const ib=(name,title,action,disabled=false,label)=>{
 const reveal=label!==undefined||['plus','copy','trash','edit','send','download'].includes(name);
 return el('button',{class:'icon-button'+(reveal?' studio-action-transform':''),type:'button',...(reveal?{}:{title}),'aria-label':title,onclick:action,...(disabled?{disabled:''}:{})},icon(name),reveal?el('span',{class:'studio-action-label','aria-hidden':'true'},label??title):null);
};
const date=v=>new Date(v).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const course=()=>state.record?.course;
const chapter=()=>course()?.chapters.find(c=>c.id===state.chapterId)||course()?.chapters[0];
const selected=()=>chapter()?.blocks.find(b=>b.id===state.blockId);
const editable=()=>state.record?.canEdit;
const draftKey=id=>`course-studio:draft:${state.user.id}:${id}`;
let toastTimer,inlineEditor,changeGroup=null;
const history=createHistory();
function toast(message){const t=document.querySelector('#toast');t.textContent=message;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),4500);}
async function api(path,{method='GET',body,raw,headers={}}={}){
  const r=await sessionTransport.fetch('/api'+path,{method,credentials:'same-origin',headers:{...(body?{'Content-Type':'application/json'}:{}),...(state.csrf?{'X-CSRF-Token':state.csrf}:{}),...headers},body:raw??(body?JSON.stringify(body):undefined)});
  const value=await r.json();if(value.limits)configureLimits(value.limits);if(r.ok&&value.sessionToken)sessionTransport.setToken(value.sessionToken);if(!r.ok){const e=new Error(value.error||'Ошибка запроса');e.status=r.status;e.details=value.details;if(r.status===401&&state.user)toast('Сессия завершилась. Скачайте локальные правки перед повторным входом.');throw e;}return value;
}
function report(e){toast(e.message);console.error(e.message);}
function field(label,value,onChange,{type='text',min,max,step,placeholder,multiline=false,code=false,disabled=false,maxLength}={}){
  const input=el(multiline?'textarea':'input',{class:'input'+(code?' code-input':''),...(multiline?{}:{type}),...(min!==undefined?{min}:{}),...(max!==undefined?{max}:{}),...(step!==undefined?{step}:{}),placeholder,...(maxLength!==undefined?{maxlength:maxLength}:{}),...(disabled?{disabled:''}:{})});input.value=value??'';
  const group=uid();input.addEventListener('input',()=>{if(type==='number'&&(input.value.trim()===''||!input.validity.valid))return;changeGroup=group;try{onChange(type==='number'?Number(input.value):input.value);}finally{changeGroup=null;}});return el('label',{class:'field'},el('span',{},label),input);
}
function selectField(label,value,options,onChange){const s=el('select',{class:'input','aria-label':label},...options.map(([v,l])=>el('option',{value:v},l)));s.value=value;s.addEventListener('change',()=>onChange(s.value,s));return el('label',{class:'field'},el('span',{},label),s);}
function dialog(title,content,footer=[],wide=false){
  const d=el('dialog',{class:'dialog'+(wide?' preview-dialog':''),'aria-label':title});d.append(el('div',{class:'dialog-header'},el('h2',{},title),ib('close','Закрыть',()=>d.close())),el('div',{class:'dialog-content'},content));
  if(footer.length)d.append(el('div',{class:'dialog-footer'},footer));d.addEventListener('close',()=>removeDialog(d));document.body.append(d);d.showModal();return d;
}
function formDialog(title,build,submit,label='Сохранить'){
  const form=el('form',{}),error=el('p',{class:'dialog-error offscreen'});const get=build(form);form.append(error);
  let d;const submitButton=button(label,()=>form.requestSubmit(),'primary');d=dialog(title,form,[button('Отмена',()=>d.close()),submitButton]);
  form.addEventListener('submit',async e=>{e.preventDefault();submitButton.disabled=true;error.classList.add('offscreen');try{await submit(get());d.close();}catch(err){error.textContent=err.message+(err.details?'\n'+err.details.slice(0,5).map(x=>`${x.path}: ${x.message}`).join('\n'):'');error.classList.remove('offscreen');}finally{submitButton.disabled=false;}});return d;
}
function brand(){return el('div',{class:'brand'},el('div',{class:'brand-mark'},'c'),el('div',{},'Course Studio'));}
function persistDraft(){try{localStorage.setItem(draftKey(course().id),JSON.stringify({course:course(),revision:state.record.revision,at:Date.now()}));}catch{toast('Не удалось сохранить резервную копию в браузере. Сохраните курс или скачайте JSON.');}}
function markChanged(group=changeGroup,recordHistory=true,editedBlockId=state.blockId){if(!editable())return;synchronizeQuestions(course(),recordHistory?editedBlockId:undefined);if(recordHistory)history.commit(course(),{group});updateHistoryButtons();state.dirty=true;state.error=null;persistDraft();updateSaveStatus();clearTimeout(state.saveTimer);if(!state.conflict)state.saveTimer=setTimeout(()=>save(),1400);}
function updateHistoryButtons(){for(const node of document.querySelectorAll('[data-history]'))node.disabled=!editable()||!(node.dataset.history==='undo'?history.canUndo:history.canRedo);}
let hintAuthor=null;
function applyHistory(direction){
 if(!editable())return;const active=document.activeElement,courseField=active?.dataset.courseField,chapterField=active?.dataset.chapterField,richPath=active?.dataset.richPath,contentKey=active?.dataset.contentKey,scroll=document.querySelector('#canvas')?.scrollTop||0,blockId=active?.closest('[data-block-id]')?.dataset.blockId||state.blockId;
 const next=history[direction]();if(!next)return;
 state.record.course=next;if(!next.chapters.some(ch=>ch.id===state.chapterId))state.chapterId=next.chapters[0]?.id||null;
 if(!selected())state.blockId=null;markChanged(null,false);render();hintAuthor?.refresh();
 queueMicrotask(()=>{const canvas=document.querySelector('#canvas');if(canvas)canvas.scrollTop=scroll;
 const focusRoot=hintAuthor?.element.open?hintAuthor.element:document;
 const target=courseField?[...document.querySelectorAll('[data-course-field]')].find(n=>n.dataset.courseField===courseField):chapterField?[...document.querySelectorAll('[data-chapter-field]')].find(n=>n.dataset.chapterField===chapterField):richPath?[...focusRoot.querySelectorAll('[data-rich-path]')].find(n=>n.dataset.richPath===richPath&&n.closest('[data-block-id]')?.dataset.blockId===blockId):contentKey?[...document.querySelectorAll('[data-content-key]')].find(n=>n.dataset.contentKey===contentKey):null;
 if(target){target.focus({preventScroll:true});if(richPath||chapterField||courseField){const range=document.createRange();range.selectNodeContents(target);range.collapse(false);const selection=document.getSelection();selection.removeAllRanges();selection.addRange(range);}else if(['text','search','tel','url','password'].includes(target.type)||target.tagName==='TEXTAREA')target.setSelectionRange?.(target.value.length,target.value.length);}
 });
}
function historyControls(){return el('div',{class:'actions history-controls'},...['undo','redo'].map((action,i)=>el('button',{class:'icon-button',type:'button','data-history':action,title:i?'Повторить (Ctrl+Shift+Z)':'Отменить (Ctrl+Z)','aria-label':i?'Повторить изменение':'Отменить изменение',onpointerdown:e=>e.preventDefault(),onclick:()=>applyHistory(action)},i?'↷':'↶')));}
document.addEventListener('keydown',event=>{if(state.page!=='editor'||!editable()||document.querySelector('dialog[open]')||event.isComposing||!(event.ctrlKey||event.metaKey)||event.altKey)return;const key=event.code==='KeyZ'?'z':event.code==='KeyY'?'y':event.key.toLowerCase();if(key==='z'||key==='y'){event.preventDefault();applyHistory(key==='y'||event.shiftKey?'redo':'undo');}});
function updateSaveStatus(){const s=document.querySelector('.save-status');if(s){s.textContent=state.conflict?'Конфликт версий':state.error?'Ошибка сохранения':state.saving?'Сохраняем…':state.dirty?'Есть изменения':'Все изменения сохранены';s.classList.toggle('dirty',state.dirty||state.conflict);}}
async function save(){
  clearTimeout(state.saveTimer);
  if(state.savePromise)return state.savePromise;
  if(!state.record||!state.dirty||state.conflict||!editable())return !state.conflict;
  const document=structuredClone(course()),revision=state.record.revision;
  const errors=validateCourse(document);if(errors.length){state.error='Проверьте поля';updateSaveStatus();toast(errors[0].message);return false;}
  state.saving=true;updateSaveStatus();
  state.savePromise=(async()=>{try{
    const r=await api('/courses/'+document.id,{method:'PUT',body:{course:document,revision}});state.record.revision=r.revision;
    state.dirty=JSON.stringify(course())!==JSON.stringify(document);state.error=null;
    if(!state.dirty)localStorage.removeItem(draftKey(document.id));else persistDraft();return true;
  }catch(e){state.error=e.message;if(e.status===409){state.conflict=true;renderConflict();}else toast(e.message);persistDraft();return false;
  }finally{state.saving=false;state.savePromise=null;updateSaveStatus();if(state.dirty&&!state.conflict&&!state.error)state.saveTimer=setTimeout(save,1400);}})();return state.savePromise;
}
async function flush(){if(state.saving)await state.savePromise;if(state.dirty){const ok=await save();if(!ok||state.dirty){toast('Сначала сохраните правки или разрешите конфликт версий.');return false;}}return true;}
function renderConflict(){const existing=document.querySelector('.conflict-bar');if(existing)return;
  const bar=el('div',{class:'conflict-bar'},el('span',{},'Другой автор уже сохранил изменения. Ваши правки сохранены в браузере.'),el('div',{class:'actions'},button('Скачать мои правки',()=>exportLocal(),'','download'),button('Открыть сохранённую версию',async()=>{if(!confirm('Заменить текущие правки сохранённой версией? При необходимости сначала скачайте свои правки.'))return;localStorage.removeItem(draftKey(course().id));state.dirty=false;state.conflict=false;await openCourse(course().id,true);})));document.querySelector('.editor-toolbar')?.after(bar);
}
async function loadLibrary(){if(!await flush())return;const stopLoading=showLibraryLoading('Загружаем курсы');try{[state.courses,state.tagCatalog]=await Promise.all([api('/courses'),api('/course-tags')]);state.courses=state.courses.filter(c=>!['dialogue-trainer','software-simulation'].includes(c.kind));state.page='library';state.record=null;state.conflict=false;state.error=null;render();}catch(e){report(e);}finally{stopLoading();}}
async function openCourse(id,skip=false){if(!skip&&!await flush())return;const pending=loadingIndicator('Открываем курс');pending.classList.add('studio-course-loading');document.querySelector('.workspace')?.append(pending);try{
  state.record=await api('/courses/'+id);state.page='editor';state.tab='structure';state.chapterId=course().chapters[0]?.id||null;state.blockId=null;state.dirty=false;state.conflict=false;state.error=null;state.searchReturn=false;synchronizeQuestions(course());
  const saved=localStorage.getItem(draftKey(id));if(saved&&state.record.canEdit){try{const draft=JSON.parse(saved);if(!validateCourse(draft.course).length&&confirm('Найдены несохранённые правки в этом браузере. Восстановить их?')){state.record.course=draft.course;state.dirty=true;state.conflict=draft.revision!==state.record.revision;if(!state.conflict)state.saveTimer=setTimeout(save,1400);}else localStorage.removeItem(draftKey(id));}catch{localStorage.removeItem(draftKey(id));}}
  let normalized=false;
  if(editable()){
   if(course().mode==='single'&&course().navigation?.showMenu){course().navigation.showMenu=false;normalized=true;}
   for(const ch of course().chapters)for(const b of ch.blocks){
    if(['accordion','tabs'].includes(b.type))normalized=ensureAccordionIds(b.content)||normalized;
    if(b.type==='button')for(const item of b.content.buttons)for(const part of item.hint.parts){
     if(!part.id){part.id=uid();normalized=true;}
    }
   }
  }
  history.reset(course());if(normalized)markChanged();render();if(state.conflict)renderConflict();
}catch(e){report(e);}finally{pending.remove();}}
const viewKey=()=>state.page+':'+(course()?.id||'')+':'+state.tab+':'+(state.tab==='content'?state.chapterId:'');
function render(options={}){
  const mobilePanel=mobilePanelKind(),panelScroll=mobilePanelScroll();closeMobilePanel({focus:false});
  const previousTabs=readEditorTabs(app.querySelector('.studio-editor-shell .editor-toolbar>.tabs'));
  const previous=app.dataset.viewKey===viewKey()?captureViewport():null;
  if(options.keepPixels&&previous){previous.anchors=[];for(const box of previous.boxes)box.anchors=[];}
  inlineEditor?.destroy();inlineEditor=null;
  clearTimeout(state.canvasTimer);app.replaceChildren();if(state.session?.offline&&state.session.needsAuthorName){renderAuthorName();return;}if(!state.user){renderAuth();return;}
  const sidebar=sidebarView();
  const editingContent=state.page==='editor'&&state.tab==='content'&&chapter()&&!['software-simulation','dialogue-trainer'].includes(course()?.kind);
  const workspace=el('div',{class:'workspace'+(state.page==='editor'?' studio-editor-shell':'')+(editingContent?' studio-content-shell':'')});workspace.append(topbar());
  if(state.page==='editor'&&course()?.kind==='software-simulation')workspace.append(simulationPage());
  else if(state.page==='editor'&&course()?.kind==='dialogue-trainer')workspace.append(trainerPage());
  else if(state.page==='editor'){workspace.append(editorToolbar());if(state.tab==='structure')workspace.append(structurePage());else if(state.tab==='content')workspace.append(contentPage());else if(state.tab==='design')workspace.append(designPage());else if(state.tab==='media')workspace.append(mediaLibraryPage());else if(state.tab==='export')workspace.append(courseExportPage(course(),{compressionAvailable:state.session?.compressionAvailable,limits:state.session?.limits,field,selectField,button,editable:editable(),onChange:repaint=>{markChanged();if(repaint)render();},onDownload:deliveryDownload}));else workspace.append(settingsPage());}
  else if(state.page==='simulations')workspace.append(simulationsPage());
  else if(state.page==='trainers')workspace.append(trainersPage());else if(state.page==='archive')workspace.append(archivePage());else if(state.page==='users')workspace.append(usersPage());else workspace.append(libraryPage());
  const tabs=workspace.querySelector('.editor-toolbar>.tabs');
  const tabChanged=Boolean(tabs&&previousTabs?.courseId===course()?.id&&previousTabs.section!==state.tab);
  if(tabChanged)workspace.lastElementChild.classList.add('studio-editor-tab-enter');
  else if(app.dataset.viewKey!==viewKey())workspace.lastElementChild?.classList.add('studio-section-enter');
  app.append(el('div',{class:'shell'+(state.sidebarCollapsed?' sidebar-collapsed':'')},sidebar,workspace));
  if(tabs)updateEditorTabs(tabs,previousTabs,tabChanged);
  if(state.conflict)renderConflict();updateSaveStatus();updateHistoryButtons();app.dataset.viewKey=viewKey();paintInsertions(app);queueMicrotask(revealAuthorSelection);if(['properties','chapters'].includes(mobilePanel)&&state.page==='editor'&&state.tab==='content')queueMicrotask(()=>{if(mobilePanel==='properties')showMobileProperties();else showMobileChapters();const body=document.querySelector('.mobile-panel-body');if(body)body.scrollTop=panelScroll;});if(previous)queueMicrotask(()=>{restoreViewport(previous);requestAnimationFrame(()=>restoreViewport(previous));});
}
function topbar(){
  const editor=state.page==='editor';return el('header',{class:'topbar pilot-chrome'},el('button',{type:'button',class:'button mobile-menu-toggle','aria-label':'Открыть главное меню','aria-expanded':'false',onclick:e=>openMobilePanel({kind:'navigation',title:'Главное меню',panel:document.querySelector('#studio-sidebar'),trigger:e.currentTarget,onChoose:'.nav-button'})},'☰',el('span',{},'Меню')),el('div',{class:'breadcrumb'},el('button',{onclick:loadLibrary},'Рабочее пространство'),editor?icon('chevron'):null,editor?el('strong',{},course().title):el('strong',{},state.page==='archive'?'Архив курсов':state.page==='users'?'Пользователи':state.page==='trainers'?'Мои диалоги':state.page==='simulations'?'Мои симуляции':'Мои курсы')),el('div',{class:'actions'},editor?[
    el('div',{class:'editor-secondary-actions'},['dialogue-trainer','software-simulation'].includes(course()?.kind)?null:button('Обложка',coverDialog,'','image'),button('JSON',exportCourse,'','download')),button('Просмотр',()=>course()?.kind==='software-simulation'?simulationPreview():course()?.kind==='dialogue-trainer'?trainerPreview():preview(),'','play'),editable()?button('Сохранить',async()=>{if(await save())toast('Изменения сохранены');},'primary','save'):el('span',{class:'chip'},'Только просмотр'),editorMoreActions()
  ]:[]));
}
function editorMoreActions(){
 const trigger=el('summary',{'aria-label':'Другие действия с курсом'},'Ещё'),menu=el('details',{class:'mobile-editor-actions'}),items=el('div',{class:'editor-more-items'},['dialogue-trainer','software-simulation'].includes(course()?.kind)?null:button('Обложка',coverDialog,'ghost','image'),button('Скачать исходник JSON',exportCourse,'ghost','download'));
 menu.append(trigger,items);items.addEventListener('click',e=>{if(e.target.closest('button'))menu.open=false;});menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();menu.open=false;trigger.focus();}});return menu;
}
function libraryPage(){
 state.courses=state.courses.filter(c=>!['dialogue-trainer','software-simulation'].includes(c.kind));
  const main=el('main',{class:'main studio-pilot studio-library studio-library-page'});main.append(libraryHeading('Мои курсы','Создавайте курсы и продолжайте работу над материалами.',[button('Загрузить JSON / ZIP',importCourse,'','upload'),button('Создать курс',newCourseDialog,'primary','plus')]));
  if(!state.courses.length)main.append(el('div',{class:'welcome-banner'},el('div',{},el('h2',{},'Начните с первого курса'),el('p',{},'Создайте структуру с нуля, загрузите исходник JSON / ZIP или изучите пример готового курса.'),button('Открыть пример курса',async()=>{try{const r=await api('/courses',{method:'POST',body:{demo:true}});await openCourse(r.course.id);}catch(e){report(e);}},'','book'))));
  main.append(courseLibraryBrowser({courses:state.courses,catalog:state.tagCatalog||[],query:state.libraryQuery||'',filters:state.tagFilters||[],view:state.libraryView||readLibraryView(preferenceStorage,state.user.id),sort:readLibrarySort(preferenceStorage,'courses:'+state.user.id),button,icon,cardMenu:courseCardMenu,onOpen:openCourse,onCreate:newCourseDialog,onCreateTag:()=>createTagDialog({onCreate:createCourseTag,onCreated:()=>render()}),onManageTags:openTagManager,onState:({query,filters,view,sort})=>{state.libraryQuery=query;state.tagFilters=filters;state.libraryView=view;writeLibrarySort(preferenceStorage,'courses:'+state.user.id,sort);writeLibraryView(preferenceStorage,state.user.id,view);},formatSize:courseMegabytes,formatDate:date}));const welcome=main.querySelector('.welcome-banner');if(welcome)main.querySelector('.course-grid')?.prepend(welcome);return main;
}
function openTagManager(){
 manageTagDialog({load:()=>api('/course-tags/manage'),onRename:(entry,nextName)=>api('/course-tags',{method:'PATCH',body:{name:entry.name,nextName,version:entry.version}}),onDelete:entry=>api('/course-tags',{method:'DELETE',body:{name:entry.name,version:entry.version}}),onChanged:async result=>{
  state.tagFilters=(state.tagFilters||[]).flatMap(name=>tagKey(name)===tagKey(result.name)?result.nextName?[result.nextName]:[]:[name]);
  [state.courses,state.tagCatalog]=await Promise.all([api('/courses'),api('/course-tags')]);state.courses=state.courses.filter(c=>!['dialogue-trainer','software-simulation'].includes(c.kind));render();toast(result.nextName?'Тег переименован':'Тег удалён');
 }});
}
async function createCourseTag(name){const result=await api('/course-tags',{method:'POST',body:{name}});state.tagCatalog=mergeTags(state.tagCatalog,[result.name]);return result.name;}
async function editCourseTags(entry){
 try{const local=state.page==='editor'&&course()?.id===entry.id;if(local&&!editable()||!local&&!entry.canEdit)return;const record=local?state.record:await api('/courses/'+entry.id),doc=record.course,catalog=await api('/course-tags');state.tagCatalog=catalog;
  courseTagDialog({title:doc.title,selected:doc.tags||[],catalog,onCreate:createCourseTag,onSave:async tags=>{if(local){if(course()!==doc||!editable())throw Error('Курс изменился. Откройте теги заново.');doc.tags=tags;markChanged();}else{await api('/courses/'+doc.id,{method:'PUT',body:{course:{...doc,tags},revision:record.revision}});state.courses=(await api('/courses')).filter(c=>!['dialogue-trainer','software-simulation'].includes(c.kind));}toast('Теги курса обновлены');},onClose:()=>{if(local?course()===doc:state.page==='library')render();}});
 }catch(e){report(e);}
}

function courseMegabytes(bytes){if(bytes>0&&bytes<10485.76)return '< 0,01 МБ';return (Number(bytes||0)/1048576).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2})+' МБ';}
document.addEventListener('pointerdown',event=>{for(const menu of document.querySelectorAll('.course-card-menu[open], .chapter-menu[open], .mobile-editor-actions[open]'))if(!menu.contains(event.target))menu.open=false;});
function courseCardMenu(c){
 const menu=el('details',{class:'course-card-menu'}),trigger=el('summary',{'aria-label':'Действия с курсом «'+c.title+'»',title:'Действия с курсом'},'⋯'),items=el('div',{class:'course-card-actions'});
 const copy=button('Сделать копию',async()=>{copy.disabled=true;try{const result=await api('/courses/'+c.id+'/copy',{method:'POST',body:{}});await loadLibrary();noteInsertion(result.course.id);toast('Копия курса создана');}catch(error){report(error);}finally{copy.disabled=false;}},'','copy');if(c.canEdit)items.append(button('Добавить тег',()=>{menu.open=false;editCourseTags(c);},'','tag'),copy);
 if(c.canManage)items.append(button('Удалить',()=>{menu.open=false;confirmArchive(c);},'danger','trash'));if(!c.canEdit&&!c.canManage)items.append(el('p',{},'Только просмотр'));
 menu.addEventListener('toggle',()=>{if(menu.open)for(const other of document.querySelectorAll('.course-card-menu[open], .chapter-menu[open], .mobile-editor-actions[open]'))if(other!==menu)other.open=false;});menu.addEventListener('keydown',event=>{if(event.key==='Escape'){menu.open=false;trigger.focus();}});menu.append(trigger,items);return menu;
}
function newCourseDialog(){const d=formDialog('Начните с идеи',form=>{const values={title:'',mode:'chapters'};form.append(button('С помощью импорта от ИИ',()=>{d.close();importCourse();},'secondary','sparkle'),el('p',{},'Выберите формат. Каждый курс начинается со структуры — наполнение добавим следующим шагом.'),field('Название курса','',v=>values.title=v,{placeholder:'Например, Основы сервиса'}),selectField('Формат',values.mode,[['chapters','Несколько глав — каждая отдельный лонгрид'],['single','Один лонгрид или один итоговый тест']],v=>values.mode=v));return()=>values;},async v=>{if(!v.title.trim())throw new Error('Добавьте название курса');const r=await api('/courses',{method:'POST',body:{course:newCourse(v.title.trim(),v.mode)}});await openCourse(r.course.id);noteInsertion(r.course.id);},'Создать курс');}
function editorToolbar(){return el('div',{class:'editor-toolbar pilot-chrome'},el('nav',{class:'tabs','aria-label':'Разделы редактора','data-course-id':course().id},
 ...[['structure','Структура'],['content','Наполнение'],['design','Оформление'],['settings','Настройки'],['media','Библиотека'],['export','Экспорт']].map(([id,label])=>{
  const active=state.tab===id;
  return el('button',{type:'button',class:'tab'+(active?' active':''),'aria-current':active?'page':null,'data-section':id,onclick:()=>{
   if(state.tab===id)return;
   state.tab=id;render();
  }},label,active?el('span',{class:'editor-tab-indicator','aria-hidden':'true'}):null);
 })),el('div',{class:'actions'},state.searchReturn&&state.tab==='content'?button('← К поиску',()=>{state.tab='media';state.assetTab='search';render();},'ghost'):null,editable()?historyControls():null,el('div',{class:'save-status'},'')));}
function structurePage(){
  const c=course(),main=el('main',{class:'main studio-pilot studio-structure'}),list=el('div',{class:'chapter-list'});c.chapters.forEach((ch,i)=>{
    const row=el('div',{class:'chapter-row','data-chapter-id':ch.id},editable()&&c.chapters.length>1?chapterGrip(ch,i):null,el('span',{class:'chapter-number'},ch.kind==='final-test'?icon('exam'):String(i+1).padStart(2,'0')),el('button',{class:'chapter-title',onclick:()=>{state.chapterId=ch.id;state.blockId=null;state.tab='content';render();}},el('strong',{},ch.title),el('small',{},`${ch.kind==='final-test'?'Итоговый тест · '+ch.blocks[0].content.questions.length+' вопросов':ch.blocks.length+' блоков'}${ch.description?' · '+ch.description:''}`)),el('div',{class:'row-actions'},...(editable()?[
      ib('up','Поднять главу',()=>moveChapter(i,-1),i===0),ib('down','Опустить главу',()=>moveChapter(i,1),i===c.chapters.length-1),button('Изменить',()=>chapterDialog(ch),'ghost','edit'),chapterActions(ch,ib('copy','Копировать главу',()=>{const copy=duplicateChapter(c,ch.id);if(!copy)return toast('Достигнут лимит глав или блоков курса');noteInsertion(copy.id);markChanged();render();toast('Глава скопирована со всем содержимым');},!canAddCourseChapter(c)),ib('send','Копировать главу в другой курс',()=>copyChapterDialog(ch)),ib('trash','Удалить главу',()=>{if(c.mode!=='single'&&c.chapters.length===1&&ch.kind!=='final-test')return toast('В курсе должна остаться хотя бы одна глава');confirmAction('Удалить «'+ch.title+'»?', 'Вы уверены? Этот материал и все его блоки будут безвозвратно удалены из курса.', 'Удалить',()=>{if(!removeCourseChapter(c,ch.id))return;if(!c.chapters.some(item=>item.id===state.chapterId)){state.chapterId=c.chapters[0]?.id||null;state.blockId=null;}markChanged();render();toast('Материал удалён.');});}))
    ]:[]),ib('arrow','Открыть главу',()=>{state.chapterId=ch.id;state.blockId=null;state.tab='content';render();})));list.append(row);
  });
  if(editable()&&c.chapters.length>1)bindChapterDrag(list,(source,target,placement)=>{if(reorderChapter(c.chapters,source,target,placement)){markChanged();render();toast('Порядок глав изменён');focusChapterGrip(source);}});
  if(!c.chapters.length)list.append(el('p',{class:'notice'},'Выберите содержимое: один лонгрид или один итоговый тест. Чтобы заменить его, удалите текущий материал в структуре.'));
  if(editable())list.append(chapterCreationActions(c,{icon,onChapter:()=>chapterDialog(),onFinalTest:()=>{const ch=addFinalTest(c);if(!ch)return toast('Достигнут лимит глав или блоков');state.chapterId=ch.id;state.blockId=ch.blocks[0].id;state.tab='content';markChanged();render();}}));
  main.append(...[courseOverview(c),el('div',{class:'subheading'},el('h2',{},'Структура курса'),el('small',{},`${c.chapters.length} гл. · ${c.chapters.reduce((n,ch)=>n+ch.blocks.length,0)} блоков`)),editable()&&c.chapters.length>1?el('p',{class:'reorder-hint',id:'chapter-reorder-help'},'Перетаскивайте главы за ⋮⋮ или меняйте порядок стрелками. На маркере доступны клавиши ↑ / ↓; Esc — отмена.'):null,list].filter(Boolean));return main;
}

function chapterActions(ch,...actions){
 const trigger=el('summary',{'aria-label':'Другие действия с главой «'+ch.title+'»',title:'Другие действия'},'⋯'),menu=el('details',{class:'chapter-menu'});
 for(const action of actions){action.classList.remove('studio-action-transform');action.classList.add('chapter-menu-action');action.querySelector('.studio-action-label')?.remove();action.append(el('span',{},action.getAttribute('aria-label')||action.title));action.addEventListener('click',()=>{menu.open=false;});}
 menu.append(trigger,el('div',{class:'chapter-menu-items'},...actions));menu.addEventListener('toggle',()=>{if(menu.open)menu.classList.toggle('opens-up',menu.getBoundingClientRect().top>innerHeight/2);if(menu.open)for(const other of document.querySelectorAll('.chapter-menu[open]'))if(other!==menu)other.open=false;});
 menu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();menu.open=false;trigger.focus();}});return menu;
}
function courseOverview(c){
 const hasCover=!!c.cover?.src,initial=el('div',{class:'mini-cover',style:{background:c.theme.accent},'aria-hidden':'true'},c.title.slice(0,1));
 function text(tag,key,label,limit){
  const node=el(tag,{'data-course-field':key,'data-placeholder':label},c[key]);
  if(editable()){
   node.setAttribute('contenteditable','plaintext-only');node.setAttribute('role','textbox');node.setAttribute('aria-label',label);node.setAttribute('aria-multiline',String(key==='description'));node.setAttribute('spellcheck','true');
   node.addEventListener('keydown',e=>{if(key==='title'&&e.key==='Enter'){e.preventDefault();node.blur();}});
   node.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain').slice(0,limit));});
   node.addEventListener('input',()=>{let value=node.innerText.replace(/\r/g,'');if(key==='title')value=value.replace(/\n/g,' ');if(value.length>limit){value=value.slice(0,limit);node.textContent=value;}c[key]=value;markChanged(c.id+':'+key);
    if(key==='title'){initial.textContent=value.slice(0,1);const crumb=document.querySelector('.breadcrumb strong');if(crumb)crumb.textContent=value;}
   });
   node.addEventListener('blur',()=>{if(key==='title'&&!c.title.trim()){c.title='Новый курс';node.textContent=c.title;initial.textContent='Н';const crumb=document.querySelector('.breadcrumb strong');if(crumb)crumb.textContent=c.title;markChanged();}});
  }
  return node;
 }
 const coverBar=el('div',{class:'overview-cover-bar'+(hasCover?' has-cover':'')},el('div',{class:'overview-cover-status'},el('span',{class:'overview-cover-mark','aria-hidden':'true'},icon(hasCover?'check':'image')),el('div',{},el('strong',{},hasCover?'Обложка добавлена':'Без обложки'),el('span',{},hasCover?coverLayouts[c.cover.layout]:'Вы можете добавить изображение для вступления'))),button(editable()?(hasCover?'Изменить обложку':'Добавить обложку'):'Посмотреть обложку',coverDialog,'ghost','image'));
 const summary=el('div',{class:'course-summary'},initial,el('div',{class:'overview-course-copy'},el('span',{class:'tiny-label'},c.mode==='single'?'Один лонгрид':'Курс с главами'),text('h1','title','Название курса',300),editable()?el('div',{class:'overview-edit-hint'},icon('edit'),'Название можно изменить прямо здесь'):null));
 const details=el('details',{class:'overview-details'},el('summary',{},'Описание, обложка и теги'),el('div',{class:'overview-description overview-course-copy'},text('p','description','Добавьте описание курса',10000)),coverBar,el('div',{class:'overview-tags'},c.tags?.length?tagBadges(c.tags):el('span',{class:'inline-help'},'Тегов пока нет'),editable()?button(c.tags?.length?'Изменить теги':'Добавить теги',()=>editCourseTags(c),'','plus'):null));
 details.open=state.overviewExpandedId===c.id;details.addEventListener('toggle',()=>{state.overviewExpandedId=details.open?c.id:null;});
 return el('section',{class:'course-overview','data-entity-id':c.id,'aria-label':'Обложка и описание курса'},summary,details);
}
function moveChapter(i,delta){const list=course().chapters;if(i<0||i>=list.length||i+delta<0||i+delta>=list.length)return;const id=list[i].id;[list[i],list[i+delta]]=[list[i+delta],list[i]];markChanged();render();if(state.tab==='content')document.querySelector('.rail-chapter-row[data-chapter-id="'+id+'"] .rail-chapter')?.focus({preventScroll:true});else focusChapterGrip(id);}
async function copyChapterDialog(ch){
 if(!editable()||!await flush())return;const source=course();
 chapterCopyDialog({source,chapter:ch,listCourses:async()=>(await api('/courses')).filter(c=>!['dialogue-trainer','software-simulation'].includes(c.kind)),onCopy:target=>api('/courses/'+source.id+'/chapters/'+ch.id+'/copy',{method:'POST',body:{targetCourseId:target.id,sourceRevision:state.record.revision,targetRevision:target.revision}}),onOpen:async(id,chapterId)=>{await openCourse(id);if(course()?.id!==id)return;state.chapterId=chapterId;state.blockId=chapter()?.kind==='final-test'?chapter().blocks[0].id:null;state.tab='content';render();}});
}
function chapterDialog(ch){formDialog(ch?'Параметры главы':'Новая глава',form=>{const v={title:ch?.title||'',description:ch?.description||''};form.append(field('Название',v.title,x=>v.title=x),field('Краткое описание',v.description,x=>v.description=x,{multiline:true}));return()=>v;},async v=>{if(!v.title.trim())throw new Error('Добавьте название главы');if(ch){for(const key of ['title','description'])if(ch[key]!==v[key]&&ch.rich)delete ch.rich[key];Object.assign(ch,v);}else {const added=addCourseChapter(course(),v);if(!added)throw Error('В этом формате уже добавлен лонгрид или итоговый тест');state.chapterId=added.id;noteInsertion(added.id);}markChanged();render();},ch?'Сохранить':'Добавить главу');}
function showMobileChapters(trigger=document.querySelector('[data-mobile-chapters]')){openMobilePanel({kind:'chapters',title:'Главы курса',panel:document.querySelector('.edit-layout>.chapter-rail'),trigger});}
function showMobileProperties(trigger=document.querySelector('[data-mobile-properties]')){queueMicrotask(()=>revealAuthorSelection(true));openMobilePanel({kind:'properties',title:selected()?blockRegistry.get(selected().type).label+' · настройки':'Настройки блока',panel:document.querySelector('#properties'),trigger});}
function contentPage(){
  if(!chapter())return structurePage();
  const rail=chapterRail(course(),{selectedId:chapter().id,canEdit:editable(),icon,onSelect:ch=>{closeMobilePanel({focus:false});state.chapterId=ch.id;state.blockId=ch.kind==='final-test'?ch.blocks[0].id:null;render();},onMove:(id,delta)=>moveChapter(course().chapters.findIndex(ch=>ch.id===id),delta)});
  queueMicrotask(()=>{
   const active=rail.querySelector('.rail-chapter.active');
   if(!rail.clientHeight||!active)return;
   const bottom=active.getBoundingClientRect().bottom-rail.getBoundingClientRect().bottom;
   if(bottom>0)rail.scrollTop+=bottom+16;
  });
  const canvas=el('div',{class:'canvas',id:'canvas'}),properties=el('aside',{class:'properties studio-inspector-host',id:'properties'});queueMicrotask(()=>{if(document.querySelector('#canvas'))paintCanvas();});properties.append(propertiesPanel());const tools=el('div',{class:'editor-mobile-tools','aria-label':'Управление редактором'},el('button',{type:'button',class:'button','aria-expanded':'false','data-mobile-chapters':'',onclick:e=>showMobileChapters(e.currentTarget)},icon('book'),'Главы'),editable()&&chapter().kind!=='final-test'?button('Блок',blockPicker,'','plus'):null,el('button',{type:'button',class:'button','data-mobile-properties':'','aria-expanded':'false',onclick:e=>showMobileProperties(e.currentTarget)},icon('settings'),'Настройки'));return el('main',{class:'edit-layout'},rail,canvas,properties,tools);
}
function selectCanvasBlock(id){
 if(state.blockId===id)return;state.blockId=id;
 document.querySelectorAll('#canvas .course-block').forEach(n=>n.classList.toggle('is-selected',n.dataset.blockId===id));
 document.querySelector('#properties')?.replaceChildren(propertiesPanel());
}
function selectAuthorElement(blockId,selection={}){
 state.authorSelection={blockId,...selection};selectCanvasBlock(blockId);revealAuthorSelection();
}
function revealAuthorSelection(forceScroll=false){
 const selection=state.authorSelection;if(!selection||selection.blockId!==state.blockId)return;
 const host=document.querySelector('#properties');if(!host)return;const oldTarget=host.querySelector('.studio-inspector-target');
 for(const node of document.querySelectorAll('.studio-inspector-target,.canvas .nested-author-target'))node.classList.remove('studio-inspector-target','nested-author-target');
 const nodes=[...host.querySelectorAll('[data-item-id],[data-part-id]')],target=(selection.partId&&nodes.find(n=>n.dataset.partId===selection.partId))||(selection.itemId&&nodes.find(n=>n.dataset.itemId===selection.itemId));
 if(!target)return;
 for(let node=target;node&&node!==host;node=node.parentElement)if(node.tagName==='DETAILS'){
  node.open=true;if(node.dataset.inspectorKey){state.inspectorDisclosures||=new Map();state.inspectorDisclosures.set(node.dataset.inspectorKey,true);}
 }
 target.classList.add('studio-inspector-target');
 const canvas=document.querySelector('#canvas [data-block-id="'+selection.blockId+'"]');
 const selectedNode=selection.partId?[...canvas?.querySelectorAll('[data-part-id]')||[]].find(n=>n.dataset.partId===selection.partId):null;selectedNode?.classList.add('nested-author-target');
 if(forceScroll||oldTarget!==target)requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!target.isConnected||!target.classList.contains('studio-inspector-target')||!host.getClientRects().length)return;const panel=host.closest('.mobile-panel-body')||host,rect=target.getBoundingClientRect(),bounds=panel.getBoundingClientRect();panel.scrollTop+=rect.top-bounds.top-16;}));
}
function selectAuthorEvent(blockId,event){
 const part=event.target.closest('.accordion-part[data-part-id]'),item=event.target.closest('.accordion-item[data-item-id],.etp-panel[data-item-id],.photo-cell[data-item-id],.flip-card[data-item-id],.course-action-button[data-item-id]');
 if(event.type==='focusin'&&!part&&event.target.matches('.etp-panel'))return;
 selectAuthorElement(blockId,{...(item?{itemId:item.dataset.itemId}:{}),...(part?{partId:part.dataset.partId}:{})});
}
const newPanelItem=title=>({id:uid(),title,body:'',parts:[newAccordionPart('text')]});
const itemActions={
 accordion:['Добавить пункт','items',()=>newPanelItem('Новый пункт')],
 tabs:['Добавить вкладку','items',()=>newPanelItem('Новая вкладка')],
 'flip-cards':['Добавить карточку','cards',newFlipCard],
 button:['Добавить кнопку','buttons',newCourseButton,maxCourseButtons]
};
function addItemControl(block,canvas=false){
 const [label,key,create,limit=100]=itemActions[block.type],items=block.content[key];
 const add=()=>{
  if(items.length>=limit)return;
  const item=create();items.push(item);
  state.inspectorNewItem=item.id;
  selectAuthorElement(block.id,{itemId:item.id});
  noteInsertion(item.id);refreshAccordion(block.id);
  if(canvas)requestAnimationFrame(()=>{
   const row=document.querySelector('#canvas [data-block-id="'+block.id+'"]');
   const target=row?.querySelector('[data-item-id="'+item.id+'"]');
   (target||row)?.scrollIntoView({block:'nearest'});
  });
 };
 if(canvas)return el('div',{class:'canvas-add-item'},ib('plus',label,add,items.length>=limit));
 const control=button(label,add,'','plus');control.disabled=items.length>=limit;return control;
}
function paintCanvas(){
 const canvas=document.querySelector('#canvas');if(!canvas)return;const previous=canvas.childElementCount?captureViewport():null;inlineEditor?.destroy();inlineEditor=null;const c=course(),ch=chapter(),scroll=canvas.scrollTop;
 const page=el('article',{class:'course-page'});applyTheme(page,c.theme);applyPageBackground(page,c.theme);
 function chapterText(tag,key,limit,label){
  const node=textElement(tag,ch[key],ch.rich?.[key],'chapter.'+key,editable());node.setAttribute('data-chapter-field',key);node.setAttribute('data-placeholder',label);
  if(editable()){
   node.setAttribute('aria-label',label);node.addEventListener('keydown',e=>{if(key==='title'&&e.key==='Enter'){e.preventDefault();node.blur();}});
   node.addEventListener('blur',()=>{if(key==='title'&&!ch.title.trim()){ch.title='Название главы';if(ch.rich)delete ch.rich.title;node.textContent=ch.title;markChanged();}});
  }
  return node;
 }
 const longread=el('div',{class:'longread'},el('header',{class:'chapter-heading chapter-heading-edit'},el('div',{class:'course-eyebrow'},`Глава ${c.chapters.indexOf(ch)+1} из ${c.chapters.length}`),chapterText('h1','title',300,'Название главы'),chapterText('div','description',10000,'Добавьте описание главы')));
 for(const block of ch.blocks){
  if(editable()&&ch.kind!=='final-test')longread.append(insertionSlot(block.id));
  const upload=(holder,key,file)=>uploadCanvasImage(c,holder,key,file,()=>refreshAccordion(block.id));
  const node=renderBlock(block,c.theme,{course:c,editing:editable(),scrollElement:canvas,onImageFile:upload,onEditHint:(item,trigger)=>editButtonHint(block,item,trigger),onCheckEdit:refreshAccordion,onCheckImage:holder=>{const d=dialog('Изображение для теста',mediaFields('Изображение',holder,()=>{refreshAccordion();d.close();},'image'));},onDialogueEdit:refreshAccordion,onTableEdit:refreshAccordion,onHotspotEdit:refreshAccordion,onAccordionEdit:refreshAccordion,onAuthorSelect:selection=>selectAuthorElement(block.id,selection),authorItemId:state.authorSelection?.blockId===block.id?state.authorSelection.itemId:undefined,onListEdit:refreshAccordion,onRemoveBlock:()=>deleteCanvasBlock(block.id)});if(block.id===state.blockId)node.classList.add('is-selected');
  if(editable()){
   if(itemActions[block.type])node.append(addItemControl(block,true));
   node.addEventListener('pointerdown',event=>selectAuthorEvent(block.id,event));node.addEventListener('focusin',event=>selectAuthorEvent(block.id,event));
   const grip=el('button',{class:'block-drag icon-button',type:'button',title:'Перетащить блок','aria-label':'Переместить блок','aria-pressed':'false'},icon('grip'));
   const remove=ch.kind==='final-test'?null:deleteControl('Удалить блок',()=>deleteCanvasBlock(block.id));
   const controls=el('div',{class:'block-editor-controls'},ch.kind==='final-test'?null:grip,el('button',{class:'block-type-button',type:'button',onclick:()=>{selectCanvasBlock(block.id);if(matchMedia('(max-width:800px)').matches)showMobileProperties();}},blockRegistry.get(block.type).label),el('span',{},'Выберите текст для редактирования'),el('button',{type:'button',class:'icon-button block-settings-button','aria-label':'Настройки блока «'+blockRegistry.get(block.type).label+'»',onclick:e=>{selectCanvasBlock(block.id);showMobileProperties(e.currentTarget);}},icon('settings')),remove);
   const appearance=blockAppearance(block),wrap=el('div',{class:'block-editor-wrap block-row','data-entity-id':block.id,'data-width':appearance.widthMode||c.theme.widthMode||'fixed'},controls,node);applyTheme(wrap,c.theme,appearance);longread.append(wrap);
  }else longread.append(node);
 }
 if(editable()&&ch.kind!=='final-test')longread.append(el('button',{class:'add-block-inline',onclick:blockPicker},icon('plus'),'Добавить блок'));
 page.append(longread);canvas.replaceChildren(page);rememberEntities(ch);paintInsertions(canvas);queueMicrotask(revealAuthorSelection);
 if(editable()){
  inlineEditor=attachInlineEditor(canvas,(id,path,doc,plain,{group=true}={})=>{
   if(id===null&&['chapter.title','chapter.description'].includes(path)){const key=path.split('.')[1],limit=key==='title'?300:10000;if(plain.length>limit){toast('Максимум '+limit+' символов');return;}ch[key]=plain;ch.rich||={};ch.rich[key]=doc;markChanged(group?ch.id+':'+key:null);if(key==='title'){const rail=document.querySelector('.rail-chapter.active');if(rail)rail.firstChild.textContent=`${String(c.chapters.indexOf(ch)+1).padStart(2,'0')}  ${plain}`;}return;}
   const b=ch.blocks.find(b=>b.id===id);if(!b)return;const target=contentTarget(b.content,path);if(!target)return;const {holder:content,key}=target;
   if(['check-test','final-test'].includes(b.type)&&/^questions\.\d+\.(?:correctFeedback|incorrectFeedback)$/.test(path)&&b.content.feedbackMode==='individual')customizeQuestionFeedback(b.content,content);
   content[key]=plain;content.rich||={};content.rich[key]=doc;if(b.type==='tabs'&&/^items\.\d+\.title$/.test(path)){const label=document.querySelector('#canvas [data-block-id="'+id+'"] [data-tab-index="'+path.split('.')[1]+'"] .etp-tab-label');if(label)label.textContent=plain;}markChanged(group?id+':'+path:null);
   if(!group&&b.type==='text'&&state.blockId===b.id)document.querySelector('#properties')?.replaceChildren(propertiesPanel());
   const matching=document.querySelector('#properties [data-content-key="'+path+'"]');if(matching&&document.activeElement!==matching)matching.value=plain;
  },{variables:()=>c.variables||[]});inlineEditor.toolbar.append(historyControls());canvas.prepend(inlineEditor.toolbar);
  updateHistoryButtons();
  bindChapterDrag(longread,(source,target,placement)=>{if(reorderChapter(ch.blocks,source,target,placement)){markChanged();paintCanvas();toast('Порядок блоков изменён');}},{rowSelector:'.block-row',handleSelector:'.block-drag',idKey:'entityId',scrollElement:canvas});
 }
 canvas.scrollTop=scroll;queueMicrotask(()=>{restoreViewport(previous);requestAnimationFrame(()=>{if(document.querySelector('#canvas')===canvas)restoreViewport(previous);});});
}
function updateCanvas(){clearTimeout(state.canvasTimer);state.canvasTimer=setTimeout(paintCanvas,200);}
function resizeImage(block,width){
 const previous=captureViewport();block.content.imageWidth=width;markChanged();
 const row=document.querySelector('#canvas [data-block-id="'+block.id+'"] .image-text');
 if(row){row.style.setProperty('--image-width',width+'%');row.style.setProperty('--image-share',String(width/100));row.dataset.imageFull=String(width===100);restoreViewport(previous);}else updateCanvas();
}
function changeContent(block,key,value){block.content[key]=value;if(block.content.rich)delete block.content.rich[key];markChanged();updateCanvas();}
function insertionSlot(beforeId){return el('div',{class:'block-insertion-slot'},el('button',{type:'button',class:'block-insertion-button','aria-label':'Вставить блок в это место',title:'Вставить блок',onclick:()=>blockPicker(beforeId)},el('span',{class:'insertion-plus','aria-hidden':'true'},'+'),el('span',{class:'insertion-label'},'Вставить блок')));}
function blockPicker(beforeId=null){
 if(typeof beforeId!=='string')beforeId=null;
 if(chapter().kind==='final-test')return;
 const targetCourse=course(),targetChapter=chapter(),catalog=el('div',{class:'block-catalog'}),results=el('div',{}),search=el('input',{type:'search',placeholder:'Название или смысл: фото, вкладки, вопросы…','aria-label':'Найти блок',autocomplete:'off'}),count=el('p',{class:'block-catalog-count',role:'status'}),groups=groupedBlocks();let d;
 const clear=()=>{search.value='';paint();search.focus();};
 function paint(){
  const filtered=filterBlockGroups(groups,search.value);results.replaceChildren();
  count.textContent='Блоков: '+filtered.reduce((n,[,items])=>n+items.length,0)+' из '+groups.reduce((n,[,items])=>n+items.length,0);
  for(const [group,definitions]of filtered){
   const grid=el('div',{class:'block-picker'});
   for(const def of definitions)grid.append(el('button',{type:'button',class:'block-option',onclick:()=>{
    if(course()!==targetCourse||chapter()!==targetChapter){d.close();return;}
    if(def.type==='software-simulation'){d.close();simulationPicker(beforeId);return;}
    if(def.type==='dialogue-trainer'){d.close();trainerPicker(beforeId);return;}
    const block=newBlock(def.type,targetCourse);if(block.type==='text'){const {heading,body}=block.content;block.content={heading:'',body:heading+'\n\n'+body,rich:{body:[{type:'h2',runs:[{text:heading,marks:{}}]},{runs:[{text:body,marks:{}}]}]}};}if(['accordion','tabs'].includes(block.type))ensureAccordionIds(block.content);
    if(!insertBlockBefore(targetChapter,block,beforeId)){toast('Максимум 500 блоков в главе');return;}
    state.blockId=block.id;noteInsertion(block.id);markChanged();d.close();render({keepPixels:true});
   }},catalogIcon(def.type),el('strong',{},def.label)));
   results.append(el('section',{class:'block-catalog-group'},el('h3',{},group),grid));
  }
  if(!filtered.length)results.append(el('div',{class:'block-catalog-empty'},el('strong',{},'Такого блока пока не нашли'),el('p',{},'Попробуйте другое название или покажите все блоки.'),button('Показать все блоки',clear,'','search')));
 }
 search.addEventListener('input',paint);catalog.append(el('div',{class:'block-catalog-search'},el('label',{class:'search-wrap'},icon('search'),search),count),results);paint();
 d=dialog(beforeId?'Вставьте блок в выбранное место':'Добавьте смысловой блок',catalog);d.classList.add('block-catalog-dialog');search.focus();
}
function inspectorDisclosure(key,label,defaultOpen=false){
 state.inspectorDisclosures||=new Map();const id=course().id+':'+key,details=el('details',{class:'inspector-disclosure','data-inspector-key':id},el('summary',{},label));details.open=state.inspectorDisclosures.get(id)??defaultOpen;
 details.addEventListener('toggle',()=>{if(details.isConnected)state.inspectorDisclosures.set(id,details.open);});return details;
}
function propertiesPanel(){
  const panel=el('div',{class:'studio-inspector'}),b=selected();if(!editable()){panel.append(el('h3',{},'Режим просмотра'),el('p',{class:'inline-help'},'Вы можете просматривать курс и скачивать его исходник. Для редактирования нужен доступ автора.'));return panel;}
  if(!b&&chapter().kind==='final-test'){state.blockId=chapter().blocks[0].id;return propertiesPanel();}
  if(!b){panel.append(el('h3',{},'Настройки блока'),el('p',{class:'inline-help'},'Выберите блок на холсте, чтобы открыть его настройки.'),el('div',{class:'panel-divider'}),button('Добавить блок',blockPicker,'primary','plus'));return panel;}
  const def=blockRegistry.get(b.type),index=chapter().blocks.indexOf(b);panel.append(el('h3',{},def.label),el('p',{class:'inline-help'},'Содержимое и индивидуальный стиль блока'),b.type==='final-test'?el('p',{class:'inline-help'},'Тест защищён от удаления внутри главы. Удалить итоговый тест целиком можно в структуре или библиотеке.'):el('div',{class:'actions'},ib('up','Поднять блок',()=>moveBlock(index,-1),index===0),ib('down','Опустить блок',()=>moveBlock(index,1),index===chapter().blocks.length-1),ib('copy','Дублировать блок',()=>{const copy=structuredClone(b);if(copy.type==='software-simulation')copy.content=cloneSimulationContent(b.content);if(copy.type==='button')for(const item of copy.content.buttons){item.id=uid();for(const part of item.hint.parts)part.id=uid();}copy.id=uid();chapter().blocks.splice(index+1,0,copy);state.blockId=copy.id;noteInsertion(copy.id);markChanged();render();}),ib('trash','Удалить блок',()=>{if(removeBlock(chapter(),b.id)){state.blockId=null;markChanged();render();toast('Блок удалён. Ctrl+Z — восстановить.');}})));
  if(supportsRequired(def)&&b.type!=='button')panel.append(selectField('Обязательный для изучения',b.required?'yes':'no',[['no','Нет — свободное изучение'],['yes','Да — изучить весь блок']],v=>{b.required=v==='yes';markChanged();render();}),el('p',{class:'inline-help'},b.type==='steps'?'Продолжение откроется по кнопке с действием «Продолжить обучение». Карточки, пропущенные по ветвлению, изучать не требуется.':'В предпросмотре и курсе продолжение скрыто до изучения всего материала блока. В редакторе все блоки доступны.'));
  if(b.type==='text'&&b.content.heading)panel.append(button('Объединить заголовок и текст',()=>{b.content=unifyTextContent(b.content);markChanged();render();},'','edit'),el('p',{class:'inline-help'},'Заголовок станет первым абзацем единого текстового поля. Затем его можно перемещать вместе с другими абзацами. Действие можно отменить.'));
  if(b.type==='code')panel.append(codeCompletionHelp());
  for(const f of def.fields){
    if(f.kind==='embedSource'){panel.append(embedSourceEditor(b));continue;}
    if(f.kind==='simulation'){panel.append(el('p',{},'Симуляция «'+b.content.title+'».'+(b.trainerSource?' Сохранённые изменения оригинала обновят этот блок и следующий экспорт.':'')),b.trainerSource?button('Открыть в «Моих симуляциях»',async()=>{if(await flush())await openCourse(b.trainerSource.id);},'','simulation'):null);continue;}
    if(f.kind==='trainer'){
     panel.append(el('p',{},'Диалог «'+b.content.title+'».'),
      button(b.trainerSource?'Редактировать в «Моих диалогах»':'Добавить в «Мои диалоги»',event=>editEmbeddedDialogue(b,event.currentTarget),'','dialogue'),
      el('p',{class:'inline-help'},'Сохранённые правки тренажёра обновят этот блок курса и попадут в следующий экспорт.'));
     continue;
    }
    if(f.kind==='dialogue'){panel.append(dialogueSettings(b.content,{field,selectField,mediaFields,button,changed:()=>{markChanged();updateCanvas();},refresh:refreshAccordion}));continue;}
    if(f.kind==='courseButtons'){
     panel.append(courseButtonsEditor(b,{
      course:course(),field,selectField,mediaFields,button,disclosure:inspectorDisclosure,
      changed:()=>{markChanged();updateCanvas();},refresh:refreshAccordion,
      addControl:addItemControl(b),
      editHint:(item,index)=>el('div',{},
       nestedTextField(b,item.hint,'body',`buttons.${index}.hint.body`,'Текст подсказки',true),
       accordionItemEditor(b,{id:item.id,parts:item.hint.parts},index,{sidePath:`buttons.${index}.hint`}))
     }));
     continue;
    }
    if(f.kind==='steps'){panel.append(stepsEditor(b,{field,selectField,mediaFields,button,changed:()=>{markChanged();updateCanvas();},refresh:refreshAccordion,partEditor:(step,index)=>accordionItemEditor(b,step,index,{sidePath:`steps.${index}`})}));continue;}
    if(f.kind==='checkTest'){panel.append(checkTestEditor(b,{downloadFile:issueQuestionFile(course()),course:course(),field,selectField,mediaFields,button,refresh:refreshAccordion,onChange:()=>{markChanged();updateCanvas();}}));continue;}
    if(f.kind==='table'){panel.append(tableProperties(b,b.content));continue;}
    if(f.kind==='videoFile'||f.kind==='downloadFile'){panel.append(materialFields(b,f.kind==='videoFile'));continue;}
    if(f.kind==='videoSettings'){panel.append(selectField('Перемотка',b.content.lockSeek?'locked':'free',[['locked','Отключена до первого просмотра'],['free','Разрешена']],v=>{b.content.lockSeek=v==='locked';markChanged();updateCanvas();}),selectField('Скачивание видео',b.content.allowDownload?'yes':'no',[['no','Отключено'],['yes','Разрешено']],v=>{b.content.allowDownload=v==='yes';markChanged();updateCanvas();}),el('p',{class:'inline-help'},'Просмотр засчитывается на 98% хронометража. Если перемотка разрешена, переход к концу тоже засчитывается. MP4: H.264, звук AAC. У внешних сервисов скорости и кнопки зависят от их API. Отключение скачивания скрывает кнопку и не является защитой от копирования.'));continue;}
    if(f.kind==='hotspots'){panel.append(hotspotsEditor(b));continue;}
    if(f.kind==='flipCards'){panel.append(flipCardsEditor(b));continue;}
    if(f.kind==='photos'){panel.append(photosEditor(b));continue;}
    if(f.kind==='columns'){panel.append(columnsEditor(b));continue;}
    if(f.kind==='list'){panel.append(listEditor(b));continue;}
    if(f.kind==='divider'){panel.append(dividerEditor(b));continue;}
    if(f.kind==='imageLayout'){
      panel.append(selectField('Расположение',b.content.layout||'full',Object.entries(imageLayouts),v=>{b.content.layout=v;if(b.content.body===undefined)b.content.body='';if(['bleed','hero'].includes(v))Object.assign(b.style,{widthMode:'full',padding:0,radius:0,borderWidth:0,shadow:'none'});markChanged();render();}));
      if(b.content.layout==='full'&&b.content.textPosition)panel.append(selectField('Расположение текста',b.content.textPosition,[['above','Над изображением'],['below','Под изображением']],v=>{b.content.textPosition=v;markChanged();updateCanvas();}),nestedTextField(b,b.content,'body','body','Текст изображения',true));
      if(b.content.layout==='hero'){panel.append(nestedTextField(b,b.content,'body','body','Текст поверх изображения',true),field('Непрозрачность затемнения, %',b.content.overlayOpacity??45,v=>{b.content.overlayOpacity=v;markChanged();updateCanvas();},{type:'number',min:0,max:100}),field('Цвет затемнения',b.content.overlayColor||'#000000',v=>{b.content.overlayColor=v;markChanged();updateCanvas();},{type:'color'}),field('Цвет текста поверх изображения',b.content.heroTextColor||'#ffffff',v=>{b.content.heroTextColor=v;markChanged();updateCanvas();},{type:'color'}));}
      if(['left','right'].includes(b.content.layout)){
       panel.append(selectField('Выравнивание по вертикали',b.content.verticalAlign||'top',[['top','Сверху — с обтеканием'],['center','По центру — две колонки'],['bottom','Снизу — две колонки']],v=>{b.content.verticalAlign=v;markChanged();updateCanvas();}),field('Ширина изображения, % (1–100)',b.content.imageWidth||45,v=>resizeImage(b,v),{type:'number',min:1,max:100}),nestedTextField(b,b.content,'heading','heading','Заголовок рядом с изображением (необязательно)'),nestedTextField(b,b.content,'body','body','Текст рядом с изображением',true),el('p',{class:'inline-help'},'Длинный текст продолжается под изображением. На телефоне изображение располагается над текстом.'));
      }continue;
    }
    if(f.kind==='calloutAppearance'){
      panel.append(selectField('Формат выделения',b.content.variant||'accent',Object.entries(calloutPresets).map(([key,v])=>[key,v.label]),v=>{setCalloutPreset(b.content,v);markChanged();render();}),selectField('Иконка',b.content.icon||'sparkle',Object.entries(calloutIcons).map(([key,v])=>[key,({sparkle:'Звезда',warning:'Важно',info:'Информация',note:'Сноска',quote:'Кавычки',check:'Галочка',none:'Без иконки'})[key]||v]),v=>{b.content.icon=v;markChanged();updateCanvas();}),selectField('Выделение кромок',b.content.edge||'left',[['left','Левая кромка'],['top','Верхняя кромка'],['outline','Рамка целиком'],['none','Без выделения']],v=>{b.content.edge=v;markChanged();updateCanvas();}));continue;
    }
    if(f.kind==='codeSize'){
      panel.append(selectField('Высота блока',b.content.autoHeight!==false?'auto':'fixed',[['auto','Автоматически по содержимому'],['fixed','Фиксированная']],v=>{b.content.autoHeight=v==='auto';markChanged();render();}));
      if(b.content.autoHeight===false)panel.append(field('Высота, px',b.content.height,v=>changeContent(b,'height',v),{type:'number',min:100,max:30000}));continue;
    }
    if(f.kind==='image'){
      panel.append(mediaFields('Изображение',b.content,()=>{markChanged();updateCanvas();}));continue;
    }
    if(f.kind==='arrow'){
      panel.append(accordionArrowPicker(b.content.arrowStyle||'chevron',v=>{b.content.arrowStyle=v;markChanged();render();}));
      if(b.content.arrowStyle==='custom')for(const [key,label]of [['customArrow','Стрелка закрытого пункта'],['customArrowOpen','Стрелка открытого пункта (необязательно)']]){
        panel.append(mediaFields(label,b.content,()=>{markChanged();updateCanvas();},key));
      }
      if(b.content.arrowStyle==='custom')panel.append(
       field('Размер закрытой стрелки, px',b.content.customArrowSize??22,v=>{b.content.customArrowSize=v;markChanged();updateCanvas();},{type:'number',min:8,max:96}),
       field('Размер открытой стрелки, px',b.content.customArrowOpenSize??b.content.customArrowSize??22,v=>{b.content.customArrowOpenSize=v;markChanged();updateCanvas();},{type:'number',min:8,max:96}),
       el('p',{class:'inline-help'},'PNG, WEBP, JPG или GIF. Если вторая иконка не задана, первая поворачивается при раскрытии.'));
      continue;
    }
    if(f.kind==='tabPlacement'){panel.append(selectField('Расположение вкладок',b.content.placement,[['top','Сверху'],['left','Слева']],v=>{b.content.placement=v;markChanged();render();}));continue;}
    if(f.kind==='items'){
      panel.append(el('div',{class:'panel-divider'}),el('h3',{},b.type==='tabs'?'Вкладки ЕТП':'Пункты аккордеона'));
      const items=el('div',{class:'accordion-items-editor'});b.content.items.forEach((item,i)=>items.append(accordionItemEditor(b,item,i)));panel.append(items);bindChapterDrag(items,(source,target,placement)=>{if(reorderChapter(b.content.items,source,target,placement))refreshAccordion();},{rowSelector:'.accordion-item-editor',handleSelector:'.sidebar-item-drag',idKey:'itemId',directChildren:true,scrollElement:document.querySelector('#properties')});
      panel.append(addItemControl(b));continue;
    }
    if(b.type==='text'&&b.content.rich?.body?.some(p=>p.type)){if(f.key==='heading'&&!b.content.heading)continue;if(f.key==='body'){panel.append(el('p',{class:'inline-help'},'Текст и заголовки редактируются прямо в блоке. Выберите абзац и задайте его тип или размер в верхней панели.'),button('Редактировать текст',()=>{const node=document.querySelector('#canvas [data-block-id="'+b.id+'"] [data-rich-path="body"]');node?.focus({preventScroll:true});node?.scrollIntoView({block:'nearest',behavior:'smooth'});},'','edit'));continue;}}
    const contentField=field(f.label,b.content[f.key],v=>changeContent(b,f.key,v),{type:f.kind==='number'?'number':'text',min:f.min,max:f.max,multiline:f.kind==='textarea',code:b.type==='code'});contentField.querySelector('input,textarea')?.setAttribute('data-content-key',f.key);panel.append(contentField);
  }
  if(b.type==='divider')return panel;
  if(b.type==='code')panel.append(el('p',{class:'notice'},'Код выполняется в отдельном изолированном окне. Произвольный JS не получает доступ к редактору. HTML, CSS и JavaScript работают в редакторе и предпросмотре. Высота автоматически подстраивается под содержимое; можно выбрать фиксированную.'));
  if(b.type==='embed')panel.append(el('p',{class:'notice'},'Можно вставить полный код <iframe> из Google Maps и других сервисов или HTTPS-ссылку. Ширина подстраивается под экран. Сам сервис должен разрешать встраивание; для просмотра нужен интернет.'));
  const appearance=inspectorDisclosure('appearance:'+b.id,'Оформление блока');  appearance.append(el('h3',{},'Ширина блока'),widthFields(b.style,course().theme,(k,v)=>{if(v===undefined)delete b.style[k];else b.style[k]=v;markChanged();updateCanvas();},true),el('h3',{},'Стиль блока'),el('p',{class:'inline-help'},['accordion','tabs'].includes(b.type)?'Подложка этого блока по умолчанию непрозрачна. Её прозрачность меняется только здесь. Остальные параметры наследуются от темы курса.':'Неизменённые параметры наследуются от темы курса.'),styleFields(blockAppearance(b),course().theme,(k,v)=>{b.style[k]=v;markChanged();updateCanvas();},true),button('Сбросить к теме',()=>{b.style={};markChanged();render();},'ghost','settings'));panel.append(appearance);return panel;
}
function nestedTextField(block,holder,key,path,label,multiline=false,changed=()=>{markChanged();updateCanvas();}){
 const node=field(label,holder[key]||'',v=>{holder[key]=v;if(holder.rich)delete holder.rich[key];changed();},{multiline});node.querySelector('input,textarea')?.setAttribute('data-content-key',path);return node;
}
function tableProperties(block,c,prefix='',{refresh=refreshAccordion,changed}={}){
 const box=el('div',{}),update=(key,value)=>{c[key]=value;refresh();};
 box.append(el('p',{class:'inline-help'},'Ячейки, объединения и оформление редактируются прямо в таблице на холсте.'),selectField('Расположение таблицы',c.layout,[['full','Только таблица'],['left','Таблица слева, текст справа'],['right','Текст слева, таблица справа']],v=>update('layout',v)));
 if(c.layout!=='full')box.append(field('Ширина таблицы в колонках, %',c.tableWidth,v=>update('tableWidth',Math.min(75,Math.max(25,Math.round(v)))),{type:'number',min:25,max:75}),nestedTextField(block,c,'body',prefix+'body','Текст рядом с таблицей',true,changed));
 for(const [key,label,max]of [['rows','Строк',100],['widths','Столбцов',30]])box.append(field(label,c[key].length,value=>{try{const n=Math.round(Number(value));if(n<1||n>max)throw Error('Допустимо от 1 до '+max);const d=structuredClone(c),axis=key==='rows'?'row':'column';while(d[key].length<n)insertTableAxis(d,axis,d[key].length);while(d[key].length>n)deleteTableAxis(d,axis,d[key].length-1);Object.assign(c,d);refresh();}catch(e){toast(e.message);}},{type:'number',min:1,max}));
 box.append(selectField('Первая строка — заголовок',c.headerRow?'yes':'no',[['yes','Да'],['no','Нет']],v=>update('headerRow',v==='yes')),selectField('Чередовать фон строк',c.striped?'yes':'no',[['no','Нет'],['yes','Да']],v=>update('striped',v==='yes')),field('Заливка заголовка',c.headerFill,v=>update('headerFill',v),{type:'color'}),field('Цвет границ таблицы',c.borderColor,v=>update('borderColor',v),{type:'color'}),field('Толщина границ таблицы, px',c.borderWidth,v=>update('borderWidth',Math.min(6,Math.max(0,Math.round(v)))),{type:'number',min:0,max:6}),selectField('Стиль границ таблицы',c.borderStyle,[['solid','Сплошная'],['dashed','Штрихи'],['dotted','Точки'],['double','Двойная'],['none','Без границ']],v=>update('borderStyle',v)),field('Отступ в ячейках, px',c.padding,v=>update('padding',Math.min(32,Math.max(4,Math.round(v)))),{type:'number',min:4,max:32}),nestedTextField(block,c,'caption',prefix+'caption','Подпись таблицы',false,changed));
 return box;
}
function hotspotsEditor(block){
 const c=block.content,box=el('div',{}),refresh=()=>refreshAccordion();
 box.append(el('p',{class:'inline-help'},'Добавляйте и перетаскивайте буллиты прямо на изображении. Стрелки клавиатуры перемещают выбранную точку; Shift — увеличивает шаг.'),selectField('Расположение',c.layout,[['full','Только изображение'],['left','Изображение слева, текст справа'],['right','Изображение справа, текст слева']],v=>{c.layout=v;refresh();}));
 if(c.layout!=='full')box.append(field('Ширина изображения, %',c.imageWidth,v=>resizeImage(block,v),{type:'number',min:1,max:100}),nestedTextField(block,c,'body','body','Текст рядом с изображением',true));
 box.append(selectField('Маркеры буллитов',c.markerMode,[['numbered','Цифры'],['icons','Иконки']],v=>{c.markerMode=v;refresh();}));
 for(const [i,p]of c.points.entries()){
  const item=el('details',{class:'item-editor','data-ui-key':'hotspot:'+p.id},el('summary',{},'Буллит '+(i+1)+' · '+(p.heading||'Без заголовка')));
  item.append(nestedTextField(block,p,'heading',`points.${i}.heading`,'Заголовок'),nestedTextField(block,p,'body',`points.${i}.body`,'Текст карточки',true));
  if(c.markerMode==='icons')item.append(selectField('Иконка',p.icon,Object.entries(hotspotIcons).map(([key,value])=>[key,value+' '+(listIconLabels[key]||'Информация')]),v=>{p.icon=v;refresh();}));
  item.append(el('p',{class:'inline-help'},`X: ${p.x}% · Y: ${p.y}%. Переместите точку на изображении.`),button('Удалить буллит',()=>{c.points.splice(i,1);refresh();},'danger','trash'));box.append(item);
 }
 return box;
}
function columnsEditor(block){
 const columns=block.content.columns;
 const shares=columns.map(()=>el('p',{class:'inline-help'}));
 const paintShares=()=>photoShares(columns).forEach((value,i)=>shares[i].textContent=Math.round(value)+'% ширины ряда');
 paintShares();
 return el('div',{},...columns.map((col,i)=>el('div',{class:'item-editor'},el('h4',{},'Колонка '+(i+1)),
  field('Пропорция ширины (1–10)',col.weight??1,v=>{col.weight=v;markChanged();updateCanvas();paintShares();},{type:'number',min:1,max:10}),shares[i],
  nestedTextField(block,col,'heading',`columns.${i}.heading`,'Заголовок'),nestedTextField(block,col,'body',`columns.${i}.body`,'Текст',true))));
}
const photoUploads=new Set();
function photosEditor(block){
 const c=block.content,carousel=block.type==='carousel',changed=()=>{markChanged();updateCanvas();},refresh=()=>{markChanged();render();},box=el('div',{}),status=el('p',{class:'inline-help','aria-live':'polite'}),file=el('input',{type:'file',multiple:'',accept:'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg',class:'input','aria-label':'Загрузить несколько изображений',...(photoUploads.has(block.id)?{disabled:''}:{})});
 const targetCourse=course();
 file.addEventListener('change',async()=>{
  const selected=[...file.files];if(!selected.length)return;
  if(selected.length>photoUploadCapacity(c,carousel)){toast(carousel?'В карусели может быть до 100 изображений.':'Для этого ряда выберите не больше '+c.items.length+' изображений.');return;}
  if(photoUploads.has(block.id))return;photoUploads.add(block.id);file.disabled=true;let result;
  try{
   result=await uploadPhotos({files:selected,content:c,carousel,upload:image=>uploadImage(image,targetCourse),onAsset:asset=>registerAsset(targetCourse,asset),onChange:markChanged,onProgress:(n,total)=>status.textContent=`Загружаем ${n} из ${total}…`,isCurrent:()=>course()===targetCourse&&targetCourse.chapters.some(ch=>ch.blocks.includes(block))});
  }catch(error){report(error);}
  finally{photoUploads.delete(block.id);file.disabled=false;if(course()===targetCourse){render();if(result)toast(`Загружено: ${result.success} из ${selected.length}.`+(result.errors.length?' '+result.errors.join(' · '):''));}}
 });
 box.append(el('label',{class:'field'},el('span',{},carousel?'Загрузить несколько изображений сразу':'Загрузить изображения для ряда'),file),status,el('p',{class:'inline-help'},carousel?'Можно выбрать сразу 20 файлов. Перетащите карточки ниже, чтобы изменить порядок.':'Пропорция 2 делает картинку вдвое шире картинки с пропорцией 1. На телефоне изображения идут друг под другом.'));
 const items=el('div',{class:'photo-items-editor'}),shares=photoShares(c.items);
 c.items.forEach((item,i)=>{
  const card=el('div',{class:'item-editor photo-item-editor','data-item-id':item.id});
  card.append(el('div',{class:'item-editor-heading'},dragGrip('Перетащить изображение','photo-item-drag'),el('strong',{},'Изображение '+(i+1)),el('div',{class:'actions'},ib('up','Поднять изображение',()=>{[c.items[i-1],c.items[i]]=[c.items[i],c.items[i-1]];refresh();},i===0),ib('down','Опустить изображение',()=>{[c.items[i+1],c.items[i]]=[c.items[i],c.items[i+1]];refresh();},i===c.items.length-1),carousel?ib('trash','Удалить изображение из карусели',()=>{c.items.splice(i,1);refresh();},c.items.length===1):null)));
  if(item.src)card.append(el('div',{class:'photo-editor-thumbnail'},courseImage(item,{editing:true})));
  card.append(mediaFields('Изображение',item,changed),field('Описание изображения',item.alt,v=>{item.alt=v;changed();}),nestedTextField(block,item,'caption',`items.${i}.caption`,'Подпись',true));
  if(!carousel)card.append(selectField('Расположение текста',item.textPosition||'below',[['above','Над изображением'],['below','Под изображением']],v=>{item.textPosition=v;changed();}),nestedTextField(block,item,'body',`items.${i}.body`,'Текст изображения',true));
  if(!carousel)card.append(field('Пропорция ширины (1–10)',item.weight,v=>{item.weight=v;changed();photoShares(c.items).forEach((share,n)=>{const label=box.querySelector('[data-share-index="'+n+'"]');if(label)label.textContent='Сейчас: '+Math.round(share)+'% ширины ряда';});},{type:'number',min:1,max:10}),el('p',{class:'inline-help','data-share-index':i},'Сейчас: '+Math.round(shares[i])+'% ширины ряда'));
  items.append(card);
 });box.append(items);
 if(carousel)box.append(button('Добавить изображение',()=>{if(!appendCarouselSlide(c))return toast('Максимум 100 изображений');refresh();},'','plus'));
 bindChapterDrag(items,(source,target,placement)=>{if(reorderChapter(c.items,source,target,placement))refresh();},{rowSelector:'.photo-item-editor',handleSelector:'.photo-item-drag',idKey:'itemId',directChildren:true,scrollElement:document.querySelector('#properties')});return box;
}
function listEditor(block){
 const c=block.content,box=el('div',{}),changed=()=>{markChanged();updateCanvas();},refresh=()=>{markChanged();render();},base={...course().theme,...block.style,borderWidth:0,radius:12,shadow:'none',padding:16};
 box.append(selectField('Маркеры списка',c.mode,[['bullet','Маркированный'],['numbered','Нумерованный'],['icon','С иконками']],v=>{c.mode=v;refresh();}),selectField('Расположение пунктов',c.layout,[['vertical','Друг под другом'],['cards','Карточки']],v=>{c.layout=v;refresh();}));
 if(c.mode==='numbered')box.append(field('Начать нумерацию с',c.start??1,v=>{c.start=v;changed();},{type:'number',step:1,min:-2147483648,max:2147483647}));
 if(c.layout==='cards')box.append(selectField('Карточек в ряду',String(c.columns||4),[['2','2 в ряд'],['3','3 в ряд'],['4','4 в ряд']],v=>{c.columns=Number(v);refresh();}));
 if(c.mode==='icon'){
  box.append(selectField('Общая иконка',c.icon,Object.keys(listIcons).map(k=>[k,listIcons[k]+' '+listIconLabels[k]]),v=>{c.icon=v;c.customIcon='';refresh();}),mediaFields('Своя иконка (необязательно)',c,changed,'customIcon'));
  box.append(field('Общий размер иконки, px',c.iconSize??24,v=>{c.iconSize=v;changed();for(const [i,input] of [...box.querySelectorAll('[data-list-icon-size]')].entries())if(c.items[i].iconSize===undefined)input.value=v;},{type:'number',min:8,max:96}));
  if(c.customIcon)box.append(button('Убрать общую картинку-иконку',()=>{c.customIcon='';refresh();},'ghost'));
 }
 const common=el('details',{'data-ui-key':'list-common:'+block.id},el('summary',{},'Общее оформление пунктов'));
 common.append(el('p',{class:'inline-help'},'Эти параметры наследуют все пункты. Индивидуальные настройки имеют приоритет.'),styleFields(c.itemStyle,base,(k,v)=>{c.itemStyle[k]=v;changed();},true),button('Применить эти стили ко всем пунктам',()=>{for(const item of c.items){item.style={};delete item.iconSize;}refresh();toast('Общие стили применены ко всем пунктам');},'ghost'),button('Сбросить общие стили',()=>{c.itemStyle={};refresh();},'ghost'));box.append(common);
 const items=el('div',{class:'list-items-editor'});
 c.items.forEach((item,i)=>{
  const card=el('div',{class:'item-editor list-item-editor','data-item-id':item.id});
  card.append(el('div',{class:'item-editor-heading'},dragGrip('Перетащить пункт','list-item-drag'),el('strong',{},'Пункт '+(i+1)),el('div',{class:'actions'},ib('copy','Копировать пункт',()=>{if(c.items.length>=100){toast('Максимум 100 пунктов');return;}const copy=structuredClone(item);copy.id=uid();c.items.splice(i+1,0,copy);noteInsertion(copy.id);refresh();}),ib('up','Поднять пункт',()=>{[c.items[i-1],c.items[i]]=[c.items[i],c.items[i-1]];refresh();},i===0),ib('down','Опустить пункт',()=>{[c.items[i+1],c.items[i]]=[c.items[i],c.items[i+1]];refresh();},i===c.items.length-1),ib('trash','Удалить пункт',()=>{c.items.splice(i,1);refresh();},c.items.length===1))),nestedTextField(block,item,'heading',`items.${i}.heading`,'Заголовок (необязательно)'),nestedTextField(block,item,'body',`items.${i}.body`,'Текст пункта',true));
  if(c.mode==='icon'){
   card.append(selectField('Иконка пункта',item.icon||'inherit',[['inherit','Как у списка'],...Object.keys(listIcons).map(k=>[k,listIcons[k]+' '+listIconLabels[k]])],v=>{if(v==='inherit')delete item.icon;else item.icon=v;item.customIcon='';refresh();}),mediaFields('Своя иконка пункта',item,changed,'customIcon'));
   const size=field('Размер иконки пункта, px',item.iconSize??c.iconSize??24,v=>{item.iconSize=v;changed();},{type:'number',min:8,max:96});
   size.querySelector('input').dataset.listIconSize='';card.append(size);
   if(item.customIcon)card.append(button('Убрать картинку-иконку пункта',()=>{item.customIcon='';refresh();},'ghost'));
  }
  const styles=el('details',{'data-ui-key':'list-style:'+item.id},el('summary',{},'Оформление этого пункта'),styleFields(item.style,{...base,...c.itemStyle},(k,v)=>{item.style[k]=v;changed();},true),button('Применить оформление этого пункта ко всем',()=>{applyListItemStyle(c,i);refresh();},'ghost'),button('Сбросить к общему оформлению',()=>{item.style={};delete item.iconSize;refresh();},'ghost'));
  card.append(styles);items.append(card);
 });box.append(items,button('Добавить пункт',()=>{if(c.items.length>=100){toast('Максимум 100 пунктов');return;}const item=newListItem();c.items.push(item);noteInsertion(item.id);refresh();},'','plus'));
 bindChapterDrag(items,(source,target,placement)=>{if(reorderChapter(c.items,source,target,placement))refresh();},{rowSelector:'.list-item-editor',handleSelector:'.list-item-drag',idKey:'itemId',directChildren:true,scrollElement:document.querySelector('#properties')});return box;
}
function dividerEditor(block){
 const c=block.content,grid=el('div',{class:'divider-picker','aria-label':'Вариант разделителя'}),live=el('div',{class:'divider-live'}),box=el('div',{});
 const preview=()=>{live.replaceChildren(renderBlock(block,course().theme));applyPageBackground(live,course().theme);};preview();
 box.append(el('h4',{},'Ширина разделителя'),widthFields(block.style,course().theme,(key,value)=>{if(value===undefined)delete block.style[key];else block.style[key]=value;markChanged();updateCanvas();preview();},true),el('p',{class:'inline-help'},'Ширина этого разделителя задаётся независимо от остальных блоков. Длина рисунка ниже — доля от выбранной ширины.'));
 for(const [key,label]of Object.entries(dividerPresets)){if(key==='line')grid.append(el('div',{class:'divider-group-label'},'Классические'));if(key==='flow-wave')grid.append(el('div',{class:'divider-group-label'},'Анимированные · HTML / CSS'));grid.append(el('button',{type:'button',class:'divider-choice'+(c.preset===key?' selected':''),'aria-pressed':String(c.preset===key),onclick:()=>{c.preset=key;markChanged();render();}},renderDivider({...c,preset:key,spacing:9,width:90,badgeNumber:1,badgeText:'Раздел'},{theme:course().theme}),el('span',{},label)));}
 const set=(key,value)=>{c[key]=value;if(key==='color')c.useThemeColor=false;markChanged();updateCanvas();preview();
 if(key==='thickness')grid.querySelector('.divider-wave-track').style.setProperty('--wave-mask',waveMask(value));for(const node of grid.querySelectorAll('.divider-display')){node.style.setProperty('--divider-color',dividerColor(c,course().theme));node.style.setProperty('--divider-thickness',c.thickness+'px');node.style.setProperty('--divider-duration',(c.motionDuration??16)+'s');}};
 box.append(el('h4',{},'Вариант разделителя'),grid,el('p',{class:'inline-help'},'Выбрано: '+dividerPresets[c.preset]),el('label',{class:'field'},el('span',{},'Цвет разделителя'),el('input',{type:'color',value:dividerColor(c,course().theme),oninput:e=>set('color',e.target.value)})),button('Вернуть цвет темы',()=>{Object.assign(c,{color:course().theme.accent,useThemeColor:true});markChanged();render();},'ghost'),field('Толщина, px',c.thickness,v=>set('thickness',v),{type:'number',min:1,max:8}),field('Длина рисунка внутри блока, %',c.width,v=>set('width',v),{type:'number',min:15,max:100}),field('Отступ сверху и снизу, px',c.spacing,v=>set('spacing',v),{type:'number',min:0,max:80}));
 if(c.preset==='number-badge')box.append(field('Число в бейдже',c.badgeNumber??1,v=>set('badgeNumber',v),{type:'number',step:1,min:-2147483648,max:2147483647}));
 if(c.preset==='text-badge')box.append(field('Текст в бейдже',c.badgeText??'Раздел',v=>set('badgeText',v),{maxLength:200}));
 if(Object.hasOwn(animatedDividerPresets,c.preset))box.append(el('h4',{},'Анимация'),field('Длительность цикла, сек',c.motionDuration??16,value=>set('motionDuration',value),{type:'number',min:8,max:40}),el('p',{class:'inline-help'},'Больше значение — медленнее движение. По умолчанию 16 секунд. При уменьшении анимации в настройках устройства разделитель отображается статично.'));
 const background=el('div',{});function paintBackground(){const opacity=block.style.surfaceOpacity??course().theme.surfaceOpacity??100;background.replaceChildren(selectField('Подложка',opacity===0?'none':'color',[['none','Без подложки'],['color','С подложкой']],v=>{block.style.surfaceOpacity=v==='none'?0:100;markChanged();updateCanvas();paintBackground();preview();}));if(opacity>0)background.append(field('Цвет подложки',block.style.surface||course().theme.surface,v=>{block.style.surface=v;markChanged();updateCanvas();preview();},{type:'color'}),field('Непрозрачность подложки, %',opacity,v=>{block.style.surfaceOpacity=v;markChanged();updateCanvas();preview();if(v===0)paintBackground();},{type:'number',min:0,max:100}));}paintBackground();
 box.append(el('h4',{},'Подложка разделителя'),background,el('h4',{},'Предпросмотр'),live);return box;
}
function moveBlock(i,delta){const a=chapter().blocks;[a[i],a[i+delta]]=[a[i+delta],a[i]];markChanged();render();}
function styleFields(style,base,change,block=false){
  const all={...designDefaults,...base,...style},box=el('div',{});
  const colors=block?[['surface','Фон блока'],['text','Текст'],['accent','Акцент'],['borderColor','Обводка']]:[['background','Фон страницы'],['surface','Фон блоков'],['text','Текст'],['accent','Акцент'],['borderColor','Обводка']];
  const grid=el('div',{class:'field-grid'});for(const [key,label]of colors){const hex=el('span',{},all[key]),i=el('input',{type:'color',value:all[key],'aria-label':label,oninput:e=>{change(key,e.target.value);hex.textContent=e.target.value;}});grid.append(el('label',{class:'field'},el('span',{},label),el('div',{class:'color-field'},i,hex)));}box.append(grid,field('Непрозрачность фона '+(block?'блока':'блоков')+', %',all.surfaceOpacity,v=>change('surfaceOpacity',v),{type:'number',min:0,max:100}));
  box.append(selectField('Шрифт',all.font,Object.keys(fonts).map(k=>[k,({system:'Системный гротеск',humanist:'Гуманистический',editorial:'С засечками',mono:'Моноширинный'})[k]]),v=>change('font',v)));
  box.append(el('div',{class:'field-grid'},field('Размер текста, px',all.fontSize,v=>change('fontSize',v),{type:'number',min:12,max:32}),field('Интерлиньяж',all.lineHeight,v=>change('lineHeight',v),{type:'number',min:1.2,max:2.4,step:.1}),field('Скругление, px',all.radius,v=>change('radius',v),{type:'number',min:0,max:64}),field('Обводка, px',all.borderWidth,v=>change('borderWidth',v),{type:'number',min:0,max:8})));
  if(!block)box.append(el('div',{class:'course-typography-actions'},button('Расставить везде неразрывные пробелы',()=>{
   if(!editable())return;
   const count=applyCourseNonbreakingSpaces(course());
   if(!count){toast('Пробелы уже расставлены.');return;}
   markChanged(null);
   render();
   toast('Обновлено текстовых полей: '+count+'. Можно отменить через Ctrl+Z.');
  }),el('p',{class:'inline-help'},'Применяется к текстам всех глав, включая вопросы и обратную связь.')));
  box.append(el('details',{class:'heading-type-settings'},el('summary',{},'Заголовки H1–H3'),el('p',{class:'inline-help'},'Размеры для заголовков внутри текста. В панели форматирования можно задать размер отдельного абзаца или вернуть «По теме».'),...[[1,2],[2,1.5],[3,1.25]].map(([level,ratio])=>field('Заголовок H'+level+', px',all['h'+level+'Size']??Math.round(all.fontSize*ratio),v=>change('h'+level+'Size',v),{type:'number',min:12,max:96,step:1}))));
  box.append(selectField('Тень',all.shadow,[['none','Без тени'],['soft','Мягкая'],['bold','Выраженная']],v=>change('shadow',v)));
  if(block)box.append(field('Внутренний отступ, px',style.padding??base.padding??32,v=>change('padding',v),{type:'number',min:0,max:96}));else box.append(widthFields(style,base,change));return box;
}
function widthFields(style,base,change,block=false){
 const box=el('div',{}),mode=block?(style.widthMode||'inherit'):(style.widthMode||'fixed');
 const detail=el('div',{});function paint(mode){detail.replaceChildren();if(mode==='fixed')detail.append(field('Ширина контента, px',style.contentWidth??base.contentWidth,v=>change('contentWidth',v),{type:'number',min:240,max:2400}));}
 box.append(selectField(block?'Ширина этого блока':'Общая ширина блоков',mode,[...(block?[['inherit','Как задано в оформлении курса']]:[]),['fixed','Точное значение, px'],['full','На всю ширину экрана']],v=>{change('widthMode',v==='inherit'?undefined:v);if(v==='inherit')change('contentWidth',undefined);paint(v);}),detail);paint(mode);return box;
}
function backgroundFields(c){
 const box=el('div',{}),controls=el('div',{}),preview=el('div',{class:'background-live-preview'},el('strong',{},'Так будет выглядеть фон'),el('span',{},'Текст остаётся читаемым, оформление задаёт настроение.'));
 function paintPreview(){for(const layer of preview.querySelectorAll('.course-texture'))layer.remove();preview.style.backgroundImage='';applyPageBackground(preview,c.theme);preview.style.color=c.theme.text;}
 const change=(k,v)=>{c.theme[k]=v;markChanged();paintPreview();};
 function paint(){
  controls.replaceChildren();const t={...designDefaults,...c.theme};
  if(t.backgroundMode==='gradient')controls.append(field('Второй цвет градиента',t.gradientColor,v=>change('gradientColor',v),{type:'color'}),field('Угол градиента, °',t.gradientAngle,v=>change('gradientAngle',v),{type:'number',min:0,max:360}));
  if(t.backgroundMode==='texture'){
   const options=el('div',{class:'texture-options'});for(const [key,label]of Object.entries(texturePresets))options.append(el('button',{type:'button',class:'texture-option'+(t.texturePreset===key?' is-active':''),'aria-pressed':String(t.texturePreset===key),onclick:()=>{change('texturePreset',key);paint();}},el('img',{src:'/textures/'+key+'.svg',alt:''}),el('span',{},label)));
   controls.append(options,selectField('Источник текстуры',t.texturePreset==='custom'?'custom':'preset',[['preset','Стандартная текстура'],['custom','Своя картинка']],v=>{change('texturePreset',v==='custom'?'custom':'learning');paint();}));
   if(t.texturePreset==='custom')controls.append(mediaFields('Изображение текстуры',c.theme,()=>{markChanged();paintPreview();},'textureSrc'));
   controls.append(field('Размер рисунка, px',t.textureSize,v=>change('textureSize',v),{type:'number',min:64,max:1200}),selectField('Повторение картинки',t.textureRepeat,[['repeat','По горизонтали и вертикали'],['repeat-x','Только по горизонтали'],['repeat-y','Только по вертикали'],['no-repeat','Не повторять']],v=>change('textureRepeat',v)),field('Непрозрачность текстуры, %',t.textureOpacity,v=>change('textureOpacity',v),{type:'number',min:0,max:100}));
  }paintPreview();
 }
 box.append(selectField('Вариант фона',c.theme.backgroundMode||'solid',[['solid','Один цвет'],['gradient','Градиент'],['texture','Изображение / текстура']],v=>{change('backgroundMode',v);paint();}),controls,preview);paint();return box;
}
const ownThemesByUser=new Map();
function designPage(){
 const c=course(),userId=state.user.id,main=el('main',{class:'main settings-page'},el('div',{class:'section-kicker'},'Характер вашего курса'),el('h1',{class:'page-title'},'Оформление'),el('p',{class:'subtitle'},'Выберите готовую тему или сохраните свой стиль, чтобы использовать его в других курсах.'));
 const presets=el('div',{class:'theme-grid'}),ownGrid=el('div',{class:'theme-grid'}),status=el('p',{class:'theme-current-status'});let own=ownThemesByUser.get(userId)||[];
 function choices(){return [...Object.entries(themes).map(([id,theme])=>({id,name:theme.label,theme})),...own];}
 function paint(){
  const all=choices(),matching=all.filter(p=>sameTheme(p.theme,c.theme)),selected=matching.find(p=>p.id===c.themeChoice)||matching[0];status.textContent=selected?'Текущая тема: '+selected.name:'Текущая тема: индивидуальное оформление';
  const card=p=>{const card=el('button',{class:'theme-card'+(selected?.id===p.id?' is-active':''),type:'button','aria-pressed':String(selected?.id===p.id),...(editable()?{}:{disabled:''}),onclick:()=>{c.theme={...p.theme};if(c.theme.textureSrc?.startsWith('asset:')&&!c.assets.some(a=>'asset:'+a.id===c.theme.textureSrc)){delete c.theme.textureSrc;c.theme.backgroundMode='solid';toast('Файл текстуры принадлежит другому курсу. Выберите изображение в этом курсе.');}c.themeChoice=p.id;markChanged();render();}},el('div',{class:'theme-font-sample',style:{background:p.theme.background,color:p.theme.text,fontFamily:fonts[p.theme.font]}},el('div',{style:{background:surfaceColor(p.theme.surface,p.theme.surfaceOpacity??100),borderRadius:Math.min(p.theme.radius,16)+'px'}},el('strong',{},'Учиться интересно'),el('span',{},'Каждый шаг — новые знания'),el('i',{style:{background:p.theme.accent}}))),el('span',{class:'theme-card-name'},p.name),selected?.id===p.id?el('span',{class:'theme-selected'},icon('check'),'Выбрана'):null);applyPageBackground(card.querySelector('.theme-font-sample'),p.theme);return card;};
  presets.replaceChildren(...all.slice(0,Object.keys(themes).length).map(card));ownGrid.replaceChildren(...own.map(card));if(!own.length)ownGrid.append(el('p',{class:'inline-help'},'Ваши сохранённые темы появятся здесь. Они доступны вам во всех курсах.'));
 }
 const settings=el('div',{class:'settings-card'},el('h2',{},'Готовые темы'),el('p',{},'В карточках показаны цвет и шрифт. Индивидуальные стили блоков сохраняются при смене темы.'),status,presets,el('div',{class:'panel-divider'}),el('div',{class:'theme-own-heading'},el('h2',{},'Мои темы'),editable()?button('Сохранить текущий стиль',()=>formDialog('Сохранить свою тему',form=>{const v={name:''};form.append(field('Название темы','',x=>v.name=x,{placeholder:'Например, Фирменная зелёная'}));return()=>v;},async v=>{if(!v.name.trim())throw Error('Добавьте название темы');const preset=await api('/theme-presets',{method:'POST',body:{name:v.name.trim(),theme:c.theme}});own.push(preset);ownThemesByUser.set(userId,own);c.themeChoice=preset.id;markChanged();paint();},'Сохранить тему'),'','save'):null),ownGrid);
 if(editable())settings.append(el('div',{class:'panel-divider'}),el('h2',{},'Настройте под себя'),styleFields(c.theme,c.theme,(k,v)=>{c.theme[k]=v;markChanged();paint();const sample=document.querySelector('.background-live-preview');if(sample)applyPageBackground(sample,c.theme);}),el('div',{class:'panel-divider'}),el('h2',{},'Фон страницы'),backgroundFields(c));
 const nav=courseNavigation(c),navigation=el('div',{class:'settings-card'},el('h2',{},'Навигация и прохождение'),el('p',{},'Эти настройки работают в предпросмотре и проигрывателе курса.'));
 const change=(key,value)=>{c.navigation={...courseNavigation(c),[key]:value};markChanged();};
 if(editable())navigation.append(selectField('Показывать номер главы',nav.showChapterNumber?'yes':'no',[['no','Нет'],['yes','Да — Глава 1 из общего числа']],v=>change('showChapterNumber',v==='yes')),c.mode==='single'?el('p',{class:'notice'},'Боковое меню отключено: в формате «Один лонгрид» доступен только один лонгрид или итоговый тест.'):selectField('Боковое меню со структурой курса',nav.showMenu?'yes':'no',[['no','Скрыто'],['yes','Показывать']],v=>change('showMenu',v==='yes')),selectField('Порядок прохождения',nav.mode,[['free','Свободный — все главы доступны'],['sequential','Последовательный — главы открываются по очереди']],v=>change('mode',v)),el('p',{class:'inline-help'},'В последовательном режиме следующая глава открывается кнопкой внизу текущей. Меню показывает закрытые главы, прогресс и отметки прохождения. На телефоне меню раскрывается кнопкой ☰.'));
 const motion=el('div',{class:'settings-card'},el('h2',{},'Анимация блоков в курсе'),el('p',{},'Блоки плавно появляются снизу при чтении. Работает в предпросмотре и опубликованном курсе.'));if(editable())motion.append(selectField('Анимация блоков в курсе',c.blockAnimation!==false?'on':'off',[['on','ВКЛ'],['off','ВЫКЛ']],v=>{c.blockAnimation=v==='on';markChanged();}));else motion.append(el('p',{},c.blockAnimation!==false?'ВКЛ':'ВЫКЛ'));
 main.append(el('div',{class:'settings-card'},el('h2',{},'Обложка курса'),el('p',{},'Необязательная обложка для лонгрида или курса с главами.'),button(c.cover?.src?'Настроить обложку':'Добавить обложку',coverDialog,'','image')),settings,navigation,motion,button('Посмотреть результат',preview,'primary','play'));
 paint();api('/theme-presets').then(values=>{own=values;ownThemesByUser.set(userId,values);if(presets.isConnected&&course()===c)paint();}).catch(report);return main;
}
async function loadArchive(){if(!await flush())return;try{state.archived=await api('/archive');state.page='archive';state.record=null;state.conflict=false;render();}catch(e){report(e);}}
function confirmAction(title,message,label,action){let d;const confirmButton=button(label,async()=>{confirmButton.disabled=true;try{await action();d.close();}catch(e){report(e);}finally{confirmButton.disabled=false;}},'danger','trash');d=dialog(title,el('p',{},message),[button('Отмена',()=>d.close(),'ghost'),confirmButton]);}
async function confirmArchive(c){
 const isTrainer=c.kind==='dialogue-trainer',isSimulation=c.kind==='software-simulation';
 if(!await flush())return;
 confirmAction('Удалить '+(isSimulation?'симуляцию':isTrainer?'диалог':'курс')+' «'+c.title+'»?','Вы уверены? Курс будет перемещён в архив на 7 дней. Его можно восстановить до окончания срока хранения.','Переместить в архив',async()=>{const key=draftKey(c.id),revision=state.record?.course.id===c.id?state.record.revision:c.revision;await api('/courses/'+c.id,{method:'DELETE',body:{revision}});state.record=null;state.dirty=false;localStorage.removeItem(key);if(isSimulation)await loadSimulations();else if(isTrainer)await loadTrainers();else await loadLibrary();toast('Проект перемещён в архив на 7 дней.');});
}
function archivePage(){
 const main=el('main',{class:'main studio-pilot studio-library studio-library-page'},libraryHeading('Архив курсов','Удалённые материалы хранятся здесь 7 дней вместе с файлами и историей.',[button('Очистить архив',()=>confirmAction('Очистить архив?','Все курсы, доступные вам в архиве, и их материалы будут удалены без возможности восстановления.','Удалить навсегда',async()=>{await api('/archive/empty',{method:'POST',body:{}});await loadArchive();toast('Архив очищен.');}),'danger','trash')]));
 main.append(archiveLibraryBrowser({entries:state.archived||[],query:state.archiveQuery||'',view:state.archiveView||'grid',button,icon,formatDate:date,onState:({query,view})=>{state.archiveQuery=query;state.archiveView=view;},onRestore:async c=>{try{await api('/archive/'+c.id+'/restore',{method:'POST',body:{}});await loadArchive();toast('Проект восстановлен.');}catch(e){report(e);}}}));return main;
}

function settingsPage(){
  const c=course(),main=el('main',{class:'main settings-page'},el('div',{class:'section-kicker'},'Детали проекта'),el('h1',{class:'page-title'},'Настройки курса'));
  const card=el('div',{class:'settings-card'},el('h2',{},'Основное'));
  if(editable())card.append(field('Название',c.title,v=>{c.title=v;markChanged();}),field('Описание',c.description,v=>{c.description=v;markChanged();},{multiline:true}),selectField('Формат',c.mode,[['single','Один лонгрид или итоговый тест'],['chapters','Курс с несколькими главами']],(v,select)=>{if(!setCourseMode(c,v)){select.value=c.mode;toast('Чтобы перейти к одному лонгриду, оставьте не больше одного лонгрида или итогового теста. Материалы автоматически не удаляются.');return;}markChanged();render();}));
  main.append(card,el('div',{class:'settings-card'},el('h2',{},'Защита текста'),editable()?selectField('Защитить текст от копирования',c.protectText?'yes':'no',[['no','Выключено'],['yes','Включено']],v=>{c.protectText=v==='yes';markChanged();}):el('p',{},c.protectText?'Защита включена':'Защита выключена'),el('p',{class:'inline-help'},'Отключает выделение и обычное копирование текста при просмотре, в предпросмотре и HTML/SCORM-экспорте. Ввод ответов остаётся доступен. Скриншоты, исходный HTML и сторонние встроенные страницы браузерная защита полностью не закрывает.')),courseTestSettings(c,{selectField,button,editable:editable(),onChange:()=>{markChanged();render();}}),el('div',{class:'settings-card'},el('h2',{},'Исходник и версии'),el('p',{},'Сохраните редактируемый исходник: JSON с файлами внутри или ZIP с JSON и всей загруженной библиотекой. Оба формата можно импортировать обратно, чтобы восстановить курс.'),el('div',{class:'actions'},button('Скачать JSON',()=>exportDownload(false,'json'),'','download'),button('Скачать ZIP с медиа',()=>exportDownload(false,'source-zip'),'','download'),button('История версий',historyDialog,'','history'))));
  if(state.record.canManage){if(!state.session?.offline)main.append(el('div',{class:'settings-card'},el('h2',{},'Совместная работа'),el('p',{},'Предоставьте доступ зарегистрированным пользователям. При одновременных изменениях конструктор остановит сохранение и предложит разрешить конфликт.'),button('Управлять доступом',membersDialog,'','users')));else main.append(el('div',{class:'settings-card'},el('h2',{},'Общая папка'),el('p',{},'Курс доступен всем, кто выбрал эту папку исходников. При одновременном редактировании сохранение остановится при конфликте версий.')));main.append(el('div',{class:'settings-card'},el('h2',{},'Удаление курса'),el('p',{},'Курс хранится в архиве 7 дней. До истечения срока его можно восстановить.'),button('Удалить курс',()=>confirmArchive(c),'danger','trash')));}
  main.append(el('p',{class:'notice'},'JSON сохраняет редактируемый исходник. Готовые SCORM 2004 4th Edition и HTML ZIP доступны во вкладке «Экспорт».'));return main;
}
function issueQuestionFile(c){return async(blob,filename)=>{if(course()!==c)throw Error('Открыт другой курс. Запустите скачивание заново.');return api('/courses/'+c.id+'/question-download-link',{method:'POST',body:await workbookPayload(blob,filename)});};}
async function copyLink(input){try{await navigator.clipboard.writeText(input.value);toast('Ссылка скопирована');}catch{input.focus({preventScroll:true});input.select();toast('Скопируйте выделенную ссылку сочетанием Ctrl+C');}}
async function exportDownload(local=false,format=null){
 const c=course(),content=el('div',{class:'export-download'},el('p',{},'Подготавливаем исходник курса…')),d=dialog('Скачать исходник курса',content);
 try{
  if(!local&&!await flush()){d.close();return;}
  if(format){const ticket=await api('/courses/'+c.id+'/export-link',{method:'POST',body:{format,...(local?{course:structuredClone(c)}:{})}});if(!d.isConnected)return;content.replaceChildren(el('p',{},'Исходник включает структуру, оформление и всю загруженную библиотеку. Для восстановления выберите «Импорт JSON / ZIP» на главной.'),el('a',{class:'button primary',href:new URL(ticket.path,location.origin).href,target:'_blank',rel:'noopener noreferrer',download:ticket.filename},icon('download'),format==='source-zip'?'Скачать ZIP с медиа':'Скачать JSON'),el('p',{class:'inline-help'},'Внешние материалы по ссылкам остаются внешними. Ссылка на скачивание действует 10 минут.'));return;}
  const [ticket,zipTicket]=await Promise.all(['json','source-zip'].map(format=>api('/courses/'+c.id+'/export-link',{method:'POST',body:{format,...(local?{course:structuredClone(c)}:{})}})));if(!d.isConnected)return;
  const url=new URL(ticket.path,location.origin).href,input=el('input',{class:'input',type:'text',value:url,readonly:'','aria-label':'Ссылка для скачивания JSON'});
  content.replaceChildren(el('p',{},'Полная резервная копия: структура, оформление, тесты, связи, код и вся загруженная библиотека, включая неиспользуемые изображения, видео и документы. JSON хранит файлы внутри себя; ZIP — отдельными файлами в папке media. Оба варианта импортируются обратно.'),el('a',{class:'button primary',href:url,target:'_blank',rel:'noopener noreferrer',download:ticket.filename},icon('download'),'JSON с библиотекой'),el('a',{class:'button primary',href:new URL(zipTicket.path,location.origin).href,target:'_blank',rel:'noopener noreferrer',download:zipTicket.filename},icon('download'),'ZIP с библиотекой'),el('p',{class:'inline-help'},'Если встроенное окно блокирует скачивание, откройте ссылку в отдельной вкладке браузера. Ссылка действует 10 минут.'),input,button('Скопировать ссылку',()=>copyLink(input),'ghost','copy'));
 }catch(e){content.replaceChildren(el('p',{class:'dialog-error'},e.message));}
}
async function exportCourse(){return exportDownload(false);}
async function exportLocal(){return exportDownload(true);}
function importCourse(){openSourceImport({limits:state.session?.limits,onImportFile:async(file,onProgress)=>{onProgress('Восстанавливаем исходник на сервере…');const record=await api('/source-import',{method:'POST',raw:file,headers:{'Content-Type':/\.zip$/i.test(file.name)?'application/zip':'application/json'}});await openCourse(record.course.id);toast(record.createdDialogues?'Курс импортирован. Добавлено тренажёров в «Мои диалоги» — '+record.createdDialogues:'Курс и библиотека импортированы');},onImport:async(prepared,onProgress)=>{const id=await restoreSource(prepared,{maxTotalBytes:state.session?.limits?.totalAssets||Infinity,maxAssetBytes:Math.max(state.session?.limits?.imageBytes||26214400,state.session?.limits?.videoBytes||104857600,state.session?.limits?.fileBytes||26214400),onProgress,create:course=>api('/courses',{method:'POST',body:{course}}),upload:async(id,meta,bytes)=>api('/courses/'+id+'/assets',{method:'POST',raw:bytes,headers:{'Content-Type':meta.mime,'X-File-Name':encodeURIComponent(meta.name),'X-Source-Restore':'true'}}),save:(id,course,revision)=>api('/courses/'+id,{method:'PUT',body:{course,revision}}),discard:(id,revision)=>api('/courses/'+id,{method:'DELETE',body:{revision}})});await openCourse(id);toast('Курс и вся библиотека импортированы');}});}

async function preview(){
 if(!await refreshLinkedCourse())return;
 if(!course().chapters.length)return toast('Сначала добавьте лонгрид или итоговый тест');
 let initialIndex=course().cover?.src?0:course().chapters.findIndex(c=>c.id===state.chapterId);if(initialIndex<0)initialIndex=0;
 const previewTrigger=document.activeElement;
 const d=el('dialog',{class:'dialog preview-dialog course-preview','aria-label':'Предпросмотр курса'}),body=el('div',{class:'preview-body'}),container=el('div',{}),counter=el('span',{class:'preview-counter'});let mobile=false;
 const releaseViewport=syncCourseViewport(d);
 const player=createCoursePlayer(course(),{initialIndex,scrollRoot:body,onChange:index=>{counter.textContent=`Глава ${index+1} из ${course().chapters.length}`;}});
 function resize(value){mobile=value;container.className=mobile?'preview-mobile':'';player.setMobile(value);}
 const header=el('div',{class:'dialog-header'},el('div',{class:'preview-header'},el('h2',{},'Предпросмотр'),counter,ib('desktop','Компьютер',()=>resize(false)),ib('mobile','Телефон',()=>resize(true))),el('button',{type:'button',class:'button preview-close','aria-label':'Закрыть предпросмотр',onclick:()=>d.close()},icon('close'),'Закрыть'));
 container.append(player.element);body.append(container);d.append(header,body);d.addEventListener('close',()=>{releaseViewport();player.destroy();removeDialog(d);document.documentElement.classList.remove('course-preview-open');if(previewTrigger?.isConnected)previewTrigger.focus({preventScroll:true});});document.body.append(d);document.documentElement.classList.add('course-preview-open');d.showModal();
}
async function historyDialog(){try{if(!await flush())return;const list=await api('/courses/'+course().id+'/history'),content=el('div',{},el('p',{},'Последние 50 версий. Восстановление создаёт новую версию — история сохраняется.'));let d;
  for(const r of list)content.append(el('div',{class:'history-row'},el('div',{},el('strong',{},`Версия ${r.revision}${r.revision===state.record.revision?' · текущая':''}`),el('small',{},`${r.authorName} · ${date(r.createdAt)}`)),editable()&&r.revision!==state.record.revision?button('Восстановить',async()=>{if(!confirm('Восстановить выбранную версию?'))return;try{await api('/courses/'+course().id+'/restore',{method:'POST',body:{revision:state.record.revision,targetRevision:r.revision}});d.close();await openCourse(course().id,true);toast('Версия восстановлена');}catch(e){report(e);}}):null));d=dialog('История курса',content);
}catch(e){report(e);}}
async function membersDialog(){try{const members=await api('/courses/'+course().id+'/members'),content=el('div',{},el('p',{},'Владелец курса и администраторы имеют полный доступ. Другим пользователям можно разрешить редактирование или просмотр.'));
  if(!state.session?.offline)content.append(shareLinkPanel());
  for(const m of members)content.append(el('div',{class:'member-row'},el('div',{},el('strong',{},m.name),el('small',{},`${m.email} · ${m.role==='editor'?'Автор':'Просмотр'}`)),button('Убрать',async()=>{try{await api('/courses/'+course().id+'/members',{method:'POST',body:{email:m.email,role:'remove'}});d.close();membersDialog();}catch(e){report(e);}},'ghost')));
  const values={email:'',role:'editor'},form=el('form',{}),error=el('p',{class:'dialog-error offscreen'});form.append(field('Email пользователя','',v=>values.email=v,{type:'email'}),selectField('Доступ','editor',[['editor','Редактирование'],['viewer','Только просмотр']],v=>values.role=v),error,button('Предоставить доступ',()=>form.requestSubmit(),'primary','plus'));content.append(form);const d=dialog('Доступ к курсу',content);
  form.addEventListener('submit',async e=>{e.preventDefault();try{await api('/courses/'+course().id+'/members',{method:'POST',body:values});d.close();membersDialog();}catch(err){error.textContent=err.message;error.classList.remove('offscreen');}});
}catch(e){report(e);}}
function usersPage(){
  const table=el('table',{class:'user-table'},el('thead',{},el('tr',{},...['Имя','Email','Роль'].map(t=>el('th',{},t))))),tbody=el('tbody',{});table.append(tbody);api('/users').then(users=>users.forEach(u=>tbody.append(el('tr',{},el('td',{},u.name),el('td',{},u.email),el('td',{},u.role==='admin'?'Администратор':'Автор'))))).catch(report);
  return el('main',{class:'main'},el('div',{class:'heading-row'},el('div',{},el('div',{class:'section-kicker'},'Ваша команда'),el('h1',{class:'page-title'},'Пользователи'),el('p',{class:'subtitle'},'Аккаунты сотрудников и доступ к конструктору.')),button('Добавить пользователя',()=>formDialog('Новый пользователь',form=>{const v={name:'',email:'',password:'',role:'author'};form.append(field('Имя','',x=>v.name=x),field('Email','',x=>v.email=x,{type:'email'}),field('Начальный пароль, минимум 12 символов','',x=>v.password=x,{type:'password'}),selectField('Роль','author',[['author','Автор'],['admin','Администратор']],x=>v.role=x),el('p',{class:'inline-help'},'Передайте начальный пароль сотруднику самостоятельно. Сброс пароля и почтовые приглашения будут добавлены отдельно.'));return()=>v;},async v=>{await api('/users',{method:'POST',body:v});render();toast('Пользователь создан');},'Создать аккаунт'),'primary','plus')),el('div',{class:'user-table-scroll'},table),el('p',{class:'notice'},'Администратор видит все курсы. Автор — свои и те, к которым ему предоставлен доступ.'));
}
function renderAuth(){
  const setup=state.session?.needsSetup,form=el('form',{class:'auth-form'}),values={name:'',email:'',password:'',setupToken:state.session?.setupKey||''};form.append(el('div',{class:'section-kicker'},setup?'Первый запуск':'Рабочее пространство'),el('h2',{},setup?'Создайте мастерскую':'С возвращением'),el('p',{},setup?'Создайте аккаунт администратора. Затем можно будет пригласить авторов и начать работу над курсами.':'Войдите, чтобы продолжить работу над курсами.'));
  if(setup)form.append(state.session?.setupKey?null:field('Ключ первоначальной настройки','',v=>values.setupToken=v,{type:'password',placeholder:'SETUP_TOKEN из файла .env'}),field('Ваше имя','',v=>values.name=v));
  form.append(field('Email','',v=>values.email=v,{type:'email'}),field(setup?'Пароль, минимум 12 символов':'Пароль','',v=>values.password=v,{type:'password'}));const error=el('p',{class:'dialog-error offscreen'}),submit=button(setup?'Создать аккаунт':'Войти',()=>form.requestSubmit(),'primary','arrow');form.append(error,submit,el('p',{class:'auth-foot'},'Course Studio · '+(state.session?.version||'1.1.0')+' · Постоянное сохранение'));
  if(setup&&!state.session.setupConfigured)form.append(el('p',{class:'notice'},'Для первого запуска создайте .env с SETUP_TOKEN. Инструкция находится в README проекта.'));
  form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;error.classList.add('offscreen');try{const r=await api(setup?'/setup':'/login',{method:'POST',body:values});state.csrf=r.csrf;const [courses,catalog]=await Promise.all([api('/courses'),api('/course-tags')]);state.user=r.user;state.courses=courses;state.tagCatalog=catalog;state.libraryQuery='';state.trainerQuery='';state.trainerView=undefined;state.tagFilters=[];state.libraryView=readLibraryView(preferenceStorage,state.user.id);state.page='library';render();}catch(err){error.textContent=err.message;error.classList.remove('offscreen');}finally{submit.disabled=false;}});
  app.append(el('main',{class:'auth-screen'},el('section',{class:'auth-story'},brand(),el('div',{class:'section-kicker'},'Знания, которые увлекают'),el('h1',{},'Каждый курс —\nновая история.'),el('p',{},'Собирайте красивые лонгриды, делитесь опытом и создавайте обучение со своим характером.'),workshopArt()),form));
}
window.addEventListener('beforeunload',e=>{if(state.dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&state.record){e.preventDefault();save();}});
try{state.session=await api('/session');state.user=state.session.user;state.csrf=state.session.csrf;if(!state.user)sessionTransport.setToken(null);if(state.user&&!state.session.needsAuthorName){app.replaceChildren(librarySkeleton());[state.courses,state.tagCatalog]=await Promise.all([api('/courses'),api('/course-tags')]);}render();}catch(e){app.replaceChildren(renderStartupError(e,{hosted:true}));report(e);}

function renderAuthorName(){
 const form=el('form',{class:'auth-form'}),error=el('p',{class:'dialog-error offscreen',role:'alert'});let name='';
 const submit=button('Открыть конструктор',()=>form.requestSubmit(),'primary','arrow');
 form.append(brand(),el('h1',{},'Как вас подписывать?'),el('p',{},'Имя будет видно в истории изменений. Оно сохранится на этом компьютере.'),field('Имя автора','',v=>name=v),error,submit);
 form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;try{const r=await api('/author-name',{method:'PUT',body:{name}});state.user=r.user;state.session.needsAuthorName=false;await loadLibrary();}catch(e){error.textContent=e.message;error.classList.remove('offscreen');}finally{submit.disabled=false;}});
 app.append(el('main',{class:'auth-screen desktop-welcome'},form));form.querySelector('input')?.focus();
}
function authorNameDialog(){formDialog('Имя автора',form=>{let name=state.user.name;form.append(field('Имя автора',name,v=>name=v),el('p',{class:'inline-help'},'Подпись для истории изменений. Email и пароль не нужны.'));return()=>({name});},async v=>{const r=await api('/author-name',{method:'PUT',body:v});state.user=r.user;render();toast('Подпись изменена');},'Сохранить');}

// Refresh shared libraries without replacing a course being edited or its draft.
let libraryRefresh=false;
setInterval(async()=>{if(!state.session?.offline||state.session.needsAuthorName||state.record||document.hidden||libraryRefresh||!['library','trainers','simulations'].includes(state.page)||document.querySelector('dialog[open]'))return;libraryRefresh=true;try{const rows=await api('/courses'),key=rows=>JSON.stringify(rows.map(r=>[r.id,r.revision,r.ownerName,r.sizeBytes,r.usedInCourses]));const current=state.page==='simulations'?state.simulations:state.page==='trainers'?state.trainers:state.courses,next=rows.filter(r=>state.page==='simulations'?r.kind==='software-simulation':state.page==='trainers'?r.kind==='dialogue-trainer':!['dialogue-trainer','software-simulation'].includes(r.kind));if(key(current||[])!==key(next)){if(state.page==='simulations')state.simulations=next;else if(state.page==='trainers')state.trainers=next;else state.courses=next;render({keepPixels:true});}}catch{}finally{libraryRefresh=false;}},3000);

function passwordDialog(){formDialog('Сменить пароль',form=>{const v={oldPassword:'',newPassword:''};form.append(field('Текущий пароль','',x=>v.oldPassword=x,{type:'password'}),field('Новый пароль, минимум 12 символов','',x=>v.newPassword=x,{type:'password'}),el('p',{class:'inline-help'},'Другие сеансы будут завершены.'));return()=>v;},async v=>{const r=await api('/password',{method:'POST',body:v});state.csrf=r.csrf;toast('Пароль изменён');},'Сменить пароль');}

function focusChapterGrip(id){requestAnimationFrame(()=>{const row=[...document.querySelectorAll('.chapter-row')].find(r=>r.dataset.chapterId===id);row?.querySelector('.chapter-drag')?.focus({preventScroll:true});});}
function chapterGrip(ch,index){return el('button',{class:'chapter-drag',type:'button',title:'Перетащить главу: '+ch.title,'aria-label':'Переместить главу: '+ch.title,'aria-describedby':'chapter-reorder-help','aria-pressed':'false',onkeydown:e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();moveChapter(index,e.key==='ArrowUp'?-1:1);}}},icon('grip'));}
function toggleSidebar(event){
 state.sidebarCollapsed=!state.sidebarCollapsed;writeSidebarPreference(preferenceStorage,state.sidebarCollapsed);
 document.querySelector('.shell')?.classList.toggle('sidebar-collapsed',state.sidebarCollapsed);
 const toggle=event.currentTarget,label=state.sidebarCollapsed?'Развернуть меню':'Свернуть меню';
 toggle.title=label;toggle.setAttribute('aria-label',label);toggle.setAttribute('aria-expanded',String(!state.sidebarCollapsed));
}
function sidebarView(){
 const collapsed=state.sidebarCollapsed;
 const nav=(label,ico,action,active=false)=>el('button',{class:'nav-button'+(active?' active':''),'aria-label':label,onclick:action},icon(ico),el('span',{class:'nav-label'},label));
 const toggle=el('button',{class:'icon-button sidebar-toggle',type:'button',title:collapsed?'Развернуть меню':'Свернуть меню','aria-label':collapsed?'Развернуть меню':'Свернуть меню','aria-expanded':String(!collapsed),'aria-controls':'studio-sidebar',onclick:toggleSidebar},icon('panel'));
 const sidebar=el('aside',{class:'sidebar',id:'studio-sidebar','aria-label':'Главное меню'},el('div',{class:'sidebar-header'},brand(),toggle),nav('Мои курсы','grid',loadLibrary,!['users','archive','trainers','simulations'].includes(state.page)&&!['dialogue-trainer','software-simulation'].includes(course()?.kind)));
 sidebar.append(nav('Мои диалоги','dialogue',loadTrainers,state.page==='trainers'||course()?.kind==='dialogue-trainer'));
 sidebar.append(nav('Мои симуляции','simulation',loadSimulations,state.page==='simulations'||course()?.kind==='software-simulation'));
 sidebar.append(nav('Архив курсов','trash',loadArchive,state.page==='archive'));
 if(state.user.role==='admin'&&!state.session?.offline)sidebar.append(nav('Пользователи','users',async()=>{if(await flush()){state.page='users';render();}},state.page==='users'));
 sidebar.append(el('div',{class:'sidebar-bottom'},el('div',{class:'user-row',title:state.user.name},el('div',{class:'avatar'},state.user.name.slice(0,2).toUpperCase()),el('div',{class:'user-copy'},el('strong',{},state.user.name),el('small',{},state.session?.offline?'Автор курсов':state.user.role==='admin'?'Администратор':'Автор курсов'))),...(state.session?.offline?[nav('Имя автора','edit',authorNameDialog)]:[nav('Сменить пароль','settings',passwordDialog),nav('Выйти','logout',async()=>{if(!await flush())return;try{await api('/logout',{method:'POST',body:{}});sessionTransport.setToken(null);state.csrf=null;state.user=null;state.record=null;state.session=await api('/session');render();}catch(e){report(e);}})])));
 return sidebar;
}

function registerAsset(c,asset){if(!c.assets.some(a=>a.id===asset.id))c.assets.push({id:asset.id,name:asset.name,mime:asset.mime});}
async function uploadImage(file,c=course()){
 if(file.size>(state.session?.limits?.imageBytes||25*1024*1024))throw Error('Изображение слишком большое');
 return api('/courses/'+c.id+'/assets',{method:'POST',raw:file,headers:{'Content-Type':file.type||(/\.svg$/i.test(file.name)?'image/svg+xml':'application/octet-stream'),'X-File-Name':encodeURIComponent(file.name)}});
}
async function uploadCanvasImage(c,holder,key,file,onChange){
 const current=source=>course()===c&&editable()&&holder[key]===source&&
  courseMediaEntries(c).some(entry=>entry.holder===holder&&entry.key===key);
 const previous=holder[key];
 if(!current(previous))return;
 const asset=await uploadImage(file,c);
 if(!current(previous))return;
 registerAsset(c,asset);
 holder[key]='asset:'+asset.id;
 onChange();
}
async function uploadMaterial(file,c=course(),video=false){
 const limit=(video?state.session?.limits?.videoBytes:state.session?.limits?.fileBytes)||(video?100:25)*1048576;if(file.size>limit)throw Error('Текущий лимит загрузки: '+fileSize(limit)+'. Для большого видео используйте прямую ссылку или видеосервис.');
 if(!file.size)throw Error('Файл пустой');
 if(video&&!/\.mp4$/i.test(file.name))throw Error('Для загрузки используйте MP4 с видео H.264 и звуком AAC.');
 return api('/courses/'+c.id+'/assets',{method:'POST',raw:file,headers:{'Content-Type':video?'video/mp4':'application/octet-stream','X-File-Name':encodeURIComponent(file.name)}});
}
function materialFields(block,video){
 const c=course(),content=block.content,box=el('div',{class:'media-fields'}),input=el('input',{type:'file',...(video?{accept:'.mp4,video/mp4'}:{}),'aria-label':video?'Загрузить видео MP4':'Загрузить файл'}),status=el('p',{class:'inline-help',role:'status'});
 const choose=async asset=>{if(course()!==c)return;registerAsset(c,asset);content.src='asset:'+asset.id;if(!video){content.filename=asset.name;if(!content.heading)content.heading=asset.name;}markChanged();render();};
 input.onchange=async()=>{if(!input.files[0])return;input.disabled=true;status.textContent='Загружаем файл…';try{await choose(await uploadMaterial(input.files[0],c,video));}catch(e){report(e);status.textContent=e.message;}finally{input.disabled=false;}};
 box.append(input,button('Выбрать из библиотеки',()=>{const items=el('div',{class:'asset-picker-grid'}),d=dialog(video?'Видео курса':'Файлы курса',items);libraryAssets(c).then(assets=>{const matching=assets.filter(a=>video?a.mime==='video/mp4':!a.mime.startsWith('image/')&&!a.mime.startsWith('video/'));items.replaceChildren(...matching.map(a=>button(a.name,()=>{d.close();choose(a);})));if(!matching.length)items.append(el('p',{},'Пока нет подходящих файлов'));}).catch(report);},'ghost'),status,el('p',{class:'inline-help'},'Текущий лимит: '+fileSize((video?state.session?.limits?.videoBytes:state.session?.limits?.fileBytes)||(video?100:25)*1048576)+(video?'. MP4 (H.264 / AAC). Большие ролики — по ссылке.':'. Название файла сохраняется при скачивании.')));
 if(video)box.append(field('YouTube, Rutube, Kinescope или прямая HTTPS-ссылка',content.src.startsWith('asset:')?'':content.src,v=>{content.src=v.trim();markChanged();updateCanvas();}));
 if(content.src)box.append(el('p',{class:'inline-help'},content.src.startsWith('asset:')?'Выбрано: '+(c.assets.find(a=>'asset:'+a.id===content.src)?.name||'Файл'):content.src));return box;
}
function replacementScope(src){return new Promise(resolve=>{
 let chosen=false,d;const finish=value=>{chosen=true;d.close();resolve(value);};
 d=dialog('Где заменить изображение?',el('div',{},el('p',{},`Это изображение используется ${mediaUsage(course(),src).length} раз. Вы хотите заменить его только здесь или во всём курсе, где оно встречается?`)),[button('Только здесь',()=>finish('local')),button('Во всём курсе',()=>finish('all'),'primary')]);
 d.addEventListener('close',()=>{if(!chosen)resolve(null);});
 });}
async function setMedia(content,key,src,asset,onChange,{localOnly=false,isCurrent=()=>true}={}){
 const c=course(),old=content[key]||'';if(old===src)return;
 const scope=!localOnly&&old&&mediaUsage(c,old).length>1?await replacementScope(old):'local';if(!scope||course()!==c||(content[key]||'')!==old||!isCurrent())return;
 if(asset){registerAsset(c,asset);if(localOnly)markChanged();}if(scope==='all')replaceMedia(c,old,src);else content[key]=src;onChange();if(!localOnly)document.querySelector('#properties')?.replaceChildren(propertiesPanel());
}
function mediaFields(label,content,onChange,key='src',options={}){
 const c=course(),file=el('input',{type:'file',accept:courseImageAccept,class:'input'}),status=el('p',{class:'inline-help',role:'status',hidden:''});
 file.addEventListener('change',async()=>{
  const image=file.files[0];if(!image)return;
  const previous=content[key];
  file.disabled=true;status.hidden=false;status.textContent='Загружаем изображение…';
  try{
   const asset=await uploadImage(image,c);
   if(course()===c&&content[key]===previous)await setMedia(content,key,'asset:'+asset.id,asset,onChange,options);
   status.hidden=true;
  }catch(e){status.textContent=e.message;}
  finally{file.disabled=false;file.value='';}
 });
 const url=el('input',{type:'url',class:'input',placeholder:'https://…','aria-label':'Или HTTPS-ссылка'});url.value=content[key]?.startsWith('asset:')?'':content[key]||'';
 url.addEventListener('change',async()=>{try{await setMedia(content,key,url.value,null,onChange,options);}catch(e){report(e);}});
 return el('div',{class:'media-fields'},el('label',{class:'field'},el('span',{},label),file),status,button('Выбрать из библиотеки',()=>pickLibraryAsset(asset=>setMedia(content,key,'asset:'+asset.id,asset,onChange,options)),'ghost','image'),el('label',{class:'field'},el('span',{},'Или HTTPS-ссылка'),url),content[key]?.startsWith('asset:')?el('p',{class:'inline-help'},'Файл хранится в библиотеке курса.'):null);
}
function deleteCanvasBlock(id){
 if(!editable()||chapter().kind==='final-test'||!removeBlock(chapter(),id))return;
 if(state.blockId===id)state.blockId=null;
 markChanged();paintCanvas();document.querySelector('#properties')?.replaceChildren(propertiesPanel());toast('Блок удалён. Ctrl+Z — восстановить.');
}
function refreshAccordion(editedBlockId=state.blockId){noteNewEntities(chapter());markChanged(changeGroup,true,editedBlockId);paintCanvas();document.querySelector('#properties')?.replaceChildren(propertiesPanel());paintInsertions();revealAuthorSelection();}
function dragGrip(label,className){return el('button',{class:'icon-button '+className,type:'button',title:label,'aria-label':label,'aria-pressed':'false'},icon('grip'));}
function flipCardsEditor(block){
 const c=block.content,box=el('div',{}),changed=()=>{markChanged();updateCanvas();};
 const height=field('Высота карточки, px',c.height,v=>{c.height=v;changed();},{type:'number',min:200,max:900});
 height.hidden=c.heightMode==='auto';
 box.append(selectField('Карточек в ряду',c.columns,[1,2,3,4].map(n=>[String(n),String(n)]),v=>{c.columns=Number(v);changed();}),
  selectField('Высота карточек',c.heightMode||'fixed',[['auto','Автоматически по содержимому'],['fixed','Задать вручную']],value=>{
   c.heightMode=value;height.hidden=value==='auto';changed();
  }),height,el('p',{class:'inline-help'},'Высота ограничена экраном. Длинное содержимое прокручивается внутри карточки.'));

 const cards=el('div',{class:'flip-cards-editor'});
 c.cards.forEach((card,index)=>{
  const panel=el('details',{class:'item-editor flip-card-editor','data-item-id':card.id,'data-ui-key':'flip-card:'+card.id,...(index===0?{open:''}:{})},el('summary',{},'Карточка '+(index+1)));
  panel.append(el('div',{class:'actions'},dragGrip('Перетащить карточку','sidebar-card-drag'),ib('copy','Копировать карточку с обеими сторонами',()=>{if(duplicateFlipCard(c,index)){noteInsertion(c.cards[index+1].id);refreshAccordion();}else toast('Максимум 100 карточек');}),ib('up','Поднять карточку',()=>{[c.cards[index-1],c.cards[index]]=[c.cards[index],c.cards[index-1]];refreshAccordion();},index===0),ib('down','Опустить карточку',()=>{[c.cards[index+1],c.cards[index]]=[c.cards[index],c.cards[index+1]];refreshAccordion();},index===c.cards.length-1),ib('trash','Удалить карточку',()=>{c.cards.splice(index,1);refreshAccordion();},c.cards.length===1)));
  for(const [side,label]of [['front','Лицевая сторона'],['back','Обратная сторона']])panel.append(el('h4',{},label),accordionItemEditor(block,card[side],index,{sidePath:`cards.${index}.${side}`}));
  cards.append(panel);
 });
 bindChapterDrag(cards,(source,target,placement)=>{if(reorderChapter(c.cards,source,target,placement))refreshAccordion();},{rowSelector:'.flip-card-editor',handleSelector:'.sidebar-card-drag',idKey:'itemId',directChildren:true,scrollElement:document.querySelector('#properties')});
 box.append(cards,addItemControl(block));return box;
}
function accordionItemEditor(block,item,index,{sidePath=null}={}){
 const itemPath=sidePath||`items.${index}`;
 const card=sidePath?el('div',{}):inspectorDisclosure('item:'+item.id,'Пункт '+(index+1)+' · '+item.title,index===0||state.inspectorNewItem===item.id);card.classList.add('item-editor','accordion-item-editor');card.dataset.itemId=item.id;const changed=()=>{markChanged();updateCanvas();};
 const textField=(label,content,key,path)=>{const node=field(label,content[key],v=>{content[key]=v;if(key==='title'&&!sidePath&&content===item)card.querySelector(':scope>summary').textContent='Пункт '+(index+1)+' · '+v;if(content.rich)delete content.rich[key];changed();},{multiline:key==='body'});node.querySelector('input,textarea').dataset.contentKey=path;if(key==='title')node.querySelector('input').maxLength=500;return node;};
 if(!sidePath)card.append(el('div',{class:'item-editor-heading'},dragGrip('Перетащить пункт','sidebar-item-drag'),el('strong',{},'Пункт '+(index+1)),el('div',{class:'actions'},ib('copy','Копировать пункт со всем содержимым',()=>{if(duplicateAccordionItem(block.content,index)){noteInsertion(block.content.items[index+1].id);refreshAccordion();}else toast('Максимум 100 пунктов');}),ib('up','Поднять пункт',()=>{const a=block.content.items;[a[index-1],a[index]]=[a[index],a[index-1]];refreshAccordion();},index===0),ib('down','Опустить пункт',()=>{const a=block.content.items;[a[index+1],a[index]]=[a[index],a[index+1]];refreshAccordion();},index===block.content.items.length-1),ib('trash','Удалить пункт',()=>{block.content.items.splice(index,1);refreshAccordion();},block.type==='tabs'&&block.content.items.length===1))),textField('Заголовок',item,'title',itemPath+'.title'));
 if(sidePath?.startsWith('cards.'))card.append(textField('Заголовок стороны (необязательно)',item,'title',itemPath+'.title'));
 const parts=el('div',{class:'accordion-parts-editor'});
 for(const [n,part]of (item.parts||[]).entries()){
  const partCard=inspectorDisclosure('part:'+part.id,(n+1)+'. '+partKinds[part.kind],n===0||state.inspectorNewPart===part.id);partCard.classList.add('accordion-part-editor');partCard.dataset.partId=part.id;const prefix=`${itemPath}.parts.${n}`;
  partCard.append(el('div',{class:'item-editor-heading'},dragGrip('Перетащить фрагмент','sidebar-part-drag'),el('strong',{},partKinds[part.kind]),el('div',{class:'actions'},ib('copy','Копировать фрагмент',()=>{const copy=duplicateAccordionPart(item,part.id);if(copy){refreshAccordion();selectAuthorElement(block.id,{itemId:item.id,partId:copy.id});}}),ib('up','Поднять фрагмент',()=>{[item.parts[n-1],item.parts[n]]=[item.parts[n],item.parts[n-1]];refreshAccordion();},n===0),ib('down','Опустить фрагмент',()=>{[item.parts[n+1],item.parts[n]]=[item.parts[n],item.parts[n+1]];refreshAccordion();},n===item.parts.length-1),ib('trash','Удалить фрагмент',()=>{item.parts.splice(n,1);refreshAccordion();}))));
  partCard.append(accordionPartFields(block,part,prefix,{changed,refresh:refreshAccordion}));parts.append(partCard);
 }
 bindChapterDrag(parts,(source,target,placement)=>{if(reorderChapter(item.parts,source,target,placement))refreshAccordion();},{rowSelector:'.accordion-part-editor',handleSelector:'.sidebar-part-drag',idKey:'partId',directChildren:true,scrollElement:document.querySelector('#properties')});
 card.append(parts,el('div',{class:'part-add-actions'},...Object.entries(partKinds).map(([kind,label])=>button('+ '+label,()=>{item.parts||=[];if(item.parts.length>=200)return toast('Максимум 200 фрагментов');const part=newAccordionPart(kind);state.inspectorNewPart=part.id;noteInsertion(part.id);item.parts.push(part);refreshAccordion();},'ghost'))));return card;
}
function accordionPartFields(block,part,prefix,{changed,refresh,mediaOptions}){
 const panel=el('div',{});
 const textField=(label,holder,key,path)=>{
  const input=field(label,holder[key]||'',value=>{holder[key]=value;if(holder.rich)delete holder.rich[key];changed();},{multiline:key==='body'});
  input.querySelector('input,textarea').dataset.contentKey=path;
  return input;
 };
  const partMediaFields=(label,holder,onChange,key)=>mediaFields(label,holder,onChange,key,mediaOptions);
  if(part.kind==='dialogue')panel.append(dialogueSettings(part,{field,selectField,mediaFields:partMediaFields,button,changed,refresh}));
  else if(part.kind==='table')panel.append(tableProperties(block,part,prefix+'.',{refresh,changed}));
  else if(part.kind==='image'){
   panel.append(partMediaFields('Изображение',part,refresh),field('Описание изображения',part.alt,v=>{part.alt=v;changed();}),textField('Подпись',part,'caption',prefix+'.caption'),selectField('Расположение',part.layout,[['full','Картинка на всю ширину'],['left','Картинка слева, текст справа'],['right','Картинка справа, текст слева']],v=>{part.layout=v;refresh();}));
   if(part.layout!=='full')panel.append(field('Ширина изображения, % (1–100)',part.imageWidth??50,v=>{part.imageWidth=v;changed();},{type:'number',min:1,max:100}),selectField('Выравнивание по вертикали',part.verticalAlign||'center',[['top','Сверху'],['center','По центру'],['bottom','Снизу']],v=>{part.verticalAlign=v;changed();}),textField('Заголовок рядом с картинкой (необязательно)',part,'heading',prefix+'.heading'),textField('Текст рядом с картинкой',part,'body',prefix+'.body'));
  }else{
   if(part.kind==='callout')panel.append(selectField('Формат акцента',part.variant||'accent',Object.entries(calloutPresets).map(([k,v])=>[k,v.label]),v=>{setCalloutPreset(part,v);refresh();}),selectField('Иконка',part.icon||'sparkle',Object.entries(calloutIcons).map(([k,v])=>[k,v||'Без иконки']),v=>{part.icon=v;changed();}),selectField('Кромки',part.edge||'left',[['left','Слева'],['top','Сверху'],['outline','Рамка'],['none','Без выделения']],v=>{part.edge=v;changed();}),textField('Заголовок акцента',part,'heading',prefix+'.heading'));
   panel.append(textField(part.kind==='list'?'Каждый пункт списка с новой строки':'Текст',part,'body',prefix+'.body'));
   if(part.kind==='list'){panel.append(selectField('Вид списка',part.ordered?'ordered':'bullet',[['bullet','Маркеры'],['ordered','Нумерация']],v=>{part.ordered=v==='ordered';refresh();}));if(part.ordered)panel.append(field('Начать нумерацию с',part.start??1,v=>{part.start=v;changed();},{type:'number',step:1,min:-2147483648,max:2147483647}));}
  }
  const base={...course().theme,...block.style,borderWidth:0,radius:0,shadow:'none',padding:part.kind==='callout'?20:0};
  const styles=el('details',{class:'part-style-settings','data-ui-key':'part-style:'+part.id},el('summary',{},'Оформление фрагмента'));part.style||={};styles.append(styleFields(part.style,base,(k,v)=>{part.style[k]=v;changed();},true),button('Сбросить оформление',()=>{part.style={};refresh();},'ghost'));
 panel.append(styles);return panel;
}
function editButtonHint(block,item,trigger){
 const doc=course(),chapterId=chapter().id,blockId=block.id,itemId=item.id;
 selectCanvasBlock(blockId);
 const lookup=()=>{
  if(course()?.id!==doc.id||chapter()?.id!==chapterId||!editable())return null;
  const current=chapter().blocks.find(candidate=>candidate.id===blockId);
  if(current?.type!=='button')return null;
  const index=current.content.buttons.findIndex(candidate=>candidate.id===itemId);
  const selectedItem=current.content.buttons[index];
  return selectedItem?.action==='hint'?{doc:course(),block:current,item:selectedItem,index}:null;
 };
 hintAuthor=openHintAuthor({
  lookup,trigger,historyControls,applyHistory,onChange:group=>markChanged(group),
  onImageFile:uploadCanvasImage,
  partFields:({block,index},part,position,handlers)=>accordionPartFields(block,part,
   `buttons.${index}.hint.parts.${position}`,{...handlers,mediaOptions:{isCurrent:()=>lookup()?.item.hint.parts.includes(part)}}),
  onClose:()=>{
   hintAuthor=null;
   if(course()?.id!==doc.id||chapter()?.id!==chapterId)return;
   paintCanvas();document.querySelector('#properties')?.replaceChildren(propertiesPanel());
   document.querySelector('#canvas [data-block-id="'+blockId+'"] .course-action-button[data-item-id="'+itemId+'"]')?.focus({preventScroll:true});
  }
 });
}
function coverDialog(){
 const c=course(),content=el('div',{class:'cover-settings'}),controls=el('div',{class:'cover-controls'}),previewBox=el('div',{class:'cover-live-preview'}),choices=el('div',{class:'cover-layout-grid'});let d;
 const ensure=()=>{c.cover||={src:'',alt:'',layout:'overlay',imageFit:'contain'};return c.cover;};
 function paintPreview(){
  const editing=editable(),onImageFile=(holder,key,file)=>uploadCanvasImage(c,holder,key,file,changed);
  const preview=renderCover(c,{editing,onImageFile});
  previewBox.replaceChildren(preview||el('div',{class:'cover-preview-empty'},'Обложка не задана'));
  for(const card of choices.children)card.classList.toggle('active',card.dataset.layout===(c.cover?.layout||'overlay'));
 }
 function changed(){markChanged();paintPreview();}
 if(editable()){
  const value=ensure();controls.append(mediaFields('Изображение обложки',value,changed),field('Описание изображения',value.alt,v=>{value.alt=v;changed();}));
  for(const [layout,label]of Object.entries(coverLayouts))choices.append(el('button',{type:'button',class:'cover-layout-choice','data-layout':layout,onclick:()=>{ensure().layout=layout;changed();}},el('span',{class:'cover-mini mini-'+layout,'aria-hidden':'true'},el('i',{class:'mini-image'}),el('i',{class:'mini-copy'},el('b',{},'Aa'),el('i',{}))),el('span',{},label)));
  controls.append(el('h3',{},'Макет обложки'),choices,selectField('Отображение изображения',value.imageFit||'contain',Object.entries(coverImageFits),v=>{value.imageFit=v;changed();}),el('p',{class:'inline-help'},'«Целиком» сохраняет всё изображение. «Заполнить» обрезает края по размеру рамки. «Растянуть» может изменить пропорции.'),button('Убрать обложку',()=>{delete c.cover;markChanged();d.close();},'ghost','trash'));
 }else controls.append(el('p',{},'Обложка курса доступна для изменения авторам.'));
 content.append(controls,previewBox);d=dialog('Обложка курса',content,[button('Готово',()=>{d.close();},'primary')],true);d.classList.add('cover-dialog');paintPreview();
 d.addEventListener('close',()=>{if(c.cover&&!c.cover.src){delete c.cover;if(editable())markChanged();}if(course()===c&&state.page==='editor')render();});
}

const fileSize=n=>n>=1048576?(n/1048576).toFixed(1)+' МБ':Math.ceil(n/1024)+' КБ';
async function libraryAssets(c=course()){return api('/courses/'+c.id+'/assets');}
function pickLibraryAsset(onPick){
 const c=course(),content=el('div',{class:'asset-picker-grid'},el('p',{},'Загружаем библиотеку…')),d=dialog('Изображения курса',content,[],true);
 libraryAssets(c).then(assets=>{if(!d.isConnected)return;assets=assets.filter(a=>a.mime.startsWith('image/'));content.replaceChildren(...assets.map(asset=>el('button',{class:'asset-picker-card',type:'button',onclick:()=>{d.close();Promise.resolve(onPick(asset)).catch(report);}},courseImage({src:'asset:'+asset.id,alt:asset.name,caption:''},{editing:true}),el('strong',{},asset.name))));if(!assets.length)content.append(el('p',{},'Пока нет загруженных изображений. Загрузите файл в блок или в библиотеку.'));}).catch(report);
}
function usageName(c,entry){
 if(entry.path==='cover.src')return 'Обложка курса';const matches=entry.path.match(/^chapters\.(\d+)\.blocks\.(\d+)/);if(!matches)return 'Изображение курса';const chapter=c.chapters[Number(matches[1])],block=chapter.blocks[Number(matches[2])];let label=chapter.title+' → '+blockRegistry.get(block.type).label;
 const item=entry.path.match(/items\.(\d+)/);if(item)label+=' → '+(block.content.items[Number(item[1])].title||block.content.items[Number(item[1])].heading||block.content.items[Number(item[1])].caption||('Пункт '+(Number(item[1])+1)));return label;
}
async function mutateLibraryAsset(asset,method,name){
 if(!await flush())throw Error('Сначала сохраните курс');const c=course(),snapshot=structuredClone(c);
 const transform=doc=>{if(method==='DELETE')removeCourseAsset(doc,asset.id);else {const meta=doc.assets.find(a=>a.id===asset.id);if(meta)meta.name=name;for(const ch of doc.chapters)for(const b of ch.blocks)if(b.type==='download'&&b.content.src==='asset:'+asset.id)b.content.filename=name;}};transform(snapshot);
 let result;try{result=await api('/courses/'+c.id+'/assets/'+asset.id,{method,body:{course:snapshot,revision:state.record.revision,...(name?{name}:{})}});}catch(e){if(e.status===409){state.conflict=true;renderConflict();}throw e;}
 if(course()!==c)return;transform(c);state.record.revision=result.revision;history.rewrite(transform);state.error=null;
 state.dirty=JSON.stringify(c)!==JSON.stringify(snapshot);if(state.dirty)markChanged(null,false);else {localStorage.removeItem(draftKey(c.id));updateSaveStatus();}render();
}
function renameLibraryAsset(asset){formDialog('Переименовать файл',form=>{const value={name:asset.name};form.append(field('Название файла',value.name,v=>value.name=v));return()=>value;},async value=>{if(!value.name.trim()||value.name.length>300)throw Error('Название: от 1 до 300 символов');await mutateLibraryAsset(asset,'PATCH',value.name.trim());},'Сохранить');}
function deleteLibraryAsset(asset){const uses=mediaUsage(course(),'asset:'+asset.id).length;formDialog('Удалить файл из курса?',form=>{form.append(el('p',{},`«${asset.name}» используется ${uses} раз. Материал будет убран из всех этих мест, а сам файл удалён. Восстановить удалённый файл через отмену изменений нельзя.`));return()=>({});},()=>mutateLibraryAsset(asset,'DELETE'),'Удалить файл');}
function replaceLibrarySource(src){const c=course(),meta=c.assets.find(a=>'asset:'+a.id===src),category=meta?.mime.startsWith('video/')?'video':meta&&!meta.mime.startsWith('image/')?'file':'image',file=el('input',{type:'file',...(category==='image'?{accept:'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg'}:category==='video'?{accept:'.mp4'}:{})});file.addEventListener('change',async()=>{if(!file.files[0])return;try{const asset=await (category==='image'?uploadImage(file.files[0],c):uploadMaterial(file.files[0],c,category==='video'));if(course()!==c)return;registerAsset(c,asset);for(const ch of c.chapters)for(const b of ch.blocks)if(b.type==='download'&&b.content.src===src){b.content.filename=asset.name;}const count=replaceMedia(c,src,'asset:'+asset.id);markChanged();render();toast(`Заменено в ${count} местах. Старый файл остаётся в библиотеке — его можно удалить, если он больше не нужен.`);}catch(e){report(e);}});file.click();}
function materialTabs(tab){return el('div',{class:'asset-tabs',role:'tablist','aria-label':'Тип материалов'},...Object.entries({images:'Картинки',files:'Файлы',videos:'Видео',tests:'Тесты',variables:'Переменные',search:'Поиск по курсу'}).map(([key,label])=>el('button',{type:'button',role:'tab','aria-selected':String(tab===key),class:'button '+(tab===key?'primary':'ghost'),onclick:()=>{state.assetTab=key;render();}},label)));}
function editLibraryTest(entry){
 const c=course(),found=findCourseTest(c,entry);if(!found){toast('Тест уже удалён');render();return;}let expected=JSON.stringify(found.block),sourceExpected=linkedSourceStamp(c,found.block);
 openTestEditor(found.block,{downloadFile:issueQuestionFile(c),course:c,theme:c.theme,location:entry.location,editable:editable(),field,selectField,button,mediaFields:(label,holder,change,key='src')=>mediaFields(label,holder,change,key,{localOnly:true}),stylePanel:(draft,change,refresh)=>el('div',{},el('div',{class:'panel-divider'}),el('h3',{},'Ширина блока'),widthFields(draft.style,c.theme,(k,v)=>{if(v===undefined)delete draft.style[k];else draft.style[k]=v;change();},true),el('h3',{},'Стиль блока'),styleFields(draft.style,c.theme,(k,v)=>{draft.style[k]=v;change();},true),button('Сбросить к теме',()=>{draft.style={};refresh();},'ghost')),onSave:async draft=>{
  if(course()!==c||!editable())throw Error('Курс или права доступа изменились. Откройте тест заново.');if(linkedSourceStamp(c,found.block)!==sourceExpected)throw Error('Связанный вопрос изменился. Откройте тест заново.');const candidate=structuredClone(c);if(!updateCourseTest(candidate,entry,draft,expected))throw Error('Тест уже изменён или удалён. Закройте окно и откройте его заново.');const errors=validateCourse(candidate);if(errors.length)throw Error('Проверьте настройки теста: '+errors.slice(0,2).map(e=>e.message).join('; '));if(!updateCourseTest(c,entry,draft,expected))throw Error('Тест изменён другим действием. Откройте его заново.');expected=JSON.stringify(findCourseTest(c,entry).block);sourceExpected=linkedSourceStamp(c,findCourseTest(c,entry).block);state.blockId=null;markChanged();if(!await flush())throw Error('Изменения оставлены в локальном черновике. Не удалось сохранить на сервере.');toast('Тест сохранён');
 },onClose:()=>{if(course()===c)render();}});
}
function deleteLibraryTest(entry){const c=course();if(!editable()||!findCourseTest(c,entry))return;confirmAction('Удалить тест «'+entry.title+'»?',entry.location+'. Тест и его вопросы будут удалены из курса. Действие можно отменить через Ctrl+Z. Загруженные картинки останутся в библиотеке.','Удалить тест',()=>{if(course()!==c||!editable())return;if(removeCourseTest(c,entry)){if(state.blockId===entry.blockId)state.blockId=null;if(!c.chapters.some(ch=>ch.id===state.chapterId))state.chapterId=c.chapters[0]?.id||null;markChanged();render();toast('Тест удалён. Ctrl+Z — восстановить.');}});}
function editCourseVariable(previous){
 const doc=course();
 if(!editable())return;
 if(!previous&&(doc.variables?.length||0)>=maxCourseVariables)return toast('Максимум '+maxCourseVariables+' переменных на курс.');
 formDialog(previous?'Изменить переменную':'Создать переменную',form=>{
  let name=previous?.name||'',type=previous?.type||'text';
  const values=el('div',{class:'variable-value-fields'});
  function paintValue(){
   const value=previous?.type===type?previous.value:'';
   const label=type==='percent'?'Значение, %':'Значение';
   const input=field(label,value,()=>{},type==='text'?{multiline:true,maxLength:4000}:type==='date'?{type:'date'}:{type:'number',step:'any',min:-1e12,max:1e12});
   values.replaceChildren(input);
   if(type==='currency')values.append(field('Код валюты',previous?.currency||'RUB',()=>{},{maxLength:3,placeholder:'RUB'}));
  }
  form.append(field('Имя переменной',name,value=>{name=value;},{maxLength:64,placeholder:'Например, Процент премии'}),
   selectField('Тип значения',type,Object.entries(variableTypes),value=>{type=value;paintValue();}),values,
   el('p',{class:'inline-help'},'Используйте буквы, цифры, пробелы, точку, дефис или подчёркивание. Имя начинается с буквы или подчёркивания.'));
  paintValue();
  return ()=>{
   const [input,currency]=values.querySelectorAll('input,textarea');
   const raw=input.value;
   if(type!=='text'&&!raw)throw Error('Введите значение переменной.');
   return {name:normalizeVariableName(name),type,value:type==='text'||type==='date'?raw:Number(raw),
    ...(type==='currency'?{currency:currency.value.trim().toUpperCase()}:{})};
  };
 },item=>{
  if(course()!==doc||!editable())throw Error('Курс уже изменился. Откройте настройки снова.');
  const next=structuredClone(doc),original=previous?next.variables[doc.variables.indexOf(previous)]:undefined;
  if(previous&&!original)throw Error('Переменная уже была изменена.');
  changeCourseVariable(next,item,original);
  const errors=validateCourse(next);if(errors.length)throw Error(errors[0].message);
  state.record.course=next;markChanged();render();
 });
}
function deleteCourseVariable(item,uses){
 const doc=course();
 if(uses.length)return toast('Переменная используется в курсе. Уберите её вставки перед удалением.');
 confirmAction('Удалить переменную «'+item.name+'»?','Удаление можно отменить через Ctrl+Z.','Удалить',()=>{
  if(course()!==doc||!editable())return;
  if(courseVariableUses(doc,item.name).length)throw Error('Переменная используется в курсе.');
  doc.variables=doc.variables.filter(value=>value!==item);markChanged();render();
 });
}
function mediaLibraryPage(){
 const tab=state.assetTab||'images';if(tab==='variables')return variableLibrary(course(),{tabs:materialTabs(tab),editable:editable(),button,onEdit:editCourseVariable,onDelete:deleteCourseVariable});if(tab==='search')return searchLibraryPage();if(tab==='tests')return testLibraryPage(course(),{tabs:materialTabs(tab),editable:editable(),onEdit:editLibraryTest,onDelete:deleteLibraryTest});const category=a=>a.mime?.startsWith('image/')?'images':a.mime?.startsWith('video/')?'videos':'files';
 const cleanup=button('Удалить неиспользуемые файлы',cleanupUnusedFiles,'danger library-cleanup','trash');cleanup.hidden=true;
 const c=course(),main=el('main',{class:'main studio-pilot media-library-page'}),summary=el('p',{class:'subtitle'},'Загружаем материалы…'),grid=el('div',{class:'media-library-grid'}),file=el('input',{type:'file',...(tab==='images'?{accept:'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg'}:tab==='videos'?{accept:'.mp4,video/mp4'}:{}),hidden:''});
 file.addEventListener('change',async()=>{if(!file.files[0])return;try{const asset=await (tab==='images'?uploadImage(file.files[0],c):uploadMaterial(file.files[0],c,tab==='videos'));if(course()!==c)return;registerAsset(c,asset);markChanged();render();toast(asset.deduplicated?'Этот файл уже есть в библиотеке. Копия не создана.':'Материал добавлен в библиотеку.');}catch(e){report(e);}});
 main.append(el('div',{class:'heading-row'},el('div',{},el('h1',{class:'page-title'},'Библиотека'),summary),editable()?el('div',{class:'actions'},cleanup,button(tab==='images'?'Загрузить изображение':tab==='videos'?'Загрузить видео':'Загрузить файл',()=>file.click(),'primary','upload')):null),file,el('details',{class:'library-usage-help'},el('summary',{},'Как работают материалы курса'),el('p',{class:'inline-help'},'Один файл может использоваться в нескольких местах. Замена из библиотеки действует во всём курсе. При замене в отдельном блоке можно выбрать область замены.')),grid);
 main.insertBefore(materialTabs(tab),grid);
 function assetActions(asset,src,external){
  const type=category(asset),url=external?src:'/api/assets/'+asset.id;
  const link=(text,iconName,attrs)=>el('a',{class:'button ghost',...attrs},icon(iconName),text);
  const download=link('Скачать','download',{href:url,download:asset.name});
  let open;
  if(type==='images'){
   open=button('Открыть',event=>openLightbox(src,asset.name,{anchor:event.currentTarget}),'ghost','image');
  }else if(type==='videos'){
   open=button('Смотреть',()=>{
    const player=external?renderVideo({src,heading:'',body:'',lockSeek:false,allowDownload:false},{editing:true},(tag,text)=>text?el(tag,{},text):null)
     :el('video',{class:'asset-preview-video',src:url,controls:'',playsinline:'',preload:'metadata','aria-label':asset.name});
    dialog(asset.name,player,[external?link('Открыть источник','play',{href:url,target:'_blank',rel:'noopener noreferrer'}):download.cloneNode(true)],true);
   },'ghost','play');
  }else if(/\.(pdf|txt|csv|log|md|json)$/i.test(asset.name)){
   open=link('Открыть','file',{href:url+'?preview=1',target:'_blank',rel:'noopener noreferrer'});
  }else{
   open=button('Открыть',()=>dialog(asset.name,el('p',{},'Скачайте файл и откройте его в подходящей программе.'),[download.cloneNode(true)]),'ghost','file');
  }
  const saveLink=external?link('Источник','link',{href:url,target:'_blank',rel:'noopener noreferrer'}):download;
  return el('div',{class:'asset-card-actions asset-card-access'},open,saveLink);
 }
 function assetCard(asset,src,external=false){
  const type=category(asset),uses=mediaUsage(c,src),card=el('article',{class:'media-library-card','data-media-category':type});
  const details=uses.length?el('details',{class:'asset-usage','data-ui-key':'asset-usage:'+src},
   el('summary',{},uses.length+' использований'),el('ul',{},...uses.map(entry=>el('li',{},usageName(c,entry))))):el('p',{class:'asset-file-meta'},'Не используется');
  card.append(el('div',{class:'asset-card-image'},type==='images'?courseImage({src,alt:asset.name,caption:''}):el('div',{class:'document-badge'},icon(type==='videos'?'play':'file'))),
   el('div',{class:'asset-card-body'},el('h3',{title:asset.name},asset.name),el('div',{class:'asset-file-meta'},external?'Внешний источник':(type==='images'?asset.mime.replace('image/','').toUpperCase():type==='videos'?'MP4':fileBadge(asset.name))+' · '+fileSize(asset.size||0)),details),assetActions(asset,src,external));
  if(editable()&&!(external&&type==='videos'))card.append(el('div',{class:'asset-card-actions'},
   ib('image','Заменить во всём курсе',()=>replaceLibrarySource(src),false,'Заменить'),...(external?[button('Убрать из курса',()=>{replaceMedia(c,src,'');markChanged();render();},'ghost','trash')]:[ib('edit','Переименовать файл',()=>renameLibraryAsset(asset),false,'Переименовать'),ib('trash','Удалить файл',()=>deleteLibraryAsset(asset),false,'Удалить')])));
  return card;
 }
 libraryAssets(c).then(assets=>{if(!grid.isConnected||course()!==c)return;const external=[...new Set(courseMediaEntries(c).filter(e=>{const m=e.path.match(/^chapters\.(\d+)\.blocks\.(\d+)\./);return !m||!['video','download'].includes(c.chapters[Number(m[1])].blocks[Number(m[2])].type);}).map(e=>e.holder[e.key]).filter(src=>src.startsWith('https:')))];const externalVideos=new Map();
  for(const block of c.chapters.flatMap(ch=>ch.blocks)){
   if(block.type==='video'&&block.content.src.startsWith('https:')&&!externalVideos.has(block.content.src))
    externalVideos.set(block.content.src,block.content.heading||new URL(block.content.src).hostname);
  }const total=assets.reduce((n,a)=>n+(a.size||0),0),usedSources=new Set(courseMediaEntries(c).map(e=>e.holder[e.key])),unused=assets.filter(a=>!usedSources.has('asset:'+a.id)).length;cleanup.hidden=!unused;cleanup.textContent='Удалить неиспользуемые: '+unused;summary.textContent=`Загружено материалов: ${assets.length} · ${fileSize(total)} · Внешних изображений: ${external.length} · Внешних видео: ${externalVideos.size}`;
  const cards=assets.filter(a=>category(a)===tab).map(asset=>assetCard(asset,'asset:'+asset.id));
  if(tab==='images')for(const src of external)cards.push(assetCard({name:'Внешнее изображение',mime:'image/*'},src,true));
  if(tab==='videos')for(const [src,name]of externalVideos)cards.push(assetCard({name,mime:'video/*'},src,true));
  grid.replaceChildren(...cards);
  if(!cards.length)grid.append(el('div',{class:'media-library-empty'},el('h3',{},tab==='images'?'Пока нет изображений':tab==='videos'?'Пока нет видео':'Пока нет документов'),
   el('p',{},'Загрузите файл здесь или добавьте его в блок курса.'),
   editable()?button(tab==='images'?'Загрузить изображение':tab==='videos'?'Загрузить видео':'Загрузить файл',()=>file.click(),'primary','upload'):null));

 }).catch(e=>{summary.textContent='Не удалось загрузить библиотеку';report(e);});return main;
}

function shareLinkPanel(){
 const c=course(),panel=el('section',{class:'share-link-panel'},el('p',{},'Проверяем доступ по ссылке…'));
 async function paint(method='GET',body){try{
  const value=await api('/courses/'+c.id+'/share',{method,...(body?{body}:{})});if(!panel.isConnected)return;
  panel.replaceChildren(el('h3',{},'Просмотр по ссылке'),el('p',{},value.enabled?'Любой получатель этой ссылки может просматривать курс без входа. Редактирование по ссылке недоступно.':'Включите ссылку, чтобы отправить курс на просмотр без входа в конструктор.'));
  if(value.enabled){const input=el('input',{class:'input',type:'text',readonly:'',value:new URL(value.path,location.origin).href,'aria-label':'Ссылка на просмотр курса'});panel.append(input,el('div',{class:'actions'},button('Скопировать ссылку',()=>copyLink(input),'','copy'),el('a',{class:'button ghost',href:input.value,target:'_blank',rel:'noopener noreferrer'},'Открыть курс'),button('Отключить ссылку',()=>paint('DELETE'),'ghost'),button('Создать новую ссылку',()=>paint('POST',{rotate:true}),'ghost')));}
  else panel.append(button('Включить доступ по ссылке',()=>paint('POST',{}),'primary','play'));
 }catch(e){report(e);}}
 queueMicrotask(()=>paint());return panel;
}
async function cleanupUnusedFiles(event){
 const control=event?.currentTarget;if(control)control.disabled=true;
 try{if(!await flush())return;const c=course(),result=await api('/courses/'+c.id+'/assets/cleanup',{method:'POST',body:{revision:state.record.revision}});if(course()!==c)return;if(!result.count){toast('Неиспользуемых файлов нет');return;}
  const clean=doc=>{for(const id of result.removed)removeCourseAsset(doc,id);};clean(c);history.rewrite(clean);state.record.revision=result.revision;state.dirty=JSON.stringify(c)!==JSON.stringify(result.course);state.error=null;if(state.dirty)markChanged(null,false);else {localStorage.removeItem(draftKey(c.id));updateSaveStatus();}render();toast(`Удалено файлов: ${result.count}. Освобождено ${fileSize(result.bytes)}.`);
 }catch(e){if(e.status===409){state.conflict=true;renderConflict();}report(e);}finally{if(control)control.disabled=false;}
}

async function deliveryDownload(format,compression){
 if(!await refreshLinkedCourse())return;
 const path='/courses/'+course().id+'/package-link',revision=state.record.revision;
 return deliveryDownloadDialog(options=>api(path,{method:'POST',body:{format,revision,...options}}),compression);
}

function codeCompletionHelp(){return el('div',{class:'code-api-help'},el('h4',{},'Как открыть продолжение курса'),el('p',{},'Включите «Обязательный для изучения» и вызовите команду в тот момент, когда ваше задание выполнено:'),el('pre',{},el('code',{},'CourseStudio.complete();')),el('p',{},'Пример для поля JavaScript:'),el('pre',{},el('code',{},'document.querySelector("#done").addEventListener("click", () => {\n  CourseStudio.complete();\n});')),el('p',{class:'inline-help'},'В HTML добавьте <button id="done">Завершить задание</button>. Вместо кнопки можно вызвать команду после любого нужного условия. Не вызывайте её сразу при загрузке, если пользователь должен сначала выполнить задание. Команда доступна также в <script> внутри HTML, работает в предпросмотре и HTML/SCORM-экспорте. Повторный вызов безопасен. В редакторе прохождение не засчитывается.'));}
function searchLibraryPage(){const c=course();if(state.courseSearch?.courseId!==c.id)state.courseSearch={courseId:c.id,query:'',replacement:'',caseSensitive:false};return courseSearchPage(c,{tabs:materialTabs('search'),model:state.courseSearch,editable:editable(),blockLabel:type=>blockRegistry.get(type)?.label||type,onReplace:(entry,query,replacement,options)=>changeSearchText(entry,next=>replaceEntryMatch(next,entry,query,replacement,options)),onEdit:entry=>openSearchTextEditor(c,entry,{onOpen:openSearchLocation,onSave:({value,rich,expected})=>changeSearchText(entry,next=>{const t=resolveTextEntry(next,entry);if(!t||t.holder[t.key]!==expected)throw Error('Текст изменился. Закройте окно и повторите поиск.');t.holder[t.key]=value;if(rich){t.holder.rich||={};t.holder.rich[t.key]=rich;}})}),onOpen:openSearchLocation});}
function changeSearchText(entry,change){if(!editable())throw Error('Нужны права редактирования курса.');const next=structuredClone(course());change(next);synchronizeQuestions(next,entry.blockId);const errors=validateCourse(next);if(errors.length)throw Error('Не удалось применить правку: '+errors[0].message);state.record.course=next;state.blockId=entry.blockId||null;markChanged(null);render();toast('Текст обновлён. Ctrl+Z — отменить.');}
function openSearchLocation(entry){const c=course();if(entry.scope==='course'){state.tab='structure';render();return;}const ch=c.chapters.find(ch=>ch.id===entry.chapterId);if(!ch)return;state.chapterId=ch.id;state.blockId=entry.blockId||null;state.tab='content';state.searchReturn=true;render();queueMicrotask(()=>{const root=entry.blockId?document.querySelector('#canvas [data-block-id="'+entry.blockId+'"]'):document.querySelector('#canvas .chapter-heading');if(!root)return;const richIndex=entry.path.indexOf('rich'),path=(richIndex<0?entry.path:[...entry.path.slice(0,richIndex),entry.path[richIndex+1]]).join('.');if(entry.blockType==='tabs'&&entry.path[0]==='items')root.querySelector('[data-tab-index="'+entry.path[1]+'"]')?.click();if(entry.blockType==='flip-cards'&&entry.path[0]==='cards'&&entry.path[2]==='back')root.querySelectorAll('.flip-card')[entry.path[1]]?.querySelector('[aria-label="Перевернуть карточку"]')?.click();let field=[...root.querySelectorAll('[data-rich-path]')].find(n=>n.dataset.richPath===(entry.scope==='chapter'?'chapter.':'')+path&&n.getClientRects().length);if(!field&&entry.path[0]==='questions')field=[...root.querySelectorAll('[data-rich-path]')].find(n=>n.dataset.richPath.startsWith('questions.'+entry.path[1]+'.')&&n.getClientRects().length);if(!field)field=[...document.querySelectorAll('#properties [data-content-key]')].find(n=>n.dataset.contentKey===path);(field||root).scrollIntoView({block:'center',behavior:'smooth'});if(field){field.focus({preventScroll:true});field.classList.add('search-location-highlight');if(field.tagName==='TEXTAREA'||field.tagName==='INPUT'){const match=textMatches(field.value,state.courseSearch?.query||'',state.courseSearch||{})[0];if(match)field.setSelectionRange(match.from,match.to);}if(entry.blockType==='code'&&matchMedia('(max-width:800px)').matches)showMobileProperties();}});}

function embedSourceEditor(block){const c=block.content,input=el('textarea',{class:'input code-input',rows:6,'aria-label':'Ссылка или код iframe',placeholder:'https://… или <iframe src="https://…"></iframe>'}),error=el('p',{class:'dialog-error',role:'alert',hidden:''}),box=el('div',{class:'embed-source-editor'});input.value=c.url;box.append(el('label',{class:'field'},el('span',{},'Ссылка или код iframe'),input),button('Применить вставку',()=>{try{Object.assign(c,parseEmbedInput(input.value));markChanged();render();toast('Вставка обновлена');}catch(e){error.textContent=e.message;error.hidden=false;}},'primary','check'),error,el('p',{class:'inline-help'},'Вставьте iframe целиком и нажмите «Применить вставку». Адрес, высота, название, разрешение полноэкранного просмотра и политика referrer будут распознаны автоматически. Ширину из кода не используем: вставка адаптируется к экрану.'),selectField('Полноэкранный просмотр',c.allowFullscreen!==false?'yes':'no',[['yes','Разрешить'],['no','Отключить']],v=>{c.allowFullscreen=v==='yes';markChanged();updateCanvas();}),selectField('Передача адреса страницы сервису',c.referrerPolicy||'no-referrer',Object.entries(embedReferrers),v=>{c.referrerPolicy=v;markChanged();updateCanvas();}));if(c.url)box.append(el('p',{class:'inline-help embed-source-url'},'Источник: '+c.url));return box;}

async function loadTrainers(){if(!await flush())return;const stopLoading=showLibraryLoading('Загружаем диалоги');try{state.trainers=(await api('/courses')).filter(c=>c.kind==='dialogue-trainer');state.page='trainers';state.record=null;state.conflict=false;render();}catch(e){report(e);}finally{stopLoading();}}
function trainersPage(){const main=el('main',{class:'main studio-pilot studio-library studio-library-page trainer-library-page'},libraryHeading('Мои диалоги','Создавайте истории, в которых каждое решение меняет разговор.',[button('Загрузить',importTrainer,'','upload'),button('Создать диалог',()=>newTrainerDialog(),'primary','plus')]));
 main.append(trainerLibraryBrowser({entries:state.trainers||[],query:state.trainerQuery||'',view:state.trainerView||readLibraryView(preferenceStorage,'dialogues:'+state.user.id),sort:readLibrarySort(preferenceStorage,'dialogues:'+state.user.id),button,icon,onOpen:openCourse,onCreate:()=>newTrainerDialog(),onArchive:confirmArchive,onCopy:copyTrainerProject,onState:({query,view,sort})=>{state.trainerQuery=query;state.trainerView=view;writeLibrarySort(preferenceStorage,'dialogues:'+state.user.id,sort);writeLibraryView(preferenceStorage,'dialogues:'+state.user.id,view);},formatSize:courseMegabytes,formatDate:date}));main.append(el('div',{class:'library-example-action'},button('Открыть пример диалога',()=>newTrainerDialog(true),'ghost','play')));return main;}

async function importTrainer(){
 if(!await flush())return;
 openSourceImport({mode:'trainer',limits:state.session?.limits,onImportFile:async(file,onProgress)=>{onProgress('Создаём тренажёр и добавляем материалы…');const record=await api('/trainer-import',{method:'POST',raw:file,headers:{'Content-Type':/\.zip$/i.test(file.name)?'application/zip':'application/json'}});noteInsertion(record.course.id);await openCourse(record.course.id);toast('Диалоговый тренажёр импортирован');}});
}
function newTrainerDialog(demo=false){formDialog(demo?'Пример диалога':'Новый диалог',form=>{const input=el('input',{class:'input',required:'',maxlength:300,value:demo?'Разговор с клиентом':'Новый диалог'});form.append(el('label',{class:'field'},el('span',{},'Название'),input));return()=>input.value.trim();},async title=>{if(!title)throw Error('Введите название');const doc=newCourse(title);doc.kind='dialogue-trainer';const b=newBlock('dialogue-trainer');b.content.title=title;doc.chapters[0].blocks=[b];const r=await api('/courses',{method:'POST',body:{course:doc}});await openCourse(r.course.id);if(demo){await addTrainerDemo();} },'Создать');}
function trainerPreview(){dialog('Предпросмотр · '+course().title,renderTrainer(course().chapters[0].blocks[0].content),[],true);}
async function editEmbeddedDialogue(block,trigger){
 const current=course();
 trigger.disabled=true;
 try{
  if(!await flush()||course()!==current)return;
  const result=await api('/courses/'+current.id+'/dialogues/'+block.id,{method:'POST',body:{revision:state.record.revision}});
  if(course()!==current)return;
  await openCourse(result.id);
  if(result.created&&course()?.id===result.id)toast('Тренажёр добавлен в «Мои диалоги» и связан с курсом');
 }catch(error){report(error);}
 finally{trigger.disabled=false;}
}
function trainerPage(){const content=course().chapters[0].blocks[0].content;return el('div',{},el('div',{class:'editor-toolbar'},el('span',{class:'save-status'}),historyControls(),button('Назад к диалогам',loadTrainers),state.trainerReturn?button('Сохранить и добавить в курс',finishTrainerReturn,'primary'):null),trainerEditor(content,{field,selectField,button,mediaFields,editable:editable(),changed:()=>{course().title=content.title;markChanged();},onPreview:node=>dialog('Предпросмотр диалога',node,[],true),onResources:()=>trainerPicker(null,true),onStock:refresh=>trainerStockDialog(refresh)}));}
async function finishTrainerReturn(){if(!await flush())return;const source={id:course().id,revision:state.record.revision},target=state.trainerReturn;state.trainerReturn=null;await openCourse(target.id);if(course()?.id!==target.id)return;state.chapterId=target.chapterId;state.tab='content';try{await attachTrainer(source,target.beforeId);}catch(e){report(e);}}
async function attachTrainer(source,beforeId=null,resourcesOnly=false){if(!await flush())return;const id=course().id,ch=chapter()?.id,tab=state.tab;const result=await api('/trainers/'+source.id+'/copy',{method:'POST',body:{sourceRevision:source.revision,targetCourseId:id,targetRevision:state.record.revision,chapterId:ch,beforeId,resourcesOnly}});await openCourse(id,true);state.chapterId=ch;state.tab=resourcesOnly?'structure':tab;state.blockId=result.blockId;noteInsertion(result.blockId);render();toast(resourcesOnly?'Локации и персонажи скопированы':'Связанный диалог добавлен в курс');}
async function trainerPicker(beforeId=null,resourcesOnly=false){if(!await flush())return;const target=course(),list=el('div',{class:'trainer-picker'});let d;try{const entries=(await api('/courses')).filter(c=>c.kind==='dialogue-trainer'&&c.id!==target.id&&c.canEdit);for(const c of entries)list.append(button(c.title,async()=>{if(course()!==target)return;try{await attachTrainer(c,beforeId,resourcesOnly);d.close();}catch(e){report(e);}},'','book'));if(!entries.length)list.append(el('p',{},'Пока нет диалогов.'));d=dialog(resourcesOnly?'Библиотека другого диалога':'Выберите диалоговый тренажёр',list,resourcesOnly?[]:[button('Создать новый',()=>{state.trainerReturn={id:target.id,chapterId:chapter()?.id,beforeId};d.close();newTrainerDialog();},'primary')]);}catch(e){report(e);}}

async function addTrainerDemo(){try{await addDemoToTrainer(course(),async file=>{const asset=await uploadImage(file);registerAsset(course(),asset);return 'asset:'+asset.id;});markChanged();await save();render();}catch(e){report(e);}}

async function refreshLinkedCourse(){if(!await flush())return false;const id=course()?.id;if(!id)return false;try{const latest=await api('/courses/'+id);if(course()?.id!==id)return false;if(latest.revision!==state.record.revision){state.record=latest;history.reset(course());render();}return true;}catch(e){report(e);return false;}}

function trainerStockDialog(refresh){const doc=course(),content=doc.chapters[0].blocks[0].content;openTrainerStockPicker({onSelect:async(kind,id,onProgress)=>{if(course()!==doc||!editable())throw Error('Откройте тренажёр заново');await importTrainerStock(content,kind,id,{maxImageBytes:state.session?.limits?.imageBytes,onProgress,upload:async file=>{const asset=await uploadImage(file,doc);registerAsset(doc,asset);return 'asset:'+asset.id;}});markChanged();if(!await save())throw Error('Материалы добавлены, но тренажёр не удалось сохранить. Проверьте сообщение сохранения.');refresh();toast('Материал добавлен. Его можно редактировать и дополнять своими позами.');}});}

async function loadSimulations(){if(!await flush())return;const stop=showLibraryLoading('Загружаем симуляции');try{state.simulations=(await api('/courses')).filter(c=>c.kind==='software-simulation');state.page='simulations';state.record=null;state.conflict=false;render();}catch(e){report(e);}finally{stop();}}
function simulationsPage(){const main=el('main',{class:'main studio-pilot studio-library studio-library-page trainer-library-page simulation-library-page'},libraryHeading('Мои симуляции','Загрузите скриншоты или запишите действия в программе.',[button('Загрузить JSON / ZIP',importCourse,'','upload'),button('Создать симуляцию',newSimulationDialog,'primary','plus')]));main.append(trainerLibraryBrowser({kind:'simulation',entries:state.simulations||[],query:state.simulationQuery||'',view:state.simulationView||readLibraryView(preferenceStorage,'simulations:'+state.user.id),sort:readLibrarySort(preferenceStorage,'simulations:'+state.user.id),button,icon,onOpen:openCourse,onCreate:newSimulationDialog,onArchive:confirmArchive,onCopy:copyTrainerProject,onState:({query,view,sort})=>{state.simulationQuery=query;state.simulationView=view;writeLibrarySort(preferenceStorage,'simulations:'+state.user.id,sort);writeLibraryView(preferenceStorage,'simulations:'+state.user.id,view);},formatSize:courseMegabytes,formatDate:date}));return main;}
function newSimulationDialog(){formDialog('Новая симуляция',form=>{const values={title:'Новая симуляция',mode:'theory'};form.append(field('Название симуляции',values.title,v=>values.title=v,{maxLength:300}),selectField('Режим',values.mode,[['theory','Теория — показываем и учим'],['practice','Практика — проверяем действия']],v=>values.mode=v));return()=>values;},async values=>{if(!values.title.trim())throw Error('Введите название');const doc=newCourse(values.title.trim());doc.kind='software-simulation';const block=newBlock('software-simulation');block.content.title=doc.title;block.content.mode=values.mode;doc.chapters[0].blocks=[block];const record=await api('/courses',{method:'POST',body:{course:doc}});await openCourse(record.course.id);},'Создать');}
function simulationPreview(){dialog('Предпросмотр · '+course().title,renderSimulation(course().chapters[0].blocks[0].content),[],true);}
function simulationPage(){const doc=course(),content=doc.chapters[0].blocks[0].content;state.simulationUI??={};state.simulationUI[doc.id]??={};return el('div',{class:'simulation-project'},el('div',{class:'editor-toolbar'},el('span',{class:'save-status'}),historyControls(),button('Назад к симуляциям',loadSimulations),state.simulationReturn?button('Сохранить и добавить в курс',finishSimulationReturn,'primary'):null),editable()?simulationEditor(content,{field,selectField,button,dialog,onRecord:recordSimulation,isCurrent:()=>course()===doc,ui:state.simulationUI[doc.id],report,onChange:()=>{if(course()!==doc)return;doc.title=content.title;doc.description=content.intro.slice(0,10000);const crumb=document.querySelector('.breadcrumb strong');if(crumb)crumb.textContent=doc.title;markChanged();},onUpload:async file=>{if(course()!==doc)throw Error('Открыт другой проект');const asset=await uploadImage(file,doc);if(course()!==doc)throw Error('Открыт другой проект');registerAsset(doc,asset);return 'asset:'+asset.id;}}):el('main',{class:'main'},el('p',{class:'notice'},'Только просмотр'),renderSimulation(content)));}
async function attachSimulation(source,beforeId=null){if(!await flush())return;const id=course().id,ch=chapter()?.id,tab=state.tab,result=await api('/simulations/'+source.id+'/copy',{method:'POST',body:{sourceRevision:source.revision,targetCourseId:id,targetRevision:state.record.revision,chapterId:ch,beforeId}});await openCourse(id,true);state.chapterId=ch;state.tab=tab;state.blockId=result.blockId;noteInsertion(result.blockId);render();toast('Симуляция добавлена в курс');}
async function simulationPicker(beforeId=null){if(!await flush())return;const target=course(),list=el('div',{}),search=el('input',{type:'search',class:'input',placeholder:'Найти симуляцию…','aria-label':'Найти симуляцию'}),items=el('div',{class:'trainer-picker'});let d;try{const entries=(await api('/courses')).filter(c=>c.kind==='software-simulation'&&c.canEdit);const paint=()=>{const needle=search.value.trim().toLocaleLowerCase('ru'),matches=entries.filter(c=>c.title.toLocaleLowerCase('ru').includes(needle));items.replaceChildren(...matches.map(c=>button(c.title,async()=>{if(course()!==target)return;try{await attachSimulation(c,beforeId);d.close();}catch(e){report(e);}},'','simulation')));if(!matches.length)items.append(el('p',{},'Симуляции не найдены.'));};search.addEventListener('input',paint);list.append(search,items);paint();d=dialog('Выберите симуляцию',list,[button('Создать новую',()=>{state.simulationReturn={id:target.id,chapterId:chapter()?.id,beforeId};d.close();newSimulationDialog();},'primary')]);}catch(e){report(e);}}
async function finishSimulationReturn(){if(!await flush())return;const source={id:course().id,revision:state.record.revision},target=state.simulationReturn;state.simulationReturn=null;await openCourse(target.id);if(course()?.id!==target.id)return;state.chapterId=target.chapterId;state.tab='content';try{await attachSimulation(source,target.beforeId);}catch(e){report(e);}}

async function copyTrainerProject(entry){if(!await flush())return;try{const result=await api('/courses/'+entry.id+'/copy',{method:'POST',body:{}});if(entry.kind==='software-simulation')await loadSimulations();else await loadTrainers();noteInsertion(result.course.id);toast('Копия создана: '+result.course.title);}catch(error){report(error);}}

async function recordSimulation(){if(!await flush())return;const doc=course();if(doc?.kind!=='software-simulation'||!editable())return;try{await recordingDialog({api,course:doc,revision:state.record.revision,button,dialog,report,onComplete:async result=>{if(course()?.id!==doc.id)return;state.simulationUI[doc.id]={slideId:result.firstSlideId||null};await openCourse(doc.id,true);toast('Запись добавлена в симуляцию');},onImport:async file=>{if(course()?.id!==doc.id)throw Error('Открыта другая симуляция');if(!await refreshLinkedCourse())throw Error('Не удалось обновить симуляцию');return api('/courses/'+doc.id+'/recording-import',{method:'POST',raw:file,headers:{'Content-Type':'application/zip','X-Course-Revision':String(state.record.revision)}});}});}catch(e){report(e);}}
