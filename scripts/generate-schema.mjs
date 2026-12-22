import {addSimulationSchema} from './simulation-schema.mjs';
import {addTrainerSchema} from './trainer-schema.mjs';
import {completeCurrentSchema} from './current-schema.mjs';
import {addCourseTagsSchema} from './course-tags-schema.mjs';
import {addExportSchema} from './export-schema.mjs';
import {addImageHeadingSchema} from './image-heading-schema.mjs';
import {addDialogueSchema} from './dialogue-schema.mjs';
import {addEntrySchema} from './entry-schema.mjs';
import {addStepsSchema} from './steps-schema.mjs';
import {addAssessmentSchema} from './assessment-schema.mjs';
import {writeFileSync} from 'node:fs';
import {themes,blockRegistry,fonts,shadows,calloutPresets,calloutIcons,calloutEdges,coverLayouts,imageLayouts,listIcons,dividerPresets} from '../public/core.js';
const string=max=>({type:'string',maxLength:max});
const number=(minimum,maximum,integer=false)=>({type:integer?'integer':'number',minimum,maximum});
const uuid={type:'string',pattern:'^[a-f0-9-]{36}$'};
const object=(properties,required=Object.keys(properties))=>({type:'object',properties,required});
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
const styleProps={accent:color,background:color,surface:color,text:color,borderColor:color,font:{enum:Object.keys(fonts)},radius:number(0,64),shadow:{enum:Object.keys(shadows)},borderWidth:number(0,8,true),contentWidth:number(560,1200,true),fontSize:number(12,32,true),lineHeight:number(1.2,2.4),padding:number(0,96,true)};
const media={type:'string',anyOf:[{const:''},{pattern:'^asset:[a-f0-9-]{36}$'},{format:'uri',pattern:'^https://'}]};
const richRun=object({text:string(100000),marks:{...object({bold:{type:'boolean'},italic:{type:'boolean'},underline:{type:'boolean'},strike:{type:'boolean'},color,highlight:color,vertical:{enum:['sub','sup']},link:{type:'string',maxLength:4096,pattern:'^https?://'},note:{type:'string',minLength:1,maxLength:5000},spoiler:{oneOf:[{type:'boolean'},uuid]}},[]),additionalProperties:false}});
const richDoc={type:'array',maxItems:1000,items:object({runs:{type:'array',maxItems:10000,items:richRun}})};
const richFields=(names)=>({...object(Object.fromEntries(names.map(n=>[n,richDoc])),[]),additionalProperties:false});
const content={
 text:object({heading:string(100000),body:string(100000),rich:richFields(['heading','body'])},['heading','body']),callout:object({heading:string(100000),body:string(100000),rich:richFields(['heading','body']),variant:{enum:Object.keys(calloutPresets)},icon:{enum:Object.keys(calloutIcons)},edge:{enum:calloutEdges}},['heading','body']),
 image:object({src:media,alt:string(100000),caption:string(100000),layout:{enum:Object.keys(imageLayouts)},textPosition:{enum:['above','below']},body:string(100000),rich:richFields(['body','caption']),imageWidth:number(1,100,true)},['src','alt','caption']),
 accordion:object({items:{type:'array',maxItems:100,items:object({title:string(500),body:string(100000),rich:richFields(['title','body'])},['title','body'])},arrowStyle:{enum:['chevron','plus','triangle','circle','custom']},customArrow:media,customArrowOpen:media,customArrowSize:number(8,96,true),customArrowOpenSize:number(8,96,true)},['items']),
 code:object({html:string(100000),css:string(100000),js:string(100000),height:number(100,30000,true),autoHeight:{type:'boolean'}},['html','css','js','height']),
 embed:object({url:{type:'string',anyOf:[{const:''},{format:'uri',pattern:'^https://'}]},title:string(500),height:number(100,2000,true),allowFullscreen:{type:'boolean'},referrerPolicy:{enum:['no-referrer','strict-origin-when-cross-origin','origin','same-origin']}},['url','title','height'])
};
const textUnit=object({heading:string(100000),body:string(100000),rich:richFields(['heading','body'])},['heading','body']);
for(const [type,count]of [['text-two',2],['text-three',3]])content[type]=object({columns:{type:'array',minItems:count,maxItems:count,items:{...textUnit,properties:{...textUnit.properties,weight:number(1,10,true)}}}});
content.list=object({start:number(-2147483648,2147483647,true),mode:{enum:['bullet','numbered','icon']},layout:{enum:['vertical','cards']},columns:{enum:[2,3,4]},icon:{enum:Object.keys(listIcons)},customIcon:media,iconSize:number(8,96,true),itemStyle:{...object(styleProps,[]),additionalProperties:false},items:{type:'array',minItems:1,maxItems:100,items:object({id:uuid,...textUnit.properties,style:{...object(styleProps,[]),additionalProperties:false},icon:{enum:Object.keys(listIcons)},customIcon:media,iconSize:number(8,96,true)},['id','heading','body','style'])}},['mode','layout','icon','customIcon','itemStyle','items']);
content.divider=object({badgeNumber:number(-2147483648,2147483647,true),badgeText:string(200),preset:{enum:Object.keys(dividerPresets)},color,useThemeColor:{type:"boolean"},thickness:number(1,8,true),width:number(15,100,true),spacing:number(0,80,true),motionDuration:number(8,40,true)},['preset','color','thickness','width','spacing']);
const photo=object({id:uuid,src:media,alt:string(100000),caption:string(100000),weight:number(1,10,true),rich:richFields(['caption'])},['id','src','alt','caption','weight']);
for(const [type,count]of [['images-two',2],['images-three',3],['carousel',null]])content[type]=object({items:{type:'array',minItems:count||1,maxItems:count||100,items:count?{...photo,properties:{...photo.properties,body:string(100000),textPosition:{enum:['above','below']},rich:richFields(['caption','body'])}}:photo}});
const parts={oneOf:[
 object({kind:{const:'text'},body:string(100000),rich:richFields(['body'])},['kind','body']),
 object({kind:{const:'list'},start:number(-2147483648,2147483647,true),body:string(100000),ordered:{type:'boolean'},rich:richFields(['body'])},['kind','body','ordered']),
 object({kind:{const:'image'},src:media,alt:string(100000),caption:string(100000),layout:{enum:['full','left','right']},body:string(100000),rich:richFields(['body','caption'])},['kind','src','alt','caption','layout','body'])
]};
parts.oneOf.push(object({kind:{const:'callout'},...content.callout.properties},['kind','heading','body']));
for(const variant of parts.oneOf){variant.properties.id=uuid;variant.properties.style={...object(styleProps,[]),additionalProperties:false};}
content.accordion.properties.items.items.properties.id=uuid;
content.accordion.properties.items.items.properties.parts={type:'array',maxItems:200,items:parts};
content.tabs=object({placement:{enum:['top','left']},items:{...structuredClone(content.accordion.properties.items),minItems:1}});
const block={oneOf:[...blockRegistry].map(([type])=>object({id:uuid,type:{const:type},version:{const:1},content:content[type],style:{...object(styleProps,[]),additionalProperties:false}}))};
const course={...object({schemaVersion:{const:1},id:uuid,title:{...string(300),minLength:1,pattern:'\\S'},description:string(10000),mode:{enum:['single','chapters']},theme:{...object(styleProps,Object.keys(themes.calm)),additionalProperties:false},chapters:{type:'array',minItems:0,maxItems:200,items:object({id:uuid,title:{...string(300),minLength:1,pattern:'\\S'},description:string(10000),blocks:{type:'array',maxItems:500,items:block}})},assets:{type:'array',maxItems:1000,items:object({id:uuid,name:string(300),mime:{enum:['image/png','image/jpeg','image/webp','image/gif']}})}}),allOf:[{if:{properties:{mode:{const:'single'}}},then:{properties:{chapters:{maxItems:1}}},else:{properties:{chapters:{minItems:1}}}}]};
for(const variant of block.oneOf)variant.properties.required=['accordion','carousel','tabs','code'].includes(variant.properties.type.const)?{type:'boolean'}:{const:false};
course.properties.navigation=object({showChapterNumber:{type:'boolean'},showMenu:{type:'boolean'},mode:{enum:['free','sequential']}});
course.properties.themeChoice=string(100);
course.properties.cover=object({src:media,alt:string(100000),layout:{enum:Object.keys(coverLayouts)}});
course.properties.chapters.items.properties.rich=richFields(['title','description']);
const schema={$schema:'https://json-schema.org/draft/2020-12/schema',title:'Course Studio — source course v1',...course};
addAssessmentSchema(schema);
addStepsSchema(schema);
addEntrySchema(schema);
addDialogueSchema(schema);
addImageHeadingSchema(schema);
addExportSchema(schema);
addCourseTagsSchema(schema);
addTrainerSchema(schema);
addSimulationSchema(schema);
completeCurrentSchema(schema);
writeFileSync('docs/course.schema.json',JSON.stringify(schema,null,2)+'\n');
writeFileSync('docs/import.schema.json',JSON.stringify({$schema:schema.$schema,title:'Course Studio — native import package v1',...object({format:{const:'course-studio'},version:{const:1},course:{$ref:'./course.schema.json'},assets:{type:'array',maxItems:1000,items:{...object({id:uuid,base64:{type:'string',contentEncoding:'base64'},path:{type:'string',pattern:'^media/'},stock:{type:'string',pattern:'^[a-f0-9]{64}$'},sha256:{type:'string',pattern:'^[a-f0-9]{64}$'}},['id']),oneOf:[{required:['base64']},{required:['path']},{required:['stock']}]}}})},null,2)+'\n');
console.log('JSON Schema generated. Semantic constraints are enforced by validateCourse.');
