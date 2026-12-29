// Prints "places 8634 -> 8650 (+16) · photos 1026 -> 1100 (+74) · summaries 648 -> 700 (+52) · processed 3000/8584"
// comparing two places snapshots (gz). Used by the enrich workflow summary and commit message.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const read = (path) => JSON.parse(gunzipSync(readFileSync(path)).toString('utf8')).places;
const [beforePath, afterPath] = process.argv.slice(2);
const before = read(beforePath);
const after = read(afterPath);
const count = (list, f) => list.filter(f).length;
const photos = [count(before, (p) => p.images.length > 0), count(after, (p) => p.images.length > 0)];
const wiki = [count(before, (p) => p.wikipedia), count(after, (p) => p.wikipedia)];
const withCoords = count(after, (p) => p.latitude !== null);
const done = count(after, (p) => p.latitude !== null && p.geoEnrichedAt);
const sign = (n) => (n >= 0 ? `+${n}` : `${n}`);
console.log(
  `places ${before.length} -> ${after.length} (${sign(after.length - before.length)}) · ` +
    `photos ${photos[0]} -> ${photos[1]} (${sign(photos[1] - photos[0])}) · ` +
    `summaries ${wiki[0]} -> ${wiki[1]} (${sign(wiki[1] - wiki[0])}) · processed ${done}/${withCoords}`,
);
