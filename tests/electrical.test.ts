import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculation,
  measureCircuit,
  electricalDecision,
} from '../packages/core/src/electrical';
import { powerObservation } from '../apps/server/src/power';
import { begin, advance } from '../apps/server/src/simulation';
test('resistive branches add to the worked example and distinguish unknown telemetry from no supply', () => {
  const c = measureCircuit(230, 0, false);
  assert.equal(c.currentA, 5);
  assert.equal(c.powerW, 1150);
  assert.equal(calculation(c), '230 V × 5 A × 1 ≈ 1,150 W');
  for (const v of [0, 199, 230, 253, 267]) {
    const c = measureCircuit(v, 1840, false);
    assert.ok(
      Math.abs(c.powerW! - c.branches.reduce((a, b) => a + b.powerW!, 0)) <
        1e-8,
    );
    if (v === 0)
      assert.ok(c.branches.every((b) => b.currentA === 0 && b.powerW === 0));
  }
  const unknown = measureCircuit(null, 0, null);
  assert.equal(unknown.powerW, null);
  assert.ok(
    unknown.branches.every((b) => b.currentA === null && b.powerW === null),
  );
  assert.match(calculation(unknown), /unknown/);
});
for (const [drill, normal, event] of [
  ['voltage-swing', 'stable-voltage', 'fluctuation'],
  ['sustained-load', 'brief-load', 'overload'],
  ['short-circuit', 'scheduled-outage', 'fault'],
] as const) {
  test(
    drill +
      ' and ' +
      normal +
      ' have the same background but distinct observed outcomes',
    () => {
      for (const trial of [drill, normal]) {
        const run = begin(trial, 24);
        for (let i = 0; i < 20; i++) advance(run, 'fixed');
        assert.equal(run.snapshot.incidents.length, trial === drill ? 1 : 0);
        if (trial === drill) {
          assert.equal(run.snapshot.incidents[0].kind, event);
          assert.ok(run.snapshot.incidents[0].recoveredSeq);
        }
      }
      const a = Array.from({ length: 20 }, (_, i) =>
        powerObservation(drill, i + 1, 0.5),
      );
      const b = Array.from({ length: 20 }, (_, i) =>
        powerObservation(normal, i + 1, 0.5),
      );
      assert.deepEqual(a.slice(0, 5), b.slice(0, 5));
      assert.equal(
        a.map((_, i) => electricalDecision(a.slice(0, i + 1))).find(Boolean),
        event,
      );
      assert.ok(b.every((_, i) => !electricalDecision(b.slice(0, i + 1))));
      assert.equal(electricalDecision(a), undefined);
      assert.equal(
        electricalDecision([
          a[9],
          measureCircuit(null, 0, null),
          measureCircuit(null, 0, null),
        ]),
        undefined,
      );
    },
  );
}
