"""Summarise only completed, isolated CCTV checks. No paths, footage or credentials."""
import json
from pathlib import Path
import sys
from statistics import mean, median

root = Path('.relay-cache/crowd')
if len(sys.argv) != 2 or not sys.argv[1].startswith('run-') or not sys.argv[1][4:].isdigit():
    raise SystemExit('Usage: python scripts/cctv-report.py run-NUMBER')
folder = root/sys.argv[1]
report = json.loads((folder/'report.json').read_text())
rows = report['log']
assert report['mode']=='isolated replay' and report['physical'] is False
assert rows[-1]['event']=='passed', 'No completed suite to summarise'


def events(name):
    return [r for r in rows if r['event']==name]


def one(name):
    result, = events(name)
    return result


def seconds(value):
    return f'{value/1000:.2f} s'


def table(headers):
    return ['| '+' | '.join(headers)+' |','|'+'---|'*len(headers)]


def row(*fields):
    return '| '+' | '.join(str(x) for x in fields)+' |'


end = one('concurrent end')
assert end['durationMs'] >= report['seconds']*1000
samples = events('resource')
frames = events('progress')
start_ms = end['ms'] - end['durationMs']
assert len(frames) == len(samples) >= 5, 'Missing resource checks'
for series in (frames, samples):
    ticks = [start_ms] + [f['ms'] for f in series] + [end['ms']]
    assert all(0 <= b-a < 25000 for a, b in zip(ticks, ticks[1:])), 'Monitoring gap'
assert all(s['rssMiB'] > 0 and s['processes'] >= 3 for s in samples)
assert any(s.get('cores') is not None for s in samples)
drop, recovered = one('drop')['ms'], one('automatic recovery')['ms']
for i in range(2):
    previous = None
    for f in frames:
        ch = f['channels'][i]
        if i == 1 and drop <= f['ms'] <= recovered:
            previous = None
            continue
        assert ch['fresh'], ('Unexpected stale analysis', i, f['ms'])
        if previous:
            assert ch['seq'] > previous['seq'] and ch['analyzed'] > previous['analyzed'], 'No frame progress'
        previous = ch
assert any(f['delayMs']==450 for f in frames)
assert one('drop')['ms'] < one('loss confirmed')['ms'] < one('automatic recovery')['ms']
assert one('loitering observed, directional alarm suppressed')
assert all(r['analysis'] is True for r in events('worker delay or failure')), 'Unanswered worker request'
assert len(events('incidents'))==2
assert [f['name'] for f in events('fixture')]==['entrance','dim','night','presence']
lines = ['# Virtual CCTV test results', '',
         f"Started {report['started']} with two independent replay hubs. Concurrent run lasted {seconds(end['durationMs'])}.",
         'Each hub runs the production Windows camera pipeline and a private test database. No real camera, home LAN, recipient or emergency dispatch was involved.', '',
         '## Media and processing','']
lines += table(['Channel','Codec','Resolution','Input fps','Encoded kb/s','Worker checks','p50 / p95 ms','Multi-box checks','Max boxes'])
for f in events('fixture'):
    stats, = [r for r in events('channel') if r['channel']==f['name']]
    assert stats['failures']==0 and stats['checks']>0
    lines.append(row(f['name'],f['codec_name'],str(f['width'])+' × '+str(f['height']),
                     f['avg_frame_rate'].split('/')[0],round(int(f['bit_rate'])/1000),stats['checks'],
                     str(stats['p50ms'])+' / '+str(stats['p95ms']),stats['groups'],stats['maxPeople']))
if any('backends' in r for r in events('channel')):
    lines += ['', '## Worker model use', '']
    lines += table(['Channel', 'Nano CPU', 'Nano DirectML', 'Directional M'])
    for stats in events('channel'):
        counts = stats['backends']
        assert min(counts['cpu'], counts['dml']) >= 0
        assert counts['cpu'] + counts['dml'] == stats['checks']
        wide = counts.get('directionalM', 0)
        assert 0 <= wide <= counts['dml']
        lines.append(row(stats['channel'], counts['cpu'], counts['dml'], wide))
    lines += ['', 'Directional M runs in addition to Nano. Multi-box and maximum box counts above use Nano.']
lines += ['', 'Bitrates are measured file averages before RTSP transport. Times include worker startup and IPC. Multi-box counts refer to detector output. No manual reference person counts were used for this loop.',
          '', '## Feed failure and alerts','']
for i,channel in enumerate(('entrance','dim')):
    data = end['day' if i==0 else 'dim']
    kinds = [e['kind'] for e in data['events']]
    assert kinds.count('lost')==kinds.count('recovered')==i
    info, = [r for r in events('incidents') if r['channel']==channel]
    assert info['linkedEntries']>=kinds.count('intrusion')
    fps = [r['channels'][i]['decodedFps'] for r in frames if r['channels'][i]['decodedFps'] is not None]
    lines.append(f"- {channel} averaged {mean(fps):.2f} decoded fps across sampled intervals, with {info['linkedEntries']} replay intrusions linked to incidents and {data['tones']} local tone callbacks.")
lines += ['', 'The dim channel received a configured 450 ms one-way TCP delay, then its publisher was stopped. The harness confirmed the fault within '+
          seconds(one('loss confirmed')['withinMs'])+' of shutdown and observed automatic recovery '+
          seconds(one('automatic recovery')['afterRestartMs'])+' after restarting the publisher. The fault check includes a five-second minimum hold.',
          '', 'The separate presence test observed a worker loitering signal while the directional intrusion watch correctly stayed quiet. This is expected on a directional watch. The night excerpt tested preview and inference only.',
          '', '## Resource samples', '']
rss = [s['rssMiB'] for s in samples]
cpu = [s['cores'] for s in samples if s.get('cores') is not None]
window = max(1,len(rss)//5)
lines += [f'Across {len(rss)} samples the combined working set ranged from {min(rss)} to {max(rss)} MiB, starting at {rss[0]} and ending at {rss[-1]} MiB.',
          f'Median working set for the first and last {window} samples was {median(rss[:window]):g} and {median(rss[-window:]):g} MiB respectively.',
          f'Largest interval between progress samples was {seconds(max(b["ms"]-a["ms"] for a,b in zip(frames,frames[1:])))}. Both streams showed fresh analysis at every sample outside the planned interruption. Between-sample stalls may go unseen.',
          f'Average CPU consumption was {mean(cpu):.2f} core equivalents over {len(cpu)} intervals with unchanged process membership.' if cpu else 'No comparable CPU intervals available.',
          'Samples include the local test harness, publishers, MediaMTX, workers and decoders. Excludes the system MongoDB service and other tasks on the PC. Summed working sets may count shared pages more than once.',
          '', '## Boundaries', '',
          'The entry clip loops and the dim feed is a darkened copy. Night video is an independent outdoor recording. Loop counts do not estimate field accuracy. This short stress check does not verify overnight stability or phone delivery. See the separate recorded crossing study for labelled metrics.']
if one('start').get('public'):
    lines += ['', '## Public developer previews', '']
    for event in rows:
        if event['event'] in ('public decoded','public unavailable'):
            lines.append('- '+event['label']+' · '+event['event']+' '+event.get('reason','video confirmed'))
else:
    lines += ['', 'Remote developer streams were disabled during this run.']
(folder/'summary.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
# Strip absolute local working directory and keep only the known metric rows.
for item in rows:
    item.pop('dir',None)
(folder/'metrics.json').write_text(json.dumps(report,indent=2)+'\n')
print('\n'.join(lines))
