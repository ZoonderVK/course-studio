import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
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
const archive=zipSync(files,{level:9,mtime:new Date(2020,0,1)});
await writeFile(resolve(root,'public/course-studio-course-skill.zip'),archive);
console.log('Course Studio skill packaged.');
