import type { Circuit } from './electrical';
import {perimeterActions, type Perimeter} from './perimeter';
export * from './perimeter';
export * from './electrical';
export * from './watch';
export * from './gate';
// Metres. North remains at the top on each client.
export const apartment = {
  width: 9.3,
  depth: 7.2,
  marginX: 0.525,
  marginZ: 0.475,
};
export const planWidth = apartment.width + 2 * apartment.marginX;
export const planDepth = apartment.depth + 2 * apartment.marginZ;
export const rooms = [
  { id: 'bed-west', name: 'Bedroom 1', x: 0, z: 0, w: 3.6, d: 3.4 },
  { id: 'bath', name: 'Bath', x: 3.6, z: 0, w: 1.9, d: 3.4 },
  { id: 'bed-east', name: 'Bedroom 2', x: 5.5, z: 0, w: 3.8, d: 3.4 },
  { id: 'living', name: 'Living & dining', x: 0, z: 3.4, w: 5.8, d: 3.8 },
  { id: 'kitchen', name: 'Kitchen', x: 5.8, z: 3.4, w: 3.5, d: 3.8 },
] as const;
export type Role = 'viewer' | 'examiner';
export const decisionAt = { smoke: 9, shelf: 12, panel: 6 } as const;
export type DemoSensor = keyof typeof decisionAt;
export const labActions = ['open','enter','close','take','return','smoke','heat','gas','vent','cut','fault','load','restore','wait',...perimeterActions] as const;
export type LabAction = typeof labActions[number];
export type ExaminerControl = DemoControl | {runId:string; lab:true};
// Sent to the paired examiner separately. Never part of a resident snapshot.
export type DemoControl = {
  runId: string;
  sensor: DemoSensor;
  reading?: number | boolean | null;
};
export interface ResidentClient {
  display: 'Web dashboard' | 'Android app';
  sound: boolean;
}
export interface Delivery {
  id: string;
  runId: string;
  incidentId: string;
  display: ResidentClient['display'];
  onsetSeq: number;
  firstChangeSeq: number;
  detectedSeq: number;
  detectionDelayMs: number;
  intervalMs: number;
  dispatchedAt: string;
  acknowledgedAt: string | null;
  roundTripMs: number | null;
}
export type Status = 'routine' | 'running' | 'paused' | 'ended';
export type Place = (typeof rooms)[number]['id'] | 'outside';
export interface Household {
  hour: number;
  doorOpen: boolean;
  occupants: number;
  entering: boolean;
  residents: { x: number; z: number; place: Place }[];
}
export interface EntryReference {
  observedDays: number;
  calibrationDays: number;
  rarity: number;
  explanation: string;
  review: boolean;
  fixedReview?: boolean;
  model?: {
    version: string;
    score: number;
    threshold: number;
    review: boolean;
    terms: { name: string; value: number }[];
  };
}
export function entryComparison(entry: EntryReference) {
  const fixed =
    entry.fixedReview === undefined
      ? 'Unavailable'
      : entry.fixedReview
        ? 'Review'
        : 'Ordinary';
  const model = entry.model;
  return [
    'Clock rule · ' + fixed,
    ...(model
      ? [
          'Model · ' +
            (model.review ? 'Review' : 'Ordinary') +
            ' · score ' +
            model.score.toFixed(3) +
            ' · cutoff ' +
            model.threshold.toFixed(2),
          'Log-odds · ' +
            model.terms
              .map(
                (t) =>
                  t.name + ' ' + (t.value > 0 ? '+' : '') + t.value.toFixed(2),
              )
              .join(' · '),
        ]
      : ['Rules only']),
  ];
}
export interface ActivityReading {
  posture: 'Upright' | 'Seated' | 'Horizontal' | null;
  moving: boolean | null;
  distress: boolean | null;
}
export function activityLabel(a: ActivityReading) {
  return (
    (a.posture ?? 'Posture unknown') +
    ' · ' +
    (a.moving === null ? 'Motion unknown' : a.moving ? 'Moving' : 'Still') +
    ' · ' +
    (a.distress === null
      ? 'Signal unknown'
      : a.distress
        ? 'Distress signal'
        : 'No distress signal')
  );
}
export interface Sample {
  seq: number;
  simMs: number;
  receivedAt: string;
  room: 'kitchen';
  smokeIndex: number | null;
  temperatureC: number | null;
  gasIndex?: number | null;
  itemPresent?: boolean | null;
  circuit?: Circuit;
  activity?: ActivityReading;
  household?: Household;
  entry?: EntryReference;
  perimeter?: Perimeter;
}
// Saved runs can predate the household stream. Only read up to the replay cursor.
export function latestEntry(samples: Sample[], index: number) {
  for (let i = index; i >= 0; i--) {
    const sample = samples[i];
    if (sample?.entry) return { ...sample.entry, seq: sample.seq };
  }
}
export function hourLabel(hour: number) {
  return (
    String(hour).padStart(2, '0') +
    ':00–' +
    String(hour).padStart(2, '0') +
    ':59'
  );
}
export const hazardNames = {
  distress: 'Possible medical emergency',
  fall: 'Possible fall',
  fluctuation: 'Voltage fluctuation',
  overload: 'Kitchen branch overload',
  fault: 'Short-circuit indication',
  smoke: 'Kitchen smoke',
  fire: 'Possible kitchen fire',
  gas: 'Possible LPG leak',
  entry: 'Possible unauthorized entry',
  perimeter: 'Perimeter warning',
} as const;
export type Hazard = keyof typeof hazardNames;
export type DrillContact = {
  id: string;
  seq: number;
  channel: 'Family inbox' | 'Simulated call';
  recipient: string;
  state: 'Delivered' | 'Ringing';
};
export interface Incident {
  id: string;
  room: 'kitchen' | 'living';
  // Earlier saved smoke incidents have no kind or contact records.
  kind?: Hazard;
  contacts?: DrillContact[];
  severity?: 'Warning' | 'Urgent';
  source: 'Conventional rule';
  onsetSeq: number;
  detectedSeq: number;
  recoveredSeq: number | null;
  evidence: string;
}
export function drillTitle(i: Incident) {
  return 'Drill · ' + hazardNames[i.kind ?? 'smoke'];
}
export function visibleContacts(incident: Incident, seq: number) {
  return (incident.contacts ?? [])
    .filter((c) => c.seq <= seq)
    .map((c) => ({
      id: c.id,
      text:
        'Drill · ' +
        c.channel +
        ' · ' +
        c.recipient +
        ' · ' +
        c.state +
        ' at ' +
        (c.seq - 1) +
        ' s',
    }));
}
export interface Snapshot {
  runId: string;
  status: Status;
  inference: 'Rules only' | 'Entry model · entry-v1';
  samples: Sample[];
  incidents: Incident[];
}
export const smokeLimit = 45;
// Evaluate only the observed prefix. Missing samples break a consecutive sequence.
export function smokeDecision(
  previous: Pick<Sample, 'seq' | 'smokeIndex'> | undefined,
  current: Pick<Sample, 'seq' | 'smokeIndex'>,
): boolean {
  return (
    !!previous &&
    previous.seq + 1 === current.seq &&
    previous.smokeIndex !== null &&
    previous.smokeIndex >= smokeLimit &&
    current.smokeIndex !== null &&
    current.smokeIndex >= smokeLimit
  );
}

// A prefix can include the original onset only once the decision exists.
// Contact records and IDs are read from storage. Replay never dispatches anything.
export function timeline(view: Snapshot, cursor: number) {
  const last = view.samples[cursor];
  if (!last || view.status === 'routine') return [];
  const rows: { id: string; index: number; time: number; label: string }[] = [];
  function add(id: string, seq: number, label: string) {
    const index = view.samples.findIndex((s) => s.seq === seq);
    if (index < 0 || index > cursor) return;
    rows.push({ id, index, time: view.samples[index].simMs / 1000, label });
  }
  add('start', view.samples[0].seq, 'Observation window opened');
  for (const s of view.samples.slice(0, cursor + 1)) {
    if (s.entry)
      add(
        'entry-' + s.seq,
        s.seq,
        s.entry.review
          ? 'Entry time flagged for review'
          : 'Familiar entry observed',
      );
  }
  for (const i of view.incidents) {
    if (i.detectedSeq > last.seq) continue;
    add(i.id + '/onset', i.onsetSeq, 'First reading in the alert sequence');
    add(i.id, i.detectedSeq, drillTitle(i) + ' · ' + i.source);
    for (const c of i.contacts ?? [])
      add(
        c.id,
        c.seq,
        'Drill · ' + c.channel + ' · ' + c.recipient + ' · ' + c.state,
      );
    if (i.recoveredSeq !== null)
      add(i.id + '/recovery', i.recoveredSeq, 'Readings recovered');
  }
  if (view.status === 'ended' && cursor === view.samples.length - 1)
    add('end', last.seq, 'Drill ended');
  return rows.sort((a, b) => a.index - b.index);
}
