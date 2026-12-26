import React, { useState } from 'react';

const methods = {
  fixed: 'Fixed clock rule',
  personalized: 'Household model',
  withoutRoutine: 'Without routine features',
};
type Method = keyof typeof methods;
const cells = {
  tp: 'True positives',
  fn: 'Misses',
  fp: 'False alerts',
  tn: 'True negatives',
};
type Cell = keyof typeof cells;
type Metrics = Record<Cell, number> &
  Record<'accuracy' | 'precision' | 'recall' | 'f1', number | null>;
interface Case {
  id: string;
  hour: number;
  label: number;
  days: number;
  occupancyDays: number;
  predictions: Record<Method, number>;
  readings: [number, boolean, number, boolean][];
}
export interface BenchmarkData {
  results: {
    version: string;
    eligible: number;
    excluded: number;
    excludedPositives: number;
    positive: number;
    subjects: { test: number };
    windows: { test: number };
    metrics: Record<Method, Metrics>;
  };
  cases: Case[];
}
function percentage(x: number | null) {
  return x == null ? 'Unavailable' : (100 * x).toFixed(1) + '%';
}
function classify(c: Case, key: Method): Cell {
  return c.label
    ? c.predictions[key]
      ? 'tp'
      : 'fn'
    : c.predictions[key]
      ? 'fp'
      : 'tn';
}
export function Benchmark({ data }: { data: BenchmarkData }) {
  const [group, setGroup] = useState<{ method: Method; cell: Cell } | null>(
    null,
  );
  const [index, setIndex] = useState(0);
  const { results: r, cases } = data;
  const matching = group
    ? cases.filter((c) => classify(c, group.method) === group.cell)
    : [];
  const selected = matching[index];
  return (
    <section className="benchmark">
      <span className="eyebrow">Engineering · {r.version}</span>
      <h2>Synthetic entry trials</h2>
      <p>
        One decision per 20-observation window. {r.subjects.test} unseen
        households supplied {r.windows.test} trials. All methods could score{' '}
        {r.eligible}, including {r.positive} unusual returns. Missing
        observations excluded {r.excluded} trials, including{' '}
        {r.excludedPositives} unusual returns.
      </p>
      <p>
        The clock rule flags entries between 22:00 and 05:59. Both logistic
        models used validation F1 to choose their cutoff. These results cover
        synthetic timing only.
      </p>
      <div className="metric-table">
        <table>
          <caption>Choose a count to inspect the underlying trials.</caption>
          <thead>
            <tr>
              <th scope="col">Detector</th>
              {Object.values(cells).map((label) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
              {['Accuracy', 'Precision', 'Recall', 'F1'].map((s) => (
                <th scope="col" key={s}>
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(methods) as Method[]).map((method) => {
              const m = r.metrics[method];
              return (
                <tr key={method}>
                  <th scope="row">{methods[method]}</th>
                  {(Object.keys(cells) as Cell[]).map((cell) => (
                    <td key={cell}>
                      <button
                        disabled={!m[cell]}
                        aria-label={
                          methods[method] +
                          ' · ' +
                          cells[cell] +
                          ' · ' +
                          m[cell]
                        }
                        aria-pressed={
                          group?.method === method && group.cell === cell
                        }
                        onClick={() => {
                          setIndex(0);
                          setGroup({ method, cell });
                        }}
                      >
                        {m[cell]}
                      </button>
                    </td>
                  ))}
                  {[m.accuracy, m.precision, m.recall, m.f1].map((n, i) => (
                    <td key={i}>{percentage(n)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {r.metrics.withoutRoutine.fp + r.metrics.withoutRoutine.tp ===
        r.eligible && (
        <p>
          Without the two routine features, the selected cutoff flagged every
          eligible trial. This produced {r.metrics.withoutRoutine.fp} false
          alerts.
        </p>
      )}
      {group && selected && (
        <div className="entry">
          <b>
            {methods[group.method]} · {cells[group.cell]}
          </b>
          <label>
            {' '}
            Held-out trial{' '}
            <select
              aria-label="Held-out trial"
              value={index}
              onChange={(e) => setIndex(Number(e.target.value))}
            >
              {matching.map((c, i) => (
                <option key={c.id} value={i}>
                  {c.id}
                </option>
              ))}
            </select>
          </label>
          <p>
            Recorded label · {selected.label ? 'Unusual' : 'Ordinary'} ·
            Detector ·{' '}
            {selected.predictions[group.method] ? 'Review' : 'Ordinary'}
          </p>
          <p>
            Entries at {String(selected.hour).padStart(2, '0')}:00–
            {String(selected.hour).padStart(2, '0')}:59 occurred on{' '}
            {selected.days} of 28 earlier days. The living room was occupied at
            the half hour on {selected.occupancyDays} days.
          </p>
          <p>
            {selected.readings.map(([seq, open, count, enter]) => (
              <span key={seq} className="reading">
                {seq} · {open ? 'Open' : 'Closed'} · {count} home
                {enter ? ' · Entry' : ''}
              </span>
            ))}
          </p>
        </div>
      )}
    </section>
  );
}
