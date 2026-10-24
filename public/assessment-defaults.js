export const assessmentDefaults=course=>({shuffleQuestions:course?.assessmentDefaults?.shuffleQuestions??false,shuffleAnswers:course?.assessmentDefaults?.shuffleAnswers??true});
export function applyTestDefaults(content,course){const defaults=assessmentDefaults(course);content.shuffleQuestions=defaults.shuffleQuestions;for(const q of content.questions)if(['single','multiple'].includes(q.type))q.shuffleAnswers=defaults.shuffleAnswers;return content;}
export function changeAssessmentDefault(course,key,value,scope='new'){
 if(!['shuffleQuestions','shuffleAnswers'].includes(key)||typeof value!=='boolean'||!['new','all'].includes(scope))throw Error('Некорректная настройка тестов');
 course.assessmentDefaults={...assessmentDefaults(course),[key]:value};
 if(scope==='all')for(const chapter of course.chapters)for(const block of chapter.blocks){if(!['check-test','final-test'].includes(block.type))continue;if(key==='shuffleQuestions')block.content.shuffleQuestions=value;else for(const question of block.content.questions)if(['single','multiple'].includes(question.type))question.shuffleAnswers=value;}
}
