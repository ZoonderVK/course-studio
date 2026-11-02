import {el} from './dom.js';
import {resolveMedia} from './media-viewer.js';
import {trainerState,trainerResult,advanceTrainer,shuffledAnswers} from './trainer-model.js';
export function renderTrainer(c,o={}){
 const root=el('div',{class:'trainer-player',tabindex:'0','aria-label':c.title});let state=trainerState(c,o.trainerState),generation=0;
 function paint(notify=false){const n=c.cards.find(n=>n.id===state.cardId),result=trainerResult(c,state),character=c.characters.find(p=>p.id===n.characterId),emotion=character?.emotions.find(e=>e.id===n.emotionId)||character?.emotions[0],background=c.backgrounds.find(b=>b.id===n.backgroundId);generation++;const turn=generation;
 const stage=el('div',{class:'trainer-scene trainer-'+n.type}),previous=root.querySelector('.trainer-scene:not(.trainer-leaving)');
 async function image(src,cls,alt){if(!src)return;const img=el('img',{class:cls,alt,draggable:'false'});stage.prepend(img);try{const media=await resolveMedia(src);if(turn===generation){img.src=media.url;img.onload=()=>img.classList.add('loaded');img.onerror=()=>{img.alt='Не удалось загрузить: '+alt;};}media.release();}catch{img.alt='Не удалось загрузить: '+alt;}}
 // Layer order is controlled by CSS, independent of asynchronous loading.
 image(background?.src,'trainer-background',background?.name||'Локация');if(n.type!=='info'&&n.type!=='result')image(emotion?.src,'trainer-character',character?.name||'Персонаж');
 const panel=el('div',{class:'trainer-text','aria-live':'polite'}),choices=el('div',{class:'trainer-answers'});
 if(n.type==='result'){panel.append(el('h2',{},result.passed?'Тренажёр пройден':'Попробуйте ещё раз'),el('p',{},n.body),el('strong',{},`${result.score} из ${result.total} баллов`),el('p',{},`Проходной балл: ${c.passScore}`));choices.append(el('button',{type:'button',class:'button',onclick:()=>{state=trainerState(c,null);paint(true);}},'Начать заново'));}
 else {panel.append(el('div',{class:'trainer-speaker'},n.type==='speech'?character?.name||n.title:n.type==='choice'?'Ваш ответ':n.title),el('p',{},n.body));if(n.type==='choice')for(const a of shuffledAnswers(n))choices.append(el('button',{type:'button',class:'trainer-answer',onclick:()=>{state=advanceTrainer(c,state,a.id);paint(true);}},a.text||'Ответ'));else choices.append(el('button',{type:'button',class:'trainer-answer',onclick:()=>{state=advanceTrainer(c,state);paint(true);}},'Продолжить'));}
 panel.append(choices);stage.append(panel);root.append(stage);if(previous){previous.classList.add('trainer-leaving');previous.setAttribute('aria-hidden','true');previous.inert=true;setTimeout(()=>previous.remove(),280);stage.querySelector('button')?.focus({preventScroll:true});}
 root.trainerDebug=()=>({title:c.title,card:n.title,score:result.score,total:result.total,passScore:c.passScore,answers:n.answers.map(a=>({text:a.text,points:a.points,collected:state.earned.includes(a.id)}))});
 if(notify){o.onTrainerState?.(state);if(result.passed)o.onVisit?.(0);root.dispatchEvent(new CustomEvent('trainer-change',{bubbles:true}));}
 }
 paint();return root;
}
