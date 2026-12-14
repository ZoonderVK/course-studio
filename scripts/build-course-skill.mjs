import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {TextEncoder} from 'node:util';
import {build} from 'esbuild';
import {zipSync} from '../public/vendor/fflate.js';

const root=resolve(import.meta.dirname,'..');
const {version}=JSON.parse(await readFile(resolve(root,'package.json'),'utf8'));
const skill='course-studio-course';
const inputs={
 'SKILL.md':`docs/skills/${skill}/SKILL.md`,
 'README.txt':`docs/skills/${skill}/README.txt`,
 'references/course-studio-ai-guide.json':'public/course-studio-ai-guide.json',
 'examples/course.json':'public/course-studio-ai-example.json',
 'briefs/course.txt':'public/course-studio-ai-prompt.txt',
 'references/course-studio-trainer-ai-guide.json':'public/course-studio-trainer-ai-guide.json',
 'examples/trainer.json':'public/course-studio-trainer-ai-example.json',
 'briefs/trainer.txt':'public/course-studio-trainer-ai-prompt.txt'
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
 version,
 description:'Create and validate Course Studio courses and standalone dialogue trainers from your learning materials.',
 author:{name:'Course Studio'}
};
const codexManifest={
 ...manifest,
 skills:'./skills/',
 interface:{
  displayName:'Course Studio',
  shortDescription:'Create courses and dialogue trainers',
  longDescription:'Turn training materials into course or dialogue trainer JSON or source ZIP files and validate them before import.',
  developerName:'Course Studio',
  category:'Productivity',
  capabilities:['Create courses','Validate course source files'],
  composerIcon:'./assets/logo.png',
  logo:'./assets/logo.png'
 }
};
await writeFile(resolve(root,'public/ai-kit-version.js'),`export const aiKitVersion=${JSON.stringify(version)};\n`);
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
