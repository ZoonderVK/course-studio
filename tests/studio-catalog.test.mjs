import test from 'node:test';
import assert from 'node:assert/strict';
import {groupedBlocks,newCourse,newBlock,validateCourse} from '../public/core.js';
import {blockIconPaths,filterBlockGroups} from '../public/studio-icons.js';

test('catalog keeps every available block and category in registry order',()=>{
 const groups=groupedBlocks();assert.deepEqual(filterBlockGroups(groups,'   '),groups);
 for(const [,definitions]of groups)for(const def of definitions)assert.ok(blockIconPaths[def.type],def.type+' has a local SVG');
 assert.equal(groups.flatMap(([,defs])=>defs).some(def=>def.type==='final-test'),false);
});
test('catalog searches Russian names, synonyms, ё and multiple words without changing definitions',()=>{
 const groups=groupedBlocks(),before=groups.map(([group,defs])=>[group,[...defs]]),types=query=>filterBlockGroups(groups,query).flatMap(([,defs])=>defs.map(def=>def.type));
 assert.ok(types('ФОТО').includes('image'));assert.ok(types('вкладки').includes('tabs'));assert.ok(types('ВОПРОСЫ').includes('check-test'));
 assert.ok(types('тренажёр').includes('dialogue-trainer'));assert.deepEqual(types('три колонки'),['text-three']);assert.deepEqual(types('несуществующий запрос'),[]);
 assert.deepEqual(groups,before);
});
test('every catalog factory accepts the course context used by the picker',()=>{
 const course=newCourse();
 for(const [,defs]of groupedBlocks())for(const def of defs){
  const block=newBlock(def.type,course);course.chapters[0].blocks=[block];
  assert.deepEqual(validateCourse(course),[],def.type);
  if(def.type==='table'){assert.equal(block.content.rows.length,3);assert.equal(block.content.widths.length,3);}
 }
});
