import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdir, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Run separately from jsdom/Vitest: this exercises the ordinary production build.
const root = fileURLToPath(new URL('../', import.meta.url));
const output = process.argv[2] ?? '.local/packaging-correction/dist';
assert.match(output, /^\.local\/packaging-correction\/(?:dist|[a-z]+-dist)$/,
  'Use an isolated packaging-correction output directory');
assert.equal(await realpath(process.cwd()), await realpath(root), 'Run from the repository root');
const build = spawnSync('npm', ['run', 'build', '--', '--outDir', output], {
  cwd: root, stdio: 'inherit', timeout: 180_000,
});
assert.ifError(build.error);
assert.equal(build.status, 0, 'Ordinary production build must succeed');

const files = [];
async function visit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    assert(!entry.isSymbolicLink(), 'Distribution must not contain symlinks');
    if (entry.isDirectory()) await visit(filename);
    else files.push(filename);
  }
}
await visit(path.resolve(root, output));
assert(files.some((filename) => filename.endsWith('/index.html')), 'HTML healthy control');
assert(files.some((filename) => filename.endsWith('.js')), 'JavaScript healthy control');
console.log('Healthy control: ordinary HTML and JavaScript assets produced');
const violations = [];
for (const filename of files) {
  const bytes = await readFile(filename);
  const relative = path.relative(path.resolve(root, output), filename);
  // Inspect all output, not just assets reachable from the initial route.
  if (/\.(?:sqlite3?|db)(?:$|[?#])/i.test(relative)) violations.push(`${relative}: snapshot extension`);
  if (bytes.includes(Buffer.from('SQLite format 3\0'))) violations.push(`${relative}: SQLite magic bytes`);
  if (/\.(?:html|js|css|json|map|svg|txt)$/i.test(filename)) {
    const text = bytes.toString('utf8');
    if (/\.(?:sqlite3?|db)(?=[?#"'`\s)\\]|$)/i.test(text)) violations.push(`${relative}: snapshot URL/reference`);
    // SQLite's header also identifies inline base64 or percent-encoded snapshots.
    if (/U1FMaXRlIGZvcm1hdCAz|SQLite(?:%20| )format(?:%20| )3(?:%00|\\0|\\x00)/i.test(text)) {
      violations.push(`${relative}: encoded SQLite header`);
    }
  }
}
assert.deepEqual(violations, [], 'Distribution must not publish SQLite snapshots or references');
console.log(`PASS: ${files.length} production files checked; no SQLite snapshots or references`);
