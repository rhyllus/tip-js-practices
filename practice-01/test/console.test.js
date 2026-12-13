import {test} from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';
const run=file=>execFileSync(process.execPath,[new URL('../js/'+file,import.meta.url).pathname],{encoding:'utf8'});
test('variant progress',()=>assert.match(run('progress.js'),/55\.0%/));
test('variant plan',()=>{const x=run('plan.js');assert.match(x,/День 1: выполнено 6, осталось 3/);assert.match(x,/День 2: выполнено 3, осталось 0/)});
test('debug sum',()=>assert.match(run('debug.js'),/Контрольная сумма: 10/));
