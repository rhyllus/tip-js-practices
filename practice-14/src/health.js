import express from 'express';
export function createHealthRouter({ store, releaseVersion = '1.0.0', isStopping = () => false }) {
  const router = express.Router();
  router.get('/live', (q, r) => r.json({ status: 'ok' }));
  router.get('/ready', async (q, r) => {
    try {
      if (isStopping()) throw Error();
      await store.ping();
      if (isStopping()) throw Error();
      r.json({ status: 'ready', version: releaseVersion });
    } catch {
      r.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });
  return router;
}
