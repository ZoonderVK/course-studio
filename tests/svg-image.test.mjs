import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {isStaticSvg} from '../src/server/svg-image.js';import {themes,newCourse,validateCourse,texturePresets} from '../public/core.js';
const bytes=s=>new TextEncoder().encode(s),wrap=s=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+s+'</svg>';
test('SVG drawing exports, local gradients, text and generated textures are accepted',()=>{
 for(const s of [wrap('<path d="M0 0h24v24z" fill="#345"/>'),wrap('<defs><linearGradient id="a"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="24" height="24" fill="url(#a)"/>'),wrap('<style>.a{fill:#345;stroke-width:2}</style><text class="a" x="0" y="12">A &amp; B</text>')])assert.equal(isStaticSvg(bytes(s)),true,s);
 for(const key of Object.keys(texturePresets)){const source=readFileSync('public/textures/'+key+'.svg');assert.equal(isStaticSvg(source),true,key);}
});
test('SVG rejects active elements, entity declarations, external loads and CSS obfuscation',()=>{
 for(const s of ['<script>alert(1)</script>','<rect onload="alert(1)"/>','<foreignObject/>','<image href="https://example.org/a.png"/>','<use href="&#104;ttps://example.org/a.svg#a"/>','<path style="fill:url(https://example.org/a)"/>','<style>@import "a.css";</style>','<style>path{fill:u\\72l(https://example.org/a)}</style>','<animate attributeName="href" to="https://example.org"/>','<a href="javascript:alert(1)"><text>x</text></a>','<rect/><svg xmlns="http://example.org"/>','<rect style="fill:url(&#104;ttps://example.org/a)"/>'])assert.equal(isStaticSvg(bytes(wrap(s))),false,s);
 for(const s of ['<!DOCTYPE svg [<!ENTITY x SYSTEM "file:///etc/passwd">]>'+wrap('<text>&x;</text>'),'<svg><g></svg>','<svg/><svg/>',wrap('<rect width=10/>')])assert.equal(isStaticSvg(bytes(s)),false,s);
});
test('four new layout themes validate and preserve comfortable default spacing',()=>{
 assert.equal(Object.keys(themes).length,16);for(const key of ['journal','gazette','studio','terminal','air','meadow','sky','quest']){const c=newCourse();c.theme={...themes[key]};assert.deepEqual(validateCourse(c),[]);assert.ok(c.theme.padding>=24,key);}
 assert.ok(themes.journal.contentWidth<themes.gazette.contentWidth);assert.ok(themes.studio.contentWidth>=1200);assert.equal(themes.terminal.font,'mono');
});
