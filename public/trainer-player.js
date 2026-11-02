import {el} from './dom.js';
import {resolveMedia} from './media-viewer.js';
import {trainerState,trainerResult,advanceTrainer,shuffledAnswers,trainerOutcomeText} from './trainer-model.js';
export function renderTrainer(c,o={}){
 const root=el('div',{class:'trainer-player',tabindex:'0','aria-label':c.title}),backdrops=el('div',{class:'trainer-backdrops','aria-hidden':'true'});const cast=el('div',{class:'trainer-cast','aria-live':'off'}),scoreBadge=c.showScore===true?el('div',{class:'trainer-score-badge',role:'status','aria-live':'polite','aria-atomic':'true'}):null;root.append(cast);root.prepend(backdrops);if(scoreBadge)root.append(scoreBadge);let state=trainerState(c,o.trainerState),backgroundGeneration=0,backgroundSrc=null,activeBackground=null,characterGeneration=0,characterSrc=null,activeCharacter=null;
 function backdrop(background){const src=background?.src||'';if(src===backgroundSrc)return;backgroundSrc=src;const turn=++backgroundGeneration;for(const img of [...backdrops.children])if(img!==activeBackground)img.remove();
  const retire=img=>{if(!img)return;img.classList.add('trainer-background-leaving');setTimeout(()=>img.remove(),320);};
  if(!src){retire(activeBackground);activeBackground=null;return;}
  const img=el('img',{class:'trainer-background',alt:background.name||'Локация',draggable:'false'});backdrops.append(img);
  resolveMedia(src).then(media=>{if(turn!==backgroundGeneration){media.release();img.remove();return;}img.onload=()=>{media.release();if(turn!==backgroundGeneration){img.remove();return;}img.classList.add('loaded');retire(activeBackground);activeBackground=img;};img.onerror=()=>{media.release();if(turn===backgroundGeneration){retire(activeBackground);activeBackground=null;}img.remove();};img.src=media.url;}).catch(()=>img.remove());
 }
 function actor(person,pose){const src=pose?.src||'';if(src===characterSrc){if(activeCharacter)activeCharacter.alt=person?.name||'Персонаж';return;}characterSrc=src;const turn=++characterGeneration;for(const img of [...cast.children])if(img!==activeCharacter)img.remove();
  const retire=img=>{if(!img)return;img.classList.add('trainer-character-leaving');setTimeout(()=>img.remove(),180);};
  if(!src){retire(activeCharacter);activeCharacter=null;return;}
  const img=el('img',{class:'trainer-character',alt:person?.name||'Персонаж',draggable:'false'});cast.append(img);
  resolveMedia(src).then(media=>{if(turn!==characterGeneration){media.release();img.remove();return;}img.onload=()=>{media.release();if(turn!==characterGeneration){img.remove();return;}img.classList.add('loaded');retire(activeCharacter);activeCharacter=img;};img.onerror=()=>{media.release();if(turn===characterGeneration){retire(activeCharacter);activeCharacter=null;characterSrc=null;}img.remove();};img.src=media.url;}).catch(()=>{if(turn===characterGeneration)characterSrc=null;img.remove();});
 }
 function paint(notify=false){const n=c.cards.find(n=>n.id===state.cardId),result=trainerResult(c,state),character=c.characters.find(p=>p.id===n.characterId),emotion=character?.emotions.find(e=>e.id===n.emotionId)||character?.emotions[0],background=c.backgrounds.find(b=>b.id===n.backgroundId);root.dataset.sceneType=n.type;
 const stage=el('div',{class:'trainer-scene trainer-'+n.type}),previous=root.querySelector('.trainer-scene:not(.trainer-leaving)');backdrop(background);actor(character,emotion);if(scoreBadge)scoreBadge.textContent=`Собрано ${result.score} баллов из необходимых ${c.passScore}`;
 const panel=el('div',{class:'trainer-text','aria-live':'polite'}),choices=el('div',{class:'trainer-answers'});
 if(n.type==='result'){panel.append(el('h2',{},result.passed?'Тренажёр пройден':'Попробуйте ещё раз'),el('p',{},trainerOutcomeText(n,result.passed)),...(c.showScore===true?[el('strong',{},`${result.score} из ${result.total} баллов`),el('p',{},`Проходной балл: ${c.passScore}`)]:[]));choices.append(el('button',{type:'button',class:'button',onclick:()=>{state=trainerState(c,null);paint(true);}},'Начать заново'));}
 else {panel.append(el('div',{class:'trainer-speaker'},n.type==='speech'?character?.name||n.title:n.type==='choice'?'Ваш ответ':n.title),el('p',{},n.body));if(n.type==='choice')for(const a of shuffledAnswers(n))choices.append(el('button',{type:'button',class:'trainer-answer',onclick:()=>{state=advanceTrainer(c,state,a.id);paint(true);}},a.text||'Ответ'));else choices.append(el('button',{type:'button',class:'trainer-answer',onclick:()=>{state=advanceTrainer(c,state);paint(true);}},'Продолжить'));}
 panel.append(choices);stage.append(panel);root.append(stage);if(previous){previous.classList.add('trainer-leaving');previous.setAttribute('aria-hidden','true');previous.inert=true;setTimeout(()=>previous.remove(),280);stage.querySelector('button')?.focus({preventScroll:true});}
 root.trainerDebug=()=>({title:c.title,card:n.title,score:result.score,total:result.total,passScore:c.passScore,answers:n.answers.map(a=>({text:a.text,points:a.points,collected:state.earned.includes(a.id)}))});
 if(notify){o.onTrainerState?.(state);if(result.passed)o.onVisit?.(0);root.dispatchEvent(new CustomEvent('trainer-change',{bubbles:true}));}
 }
 paint();return root;
}
