import test from 'node:test';import assert from 'node:assert/strict';
import {readRichDOM,richPlainText,alignRichParagraphs,nonbreakingRichSpaces,applyRichMark,validRichDoc} from '../public/rich-model.js';
import {newCourse,newBlock,newAccordionPart,duplicateChapter,validateCourse} from '../public/core.js';
import {shortcutAction,shortcutLabel} from '../public/rich-toolbar.js';
const paragraph=text=>({runs:[{text,marks:{}}]});
test('alignment changes the current or selected paragraphs, preserves marks and survives other formatting',()=>{
 const doc=[paragraph('Первый абзац'),paragraph('Второй абзац')];doc[1].runs[0].marks={bold:true,note:'Пояснение'};
 const aligned=alignRichParagraphs(doc,14,14,'right');assert.equal(aligned[0].align,undefined);assert.equal(aligned[1].align,'right');assert.deepEqual(aligned[1].runs,doc[1].runs);assert.equal(doc[1].align,undefined);
 const all=alignRichParagraphs(aligned,0,richPlainText(doc).length,'justify');assert.ok(all.every(p=>p.align==='justify'));const linked=applyRichMark(all,0,6,'link','https://example.org');assert.equal(linked[0].align,'justify');assert.equal(linked[1].align,'justify');assert.equal(validRichDoc(linked),true);assert.equal(validRichDoc([{...paragraph('x'),align:'url(x)'}]),false);
});
test('DOM serialization retains paragraph and heading alignment with left as the default',()=>{
 const text=s=>({nodeType:3,nodeValue:s}),node=(tag,children,style={})=>({nodeType:1,tagName:tag,childNodes:children,style,getAttribute:()=>null});
 const doc=readRichDOM(node('DIV',[node('P',[text('Слева')]),node('P',[text('Центр')],{textAlign:'center'}),node('P',[text('Справа')],{textAlign:'right'})]));assert.deepEqual(doc.map(p=>p.align||'left'),['left','center','right']);assert.equal(readRichDOM(node('H2',[text('Заголовок')],{textAlign:'center'}))[0].align,'center');
});
test('nonbreaking spaces bind Russian short words across rich runs without damaging text, links or paragraph boundaries',()=>{
 const doc=[{align:'center',runs:[{text:'В ',marks:{bold:true}},{text:'и на работе, с коллегами. А. С. Пушкин, 10 кг. ',marks:{note:'Справка'}},{text:'https://example.org/path',marks:{link:'https://example.org/path'}}]},paragraph('Для команды\nНа новой строке. Уже\u00a0связано.')];
 const result=nonbreakingRichSpaces(doc);assert.equal(richPlainText(result),'В\u00a0и\u00a0на\u00a0работе, с\u00a0коллегами. А.\u00a0С.\u00a0Пушкин, 10\u00a0кг. https://example.org/path\n\nДля\u00a0команды\nНа\u00a0новой строке. Уже\u00a0связано.');assert.equal(result[0].align,'center');assert.deepEqual(result[0].runs.map(r=>r.marks),doc[0].runs.map(r=>r.marks));assert.deepEqual(nonbreakingRichSpaces(result),result);assert.equal(doc[0].runs[0].text,'В ');
 const chosen=nonbreakingRichSpaces([paragraph('В доме и на улице')],9,17);assert.equal(richPlainText(chosen),'В доме и на\u00a0улице');
});
test('chapter copy gets independent nested identities, shares media and retains all editable content',()=>{
 const c=newCourse('Курс'),ch=c.chapters[0];ch.rich={title:[paragraph(ch.title)],description:[{...paragraph('Описание'),align:'right'}]};ch.description='Описание';const a=newBlock('accordion'),f=newBlock('flip-cards'),list=newBlock('list'),asset='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';a.required=true;a.content.items[0].parts=[{...newAccordionPart('image'),src:'asset:'+asset}];f.content.cards[0].front.parts[0].rich={body:[{align:'center',runs:[{text:'Скрытый',marks:{spoiler:asset}}]}]};ch.blocks=[a,f,list];c.assets=[{id:asset,name:'a.svg',mime:'image/svg+xml'}];
 const before=structuredClone(ch),copy=duplicateChapter(c,ch.id);assert.ok(copy);assert.equal(c.chapters[1],copy);assert.notEqual(copy.id,ch.id);assert.equal(copy.title,ch.title+' — копия');assert.deepEqual(ch,before);assert.deepEqual(copy.rich.description,ch.rich.description);assert.equal(copy.blocks[0].required,true);assert.equal(copy.blocks[0].content.items[0].parts[0].src,'asset:'+asset);assert.equal(c.assets.length,1);
 const identities=value=>value&&typeof value==='object'?Object.entries(value).flatMap(([key,v])=>key==='id'?[v]:identities(v)):[];const original=new Set(identities(ch));assert.ok(identities(copy).every(id=>!original.has(id)));copy.blocks[2].content.items[0].body='Новый текст';assert.notEqual(ch.blocks[2].content.items[0].body,'Новый текст');assert.deepEqual(validateCourse(c),[]);
 c.mode='single';c.chapters=[ch];assert.equal(duplicateChapter(c,ch.id),null);assert.equal(c.mode,'single');assert.equal(duplicateChapter(c,'missing'),null);
});
test('keyboard shortcuts use physical keys in Russian and English layouts and advertise the actual combinations',()=>{
 assert.equal(shortcutAction({ctrlKey:true,code:'KeyB',key:'и'}),'bold');assert.equal(shortcutAction({metaKey:true,shiftKey:true,code:'KeyE'}),'center');assert.equal(shortcutAction({ctrlKey:true,shiftKey:true,code:'KeyB'}),null);assert.equal(shortcutAction({ctrlKey:true,altKey:true,code:'KeyB'}),null);assert.match(shortcutLabel('bold'),/B/);assert.match(shortcutLabel('justify'),/Shift.*J/);
});
