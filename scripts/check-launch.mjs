// Run the real CLI with an isolated database and the packaged web build.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { createServer } from 'node:net';
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';

const name = 'relay_launch_' + randomUUID().replaceAll('-', '');
const uri = 'mongodb://127.0.0.1:27017/' + name;
const env = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !/^RELAY_/i.test(key)),
);
const listener = createServer();
listener.listen(0, '127.0.0.1');
await once(listener, 'listening');
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
const url = 'http://127.0.0.1:' + port;
const child = spawn(process.execPath, ['--import', 'tsx', 'apps/server/src/main.ts'], {
  env: { ...env, RELAY_MONGO_URI: uri, RELAY_PORT: String(port) },
  stdio: ['pipe', 'pipe', 'inherit'],
  windowsHide: true,
});
const closed = once(child, 'close');
const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
const timeout = setTimeout(() => child.kill(), 45000);
async function waitFor(prefix) {
  for (;;) {
    const { done, value } = await lines.next();
    if (done) throw Error('Local server stopped before completing startup checks.');
    if (value.startsWith(prefix)) return value.slice(prefix.length);
  }
}
async function get(path, options = {}) {
  const response = await fetch(url + path, {
    redirect: 'error', signal: AbortSignal.timeout(5000), ...options,
  });
  assert.equal(response.status, 200, path);
  return response;
}
try {
  await waitFor('Relay Home Simulation');
  assert.equal((await (await get('/health')).json()).status, 'ready');
  const html = await readFile('apps/web/dist/index.html', 'utf8');
  for (const path of ['/', '/examiner']) assert.equal(await (await get(path)).text(), html);
  const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  assert(assets.some(path => path.endsWith('.js')));
  assert(assets.some(path => path.endsWith('.css')));
  for (const path of [...assets, '/resident-sw.js']) {
    assert.match(path, /^\/(?:assets\/[\w.-]+|resident-sw\.js)$/);
    const served = Buffer.from(await (await get(path)).arrayBuffer());
    assert(served.equals(await readFile('apps/web/dist' + path)), path);
  }
  for (const role of ['viewer', 'examiner']) {
    child.stdin.write(role + '\n');
    const code = await waitFor(role + ': ');
    const reply = await get('/api/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, code }),
    });
    const { token } = await reply.json();
    assert(token);
    if (role === 'viewer') {
      const snapshot = await get('/api/snapshot', { headers: { Authorization: 'Bearer ' + token } });
      assert((await snapshot.json()).runId);
    }
  }
  console.log('PASS | Server startup, local MongoDB, both portals, static assets and CLI pairing');
} finally {
  clearTimeout(timeout);
  child.kill();
  await closed;
  const db = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 5000 }).asPromise();
  try {
    assert.equal(db.name, name);
    await db.dropDatabase();
  } finally {
    await db.close();
  }
}
