import type { Snapshot } from '@relay/core';

let database: Promise<IDBDatabase> | undefined;
function open() {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('relay-resident', 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore('runs', { keyPath: 'runId' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
  });
  return database;
}

export async function saveSnapshot(snapshot: Snapshot) {
  const db = await open();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction('runs', 'readwrite');
    tx.objectStore('runs').put(snapshot);
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}
async function savedRuns(): Promise<Snapshot[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const read = db.transaction('runs').objectStore('runs').getAll();
    read.onsuccess = () => resolve(read.result);
    read.onerror = () => reject(read.error);
  });
}
const time = (s: Snapshot) => s.samples.at(-1)?.receivedAt ?? '';
export async function cachedHistory() {
  return (await savedRuns())
    .filter((s) => s.status !== 'routine')
    .sort((a, b) => time(b).localeCompare(time(a)))
    .map((s) => ({
      runId: s.runId,
      createdAt: s.samples[0]?.receivedAt,
      status: s.status,
      incidents: s.incidents.length,
    }));
}
export async function cachedRun(id: string): Promise<Snapshot> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const read = db.transaction('runs').objectStore('runs').get(id);
    read.onsuccess = () =>
      read.result
        ? resolve(read.result)
        : reject(new Error('This run is unavailable on this device'));
    read.onerror = () => reject(read.error);
  });
}
