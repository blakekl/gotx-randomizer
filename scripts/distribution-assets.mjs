// Inspect every emitted asset, including files unreachable from the entry route.
export function inspectAsset(filename, bytes) {
  const violations = [];
  if (/\.wasm$/i.test(filename)) violations.push(`${filename}: WASM extension`);
  if (bytes.subarray(0, 4).equals(Buffer.from([0, 97, 115, 109]))) violations.push(`${filename}: WASM magic bytes`);
  if (/\.(?:sqlite3?|db)(?:$|[?#])/i.test(filename)) violations.push(`${filename}: snapshot extension`);
  if (bytes.includes(Buffer.from('SQLite format 3\0'))) violations.push(`${filename}: SQLite magic bytes`);
  {
    const text = bytes.toString('utf8');
    if (/sql[.-]?(?:wasm|js)|initSqlJs|WebAssembly|\.wasm\b/i.test(text)) violations.push(`${filename}: SQLite/WASM loader or reference`);
    if (/\.(?:sqlite3?|db)(?=[?#"'`\s)\\]|$)/i.test(text)) violations.push(`${filename}: snapshot URL/reference`);
    if (/U1FMaXRlIGZvcm1hdCAz|SQLite(?:%20| )format(?:%20| )3(?:%00|\\0|\\x00)/i.test(text)) {
      violations.push(`${filename}: encoded SQLite header`);
    }
  }
  return violations;
}
