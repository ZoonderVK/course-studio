import {newSimulationSlide,newSimulationElement} from './simulation-model.js';
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
export function validRecordingManifest(value){
 if(value?.format!=='course-studio-recording'||value.version!==1||!Array.isArray(value.frames)||!value.frames.length||value.frames.length>500)return false;
 const ids=new Set(),files=new Set();return value.frames.every(f=>{if(!f||typeof f.id!=='string'||!/^[a-f0-9-]{36}$/.test(f.id)||ids.has(f.id)||typeof f.file!=='string'||!/^frames\/[0-9]{4,6}\.png$/.test(f.file)||files.has(f.file)||!['click','manual'].includes(f.kind)||!int(f.width,64,16384)||!int(f.height,64,16384)||f.width*f.height>32000000||typeof f.sha256!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256)||typeof f.label!=='string'||f.label.length>300||f.kind==='click'&&(!int(f.click?.x,0,f.width-1)||!int(f.click?.y,0,f.height-1)))return false;ids.add(f.id);files.add(f.file);return true;});
}
export function recordingSlides(recording,mode,assets,{offset=0}={}){
 if(!validRecordingManifest(recording)||!['theory','practice'].includes(mode))throw Error('Некорректная запись');
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 return recording.frames.map((f,index)=>{
  const asset=assets.get(f.id);if(!asset)throw Error('Не найден скриншот записи');
  const s=newSimulationSlide({title:(f.kind==='click'?'Шаг ':'Кадр ')+(offset+index+1),src:'asset:'+asset,width:f.width,height:f.height});
  if(f.kind==='manual'){s.points=0;if(mode==='theory'){const b=newSimulationElement('bubble',s);b.text='Добавьте пояснение к этому шагу.';s.elements=[b];}return s;}
  const e=newSimulationElement(mode==='theory'?'spotlight':'hotspot',s);e.width=Math.min(96,s.width);e.height=Math.min(48,s.height);e.x=clamp(f.click.x-e.width/2,0,s.width-e.width);e.y=clamp(f.click.y-e.height/2,0,s.height-e.height);e.clickable=true;e.text=f.label.trim()||'Область нажатия';s.elements=[e];
  if(mode==='theory'){const b=newSimulationElement('bubble',s);b.width=Math.min(420,Math.max(48,Math.round(s.width*.36)));b.height=Math.min(120,Math.max(36,Math.round(s.height*.18)));b.x=clamp(f.click.x-b.width/2,0,s.width-b.width);const below=e.y+e.height+24+b.height<=s.height;b.y=clamp(below?e.y+e.height+24:e.y-b.height-24,0,s.height-b.height);b.tail=below?'top':'bottom';b.text=f.label.trim()?'Нажмите «'+f.label.trim()+'».':'Нажмите в выделенную область.';s.elements.push(b);}
  return s;
 });
}
