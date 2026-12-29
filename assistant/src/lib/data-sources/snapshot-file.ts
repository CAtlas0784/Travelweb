/**
 * Reads src/data/<name> (gzipped JSON). Node built-ins are looked up at call
 * time instead of imported, so the stores that use this can also run in the
 * browser, where the GitHub Pages build hands them the data (lib/browser-data).
 */
export function readSnapshotFile<T>(name: string): T {
  const fs = globalThis.process?.getBuiltinModule?.('node:fs');
  const zlib = globalThis.process?.getBuiltinModule?.('node:zlib');
  if (!fs || !zlib) throw new Error(`Data not loaded yet: ${name}`);
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(`${process.cwd()}/src/data/${name}`)).toString('utf8')) as T;
}
