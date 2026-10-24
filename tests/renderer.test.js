import test from 'node:test';
import assert from 'node:assert/strict';
import {applyTheme} from '../public/renderer.js';
import {themes} from '../public/core.js';
test('course tokens use CSS setProperty and keep units',()=>{const values={};applyTheme({style:{setProperty:(k,v)=>values[k]=v}},themes.calm);assert.equal(values['--accent'],'#7560d3');assert.equal(values['--radius'],'16px');assert.equal(values['--course-leading'],'1.7');assert.equal(values['--content-width'],'820px');});
test('individual block style inherits unmodified theme values',()=>{const values={};applyTheme({style:{setProperty:(k,v)=>values[k]=v}},themes.calm,{radius:0,padding:48,surface:'#000000'});assert.equal(values['--radius'],'0px');assert.equal(values['--block-padding'],'48px');assert.equal(values['--surface'],'#000000');assert.equal(values['--accent'],themes.calm.accent);assert.equal(themes.calm.radius,16);});
