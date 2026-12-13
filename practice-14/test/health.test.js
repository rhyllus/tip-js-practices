import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createHealthRouter } from '../src/health.js';
async function withServer(store, isStopping, fn) {
  const app = express();
  app.use('/health', createHealthRouter({ store, isStopping }));
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  try {
    await fn('http://127.0.0.1:' + server.address().port + '/health');
  } finally {
    await new Promise((r) => server.close(r));
  }
}
test('liveness does not access DB', () =>
  withServer(
    { ping: () => assert.fail() },
    () => false,
    async (base) => assert.deepEqual(await (await fetch(base + '/live')).json(), { status: 'ok' }),
  ));
test('readiness healthy', () =>
  withServer(
    { ping: async () => {} },
    () => false,
    async (base) =>
      assert.deepEqual(await (await fetch(base + '/ready')).json(), {
        status: 'ready',
        version: '1.0.0',
      }),
  ));
test('readiness hides database errors', () =>
  withServer(
    {
      ping: async () => {
        throw Error('secret');
      },
    },
    () => false,
    async (base) => {
      const r = await fetch(base + '/ready');
      assert.equal(r.status, 503);
      assert.deepEqual(await r.json(), { status: 'not_ready', version: '1.0.0' });
    },
  ));
test('variant 4 readiness during shutdown', () =>
  withServer(
    { ping: () => assert.fail() },
    () => true,
    async (base) => {
      assert.equal((await fetch(base + '/ready')).status, 503);
      assert.equal((await fetch(base + '/live')).status, 200);
    },
  ));
