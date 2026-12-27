"""Validate the report against captured evidence and deliberate reporting errors."""
from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

script = Path('scripts/cctv-report.py').resolve()
reference = json.loads(Path('evidence/entry/cctv-metrics.json').read_text())


class ReportChecks(unittest.TestCase):
    def setUp(self):
        sandbox = TemporaryDirectory()
        self.addCleanup(sandbox.cleanup)
        self.root = Path(sandbox.name)
        self.out = self.root/'.relay-cache/crowd/run-1'
        self.out.mkdir(parents=True)
        self.run_data = deepcopy(reference)

    def rows(self, name):
        return [r for r in self.run_data['log'] if r['event']==name]

    def generate(self, success=False):
        (self.out/'report.json').write_text(json.dumps(self.run_data))
        result = subprocess.run([sys.executable, str(script), 'run-1'], cwd=self.root,
                                capture_output=True, timeout=15)
        self.assertEqual(result.returncode==0, success, result.stderr[:400])
        for name in ['summary.md','metrics.json']:
            self.assertEqual((self.out/name).exists(), success)
        if not success:
            self.assertIn(b'AssertionError',result.stderr)

    def test_saved_measurements(self):
        self.rows('start')[0]['dir'] = 'local-private-work-dir'
        self.generate(True)
        self.assertEqual(json.loads((self.out/'metrics.json').read_text()), reference)

    def test_missing_sample(self):
        self.run_data['log'].remove(self.rows('resource')[4])
        self.generate()

    def test_unanswered_worker_after_channel_totals(self):
        self.run_data['log'].insert(-1, dict(event='worker delay or failure', analysis=False))
        self.generate()

    def test_missing_backend_sample(self):
        for channel in self.rows('channel'):
            channel['backends'] = dict(cpu=channel['checks'], dml=0)
        self.rows('channel')[0]['backends']['cpu'] -= 1
        self.generate()

    def test_wide_requires_directml(self):
        for channel in self.rows('channel'):
            channel['backends'] = dict(cpu=channel['checks'], dml=0, directionalM=1)
        self.generate()

    def test_stale_outside_interruption(self):
        self.rows('progress')[-1]['channels'][1]['fresh'] = False
        self.generate()

    def test_stalled_worker(self):
        samples = self.rows('progress')
        samples[-1]['channels'][0]['analyzed'] = samples[-2]['channels'][0]['analyzed']
        self.generate()

    def test_lost_incident_link(self):
        self.rows('incidents')[0]['linkedEntries'] -= 1
        self.generate()

    def test_failed_run(self):
        self.run_data['log'][-1]['event'] = 'failed'
        self.generate()

    def test_missing_cpu(self):
        for row in self.rows('resource'):
            row['cores'] = None
        self.generate()


if __name__=='__main__':
    unittest.main()
