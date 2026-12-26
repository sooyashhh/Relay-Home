import { rooms, type Household, type Place } from '@relay/core';

type Room = (typeof rooms)[number]['id'];
type Position = { x: number; z: number };
type Stop = { at: number; place: Place };

// Coordinates in metres. The living room includes the passage to all three north doors.
const anchors: Record<Place, Position> = {
  outside: { x: -0.45, z: 4.02 },
  living: { x: 2.65, z: 4.02 },
  kitchen: { x: 6.92, z: 4.02 },
  bath: { x: 5.02, z: 1.86 },
  'bed-west': { x: 3.08, z: 1.95 },
  'bed-east': { x: 6.24, z: 1.95 },
};

export function roomAt({ x, z }: Position): Place {
  return (
    rooms.find((r) => x >= r.x && x < r.x + r.w && z >= r.z && z < r.z + r.d)
      ?.id ?? 'outside'
  );
}

export function walk(from: Place, to: Place, elapsedSeconds: number): Position {
  const a = anchors[from],
    b = anchors[to];
  // Stay on each north room's doorway axis before crossing the central passage.
  const path = [a, { x: a.x, z: 4.02 }, { x: b.x, z: 4.02 }, b];
  let distance = Math.max(0, elapsedSeconds) * 1.05;
  for (let i = 1; i < path.length; i++) {
    const start = path[i - 1],
      end = path[i];
    const length = Math.hypot(end.x - start.x, end.z - start.z);
    if (distance < length) {
      const t = distance / length;
      return {
        x: start.x + t * (end.x - start.x),
        z: start.z + t * (end.z - start.z),
      };
    }
    distance -= length;
  }
  return b;
}

export function daySchedule(
  seed: number,
  day: number,
  resident: 0 | 1,
): Stop[] {
  const weekend = ((day % 7) + 7) % 7 >= 5;
  const bedroom = resident === 0 ? 'bed-west' : 'bed-east';
  let state =
    (seed ^
      Math.imul(day + 101, 0x9e3779b1) ^
      Math.imul(resident + 1, 0x85ebca6b)) >>>
    0;
  function jitter(minutes: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.round(((state / 2 ** 32) * 2 - 1) * minutes);
  }
  const wake = (weekend ? 480 : 385) + resident * 28 + jitter(8);
  const departure = (weekend ? 660 : 495) + resident * 30 + jitter(12);
  const usualReturn = (weekend ? 985 : 1095) + resident * 55;
  const variation = jitter(24) + (jitter(100) > 87 ? 75 : 0);
  return [
    { at: 0, place: bedroom },
    { at: wake, place: 'bath' },
    { at: wake + 14, place: 'kitchen' },
    { at: wake + 36, place: 'living' },
    { at: departure, place: 'outside' },
    { at: usualReturn + variation, place: 'living' },
    { at: 1245 + resident * 22 + jitter(5), place: 'kitchen' },
    { at: 1300 + resident * 12, place: 'living' },
    { at: 1350 + resident * 28 + jitter(10), place: bedroom },
  ];
}

export function positionAt(schedule: Stop[], second: number) {
  const next = schedule.findIndex((stop) => stop.at * 60 > second);
  const index = next < 0 ? schedule.length - 1 : Math.max(0, next - 1);
  const destination = schedule[index];
  if (index === 0) return anchors[destination.place];
  return walk(
    schedule[index - 1].place,
    destination.place,
    second - destination.at * 60,
  );
}

export interface RoutineProfile {
  days: number;
  entryDaysByHour: number[];
  occupiedDaysByHour: Record<Room, number[]>;
  transitions: Record<string, number>;
}

export function calibrate(
  seed: number,
  firstTrialDay: number,
  days = 28,
): RoutineProfile {
  if (!Number.isInteger(days) || days < 1)
    throw new Error('Calibration needs complete past days');
  const entryDaysByHour = Array<number>(24).fill(0);
  const occupiedDaysByHour = Object.fromEntries(
    rooms.map((r) => [r.id, Array<number>(24).fill(0)]),
  ) as Record<Room, number[]>;
  const transitions: Record<string, number> = {};
  for (let day = firstTrialDay - days; day < firstTrialDay; day++) {
    const schedules = [daySchedule(seed, day, 0), daySchedule(seed, day, 1)];
    const seenHours = new Set<number>();
    for (const schedule of schedules) {
      for (let i = 1; i < schedule.length; i++) {
        const previous = schedule[i - 1],
          target = schedule[i];
        if (previous.place === 'outside')
          seenHours.add(Math.floor(target.at / 60));
        let last = previous.place;
        // Count rooms actually traversed, including intermediate rooms.
        for (let second = 0; second <= 10; second += 0.25) {
          const current = roomAt(walk(previous.place, target.place, second));
          if (current === last) continue;
          const key = last + '>' + current;
          transitions[key] = (transitions[key] ?? 0) + 1;
          last = current;
        }
      }
    }
    for (const hour of seenHours) entryDaysByHour[hour]++;
    for (let hour = 0; hour < 24; hour++) {
      const occupied = new Set(
        schedules.map((s) => roomAt(positionAt(s, hour * 3600 + 1800))),
      );
      for (const room of occupied)
        if (room !== 'outside') occupiedDaysByHour[room][hour]++;
    }
  }
  return { days, entryDaysByHour, occupiedDaysByHour, transitions };
}

export type EntryEvidence = Pick<
  Household,
  'hour' | 'doorOpen' | 'occupants' | 'entering'
>;
function sense(
  hour: number,
  doorOpen: boolean,
  positions: Position[],
  previous: Position[],
): Household {
  const residents = positions.map((p) => ({ ...p, place: roomAt(p) }));
  return {
    hour,
    doorOpen,
    residents,
    occupants: residents.filter((r) => r.place !== 'outside').length,
    entering: residents.some(
      (r, i) => roomAt(previous[i]) === 'outside' && r.place === 'living',
    ),
  };
}
export function entryEvidence(hour: number, seq: number): Household {
  const at = (n: number) => [
    walk('outside', 'living', n - 6),
    anchors['bed-east'],
  ];
  return sense(hour, seq >= 6 && seq <= 8, at(seq), at(seq - 1));
}

export const firstTrialDay = 28;
export function scheduledHousehold(seed: number, seq: number): Household {
  // Start just before the first morning walk. Continue at one simulated second per tick.
  const start = daySchedule(seed, firstTrialDay, 0)[1].at * 60 - 5;
  const elapsed = start + seq - 1;
  const day = firstTrialDay + Math.floor(elapsed / 86400);
  const second = elapsed % 86400;
  const schedules = [daySchedule(seed, day, 0), daySchedule(seed, day, 1)];
  const at = (t: number) => schedules.map((s) => positionAt(s, t));
  const positions = at(second),
    previous = at(second - 1);
  const door = positions.some(
    (p, i) => (roomAt(p) === 'outside') !== (roomAt(previous[i]) === 'outside'),
  );
  return sense(Math.floor(second / 3600), door, positions, previous);
}
export function kitchenHousehold(): Household {
  const positions = [anchors.kitchen, anchors['bed-east']];
  return sense(20, false, positions, positions);
}
// Both activity comparisons follow the same short approach to the sofa.
export function livingHousehold(
  seq: number,
  posture: 'Upright' | 'Seated' | 'Horizontal' | null,
): Household {
  const approach = Math.min(2, Math.max(0, seq - 3));
  const p = {
    x: anchors.living.x - 0.48 * approach,
    z: posture === 'Seated' ? 4.74 : 4.02,
  };
  const positions = [p, anchors['bed-east']];
  return sense(15, false, positions, positions);
}

export function referenceForEntry(
  profile: RoutineProfile,
  observation: EntryEvidence,
) {
  if (!observation.entering || !observation.doorOpen) return null;
  const count = profile.entryDaysByHour[observation.hour];
  return {
    observedDays: count,
    calibrationDays: profile.days,
    rarity: 1 - count / profile.days,
    review: count / profile.days < 0.1,
    explanation: `Entry at this hour occurred on ${count} of ${profile.days} calibration days.`,
  };
}
