"""Extract only counts and timings from local CPU stress logs. No raw messages or paths."""
import csv
import re
import sys
from pathlib import Path

folder = Path('.relay-cache/review')
runs = [
    ('baseline', 'native', 'extended-before30'),
    ('first alignment', 'native', 'extended-single30'),
    ('arrival only', 'native', 'native-29dec'),
    ('revised', 'native', 'native-final-29dec'),
    ('baseline', '200 ms floor', 'slow-before30'),
    ('first alignment', '200 ms floor', 'slow-single30'),
    ('revised', '200 ms floor', 'delayed-29dec'),
]
writer = csv.writer(sys.stdout, lineterminator='\n')
writer.writerow('version,condition,passed,aligned,observation_ms,first_50_ms,tentative,rendered,phone_calls,entry_events,cpu_s,wall_ms,peak_MiB'.split(','))
for version, condition, filename in runs:
    text = (folder / (filename+'.log')).read_text(encoding='utf8')
    def values(pattern):
        rows = re.findall(pattern, text)
        if len(rows) != 1:
            raise ValueError((filename, pattern, len(rows)))
        return rows[0]
    first, duration = values(r'Night read timing .*first50: (\d+), elapsed: (\d+)')
    count, hints, rendered = values(r'preview samples .*observations: (\d+), peak: \d+, hints: (\d+), rendered: (\w+)')
    calls = values(r'HTTPS unarmed preview.*base: (\d+)')
    events = values(r'full-height PersonPath22 63 via HTTPS (\d+) entry events')
    cpu, wall, peak = values(r'Sampled tree CPU seconds ([.\d]+) wall ms (\d+) peak MiB (\d+)')
    passed = 'PASS concurrent night monitoring' in text
    if not passed and 'A replay failed' not in text:
        raise ValueError('Missing outcome')
    writer.writerow([version, condition, int(passed), count, duration, first if int(first) else '',
                     hints, rendered, calls, events, cpu, wall, peak])
