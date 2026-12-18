import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITY_BBOX, ZOOM, TILE_URL, lonToTileX, latToTileY } from './city-config.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cacheDir = path.join(root, 'tools', 'cache', 'tiles');
mkdirSync(cacheDir, { recursive: true });

const ranges = {};
const jobs = [];
for (const [id, b] of Object.entries(CITY_BBOX)) {
  const x0 = lonToTileX(b.west, ZOOM), x1 = lonToTileX(b.east, ZOOM);
  const y0 = latToTileY(b.north, ZOOM), y1 = latToTileY(b.south, ZOOM);
  ranges[id] = { ...b, zoom: ZOOM, x0, x1, y0, y1 };
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push({ z: ZOOM, x, y });
  console.log(id, `${x0}..${x1} × ${y0}..${y1} = ${(x1 - x0 + 1) * (y1 - y0 + 1)} tiles`);
}
writeFileSync(path.join(root, 'tools', 'cache', 'tile-ranges.json'), JSON.stringify(ranges, null, 2));
console.log('total tiles', jobs.length);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let next = 0, done = 0, failed = [];
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    const dir = path.join(cacheDir, String(job.z), String(job.x));
    const file = path.join(dir, `${job.y}.png`);
    if (existsSync(file) && statSync(file).size > 1500) { done++; continue; }
    mkdirSync(dir, { recursive: true });
    let ok = false;
    for (let attempt = 0; attempt < 4 && !ok; attempt++) {
      try {
        const res = await fetch(TILE_URL(job.z, job.x, job.y), {
          headers: { 'User-Agent': 'birthday-card-builder/1.0 (one-off personal gift page)' },
          signal: AbortSignal.timeout(25000),
        });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 1500) { writeFileSync(file, buf); ok = true; } else { console.log('tiny tile', job); }
        }
      } catch (e) { /* retry */ }
      if (!ok) await sleep(500 + attempt * 800);
    }
    if (!ok) failed.push(job);
    done++;
    if (done % 60 === 0) console.log(`progress ${done}/${jobs.length} (failed ${failed.length})`);
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
console.log('DONE', done, 'failed', failed.length);
if (failed.length) { console.log(failed.slice(0, 10)); process.exitCode = 1; }
