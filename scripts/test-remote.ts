import { fork, type ChildProcess } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import mongoose from 'mongoose';
import { syncConfig } from '../apps/server/src/sync';

export async function testRemote() {
  const dbName = 'relay_history_test_' + randomUUID().replaceAll('-', '');
  const uri = 'mongodb://127.0.0.1:27017/' + dbName;
  const key = randomBytes(32).toString('base64url');
  let child: ChildProcess | undefined;
  let port = 0;
  async function start() {
    if (child) throw new Error('Test remote already active');
    const processHandle = (child = fork('apps/server/src/remote.ts', [], {
      execArgv: ['--import', 'tsx'],
      env: {
        ...process.env,
        RELAY_SYNC_KEY: key,
        RELAY_REMOTE_PORT: String(port),
        RELAY_REMOTE_MONGO_URI: uri,
      },
    }));
    port = await new Promise<number>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Test remote start timed out')),
        15000,
      );
      processHandle.once('message', (message) => {
        clearTimeout(timer);
        if (
          message &&
          typeof message === 'object' &&
          'port' in message &&
          typeof message.port === 'number'
        )
          resolve(message.port);
        else reject(new Error('Invalid test remote address'));
      });
      processHandle.once('exit', () => {
        clearTimeout(timer);
        reject(new Error('Test remote exited'));
      });
      processHandle.once('error', reject);
    });
  }
  async function stop() {
    if (!child) return;
    if (child.exitCode === null && child.signalCode === null) {
      const done = once(child, 'exit');
      if (child.connected) child.disconnect();
      await done;
    }
    child = undefined;
  }
  async function close() {
    await stop();
    const db = await mongoose.createConnection(uri).asPromise();
    try {
      if (db.name !== dbName)
        throw new Error('Unexpected remote test database');
      await db.dropDatabase();
    } finally {
      await db.close();
    }
  }
  try {
    await start();
  } catch (e) {
    await close();
    throw e;
  }
  return {
    config: syncConfig('http://127.0.0.1:' + port, key)!,
    start,
    stop,
    close,
  };
}
