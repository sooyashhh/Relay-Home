import { createHash } from 'node:crypto';
import { z } from 'zod';
import { hazardNames, rooms, type Snapshot } from '@relay/core';
import type { Store } from './store.js';

// Only the resident replay contract crosses the service boundary.
const n = z.number(),
  reading = n.nullable(),
  flag = z.boolean().nullable();
const seq = z.int().positive();
const room = z.enum(rooms.map((r) => r.id));
const branch = z.strictObject({
  room: z.enum(['living', 'kitchen', 'bed-west']),
  ratedW: n,
  currentA: reading,
  powerW: reading,
});
const sample = z.strictObject({
  seq,
  simMs: n,
  receivedAt: z.iso.datetime(),
  room: z.literal('kitchen'),
  smokeIndex: reading,
  temperatureC: reading,
  gasIndex: reading.optional(),
  itemPresent: flag.optional(),
  perimeter:z.strictObject({
    visitor:z.enum(['away','door','window','inside']), access:z.enum(['unknown','verified','denied','expired']),
    approvalAt:z.int().min(0).max(20),lock:z.enum(['secure','released','damaged']),
    window:z.enum(['closed','open','broken']),entry:z.enum(['none','door','window']),
    extra:z.boolean(),doorbell:z.boolean(),impact:z.boolean(),contact:z.boolean(),
    openSince:z.int().min(0).max(20),insideRelease:z.boolean(),
  }).optional(),
  circuit: z
    .strictObject({
      voltageV: reading,
      currentA: reading,
      powerW: reading,
      fault: flag,
      branches: z.array(branch).length(3),
    })
    .optional(),
  activity: z
    .strictObject({
      posture: z.enum(['Upright', 'Seated', 'Horizontal']).nullable(),
      moving: flag,
      distress: flag,
    })
    .optional(),
  household: z
    .strictObject({
      hour: z.int().min(0).max(23),
      doorOpen: z.boolean(),
      occupants: z.int(),
      entering: z.boolean(),
      residents: z
        .array(
          z.strictObject({
            x: n,
            z: n,
            place: z.union([room, z.literal('outside')]),
          }),
        )
        .max(4),
    })
    .optional(),
  entry: z
    .strictObject({
      observedDays: n,
      calibrationDays: n,
      rarity: n,
      explanation: z.string(),
      review: z.boolean(),
      fixedReview: z.boolean().optional(),
      model: z
        .strictObject({
          version: z.string(),
          score: n,
          threshold: n,
          review: z.boolean(),
          terms: z.array(z.strictObject({ name: z.string(), value: n })).max(2),
        })
        .optional(),
    })
    .optional(),
});
const contact = z.strictObject({
  id: z.string(),
  seq,
  channel: z.enum(['Family inbox', 'Simulated call']),
  recipient: z.enum(['Mira', 'Dev']),
  state: z.enum(['Delivered', 'Ringing']),
});
const incident = z.strictObject({
  id: z.uuid(),
  room: z.enum(['kitchen', 'living']),
  kind: z
    .enum(Object.keys(hazardNames) as (keyof typeof hazardNames)[])
    .optional(),
  contacts: z.array(contact).max(2).optional(),
  severity: z.enum(['Warning', 'Urgent']).optional(),
  source: z.literal('Conventional rule'),
  onsetSeq: seq,
  detectedSeq: seq,
  recoveredSeq: seq.nullable(),
  evidence: z.string(),
});
export const completed = z
  .strictObject({
    runId: z.uuid(),
    status: z.literal('ended'),
    inference: z.enum(['Rules only', 'Entry model · entry-v1']),
    samples: z.array(sample).max(20),
    incidents: z.array(incident).max(20),
  })
  .refine(
    (r) =>
      r.samples.every((s, i) => s.seq === i + 1 && s.simMs === i * 1000) &&
      r.incidents.every(
        (i) =>
          i.onsetSeq <= i.detectedSeq &&
          i.detectedSeq <= r.samples.length &&
          (i.recoveredSeq === null ||
            (i.recoveredSeq >= i.detectedSeq &&
              i.recoveredSeq <= r.samples.length)),
      ),
  );
export const summary = z.strictObject({
  runId: z.uuid(),
  status: z.literal('ended'),
  incidents: z.int().nonnegative(),
  syncedAt: z.iso.datetime(),
});
export function digest(snapshot: Snapshot) {
  return createHash('sha256').update(JSON.stringify(snapshot)).digest('hex');
}
export function requireSecret(secret?: string) {
  if (!secret || !/^[a-zA-Z0-9_-]{32,128}$/.test(secret))
    throw new Error(
      'Set RELAY_SYNC_KEY to a random base64url value of at least 32 characters.',
    );
  return secret;
}
export function syncConfig(address?: string, key?: string) {
  if (!address) return;
  const url = new URL(address);
  if (
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && url.hostname === '127.0.0.1')) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  )
    throw new Error('Use an HTTPS sync origin or an HTTP loopback origin.');
  return { origin: url.origin, key: requireSecret(key) };
}
export type SyncConfig = NonNullable<ReturnType<typeof syncConfig>>;

export function startSync(store: Store, config: SyncConfig) {
  const { origin, key } = config;
  async function request(path: string, body?: Snapshot) {
    const response = await fetch(origin + '/v1/runs' + path, {
      method: body ? 'PUT' : 'GET',
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error('Remote history unavailable');
    return response.json();
  }
  let active: Promise<void> | undefined;
  async function drain() {
    for (const row of await store.due(origin)) {
      try {
        const snapshot = completed.parse(row.state.snapshot);
        const receipt = await request('/' + row._id, snapshot);
        if (receipt.runId !== row._id || receipt.digest !== digest(snapshot))
          throw new Error('Missing sync receipt');
        await store.delivered(row._id, origin);
      } catch {
        await store.retry(row._id, origin);
      }
    }
  }
  function tick() {
    if (!active)
      active = drain()
        .catch(() => console.error('Could not read or update sync outbox'))
        .finally(() => {
          active = undefined;
        });
  }
  const timer = setInterval(tick, 1000);
  tick();
  return {
    async history() {
      return z
        .array(summary)
        .max(60)
        .parse(await request(''));
    },
    async replay(id: string): Promise<Snapshot> {
      const snapshot = completed.parse(await request('/' + id));
      if (snapshot.runId !== id) throw new Error('Remote run mismatch');
      return snapshot;
    },
    async close() {
      clearInterval(timer);
      await active;
    },
  };
}
