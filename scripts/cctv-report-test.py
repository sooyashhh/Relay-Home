"""Validate the report against captured evidence and deliberate reporting errors."""
from copy import deepcopy
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from cctv_gpu import validate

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

    def test_concurrent_candidate(self):
        saved = json.loads(Path('evidence/entry/concurrent-rc.json').read_text())
        self.assertNotIn('dir', saved['log'][0])
        self.run_data = deepcopy(saved)
        self.rows('start')[0]['dir'] = str(self.out.resolve())
        self.assertEqual(validate(self.run_data, self.out, concurrent=True), 21728)
        self.generate(True)
        self.assertEqual(json.loads((self.out/'metrics.json').read_text()), saved)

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


class GpuChecks(unittest.TestCase):
    def setUp(self):
        self.folder = Path('.relay-cache/crowd/run-1').resolve()
        self.data = json.loads(Path('evidence/entry/review-cctv-metrics.json').read_text())
        self.rows('start')[0]['dir'] = str(self.folder)

    def rows(self, name):
        return [r for r in self.data['log'] if r['event'] == name]

    def reject(self, reason):
        with self.assertRaisesRegex(ValueError, reason):
            validate(self.data, self.folder, 60)

    def test_measured_short_gpu_control(self):
        self.assertEqual(validate(self.data, self.folder, 60), sum(r['checks'] for r in self.rows('channel')))
        with self.assertRaisesRegex(ValueError, 'duration'):
            validate(self.data, self.folder)

    def test_wrong_run(self):
        self.rows('start')[0]['dir'] = str(self.folder.parent/'run-2')
        self.reject('offline run')

    def test_missing_monitoring_pair(self):
        for kind in ('progress', 'resource'):
            self.data['log'].remove(self.rows(kind)[3])
        self.reject('Monitoring gap')

    def test_cpu_fallback_even_with_valid_totals(self):
        counts = self.rows('channel')[-1]['backends']
        counts['cpu'] += 1
        counts['dml'] -= 1
        counts['directionalM'] -= 1
        self.reject('GPU coverage')

    def test_partial_directional_model(self):
        self.rows('concurrent end')[0]['dim']['backends']['directionalM'] -= 1
        self.reject('GPU coverage')

    def test_extra_link(self):
        self.rows('incidents')[0]['linkedEntries'] += 1
        self.reject('Incident totals')

    def test_history_truncated_on_shutdown(self):
        self.rows('channel')[1]['events'].pop(0)
        self.reject('history')

    def add_alignment_fields(self):
        self.rows('start')[0]['alignedPreview'] = True
        for f in self.rows('progress'):
            for c in f['channels']:
                c.update(previewSeq=c['analyzed'], waitMs=0)

    def add_encoder(self):
        self.add_alignment_fields()
        self.rows('start')[0]['workload'] = 'h264-4'
        end = self.rows('concurrent end')[0]
        self.data['log'].insert(1, dict(event='encoder ready', ms=self.rows('start')[0]['ms'], frames=1))
        self.data['log'].insert(self.data['log'].index(end)+1, dict(event='encoder end', ms=end['ms'], frames=999))
        for i, r in enumerate(self.rows('resource')):
            r['encoder'] = dict(frames=i+1, cpuMs=r['ms']*2)

    def test_isolated_cannot_pass_as_concurrent(self):
        with self.assertRaisesRegex(ValueError, 'measured encoder'):
            validate(self.data, self.folder, 60, concurrent=True)

    def test_concurrent_requires_progress_and_load(self):
        self.add_encoder()
        self.assertGreater(validate(self.data, self.folder, 60, concurrent=True), 0)
        self.rows('resource')[1]['encoder']['frames'] = 1
        self.reject('stopped advancing')
        self.rows('resource')[1]['encoder']['frames'] = 2
        for r in self.rows('resource'):
            r['encoder']['cpuMs'] = r['ms'] / 2
        self.reject('one competing CPU core')

    def test_missing_concurrent_sample(self):
        self.add_encoder()
        del self.rows('resource')[2]['encoder']
        self.reject('Missing encoder counters')

    def test_missing_aligned_preview(self):
        self.rows('start')[0]['alignedPreview'] = True
        self.reject('preview')

    def test_preview_must_use_matching_pixels(self):
        self.add_alignment_fields()
        self.rows('progress')[0]['channels'][0]['previewSeq'] += 1
        self.reject('preview')

    def test_expired_preview_even_with_fresh_flag(self):
        self.add_alignment_fields()
        self.rows('progress')[0]['channels'][0]['ageMs'] = 501
        self.reject('preview')

    def test_false_fresh_frame(self):
        self.rows('progress')[-1]['channels'][0]['ageMs'] = 1600
        self.reject('stalled')


if __name__=='__main__':
    unittest.main()
