// Single-phase RMS, 50 Hz. All loads are ideal resistors rated at 230 V, PF = 1.
export const branchLoads = [
  { room: 'living', name: 'Living lamps', ratedW: 115 },
  { room: 'kitchen', name: 'Kitchen hotplate', ratedW: 920 },
  { room: 'bed-west', name: 'Bedroom lamps', ratedW: 115 },
] as const;
type Branch = (typeof branchLoads)[number];
export interface Circuit {
  voltageV: number | null;
  currentA: number | null;
  powerW: number | null;
  fault: boolean | null;
  branches: {
    room: Branch['room'];
    currentA: number | null;
    powerW: number | null;
    ratedW: number;
  }[];
}
export function activePower(
  voltage: number | null,
  current: number | null,
  pf = 1,
) {
  if (voltage === null) return null;
  if (voltage === 0) return 0;
  if (current === null) return null;
  return voltage * current * pf;
}
export function measureCircuit(
  voltageV: number | null,
  extraKitchenW: number,
  fault: boolean | null,
): Circuit {
  const branches = branchLoads.map((load) => {
    const ratedW = load.ratedW + (load.room === 'kitchen' ? extraKitchenW : 0);
    const currentA =
      voltageV === null ? null : (voltageV * ratedW) / (230 * 230);
    return {
      room: load.room,
      ratedW,
      currentA,
      powerW: activePower(voltageV, currentA),
    };
  });
  // All branches are in phase, so RMS currents may be added directly.
  const currentA =
    voltageV === null
      ? null
      : branches.reduce((sum, b) => sum + b.currentA!, 0);
  return {
    voltageV,
    currentA,
    powerW: activePower(voltageV, currentA),
    fault,
    branches,
  };
}
export type ElectricalEvent = 'fluctuation' | 'overload' | 'fault';
export function electricalDecision(
  history: Circuit[],
): ElectricalEvent | undefined {
  const now = history.at(-1);
  if (now?.voltageV === 0 && now.fault === true) return 'fault';
  if (history.length < 3) return;
  const last = history.slice(-3);
  if (
    last.every(
      (c) =>
        c.voltageV !== null &&
        c.voltageV > 0 &&
        (c.voltageV < 207 || c.voltageV > 253),
    )
  )
    return 'fluctuation';
  const heavy = last.map((c) => c.branches.find((b) => b.room === 'kitchen'));
  if (
    heavy.every(
      (b) =>
        b?.currentA != null &&
        b.currentA > 10 &&
        b.powerW != null &&
        b.powerW > 2300,
    )
  )
    return 'overload';
}
export function watts(w: number | null) {
  return w === null ? 'Unknown' : Math.round(w).toLocaleString('en-US') + ' W';
}
export function calculation(c: Circuit) {
  if (c.voltageV === null || c.currentA === null || c.powerW === null)
    return 'Missing telemetry · active power unknown';
  if (c.voltageV === 0) return 'No supply · 0 V · 0 A · 0 W';
  return (
    c.voltageV +
    ' V × ' +
    Number(c.currentA.toFixed(3)) +
    ' A × 1 ≈ ' +
    watts(c.powerW)
  );
}

export const panel = { x: 0.36, z: 4.45 };
export const endpoints = {
  'bed-west': { x: 1.9, z: 1.65 },
  living: { x: 2.36, z: 5.74 },
  kitchen: { x: 6.98, z: 6.76 },
};
export function flowRate(powerW: number | null) {
  return powerW === null || powerW <= 0
    ? 0
    : Math.min(1, Math.sqrt(powerW / 3680));
}
export function panelStatus(c: Circuit) {
  return c.voltageV == null
    ? 'Supply unknown'
    : c.voltageV === 0
      ? 'No supply'
      : c.voltageV + ' V RMS';
}
export function circuitSummary(c: Circuit) {
  return (
    panelStatus(c) +
    ' · ' +
    (c.currentA == null ? 'Current unknown' : c.currentA.toFixed(2) + ' A') +
    ' · ' +
    watts(c.powerW)
  );
}
