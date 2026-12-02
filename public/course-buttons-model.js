export const buttonActions={
 continue:'Продолжить',hint:'Открыть подсказку',chapter:'Перейти к материалу',link:'Перейти по ссылке'
};
export const buttonHoverEffects={none:'Только цвета',lift:'Приподнять',glow:'Свечение'};
export const maxCourseButtons=20;

export function newCourseButton(){
 return {
  id:crypto.randomUUID(),label:'Продолжить',action:'continue',url:'',chapterId:'',
  image:'',hoverImage:'',hint:{title:'Подсказка',body:'',parts:[]},
  appearance:{background:'',text:'',radius:null,shadow:'theme',hoverBackground:'',hoverText:'',hoverEffect:'lift'}
 };
}

export function validCourseButtons(content,{safeExternal,safeMedia,validPart,validRichFields}){
 const buttons=content?.buttons;
 if(!Array.isArray(buttons)||buttons.length<1||buttons.length>maxCourseButtons)return false;
 const ids=new Set();
 const str=(value,max)=>typeof value==='string'&&value.length<=max;
 const uuid=value=>typeof value==='string'&&/^[a-f0-9-]{36}$/.test(value);
 const color=value=>value===''||typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value);
 for(const button of buttons){
  if(!button||!uuid(button.id)||ids.has(button.id)||!str(button.label,200)||!button.label.trim()||
   !Object.hasOwn(buttonActions,button.action)||!str(button.url,2000)||!safeExternal(button.url,true)||
   !(button.chapterId===''||uuid(button.chapterId))||![button.image,button.hoverImage].every(value=>typeof value==='string'&&safeMedia(value)))return false;
  ids.add(button.id);
  const {hint,appearance}=button;
  if(!hint||!str(hint.title,500)||!str(hint.body,100000)||!validRichFields(hint.rich,['body'])||
   !Array.isArray(hint.parts)||hint.parts.length>200||!hint.parts.every(validPart))return false;
  for(const part of hint.parts){if(part.id!==undefined){if(ids.has(part.id))return false;ids.add(part.id);}}
  if(!appearance||!['background','text','hoverBackground','hoverText'].every(key=>color(appearance[key]))||
   !(appearance.radius===null||Number.isInteger(appearance.radius)&&appearance.radius>=0&&appearance.radius<=80)||
   !['theme','none','soft','bold'].includes(appearance.shadow)||!Object.hasOwn(buttonHoverEffects,appearance.hoverEffect))return false;
 }
 return true;
}

export function hasContinueButton(content){return content.buttons.some(button=>button.action==='continue');}

export function copyButtonAppearance(source,buttons){
 for(const button of buttons){
  if(button===source)continue;
  button.appearance={...source.appearance};
  button.image=source.image;
  button.hoverImage=source.hoverImage;
 }
}

export function remapButtonChapters(course,ids,{clearMissing=false}={}){
 for(const chapter of course.chapters)for(const block of chapter.blocks){
  if(block.type!=='button')continue;
  for(const button of block.content.buttons){
   if(ids.has(button.chapterId))button.chapterId=ids.get(button.chapterId);
   else if(clearMissing&&button.chapterId)button.chapterId='';
  }
 }
}
function contrastingInk(hex){
 const color=/^#[0-9a-f]{6}$/i.test(hex)?hex:'#7560d3';
 const channels=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
 const luminance=channels.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
 return luminance>.179?'#000000':'#ffffff';
}

export function courseButtonColors(appearance,theme){
 const background=appearance.background||theme.accent,hoverBackground=appearance.hoverBackground||background;
 return {background,hoverBackground,text:appearance.text||contrastingInk(background),
  hoverText:appearance.hoverText||appearance.text||contrastingInk(hoverBackground)};
}
