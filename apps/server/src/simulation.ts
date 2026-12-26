import { randomUUID } from 'node:crypto';
import { decisionAt, measureCircuit, type LabAction, type DemoControl, type DemoSensor, type Sample, type Snapshot } from '@relay/core';
import { updateIncidents } from './hazards.js';
import {movePerimeter,startPerimeter} from './perimeter.js';
import { compareEntry, loadEntryModel } from './entry-model.js';
import { activityTrials, activityObservation } from './activity.js';
import { powerObservation, powerTrials } from './power.js';
import {
  calibrate,
  entryEvidence,
  firstTrialDay,
  kitchenHousehold,
  livingHousehold,
  referenceForEntry,
  scheduledHousehold,
} from './routine.js';
export const trials = [
  'kitchen-smoke',
  'ordinary-cooking',
  'familiar-entry',
  'unusual-entry',
  'kitchen-fire',
  'lpg-rise',
  'stable-gas',
  'entry-item-loss',
  'ordinary-item-move',
  ...powerTrials,
  ...activityTrials,
] as const;
export type Trial = (typeof trials)[number];
export interface PrivateRun {
  control?: DemoControl;
  snapshot: Snapshot;
  seed: number;
  trial: Trial | 'free-play' | null;
}
export function prepare(sensor: DemoSensor): PrivateRun {
  const base = { smoke: 'kitchen-smoke', shelf: 'ordinary-item-move', panel: 'scheduled-outage' } as const;
  const run = begin(base[sensor], 24);
  run.control = { runId: run.snapshot.runId, sensor };
  return run;
}
export function awaitingReading(run: PrivateRun) {
  return !!run.control && run.control.reading === undefined &&
    run.snapshot.samples.length === decisionAt[run.control.sensor] - 1;
}

// Only change observations. The same detector decides on every tick.
function applyReading(sample: Sample, control: DemoControl) {
  const { sensor, reading } = control;
  const offset = sample.seq - decisionAt[sensor];
  if (offset < 0 || reading === undefined) return;
  if (sensor === 'smoke' && (typeof reading === 'number' || reading === null)) {
    // After one disputed reading the kitchen clears. Never supply another high pair.
    sample.smokeIndex = offset === 0 ? reading :
      Math.max(9, Math.min(44, (reading ?? 9) - 5) - (offset - 1) * 5);
  } else if (sensor === 'shelf' && typeof reading === 'boolean' && sample.seq <= 16) {
    sample.itemPresent = reading;
  } else if (sensor === 'panel' && typeof reading === 'boolean' &&
    sample.circuit?.voltageV === 0) {
    sample.circuit.fault = reading;
  }
}
export const windowSamples = 20;
const entryModel = loadEntryModel(process.env.RELAY_ENTRY_MODEL);
export function begin(trial: Trial | null, seed: number): PrivateRun {
  return {
    trial,
    seed,
    snapshot: {
      runId: randomUUID(),
      status: trial ? 'running' : 'routine',
      inference: entryModel ? 'Entry model · entry-v1' : 'Rules only',
      samples: [],
      incidents: [],
    },
  };
}
function noise(seed: number, seq: number) {
  let n = Math.imul(seed ^ seq, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function observe(
  trial: Trial | null,
  seed: number,
  seq: number,
  receivedAt: string,
): Sample {
  // One second per observation. Both profiles share five seconds of normal background.
  const cooking =
    trial === 'kitchen-smoke' ||
    trial === 'ordinary-cooking' ||
    trial === 'kitchen-fire';
  const entry =
    trial === 'familiar-entry' ||
    trial === 'unusual-entry' ||
    trial === 'entry-item-loss' ||
    trial === 'ordinary-item-move';
  const excursion = Math.max(0, Math.min(seq - 5, 5, 16 - seq));
  const jitter = noise(seed, seq);
  const activityTrial = activityTrials.find((t) => t === trial);
  const activity = activityTrial
    ? activityObservation(activityTrial, seq)
    : undefined;
  return {
    seq,
    simMs: (seq - 1) * 1000,
    receivedAt,
    room: 'kitchen',
    circuit: powerObservation(
      powerTrials.find((p) => p === trial) ?? null,
      seq,
      noise(seed ^ 0x8f12, seq),
    ),
    ...(activity ? { activity } : {}),
    household: activity
      ? livingHousehold(seq, activity.posture)
      : trial === null
        ? scheduledHousehold(seed, seq)
        : entry
          ? entryEvidence(trial === 'unusual-entry' ? 2 : 18, seq)
          : kitchenHousehold(),
    gasIndex: Math.round(
      6 +
        3 * noise(seed ^ 0x794d, seq) +
        (trial === 'lpg-rise' ? excursion * 13 : 0),
    ),
    itemPresent: !(
      seq >= 10 &&
      ((trial === 'entry-item-loss' && seq <= 16) ||
        (trial === 'ordinary-item-move' && seq <= 11))
    ),
    smokeIndex: Math.round(
      8 +
        jitter * 3 +
        excursion * (trial === 'ordinary-cooking' ? 4 : cooking ? 12 : 0),
    ),
    temperatureC:
      Math.round(
        (26 +
          jitter * 0.6 +
          excursion * (trial === 'kitchen-fire' ? 8 : cooking ? 0.55 : 0)) *
          10,
      ) / 10,
  };
}
export function advance(
  run: PrivateRun,
  receivedAt = new Date().toISOString(),
): void {
  const s = run.snapshot;
  if (run.trial==='free-play'||(s.status !== 'running' && s.status !== 'routine')) return;
  const prev = s.samples.at(-1);
  const sample = observe(run.trial, run.seed, (prev?.seq ?? 0) + 1, receivedAt);
  if (run.control) applyReading(sample, run.control);
  record(run,sample);
}

// One explicit command advances one virtual second. The normal rule engine,
// entry model and notification path only see the resulting measurements.
export function beginLab(hour:number,perimeter=false):PrivateRun{
  const run=begin(null,24);
  run.trial='free-play';
  run.snapshot.status='paused';
  const sample=observe(null,run.seed,1,new Date().toISOString());
  sample.household=entryEvidence(hour,1);
  if(perimeter)startPerimeter(sample);
  record(run,sample);
  return run;
}

export function stepLab(run:PrivateRun,action:LabAction){
  const s=run.snapshot;
  const prev=s.samples.at(-1);
  const home=prev?.household;
  if(run.trial!=='free-play'||s.status!=='paused'||!prev||!home||prev.seq>=windowSamples)return false;
  const sample:Sample={...prev,seq:prev.seq+1,simMs:prev.simMs+1000,receivedAt:new Date().toISOString()};
  delete sample.entry;
  if(prev.perimeter){
    if(!movePerimeter(sample,action))return false;
    record(run,sample);
    if(sample.seq===windowSamples)s.status='ended';
    return true;
  }
  const crossing=s.samples.find(r=>r.household?.entering)?.seq;
  const step=crossing?7+sample.seq-crossing:action==='enter'?7:5;
  const household=entryEvidence(home.hour,step);
  household.doorOpen=home.doorOpen;
  sample.household=household;
  switch(action){
    case 'open': if(home.doorOpen)return false; household.doorOpen=true; break;
    case 'close': if(!home.doorOpen)return false; household.doorOpen=false; break;
    case 'enter': if(!home.doorOpen||crossing)return false; break;
    case 'take': if(!prev.itemPresent)return false; sample.itemPresent=false; break;
    case 'return': if(prev.itemPresent)return false; sample.itemPresent=true; break;
    case 'smoke': sample.smokeIndex=Math.min(100,(prev.smokeIndex??0)+38); break;
    case 'heat': sample.temperatureC=58; break;
    case 'gas': sample.gasIndex=63; break;
    case 'vent': sample.smokeIndex=9;sample.temperatureC=26;sample.gasIndex=7;break;
    case 'cut': sample.circuit=measureCircuit(0,0,false);break;
    case 'fault': sample.circuit=measureCircuit(0,0,true);break;
    case 'load': sample.circuit=measureCircuit(230,1840,false);break;
    case 'restore': sample.circuit=measureCircuit(230,0,false);break;
    case 'wait': break;
    default:return false;
  }
  record(run,sample);
  if(sample.seq===windowSamples)s.status='ended';
  return true;
}

function record(run:PrivateRun,sample:Sample){
  const s=run.snapshot;
  const h = sample.household;
  if (h?.entering && h.doorOpen && (!sample.perimeter||sample.perimeter.entry==='door'&&!sample.perimeter.extra)) {
    const { hour, doorOpen, occupants, entering } = h;
    const profile = calibrate(run.seed, firstTrialDay);
    const reference = referenceForEntry(profile, {
      hour,
      doorOpen,
      occupants,
      entering,
    });
    if (reference) {
      const prefix = [...s.samples.slice(-6), sample].flatMap(
        ({ seq, household }) => {
          if (!household) return [];
          const { hour, doorOpen, occupants, entering } = household;
          return [{ seq, hour, doorOpen, occupants, entering }];
        },
      );
      const result = compareEntry(
        prefix,
        profile,
        s.inference === 'Rules only' ? null : entryModel,
      );
      sample.entry = {
        ...reference,
        ...result,
        review: result.model?.review ?? reference.review,
      };
      if (!result.model) s.inference = 'Rules only';
    }
  }
  s.samples.push(sample);
  updateIncidents(s.incidents, s.samples);
  if (awaitingReading(run)) s.status = 'paused';
  // Keep a live warning visible for discussion, even on a slow second screen.
  const incident = s.incidents.at(-1);
  if (run.control && incident?.recoveredSeq === null && sample.seq === incident.detectedSeq + 2)
    s.status = 'paused';
  if (s.status === 'routine' && s.samples.length > 60) s.samples.shift();
  if (s.status === 'running' && sample.seq >= windowSamples) s.status = 'ended';
}
