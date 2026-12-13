import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate, memoryStore } from '../src/app.js';
test('PATCH false', () => {
  const s = memoryStore();
  const p = validate({ completed: false }, false, s.categories());
  assert.deepEqual(p, { completed: false });
  assert.equal(s.update(1, p).completed, false);
});
