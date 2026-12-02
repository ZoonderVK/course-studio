import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {TextEncoder} from 'node:util';
import {build} from 'esbuild';
import {zipSync} from '../public/vendor/fflate.js';

const root=resolve(import.meta.dirname,'..');
const skill='course-studio-course';
const inputs={
 'SKILL.md':`docs/skills/${skill}/SKILL.md`,
 'README.txt':`docs/skills/${skill}/README.txt`,
 'references/course-studio-ai-guide.json':'public/course-studio-ai-guide.json',
 'examples/course.json':'public/course-studio-ai-example.json'
};
const files={};
for(const [name,path] of Object.entries(inputs))files[`${skill}/${name}`]=await readFile(resolve(root,path));
const {outputFiles}=await build({
 entryPoints:[resolve(root,'scripts/ai-skill/check-course.mjs')],
 bundle:true,platform:'node',format:'esm',target:'node24',write:false
});
files[`${skill}/scripts/check-course.mjs`]=outputFiles[0].contents;
const manifest={
 name:skill,
 version:'1.2.0',
 description:'Create and validate importable Course Studio courses from your learning materials.',
 author:{name:'Course Studio'}
};
const codexManifest={
 ...manifest,
 skills:'./skills/',
 interface:{
  displayName:'Course Studio',
  shortDescription:'Create Course Studio courses',
  longDescription:'Turn training materials into Course Studio JSON or source ZIP files and validate them before import.',
  developerName:'Course Studio',
  category:'Productivity',
  capabilities:['Create courses','Validate course source files'],
  composerIcon:'./assets/logo.png',
  logo:'./assets/logo.png'
 }
};
const pluginFiles={
 '.codex-plugin/plugin.json':new TextEncoder().encode(JSON.stringify(codexManifest,null,2)+'\n'),
 '.claude-plugin/plugin.json':new TextEncoder().encode(JSON.stringify(manifest,null,2)+'\n'),
 'assets/logo.png':await readFile(resolve(root,'docs/skills',skill,'logo.png')),
 ...Object.fromEntries(Object.entries(files).map(([name,contents])=>['skills/'+name,contents]))
};
const zipOptions={level:9,mtime:new Date(2020,0,1)};
await Promise.all([
 writeFile(resolve(root,'public/course-studio-course-skill.zip'),zipSync(files,zipOptions)),
 writeFile(resolve(root,'public/course-studio-codex-plugin.zip'),zipSync(pluginFiles,zipOptions))
]);
console.log('Course Studio skill and Codex / Claude Code plugin packaged.');
