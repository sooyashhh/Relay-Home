import { writeFile } from 'node:fs/promises';
import type { Delivery } from '@relay/core';
export function summarize(rows: Delivery[]) {
  const values = rows
    .flatMap((r) => (r.roundTripMs === null ? [] : [r.roundTripMs]))
    .sort((a, b) => a - b);
  const percentile = (p: number) =>
    values[Math.ceil(p * values.length) - 1] ?? null;
  return {
    attempts: rows.length,
    acknowledged: values.length,
    misses: rows.length - values.length,
    medianMs: percentile(0.5),
    p95Ms: percentile(0.95),
  };
}
export async function exportDelivery(
  records: (Delivery & { trial: string })[],
  connection: string,
  environment: { apkSha256: string; browser: string; size: string },
) {
  if (!records.length || records.some((r) => r.intervalMs !== 1000))
    throw new Error('A real-time rehearsal is required');
  const summary = ['Web dashboard', 'Android app'].map((display) => {
    const rows = records.filter((r) => r.display === display);
    return {
      display,
      all: summarize(rows),
      smoke: summarize(rows.filter((r) => r.trial === 'kitchen-smoke')),
    };
  });
  const columns = Object.keys(records[0]) as (keyof (typeof records)[number])[];
  const csv =
    [
      columns.join(','),
      ...records.map((r) => columns.map((key) => r[key] ?? '').join(',')),
    ].join('\n') + '\n';
  await writeFile('evidence/delivery.csv', csv);
  await writeFile(
    'evidence/delivery.json',
    JSON.stringify(
      {
        version: 1,
        environment,
        connection,
        method:
          'Server monotonic dispatch to returned foreground render acknowledgement. Nearest-rank quantiles. Simulation delays use the observation clock.',
        summary,
        records,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(JSON.stringify(summary));
}
