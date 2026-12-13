const validId=id=>Number.isSafeInteger(id)&&id>0;
const fail=error=>({ok:false,error}); const priorities=['low','medium','high'];
export function createTask(id,title,priority='medium'){if(!validId(id)||typeof title!=='string'||!title.trim()||title.trim().length>100||!priorities.includes(priority))return fail('Некорректные поля');return {ok:true,task:{id,title:title.trim(),completed:false,priority}}}
export const findTaskById=(tasks,id)=>tasks.find(t=>t.id===id);
export const getPendingTasks=tasks=>tasks.filter(t=>!t.completed);
export const getTaskTitles=tasks=>tasks.map(t=>t.title);
export function getTaskStats(tasks){const total=tasks.length,completed=tasks.filter(t=>t.completed).length;return {total,completed,pending:total-completed,progress:total?completed/total*100:0}}
export function addTask(tasks,id,title,priority){const x=createTask(id,title,priority);return !x.ok?x:findTaskById(tasks,id)?fail('Повтор id'):{ok:true,tasks:[...tasks,x.task]}}
function change(tasks,id,patch){return validId(id)&&findTaskById(tasks,id)?{ok:true,tasks:tasks.map(t=>t.id===id?{...t,...patch}:t)}:fail('Задача не найдена')}
export const setTaskCompleted=(tasks,id,completed)=>typeof completed==='boolean'?change(tasks,id,{completed}):fail('Неверный статус');
export const renameTask=(tasks,id,title)=>createTask(id,title).ok?change(tasks,id,{title:title.trim()}):fail('Неверное название');
export const removeTask=(tasks,id)=>validId(id)&&findTaskById(tasks,id)?{ok:true,tasks:tasks.filter(t=>t.id!==id)}:fail('Задача не найдена');
