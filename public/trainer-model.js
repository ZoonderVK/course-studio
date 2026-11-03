// Portable branching dialogue contract. No server dependencies.
const id=()=>crypto.randomUUID(),text=(s,n=100000)=>typeof s==='string'&&s.length<=n;
export function trainerCard(type='speech',next='') {return {id:id(),type,title:type==='result'?'Итоги':'Новая сцена',body:'',backgroundId:'',characterId:'',emotionId:'',next,shuffle:false,answers:[],x:40,y:40};}
export function newTrainer(){const end=trainerCard('result'),start=trainerCard('speech',end.id);start.title='Начало';start.body='Добро пожаловать!';start.x=40;end.x=380;return {title:'Новый диалог',showScore:false,passScore:0,startId:start.id,backgrounds:[],characters:[],cards:[start,end]};}
export function trainerTotal(c){return c.cards.reduce((sum,n)=>sum+n.answers.reduce((s,a)=>s+Math.max(0,a.points),0),0);}
export function validTrainer(c,safeMedia){
 if(!c||(c.showScore!==undefined&&typeof c.showScore!=='boolean')||!text(c.title,300)||!c.title.trim()||!Number.isSafeInteger(c.passScore)||c.passScore<0||!Array.isArray(c.cards)||c.cards.length<2||c.cards.length>500||!Array.isArray(c.backgrounds)||c.backgrounds.length>500||!Array.isArray(c.characters)||c.characters.length>200)return false;
 if(c.cards.some(n=>!n||typeof n!=='object'||!Array.isArray(n.answers))||c.characters.some(p=>!p||!Array.isArray(p.emotions)||p.emotions.some(e=>!e))||c.backgrounds.some(b=>!b))return false;
 const seen=new Set(),uuid=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v)&&!seen.has(v)&&!!seen.add(v);
 if(!c.backgrounds.every(b=>b&&uuid(b.id)&&text(b.name,300)&&safeMedia(b.src)))return false;
 if(!c.characters.every(p=>p&&uuid(p.id)&&text(p.name,120)&&Array.isArray(p.emotions)&&p.emotions.length>0&&p.emotions.length<=100&&['Нейтральная','Нейтральный'].includes(p.emotions[0].name)&&p.emotions.every(e=>e&&uuid(e.id)&&text(e.name,120)&&safeMedia(e.src))))return false;
 const ids=new Set(c.cards.map(n=>n?.id));if(!ids.has(c.startId)||c.cards.find(n=>n.id===c.startId)?.type==='result'||c.cards.filter(n=>n.type==='result').length!==1)return false;
 if(!c.cards.every(n=>n&&uuid(n.id)&&['info','speech','choice','result'].includes(n.type)&&text(n.title,300)&&text(n.body)&&(n.successText===undefined||text(n.successText))&&(n.failureText===undefined||text(n.failureText))&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&Math.abs(n.x)<=20000&&Math.abs(n.y)<=20000&&['backgroundId','characterId','emotionId','next'].every(k=>typeof n[k]==='string')&&typeof n.shuffle==='boolean'&&Array.isArray(n.answers)&&n.answers.length<=2000&&(!n.backgroundId||c.backgrounds.some(b=>b.id===n.backgroundId))&&(!n.characterId||c.characters.some(p=>p.id===n.characterId&&(!n.emotionId||p.emotions.some(e=>e.id===n.emotionId))))&&(!n.emotionId||!!n.characterId)&& (n.type==='result'?n.next===''&&n.answers.length===0:n.type==='choice'?n.next===''&&n.answers.length>0&&n.answers.every(a=>a&&uuid(a.id)&&text(a.text,10000)&&Number.isSafeInteger(a.points)&&Math.abs(a.points)<=1000000&&ids.has(a.next)):ids.has(n.next)&&n.answers.length===0)))return false;
 return Number.isSafeInteger(trainerTotal(c));
}
export function trainerWarnings(c){const reached=new Set(),walk=id=>{if(reached.has(id))return;reached.add(id);const n=c.cards.find(n=>n.id===id);if(n)for(const to of n.type==='choice'?n.answers.map(a=>a.next):n.next?[n.next]:[])walk(to);};walk(c.startId);const warnings=[];if(c.cards.some(n=>!reached.has(n.id)))warnings.push('Есть карточки, недоступные от входной сцены.');if(!c.cards.some(n=>n.type==='result'&&reached.has(n.id)))warnings.push('Итоговая карточка недоступна от входной сцены.');if(c.passScore>trainerTotal(c))warnings.push('Проходной балл превышает сумму положительных баллов.');
 // Upper bound from reachable choices; cycles and mutually exclusive branches may reduce it.
 const upper=c.cards.filter(n=>reached.has(n.id)).reduce((s,n)=>s+n.answers.reduce((v,a)=>v+Math.max(0,a.points),0),0);if(c.passScore>upper&&c.passScore<=trainerTotal(c))warnings.push('Проходной балл недостижим: баллы находятся в недоступных сценах.');const memo=new Map(),active=new Set();let cyclic=false;function best(id){if(memo.has(id))return memo.get(id);if(active.has(id)){cyclic=true;return -Infinity;}active.add(id);const n=c.cards.find(n=>n.id===id);let score=n?.type==='result'?0:n?.type==='choice'?Math.max(...n.answers.map(a=>a.points+best(a.next))):n?.next?best(n.next):-Infinity;active.delete(id);memo.set(id,score);return score;}const max=best(c.startId);if(!cyclic&&Number.isFinite(max)&&c.passScore>max&&c.passScore<=upper)warnings.push('Проходной балл недостижим на одном маршруте: максимум '+max+'.');return warnings;}
export function trainerState(c,value){const answers=new Map(c.cards.flatMap(n=>n.answers.map(a=>[a.id,a]))),earned=[...new Set(Array.isArray(value?.earned)?value.earned:[])].filter(v=>answers.has(v)).slice(0,100000),cardId=c.cards.some(n=>n.id===value?.cardId)?value.cardId:c.startId;return {cardId,earned};}
export function trainerResult(c,state){const s=trainerState(c,state),keys=new Set(s.earned),score=c.cards.reduce((v,n)=>v+n.answers.filter(a=>keys.has(a.id)).reduce((sum,a)=>sum+a.points,0),0),finished=c.cards.find(n=>n.id===s.cardId)?.type==='result';return {score,total:trainerTotal(c),finished,passed:finished&&score>=c.passScore};}
export function advanceTrainer(c,value,answerId){const s=trainerState(c,value),n=c.cards.find(n=>n.id===s.cardId);if(n.type==='result')return s;if(n.type==='choice'){const a=n.answers.find(a=>a.id===answerId);if(!a)return s;if(!s.earned.includes(a.id))s.earned.push(a.id);s.cardId=a.next;}else s.cardId=n.next;return s;}
export function shuffledAnswers(node,random=Math.random){const out=[...node.answers];if(node.shuffle)for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
export function remapTrainer(c,map){for(const ch of c.chapters||[])for(const b of ch.blocks||[])if(b.type==='dialogue-trainer'){const t=b.content;t.startId=map.get(t.startId)||t.startId;for(const n of t.cards){for(const key of ['next','backgroundId','characterId','emotionId'])if(n[key])n[key]=map.get(n[key])||n[key];for(const a of n.answers)a.next=map.get(a.next)||a.next;}}}

export function appendTrainerCard(c,type,previousId){
 if(c.cards.length>=500||!['speech','info','choice'].includes(type))return null;
 const end=c.cards.find(n=>n.type==='result'),previous=c.cards.find(n=>n.id===previousId&&n.type!=='result')||c.cards.filter(n=>n.type!=='result').at(-1),n=trainerCard(type,end.id);
 n.backgroundId=previous?.backgroundId||'';n.characterId=previous?.characterId||'';n.emotionId='';
 n.x=Math.min(19000,(previous?.x||40)+320);n.y=previous?.y||40;
 while(c.cards.some(card=>Math.abs(card.x-n.x)<280&&Math.abs(card.y-n.y)<180)&&n.y<19000)n.y=Math.min(19000,n.y+220);
 if(type==='choice'){n.next='';n.answers=[{id:id(),text:'Новый ответ',points:0,next:end.id}];}
 c.cards.splice(c.cards.indexOf(end),0,n);return n;
}

export function trainerOutcomeText(card,passed){return (passed?card.successText:card.failureText)??card.body??'';}
