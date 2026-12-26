import { readFileSync } from 'node:fs';
import { z } from 'zod';
import type { EntryReference } from '@relay/core';
import type { EntryEvidence, RoutineProfile } from './routine.js';

export const featureNames = [
  'hourSin',
  'hourCos',
  'priorOccupancy',
  'secondsSinceChange',
  'recentChanges',
  'entryFrequency',
  'livingFrequency',
] as const;
export type Reading = EntryEvidence & { seq: number };

// Only measured fields are read. Call after each observation, never with a future suffix.
export function entryVector(prefix: Reading[], profile: RoutineProfile) {
  const h = prefix.at(-1),
    prior = prefix.at(-2);
  if (
    !h ||
    !prior ||
    !h.entering ||
    !h.doorOpen ||
    h.seq !== prior.seq + 1 ||
    h.occupants !== prior.occupants + 1 ||
    !Number.isInteger(h.hour) ||
    h.hour < 0 ||
    h.hour > 23 ||
    !profile.days
  )
    return null;
  const recent = prefix.slice(-7, -1);
  let changes = 0,
    age = recent.length;
  for (let i = 1; i < recent.length; i++) {
    const a = recent[i - 1],
      b = recent[i];
    if (a.seq + 1 !== b.seq) continue;
    if (a.occupants !== b.occupants || a.doorOpen !== b.doorOpen) {
      changes++;
      age = h.seq - b.seq;
    }
  }
  const theta = (h.hour * Math.PI) / 12;
  const vector = [
    Math.sin(theta),
    Math.cos(theta),
    prior.occupants,
    age,
    changes,
    profile.entryDaysByHour[h.hour] / profile.days,
    profile.occupiedDaysByHour.living[h.hour] / profile.days,
  ];
  return vector.every(Number.isFinite) ? vector : null;
}
export function fixedEntry(hour: number) {
  return hour >= 22 || hour < 6;
}
export interface Model {
  version: string;
  names: string[];
  mean: number[];
  scale: number[];
  weights: number[];
  intercept: number;
  threshold: number;
}
export function scoreEntry(model: Model, vector: number[]) {
  if (
    model.names.length !== vector.length ||
    !Number.isFinite(model.intercept) ||
    !Number.isFinite(model.threshold) ||
    model.threshold < 0 ||
    model.threshold > 1
  )
    throw new Error('Incompatible entry model');
  const contributions = vector.map((v, i) => {
    if (model.names[i] !== featureNames[i] || !(model.scale[i] > 0))
      throw new Error('Invalid feature mapping');
    return ((v - model.mean[i]) / model.scale[i]) * model.weights[i];
  });
  if (!contributions.every(Number.isFinite))
    throw new Error('Non-finite contribution');
  const score =
    1 / (1 + Math.exp(-contributions.reduce((a, b) => a + b, model.intercept)));
  return { score, review: score >= model.threshold, contributions };
}
const modelData = z
  .object({
    version: z.literal('entry-v1'),
    names: z.array(z.string()).length(featureNames.length),
    mean: z.array(z.number()).length(featureNames.length),
    weights: z.array(z.number()).length(featureNames.length),
    scale: z.array(z.number().positive()).length(featureNames.length),
    threshold: z.number().min(0).max(1),
    intercept: z.number(),
  })
  .strict();

export function loadEntryModel(
  path = 'ml/artifacts/personalized.json',
): Model | null {
  try {
    const model = modelData.parse(JSON.parse(readFileSync(path, 'utf8')));
    scoreEntry(model, model.mean);
    return model;
  } catch {
    return null;
  }
}
const labels = [
  'Hour (sine)',
  'Hour (cosine)',
  'Prior occupancy',
  'Time since change',
  'Recent changes',
  'Entry frequency',
  'Living room occupancy',
];
export function compareEntry(
  prefix: Reading[],
  profile: RoutineProfile,
  model: Model | null,
): Pick<EntryReference, 'fixedReview' | 'model'> {
  const vector = entryVector(prefix, profile);
  if (!vector) return {};
  const fixedReview = fixedEntry(prefix.at(-1)!.hour);
  if (!model) return { fixedReview };
  const { score, review, contributions } = scoreEntry(model, vector);
  const terms = contributions
    .map((value, i) => ({ name: labels[i], value }))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 2);
  return {
    fixedReview,
    model: {
      version: model.version,
      threshold: model.threshold,
      score,
      review,
      terms,
    },
  };
}
