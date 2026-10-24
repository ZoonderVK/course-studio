import {el} from './dom.js?v=nested-lists-55';

export function renderStartupError(error,{hosted=false,retry=()=>globalThis.location.reload()}={}){
 const signIn=hosted&&error.status===401;
 const content=el('section',{class:'auth-form'},el('div',{class:'section-kicker'},'Course Studio'),el('h2',{},signIn?'Войдите через ChatGPT':'Не удалось открыть конструктор'),el('p',{},signIn?'Для открытия редактора подтвердите вход через ChatGPT. После этого вы вернётесь в Course Studio.':'Не удалось получить ответ сервера. Попробуйте загрузить страницу ещё раз.'));
 if(signIn)content.append(el('a',{class:'button primary',href:'/signin-with-chatgpt?return_to=%2F',target:'_top'},'Продолжить через ChatGPT'));
 else content.append(el('button',{type:'button',class:'button primary',onclick:retry},'Повторить загрузку'));
 return el('main',{class:'auth-screen'},content);
}
