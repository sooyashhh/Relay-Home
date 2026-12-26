import { createInterface } from 'node:readline';
import { Pairing } from './pairing.js';
import { openStore } from './store.js';
import { createService } from './service.js';
import { syncConfig } from './sync.js';
import { listenerTLS } from './transport.js';

const tls = listenerTLS(process.env.RELAY_TLS_CERT, process.env.RELAY_TLS_KEY);
const config = syncConfig(
  process.env.RELAY_SYNC_URL,
  process.env.RELAY_SYNC_KEY,
);
const store = await openStore(
  process.env.RELAY_MONGO_URI ?? 'mongodb://127.0.0.1:27017/relay_home',
);
const pairing = new Pairing();
const service = await createService(store, pairing, 1000, config, tls);
const port = Number(process.env.RELAY_PORT ?? 4317);
const host = process.env.RELAY_HOST ?? '127.0.0.1';
service.http.listen(port, host, () => {
  console.log(
    `Relay Home Simulation • ${tls ? 'https' : 'http'}://${host}:${port}\nExaminer portal: /examiner\nType viewer or examiner here for a single-use pairing code (5 min).`,
  );
});
const input = createInterface({ input: process.stdin, output: process.stdout });
input.on('line', (line) => {
  const role = line.trim().toLowerCase();
  if (role === 'viewer' || role === 'examiner')
    console.log(`${role}: ${pairing.issue(role)}`);
});
let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  input.close();
  await service.close();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
