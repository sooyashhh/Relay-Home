import React, { useEffect, useState } from 'react';
import {
  drillTitle,
  latestEntry,
  type Snapshot,
  type Delivery,
} from '@relay/core';

export function Trace({
  run,
  index,
  token,
  online,
}: {
  run: Snapshot;
  index: number;
  token: string;
  online: boolean;
}) {
  const sample = run.samples[index];
  const incident = run.incidents
    .filter((i) => i.detectedSeq <= (sample?.seq ?? 0))
    .at(-1);
  const entry = latestEntry(run.samples, index);
  const [rows, setRows] = useState<Delivery[]>([]);
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    setRows([]);
    setFailed(false);
    if (!online || !incident) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/traces/' + run.runId, {
          headers: { Authorization: 'Bearer ' + token },
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data: Delivery[] = await response.json();
        if (!controller.signal.aborted)
          setRows(data.filter((r) => r.incidentId === incident?.id));
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    const later = setTimeout(load, 1500);
    return () => {
      controller.abort();
      clearTimeout(later);
    };
  }, [token, online, run.runId, incident?.id, revision]);
  const receipts = rows.filter(
    (r) => r.incidentId === incident?.id && r.runId === run.runId,
  );
  const first = receipts[0];
  const stages = [
    [
      'Simulation',
      sample ? sample.simMs / 1000 + ' s · Observation ' + sample.seq : null,
    ],
    [
      'Server receipt',
      sample ? sample.receivedAt.slice(11, 23) + ' UTC' : null,
    ],
    [
      'Clock rule',
      entry?.fixedReview == null
        ? null
        : entry.fixedReview
          ? 'Review'
          : 'Ordinary',
    ],
    [
      'Entry model',
      entry?.model
        ? entry.model.version + ' · ' + entry.model.score.toFixed(3)
        : null,
    ],
    [
      'Incident rule',
      incident ? drillTitle(incident) + ' · #' + incident.detectedSeq : null,
    ],
    ['MongoDB', first ? 'Saved before dispatch' : null],
    ['Dispatch', first ? first.dispatchedAt.slice(11, 23) + ' UTC' : null],
    [
      'Client receipt',
      first
        ? receipts.filter((r) => r.roundTripMs != null).length +
          ' / ' +
          receipts.length +
          ' acknowledged'
        : null,
    ],
  ];
  return (
    <section className="benchmark trace">
      <span className="eyebrow">Engineering · Recorded stages</span>
      <h2>Observation path</h2>
      <code>{run.runId}</code>
      <ol>
        {stages.map(([name, value]) => (
          <li key={name} className={value ? 'seen' : ''}>
            <b>{name}</b>
            {value ?? 'No record'}
          </li>
        ))}
      </ol>
      <p>
        Entry classification and hazard rules run independently. Move the
        observation cursor to inspect earlier evidence.
      </p>
      {incident && (
        <>
          <code>{incident.id}</code>
          {first && (
            <p>
              First change #{first.firstChangeSeq} · Detection #
              {first.detectedSeq} · Simulated delay{' '}
              {first.detectionDelayMs / 1000} s
            </p>
          )}
          {incident.contacts?.map((c) => (
            <p key={c.id}>
              Drill · {c.channel} · {c.state} at {c.seq - 1} s
            </p>
          ))}
          {!online || failed ? (
            <p>Delivery records unavailable</p>
          ) : (
            <>
              {receipts.map((row) => (
                <p key={row.id}>
                  {row.display} ·{' '}
                  {row.intervalMs !== 1000
                    ? 'Accelerated run · timing excluded'
                    : row.roundTripMs == null
                      ? 'No acknowledgement'
                      : row.roundTripMs.toFixed(1) + ' ms render round trip'}
                </p>
              ))}
              <small>
                Measured on the server from dispatch to the foreground client’s
                returned acknowledgement. This includes network and rendering
                time.
              </small>
              <p>
                <button onClick={() => refresh(revision + 1)}>
                  Refresh receipts
                </button>
              </p>
            </>
          )}
        </>
      )}
    </section>
  );
}
