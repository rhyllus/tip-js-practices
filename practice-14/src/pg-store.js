import pg from 'pg';
import { readFile } from 'node:fs/promises';
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const fields = 'id,title,completed,priority,category_id AS "categoryId"';
export function pgStore() {
  return {
    ping: () => pool.query('SELECT 1'),
    categories: async () => (await pool.query('SELECT id,name FROM categories ORDER BY id')).rows,
    list: async (f) => {
      const values = [],
        where = [];
      for (const [k, col] of [
        ['completed', 'completed'],
        ['priority', 'priority'],
        ['categoryId', 'category_id'],
      ])
        if (f[k] !== null) {
          values.push(f[k]);
          where.push(col + '=$' + values.length);
        }
      if (f.q) {
        values.push(f.q);
        where.push('strpos(lower(title),lower($' + values.length + '))>0');
      }
      return (
        await pool.query(
          'SELECT ' +
            fields +
            ' FROM tasks' +
            (where.length ? ' WHERE ' + where.join(' AND ') : '') +
            ' ORDER BY id',
          values,
        )
      ).rows;
    },
    get: async (id) =>
      (await pool.query('SELECT ' + fields + ' FROM tasks WHERE id=$1', [id])).rows[0],
    create: async (p) =>
      (
        await pool.query(
          'INSERT INTO tasks(title,priority,category_id,completed) VALUES($1,$2,$3,$4) RETURNING ' +
            fields,
          [p.title, p.priority, p.categoryId, p.completed],
        )
      ).rows[0],
    update: async (id, p) => {
      const cols = {
          title: 'title',
          priority: 'priority',
          categoryId: 'category_id',
          completed: 'completed',
        },
        keys = Object.keys(p);
      return (
        await pool.query(
          'UPDATE tasks SET ' +
            keys.map((k, i) => cols[k] + '=$' + (i + 1)).join(',') +
            ' WHERE id=$' +
            (keys.length + 1) +
            ' RETURNING ' +
            fields,
          [...keys.map((k) => p[k]), id],
        )
      ).rows[0];
    },
    remove: async (id) => (await pool.query('DELETE FROM tasks WHERE id=$1', [id])).rowCount > 0,
    reset: async () => {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query('TRUNCATE tasks,categories RESTART IDENTITY');
        await c.query(await readFile(new URL('../sql/02_seed.sql', import.meta.url), 'utf8'));
        await c.query('COMMIT');
      } catch (e) {
        await c.query('ROLLBACK');
        throw e;
      } finally {
        c.release();
      }
    },
  };
}
