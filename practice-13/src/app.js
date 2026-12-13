const WRITES = true;
import express from 'express';
import { tasks, categories } from './data.js';
export function createApp(store = memoryStore()) {
  const app = express();
  app.use((req, res, next) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET,HEAD,POST,PATCH,DELETE,OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json());
  const error = (res, status, code, message) =>
    res.status(status).json({ error: { code, message } });
  app.get('/api/health', (q, r) => r.json({ data: { status: 'ok' } }));
  app.get('/api/categories', async (q, r) => {
    const data = await store.categories();
    r.json({ data, meta: { total: data.length } });
  });
  app.get('/api/tasks', async (q, r) => {
    const filters = { completed: null, priority: null, categoryId: null, q: '' };
    for (const [k, v] of Object.entries(q.query)) {
      if (!Object.hasOwn(filters, k) || typeof v !== 'string')
        return error(r, 400, 'INVALID_QUERY', 'Некорректный фильтр');
      if (k === 'completed') {
        if (!['true', 'false'].includes(v)) return error(r, 400, 'INVALID_QUERY', k);
        filters[k] = v === 'true';
      } else if (k === 'categoryId') {
        if (!/^[1-9]\d*$/.test(v) || !Number.isSafeInteger(+v))
          return error(r, 400, 'INVALID_QUERY', k);
        filters[k] = +v;
      } else if (k === 'priority') {
        if (!['low', 'medium', 'high'].includes(v)) return error(r, 400, 'INVALID_QUERY', k);
        filters[k] = v;
      } else {
        if (v.trim().length > 100) return error(r, 400, 'INVALID_QUERY', k);
        filters[k] = v.trim();
      }
    }
    const data = await store.list(filters);
    r.json({ data, meta: { total: data.length, filters } });
  });
  app.param('id', (q, r, next, id) =>
    /^[1-9]\d*$/.test(id) && Number.isSafeInteger(+id)
      ? next()
      : error(r, 400, 'INVALID_ID', 'Некорректный id'),
  );
  app.get('/api/tasks/:id', async (q, r) => {
    const data = await store.get(+q.params.id);
    return data ? r.json({ data }) : error(r, 404, 'TASK_NOT_FOUND', 'Задача не найдена');
  });
  if (WRITES) {
    for (const method of ['post', 'patch'])
      app[method](method === 'post' ? '/api/tasks' : '/api/tasks/:id', async (q, r) => {
        let p;
        try {
          p = validate(q.body, method === 'post', await store.categories());
        } catch (e) {
          return error(r, 400, 'VALIDATION_ERROR', e.message);
        }
        const data =
          method === 'post' ? await store.create(p) : await store.update(+q.params.id, p);
        if (!data) return error(r, 404, 'TASK_NOT_FOUND', 'Задача не найдена');
        if (method === 'post') r.location('/api/tasks/' + data.id);
        r.status(method === 'post' ? 201 : 200).json({ data });
      });
    app.delete('/api/tasks/:id', async (q, r) =>
      (await store.remove(+q.params.id))
        ? r.status(204).end()
        : error(r, 404, 'TASK_NOT_FOUND', 'Задача не найдена'),
    );
    app.post('/api/debug/reset', async (q, r) => {
      await store.reset();
      r.json({ data: { reset: true, total: 12 } });
    });
  }
  app.use((q, r) => error(r, 404, 'NOT_FOUND', 'Маршрут не найден'));
  app.use((e, q, r, _n) =>
    error(r, e.status === 400 ? 400 : 500, 'REQUEST_ERROR', 'Ошибка запроса'),
  );
  return app;
}
export function validate(body, create, cats) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || !Object.keys(body).length)
    throw Error('Тело');
  const p = {};
  for (const k of Object.keys(body)) {
    const v = body[k];
    if (k === 'title' && typeof v === 'string' && v.trim().length >= 1 && v.trim().length <= 100)
      p[k] = v.trim();
    else if (k === 'priority' && ['low', 'medium', 'high'].includes(v)) p[k] = v;
    else if (k === 'categoryId' && cats.some((c) => c.id === v)) p[k] = v;
    else if (k === 'completed' && !create && typeof v === 'boolean') p[k] = v;
    else throw Error(k);
  }
  if (create) {
    if (
      !Object.hasOwn(p, 'title') ||
      !Object.hasOwn(p, 'priority') ||
      !Object.hasOwn(p, 'categoryId')
    )
      throw Error('Обязательные поля');
    p.completed = false;
  }
  return p;
}
export function memoryStore() {
  let data = structuredClone(tasks),
    next = 35;
  return {
    categories: () => categories,
    list: (f) =>
      data.filter(
        (t) =>
          (f.completed === null || t.completed === f.completed) &&
          (f.priority === null || t.priority === f.priority) &&
          (f.categoryId === null || t.categoryId === f.categoryId) &&
          t.title.toLowerCase().includes(f.q.toLowerCase()),
      ),
    get: (id) => data.find((t) => t.id === id),
    create: (p) => {
      const t = { id: next++, ...p };
      data.push(t);
      return t;
    },
    update: (id, p) => {
      const t = data.find((t) => t.id === id);
      if (t) Object.assign(t, p);
      return t;
    },
    remove: (id) => {
      const n = data.length;
      data = data.filter((t) => t.id !== id);
      return n !== data.length;
    },
    reset: () => {
      data = structuredClone(tasks);
      next = 35;
    },
  };
}
