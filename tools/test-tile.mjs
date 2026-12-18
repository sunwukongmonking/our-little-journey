import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'tools', 'cache', 'preview'); mkdirSync(out, { recursive: true });
function tile(lon, lat, z) {
  const n = 2 ** z, r = lat * Math.PI / 180;
  return { x: Math.floor((lon + 180) / 360 * n), y: Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n) };
}
for (const [name, lon, lat] of [['changsha', 112.98, 28.20], ['chongqing', 106.50, 29.56], ['tianjin', 117.22, 39.13]]) {
  for (const [style, z] of [['light_nolabels', 13], ['light_all', 13], ['light_nolabels', 12]]) {
    const { x, y } = tile(lon, lat, z);
    const url = `https://basemaps.cartocdn.com/${style}/${z}/${x}/${y}.png`;
    const r = await fetch(url, { headers: { 'User-Agent': 'birthday-card-builder/1.0' }, signal: AbortSignal.timeout(25000) });
    const buf = Buffer.from(await r.arrayBuffer());
    console.log(name, style, z, x, y, r.status, buf.length);
    if (r.ok) writeFileSync(path.join(out, `tile-${name}-${style}-${z}.png`), buf);
  }
}
