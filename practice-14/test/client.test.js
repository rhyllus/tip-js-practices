import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildUrl, createApiClient } from '../src/api-client.js';
import { createTaskApi } from '../src/task-api.js';
const baseUrl = 'http://localhost:5505/api';
const json = (x) =>
  new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json' } });
const client = (fetchFn) => createApiClient({ baseUrl, fetchFn });
test('URL slash normalization', () =>
  assert.equal(buildUrl(baseUrl + '/', '/tasks'), 'http://localhost:5505/api/tasks'));
test('URL preserves false and zero', () =>
  assert.equal(
    buildUrl(baseUrl, 'tasks', { completed: false, n: 0, empty: '', nil: null }),
    baseUrl + '/tasks?completed=false&n=0',
  ));
test('URL encodes text', () =>
  assert.equal(new URL(buildUrl(baseUrl, 'tasks', { q: 'а & б' })).searchParams.get('q'), 'а & б'));
for (const base of ['ftp://localhost', 'relative', 'http://localhost/?a=1', 'http://localhost/#a'])
  test('invalid base ' + base, () => assert.throws(() => buildUrl(base, 'tasks')));
for (const path of ['', 'https://other.test', '//other.test', 'tasks?x=1'])
  test('invalid path ' + path, () => assert.throws(() => buildUrl(baseUrl, path)));
test('JSON success and headers', async () =>
  assert.deepEqual(
    await client((url, o) => {
      assert.equal(o.headers.Accept, 'application/json');
      assert.equal(o.method, 'GET');
      return json({ data: [] });
    }).requestJson('tasks'),
    { data: [] },
  ));
test('204', async () =>
  assert.equal(await client(() => new Response(null, { status: 204 })).requestJson('tasks'), null));
for (const status of [400, 404, 500])
  test('HTTP ' + status, async () =>
    assert.rejects(client(() => new Response(null, { status })).requestJson('tasks'), {
      kind: 'http',
      status,
    }),
  );
test('network', async () =>
  assert.rejects(
    client(() => {
      throw Error('offline');
    }).requestJson('tasks'),
    { kind: 'network' },
  ));
test('non Response', async () =>
  assert.rejects(client(() => ({})).requestJson('tasks'), { kind: 'invalid-response' }));
test('wrong content type', async () =>
  assert.rejects(client(() => new Response('text')).requestJson('tasks'), {
    kind: 'invalid-response',
  }));
test('broken JSON', async () =>
  assert.rejects(
    client(
      () => new Response('{', { headers: { 'Content-Type': 'application/json' } }),
    ).requestJson('tasks'),
    { kind: 'invalid-response' },
  ));
test('pre-aborted signal', async () => {
  const c = new AbortController();
  c.abort();
  await assert.rejects(
    client(() => assert.fail('fetch called')).requestJson('tasks', { signal: c.signal }),
    { kind: 'aborted' },
  );
});
test('timeout', async () => {
  const keep = setTimeout(() => {}, 100);
  try {
    await assert.rejects(
      client(
        (u, { signal }) =>
          new Promise((resolve, reject) =>
            signal.addEventListener('abort', () => reject(signal.reason), { once: true }),
          ),
      ).requestJson('tasks', { timeoutMs: 5 }),
      { kind: 'timeout' },
    );
  } finally {
    clearTimeout(keep);
  }
});
test('external cancellation', async () => {
  const c = new AbortController();
  const p = client(
    (u, { signal }) =>
      new Promise((resolve, reject) =>
        signal.addEventListener('abort', () => reject(signal.reason), { once: true }),
      ),
  ).requestJson('tasks', { signal: c.signal });
  c.abort();
  await assert.rejects(p, { kind: 'aborted' });
});
test('invalid timeout', () => assert.throws(() => createApiClient({ baseUrl, timeoutMs: 0 })));
test('invalid fetch', () => assert.throws(() => createApiClient({ baseUrl, fetchFn: 1 })));
test('task schema rejects malformed data', async () =>
  assert.rejects(createTaskApi(client(() => json({ data: [{}], meta: { total: 1 } }))).getTasks(), {
    kind: 'invalid-response',
  }));
test('category schema rejects malformed data', async () =>
  assert.rejects(createTaskApi(client(() => json({ data: [{}] }))).getCategories(), {
    kind: 'invalid-response',
  }));
test('invalid filter rejected before fetch', async () =>
  assert.rejects(
    createTaskApi(client(() => assert.fail('fetch called'))).getTasks({ priority: 'urgent' }),
    TypeError,
  ));
test('invalid id rejected before fetch', async () =>
  assert.rejects(
    createTaskApi(client(() => assert.fail('fetch called'))).getTaskById(0),
    TypeError,
  ));
test('parallel load starts both requests', async () => {
  const pending = [];
  const a = createTaskApi({
    requestJson: (path) => new Promise((resolve) => pending.push([path, resolve])),
  });
  const p = a.loadInitialData();
  assert.equal(pending.length, 2);
  pending[0][1]({ data: [], meta: { total: 0 } });
  pending[1][1]({ data: [] });
  assert.deepEqual(await p, { tasks: [], categories: [], meta: { total: 0 } });
});
