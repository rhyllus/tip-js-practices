import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

let calls = [];
let responseData;
let responseStatus = 200;

const fetchMock = mock.method(globalThis, 'fetch', async (url, options) => {
  calls.push({ url, options });

  if (responseStatus === 204) {
    return new Response(null, { status: 204 });
  }

  return new Response(JSON.stringify(responseData), {
    status: responseStatus,
    headers: {
      'Content-Type': 'application/json',
    },
  });
});

const api = await import('../src/api-client.js');

fetchMock.mock.restore();

function prepare(data, status = 200) {
  calls = [];
  responseData = data;
  responseStatus = status;
}

test('request extracts data from envelope', async () => {
  prepare({ data: { id: 1 } });

  assert.deepEqual(await api.request('tasks/1'), { id: 1 });
});

test('request rejects invalid envelope', async () => {
  prepare({ unexpected: true });

  await assert.rejects(api.request('tasks'), (error) => error.kind === 'invalid-response');
});

test('request preserves query parameters', async () => {
  prepare({ data: [] });

  await api.request('tasks?priority=medium');

  const url = new URL(calls[0].url);

  assert.equal(url.searchParams.get('priority'), 'medium');
});

test('getTasks sends selected filters', async () => {
  prepare({ data: [] });

  assert.deepEqual(
    await api.getTasks({
      priority: 'medium',
      completed: false,
    }),
    [],
  );

  const url = new URL(calls[0].url);

  assert.equal(url.searchParams.get('priority'), 'medium');

  assert.equal(url.searchParams.get('completed'), 'false');
});

test('getCategories returns category data', async () => {
  const categories = [{ id: 1, name: 'Study' }];

  prepare({ data: categories });

  assert.deepEqual(await api.getCategories(), categories);

  assert.equal(new URL(calls[0].url).pathname, '/api/categories');
});

test('loadInitialData loads both resources', async () => {
  prepare({ data: [] });

  assert.deepEqual(await api.loadInitialData({}), { tasks: [], categories: [] });

  assert.equal(calls.length, 2);

  assert.deepEqual(calls.map((call) => new URL(call.url).pathname).sort(), [
    '/api/categories',
    '/api/tasks',
  ]);
});

test('createTask sends POST with JSON body', async () => {
  const payload = {
    title: 'Integration test',
    priority: 'medium',
    completed: false,
  };

  prepare({ data: { id: 31, ...payload } }, 201);

  const result = await api.createTask(payload);

  assert.equal(result.id, 31);
  assert.equal(calls[0].options.method, 'POST');

  assert.deepEqual(JSON.parse(calls[0].options.body), payload);
});

test('updateTask preserves completed false', async () => {
  prepare({
    data: { id: 31, completed: false },
  });

  const result = await api.updateTask(31, { completed: false });

  assert.equal(result.completed, false);
  assert.equal(calls[0].options.method, 'PATCH');

  assert.equal(new URL(calls[0].url).pathname, '/api/tasks/31');

  assert.deepEqual(JSON.parse(calls[0].options.body), { completed: false });
});

test('deleteTask handles HTTP 204', async () => {
  prepare(null, 204);

  assert.equal(await api.deleteTask(31), null);
  assert.equal(calls[0].options.method, 'DELETE');

  assert.equal(new URL(calls[0].url).pathname, '/api/tasks/31');
});
