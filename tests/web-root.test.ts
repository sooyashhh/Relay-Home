import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { testService } from '../scripts/test-service';

test('both portals load from a hidden parent while hidden web files stay private', async () => {
  const previous = process.cwd();
  const folder = await mkdtemp(join(tmpdir(), '.relay-rehearsal-'));
  const web = join(folder, 'apps', 'web', 'dist');
  try {
    await mkdir(web, { recursive: true });
    await writeFile(join(web, 'index.html'), '<title>Relay Home</title>');
    await writeFile(join(web, '.hidden'), 'private fixture');
    process.chdir(folder);
    const host = await testService();
    try {
      for (const route of ['/', '/examiner']) {
        const response = await fetch(host.url + route);
        assert.equal(response.status, 200, route);
        assert.equal(await response.text(), '<title>Relay Home</title>');
      }
      assert.equal((await fetch(host.url + '/.hidden')).status, 404);
      assert.equal((await fetch(host.url + '/api/snapshot')).status, 401);
    } finally {
      await host.close();
    }
  } finally {
    process.chdir(previous);
    await rm(folder, { recursive: true, force: true });
  }
});
