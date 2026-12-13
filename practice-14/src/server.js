import { createHealthRouter } from './health.js';
import express from 'express';
import { randomUUID } from 'node:crypto';
import { createApp } from './app.js';
import { pgStore, pool } from './pg-store.js';
const store = pgStore(),
  app = express();
let stopping = false;
app.use((q, r, next) => {
  const id = randomUUID();
  r.set('X-Request-Id', id);
  r.on('finish', () =>
    console.log(JSON.stringify({ requestId: id, method: q.method, status: r.statusCode })),
  );
  next();
});
app.use('/health', createHealthRouter({ store, isStopping: () => stopping }));
app.use(createApp(store));
const server = app.listen(Number(process.env.API_PORT || 5505), '0.0.0.0');
function shutdown() {
  if (stopping) return;
  stopping = true;
  const timer = setTimeout(() => process.exit(1), 10000);
  timer.unref();
  server.close(async () => {
    await pool.end();
    clearTimeout(timer);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
