import { randomUUID } from 'node:crypto';
import { activityDecision } from './activity.js';
import {
  smokeDecision,
  assessPerimeter,
  electricalDecision,
  watts,
  type Hazard,
  type Incident,
  type Sample,
} from '@relay/core';

type Detection = Pick<Incident, 'room' | 'evidence' | 'onsetSeq'> & {
  kind: Hazard;
};
const above = (v: number | null | undefined, t: number) => v != null && v >= t;
function consecutive(samples: Sample[], count: number) {
  const tail = samples.slice(-count);
  return (
    tail.length === count && tail.every((s, i) => s.seq === tail[0].seq + i)
  );
}

// Synthetic demonstration criteria only. No scenario, answer key or future samples.
export function detect(samples: Sample[]): Detection | undefined {
  const now = samples.at(-1),
    prev = samples.at(-2);
  if (!now || !prev || !consecutive(samples, 2)) return;
  if(now.perimeter){
    const finding=assessPerimeter(samples);
    if(finding?.status==='alert')return {kind:'perimeter',room:'living',onsetSeq:finding.onset,
      evidence:finding.title+'. '+finding.detail};
  }
  if (now.activity) {
    const recent = consecutive(samples, 5) ? samples.slice(-5) : [now];
    const kind = activityDecision(
      recent.flatMap((s) => (s.activity ? [s.activity] : [])),
    );
    if (kind === 'distress')
      return {
        kind,
        room: 'living',
        onsetSeq: now.seq,
        evidence:
          'A virtual distress signal was received in the living room. No diagnosis is implied.',
      };
    if (kind === 'fall')
      return {
        kind,
        room: 'living',
        onsetSeq: now.seq - 3,
        evidence:
          'Movement changed from upright to horizontal, followed by three still readings. This is a simulated pattern.',
      };
  }
  const circuits = samples
    .slice(-3)
    .flatMap((s) => (s.circuit ? [s.circuit] : []));
  if (now.circuit) {
    const kind = electricalDecision(
      consecutive(samples, 3) ? circuits : [now.circuit],
    );
    if (kind === 'fault')
      return {
        kind,
        room: 'living',
        onsetSeq: now.seq,
        evidence:
          'Virtual panel fault indication and 0 V supply. All simulated branches are de-energized.',
      };
    if (kind === 'fluctuation')
      return {
        kind,
        room: 'living',
        onsetSeq: now.seq - 2,
        evidence:
          'Panel readings ' +
          circuits.map((c) => c.voltageV).join(' → ') +
          ' V RMS. Three readings outside the simulated 207–253 V band.',
      };
    if (kind === 'overload') {
      const b = now.circuit.branches.find((b) => b.room === 'kitchen')!;
      return {
        kind,
        room: 'kitchen',
        onsetSeq: now.seq - 2,
        evidence:
          'Kitchen branch exceeded 10 A and 2,300 W for three readings. Latest ' +
          b.currentA!.toFixed(2) +
          ' A at ' +
          watts(b.powerW) +
          '.',
      };
    }
  }
  if (smokeDecision(prev, now)) {
    if (above(prev.temperatureC, 48) && above(now.temperatureC, 48)) {
      return {
        kind: 'fire',
        room: 'kitchen',
        onsetSeq: prev.seq,
        evidence: `Smoke index ${prev.smokeIndex} then ${now.smokeIndex}. Temperature ${prev.temperatureC} then ${now.temperatureC} °C. Both signals stayed elevated.`,
      };
    }
    return {
      kind: 'smoke',
      room: 'kitchen',
      onsetSeq: prev.seq,
      evidence: `Smoke index ${prev.smokeIndex} then ${now.smokeIndex}. Both reached the 45-index threshold.`,
    };
  }
  if (!consecutive(samples, 3)) return;
  const lastThree = samples.slice(-3);
  if (lastThree.every((s) => above(s.gasIndex, 45))) {
    return {
      kind: 'gas',
      room: 'kitchen',
      onsetSeq: lastThree[0].seq,
      evidence: `Synthetic LPG index ${lastThree.map((s) => s.gasIndex).join(' → ')}. Three successive readings reached 45.`,
    };
  }
  if (lastThree.some((s) => s.itemPresent !== false)) return;
  // Require an observed crossing and increased occupancy, followed by sustained item absence.
  const before = samples.slice(-11, -3);
  const crossing = before.find((s, i) => {
    const a = before[i - 1],
      h = s.household;
    return (
      a?.household &&
      h?.doorOpen &&
      h.entering &&
      h.occupants === a.household.occupants + 1 &&
      s.itemPresent === true
    );
  });
  if (crossing && consecutive(samples, now.seq - crossing.seq + 2)) {
    return {
      kind: 'entry',
      room: 'living',
      onsetSeq: crossing.seq,
      evidence: `Open door and entry at observation ${crossing.seq}. Occupancy rose to ${crossing.household!.occupants}. The shelf item was absent for three readings.`,
    };
  }
}

export function recovered(kind: Hazard, now: Sample) {
  switch (kind) {
    case 'perimeter': {
      const p=now.perimeter;
      return !!p&&p.contact&&p.window==='closed'&&p.lock==='secure'&&now.household?.doorOpen===false&&
        !p.extra&&(p.visitor==='away'||p.entry==='door'&&p.access==='verified');
    }
    case 'distress':
      return now.activity?.distress === false;
    case 'fall':
      return (
        now.activity?.posture === 'Upright' && now.activity.moving === true
      );
    case 'fault':
      return now.circuit?.fault === false && (now.circuit.voltageV ?? 0) > 0;
    case 'fluctuation':
      return (
        now.circuit?.voltageV != null &&
        now.circuit.voltageV >= 207 &&
        now.circuit.voltageV <= 253
      );
    case 'overload': {
      const b = now.circuit?.branches.find((b) => b.room === 'kitchen');
      return (
        b?.currentA != null &&
        b.powerW != null &&
        b.currentA <= 10 &&
        b.powerW <= 2300
      );
    }
    case 'entry':
      return now.itemPresent === true && now.household?.doorOpen === false;
    case 'gas':
      return now.gasIndex != null && now.gasIndex < 25;
    case 'fire':
      return (
        now.temperatureC != null &&
        now.temperatureC < 35 &&
        now.smokeIndex != null &&
        now.smokeIndex < 25
      );
    case 'smoke':
      return now.smokeIndex != null && now.smokeIndex < 25;
  }
}
// Anchor delay to the observed departure from background, before persistence thresholds.
export function firstChange(samples: Sample[], incident: Incident) {
  const onset = samples.find((s) => s.seq === incident.onsetSeq)!;
  return (
    samples.find((s) => {
      if (s.seq > onset.seq) return false;
      switch (incident.kind) {
        case 'gas':
          return (s.gasIndex ?? 0) > 9;
        case 'smoke':
        case 'fire':
          return (s.smokeIndex ?? 0) > 11 || (s.temperatureC ?? 0) > 26.6;
        case 'entry':
          return s.household?.doorOpen === true;
        case 'overload':
          return s.circuit?.branches.some(
            (b) => b.room === 'kitchen' && (b.currentA ?? 0) > 4.1,
          );
        default:
          return false;
      }
    }) ?? onset
  );
}

export function updateIncidents(incidents: Incident[], samples: Sample[]) {
  const now = samples.at(-1);
  if (!now) return;
  const last = incidents.at(-1);
  if (last && now.seq <= (last.recoveredSeq ?? last.detectedSeq)) return;
  if (last && last.recoveredSeq === null) {
    if (recovered(last.kind ?? 'smoke', now)) last.recoveredSeq = now.seq;
    return;
  }
  const change = detect(samples);
  if (!change || (last?.recoveredSeq && change.onsetSeq <= last.recoveredSeq))
    return;
  const id = randomUUID();
  incidents.push({
    ...change,
    id,
    source: 'Conventional rule',
    detectedSeq: now.seq,
    recoveredSeq: null,
    severity: ['fire', 'gas', 'distress', 'fall'].includes(change.kind)
      ? 'Urgent'
      : 'Warning',
    contacts: [
      {
        id: id + '/inbox',
        seq: now.seq,
        channel: 'Family inbox',
        recipient: 'Mira',
        state: 'Delivered',
      },
      {
        id: id + '/call',
        seq: now.seq,
        channel: 'Simulated call',
        recipient: 'Dev',
        state: 'Ringing',
      },
    ],
  });
}
