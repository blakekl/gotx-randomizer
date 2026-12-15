import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectAsset } from './distribution-assets.mjs';

test('rejects loader text in assets without a recognized text extension', () => {
  assert.notEqual(inspectAsset('assets/disguised.bin', Buffer.from('WebAssembly.instantiate(bytes)')).length, 0);
});

test('rejects WASM assets even with disguised names', () => {
  assert.deepEqual(inspectAsset('assets/engine.wasm', Buffer.from('synthetic')), ['assets/engine.wasm: WASM extension']);
  assert.deepEqual(inspectAsset('assets/engine.bin', Buffer.from([0, 97, 115, 109, 1, 0, 0, 0])), ['assets/engine.bin: WASM magic bytes']);
});

test('rejects SQL.js and WebAssembly loaders in emitted assets', () => {
  for (const text of ['initSqlJs({locateFile: file => file})', 'fetch("https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/sql-wasm.wasm")', 'WebAssembly.instantiate(bytes)', 'fetch("/engine.wasm")']) {
    assert.notEqual(inspectAsset('assets/app.js', Buffer.from(text)).length, 0, text);
  }
});

test('allows ordinary HTML, JavaScript and image assets', () => {
  for (const [name, text] of [['index.html', '<script src="/assets/app.js"></script>'], ['assets/app.js', 'const answer = 42;'], ['assets/logo.png', 'synthetic image']]) {
    assert.deepEqual(inspectAsset(name, Buffer.from(text)), []);
  }
});

test('rejects snapshots including disguised and encoded bytes', () => {
  for (const [name, text] of [['assets/recovery.sqlite', ''], ['assets/hidden.bin', 'SQLite format 3\0'], ['assets/app.js', 'fetch("/recovery.db")'], ['assets/app.js', 'U1FMaXRlIGZvcm1hdCAz']]) {
    assert.notEqual(inspectAsset(name, Buffer.from(text)).length, 0, name);
  }
});
