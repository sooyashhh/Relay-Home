import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import mongoose from 'mongoose';
import { openStore } from '../apps/server/src/store';
import { Pairing } from '../apps/server/src/pairing';
import { createService } from '../apps/server/src/service';
import type { Role } from '@relay/core';
import type { SyncConfig } from '../apps/server/src/sync';
import type { ListenerTLS } from '../apps/server/src/transport';

// Every invocation owns a new database. Never use the live demo database.
export async function testService(
  intervalMs = 1000,
  port = 0,
  config?: SyncConfig,
  tls?: ListenerTLS,
  sourceKind:'live'|'replay'='live',
) {
  const dbName = 'relay_test_' + randomUUID().replaceAll('-', '');
  const uri = 'mongodb://127.0.0.1:27017/' + dbName;
  let pairing = new Pairing();
  async function start() {
    const service = await createService(
      await openStore(uri),
      pairing,
      intervalMs,
      config,
      tls,
      sourceKind,
    );
    await new Promise<void>((r, reject) => {
      service.http.once('error', reject);
      service.http.listen(port, '127.0.0.1', r);
    });
    return {
      service,
      url:
        (tls ? 'https' : 'http') +
        '://127.0.0.1:' +
        (service.http.address() as AddressInfo).port,
    };
  }
  let active = await start();
  return {
    get url() {
      return active.url;
    },
    get radio(){return active.service.radio;},
    code: (role: Role) => pairing.issue(role),
    async restart() {
      await active.service.close();
      pairing = new Pairing();
      active = await start();
    },
    async close() {
      await active.service.close();
      const db = await mongoose.createConnection(uri).asPromise();
      try {
        if (db.name !== dbName) throw new Error('Unexpected test database');
        await db.dropDatabase();
      } finally {
        await db.close();
      }
    },
  };
}
