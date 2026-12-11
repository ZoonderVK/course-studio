import {buttonActions,buttonHoverEffects,maxCourseButtons} from '../public/course-buttons-model.js';
import {blockRegistry,supportsRequired,texturePresets,hotspotIcons} from '../public/core.js';
export function completeCurrentSchema(schema){
 const obj=(properties,required=Object.keys(properties))=>({type:'object',properties,required}),str=(max=100000)=>({type:'string',maxLength:max}),num=(min,max)=>({type:'integer',minimum:min,maximum:max}),list=(items,min=0,max=200)=>({type:'array',items,minItems:min,maxItems:max}),id={type:'string',pattern:'^[a-f0-9-]{36}$'},bool={type:'boolean'},color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'},media={type:'string',anyOf:[{const:''},{pattern:'^asset:[a-f0-9-]{36}$'},{format:'uri',pattern:'^https://'}]};
 const variants=schema.properties.chapters.items.properties.blocks.items.oneOf,base=variants[0],styles=base.properties.style.properties;
 Object.assign(styles,{h1Size:num(12,96),h2Size:num(12,96),h3Size:num(12,96),contentWidth:num(240,2400),surfaceOpacity:num(0,100),widthMode:{enum:['fixed','full']},backgroundMode:{enum:['solid','gradient','texture']},gradientColor:color,gradientAngle:num(0,360),texturePreset:{enum:['custom',...Object.keys(texturePresets)]},textureSrc:media,textureSize:num(64,1200),textureRepeat:{enum:['repeat','repeat-x','repeat-y','no-repeat']},textureOpacity:num(0,100)});
 const variableName={type:'string',minLength:1,maxLength:64};
 const boundedVariableNumber={type:'number',minimum:-1e12,maximum:1e12};
 const variable=(type,value,extra={})=>({...obj({name:variableName,type:{const:type},value,...extra}),additionalProperties:false});
 schema.properties.variables=list({oneOf:[
  variable('text',str(4000)),variable('number',boundedVariableNumber),variable('percent',boundedVariableNumber),
  variable('currency',boundedVariableNumber,{currency:{type:'string',pattern:'^[A-Z]{3}$'}}),
  variable('date',{type:'string',format:'date',pattern:'^[0-9]{4}-[0-9]{2}-[0-9]{2}$'})
 ]},0,200);
 schema.properties.theme.properties=styles;schema.properties.assets.items.properties.mime={type:'string',pattern:'^[a-zA-Z0-9.+-]+/[a-zA-Z0-9.+-]+$'};schema.properties.protectText=bool;
 const style={...obj(styles,[]),additionalProperties:false},rich=structuredClone(base.properties.content.properties.rich.properties.body);rich.items.properties.list={enum:['ol','ul']};rich.items.properties.type={enum:['p','h1','h2','h3']};rich.items.properties.fontSize=num(12,96);rich.items.properties.align={enum:['left','center','right','justify']};const rf=keys=>({...obj(Object.fromEntries(keys.map(k=>[k,{$ref:'#/$defs/rich'}])),[]),additionalProperties:false});
 const border=obj({color,width:num(0,6),style:{enum:['solid','dotted','dashed','double','none']}}),cellStyle={...obj({color,fill:{anyOf:[color,{const:'transparent'},{const:''}]},borderColor:color,fontSize:num(8,72),fontFamily:str(200),bold:bool,italic:bool,underline:bool,strike:bool,align:{enum:['left','center','right','justify']},vertical:{enum:['top','middle','bottom']},borderWidth:num(0,6),borderStyle:{enum:['solid','dotted','dashed','double','none']},borders:obj(Object.fromEntries(['top','right','bottom','left'].map(k=>[k,border])),[])},[]),additionalProperties:false};
 const cell=obj({body:str(10000),rowSpan:num(1,100),colSpan:num(1,30),style:cellStyle,rich:rf(['body'])},['body','rowSpan','colSpan','style']);
 const table=obj({heading:str(),body:str(),caption:str(),layout:{enum:['full','left','right']},tableWidth:num(25,75),headerRow:bool,striped:bool,padding:num(4,32),borderColor:color,borderWidth:num(0,6),borderStyle:{enum:['solid','dashed','dotted','double','none']},headerFill:color,widths:list(num(60,600),1,30),rows:list(list({anyOf:[cell,{type:'null'}]},1,30),1,100),rich:rf(['heading','body','caption'])},['heading','body','caption','layout','tableWidth','headerRow','striped','padding','borderColor','borderWidth','borderStyle','headerFill','widths','rows']);
 const accordion=variants.find(v=>v.properties.type.const==='accordion').properties.content,parts=structuredClone(accordion.properties.items.items.properties.parts.items.oneOf),dialogue=structuredClone(variants.find(v=>v.properties.type.const==='dialogue').properties.content);
 const partMap=new Map(parts.map(p=>[p.properties.kind.const,p]));partMap.set('table',obj({kind:{const:'table'},id,...table.properties,style},['kind','id','style',...table.required]));partMap.set('dialogue',obj({kind:{const:'dialogue'},id,...dialogue.properties,style},['kind','id','style',...dialogue.required]));
 const image=partMap.get('image');image.properties.heading=str();image.properties.imageWidth=num(1,100);image.properties.rich=rf(['heading','body','caption']);
 const side=structuredClone(accordion.properties.items.items);side.required=['id','title','body','parts'];
 const add=(type,content)=>{const block=structuredClone(base);block.properties.type={const:type};block.properties.content=content;block.properties.style={$ref:'#/$defs/style'};const index=variants.findIndex(v=>v.properties.type.const===type);if(index<0)variants.push(block);else variants[index]=block;};
 add('table',table);add('flip-cards',obj({columns:{enum:[1,2,3,4]},height:num(200,900),heightMode:{enum:['auto','fixed']},cards:list(obj({id,front:side,back:side}),1,100)},['columns','height','cards']));
 add('hotspots',obj({src:media,alt:str(),caption:str(),body:str(),layout:{enum:['full','left','right']},imageWidth:num(1,100),markerMode:{enum:['numbered','icons']},points:list(obj({id,x:{type:'number',minimum:0,maximum:100},y:{type:'number',minimum:0,maximum:100},heading:str(300),body:str(),icon:{enum:Object.keys(hotspotIcons)},rich:rf(['heading','body'])},['id','x','y','heading','body','icon']),0,100),rich:rf(['body','caption'])},['src','alt','caption','body','layout','imageWidth','markerMode','points']));
 add('video',obj({src:media,heading:str(300),body:str(),lockSeek:bool,allowDownload:bool,rich:rf(['heading','body'])},['src','heading','body','lockSeek','allowDownload']));add('download',obj({src:media,filename:str(300),heading:str(300),body:str(),rich:rf(['heading','body'])},['src','filename','heading','body']));
 const buttonColor={anyOf:[color,{const:''}]};
 const buttonAppearance=obj({
  background:buttonColor,text:buttonColor,radius:{anyOf:[{type:'null'},num(0,80)]},
  shadow:{enum:['theme','none','soft','bold']},hoverBackground:buttonColor,hoverText:buttonColor,hoverEffect:{enum:Object.keys(buttonHoverEffects)}
 });
 const hint=obj({title:str(500),body:str(),parts:list({$ref:'#/$defs/part'}),rich:rf(['body'])},['title','body','parts']);
 add('button',obj({buttons:list(obj({
  id,label:{...str(200),pattern:'\\S'},action:{enum:Object.keys(buttonActions)},
  url:{...media,maxLength:2000,anyOf:[{const:''},{format:'uri',pattern:'^https://'}]},
  chapterId:{anyOf:[id,{const:''}]},image:media,hoverImage:media,appearance:buttonAppearance,hint
 }),1,maxCourseButtons)}));
 const standaloneImage=variants.find(v=>v.properties.type.const==='image').properties.content;Object.assign(standaloneImage.properties,{overlayColor:color,overlayOpacity:num(0,100),heroTextColor:color});
 schema.$id='urn:course-studio:course:v1';schema.$defs={part:{oneOf:[...partMap.values()]},style,rich};
 function visit(node){if(!node||typeof node!=='object')return;if(Array.isArray(node)){node.forEach(visit);return;}const p=node.properties;if(p){if(p.parts)p.parts.items={$ref:'#/$defs/part'};if(p.style&&p.style.properties?.accent)p.style={$ref:'#/$defs/style'};if(p.rich){const keys=Object.keys(p.rich.properties||{});if(keys.length)p.rich=rf(keys);}if(p.body&&!p.side&&!p.messages&&!p.kind&&p.id&&!p.rich)p.rich=rf(['body']);}for(const [key,value]of Object.entries(node))if(key!=='$defs'&&key!=='style'&&key!=='rich')visit(value);}
 visit(schema);for(const part of schema.$defs.part.oneOf){part.properties.style={$ref:'#/$defs/style'};visit(part);}
 for(const block of variants){block.properties.required=block.properties.type.const!=='button'&&supportsRequired(blockRegistry.get(block.properties.type.const))?bool:{const:false};block.properties.style={$ref:'#/$defs/style'};}
 for(const [type]of blockRegistry)if(!variants.some(v=>v.properties.type.const===type&&v.properties.content))throw Error('Schema missing '+type);
 return schema;
}
