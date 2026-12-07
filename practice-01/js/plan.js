"use strict";

const totalTasks = 12;
const completedTasks = 5;
const dailyLimit = 3;

if (!Number.isInteger(totalTasks) || totalTasks < 0) {
    console.log("Ошибка: totalTasks должно быть целым неотрицательным числом");
}
else if (!Number.isInteger(completedTasks) || completedTasks < 0 || completedTasks > totalTasks) {
    console.log("Ошибка: некорректное число выполненных задач");
}
else if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 1000) {
    console.log("Ошибка: дневная норма должна быть целым числом от 1 до 1000");
}
else {
    let remaining = totalTasks - completedTasks;
    let day = 0;

    console.log("Осталось задач: " + remaining);

    if (remaining === 0) {
        console.log("Все задачи уже выполнены");
    }

    while (remaining > 0) {
        day += 1;
        const doneToday = Math.min(dailyLimit, remaining);
        remaining -= doneToday;
        console.log("День " + day + ": выполнено " + doneToday + ", осталось " + remaining);
    }

    console.log("Потребуется дней: " + day);
}