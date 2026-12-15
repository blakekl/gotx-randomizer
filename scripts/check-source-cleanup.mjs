import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

// Structural regression gate, not a claim of behavioral RED for dead-code removal.
const forbidden = ['sql.js', 'better-sqlite3', '@types/sql.js', '@types/better-sqlite3', 'vite-plugin-node-polyfills'];
const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
for (const name of forbidden) {
  assert(!manifest.dependencies?.[name] && !manifest.devDependencies?.[name], `Obsolete dependency: ${name}`);
  assert(!lock.packages[`node_modules/${name}`], `Obsolete lock entry: ${name}`);
}
assert(!manifest.scripts.updb, 'Snapshot generation is not a frontend command');
for (const filename of ['src/data/Queries.ts', 'src/data/initDbClient.ts', 'src/data/index.ts', 'src/stores/DbStore.ts', 'scripts/parseSqlDump.cts']) {
  await assert.rejects(access(filename), { code: 'ENOENT' });
}
let inspected = 0;
async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = `${directory}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!['__tests__', 'test-utils'].includes(entry.name)) await visit(filename);
    } else if (/\.(?:ts|tsx)$/.test(filename)) {
      const source = await readFile(filename, 'utf8');
      assert(!/sql\.js|initSqlJs|initDbClient|DbStore|dbStore|\.sqlite(?:\?|['"])|WebAssembly/.test(source), `Legacy runtime seam: ${filename}`);
      inspected++;
    }
  }
}
await visit('src');
for (const filename of ['vite.config.ts', 'vitest.config.ts']) {
  assert(!/nodePolyfills|assetsInclude/.test(await readFile(filename, 'utf8')), `Obsolete config: ${filename}`);
}

// Optional comparison against the reviewed baseline: package placement can change
// when orphan polyfills are removed, but no new version/integrity may appear.
if (process.argv[2]) {
  const result = spawnSync('git', ['show', `${process.argv[2]}:package-lock.json`], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const baseline = JSON.parse(result.stdout);
  const coordinates = (packages) => new Set(Object.entries(packages).filter(([name]) => name).map(([name, pkg]) =>
    JSON.stringify([name.split('node_modules/').at(-1), pkg.version, pkg.integrity])));
  const before = coordinates(baseline.packages);
  for (const coordinate of coordinates(lock.packages)) assert(before.has(coordinate), `New package coordinate: ${coordinate}`);
  console.log('PASS: retained dependency versions/integrities match baseline (hoisting allowed)');
}
console.log(`PASS: ${inspected} production source files and package/config seams are SQLite-free`);
