import { readFileSync } from 'node:fs';
import { createSecureContext } from 'node:tls';

export type ListenerTLS = { cert: Buffer; key: Buffer };
export function listenerTLS(
  certPath?: string,
  keyPath?: string,
): ListenerTLS | undefined {
  if (!certPath && !keyPath) return;
  if (!certPath || !keyPath)
    throw new Error('Provide both RELAY_TLS_CERT and RELAY_TLS_KEY for HTTPS.');
  const settings = { cert: readFileSync(certPath), key: readFileSync(keyPath) };
  // Check the pair before opening storage or starting the simulation clock.
  createSecureContext(settings);
  return settings;
}
