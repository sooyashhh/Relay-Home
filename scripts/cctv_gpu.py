"""Extra release checks for the offline DirectML + directional M endurance profile."""
import json
from pathlib import Path
import re
import sys


def require(ok, message):
    if not ok:
        raise ValueError(message)


def validate(report, folder, seconds=1800, concurrent=False):
    rows = report['log']

    def events(name):
        return [r for r in rows if r['event'] == name]

    def one(name):
        match, = events(name)
        return match

    require(folder.name == 'run-' + str(int(folder.name[4:])), 'Invalid run folder')
    start, end = one('start'), one('concurrent end')
    require(report['mode'] == 'isolated replay' and report['physical'] is False and
            rows[0] == start and start['public'] is False and start['decoder'] == 'bundled' and
            Path(start['dir']) == folder.resolve() and not any(r['event'].startswith('public ') for r in rows),
            'Expected this offline run with the bundled decoder')
    require(rows[-1] == one('passed') and not events('failed') and
            all(a['ms'] <= b['ms'] for a, b in zip(rows, rows[1:])), 'Incomplete or unordered report')
    require(report['seconds'] == seconds and end['durationMs'] >= seconds*1000, 'Incomplete duration')
    begin = end['ms'] - end['durationMs']
    drop, loss, recovery = [one(n) for n in ('drop', 'loss confirmed', 'automatic recovery')]
    require(begin < drop['ms'] < loss['ms'] < recovery['ms'] < end['ms'] and
            drop['channel'] == 'dim' and end['restored'] > 0 and recovery['afterRestartMs'] > 0,
            'Interruption or recovery missing')
    frames, resources = events('progress'), events('resource')
    require(len(frames) == len(resources) and any(r['delayMs'] == 450 for r in frames), 'Missing samples')
    for samples in (frames, resources):
        ticks = [begin] + [s['ms'] for s in samples] + [end['ms']]
        # Catch a missing pair, including at either boundary of the ten-second schedule.
        require(ticks[1]-begin < 5000 and all(0 <= b-a < 15000 for a, b in zip(ticks, ticks[1:])),
                'Monitoring gap')
    require(all(f['ms'] <= r['ms'] < f['ms']+5000 and r['processes'] >= 3 and r['rssMiB'] > 0
                for f, r in zip(frames, resources)) and any(r['cores'] is not None for r in resources),
            'Missing paired process measurements')
    if concurrent or 'workload' in start or any('encoder' in r for r in resources):
        require(start.get('workload') == 'h264-4' and start.get('alignedPreview') is True,
                'Concurrent run requires a measured encoder and matching frames')
        first, last = one('encoder ready'), one('encoder end')
        require(first['ms'] <= begin and last['ms'] >= end['ms'] and first['frames'] > 0,
                'Encoder did not span monitoring')
        jobs = [r.get('encoder') for r in resources]
        require(all(isinstance(j, dict) and type(j.get('frames')) is int and j['frames'] > 0
                    and isinstance(j.get('cpuMs'), (int, float)) and j['cpuMs'] > 0 for j in jobs),
                'Missing encoder counters')
        require(first['frames'] <= jobs[0]['frames'] and jobs[-1]['frames'] <= last['frames']
                and all(b['frames'] > a['frames'] and b['cpuMs'] > a['cpuMs'] for a,b in zip(jobs,jobs[1:])),
                'Encoder stopped advancing')
        require(jobs[-1]['cpuMs'] - jobs[0]['cpuMs'] >= resources[-1]['ms'] - resources[0]['ms'],
                'Expected at least one competing CPU core on average')
    require(all(len(f['channels']) == 2 for f in frames), 'Expected simultaneous cameras')
    require(all(r['analysis'] is True for r in events('worker delay or failure')), 'Unanswered worker call')
    names = ['entrance', 'dim', 'presence', 'night']
    require(sorted(r['channel'] for r in events('channel')) == sorted(names) and
            sorted(r['channel'] for r in events('ready')) == sorted(names) and
            sorted(r['channel'] for r in events('incidents')) == ['dim', 'entrance'], 'Unexpected channel set')
    require([(r['name'], r['codec_name']) for r in events('fixture')[:2]] ==
            [('entrance', 'h264'), ('dim', 'hevc')], 'Missing codec coverage')

    def gpu(stats):
        n = stats['checks']
        require(n > 0 and stats['failures'] == 0 and
                stats['backends'] == dict(cpu=0, dml=n, directionalM=n), 'Incomplete GPU coverage')

    total = 0
    aligned = start.get('alignedPreview') or any(
        'previewSeq' in channel for f in frames for channel in f['channels'])
    for i, name in enumerate(names):
        final, = [r for r in events('channel') if r['channel'] == name]
        ready, = [r for r in events('ready') if r['channel'] == name]
        require(ready['arm'] == (name != 'night') and ready['ms'] < final['ms'], 'Wrong watch mode')
        gpu(final)
        total += final['checks']
        if i >= 2:
            continue
        previous = (0, 0)
        for f in frames:
            if i and drop['ms'] <= f['ms'] <= recovery['ms']:
                continue
            ch = f['channels'][i]
            require(ch['fresh'] is True and 0 <= ch['ageMs'] < 1500 and
                    ch['seq'] > previous[0] and previous[1] < ch['analyzed'] <= ch['seq'],
                    'Stream stalled outside planned outage')
            if aligned:
                require(ch.get('previewSeq') == ch['analyzed'] and
                        isinstance(ch.get('waitMs'), int) and ch['waitMs'] >= 0 and
                        ch['ageMs'] <= 500, 'Missing, expired or mismatched preview')
            previous = ch['seq'], ch['analyzed']
        before = end['day' if not i else 'dim']
        gpu(before)
        require(before['channel'] == name and ready['ms'] <= begin + 1 and
                final['checks'] >= before['checks'] and
                final['events'][:len(before['events'])] == before['events'], 'Lost channel history')
        links, = [r for r in events('incidents') if r['channel'] == name]
        kinds = [e['kind'] for e in final['events']]
        require([k for k in kinds if k in ('lost', 'recovered')] == ['lost', 'recovered']*i,
                'Unexpected outage history')
        require(end['ms'] <= links['ms'] <= final['ms'] and
                0 < kinds.count('intrusion') == links['linkedEntries'] <= links['linkedEventIds'],
                'Incident totals disagree')
    require(one('loitering observed, directional alarm suppressed')['ms'] > end['ms'], 'No presence control')
    return total


if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[2:] not in ([], ['--concurrent']) or not re.fullmatch(r'run-[0-9]{13}', sys.argv[1]):
        raise SystemExit('Usage: python scripts/cctv_gpu.py run-NUMBER [--concurrent]')
    folder = Path('.relay-cache/crowd')/sys.argv[1]
    data = json.loads((folder/'report.json').read_text(encoding='utf8'))
    count = validate(data, folder, concurrent='--concurrent' in sys.argv)
    for row in data['log']:
        row.pop('dir', None)
    require(data == json.loads((folder/'metrics.json').read_text(encoding='utf8')), 'Different published run')
    print(f'PASS {folder.name} | 30-minute GPU endurance | {count} DirectML + directional M checks')
