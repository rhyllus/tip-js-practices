import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createApiClient } from '../src/api-client.js';
import { createTaskApi } from '../src/task-api.js';
let server, base;
before(async () => {
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});
const get = (path) => fetch(base + path);
test('health', async () => assert.equal((await get('/health')).status, 200));
test('all tasks', async () => {
  const x = await (await get('/tasks')).json();
  assert.equal(x.data.length, 12);
  assert.equal(x.meta.total, 12);
});
test('variant 4 medium IDs', async () => {
  const a = createTaskApi(createApiClient({ baseUrl: base }));
  assert.deepEqual(
    (await a.getTasks({ priority: 'medium' })).tasks.map((t) => t.id),
    [1, 10, 19, 28],
  );
});
for (const q of [
  'priority=urgent',
  'priority=medium&priority=low',
  'completed=1',
  'categoryId=0',
  'categoryId=abc',
  'unknown=x',
])
  test('invalid query ' + q, async () => assert.equal((await get('/tasks?' + q)).status, 400));
test('categories', async () =>
  assert.equal((await (await get('/categories')).json()).data.length, 3));
test('task by id', async () => assert.equal((await (await get('/tasks/1')).json()).data.id, 1));
test('missing task', async () => assert.equal((await get('/tasks/9999')).status, 404));
test('invalid id', async () => assert.equal((await get('/tasks/0')).status, 400));
test('completed false filter', async () =>
  assert.ok((await (await get('/tasks?completed=false')).json()).data.every((t) => !t.completed)));
test('parallel API load', async () => {
  const a = createTaskApi(createApiClient({ baseUrl: base }));
  const x = await a.loadInitialData({ priority: 'medium' });
  assert.equal(x.tasks.length, 4);
  assert.equal(x.categories.length, 3);
});

test('CRUD preserves false and never reuses deleted ID', async () => {
  const send = (path, method, body) =>
    fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  const payload = { title: 'Проверка', priority: 'medium', categoryId: 2 };
  let response = await send('/tasks', 'POST', payload);
  assert.equal(response.status, 201);
  const { data: t } = await response.json();
  assert.equal(t.completed, false);
  assert.equal(response.headers.get('location'), '/api/tasks/' + t.id);
  for (const completed of [true, false]) {
    response = await send('/tasks/' + t.id, 'PATCH', { completed });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.completed, completed);
  }
  assert.equal((await send('/tasks/' + t.id, 'DELETE')).status, 204);
  assert.equal((await get('/tasks/' + t.id)).status, 404);
  const next = (await (await send('/tasks', 'POST', payload)).json()).data;
  assert.ok(next.id > t.id);
  assert.equal((await send('/tasks/' + next.id, 'DELETE')).status, 204);
});
