import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'tools', 'cache', 'preview'); mkdirSync(out, { recursive: true });
const z = 13, x = 6666, y = 3426;
const list = [
  ['osm.de', `https://tile.openstreetmap.de/${z}/${x}/${y}.png`],
  ['osm.fr hot', `https://a.tile.openstreetmap.fr/hot/${z}/${x}/${y}.png`],
  ['wikimedia', `https://maps.wikimedia.org/osm-intl/${z}/${x}/${y}.png`],
  ['opentopo', `https://tile.opentopomap.org/${z}/${x}/${y}.png`],
  ['esri street', `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`],
  ['esri gray', `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/${z}/${y}/${x}`],
  ['esri topo', `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`],
  ['amap webrd', `https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${y}&z=${z}`],
  ['amap wprd', `https://wprd01.is.autonavi.com/appmaptile?x=${x}&y=${y}&z=${z}&size=1&scl=1&style=7`],
  ['stadia', `https://tiles.stadiamaps.com/tiles/alidade_smooth/${z}/${x}/${y}.png`],
  ['cartodb fastly', `https://cartodb-basemaps-a.global.ssl.fastly.net/light_all/${z}/${x}/${y}.png`],
  ['osm.de old', `https://tile.openstreetmap.de/${z}/${x}/${y}.png`],
];
for (const [name, url] of list) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) birthday-card-builder/1.0' }, signal: AbortSignal.timeout(20000) });
    const buf = Buffer.from(await r.arrayBuffer());
    console.log(name.padEnd(16), r.status, buf.length, (Date.now()-t0)+'ms', r.headers.get('content-type'));
    if (r.ok && (r.headers.get('content-type')||'').startsWith('image/')) writeFileSync(path.join(out, `tiletest-${name.replace(/\s/g,'_')}.png`), buf);
  } catch (e) { console.log(name.padEnd(16), 'ERR', (Date.now()-t0)+'ms', e.message, e.cause?.code ?? ''); }
}
