// Resources are local files, independent of the original hosted repository.
import {readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../../public');
export const deliveryResources={};
for(const [name,path]of [['package-runtime.js','package-runtime.js'],['course.css','course.css'],['package.css','package.css'],['LICENSE-fflate.txt','vendor/fflate-LICENSE.txt']])deliveryResources[name]=readFileSync(resolve(root,path),'utf8');
function add(path,prefix){for(const e of readdirSync(path,{withFileTypes:true})){const file=resolve(path,e.name),name=prefix+e.name;if(e.isDirectory())add(file,name+'/');else deliveryResources[name]=readFileSync(file,'utf8');}}
add(resolve(root,'textures'),'textures/');add(resolve(root,'scorm-schemas'),'schemas/');
add(resolve(root,'scorm12-schemas'),'schemas12/');
