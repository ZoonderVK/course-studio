// Anonymous learner progress is local to this browser and public course link.
export function learnerStorage(token,storage){
 let target=storage;try{if(target===undefined)target=globalThis.localStorage;}catch{target=null;}
 const key='course-studio:learning:'+token;let previous='';
 return {read(){try{const raw=target?.getItem(key);if(!raw||raw.length>2000000)return undefined;return JSON.parse(raw);}catch{return undefined;}},save(snapshot){try{const raw=JSON.stringify(snapshot);if(raw!==previous){target?.setItem(key,raw);previous=raw;}}catch{/* Browsers may disable storage; the current session still works. */}}};
}
