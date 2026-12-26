import type { ActivityReading } from '@relay/core';
// Synthetic observations for a fictional living-room activity drill. No clinical inference.
export const activityTrials = [
  'distress-signal',
  'scheduled-rest',
  'fall-motion',
  'sit-down',
] as const;
type ActivityTrial = (typeof activityTrials)[number];

export function activityObservation(
  trial: ActivityTrial,
  seq: number,
): ActivityReading {
  const resting = seq >= 6 && seq < 16;
  const transition = seq === 6 || seq === 16;
  return {
    moving: transition || (seq >= 4 && seq < 6),
    posture: !resting
      ? 'Upright'
      : trial === 'fall-motion'
        ? 'Horizontal'
        : 'Seated',
    distress: trial === 'distress-signal' && seq >= 8 && seq < 15,
  };
}

export function activityDecision(prefix: ActivityReading[]) {
  const now = prefix.at(-1);
  if (now?.distress === true) return 'distress';
  // Require the moving transition itself and three subsequent still readings.
  if (prefix.length < 5) return;
  const [before, change, ...after] = prefix.slice(-5);
  if (
    before.posture === 'Upright' &&
    change.posture === 'Horizontal' &&
    change.moving === true &&
    after.every((s) => s.posture === 'Horizontal' && s.moving === false)
  )
    return 'fall';
}
