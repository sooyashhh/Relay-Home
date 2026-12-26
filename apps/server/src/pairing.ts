import { randomInt, randomBytes } from 'node:crypto';
import type { Role } from '@relay/core';
export class Pairing {
  private codes = new Map<string, { role: Role; until: number }>();
  private tokens = new Map<string, { role: Role; until: number }>();
  private failures = new Map<string, { count: number; until: number }>();
  constructor(private now = Date.now) {}
  issue(role: Role) {
    for (const [key, value] of this.codes)
      if (value.role === role || value.until <= this.now())
        this.codes.delete(key);
    let code: string;
    do {
      code = String(randomInt(100000, 1000000));
    } while (this.codes.has(code));
    this.codes.set(code, { role, until: this.now() + 5 * 60_000 });
    return code;
  }
  redeem(ip: string, role: Role, code: string) {
    const time = this.now();
    for (const [key, entry] of this.failures)
      if (entry.until <= time) this.failures.delete(key);
    const attempt = this.failures.get(ip);
    if (attempt && attempt.count >= 5) return { status: 429 } as const;
    const entry = this.codes.get(code);
    if (!entry || entry.role !== role || entry.until <= time) {
      this.failures.set(ip, {
        count: (attempt?.count ?? 0) + 1,
        until: attempt?.until ?? time + 60_000,
      });
      return { status: 401 } as const;
    }
    this.codes.delete(code);
    const token = randomBytes(32).toString('base64url');
    for (const [key, value] of this.tokens)
      if (value.until <= time) this.tokens.delete(key);
    this.tokens.set(token, { role, until: time + 4 * 60 * 60_000 });
    return { status: 200, token } as const;
  }
  role(token: unknown) {
    const entry = typeof token === 'string' && this.tokens.get(token);
    return entry && entry.until > this.now() ? entry.role : undefined;
  }
}
