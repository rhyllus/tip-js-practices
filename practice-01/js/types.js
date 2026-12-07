"use strict";

let result;

result = "8" + 2;
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = "8" - 2;
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = "12" > "3";
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = 12 === "12";
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = Number("");
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = Number("text");
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = Boolean("false");
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = typeof null;
console.log("Результат:", result);
console.log("Тип результата:", typeof result);

result = typeof NaN;
console.log("Результат:", result);
console.log("Тип результата:", typeof result);