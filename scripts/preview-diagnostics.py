"""Explain failed endurance observations without issuing or replacing a test verdict.

Only publish timing, status and serial counters. Older reports did not record the
presented serial separately. They cannot prove alignment retroactively.
"""
import csv
import json
from pathlib import Path
import re
import sys

columns = ('run', 'sample_ms', 'channel', 'progress_interval_ms', 'previous_sampler_ms',
           'sequence', 'analysis', 'preview', 'healthy', 'age_ms', 'flags', 'next_good_ms')


def diagnose(name, report):
    if not re.fullmatch('run-[0-9]{13}', name) or report['mode'] != 'isolated replay' or report['physical'] is not False:
        raise ValueError('Expected an isolated run identifier')
    def events(kind):
        return [r for r in report['log'] if r['event'] == kind]

    start, = events('start')
    drop, = events('drop')
    recovery, = events('automatic recovery')
    if start['public'] or drop['channel'] != 'dim' or not drop['ms'] < recovery['ms']:
        raise ValueError('Expected a local dim-channel interruption')
    samples, resources = events('progress'), events('resource')
    if len(samples) != len(resources) or not samples or report['log'][-1]['event'] not in ('passed', 'failed'):
        raise ValueError('Unfinished observation sequence')
    aligned = bool(start.get('alignedPreview'))
    findings = []
    for i, channel in enumerate(['entrance', 'dim']):
        previous = None
        unresolved = []
        for j, sample in enumerate(samples):
            t = sample['ms']
            if i and drop['ms'] <= t <= recovery['ms']:
                previous = None
                continue
            frame = sample['channels'][i]
            seq, analysis = frame['seq'], frame['analyzed']
            age, fresh = frame['ageMs'], frame['fresh']
            preview = frame.get('previewSeq')
            gap = t - samples[j-1]['ms'] if j else None
            sampler = resources[j-1]['ms'] - samples[j-1]['ms'] if j else None
            flags = []
            if gap is not None and gap >= 15000:
                flags.append('monitoring gap')
            if sampler is not None and sampler >= 5000:
                flags.append('late resource sample')
            if not fresh:
                flags.append('unavailable')
            if age is None or not 0 <= age <= 500:
                flags.append('outside 500 ms')
            if aligned and preview != analysis:
                flags.append('different serial')
            if previous and (seq <= previous[0] or analysis <= previous[1]):
                flags.append('no progress')
            previous = seq, analysis
            if flags:
                if any(type(v) is not int for v in (seq, analysis, t)) or any(
                        v is not None and type(v) is not int for v in (age, preview, gap, sampler)) or type(fresh) is not bool:
                    raise ValueError('Expected numeric counters and health only')
                finding = [name, t, channel, gap, sampler, seq, analysis, preview, int(fresh), age, ' + '.join(flags), None]
                findings.append(finding)
                unresolved.append(finding)
            else:
                for row in unresolved:
                    row[-1] = t
                unresolved.clear()
    return sorted(findings, key=lambda r: (r[1], r[2]))


if __name__ == '__main__':
    runs = sys.argv[1:]
    if not runs or not all(re.fullmatch('run-[0-9]{13}', name) for name in runs):
        raise SystemExit('Usage: python scripts/preview-diagnostics.py run-NUMBER [run-NUMBER ...]')
    rows = []
    for name in runs:
        data = json.loads((Path('.relay-cache/crowd') / name / 'report.json').read_text(encoding='utf8'))
        rows.extend(diagnose(name, data))
    writer = csv.writer(sys.stdout, lineterminator='\n')
    writer.writerow(columns)
    writer.writerows(rows)
