"""Unit tests for the read-only explanation of rejected observations."""
from copy import deepcopy
from pathlib import Path
from runpy import run_path
import unittest

diagnose = run_path(str(Path(__file__).with_name('preview-diagnostics.py')))['diagnose']
name = 'run-1234567891234'


def frame(n):
    return dict(seq=n, analyzed=n, previewSeq=n, ageMs=500, fresh=True)


def example():
    events = [dict(event='start', public=False, alignedPreview=True),
              dict(event='drop', channel='dim', ms=100),
              dict(event='automatic recovery', ms=11000)]
    for n in range(1, 5):
        events.extend([dict(event='progress', ms=n*10000, channels=[frame(n), frame(n)]),
                       dict(event='resource', ms=n*10000+100)])
    events.append(dict(event='passed'))
    return dict(mode='isolated replay', physical=False, log=events)


class Diagnostics(unittest.TestCase):
    def test_exclude_only_dim_within_cut(self):
        r = example()
        r['log'][3]['channels'][1]['fresh'] = False
        self.assertEqual(diagnose(name, r), [])
        r['log'][3]['channels'][0]['fresh'] = False
        row, = diagnose(name, r)
        self.assertEqual(row[2], 'entrance')
        self.assertEqual(row[-1], 20000)

    def test_deadline_and_serial_can_fail_independently_of_health(self):
        r = example()
        r['log'][5]['channels'][1]['ageMs'] = 501
        r['log'][7]['channels'][1]['previewSeq'] = 2
        a, b = diagnose(name, r)
        self.assertEqual(a[-2:], ['outside 500 ms', 40000])
        self.assertEqual(b[-2:], ['different serial', 40000])

    def test_stall_at_end_has_no_recovery_timestamp(self):
        r = example()
        r['log'][8]['ms'] = 38000
        r['log'][9].update(ms=46500, channels=deepcopy(r['log'][7]['channels']))
        r['log'][10]['ms'] = 46600
        rows = diagnose(name, r)
        self.assertEqual(len(rows), 2)
        for row in rows:
            self.assertEqual(row[3:5], [16500, 8000])
            self.assertIn('no progress', row[-2])
            self.assertIsNone(row[-1])

    def test_no_unfinished_or_public_reports(self):
        r = example()
        r['log'][0]['public'] = True
        with self.assertRaises(ValueError):
            diagnose(name, r)
        r = example()
        r['log'].pop()
        with self.assertRaises(ValueError):
            diagnose(name, r)


if __name__ == '__main__':
    unittest.main()
