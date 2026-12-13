export class ApiError extends Error {
  constructor(message, status = 0, kind = 'network') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
  }
}
export function buildUrl(baseUrl, path, query = {}) {
  const base = new URL(baseUrl);
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    base.search ||
    base.hash ||
    typeof path !== 'string' ||
    !path.trim() ||
    /^[a-z][a-z0-9+.-]*:/i.test(path) ||
    path.startsWith('//') ||
    /[?#]/.test(path) ||
    !query ||
    Object.getPrototypeOf(query) !== Object.prototype
  )
    throw new TypeError('Invalid URL configuration');
  const url = new URL(base.href.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, ''));
  for (const [key, value] of Object.entries(query))
    if (value !== undefined && value !== null && value !== '')
      url.searchParams.set(key, String(value));
  return url.href;
}
export function createApiClient({ baseUrl, fetchFn = globalThis.fetch, timeoutMs = 2000 }) {
  buildUrl(baseUrl, '/');
  if (typeof fetchFn !== 'function' || !Number.isInteger(timeoutMs) || timeoutMs <= 0)
    throw new TypeError('Invalid client configuration');
  return {
    async requestJson(
      path,
      { query = {}, signal, timeoutMs: ms = timeoutMs, method = 'GET', body } = {},
    ) {
      const url = buildUrl(baseUrl, path, query);
      if (!Number.isInteger(ms) || ms <= 0) throw new TypeError('Invalid timeout');
      const timeout = AbortSignal.timeout(ms),
        combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
      const classify = (e) =>
        new ApiError(
          String(e?.message || e),
          0,
          signal?.aborted ? 'aborted' : timeout.aborted ? 'timeout' : 'network',
        );
      let response;
      try {
        combined.throwIfAborted();
        response = await fetchFn(url, {
          method,
          signal: combined,
          headers: {
            Accept: 'application/json',
            ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        });
        combined.throwIfAborted();
      } catch (e) {
        throw classify(e);
      }
      if (!(response instanceof Response))
        throw new ApiError('Invalid response', 0, 'invalid-response');
      if (!response.ok) throw new ApiError('HTTP ' + response.status, response.status, 'http');
      if (response.status === 204) return null;
      if (!/application\/(?:[\w.+-]+\+)?json\b/i.test(response.headers.get('content-type') || ''))
        throw new ApiError('Expected JSON', response.status, 'invalid-response');
      try {
        return await response.json();
      } catch (e) {
        if (combined.aborted) throw classify(e);
        throw new ApiError('Invalid JSON', response.status, 'invalid-response');
      }
    },
  };
}
const defaultClient = createApiClient({ baseUrl: 'http://127.0.0.1:5505/api' });
export async function request(path, options = {}) {
  const [route, search] = path.split('?');
  const result = await defaultClient.requestJson(route, {
    ...options,
    query: Object.fromEntries(new URLSearchParams(search)),
  });
  if (result === null) return null;
  if (!result || !Object.hasOwn(result, 'data'))
    throw new ApiError('Invalid envelope', 0, 'invalid-response');
  return result.data;
}
export const getTasks = (filters = {}, signal) =>
  defaultClient.requestJson('tasks', { query: filters, signal }).then((x) => x.data);
export const getCategories = (signal) => request('categories', { signal });
export const loadInitialData = async (f, s) => {
  const [tasks, categories] = await Promise.all([getTasks(f, s), getCategories(s)]);
  return { tasks, categories };
};
export const createTask = (body) => request('tasks', { method: 'POST', body });
export const updateTask = (id, body) => request('tasks/' + id, { method: 'PATCH', body });
export const deleteTask = (id) => request('tasks/' + id, { method: 'DELETE' });
