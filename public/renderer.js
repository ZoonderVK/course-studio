import {renderCourseButtons} from './course-buttons.js';
import {hasContinueButton} from './course-buttons-model.js';
import {renderSimulation} from './simulation-player.js';
import {renderTrainer} from './trainer-player.js';
import {richRun} from './rich-interactions.js?v=nested-lists-55';
import {textElement,styleRichParagraph} from './rich-text.js';
import {embedSandbox} from './embed-model.js';
import {arrowIcon} from './accordion-icons.js';
import {renderDialogue} from './dialogue-block.js';
import {entryOutcome} from './entry-test-view.js?v=nested-lists-55';
import {renderSteps} from './steps-block.js?v=nested-lists-55';
import {renderCheckTest} from './check-test.js?v=nested-lists-55';
import {renderTable} from './table-block.js?v=nested-lists-55';
import {renderVideo,renderDownload} from './video-block.js?v=nested-lists-55';
import {renderHotspots} from './hotspots.js?v=nested-lists-55';
import {surfaceColor,blockAppearance,applyPageBackground} from './design.js?v=nested-lists-55';
import {deleteControl} from './author-controls.js?v=nested-lists-55';
import {renderFlipCards} from './flip-cards.js?v=nested-lists-55';
import {renderTabs} from './tabs-block.js?v=nested-lists-55';
import {renderPhotos,renderCarousel} from './media-blocks.js?v=nested-lists-55';
import {bindChapterDrag,reorderChapter} from './editor-ui.js?v=nested-lists-55';
import {createStudySession,STUDY_OPEN_DELAY,STUDY_REVEAL_DELAY} from './study.js?v=nested-lists-55';
import {sandboxSource,applyCodeMessage} from './code-runtime.js?v=nested-lists-55';
import {sessionTransport} from './session.js';
import {fonts,shadows,blockRegistry,calloutIcons,calloutPresets,duplicateAccordionItem,duplicateAccordionPart,insertAccordionPartBefore,newAccordionPart,partKinds,courseNavigation,animatedDividerPresets,listIcons,listColumnCount,newListItem,removeContentUnit} from './core.js?v=nested-lists-55';
import {el} from './dom.js?v=nested-lists-55';
export {el} from './dom.js?v=nested-lists-55';
import {authorImageFile,courseImage,resolveMedia} from './media-viewer.js?v=nested-lists-55';
import {validRichDoc} from './rich-model.js?v=nested-lists-55';
export function applyTheme(node,theme,style={}) {
  const t={...theme,...style};const tokens={'--accent':t.accent,'--course-bg':t.background,'--surface':t.surface,'--block-surface':surfaceColor(t.surface,t.surfaceOpacity??100),'--ink':t.text,'--radius':t.radius+'px','--block-shadow':shadows[t.shadow],'--line':t.borderColor,'--border-width':t.borderWidth+'px','--content-width':t.widthMode==='full'?'100%':t.contentWidth+'px','--course-font':fonts[t.font],'--course-size':t.fontSize+'px','--course-leading':t.lineHeight,'--custom-h1':t.h1Size===undefined?'initial':t.h1Size+'px','--custom-h2':t.h2Size===undefined?'initial':t.h2Size+'px','--custom-h3':t.h3Size===undefined?'initial':t.h3Size+'px','--heading-h1':(t.h1Size??Math.round(t.fontSize*2))+'px','--heading-h2':(t.h2Size??Math.round(t.fontSize*1.5))+'px','--heading-h3':(t.h3Size??Math.round(t.fontSize*1.25))+'px','--block-padding':(t.padding??32)+'px'};for(const [key,value]of Object.entries(tokens))node.style.setProperty(key,String(value));for(const level of [1,2,3]){const name='data-heading-h'+level;if(t['h'+level+'Size']!==undefined)node.setAttribute?.(name,'');else node.removeAttribute?.(name);}
}
export {textElement} from './rich-text.js';

function authorControl(text,label,action,extra={}){return el('button',{type:'button',class:'accordion-author-button',title:label,'aria-label':label,...extra,...(action?{onclick:action}:{})},text);}
function nestedInsertion(item,beforeId,options){
 const menu=el('details',{class:'nested-insertion-menu'}),trigger=el('summary',{'aria-label':'Вставить фрагмент в это место'},'+'),choices=el('div',{class:'nested-insertion-choices',role:'group','aria-label':'Тип фрагмента'});
 for(const [kind,label]of Object.entries(partKinds))choices.append(authorControl(label,'Вставить: '+label,()=>{const part=insertAccordionPartBefore(item,kind,beforeId);if(part){options.onAccordionEdit?.();options.onAuthorSelect?.({itemId:item.id,partId:part.id});}},{...(item.parts.length>=200?{disabled:''}:{})}));
 menu.append(trigger,choices);menu.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){e.preventDefault();e.stopPropagation();menu.open=false;trigger.focus();}});return el('div',{class:'nested-insertion-slot'},menu);
}
function calloutIcon(name){
 if(!['check-circle','alert-circle','alert-triangle'].includes(name))return calloutIcons[name]||'';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const [key,value]of Object.entries({viewBox:'0 0 32 32',width:'32',height:'32','aria-hidden':'true'}))svg.setAttribute(key,value);
 const shape=document.createElementNS(svg.namespaceURI,'path');shape.setAttribute('fill','currentColor');shape.setAttribute('d',name==='alert-triangle'?'M16 2 31 29H1Z':'M16 2a14 14 0 1 0 0 28 14 14 0 0 0 0-28');
 const mark=document.createElementNS(svg.namespaceURI,'path');for(const [key,value]of Object.entries({d:name==='check-circle'?'m9 16 5 5 9-10':'M16 11v8M16 23h.01',fill:'none',stroke:'var(--callout-icon-ink, white)','stroke-width':'2.5','stroke-linecap':'round','stroke-linejoin':'round'}))mark.setAttribute(key,value);svg.append(shape,mark);return svg;
}
function calloutAppearance(content){const preset=calloutPresets[content.variant];return preset?.surface?{surface:preset.surface,text:preset.text,accent:preset.accent,surfaceOpacity:100}:{};}
export function renderAccordionParts(item,index,options={}){
 const content=el('div',{class:'accordion-material'});
 const basePath=options.partsPath||`items.${index}`;
 if(item.body)content.append(textElement('div',item.body,item.rich?.body,basePath+'.body',options.editing));
 for(const [n,part]of (item.parts||[]).entries()){
  if(options.editing)content.append(nestedInsertion(item,part.id,options));
  const prefix=`${basePath}.parts.${n}`,path=prefix+'.body',wrapper=el('div',{class:'accordion-part'+(part.kind==='callout'?' block-callout nested-callout':''),'data-part-id':part.id||String(n)});
  applyTheme(wrapper,options.theme||{}, {borderWidth:0,radius:0,shadow:'none',padding:part.kind==='callout'?20:0,...(part.kind==='callout'?calloutAppearance(part):{}),...part.style});
  wrapper.dataset.surface=String(!!part.style?.surface||part.kind==='callout');
  if(part.kind==='callout'){wrapper.dataset.variant=part.variant||'accent';wrapper.dataset.edge=part.edge||'left';wrapper.append(renderers.callout(part,{...options,pathPrefix:prefix}));}
  if(part.kind==='dialogue')wrapper.append(renderDialogue(part,{...options,pathPrefix:prefix,dialogueTextColor:part.style?.text||options.dialogueTextColor}));
  if(part.kind==='table')wrapper.append(renderTable(part,{...options,onTableEdit:options.onAccordionEdit},(tag,plain,rich,path,editing)=>textElement(tag,plain,rich,prefix+'.'+path,editing)));
  if(part.kind==='text')wrapper.append(textElement('div',part.body,part.rich?.body,path,options.editing));
  if(part.kind==='list'){
   const list=el(part.ordered?'ol':'ul',{class:'accordion-list','data-rich-path':path,...(part.ordered?{start:part.start??1}:{})});const paragraphs=validRichDoc(part.rich?.body)?part.rich.body:part.body.split(/\n/).filter(line=>line.trim()).map(line=>({runs:[{text:line,marks:{}}]}));
   if(part.ordered)list.style.setProperty('--list-number-chars',Math.max(String(part.start??1).length,String((part.start??1)+paragraphs.length-1).length));
   for(const paragraph of paragraphs)list.append(styleRichParagraph(el('li',{},...paragraph.runs.map(run=>richRun(run,{editing:options.editing}))),paragraph));
   if(options.editing){list.setAttribute('contenteditable','true');list.setAttribute('role','textbox');list.setAttribute('aria-label','Список');list.classList.add('inline-rich');}wrapper.append(list);
  }
  if(part.kind==='image'){
   const image=contentImage(part,options,prefix+'.'),row=el('div',{class:'accordion-media media-'+part.layout,'data-vertical-align':part.verticalAlign||'center',
    'data-image-full':String(part.imageWidth===100),style:{'--nested-image-share':((part.imageWidth??50)/100)+'fr','--nested-text-share':((100-(part.imageWidth??50))/100)+'fr'}},image);
   if(part.layout!=='full')row.append(el('div',{class:'image-copy'},part.heading||options.editing?textElement('h3',part.heading||'',part.rich?.heading,prefix+'.heading',options.editing):null,textElement('div',part.body,part.rich?.body,path,options.editing)));wrapper.append(row);
  }
  if(options.editing){
   const tools=el('div',{class:'accordion-part-tools'},
    authorControl('⋮⋮','Перетащить фрагмент',null,{class:'accordion-author-button accordion-part-drag','aria-pressed':'false'}),
    el('span',{},partKinds[part.kind]));
   if(options.onPartSettings){
    for(const [offset,label,icon,placement]of [[-1,'Поднять фрагмент','↑','before'],[1,'Опустить фрагмент','↓','after']]){
     const neighbor=item.parts[n+offset];
     tools.append(authorControl(icon,label,()=>{
      if(neighbor&&reorderChapter(item.parts,part.id,neighbor.id,placement))options.onAccordionEdit?.();
     },{disabled:neighbor?undefined:''}));
    }
    tools.append(authorControl('⚙','Настроить фрагмент',()=>options.onPartSettings(part.id)));
   }
   tools.append(authorControl('⧉','Копировать фрагмент',()=>{
    const copy=duplicateAccordionPart(item,part.id);
    if(copy){options.onAccordionEdit?.();options.onAuthorSelect?.({itemId:item.id,partId:copy.id});}
   }),deleteControl('Удалить фрагмент',()=>{item.parts.splice(n,1);options.onAccordionEdit?.();}));
   wrapper.prepend(tools);
  }
  content.append(wrapper);
 }
 if(options.editing){
  const add=el('div',{class:'part-quick-add',role:'group','aria-label':'Добавить фрагмент'});
  for(const [kind,label]of Object.entries(partKinds))add.append(el('button',{type:'button',class:'steps-tool part-quick-add-button',title:'Добавить: '+label,...((item.parts?.length||0)>=200?{disabled:''}:{}),onclick:()=>{item.parts||=[];if(item.parts.length>=200)return;const part=insertAccordionPartBefore(item,kind);if(part){options.onAccordionEdit?.();options.onAuthorSelect?.({itemId:item.id,partId:part.id});}}},'+ '+label));
  content.append(add);
 }
 if(options.editing)bindChapterDrag(content,(source,target,placement)=>{if(reorderChapter(item.parts,source,target,placement))options.onAccordionEdit?.();},{rowSelector:'.accordion-part',handleSelector:'.accordion-part-drag',idKey:'partId',directChildren:true,scrollElement:options.scrollElement});
 return content;
}
function accordion(c,options={}){
 const root=el('div',{class:'accordion-content'},...c.items.map((item,index)=>{
  let open=!!options.editing||index===options.resumeIndex;const panelId='acc-'+crypto.randomUUID(),style=c.arrowStyle||'chevron',marker=el('span',{class:'accordion-marker marker-'+style},arrowIcon(style));
  const title=textElement('span',item.title,item.rich?.title,`items.${index}.title`,options.editing),body=renderAccordionParts(item,index,options),panel=el('div',{class:'accordion-panel',id:panelId},el('div',{class:'accordion-panel-clip'},body)),toggle=el('button',{type:'button',class:'accordion-toggle','aria-controls':panelId,'aria-expanded':String(open),'aria-label':'Раскрыть: '+item.title},...(options.editing?[marker]:[title,marker]));
  const seen=el('span',{class:'study-seen','aria-label':'Просмотрено'},'✓');seen.hidden=!options.visited?.has(index);if(options.required)toggle.prepend(seen);
  const heading=options.editing?el('div',{class:'accordion-edit-heading'},title,toggle):toggle;
  const row=el('div',{class:'accordion-item'+(open?' is-open':''),'data-item-id':item.id||String(index)},heading,panel);panel.inert=!open;
  if(options.editing)row.prepend(el('div',{class:'accordion-item-tools'},authorControl('⋮⋮','Перетащить пункт',null,{class:'accordion-author-button accordion-item-drag','aria-pressed':'false'}),el('span',{},'Пункт '+(index+1)),authorControl('⧉ Копировать','Копировать пункт со всем содержимым',()=>{if(duplicateAccordionItem(c,index))options.onAccordionEdit?.();}),deleteControl('Удалить пункт аккордеона',()=>options.onRemoveUnit?.('items',index))));
  let arrowRequest=0;
  async function custom(){
   const request=++arrowRequest,hasOpenImage=open&&!!c.customArrowOpen,src=hasOpenImage?c.customArrowOpen:c.customArrow;
   if(style!=='custom'||!src)return;
   try{
    const r=await resolveMedia(src);
    if(request!==arrowRequest){r.release();return;}
    const size=(hasOpenImage?c.customArrowOpenSize:undefined)??c.customArrowSize;
    if(size)marker.style.setProperty('--custom-arrow-size',size+'px');else marker.style.removeProperty('--custom-arrow-size');
    const img=el('img',{alt:'',class:hasOpenImage?'custom-open-icon':''});
    img.onload=()=>r.release();img.onerror=()=>r.release();img.src=r.url;marker.replaceChildren(img);
   }catch{if(request===arrowRequest)marker.replaceChildren(arrowIcon('chevron'));}
  }
  let visitTimer;toggle.addEventListener('click',()=>{clearTimeout(visitTimer);open=!open;row.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',(open?'Свернуть: ':'Раскрыть: ')+item.title);panel.inert=!open;custom();if(open&&options.required&&!options.editing)visitTimer=setTimeout(()=>{if(open&&row.isConnected){seen.hidden=false;options.onVisit?.(index);}},STUDY_OPEN_DELAY);});custom();return row;
 }));
 if(options.editing)bindChapterDrag(root,(source,target,placement)=>{if(reorderChapter(c.items,source,target,placement))options.onAccordionEdit?.();},{rowSelector:'.accordion-item',handleSelector:'.accordion-item-drag',idKey:'itemId',directChildren:true,scrollElement:options.scrollElement});
 return root;
}
export function dividerColor(c,theme){
 // Older courses stored the default purple even when no color was chosen.
 const inherit=c.useThemeColor??(c.color.toLowerCase()==='#7560d3');
 return inherit&&theme?theme.accent:c.color;
}
export function waveMask(thickness){
 // Extend the curve past both tile edges so even thick strokes join seamlessly.
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="32"><path d="M-40 26 C-11 26 11 6 40 6 S91 26 120 26 S171 6 200 6" fill="none" stroke="black" stroke-width="${Number(thickness)}"/></svg>`;
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
export function renderDivider(c,{theme}={}){
 const wrap=el('div',{class:'divider-display divider-'+c.preset+(Object.hasOwn(animatedDividerPresets,c.preset)?' is-animated':''),role:'separator','aria-label':'Разделитель',style:{'--divider-color':dividerColor(c,theme),'--divider-thickness':c.thickness+'px','--divider-duration':(c.motionDuration??16)+'s',width:c.width+'%',paddingTop:c.spacing+'px',paddingBottom:c.spacing+'px'}});
 const art=el('div',{class:'divider-art'},el('span',{class:'divider-stroke'}));
 if(['number-badge','text-badge'].includes(c.preset)){const label=c.preset==='number-badge'?String(c.badgeNumber??1):(c.badgeText??'Раздел');wrap.setAttribute('aria-label',label?'Разделитель: '+label:'Разделитель');art.append(el('span',{class:'divider-badge',style:{'--divider-badge-size':Math.max(44,label.length*10+22)+'px'}},label),el('span',{class:'divider-stroke'}));}
 if(['dots','diamond','star'].includes(c.preset))art.append(el('span',{class:'divider-symbol','aria-hidden':'true'},({dots:'•••',diamond:'◆',star:'✦'})[c.preset]),el('span',{class:'divider-stroke'}));
 if(Object.hasOwn(animatedDividerPresets,c.preset)){
  art.setAttribute('aria-hidden','true');
  if(c.preset==='flow-wave')art.replaceChildren(el('span',{class:'divider-wave-track',style:{'--wave-mask':waveMask(c.thickness)}}));
  if(c.preset==='light-trail')art.append(el('span',{class:'divider-light-track'}));
  if(c.preset==='drifting-dots')art.replaceChildren(el('span',{class:'divider-dots-track'}));
  if(['spinning-stars','spinning-shapes'].includes(c.preset))art.replaceChildren(el('span',{class:'divider-stroke'}),el('span',{class:'divider-orbit-group'},...Array.from({length:5},(_,i)=>el('span',{class:'divider-orbit-shape '+(c.preset==='spinning-stars'?'is-star':['is-square','is-ring','is-diamond','is-ring','is-square'][i])}))),el('span',{class:'divider-stroke'}));
 }
 if(c.preset==='wave'){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 240 20');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','M0 10 Q15 0 30 10 T60 10 T90 10 T120 10 T150 10 T180 10 T210 10 T240 10');svg.append(path);art.replaceChildren(svg);
 }
 wrap.append(art);return wrap;
}
function contentImage(content,options,prefix=''){
 const figure=courseImage({...content,caption:''},{...options,onFile:authorImageFile(options,content)});if(content.caption||options.editing)figure.append(textElement('figcaption',content.caption||'',content.rich?.caption,prefix+'caption',options.editing));return figure;
}
function imageWithText(c,o={}){
 if(c.layout==='bleed')return el('div',{class:'image-wide'},contentImage(c,o));
 if(c.layout==='hero'){
  const stage=el('div',{class:'image-wide image-hero'},courseImage({...c,caption:''},{...o,onFile:authorImageFile(o,c)}),el('div',{class:'image-hero-shade','aria-hidden':'true',style:{backgroundColor:c.overlayColor||'#000000',opacity:(c.overlayOpacity??45)/100}}),el('div',{class:'image-hero-copy',style:{color:c.heroTextColor||'#ffffff'}},textElement('div',c.body||'',c.rich?.body,'body',o.editing)));
  return el('div',{class:'image-wide-shell'},stage,c.caption||o.editing?textElement('figcaption',c.caption||'',c.rich?.caption,'caption',o.editing):null);
 }

 if(!c.layout||c.layout==='full'){const figure=contentImage(c,o);if(!c.textPosition)return figure;const copy=c.body||o.editing?textElement('div',c.body||'',c.rich?.body,'body',o.editing):null;return el('div',{class:'image-stack'},...(c.textPosition==='above'?[copy,figure]:[figure,copy]));}
 return el('div',{class:'image-text image-text-'+c.layout,'data-vertical-align':c.verticalAlign||'top','data-image-full':String(c.imageWidth===100),style:{'--image-width':(c.imageWidth||45)+'%','--image-share':(c.imageWidth||45)/100}},contentImage(c,o),el('div',{class:'image-copy'},c.heading||o.editing?textElement('h2',c.heading||'',c.rich?.heading,'heading',o.editing):null,textElement('div',c.body||'',c.rich?.body,'body',o.editing)));
}
function listMarker(c,item,index){
 const src=item.customIcon||(item.icon?'':c.customIcon),size=c.mode==='icon'?(item.iconSize??c.iconSize):undefined;
 const marker=el('span',{class:'list-marker','aria-hidden':'true',...(size?{style:{'--list-icon-size':size+'px'}}:{})});
 if(c.mode==='numbered')marker.textContent=String((c.start??1)+index).padStart(2,'0');
 else if(c.mode==='bullet')marker.textContent='•';
 else if(src){
  const img=el('img',{alt:'',class:'list-custom-icon'});marker.append(img);
  resolveMedia(src).then(r=>{if(!marker.isConnected){r.release();return;}img.onload=()=>r.release();img.onerror=()=>{r.release();marker.textContent=listIcons[item.icon||c.icon];};img.src=r.url;}).catch(()=>marker.textContent=listIcons[item.icon||c.icon]);
 }else marker.textContent=listIcons[item.icon||c.icon];
 return marker;
}
function listContent(c,o={}){
 const list=el(c.mode==='numbered'?'ol':'ul',{class:'course-list list-'+c.layout,role:'list',...(c.mode==='numbered'?{start:c.start??1}:{}),style:{'--list-columns':String(listColumnCount(c.items.length,c.columns))}});
 for(const [index,item]of c.items.entries()){
  const row=el('li',{class:'course-list-item','data-list-item-id':item.id});
  applyTheme(row,o.theme||{}, {borderWidth:0,radius:12,shadow:'none',padding:16,...c.itemStyle,...item.style});
  row.dataset.surface=String(c.layout==='cards'||!!c.itemStyle?.surface||!!item.style?.surface);
  row.append(listMarker(c,item,index),el('div',{class:'list-item-copy'},item.heading||o.editing?textElement('h3',item.heading,item.rich?.heading,`items.${index}.heading`,o.editing):null,textElement('div',item.body,item.rich?.body,`items.${index}.body`,o.editing)));
  if(o.editing){
   row.dataset.itemId=item.id;row.classList.add('list-item-editing');
   row.prepend(el('div',{class:'list-item-tools'},authorControl('⋮⋮','Перетащить пункт списка',null,{class:'accordion-author-button canvas-list-drag','aria-pressed':'false'}),el('span',{},'Пункт '+(index+1)),authorControl('⧉','Копировать пункт списка',()=>{if(c.items.length>=100)return;const copy=structuredClone(item);copy.id=crypto.randomUUID();c.items.splice(index+1,0,copy);o.onListEdit?.();}),deleteControl('Удалить пункт списка',()=>o.onRemoveUnit?.('items',index))));
  }
  list.append(row);
 }
 if(!o.editing)return list;
 bindChapterDrag(list,(source,target,placement)=>{if(reorderChapter(c.items,source,target,placement))o.onListEdit?.();},{rowSelector:'.course-list-item',handleSelector:'.canvas-list-drag',idKey:'itemId',directChildren:true,grid:true,scrollElement:o.scrollElement});
 return el('div',{class:'list-authoring'},list,authorControl('+ Добавить пункт','Добавить пункт списка',()=>{if(c.items.length>=100)return;c.items.push(newListItem());o.onListEdit?.();},c.items.length>=100?{disabled:''}:{}));
}
export const renderers={
 'dialogue-trainer':renderTrainer,
 'software-simulation':renderSimulation,
 dialogue:(c,o={})=>renderDialogue(c,o),
 steps:(c,o={})=>renderSteps(c,o,renderAccordionParts,textElement),
 'check-test':(c,o={})=>renderCheckTest(c,o,textElement),
 table:(c,o={})=>renderTable(c,o,textElement),
 video:(c,o={})=>renderVideo(c,o,textElement),
 download:(c,o={})=>renderDownload(c,o,textElement),
 hotspots:(c,o={})=>renderHotspots(c,o,textElement),
 flipCards:(c,o={})=>renderFlipCards(c,o,renderAccordionParts,textElement),
 tabs:(c,o={})=>renderTabs(c,o,renderAccordionParts,textElement),
 photos:(c,o={})=>renderPhotos(c,o,textElement),
 carousel:(c,o={})=>renderCarousel(c,o,textElement),
 columns:(c,o={})=>el('div',{class:'columns-content',style:{'--text-columns':c.columns.map(col=>`minmax(0,${col.weight??1}fr)`).join(' ')}},...c.columns.map((col,i)=>el('div',{class:'text-column'},o.editing?el('div',{class:'unit-author-tools'},el('span',{},'Колонка '+(i+1)),deleteControl('Удалить колонку',()=>o.onRemoveUnit?.('columns',i))):null,col.heading||o.editing?textElement('h2',col.heading,col.rich?.heading,`columns.${i}.heading`,o.editing):null,textElement('div',col.body,col.rich?.body,`columns.${i}.body`,o.editing)))),
 list:listContent,
 divider:renderDivider,
 text:(c,o={})=>el('div',{},c.heading||(o.editing&&!c.rich?.body?.some(p=>p.type))?textElement('h2',c.heading,c.rich?.heading,'heading',o.editing):null,textElement('div',c.body,c.rich?.body,'body',o.editing)),
 callout:(c,o={})=>el('div',{class:'callout-content'},c.icon==='none'?null:el('span',{class:'callout-icon','aria-hidden':'true'},calloutIcon(c.icon||'sparkle')),el('div',{},textElement('h3',c.heading,c.rich?.heading,o.pathPrefix?o.pathPrefix+'.heading':'heading',o.editing),textElement('div',c.body,c.rich?.body,o.pathPrefix?o.pathPrefix+'.body':'body',o.editing))),
 image:imageWithText,
 accordion,
 button:(c,o)=>renderCourseButtons(c,{...o,renderHint:hint=>renderAccordionParts(hint,0,{...o,editing:false})}),
  code:(c,o={})=>{
    let completed=false;const channel=crypto.randomUUID(),external=document.documentElement.dataset.codeRuntime==='external';
    const frame=el('iframe',{class:'code-frame',title:'Пользовательский HTML-блок',sandbox:'allow-scripts',allow:'fullscreen *',allowfullscreen:'',...(external?{src:'/sandbox.html?v=nested-lists-55'}:{srcdoc:sandboxSource()}),style:{height:(c.height||300)+'px'}});
    const configure=()=>frame.contentWindow?.postMessage({type:'course-studio:render',channel,html:c.html,css:c.css,js:c.js,protectText:!o.editing&&o.course?.protectText===true},'*');
    const receive=e=>{if(!frame.isConnected){window.removeEventListener('message',receive);return;}if(e.source===frame.contentWindow&&e.data?.type==='course-studio:ready'){configure();return;}applyCodeMessage(frame,e,channel,c.autoHeight!==false,!o.editing?()=>{if(completed)return;completed=true;o.onVisit?.(0);}:undefined,!o.editing?()=>frame.dispatchEvent(new CustomEvent('course-studio:debug-toggle',{bubbles:true})):undefined);};
    window.addEventListener('message',receive);
    // Remove the listener when a block/preview is discarded, even if the child never sends again.
    const cleanup=new MutationObserver(()=>{if(!frame.isConnected){window.removeEventListener('message',receive);cleanup.disconnect();}});
    frame.addEventListener('load',()=>{configure();cleanup.observe(document.body,{childList:true,subtree:true});},{once:true});return frame;
  },
  embed:(c)=>c.url?el('iframe',{class:'code-frame',src:c.url,title:c.title,sandbox:embedSandbox(c.url),...(c.allowFullscreen!==false?{allow:'fullscreen',allowfullscreen:''}:{}),loading:'lazy',referrerpolicy:c.referrerPolicy||'no-referrer',style:{height:c.height+'px'}}):el('div',{class:'image-empty'},'Добавьте HTTPS-ссылку или код iframe в настройках блока')
};
export function renderBlock(block,theme,options={}){
  const study=options.studySession||createStudySession(),definition=blockRegistry.get(block.type),renderer=definition&&renderers[definition.render];
  const appearance=blockAppearance(block),node=el('section',{class:`course-block block-${block.type}`,'data-block-id':block.id,'data-width':appearance.widthMode||theme.widthMode||'fixed'});applyTheme(node,theme,{...(block.type==='callout'?calloutAppearance(block.content):{}),...appearance});
  if(block.type==='callout'){node.dataset.variant=block.content.variant||'accent';node.dataset.edge=block.content.edge||'left';}
  let renderOptions={...options,dialogueTextColor:block.style?.text,onVisit:index=>{study.visit(block,index);options.onStudyChange?.();},theme:{...theme,...block.style},onRemoveUnit:(collection,index)=>{if(!options.editing)return;const result=removeContentUnit(block,collection,index);if(result==='block')options.onRemoveBlock?.();else if(result==='removed')(options.onListEdit||options.onAccordionEdit)?.();}};
  if(['check-test','final-test'].includes(block.type)){renderOptions={...renderOptions,assessmentKind:block.type==='final-test'?'final':block.content.testKind==='entry'?'entry':'intermediate',renderEntryResult:()=>entryOutcome(options.course,block,study,{progress:options.progress,onComplete:options.onComplete,index:options.chapterIndex}),quizState:study.quiz(block),onQuizChange:value=>{study.setQuiz(block,value);options.onStudyChange?.();if(study.status(block).complete||options.isChapterCredited?.())options.onStudyComplete?.();}};}
  if(block.type==='dialogue-trainer')renderOptions={...renderOptions,trainerState:study.trainer(block),onTrainerState:value=>{study.setTrainer(block,value);options.onStudyChange?.();}};
  if(block.type==='software-simulation')renderOptions={...renderOptions,simulationState:study.simulation(block),onSimulationState:value=>{study.setSimulation(block,value);options.onStudyChange?.();}};
  if(block.type==='video')renderOptions={...renderOptions,videoState:study.media(block),onVideoState:value=>{if(study.setMedia(block,value))options.onStudyChange?.();}};
  if(['tabs','accordion','flip-cards'].includes(block.type))renderOptions={...renderOptions,resumeIndex:study.lastVisited(block)};
  if(block.type==='steps')renderOptions={...renderOptions,stepsPosition:study.stepsPosition(block),visited:study.status(block).visited,onStepsPosition:value=>{study.setStepsPosition(block,value);options.onStudyChange?.();},onVisit:index=>{study.visit(block,index);options.onStudyChange?.();}};
  if(block.type==='button'){
   renderOptions={...renderOptions,continued:hasContinueButton(block.content)&&study.status(block).complete,onVisit:()=>{
    if(!study.visit(block,0).complete)return;
    options.onStudyChange?.();options.onStudyComplete?.();
    node.hidden=!node.querySelector('.course-action-button:not([hidden])');
   }};
  }
  if(block.required&&block.type!=='button'){
   const status=options.chapterCredited?{...study.status(block),complete:true,visited:new Set(Array.from({length:study.status(block).total},(_,i)=>i))}:study.status(block),progress=el('span',{class:'study-progress','aria-live':'polite'},block.type==='steps'?(status.complete?'Маршрут завершён':'Маршрут не завершён'):`${status.visited.size} / ${status.total} просмотрено`);
   node.append(el('div',{class:'study-label'},el('span',{},options.chapterCredited?'Материал зачтён входным тестированием. Можно изучать свободно.':block.type==='steps'?'Пройдите маршрут и нажмите кнопку завершения обучения внутри блока.':block.type==='software-simulation'?'Завершите симуляцию'+(block.content.mode==='practice'?' с проходным баллом':'')+', чтобы продолжить':block.type==='dialogue-trainer'?'Наберите проходной балл и завершите диалог, чтобы продолжить':'Обязательный для изучения блок, изучите весь материал в нем, чтобы продолжить'),options.editing?el('span',{class:'study-progress'},'В редакторе продолжение открыто'):progress));
   renderOptions={...renderOptions,required:!options.chapterCredited&&!options.unrestricted,visited:status.visited,onVisit:index=>{const result=study.visit(block,index);progress.textContent=block.type==='steps'?(result.complete?'Маршрут завершён':'Маршрут не завершён'):`${result.visited.size} / ${result.total} просмотрено`;options.onStudyChange?.();if(result.complete)options.onStudyComplete?.();}};
  }
  node.append(renderer?renderer(block.content,renderOptions):el('p',{},'Этот тип блока пока не поддерживается проигрывателем.'));
  if(block.type==='button'&&!options.editing&&!node.querySelector('.course-action-button'))node.hidden=true;
  return node;
}
export function chapterNavigation(course,index){return {previous:index>0?course.chapters[index-1]:null,next:index<course.chapters.length-1?course.chapters[index+1]:null};}
export function renderCover(course,{editing=true,onImageFile}={}){
 if(!course.cover?.src&&!(course.cover&&editing&&onImageFile))return null;
 const cover=el('section',{class:'course-cover cover-'+course.cover.layout+' cover-fit-'+(course.cover.imageFit||'contain'),'aria-label':'Обложка курса'});applyTheme(cover,course.theme);
 const image=el('div',{class:'cover-media'},courseImage({...course.cover,caption:''},{editing,onFile:authorImageFile({editing,onImageFile},course.cover)})),copy=el('div',{class:'cover-copy'},el('div',{class:'cover-kicker'},course.mode==='single'?'Лонгрид':'Курс'),el('h1',{},course.title),course.description?el('p',{},course.description):null);
 cover.append(image,copy);return cover;
}
export function renderChapter(course,chapter,{onNavigate,studySession=createStudySession(),onComplete,onStudyChange,progress}={}){
 const page=el('article',{class:'course-page'});applyTheme(page,course.theme);applyPageBackground(page,course.theme);const index=course.chapters.findIndex(ch=>ch.id===chapter.id),nav=chapterNavigation(course,index);
 const header=el('header',{class:'chapter-heading'},el('div',{class:'course-eyebrow'},courseNavigation(course).showChapterNumber?`Глава ${index+1} из ${course.chapters.length} · ${course.title}`:course.title),textElement('h1',chapter.title,chapter.rich?.title,'chapter.title'),chapter.description?textElement('div',chapter.description,chapter.rich?.description,'chapter.description'):null),longread=el('div',{class:'longread'});
 if(index===0&&course.cover?.src)page.append(renderCover(course));
 if(nav.previous&&onNavigate){const previous=el('button',{class:'chapter-previous',type:'button',onclick:()=>onNavigate(index-1)},'← Вернуться к главе «'+nav.previous.title+'»');previous.disabled=!!progress&&!progress.canOpen(index-1);longread.append(previous);}
 longread.append(header);if(progress?.isCredited(index))longread.append(el('p',{class:'entry-chapter-note'},'✓ Глава зачтена входным тестом. Все материалы открыты для свободного просмотра.'));
 const footers=[];
 function changed(){progress?.syncCredits(studySession);for(const footer of footers)paintFooter(footer);onStudyChange?.();}
 function paintFooter(target){target.replaceChildren();if(nav.next&&onNavigate)target.append(el('button',{class:'chapter-next',type:'button',onclick:()=>onNavigate(index+1,{complete:true})},el('span',{},'Следующая глава'),el('strong',{},nav.next.title),el('span',{class:'chapter-next-arrow','aria-hidden':'true'},'→')));const next=target.querySelector('.chapter-next');if(next&&nav.next&&progress)next.disabled=!progress.canOpen(index+1)&&course.chapters.slice(0,index).some((_,i)=>!progress.isCompleted(i));const finishable=progress?progress.canFinish(index,studySession):!nav.next;if(onComplete&&finishable){const finish=el('button',{class:'chapter-next chapter-finish',type:'button',onclick:onComplete},progress?.finished?'Курс пройден ✓':'Завершить курс',el('span',{'aria-hidden':'true'},'✓'));finish.disabled=!!progress?.finished;target.append(finish);}else if(!nav.next&&!onComplete)target.append(el('div',{class:'chapter-ending'},course.chapters.length===1?'Конец лонгрида':'Вы дошли до конца курса'));else if(!nav.next&&progress&&!finishable)target.append(el('p',{class:'study-lock'},'Изучите оставшиеся главы курса, чтобы завершить обучение.'));}
 function appendFrom(start,target){
  for(let i=start;i<chapter.blocks.length;i++){
   const block=chapter.blocks[i],locked=!progress?.accessUnlocked&&!progress?.isCredited(index)&&studySession.isRequired(block)&&!studySession.status(block).complete;
   let revealTimer=null,lock,continuation;
   const node=renderBlock(block,course.theme,{course,progress,onNavigate,chapterIndex:index,onComplete,unrestricted:!!progress?.accessUnlocked,isCourseFinished:()=>!!progress?.finished,chapterCredited:!!progress?.isCredited(index),isChapterCredited:()=>!!progress?.isCredited(index),studySession,onStudyChange:changed,onStudyComplete:()=>{
    if(!locked||revealTimer!==null)return;
    revealTimer=setTimeout(()=>{if(!page.isConnected)return;lock.remove();continuation.hidden=false;appendFrom(i+1,continuation);continuation.classList.add('study-reveal');
     if(block.type==='button'){
      continuation.tabIndex=-1;
      continuation.focus({preventScroll:true});
     }
    },block.type==='button'?0:STUDY_REVEAL_DELAY);
   }});target.append(node);
   if(locked){
    lock=el('div',{class:'study-lock',role:'status'},['check-test','final-test'].includes(block.type)?'Пройдите проверочный тест выше, чтобы открыть продолжение.':block.type==='steps'?'Завершите маршрут кнопкой «Продолжить обучение» внутри блока выше.':'Продолжение откроется после изучения всего материала блока выше.'),continuation=el('div',{class:'study-continuation',hidden:''});if(block.type!=='button')target.append(lock);target.append(continuation);return;
   }
  }
  const footer=el('div',{class:'chapter-actions'});footers.push(footer);paintFooter(footer);target.append(footer);
 }
 appendFrom(0,longread);page.append(longread);return page;
}
