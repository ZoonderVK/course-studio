import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newCourse,newBlock,newAccordionPart,insertAccordionPartBefore,duplicateAccordionPart,validateCourse,removeContentUnit,setCalloutPreset,calloutPresets,partKinds} from '../public/core.js';
import {createHistory} from '../public/history.js';

test('nested insertion uses stable before IDs and rejects stale anchors, unknown kinds and overflow',()=>{
 const item={id:crypto.randomUUID(),parts:[newAccordionPart('text'),newAccordionPart('image')]},[a,b]=item.parts;
 for(const kind of Object.keys(partKinds)){const part=insertAccordionPartBefore(item,kind,b.id);assert.equal(part.kind,kind);assert.equal(item.parts.at(-1),b);}
 assert.equal(item.parts[0],a);const snapshot=structuredClone(item);assert.equal(insertAccordionPartBefore(item,'text','gone'),null);assert.equal(insertAccordionPartBefore(item,'video',b.id),null);assert.deepEqual(item,snapshot);
 item.parts=Array.from({length:200},()=>newAccordionPart('text'));assert.equal(insertAccordionPartBefore(item,'text'),null);assert.equal(duplicateAccordionPart(item,item.parts[0].id),null);assert.equal(item.parts.length,200);
});
test('nested copies renew owned identities, preserve rich/table/image data and media links, and undo exactly',()=>{
 const course=newCourse(),block=newBlock('tabs');course.chapters[0].blocks=[block];const item=block.content.items[2],history=createHistory();
 for(const kind of Object.keys(partKinds))insertAccordionPartBefore(item,kind);
 const image=item.parts.find(p=>p.kind==='image');image.src='https://example.org/diagram.png';image.caption='Подпись';image.rich={caption:[{runs:[{text:'Подпись',marks:{bold:true}}]}]};
 history.reset(course);const baseline=structuredClone(course);
 const withoutIds=value=>Array.isArray(value)?value.map(withoutIds):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([key])=>key!=='id').map(([key,v])=>[key,withoutIds(v)])):value;
 for(const part of [...item.parts]){const copy=duplicateAccordionPart(item,part.id);assert.notEqual(copy.id,part.id);assert.deepEqual(withoutIds(copy),withoutIds(part));if(part.kind==='dialogue')for(let i=0;i<part.messages.length;i++)assert.notEqual(copy.messages[i].id,part.messages[i].id);if(part.kind==='image'){assert.equal(copy.src,image.src);assert.deepEqual(copy.rich,image.rich);copy.rich.caption[0].runs[0].text='Копия';assert.equal(image.rich.caption[0].runs[0].text,'Подпись');}}
 assert.deepEqual(validateCourse(course),[]);history.commit(course);assert.deepEqual(history.undo(),baseline);
});
test('legacy photos validate, new rich bodies and placements survive JSON and reduction to one image',()=>{
 const course=newCourse(),row=newBlock('images-two');course.chapters[0].blocks=[row];assert.deepEqual(validateCourse(course),[]);
 const item=row.content.items[1];Object.assign(item,{body:'Пояснение',textPosition:'above',rich:{body:[{runs:[{text:'Пояснение',marks:{italic:true}}]}]}});assert.deepEqual(validateCourse(JSON.parse(JSON.stringify(course))),[]);
 assert.equal(removeContentUnit(row,'items',0),'removed');assert.equal(row.type,'image');assert.equal(row.content.body,'Пояснение');assert.equal(row.content.textPosition,'above');assert.deepEqual(row.content.rich,item.rich);assert.deepEqual(validateCourse(course),[]);
 row.content.textPosition='sideways';assert.ok(validateCourse(course).length);
});
test('AI schema and guide describe photo body independently from caption and all filled presets',()=>{
 const schema=JSON.parse(readFileSync(new URL('../docs/course.schema.json',import.meta.url))),guide=JSON.parse(readFileSync(new URL('../public/course-studio-ai-guide.json',import.meta.url))),variants=schema.properties.chapters.items.properties.blocks.items.oneOf;
 const photo=variants.find(v=>v.properties.type.const==='images-three').properties.content.properties.items.items;assert.ok(photo.properties.body);assert.deepEqual(photo.properties.textPosition.enum,['above','below']);assert.ok(photo.properties.rich.properties.body);assert.ok(!photo.required.includes('body'));
 assert.deepEqual(validateCourse(guide.authoringExample.course),[]);
 for(const variant of ['tip-filled','info-filled','important-filled']){assert.ok(calloutPresets[variant].surface);const b=newBlock('callout');setCalloutPreset(b.content,variant);assert.equal(b.content.edge,'none');assert.equal(b.content.icon,calloutPresets[variant].icon);}
 assert.match(guide.promptTemplate,/Текст для каждого изображения/);
});
