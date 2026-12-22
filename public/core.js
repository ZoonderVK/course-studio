import {transferChapterVariables} from './course-variables-author.js';
import {validCourseVariables} from './course-variables-model.js';
import {newCourseButton,validCourseButtons,remapButtonChapters} from './course-buttons-model.js';
import {newSimulation,validSimulation,remapSimulationReferences} from './simulation-model.js';
import {newTrainer,validTrainer,remapTrainer} from './trainer-model.js';
import {validEmbedOptions} from './embed-model.js';
import {validCourseTags} from './course-tags.js';
import {validExportSettings} from './export-model.js';
import {newDialogueContent,validDialogue} from './dialogue-model.js';
import {validEntrySettings,validEntryLinks} from './entry-assessment.js';
import {newStepsContent,validStepsContent,remapStepsReferences} from './steps-model.js';
import {synchronizeQuestions,validQuestionLinks,remapAssessmentReferences} from './final-assessment.js';
import {newCheckTest,validCheckTest} from './assessment-model.js';
import {newTableContent,validTable} from './table-model.js';
import {validRichFields} from './rich-model.js';
// Shared domain contract. No DOM or server imports: used by API, editor and future SCORM player.
export const FORMAT_VERSION = 1;
export const fonts = {
  system: 'Inter, "Segoe UI", Arial, sans-serif',
  humanist: '"Trebuchet MS", "Segoe UI", sans-serif',
  editorial: 'Georgia, "Times New Roman", serif',
  mono: '"Courier New", monospace'
};
export const themes = {
  calm: { label: 'Спокойный', accent: '#7560d3', background: '#f5f3ee', surface: '#ffffff', text: '#292834', font: 'system', radius: 16, shadow: 'soft', borderColor: '#e8e4ef', borderWidth: 1, contentWidth: 820, fontSize: 18, lineHeight: 1.7 },
  paper: { label: 'Редакционный', accent: '#a95736', background: '#f5efe5', surface: '#fffdf8', text: '#302c27', font: 'editorial', radius: 4, shadow: 'none', borderColor: '#ded3c1', borderWidth: 1, contentWidth: 760, fontSize: 19, lineHeight: 1.8 },
  vivid: { label: 'Яркий', accent: '#e14676', background: '#f4edff', surface: '#ffffff', text: '#2c1b43', font: 'humanist', radius: 28, shadow: 'bold', borderColor: '#e9d9ff', borderWidth: 0, contentWidth: 880, fontSize: 18, lineHeight: 1.7 },
  midnight: { label: 'Тёмный', accent: '#b5a2ff', background: '#191925', surface: '#252535', text: '#f0eef8', font: 'system', radius: 16, shadow: 'none', borderColor: '#3c3b51', borderWidth: 1, contentWidth: 820, fontSize: 18, lineHeight: 1.7 }
};
Object.assign(themes,{
 forest:{...themes.calm,label:'Лесной',accent:'#278164',background:'#eef5ef',surface:'#ffffff',text:'#213a30',borderColor:'#d4e5da',font:'humanist',radius:18},
 ocean:{...themes.calm,label:'Океан',accent:'#2876b8',background:'#edf4fb',surface:'#ffffff',text:'#20364e',borderColor:'#d5e4f1',radius:12},
 sunshine:{...themes.calm,label:'Солнечный',accent:'#aa7412',background:'#fff7d9',surface:'#fffdf3',text:'#433519',borderColor:'#eddca9',font:'humanist',radius:22},
 terracotta:{...themes.calm,label:'Терракота',accent:'#b65a3d',background:'#fbefe8',surface:'#fffaf6',text:'#49322c',borderColor:'#eed5c8',font:'editorial',radius:8}
});
export const designDefaults={surfaceOpacity:100,widthMode:'fixed',backgroundMode:'solid',gradientColor:'#e6ddfa',gradientAngle:135,texturePreset:'learning',textureSrc:'',textureSize:320,textureRepeat:'repeat',textureOpacity:25};
export const texturePresets={learning:'Обучение',skills:'Навыки',play:'Игровое обучение',growth:'Развитие',team:'Командная работа',organic:'Пластика',geometry:'Геометрия',contours:'Контурный рельеф'};
Object.assign(themes,{
 air:{...themes.calm,label:'Воздух · без подложек',surfaceOpacity:0,borderWidth:0,shadow:'none',padding:28},
 meadow:{...themes.forest,label:'Луг · без подложек',surfaceOpacity:0,borderWidth:0,shadow:'none',padding:28,backgroundMode:'gradient',gradientColor:'#e1f1e7',gradientAngle:145},
 sky:{...themes.ocean,label:'Небо · без подложек',surfaceOpacity:0,borderWidth:0,shadow:'none',padding:28,backgroundMode:'gradient',gradientColor:'#e7e0fa',gradientAngle:135},
 quest:{...themes.sunshine,label:'Игра · без подложек',surfaceOpacity:0,borderWidth:0,shadow:'none',padding:28,backgroundMode:'texture',texturePreset:'play',textureSize:320,textureOpacity:22}
});
Object.assign(themes,{
 journal:{...themes.paper,label:'Статья · узкая колонка',accent:'#345b76',background:'#f8f7f3',surface:'#fffefa',text:'#292d30',borderColor:'#dcdedb',contentWidth:680,fontSize:20,lineHeight:1.85,radius:2,padding:30,surfaceOpacity:0,borderWidth:0,shadow:'none'},
 gazette:{...themes.paper,label:'Газета · широкая полоса',accent:'#922f34',background:'#eeeae1',surface:'#faf8f1',text:'#242424',borderColor:'#bbb6ab',contentWidth:1120,fontSize:18,lineHeight:1.75,radius:0,padding:36,borderWidth:1,shadow:'none'},
 studio:{...themes.calm,label:'Классика · широкий формат',accent:'#233f62',background:'#eaeef2',surface:'#ffffff',text:'#252e3b',borderColor:'#cfd6df',contentWidth:1280,fontSize:19,lineHeight:1.8,radius:8,padding:40,shadow:'soft'},
 terminal:{...themes.midnight,label:'Код · технический конспект',accent:'#83d5bf',background:'#141b24',surface:'#1c2632',text:'#e2e8ef',borderColor:'#364656',font:'mono',contentWidth:920,fontSize:17,lineHeight:1.8,radius:6,padding:30,borderWidth:1,shadow:'none'}
});
export const navigationDefaults={showChapterNumber:false,showMenu:false,mode:'free'};
export function courseNavigation(course){return {...navigationDefaults,...course.navigation,...(course.mode==='single'?{showMenu:false}:{})};}
export function sameTheme(a,b){return JSON.stringify(Object.entries(a||{}).filter(([k])=>k!=='label').sort())===JSON.stringify(Object.entries(b||{}).filter(([k])=>k!=='label').sort());}
export const shadows = { none: 'none', soft: '0 8px 28px #18122b09', bold: '0 14px 38px #18122b20' };
export const uid = () => crypto.randomUUID();
const textField = (key, label, multiline = false) => ({key, label, kind: multiline ? 'textarea' : 'text'});
export const blockRegistry = new Map();
export function registerBlock(definition) {
  if (!/^[a-z][a-z0-9-]+$/.test(definition.type) || blockRegistry.has(definition.type)) throw new Error('Duplicate/invalid block type');
  for (const key of ['label','group','defaults','fields','validate','render']) if (!(key in definition)) throw new Error(`Missing block contract: ${key}`);
  blockRegistry.set(definition.type, Object.freeze(definition));
}
const boundedText = (value, limit = 100000) => typeof value === 'string' && value.length <= limit;
const contentValidator = (keys) => content => keys.every(k => boundedText(content?.[k]));
registerBlock({type:'text', label:'Текст', icon:'¶', group:'Контент', defaults:()=>({heading:'Заголовок блока',body:'Добавьте понятное объяснение, пример или небольшую историю.'}), fields:[textField('heading','Заголовок'),textField('body','Текст',true)], validate:c=>contentValidator(['heading','body'])(c)&&validRichFields(c.rich,['heading','body']),render:'text'});
export const calloutPresets={
 important:{label:'Важно',icon:'warning',edge:'left'},
 note:{label:'Сноска',icon:'note',edge:'top'},
 info:{label:'Уточнение',icon:'info',edge:'outline'},
 quote:{label:'Цитата',icon:'quote',edge:'none'},
 tip:{label:'Совет',icon:'check',edge:'left'},
 'tip-filled':{label:'Совет · заполненный',icon:'check-circle',edge:'none',surface:'#e8f7e9',text:'#205d2d',accent:'#3cc755'},
 'info-filled':{label:'Уточнение · заполненный',icon:'alert-circle',edge:'none',surface:'#fff0d6',text:'#805819',accent:'#ffa51f'},
 'important-filled':{label:'Важно · заполненный',icon:'alert-triangle',edge:'none',surface:'#fdeaf0',text:'#8e2941',accent:'#ef4b6a'},
 accent:{label:'Акцент',icon:'sparkle',edge:'left'}
};
export const calloutIcons={sparkle:'✦',warning:'!',info:'i',note:'*',quote:'“',check:'✓','check-circle':'Галочка в круге','alert-circle':'Восклицательный знак в круге','alert-triangle':'Восклицательный знак в треугольнике',none:''};
export const calloutEdges=['left','top','outline','none'];
export function setCalloutPreset(content,variant){if(calloutPresets[variant])Object.assign(content,{variant,icon:calloutPresets[variant].icon,edge:calloutPresets[variant].edge});}
registerBlock({type:'callout',label:'Акцент',icon:'!',group:'Контент',defaults:()=>({heading:'Обратите внимание',body:'Выделите главное, чтобы читатель точно это запомнил.'}),fields:[{kind:'calloutAppearance'},textField('heading','Заголовок'),textField('body','Текст',true)],validate:c=>contentValidator(['heading','body'])(c)&&validRichFields(c.rich,['heading','body'])&&(c.variant===undefined||Object.hasOwn(calloutPresets,c.variant))&&(c.icon===undefined||Object.hasOwn(calloutIcons,c.icon))&&(c.edge===undefined||calloutEdges.includes(c.edge)),render:'callout'});
export const imageLayouts={full:'Только изображение',left:'Изображение слева, текст справа',right:'Изображение справа, текст слева',bleed:'На всю ширину без текста',hero:'На всю ширину с текстом поверх'};
registerBlock({type:'image',label:'Изображение',icon:'▧',group:'Медиа',defaults:()=>({src:'',alt:'',caption:'',heading:'',layout:'full',body:'Добавьте текст рядом с изображением.',imageWidth:45}),fields:[{key:'src',label:'Изображение',kind:'image'},{kind:'imageLayout'},textField('alt','Описание изображения'),textField('caption','Подпись')],validate:c=>contentValidator(['src','alt','caption'])(c)&&safeMedia(c.src)&&(c.layout===undefined||Object.hasOwn(imageLayouts,c.layout))&&(c.heading===undefined||boundedText(c.heading))&&(c.body===undefined||boundedText(c.body))&&validRichFields(c.rich,['heading','body','caption'])&&(c.imageWidth===undefined||(Number.isInteger(c.imageWidth)&&c.imageWidth>=1&&c.imageWidth<=100))&&(c.verticalAlign===undefined||['top','center','bottom'].includes(c.verticalAlign))&&(c.textPosition===undefined||['above','below'].includes(c.textPosition))&&(c.overlayColor===undefined||/^#[0-9a-f]{6}$/i.test(c.overlayColor))&&(c.overlayOpacity===undefined||(Number.isInteger(c.overlayOpacity)&&c.overlayOpacity>=0&&c.overlayOpacity<=100))&&(c.heroTextColor===undefined||/^#[0-9a-f]{6}$/i.test(c.heroTextColor)),render:'image'});
export const listIcons={star:'✦',warning:'!',question:'?',plus:'+',minus:'−',check:'✓',arrow:'→',diamond:'◆',heart:'♥'};
export const listIconLabels={star:'Звезда',warning:'Восклицательный знак',question:'Вопросительный знак',plus:'Плюс',minus:'Минус',check:'Галочка',arrow:'Стрелка',diamond:'Ромб',heart:'Сердце'};
export function newHotspot(x=50,y=50){return {id:uid(),x,y,heading:'Уточнение',body:'Добавьте пояснение к этой части изображения.',icon:'info'};}
export const hotspotIcons={...listIcons,info:'i'};
registerBlock({type:'hotspots',label:'Картинка с буллитами',icon:'⊙',group:'Интерактив',interactive:true,studyUnits:c=>c.points.length,defaults:()=>({src:'',alt:'',caption:'',body:'Добавьте текст рядом с изображением.',layout:'full',imageWidth:45,markerMode:'numbered',points:[newHotspot(30,40),newHotspot(70,60)]}),fields:[{key:'src',label:'Изображение',kind:'image'},{kind:'hotspots'},textField('alt','Описание изображения'),textField('caption','Подпись')],validate:c=>contentValidator(['src','alt','caption','body'])(c)&&safeMedia(c.src)&&['full','left','right'].includes(c.layout)&&Number.isInteger(c.imageWidth)&&c.imageWidth>=1&&c.imageWidth<=100&&['numbered','icons'].includes(c.markerMode)&&validRichFields(c.rich,['body','caption'])&&Array.isArray(c.points)&&c.points.length<=100&&new Set(c.points.map(p=>p?.id)).size===c.points.length&&c.points.every(p=>p&&typeof p.id==='string'&&/^[a-f0-9-]{36}$/.test(p.id)&&Number.isFinite(p.x)&&p.x>=0&&p.x<=100&&Number.isFinite(p.y)&&p.y>=0&&p.y<=100&&boundedText(p.heading,300)&&boundedText(p.body,100000)&&Object.hasOwn(hotspotIcons,p.icon)&&validRichFields(p.rich,['heading','body'])),render:'hotspots'});
export function newListItem(){return {id:uid(),heading:'',body:'Новый пункт списка',style:{}};}
export function listColumnCount(count,columns=4){return Math.min([2,3,4].includes(columns)?columns:4,Math.max(1,count));}
export function applyListItemStyle(content,index){
 const selected=content.items[index];if(!selected)return false;
 content.itemStyle={...content.itemStyle,...selected.style};
 if(selected.iconSize!==undefined)content.iconSize=selected.iconSize;
 for(const item of content.items){item.style={};delete item.iconSize;}
 return true;
}
const optionalInteger=(value,min,max)=>value===undefined||Number.isInteger(value)&&value>=min&&value<=max;
const validTextUnit=c=>!!c&&boundedText(c.heading)&&boundedText(c.body)&&validRichFields(c.rich,['heading','body']);
for(const count of [2,3])registerBlock({type:count===2?'text-two':'text-three',label:'Текст в '+(count===2?'две':'три')+' колонки',icon:count===2?'Ⅱ':'Ⅲ',group:'Контент',defaults:()=>({columns:Array.from({length:count},(_,i)=>({heading:'Колонка '+(i+1),body:'Добавьте текст этой колонки.'}))}),fields:[{kind:'columns'}],validate:c=>Array.isArray(c?.columns)&&c.columns.length===count&&c.columns.every(column=>validTextUnit(column)&&optionalInteger(column.weight,1,10)),render:'columns'});
registerBlock({type:'list',label:'Список',icon:'☷',group:'Контент',defaults:()=>({mode:'bullet',start:1,layout:'vertical',icon:'check',customIcon:'',columns:4,itemStyle:{},items:[newListItem(),newListItem()]}),fields:[{kind:'list'}],validate:c=>!!c&&validListStart(c.start)&&['bullet','numbered','icon'].includes(c.mode)&&['vertical','cards'].includes(c.layout)&&(c.columns===undefined||[2,3,4].includes(c.columns))&&Object.hasOwn(listIcons,c.icon)&&safeMedia(c.customIcon)&&optionalInteger(c.iconSize,8,96)&&validateStyle(c.itemStyle,true)&&Array.isArray(c.items)&&c.items.length>=1&&c.items.length<=100&&new Set(c.items.map(i=>i?.id)).size===c.items.length&&c.items.every(i=>validTextUnit(i)&&typeof i.id==='string'&&/^[a-f0-9-]{36}$/.test(i.id)&&validateStyle(i.style,true)&&(i.icon===undefined||Object.hasOwn(listIcons,i.icon))&&(i.customIcon===undefined||safeMedia(i.customIcon))&&optionalInteger(i.iconSize,8,96)),render:'list'});
registerBlock({type:'dialogue',label:'Диалог',icon:'💬',group:'Контент',defaults:newDialogueContent,fields:[{kind:'dialogue'}],validate:c=>validDialogue(c,safeMedia),render:'dialogue'});
export const animatedDividerPresets={'flow-wave':'Плавная волна','light-trail':'Бегущий свет','drifting-dots':'Плывущие точки','breathing-line':'Дыхание линии','spinning-stars':'Вращающиеся звёзды','spinning-shapes':'Геометрия'};
export const dividerPresets={line:'Тонкая линия','number-badge':'Линия с числом','text-badge':'Линия с названием',double:'Двойная линия',dashed:'Штрихи',dotted:'Пунктир',gradient:'Градиент',fade:'Растворение',short:'Короткий штрих',dots:'Три точки',diamond:'Ромб',star:'Звезда',wave:'Волна',steps:'Ступени',...animatedDividerPresets};
registerBlock({type:'divider',label:'Разделитель',icon:'—',group:'Контент',defaults:()=>({preset:'line',badgeNumber:1,badgeText:'Раздел',color:'#7560d3',thickness:2,width:100,spacing:20,motionDuration:16}),fields:[{kind:'divider'}],validate:c=>!!c&&validListStart(c.badgeNumber)&&(c.badgeText===undefined||boundedText(c.badgeText,200))&&Object.hasOwn(dividerPresets,c.preset)&&(c.useThemeColor===undefined||typeof c.useThemeColor==='boolean')&&/^#[0-9a-f]{6}$/i.test(c.color)&&Number.isInteger(c.thickness)&&c.thickness>=1&&c.thickness<=8&&Number.isInteger(c.width)&&c.width>=15&&c.width<=100&&Number.isInteger(c.spacing)&&c.spacing>=0&&c.spacing<=80&&(c.motionDuration===undefined||Number.isInteger(c.motionDuration)&&c.motionDuration>=8&&c.motionDuration<=40),render:'divider'});
export function newPhoto(){return {id:uid(),src:'',alt:'',caption:'',weight:1};}
const validPhoto=i=>!!i&&typeof i.id==='string'&&/^[a-f0-9-]{36}$/.test(i.id)&&safeMedia(i.src)&&boundedText(i.alt)&&boundedText(i.caption)&&(i.body===undefined||boundedText(i.body))&&(i.textPosition===undefined||['above','below'].includes(i.textPosition))&&validRichFields(i.rich,['caption','body'])&&Number.isInteger(i.weight)&&i.weight>=1&&i.weight<=10;
const validPhotos=(c,count)=>Array.isArray(c?.items)&&c.items.length>=1&&c.items.length<=(count||100)&&(!count||c.items.length===count)&&c.items.every(validPhoto)&&new Set(c.items.map(i=>i.id)).size===c.items.length;
export function photoShares(items){const total=items.reduce((sum,i)=>sum+(i.weight??1),0);return items.map(i=>(i.weight??1)/total*100);}
for(const count of [2,3])registerBlock({type:count===2?'images-two':'images-three',label:count+' картинки в ряду',icon:'▧',group:'Медиа',defaults:()=>({items:Array.from({length:count},newPhoto)}),fields:[{kind:'photos'}],validate:c=>validPhotos(c,count),render:'photos'});
registerBlock({type:'carousel',label:'Карусель',icon:'◫',group:'Интерактив',interactive:true,studyUnits:c=>c.items.length,defaults:()=>({items:[newPhoto()]}),fields:[{kind:'photos'}],validate:c=>validPhotos(c),render:'carousel'});
export function groupedBlocks(){
 const groups=new Map(),names={'Контент':'Текст и списки','Медиа':'Изображения','Интерактив':'Интерактивы','Код':'Код и встраивание'};
 for(const def of blockRegistry.values()){if(def.structureOnly)continue;const name=def.type==='divider'?'Оформление':names[def.group]||def.group;if(!groups.has(name))groups.set(name,[]);groups.get(name).push(def);}
 const order=['Текст и списки','Изображения','Интерактивы','Код и встраивание','Оформление'];return [...groups].sort((a,b)=>(order.includes(a[0])?order.indexOf(a[0]):order.length)-(order.includes(b[0])?order.indexOf(b[0]):order.length));
}
export function insertBlockBefore(chapter,block,beforeId=null){
 if(chapter?.kind==='final-test')return false;
 if(!Array.isArray(chapter?.blocks)||chapter.blocks.length>=500||chapter.blocks.some(b=>b.id===block.id))return false;
 const position=beforeId===null?-1:chapter.blocks.findIndex(b=>b.id===beforeId);chapter.blocks.splice(position<0?chapter.blocks.length:position,0,block);return true;
}
export const coverImageFits={contain:'Целиком, без обрезки',cover:'Заполнить с обрезкой',fill:'Растянуть по рамке'};
export const coverLayouts={overlay:'Текст на изображении',below:'Изображение сверху',left:'Изображение слева',right:'Изображение справа'};
export const partKinds={dialogue:'Диалог',table:'Таблица',text:'Текст',list:'Список',image:'Изображение',callout:'Акцент'};
export function validListStart(value){return value===undefined||Number.isInteger(value)&&value>=-2147483648&&value<=2147483647;}
export function newAccordionPart(kind){
 if(kind==='dialogue')return {kind,id:uid(),...newDialogueContent(),style:{}};
 if(kind==='table')return {kind,id:uid(),...newTableContent(),style:{}};
 if(kind==='callout')return {kind,id:uid(),...blockRegistry.get('callout').defaults(),style:{}};
 if(kind==='image')return {kind,id:uid(),style:{},src:'',alt:'',caption:'',heading:'',layout:'full',body:''};
 return {kind,id:uid(),style:{},body:kind==='list'?'Первый пункт\nВторой пункт':'Добавьте текст',...(kind==='list'?{ordered:false,start:1}:{})};
}
// Nested author actions use identities so a selected insertion point survives reordering.
export function insertAccordionPartBefore(item,kind,beforeId=null){
 if(!item||!Object.hasOwn(partKinds,kind)||(item.parts?.length||0)>=200)return null;
 const index=beforeId===null?(item.parts?.length||0):item.parts?.findIndex(part=>part.id===beforeId);
 if(!Number.isInteger(index)||index<0)return null;
 const part=newAccordionPart(kind);item.parts||=[];item.parts.splice(index,0,part);return part;
}
export function duplicateAccordionPart(item,id){
 const index=item?.parts?.findIndex(part=>part.id===id);if(!Number.isInteger(index)||index<0||item.parts.length>=200)return null;
 const copy=structuredClone(item.parts[index]);
 const renew=node=>{if(!node||typeof node!=='object')return;if(Object.hasOwn(node,'id'))node.id=uid();for(const value of Object.values(node))renew(value);};renew(copy);
 item.parts.splice(index+1,0,copy);return copy;
}
export function validAccordionPart(p){
 if(!p||typeof p!=='object'||!Object.hasOwn(partKinds,p.kind)||!boundedText(p.body)||!validRichFields(p.rich,p.kind==='table'?['heading','body','caption']:p.kind==='callout'?['heading','body']:p.kind==='image'?['heading','body','caption']:['body'])||(p.style!==undefined&&!validateStyle(p.style,true))||(p.id!==undefined&&(typeof p.id!=='string'||!/^[a-f0-9-]{36}$/.test(p.id))))return false;
 if(p.kind==='dialogue')return validDialogue(p,safeMedia);
 if(p.kind==='table')return validTable(p);
 if(p.kind==='callout')return blockRegistry.get('callout').validate(p);
 if(p.kind==='image')return optionalInteger(p.imageWidth,1,100)&&(p.verticalAlign===undefined||['top','center','bottom'].includes(p.verticalAlign))&&(p.heading===undefined||boundedText(p.heading))&&safeMedia(p.src)&&boundedText(p.alt)&&boundedText(p.caption)&&['full','left','right'].includes(p.layout);
 return p.kind!=='list'||typeof p.ordered==='boolean'&&validListStart(p.start);
}
function uniqueAccordionIds(items){const ids=new Set();for(const item of items){for(const value of [item,...(Array.isArray(item?.parts)?item.parts:[])])if(value?.id!==undefined){if(ids.has(value.id))return false;ids.add(value.id);}}return true;}
registerBlock({type:'accordion',label:'Аккордеон',icon:'≡',group:'Интерактив',interactive:true,studyUnits:c=>c.items.length,defaults:()=>({items:[{title:'Первый шаг',body:'Раскройте подробности и объясните этот шаг.'},{title:'Второй шаг',body:'Добавьте следующий шаг.'}]}),fields:[{key:'items',label:'Пункты',kind:'items'},{key:'arrowStyle',label:'Вид стрелки',kind:'arrow'}],validate:c=>Array.isArray(c?.items)&&c.items.length<=100&&uniqueAccordionIds(c.items)&&c.items.every(i=>i&&typeof i==='object'&&(i.id===undefined||(typeof i.id==='string'&&/^[a-f0-9-]{36}$/.test(i.id)))&&boundedText(i.title,500)&&boundedText(i.body)&&validRichFields(i.rich,['title','body'])&&(i.parts===undefined||(Array.isArray(i.parts)&&i.parts.length<=200&&i.parts.every(validAccordionPart))))&&(c.arrowStyle===undefined||['chevron','plus','triangle','circle','custom'].includes(c.arrowStyle))&&(c.customArrow===undefined||safeMedia(c.customArrow))&&(c.customArrowOpen===undefined||safeMedia(c.customArrowOpen))&&optionalInteger(c.customArrowSize,8,96)&&optionalInteger(c.customArrowOpenSize,8,96),render:'accordion'});
registerBlock({type:'tabs',label:'ЕТП · Единое текстовое поле',icon:'▤',group:'Интерактив',interactive:true,studyUnits:c=>c.items.length,defaults:()=>({placement:'top',items:Array.from({length:3},(_,i)=>({id:uid(),title:'Вкладка '+(i+1),body:'',parts:[newAccordionPart('text')]}))}),fields:[{kind:'tabPlacement'},{key:'items',label:'Вкладки',kind:'items'}],validate:c=>!!c&&['top','left'].includes(c.placement)&&Array.isArray(c.items)&&c.items.length>=1&&blockRegistry.get('accordion').validate(c),render:'tabs'});
export function newFlipCard(){
 const side=title=>({id:uid(),title,body:'',parts:[newAccordionPart('text')]});
 return {id:uid(),front:side(''),back:side('')};
}
// Keep fixed column/photo-row contracts valid after a canvas deletion.
export function removeContentUnit(block,collection,index){
 const supported={columns:['text-two','text-three'],items:['list','accordion','tabs','carousel','images-two','images-three'],cards:['flip-cards']};
 if(!Object.hasOwn(supported,collection)||!supported[collection].includes(block?.type)||!Number.isInteger(index))return 'none';
 const units=block.content?.[collection];if(!Array.isArray(units)||index<0||index>=units.length)return 'none';
 if(units.length===1)return 'block';
 units.splice(index,1);
 if(collection==='columns'){
  if(units.length===1){block.type='text';block.content=units[0];}
  else block.type='text-two';
 }else if(block.type==='images-three'||block.type==='images-two'){
  if(units.length===1){const {src,alt,caption,rich,body,textPosition}=units[0];block.type='image';block.content={src,alt,caption,layout:'full',body:body||'',...(body||textPosition?{textPosition:textPosition||'below'}:{}),imageWidth:45,...(rich?{rich}:{})};}
  else block.type='images-two';
 }
 return 'removed';
}
export function duplicateFlipCard(content,index){
 if(content.cards.length>=100||!content.cards[index])return false;
 const copy=structuredClone(content.cards[index]);copy.id=uid();
 for(const side of [copy.front,copy.back]){side.id=uid();for(const part of side.parts||[])part.id=uid();}
 content.cards.splice(index+1,0,copy);return true;
}
registerBlock({type:'flip-cards',label:'Флип-карты',icon:'⇄',group:'Интерактив',interactive:true,studyUnits:c=>c.cards.length*2,defaults:()=>({columns:2,height:360,heightMode:'auto',cards:[newFlipCard(),newFlipCard()]}),fields:[{kind:'flipCards'}],validate:c=>{
 if(!c||![1,2,3,4].includes(c.columns)||!Number.isInteger(c.height)||c.height<200||c.height>900||(c.heightMode!==undefined&&!['auto','fixed'].includes(c.heightMode))||!Array.isArray(c.cards)||c.cards.length<1||c.cards.length>100)return false;
 const ids=new Set();for(const card of c.cards){if(!card||!blockRegistry.get('accordion').validate({items:[card.front,card.back]}))return false;for(const node of [card,card.front,card.back,...(card.front.parts||[]),...(card.back.parts||[])]){if(typeof node.id!=='string'||!/^[a-f0-9-]{36}$/.test(node.id)||ids.has(node.id))return false;ids.add(node.id);}}
 return true;
},render:'flipCards'});
export function ensureAccordionIds(content){
 let changed=false;for(const item of content.items){
  if(!item.id){item.id=uid();changed=true;}
  if(item.body||item.rich?.body){item.parts||=[];item.parts.unshift({kind:'text',id:uid(),body:item.body,style:{},...(item.rich?.body?{rich:{body:item.rich.body}}:{})});item.body='';if(item.rich)delete item.rich.body;changed=true;}
  for(const part of item.parts||[])if(!part.id){part.id=uid();changed=true;}
 }return changed;
}
export function duplicateAccordionItem(content,index){
 if(content.items.length>=100||!content.items[index])return false;
 const copy=structuredClone(content.items[index]);copy.id=uid();for(const part of copy.parts||[])part.id=uid();content.items.splice(index+1,0,copy);return true;
}
export function mediaUsage(course,src){return courseMediaEntries(course).filter(e=>e.holder[e.key]===src);}
export function replaceMedia(course,oldSrc,newSrc){const uses=mediaUsage(course,oldSrc);for(const {holder,key}of uses)holder[key]=newSrc;return uses.length;}
export function removeCourseAsset(course,id){replaceMedia(course,'asset:'+id,'');course.assets=course.assets.filter(a=>a.id!==id);}
registerBlock({type:'dialogue-trainer',label:'Диалоговые тренажёры',icon:'⑂',group:'Интерактив',interactive:true,studyUnits:()=>1,defaults:newTrainer,fields:[{kind:'trainer'}],validate:c=>validTrainer(c,safeMedia),render:'dialogue-trainer'});
registerBlock({type:'software-simulation',label:'Симуляции ПО',icon:'▣',group:'Интерактив',interactive:true,studyUnits:()=>1,defaults:newSimulation,fields:[{kind:'simulation'}],validate:c=>validSimulation(c,safeMedia),render:'software-simulation'});
export const supportsRequired=def=>!!def?.interactive&&!def.assessment&&typeof def.studyUnits==='function';
export function contentTarget(content,path){
 const dialogue='messages\\.\\d+\\.(?:author|body)',text='(?:heading|body|caption)',table='rows\\.\\d+\\.\\d+\\.body',part='parts\\.\\d+\\.(?:'+text+'|'+table+'|'+dialogue+')';
 const quiz='(?:title|intro|successText|failureText|correctFeedback|incorrectFeedback|questions\\.\\d+\\.(?:prompt|correctFeedback|incorrectFeedback|options\\.\\d+\\.body|pairs\\.\\d+\\.(?:left|right)\\.body|groups\\.\\d+\\.(?:title|cards\\.\\d+\\.body)|distractors\\.\\d+\\.body))';
 const steps='(?:intro\\.(?:heading|body|buttonLabel)|steps\\.\\d+\\.(?:title|body|badgeLabel|buttons\\.\\d+\\.label|'+part+'))';
 const pattern=new RegExp('^(?:buttons\\.\\d+\\.hint\\.(?:body|'+part+')|'+steps+'|'+quiz+'|'+dialogue+'|'+text+'|'+table+'|columns\\.\\d+\\.(?:heading|body)|points\\.\\d+\\.(?:heading|body)|items\\.\\d+\\.(?:caption|heading|title|body|'+part+')|cards\\.\\d+\\.(?:front|back)\\.(?:title|body|'+part+'))$');
 if(typeof path!=='string'||!pattern.test(path))return null;const keys=path.split('.'),key=keys.pop();let holder=content;for(const k of keys){holder=holder?.[k];if(!holder)return null;}return holder&&typeof holder==='object'?{holder,key}:null;
}
export function courseMediaEntries(c){
 const entries=[];const add=(holder,key,path)=>{if(holder&&typeof holder[key]==='string')entries.push({holder,key,path});};
 add(c?.cover,'src','cover.src');add(c?.theme,'textureSrc','theme.textureSrc');
 if(Array.isArray(c?.chapters))c.chapters.forEach((ch,i)=>{if(!Array.isArray(ch?.blocks))return;ch.blocks.forEach((b,j)=>{const path=`chapters.${i}.blocks.${j}.content`;add(b?.style,'textureSrc',`chapters.${i}.blocks.${j}.style.textureSrc`);if(b?.type==='steps'){add(b.content?.intro,'src',path+'.intro.src');if(Array.isArray(b.content?.steps))b.content.steps.forEach((step,k)=>{if(Array.isArray(step?.parts))step.parts.forEach((part,n)=>{if(part?.kind==='image')add(part,'src',`${path}.steps.${k}.parts.${n}.src`);});});}if(['check-test','final-test'].includes(b?.type)){add(b.content,'cover',path+'.cover');(Array.isArray(b.content?.questions)?b.content.questions:[]).forEach((q,k)=>{add(q,'image',`${path}.questions.${k}.image`);if(Array.isArray(q?.pairs))q.pairs.forEach((p,n)=>{add(p?.left,'image',`${path}.questions.${k}.pairs.${n}.left.image`);add(p?.right,'image',`${path}.questions.${k}.pairs.${n}.right.image`);});if(Array.isArray(q?.groups))q.groups.forEach((g,n)=>{if(Array.isArray(g?.cards))g.cards.forEach((card,m)=>add(card,'image',`${path}.questions.${k}.groups.${n}.cards.${m}.image`));});(Array.isArray(q?.options)?q.options:[]).forEach((o,n)=>add(o,'image',`${path}.questions.${k}.options.${n}.image`));});}if(['image','hotspots','video','download'].includes(b?.type))add(b.content,'src',path+'.src');if(['images-two','images-three','carousel'].includes(b?.type)&&Array.isArray(b.content?.items))b.content.items.forEach((item,k)=>add(item,'src',`${path}.items.${k}.src`));if(b?.type==='list'){add(b.content,'customIcon',path+'.customIcon');if(Array.isArray(b.content?.items))b.content.items.forEach((item,k)=>add(item,'customIcon',`${path}.items.${k}.customIcon`));}if(b?.type==='flip-cards'&&Array.isArray(b.content?.cards))b.content.cards.forEach((card,k)=>{for(const side of ['front','back'])if(Array.isArray(card?.[side]?.parts))card[side].parts.forEach((part,n)=>{if(part?.kind==='image')add(part,'src',`${path}.cards.${k}.${side}.parts.${n}.src`);});});if(['accordion','tabs'].includes(b?.type)){for(const key of ['customArrow','customArrowOpen'])add(b.content,key,path+'.'+key);if(Array.isArray(b.content?.items))b.content.items.forEach((item,k)=>{if(Array.isArray(item?.parts))item.parts.forEach((part,n)=>{if(part?.kind==='image')add(part,'src',`${path}.items.${k}.parts.${n}.src`);});});}});});
 // Conversation avatars participate in the same library and archive media graph at every nesting level.
 const asList=value=>Array.isArray(value)?value:[];
 const dialogue=(value,path)=>{for(const side of ['left','right'])add(value?.[side],'src',path+'.'+side+'.src');};
 for(const [i,ch]of asList(c?.chapters).entries())for(const [j,b]of asList(ch?.blocks).entries()){
  const base=`chapters.${i}.blocks.${j}.content`,parts=(holder,path)=>{for(const [n,p]of asList(holder?.parts).entries())if(p?.kind==='dialogue')dialogue(p,`${path}.parts.${n}`);};
  if(b?.type==='button')for(const [k,item]of asList(b.content?.buttons).entries()){
   const path=base+'.buttons.'+k;
   add(item,'image',path+'.image');add(item,'hoverImage',path+'.hoverImage');
   parts(item?.hint,path+'.hint');
   for(const [n,p]of asList(item?.hint?.parts).entries()){
    if(p?.kind==='image')add(p,'src',path+'.hint.parts.'+n+'.src');
    add(p?.style,'textureSrc',path+'.hint.parts.'+n+'.style.textureSrc');
   }
  }
  if(b?.type==='dialogue')dialogue(b.content,base);
  if(b?.type==='software-simulation')for(const [k,slide]of asList(b.content?.slides).entries())add(slide,'src',`${base}.slides.${k}.src`);
  if(b?.type==='dialogue-trainer'){for(const [k,bg]of asList(b.content?.backgrounds).entries())add(bg,'src',`${base}.backgrounds.${k}.src`);for(const [k,p]of asList(b.content?.characters).entries())for(const [m,e]of asList(p.emotions).entries())add(e,'src',`${base}.characters.${k}.emotions.${m}.src`);}
  if(['accordion','tabs'].includes(b?.type))for(const [k,item]of asList(b.content?.items).entries())parts(item,`${base}.items.${k}`);
  if(b?.type==='steps')for(const [k,step]of asList(b.content?.steps).entries())parts(step,`${base}.steps.${k}`);
  if(b?.type==='flip-cards')for(const [k,card]of asList(b.content?.cards).entries())for(const side of ['front','back'])parts(card?.[side],`${base}.cards.${k}.${side}`);
 }
 return entries;
}
export function remapCourseMedia(course,idMap){for(const {holder,key}of courseMediaEntries(course))if(holder[key].startsWith('asset:'))holder[key]='asset:'+idMap.get(holder[key].slice(6));}
registerBlock({type:'code',label:'HTML / CSS / JS',icon:'</>',group:'Код',interactive:true,studyUnits:()=>1,defaults:()=>({html:'<div class="card"><h2>Ваш интерактив</h2><p id="message">HTML, CSS и JavaScript в одном блоке.</p><button id="demo">Попробовать</button></div>',css:'body{font:16px system-ui;margin:0;padding:24px;color:#292834}.card{padding:28px;border-radius:20px;background:#eee9ff}button{background:#7560d3;color:white;border:0;padding:12px 20px;border-radius:10px;cursor:pointer}',js:'document.querySelector("#demo").onclick = () => { document.querySelector("#message").textContent = "Всё работает!"; CourseStudio.complete(); };',height:300,autoHeight:true}),fields:[textField('html','HTML',true),textField('css','CSS',true),textField('js','JavaScript',true),{kind:'codeSize'}],validate:c=>contentValidator(['html','css','js'])(c)&&Number.isInteger(c.height)&&c.height>=100&&c.height<=30000&&(c.autoHeight===undefined||typeof c.autoHeight==='boolean'),render:'code'});
registerBlock({type:'embed',label:'Внешний embed',icon:'↗',group:'Код',defaults:()=>({url:'',title:'Встроенный материал',height:420}),fields:[{kind:'embedSource'},textField('title','Название'),{key:'height',label:'Высота, px',kind:'number',min:100,max:2000}],validate:c=>validEmbedOptions(c||{})&&boundedText(c?.title,500)&&safeExternal(c?.url,true)&&Number.isInteger(c.height)&&c.height>=100&&c.height<=2000,render:'embed'});
export function safeExternal(value, allowEmpty=false) {
  if (value === '' && allowEmpty) return true;
  try {const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;} catch{return false;}
}
export function safeMedia(value) {return value==='' || /^asset:[a-f0-9-]{36}$/.test(value) || safeExternal(value);}
registerBlock({type:'video',label:'Видео',icon:'▷',group:'Интерактив',interactive:true,studyUnits:()=>1,defaults:()=>({src:'',heading:'',body:'',lockSeek:true,allowDownload:false}),fields:[{kind:'videoFile'},textField('heading','Название'),textField('body','Описание',true),{kind:'videoSettings'}],validate:c=>!!c&&safeMedia(c.src)&&boundedText(c.heading,300)&&boundedText(c.body)&&typeof c.lockSeek==='boolean'&&typeof c.allowDownload==='boolean'&&validRichFields(c.rich,['heading','body']),render:'video'});
registerBlock({type:'download',label:'Материал на скачивание',icon:'⇩',group:'Интерактив',interactive:true,studyUnits:()=>1,defaults:()=>({src:'',filename:'',heading:'',body:''}),fields:[{kind:'downloadFile'},textField('heading','Название для отображения'),textField('body','Описание',true)],validate:c=>!!c&&safeMedia(c.src)&&boundedText(c.filename,300)&&boundedText(c.heading,300)&&boundedText(c.body)&&validRichFields(c.rich,['heading','body']),render:'download'});
registerBlock({type:'button',label:'Кнопка',icon:'↗',group:'Интерактив',interactive:true,studyUnits:()=>1,defaults:()=>({buttons:[newCourseButton()]}),fields:[{kind:'courseButtons'}],validate:c=>validCourseButtons(c,{safeExternal,safeMedia,validPart:validAccordionPart,validRichFields}),render:'button'});
export function newBlock(type,course) {
  const def=blockRegistry.get(type);if(!def)throw new Error('Unknown block type');
  return {id:uid(),type,version:1,content:def.defaults(course),style:{}};
}
export function newCourse(title='Новый курс',mode='chapters') {
  return {schemaVersion:FORMAT_VERSION,id:uid(),title,description:'',mode,assessmentDefaults:{shuffleQuestions:false,shuffleAnswers:true},blockAnimation:true,theme:{...themes.calm},chapters:mode==='single'?[]:[{id:uid(),title:'Первая глава',description:'',blocks:[]}],assets:[]};
}
export function demoCourse() {
  const c=newCourse('Сервис начинается с внимания');c.description='Как услышать покупателя, понять его задачу и помочь с выбором.';
  c.chapters[0].title='Начните с диалога';c.chapters[0].description='Первый контакт и открытые вопросы';
  const t=newBlock('text');t.content={heading:'У хорошей консультации есть начало',body:'Покупатель приходит не просто за напольным покрытием. Он хочет сделать дом уютнее, закончить ремонт или найти решение для сложной задачи.\n\nНачните с внимания к человеку: дайте ему осмотреться и задайте открытый вопрос.'};
  const a=newBlock('callout');a.content={heading:'Сначала — задача, потом — товар',body:'«Расскажите, для какого помещения выбираете покрытие?» — такой вопрос помогает начать полезный разговор.'};
  const b=newBlock('accordion');b.content.items=[{title:'Узнайте, что важно покупателю',body:'Спросите о помещении, условиях использования и пожеланиях.'},{title:'Уточните детали',body:'Обсудите сроки, площадь и бюджет. Не делайте предположений за покупателя.'},{title:'Предложите решение',body:'Свяжите свойства товара с задачей покупателя и объясните пользу.'}];
  c.chapters[0].blocks=[t,a,b];c.chapters.push({id:uid(),title:'Покажите подходящее решение',description:'От потребности к аргументам',blocks:[]},{id:uid(),title:'Подведите итоги',description:'Закрепление и следующий шаг',blocks:[]});return c;
}
export function validateStyle(style, partial=false) {
  if(!style||typeof style!=='object'||Array.isArray(style))return false;
  const rules={h1Size:v=>Number.isInteger(v)&&v>=12&&v<=96,h2Size:v=>Number.isInteger(v)&&v>=12&&v<=96,h3Size:v=>Number.isInteger(v)&&v>=12&&v<=96,surfaceOpacity:v=>Number.isInteger(v)&&v>=0&&v<=100,widthMode:v=>['fixed','full'].includes(v),backgroundMode:v=>['solid','gradient','texture'].includes(v),gradientColor:v=>/^#[0-9a-f]{6}$/i.test(v),gradientAngle:v=>Number.isInteger(v)&&v>=0&&v<=360,texturePreset:v=>v==='custom'||Object.hasOwn(texturePresets,v),textureSrc:safeMedia,textureSize:v=>Number.isInteger(v)&&v>=64&&v<=1200,textureRepeat:v=>['repeat','repeat-x','repeat-y','no-repeat'].includes(v),textureOpacity:v=>Number.isInteger(v)&&v>=0&&v<=100,accent:v=>/^#[0-9a-f]{6}$/i.test(v),background:v=>/^#[0-9a-f]{6}$/i.test(v),surface:v=>/^#[0-9a-f]{6}$/i.test(v),text:v=>/^#[0-9a-f]{6}$/i.test(v),borderColor:v=>/^#[0-9a-f]{6}$/i.test(v),font:v=>Object.hasOwn(fonts,v),radius:v=>Number.isFinite(v)&&v>=0&&v<=64,shadow:v=>Object.hasOwn(shadows,v),borderWidth:v=>Number.isInteger(v)&&v>=0&&v<=8,contentWidth:v=>Number.isInteger(v)&&v>=240&&v<=2400,fontSize:v=>Number.isInteger(v)&&v>=12&&v<=32,lineHeight:v=>Number.isFinite(v)&&v>=1.2&&v<=2.4,padding:v=>Number.isInteger(v)&&v>=0&&v<=96};
  return Object.entries(style).every(([k,v])=>Object.hasOwn(rules,k)&&rules[k](v))&&(partial||Object.keys(themes.calm).filter(k=>k!=='label').every(k=>k in style));
}
// The label is UI metadata rather than a CSS value; remove it when storing theme presets.
for(const t of Object.values(themes)){Object.defineProperty(t,'label',{value:t.label,enumerable:false});}
export function validateCourse(c) {
  const errors=[];const fail=(path,message)=>errors.push({path,message});
  if(!c||typeof c!=='object'||Array.isArray(c))return [{path:'course',message:'Ожидается объект курса'}];
  if(c.schemaVersion!==1)fail('schemaVersion','Поддерживается версия формата 1');
  const idOk=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
  if(!idOk(c.id))fail('id','Нужен UUID');
  if(!boundedText(c.title,300)||!c.title.trim())fail('title','Название от 1 до 300 символов');
  if(!boundedText(c.description,10000))fail('description','Некорректное описание');
  if(!['single','chapters'].includes(c.mode))fail('mode','Допустимо single или chapters');
  if(c.tags!==undefined&&!validCourseTags(c.tags))fail('tags','Теги: уникальные названия от 1 до 60 символов');
  if(c.variables!==undefined&&!validCourseVariables(c.variables))fail('variables','Проверьте имена, типы и значения переменных курса');
  if(c.exportSettings!==undefined&&!validExportSettings(c.exportSettings))fail('exportSettings','Проверьте настройки экспорта SCORM / HTML');
  if(c.protectText!==undefined&&typeof c.protectText!=='boolean')fail('protectText','Проверьте защиту текста от копирования');
  if(c.kind!==undefined&&!['course','dialogue-trainer','software-simulation'].includes(c.kind))fail('kind','Неизвестный тип проекта');
  if(c.kind==='dialogue-trainer'&&(c.chapters?.length!==1||c.chapters[0]?.blocks?.length!==1||c.chapters[0]?.blocks[0]?.type!=='dialogue-trainer'))fail('kind','Тренажёр должен содержать один сценарий');
  if(c.kind==='software-simulation'&&(c.chapters?.length!==1||c.chapters[0]?.blocks?.length!==1||c.chapters[0]?.blocks[0]?.type!=='software-simulation'))fail('kind','Симуляция должна содержать один сценарий');
  if(c.blockAnimation!==undefined&&typeof c.blockAnimation!=='boolean')fail('blockAnimation','Проверьте анимацию блоков');
  if(c.assessmentDefaults!==undefined&&(!c.assessmentDefaults||typeof c.assessmentDefaults!=='object'||Array.isArray(c.assessmentDefaults)||Object.keys(c.assessmentDefaults).some(k=>!['shuffleQuestions','shuffleAnswers'].includes(k))||['shuffleQuestions','shuffleAnswers'].some(k=>typeof c.assessmentDefaults[k]!=='boolean')))fail('assessmentDefaults','Проверьте настройки тестов по умолчанию');
  if(c.themeChoice!==undefined&&!boundedText(c.themeChoice,100))fail('themeChoice','Некорректный идентификатор темы');
  if(c.navigation!==undefined&&(!c.navigation||typeof c.navigation!=='object'||typeof c.navigation.showChapterNumber!=='boolean'||typeof c.navigation.showMenu!=='boolean'||!['free','sequential'].includes(c.navigation.mode)))fail('navigation','Проверьте настройки навигации');
  if(!validateStyle(c.theme))fail('theme','Некорректные стили курса');
  if(!Array.isArray(c.assets)||c.assets.length>1000)fail('assets','Ожидается список материалов, максимум 1000');
  const ids=new Set([c.id]),assetIds=new Set();const unique=(id,path)=>{if(!idOk(id)||ids.has(id))fail(path,'Нужен уникальный UUID');ids.add(id);};
  for(const [i,a] of (Array.isArray(c.assets)?c.assets:[]).entries()){
    if(!a||typeof a!=='object'){fail(`assets.${i}`,'Некорректный материал');continue;}
    unique(a.id,`assets.${i}.id`);assetIds.add(a.id);
    if(!boundedText(a.name,300)||!(typeof a.mime==='string'&&/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i.test(a.mime)))fail(`assets.${i}`,'Некорректные имя или тип изображения');
  }
  if(c.cover!==undefined&&(!c.cover||typeof c.cover!=='object'||!safeMedia(c.cover.src)||!boundedText(c.cover.alt,100000)||!Object.hasOwn(coverLayouts,c.cover.layout)||(c.cover.imageFit!==undefined&&!Object.hasOwn(coverImageFits,c.cover.imageFit))))fail('cover','Проверьте изображение и макет обложки');
  for(const {holder,key,path}of courseMediaEntries(c))if(holder[key].startsWith('asset:')&&!assetIds.has(holder[key].slice(6)))fail(path,'Материал не объявлен в assets');
  if(!Array.isArray(c.chapters)||c.chapters.length<(c.mode==='single'?0:1)||c.chapters.length>200){fail('chapters','В курсе с главами нужно от 1 до 200 глав; один лонгрид может быть пустым');return errors;}
  if(c.mode==='single'&&c.chapters.length>1)fail('chapters','В режиме одного лонгрида допустим только один лонгрид или один итоговый тест');
  let total=0;
  c.chapters.forEach((ch,i)=>{
    const p=`chapters.${i}`;
    if(!ch||typeof ch!=='object'){fail(p,'Некорректная глава');return;}
    unique(ch.id,`${p}.id`);
    if(ch.kind!==undefined&&!['chapter','final-test'].includes(ch.kind))fail(p+'.kind','Неизвестный тип главы');
    if(ch.kind==='final-test'&&(!Array.isArray(ch.blocks)||ch.blocks.length!==1||ch.blocks[0]?.type!=='final-test'))fail(p+'.blocks','Итоговый тест должен содержать ровно один тест');
    if(!validRichFields(ch.rich,['title','description']))fail(p+'.rich','Проверьте форматирование главы');
    if(!boundedText(ch.title,300)||!ch.title.trim()||!boundedText(ch.description,10000))fail(p,'Проверьте название и описание главы');
    if(!Array.isArray(ch.blocks)||ch.blocks.length>500){fail(`${p}.blocks`,'Максимум 500 блоков на главу');return;}
    total+=ch.blocks.length;
    ch.blocks.forEach((b,j)=>{
      const bp=`${p}.blocks.${j}`;
      if(!b||typeof b!=='object'){fail(bp,'Некорректный блок');return;}
      if(b.type==='final-test'&&ch.kind!=='final-test')fail(bp,'Итоговый тест добавляется в структуру курса');
      unique(b.id,`${bp}.id`);const def=blockRegistry.get(b.type);
      if(!def||b.version!==1){fail(bp,'Неизвестный тип или версия блока');return;}
      if(b.trainerSource!==undefined&&(!['dialogue-trainer','software-simulation'].includes(b.type)||!idOk(b.trainerSource?.id)||!Number.isInteger(b.trainerSource?.revision)||b.trainerSource.revision<1))fail(bp+'.trainerSource','Некорректная связь с тренажёром');
      if(b.required!==undefined&&(typeof b.required!=='boolean'||(b.required&&(!supportsRequired(def)||b.type==='button'))))fail(`${bp}.required`,'Обязательное изучение доступно интерактивам с правилами прохождения');
      if(!def.validate(b.content))fail(`${bp}.content`,'Содержимое не соответствует типу блока');
      if(!validateStyle(b.style,true))fail(`${bp}.style`,'Некорректные стили блока');
    });
  });
  if(total>2000)fail('chapters','Максимум 2000 блоков на курс');if(!errors.length)errors.push(...validQuestionLinks(c),...validEntryLinks(c));return errors;
}

export function duplicateChapter(course,id){
 const index=course.chapters.findIndex(ch=>ch.id===id);if(index<0||!canAddCourseChapter(course))return null;
 const source=course.chapters[index];if(course.chapters.reduce((n,ch)=>n+ch.blocks.length,0)+source.blocks.length>2000)return null;
 const copy=structuredClone(source),ids=new Map();const fresh=value=>{if(!ids.has(value))ids.set(value,uid());return ids.get(value);};
 function visit(value){if(!value||typeof value!=='object')return;for(const [key,child]of Object.entries(value)){if((key==='id'||key==='spoiler')&&typeof child==='string'&&/^[a-f0-9-]{36}$/.test(child))value[key]=fresh(child);else if(key!=='trainerSource')visit(child);}}
 visit(copy);remapButtonChapters({chapters:[copy]},ids);remapSimulationReferences({chapters:[copy]},ids);remapTrainer({chapters:[copy]},ids);remapAssessmentReferences(copy,ids);remapStepsReferences(copy,ids);if(source.title.length<=292){copy.title=source.title+' — копия';if(copy.rich?.title?.length)copy.rich.title.at(-1).runs.push({text:' — копия',marks:{}});else if(copy.rich)delete copy.rich.title;}
 course.chapters.splice(index+1,0,copy);return copy;
}

export function copyCourseDocument(source){
 const course=structuredClone(source),ids=new Map(),fresh=value=>{if(!ids.has(value))ids.set(value,uid());return ids.get(value);};
 function visit(value){if(!value||typeof value!=='object')return;for(const [key,child]of Object.entries(value)){if((key==='id'||key==='spoiler')&&typeof child==='string'&&/^[a-f0-9-]{36}$/.test(child))value[key]=fresh(child);else if(key!=='trainerSource')visit(child);}}
 visit(course);remapButtonChapters(course,ids,{clearMissing:true});remapSimulationReferences(course,ids);remapTrainer(course,ids);remapAssessmentReferences(course,ids);remapStepsReferences(course,ids);remapCourseMedia(course,ids);const standalone=['dialogue-trainer','software-simulation'].includes(course.kind);course.title=standalone?course.title.slice(0,292)+' (копия)':course.title.slice(0,190)+' — копия';if(standalone)course.chapters[0].blocks[0].content.title=course.title;delete course.share;if(course.exportSettings){course.exportSettings.identifier='cs_'+course.id.replaceAll('-','_');if(source.exportSettings.title===source.title)course.exportSettings.title=course.title;}return {course,assetMap:new Map(source.assets.map(a=>[a.id,ids.get(a.id)]))};
}

registerBlock({type:'table',label:'Таблица',icon:'▦',group:'Контент',defaults:()=>newTableContent(),fields:[{kind:'table'}],validate:validTable,render:'table'});

registerBlock({type:'check-test',label:'Проверочный тест',icon:'✓',group:'Интерактив',interactive:true,assessment:true,assessmentKind:'intermediate',assessmentLabel:'Промежуточный тест',defaults:newCheckTest,fields:[{kind:'checkTest'}],validate:c=>validCheckTest(c,safeMedia)&&validEntrySettings(c),render:'check-test'});

registerBlock({type:'final-test',label:'Итоговый тест',icon:'⊙',group:'Интерактив',structureOnly:true,interactive:true,assessment:true,assessmentKind:'final',assessmentLabel:'Итоговый тест',defaults:course=>({...newCheckTest(course),title:'Итоговый тест',intro:'Проверьте, как вы усвоили материал курса.',bankEnabled:false,sampleSize:1,pins:[]}),fields:[{kind:'checkTest'}],validate:c=>!!c&&typeof c.bankEnabled==='boolean'&&(c.testKind===undefined||c.testKind==='intermediate')&&(!c.chapterRules||c.chapterRules.length===0)&&validCheckTest(c,safeMedia),render:'check-test'});
export function addFinalTest(course){if(!canAddCourseChapter(course)||course.chapters.reduce((n,ch)=>n+ch.blocks.length,0)>=2000)return null;const chapter={id:uid(),kind:'final-test',title:'Итоговый тест',description:'',blocks:[newBlock('final-test',course)]};course.chapters.push(chapter);return chapter;}

registerBlock({type:'steps',label:'Шаги',icon:'➜',group:'Интерактив',interactive:true,studyUnits:()=>1,defaults:newStepsContent,fields:[{kind:'steps'}],validate:c=>validStepsContent(c,{safeMedia,validPart:validAccordionPart}),render:'steps'});

export function copyChapterToCourse(source,target,chapterId){
 const original=source.chapters.find(ch=>ch.id===chapterId);if(!original)throw Object.assign(new Error('Глава не найдена'),{status:404});
 if(!canAddCourseChapter(target))throw Object.assign(new Error(target.mode==='single'?'В выбранном курсе уже есть лонгрид или итоговый тест. Сначала удалите его либо вручную измените формат курса.':'Достигнут лимит глав курса'),{status:422});
 if(source.id===target.id)throw Object.assign(new Error('Выберите другой курс'),{status:422});
 const chapter=structuredClone(original),resetParts=holder=>{for(const part of holder.parts||[])part.style={};};
 for(const block of chapter.blocks){
  block.style={};if(block.type==='list'){block.content.itemStyle={};for(const item of block.content.items)item.style={};}
  if(block.type==='divider')Object.assign(block.content,{color:target.theme.accent,useThemeColor:true});
  if(['check-test','final-test'].includes(block.type)){for(const q of block.content.questions)delete q.source;if(block.type==='check-test'&&block.content.chapterRules)block.content.chapterRules=block.content.chapterRules.filter(rule=>rule.chapterId===chapterId);}
  if(['accordion','tabs'].includes(block.type))for(const item of block.content.items)resetParts(item);
  if(block.type==='steps')for(const step of block.content.steps)resetParts(step);
  if(block.type==='flip-cards')for(const card of block.content.cards){resetParts(card.front);resetParts(card.back);}
 }
 const copied=copyCourseDocument({...source,chapters:[chapter]}),fresh=copied.course.chapters[0],used=new Set(courseMediaEntries({chapters:[fresh]}).map(e=>e.holder[e.key]).filter(src=>src.startsWith('asset:')).map(src=>src.slice(6))),assets=copied.course.assets.filter(a=>used.has(a.id)),assetMap=new Map([...copied.assetMap].filter(([,id])=>used.has(id))),next=structuredClone(target);
 transferChapterVariables(source,next,fresh);next.chapters.push(fresh);next.assets.push(...assets);
 const errors=validateCourse(next);if(errors.length)throw Object.assign(new Error('Нельзя добавить главу в этот курс: '+errors[0].message),{status:422,details:errors});
 return {course:next,chapter:fresh,assetMap};
}

export function canAddCourseChapter(course){return course.chapters.length<(course.mode==='single'?1:200);}
export function addCourseChapter(course,{title=course.mode==='single'?'Лонгрид':'Новая глава',description=''}={}){if(!canAddCourseChapter(course))return null;const chapter={id:uid(),title,description,blocks:[]};course.chapters.push(chapter);return chapter;}
export function removeCourseChapter(course,id){const index=course.chapters.findIndex(ch=>ch.id===id);if(index<0)return false;const ch=course.chapters[index];if(course.mode!=='single'&&course.chapters.length===1){if(ch.kind!=='final-test')return false;course.chapters.push({id:uid(),title:'Первая глава',description:'',blocks:[]});}course.chapters.splice(index,1);remapButtonChapters(course,new Map([[id,'']]));synchronizeQuestions(course);return true;}

export function setCourseMode(course,mode){if(!['single','chapters'].includes(mode)||mode==='single'&&course.chapters.length>1)return false;course.mode=mode;if(mode==='single')course.navigation={...courseNavigation(course),showMenu:false};else if(!course.chapters.length)addCourseChapter(course);return true;}
