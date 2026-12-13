import { pool } from '../src/pg-store.js';
import { readFile } from 'node:fs/promises';
if (!process.env.DATABASE_URL)
  throw Error('Set DATABASE_URL to a dedicated empty training database');
const c = await pool.connect();
try {
  await c.query('BEGIN');
  const exists = (await c.query("SELECT to_regclass('public.tasks') AS tasks")).rows[0].tasks;
  if (!exists) {
    for (const name of ['01_schema.sql', '02_seed.sql'])
      await c.query(await readFile(new URL('../sql/' + name, import.meta.url), 'utf8'));
  }
  await c.query('COMMIT');
} catch (e) {
  await c.query('ROLLBACK');
  throw e;
} finally {
  c.release();
  await pool.end();
}
