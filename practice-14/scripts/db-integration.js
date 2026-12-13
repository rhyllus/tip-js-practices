import assert from 'node:assert/strict';
import { pgStore, pool } from '../src/pg-store.js';
if (!process.env.DATABASE_URL) throw Error('Set DATABASE_URL to a dedicated training database');
const store = pgStore();
let ids = [];
try {
  await store.ping();
  const category = (await store.categories())[0];
  const payload = {
    title: 'Integration test',
    priority: 'medium',
    categoryId: category.id,
    completed: false,
  };
  const a = await store.create(payload);
  ids.push(a.id);
  assert.equal((await store.get(a.id)).completed, false);
  assert.equal((await store.update(a.id, { completed: true })).completed, true);
  assert.equal((await store.update(a.id, { completed: false })).completed, false);
  await store.remove(a.id);
  const b = await store.create(payload);
  ids.push(b.id);
  assert.ok(b.id > a.id);
  console.log('DB CRUD and sequence: pass');
} finally {
  for (const id of ids) await store.remove(id);
  await pool.end();
}
