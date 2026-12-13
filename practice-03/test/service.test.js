import {test} from 'node:test';import assert from 'node:assert/strict';import * as s from '../src/task-service.js';import {variantTasks as t} from '../src/data.js';test('variant',()=>{assert.equal(s.getTaskStats(t).progress,50);const a=s.setTaskCompleted(t,23,false).tasks;assert.equal(s.getTaskStats(s.removeTask(a,37).tasks).progress,20);assert.equal(t[1].completed,true)});for(const id of [0,-1,1.5,'4',NaN,Infinity,null,undefined])test('invalid id '+id,()=>assert.equal(s.createTask(id,'x').ok,false));
test('empty statistics',()=>assert.deepEqual(s.getTaskStats([]),{total:0,completed:0,pending:0,progress:0}));
test('create trims title',()=>assert.equal(s.createTask(100,'  task  ','high').task.title,'task'));
test('duplicate rejected',()=>assert.equal(s.addTask(t,t[0].id,'duplicate').ok,false));
test('rename immutable',()=>{const x=s.renameTask(t,t[0].id,'new');assert.equal(x.tasks[0].title,'new');assert.notEqual(t[0].title,'new')});
test('pending list',()=>assert.ok(s.getPendingTasks(t).every(x=>!x.completed)));
test('titles',()=>assert.deepEqual(s.getTaskTitles(t),t.map(x=>x.title)));
