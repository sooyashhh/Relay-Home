import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { request } from 'node:https';
import { io } from 'socket.io-client';
import { testService } from '../scripts/test-service';
import { listenerTLS } from '../apps/server/src/transport';
import type { Snapshot } from '@relay/core';

test(
  'trusted HTTPS pairing and WSS use the same role boundary as local HTTP',
  { timeout: 30000 },
  async (t) => {
    assert.equal(listenerTLS(), undefined);
    assert.throws(() => listenerTLS('only-cert'), /both/);
    assert.throws(() => listenerTLS(undefined, 'only-key'), /both/);
    // Both outputs stay in memory. No system trust settings or persistent keys.
    const pem = execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-keyout',
        '-',
        '-out',
        '-',
        '-days',
        '1',
        '-subj',
        '/CN=RelayHomeTest',
        '-addext',
        'subjectAltName=IP:127.0.0.1',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const cert = Buffer.from(
      pem.match(
        /-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/,
      )![0],
    );
    const key = Buffer.from(
      pem.match(
        /-----BEGIN PRIVATE KEY-----[\s\S]*?-----END PRIVATE KEY-----/,
      )![0],
    );
    const host = await testService(500, 0, undefined, { cert, key });
    t.after(() => host.close());
    const call = (path: string, trust: boolean, body?: unknown) =>
      new Promise<{ status: number; data: Record<string, string> }>(
        (resolve, reject) => {
          const req = request(
            host.url + path,
            {
              ca: trust ? cert : undefined,
              agent: false,
              timeout: 5000,
              method: body ? 'POST' : 'GET',
              headers: { 'Content-Type': 'application/json' },
            },
            (res) => {
              let text = '';
              res.setEncoding('utf8');
              res.on('data', (chunk) => (text += chunk));
              res.on('end', () =>
                resolve({ status: res.statusCode!, data: JSON.parse(text) }),
              );
            },
          );
          req.on('error', reject);
          req.on('timeout', () => req.destroy(new Error('HTTPS timeout')));
          req.end(body ? JSON.stringify(body) : undefined);
        },
      );
    await assert.rejects(call('/health', false), /self.signed|certificate/i);
    assert.equal((await call('/health', true)).data.status, 'ready');
    assert.equal((await call('/api/snapshot', true)).status, 401);
    const paired = await call('/api/pair', true, {
      role: 'viewer',
      code: host.code('viewer'),
    });
    assert.equal(paired.status, 200);
    const socket = io(host.url, {
      auth: { token: paired.data.token },
      ca: cert.toString('utf8'),
      transports: ['websocket'],
      reconnection: false,
    });
    try {
      const state = await new Promise<Snapshot>((resolve, reject) => {
        socket.once('snapshot', resolve);
        socket.once('connect_error', reject);
      });
      assert.equal(state.status, 'routine');
      const denied = await socket
        .timeout(3000)
        .emitWithAck('command', {
          action: 'start',
          trial: 'kitchen-smoke',
          seed: 24,
          runId: state.runId,
        });
      assert.equal(denied.status, 403);
    } finally {
      socket.disconnect();
    }
  },
);
