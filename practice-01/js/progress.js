"use strict";

const totalTasks = 12;
const progressTasks = 7;
const remainderTasks = totalTasks - progressTasks;
const taskProgressPercentage = progressTasks / totalTasks * 100;

if ((typeof totalTasks == "string") || (typeof progressTasks == "string")) {
    console.log("Ошибка: вместо числа передана строка.")
}
else if (Number.isNaN(totalTasks) || Number.isNaN(progressTasks)){
    console.log("Ошибка: недопустимое числовое значение.");
}
else if (totalTasks < 0 || progressTasks < 0) {
    console.log("Ошибка: отрицательное количество.");
}
else if ((Number.isInteger(totalTasks) && Number.isInteger(progressTasks)) == false){
    console.log("Ошибка: дробное количество.");
}
else if (((0 <= totalTasks) && (totalTasks <= 1000) && (0 <= progressTasks) && (progressTasks <= totalTasks)) == false) {
    console.log("Ошибка: превышена верхняя граница.");
}
else if (progressTasks > totalTasks) {
    console.log("Ошибка: выполнено больше, чем существует.");
}
else {
    console.log("Всего задач: " + totalTasks);
    console.log("Выполнено:" + progressTasks);
    console.log("Осталось: " + remainderTasks);
    console.log("Прогресс: " + taskProgressPercentage.toFixed(1) + "%"); 
    if (remainderTasks == totalTasks) {
        console.log("Статус: Не начато");
    }
    else if (remainderTasks != 0) {
        console.log("Статус: В работе");
    }
    else {
        console.log("Статус: Завершено");
    }
}
