// Local authoring-only SVG catalogue. Document definitions and serialized icons stay intact.
export const blockIconPaths=Object.freeze({
 text:'M4 5h16M12 5v14M8 19h8',
 callout:'M12 3 2 21h20L12 3ZM12 9v5M12 17h.01',
 image:'M3 3h18v18H3ZM3 16l6-6 5 5 3-3 4 4M16 7h.01',
 hotspots:'M3 4h18v16H3ZM8 8v6M5 11h6M16 11v6M13 14h6',
 'text-two':'M3 4h7v16H3ZM14 4h7v16h-7M5 8h3M16 8h3M5 12h3M16 12h3',
 'text-three':'M3 4h4v16H3ZM10 4h4v16h-4ZM17 4h4v16h-4',
 list:'M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11',
 dialogue:'M3 3h15v11H8l-5 4V3ZM9 18h7l5 3V9',
 divider:'M3 12h7M14 12h7M12 8v8',
 'images-two':'M2 5h9v14H2ZM13 5h9v14h-9M2 15l4-4 5 5M13 15l4-4 5 5',
 'images-three':'M1 5h6v14H1ZM9 5h6v14H9ZM17 5h6v14h-6',
 carousel:'M6 4h12v16H6ZM2 7v10M22 7v10M8 15l3-4 5 6',
 accordion:'M3 3h18v5H3ZM3 11h18v5H3ZM3 19h18M16 5l2 1 2-1M16 13l2 1 2-1',
 tabs:'M3 8h18v13H3ZM3 8V3h6v5M9 4h6v4M15 4h6v4M7 12h10M7 16h7',
 'flip-cards':'M4 6h13v15H4ZM8 2h13v15M8 14l3-3 3 3M11 11v6',
 'software-simulation':'M3 3h18v14H3z M8 21h8M12 17v4 M8 7l8 4-5 1-1 4z',
 'dialogue-trainer':'M10 2h4v4h-4ZM4 18h4v4H4ZM16 18h4v4h-4ZM12 6v6M6 18v-6h12v6',
 code:'m8 6-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
 button:'M3 7h18v10H3z M9 12h6m-2-2 2 2-2 2',
 embed:'M13 3h8v8M21 3 10 14M9 5H3v16h16v-6',
 video:'M3 4h18v16H3ZM10 8l6 4-6 4V8Z',
 download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
 table:'M3 3h18v18H3ZM3 9h18M3 15h18M9 3v18M15 3v18',
 'check-test':'M5 3h14v18H5ZM8 8l2 2 5-4M8 15h8M8 18h5',
 'final-test':'M5 3h14v18H5ZM8 8l2 2 5-4M8 15h8M8 18h5',
 steps:'M3 18h6v-6h6V6h6M17 3l4 3-4 3'
});
export function studioSvg(path,className='studio-icon'){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [key,value]of Object.entries({viewBox:'0 0 24 24',class:className,width:'24',height:'24',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(key,value);
 const node=document.createElementNS(svg.namespaceURI,'path');node.setAttribute('d',path);svg.append(node);return svg;
}
export const catalogIcon=type=>studioSvg(blockIconPaths[type]||blockIconPaths.text,'catalog-icon');
const synonyms={button:'переход продолжить действие ссылка подсказка навигация','software-simulation':'симулятор скриншоты программное обеспечение софт ПО тренажер действия',text:'абзац заголовок параграф',callout:'важно внимание заметка цитата',image:'фото рисунок картинка',hotspots:'точки метки интерактивное изображение хотспоты','text-two':'2 столбца колонки','text-three':'3 столбца колонки',list:'перечень нумерация маркеры',dialogue:'разговор чат реплики',divider:'линия оформление раздел', 'images-two':'два фото изображения 2','images-three':'три фото изображения 3',carousel:'галерея слайды фото',accordion:'раскрытие пункты спойлер',tabs:'вкладки етп единое текстовое поле','flip-cards':'переворот флеш карточки','dialogue-trainer':'сценарий ветвление разговор тренажер',code:'html css js javascript код интерактив',embed:'iframe ссылка сайт встраивание',video:'ролик mp4 фильм',download:'файл документ скачать вложение',table:'строки столбцы ячейки','check-test':'вопросы проверка квиз quiz тестирование',steps:'этапы последовательность инструкция'};
const normalize=value=>String(value).toLocaleLowerCase('ru-RU').replaceAll('ё','е').trim();
export function filterBlockGroups(groups,query=''){
 const terms=normalize(query).split(/\s+/).filter(Boolean);
 return groups.map(([group,definitions])=>[group,definitions.filter(def=>{const text=normalize([def.label,def.type,group,synonyms[def.type]||''].join(' '));return terms.every(term=>text.includes(term));})]).filter(([,definitions])=>definitions.length);
}
