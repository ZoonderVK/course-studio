export const normalizeTagName=value=>typeof value==='string'?value.normalize('NFC').trim().replace(/\s+/g,' '):'';
export const tagKey=value=>normalizeTagName(value).toLocaleLowerCase('ru-RU');
export const validTagName=value=>typeof value==='string'&&value===normalizeTagName(value)&&value.length>0&&value.length<=60&&!/[\u0000-\u001f\u007f]/u.test(value);
export function validCourseTags(tags){return Array.isArray(tags)&&tags.every(validTagName)&&new Set(tags.map(tagKey)).size===tags.length;}
export function mergeTags(...lists){const names=new Map();for(const list of lists)for(const name of list||[])if(validTagName(name)&&!names.has(tagKey(name)))names.set(tagKey(name),name);return [...names.values()].sort((a,b)=>a.localeCompare(b,'ru',{sensitivity:'base',numeric:true}));}
export function filterCourses(courses,{query='',tags=[]}={}){const needle=tagKey(query),selected=new Set(tags.map(tagKey));return courses.filter(c=>{const assigned=new Set((c.tags||[]).map(tagKey));return [...selected].every(t=>assigned.has(t))&&tagKey([c.title,c.description,c.ownerName,...c.tags||[]].join(' ')).includes(needle);});}
export function readLibraryView(storage,userId){try{return storage?.getItem('course-studio:library-view:'+userId)==='list'?'list':'grid';}catch{return 'grid';}}
export function writeLibraryView(storage,userId,view){try{storage?.setItem('course-studio:library-view:'+userId,view==='list'?'list':'grid');}catch{}}
