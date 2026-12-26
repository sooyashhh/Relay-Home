import { measureCircuit } from '@relay/core';

export const powerTrials = [
  'voltage-swing',
  'stable-voltage',
  'sustained-load',
  'brief-load',
  'short-circuit',
  'scheduled-outage',
] as const;
export type PowerTrial = (typeof powerTrials)[number];
export function powerObservation(
  trial: PowerTrial | null,
  seq: number,
  noise: number,
) {
  const changed = seq >= 6 && seq <= 15;
  const outage =
    changed && (trial === 'short-circuit' || trial === 'scheduled-outage');
  const volts = outage
    ? 0
    : changed && trial === 'voltage-swing'
      ? [199, 195, 201, 260, 258][seq % 5]
      : seq === 1
        ? 230
        : 228 + Math.round(noise * 4);
  // Additional hotplate stages increase the rated branch load one step per second.
  const heating =
    changed &&
    (trial === 'sustained-load' || (trial === 'brief-load' && seq < 9));
  const extraW = heating ? Math.min(2760, 920 * (seq - 5)) : 0;
  return measureCircuit(volts, extraW, outage && trial === 'short-circuit');
}
