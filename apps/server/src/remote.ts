import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import mongoose from 'mongoose';
import { z } from 'zod';
import type { Snapshot } from '@relay/core';
import { completed, digest, requireSecret } from './sync.js';

const key = Buffer.from('Bearer ' + requireSecret(process.env.RELAY_SYNC_KEY));
const db = await mongoose
  .createConnection(
    process.env.RELAY_REMOTE_MONGO_URI ??
      'mongodb://127.0.0.1:27017/relay_history',
    { serverSelectionTimeoutMS: 5000 },
  )
  .asPromise();
const history = db.collection<{
  _id: string;
  snapshot: Snapshot;
  digest: string;
  syncedAt: Date;
}>('completed');
const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const supplied = Buffer.from(req.headers.authorization ?? '');
  if (supplied.length !== key.length || !timingSafeEqual(supplied, key))
    return res.sendStatus(401);
  next();
});
app.use(express.json({ limit: '128kb' }));
app.put('/v1/runs/:id', async (req, res) => {
  const parsed = completed.safeParse(req.body);
  if (!parsed.success || parsed.data.runId !== req.params.id)
    return res.sendStatus(400);
  const snapshot = parsed.data;
  const hash = digest(snapshot);
  const record = await history.findOneAndUpdate(
    { _id: snapshot.runId },
    { $setOnInsert: { snapshot, digest: hash, syncedAt: new Date() } },
    { upsert: true, returnDocument: 'after', projection: { digest: 1 } },
  );
  if (record?.digest !== hash) return res.sendStatus(409);
  res.json({ runId: snapshot.runId, digest: hash });
});
app.get('/v1/runs', async (_req, res) => {
  const rows = await history
    .find({}, { projection: { syncedAt: 1, 'snapshot.incidents': 1 } })
    .sort({ syncedAt: -1 })
    .limit(60)
    .toArray();
  res.json(
    rows.map((r) => ({
      runId: r._id,
      status: 'ended',
      incidents: r.snapshot.incidents.length,
      syncedAt: r.syncedAt,
    })),
  );
});
app.get('/v1/runs/:id', async (req, res) => {
  if (!z.uuid().safeParse(req.params.id)) return res.sendStatus(400);
  const row = await history.findOne({ _id: req.params.id });
  if (!row) return res.sendStatus(404);
  res.json(row.snapshot);
});
app.use(
  (
    err: Error & { status?: number },
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    void next;
    res.sendStatus(err.status ?? 500);
  },
);
const server = createServer(app);
server.listen(
  Number(process.env.RELAY_REMOTE_PORT ?? 4318),
  '127.0.0.1',
  () => {
    const address = server.address();
    if (address && typeof address !== 'string') {
      console.log('Relay history listening on loopback port ' + address.port);
      process.send?.({ port: address.port });
    }
  },
);
let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
  await db.close();
  if (process.connected) process.disconnect();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
process.once('disconnect', stop);
