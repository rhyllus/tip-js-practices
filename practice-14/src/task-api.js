import { ApiError } from './api-client.js';
export * from './api-client.js';
const id = (x) => Number.isSafeInteger(x) && x > 0;
const priority = (x) => ['low', 'medium', 'high'].includes(x);
const task = (x) =>
  x &&
  id(x.id) &&
  typeof x.title === 'string' &&
  typeof x.completed === 'boolean' &&
  priority(x.priority) &&
  id(x.categoryId);
const category = (x) => x && id(x.id) && typeof x.name === 'string';
const ensure = (ok) => {
  if (!ok) throw new ApiError('Invalid response schema', 0, 'invalid-response');
};
export function createTaskApi(client) {
  if (typeof client?.requestJson !== 'function') throw new TypeError('Invalid client');
  async function getTasks(filters = {}, signal) {
    for (const [k, v] of Object.entries(filters)) {
      if (v == null || v === '') continue;
      if (!(
        (k === 'priority' && priority(v)) ||
        (k === 'completed' && typeof v === 'boolean') ||
        (k === 'categoryId' && id(v)) ||
        (k === 'q' && typeof v === 'string' && v.trim().length <= 100)
      ))
        throw new TypeError('Invalid filter ' + k);
    }
    const x = await client.requestJson('/tasks', { query: filters, signal });
    ensure(
      Array.isArray(x?.data) &&
        x.data.every(task) &&
        Number.isInteger(x?.meta?.total) &&
        x.meta.total === x.data.length,
    );
    return { tasks: x.data, meta: x.meta };
  }
  async function getCategories(signal) {
    const x = await client.requestJson('/categories', { signal });
    ensure(Array.isArray(x?.data) && x.data.every(category));
    return x.data;
  }
  async function getTaskById(value, signal) {
    if (!id(value)) throw new TypeError('Invalid id');
    const x = await client.requestJson('/tasks/' + value, { signal });
    ensure(task(x?.data));
    return x.data;
  }
  async function loadInitialData(filters = {}, signal) {
    const [{ tasks, meta }, categories] = await Promise.all([
      getTasks(filters, signal),
      getCategories(signal),
    ]);
    return { tasks, meta, categories };
  }
  return { getTasks, getCategories, getTaskById, loadInitialData };
}
