import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Files-only listing never collects/imports tests, including private effectful harnesses.
// Keep this native Node gate separate from the jsdom test suite.
const root = fileURLToPath(new URL('../', import.meta.url));
const result = spawnSync('npm', ['exec', '--no', '--', 'vitest', 'list', '--filesOnly', '--json'], {
  cwd: root, encoding: 'utf8', timeout: 30_000,
});
assert.ifError(result.error);
assert.equal(result.status, 0, `Files-only discovery failed: ${result.stderr}`);
const files = JSON.parse(result.stdout).map(({ file }) => path.relative(root, file).split(path.sep).join('/'));
assert(files.includes('src/__tests__/unit/stores/SettingsStore.test.ts'), 'Settings test healthy control');
assert(files.includes('src/__tests__/integration/pages/dashboardBootstrap.test.tsx'), 'Route test healthy control');
console.log('Healthy control: ordinary unit and integration tests discovered');
assert.deepEqual(files.filter((file) => file.startsWith('.local/')), [],
  'Private .local harnesses must not enter ordinary test discovery');
console.log(`PASS: ${files.length} test files discovered without private .local harnesses`);
