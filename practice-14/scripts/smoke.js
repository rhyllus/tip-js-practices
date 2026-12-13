import assert from 'node:assert/strict';
const base = process.env.API_URL || 'http://127.0.0.1:5505';
for (const path of ['/health/live', '/health/ready', '/api/tasks', '/api/categories']) {
  const r = await fetch(base + path, { signal: AbortSignal.timeout(5000) });
  assert.equal(r.status, 200, path);
  console.log(path, r.status);
}
