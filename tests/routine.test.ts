import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calibrate,
  daySchedule,
  entryEvidence,
  positionAt,
  referenceForEntry,
  roomAt,
  walk,
} from '../apps/server/src/routine';

test('paths cross the architectural door openings and schedules remain ordered', () => {
  const doors = [
    ['bed-west', 2.6, 3.55],
    ['bath', 4.62, 5.45],
    ['bed-east', 5.85, 6.78],
  ] as const;
  for (const [room, left, right] of doors) {
    const crossing = walk(
      room,
      'outside',
      (3.4 - walk(room, 'outside', 0).z) / 1.05,
    );
    assert.ok(crossing.x > left && crossing.x < right);
    assert.ok(Math.abs(crossing.z - 3.4) < 0.0001);
  }
  assert.equal(roomAt(walk('outside', 'living', 0)), 'outside');
  assert.equal(roomAt(walk('outside', 'living', 1)), 'living');
  for (let day = 0; day < 50; day++) {
    for (const resident of [0, 1] as const) {
      const schedule = daySchedule(24, day, resident);
      for (let i = 1; i < schedule.length; i++) {
        assert.ok(schedule[i].at > schedule[i - 1].at);
        assert.equal(
          roomAt(positionAt(schedule, schedule[i].at * 60 + 12)),
          schedule[i].place,
        );
      }
    }
  }
});
test('entry counts use distinct prior days and only the observation hour differs between trials', () => {
  const profile = calibrate(24, 28);
  const hours = Array.from({ length: 28 }, (_, day) =>
    [0, 1].map((r) => Math.floor(daySchedule(24, day, r as 0 | 1)[5].at / 60)),
  );
  assert.equal(
    profile.entryDaysByHour[18],
    hours.filter((h) => h.includes(18)).length,
  );
  assert.equal(profile.transitions['outside>living'], 56);
  assert.equal(profile.occupiedDaysByHour['bed-west'][2], 28);
  assert.equal(profile.entryDaysByHour[2], 0);
  assert.ok(profile.entryDaysByHour[18] > 0);
  for (let seq = 1; seq <= 20; seq++) {
    const ordinary = entryEvidence(18, seq),
      unusual = entryEvidence(2, seq);
    assert.deepEqual({ ...ordinary, hour: 2 }, unusual);
    const reference = referenceForEntry(profile, unusual);
    if (seq === 7) {
      assert.equal(reference?.observedDays, 0);
      assert.ok(
        referenceForEntry(profile, ordinary)!.rarity < reference!.rarity,
      );
    } else assert.equal(reference, null);
  }
});
