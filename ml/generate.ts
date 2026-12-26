import { mkdirSync, writeFileSync } from 'node:fs';
import { calibrate, daySchedule } from '../apps/server/src/routine';
import {
  entryVector,
  featureNames,
  fixedEntry,
  type Reading,
} from '../apps/server/src/entry-model';

// Offline cohorts are assigned before schedules, calibration or windows are generated.
const cohorts = Array.from({ length: 60 }, (_, i) => ({
  household: 'H' + String(i + 1).padStart(2, '0'),
  seed: 8000 + i,
  split: i < 36 ? 'train' : i < 48 ? 'validation' : 'test',
}));
const rows = [];
for (const { household, seed, split } of cohorts) {
  let state = seed;
  const next = (n: number) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * n);
  };
  const offset = ((seed * 7) % 13) - 6;
  const hour = (h: number) => (h + offset + 24) % 24;
  // Translate all past and future local schedules by the same household offset.
  const profile = calibrate(seed, 28);
  const rotate = (a: number[]) => a.map((_, i) => a[(i - offset + 24) % 24]);
  profile.entryDaysByHour = rotate(profile.entryDaysByHour);
  for (const values of Object.values(profile.occupiedDaysByHour))
    values.splice(0, 24, ...rotate(values));
  for (let j = 0; j < 48; j++) {
    const day = 28 + j;
    const planned = daySchedule(seed, day, next(2) as 0 | 1)[5].at;
    // Hidden intent is sampled independently of the fixed rule and learned profile.
    // Unplanned changes overlap benign exceptions. Neither score determines a label.
    const label = next(100) < 30 ? 1 : 0;
    const sign = next(2) ? 1 : -1;
    const shift = label
      ? sign * (40 + next(460))
      : next(100) < 12
        ? sign * (30 + next(180))
        : 0;
    const h = hour(Math.floor((planned + shift) / 60));
    const crossing = 7 + next(6),
      door = crossing - 1 - next(3),
      prior = next(2);
    const prefix: Reading[] = [];
    let x: number[] | null = null,
      baseline: boolean | null = null;
    for (let seq = 1; seq <= 20; seq++) {
      if (next(100) < 3) continue;
      const reading = {
        seq,
        hour: h,
        doorOpen: seq >= door && seq <= crossing + 1,
        entering: seq === crossing,
        occupants: prior + Number(seq >= crossing),
      };
      prefix.push(reading);
      const vector = entryVector(prefix, profile);
      if (vector) {
        x = vector;
        baseline = fixedEntry(reading.hour);
      }
    }
    rows.push({
      id: household + '-' + day,
      household,
      split,
      seed,
      day,
      label,
      hour: h,
      baseline,
      x,
      observations: prefix,
    });
  }
}
mkdirSync('.relay-cache/benchmark', { recursive: true });
writeFileSync(
  '.relay-cache/benchmark/rows.json',
  JSON.stringify({ names: featureNames, rows }),
);
console.log(
  'Generated',
  rows.length,
  'entry windows from',
  cohorts.length,
  'independent profiles',
);
