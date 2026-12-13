const totalTasks=20, completedTasks=11;
if(!Number.isInteger(totalTasks)||!Number.isInteger(completedTasks)||totalTasks<0||totalTasks>1000||completedTasks<0||completedTasks>totalTasks) console.log('Ошибка: неверные данные');
else if(!totalTasks) console.log('Задач пока нет');
else console.log(`Всего: ${totalTasks}; выполнено: ${completedTasks}; осталось: ${totalTasks-completedTasks}; прогресс: ${(completedTasks/totalTasks*100).toFixed(1)}%`);
