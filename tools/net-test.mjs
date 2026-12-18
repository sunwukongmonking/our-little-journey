const tests = [
  ['osm api', 'https://api.openstreetmap.org/api/0.6/map?bbox=112.95,28.18,112.98,28.20'],
  ['overpass fr', 'https://overpass.openstreetmap.fr/api/interpreter?data=%5Bout%3Ajson%5D%3Bnode(28.19%2C112.96%2C28.20%2C112.97)%3Bout%201%3B'],
  ['overpass coffee', 'https://overpass.private.coffee/api/interpreter?data=%5Bout%3Ajson%5D%3Bnode(28.19%2C112.96%2C28.20%2C112.97)%3Bout%201%3B'],
  ['overpass mail', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter?data=%5Bout%3Ajson%5D%3Bnode(28.19%2C112.96%2C28.20%2C112.97)%3Bout%201%3B'],
  ['osm tiles', 'https://tile.openstreetmap.org/12/3330/1731.png'],
  ['carto', 'https://basemaps.cartocdn.com/light_all/12/3330/1731.png'],
  ['datav', 'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json'],
  ['jsdelivr', 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'],
  ['unpkg', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'],
  ['github', 'https://github.com'],
  ['github raw', 'https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/OFL.txt'],
  ['npm', 'https://registry.npmjs.org/leaflet'],
];
for (const [name, url] of tests) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'birthday-card-builder/1.0' }, signal: AbortSignal.timeout(20000) });
    const body = await r.arrayBuffer();
    console.log(name.padEnd(16), r.status, String(body.byteLength).padStart(9), (Date.now()-t0)+'ms', r.headers.get('content-type'));
  } catch (e) { console.log(name.padEnd(16), 'ERR', (Date.now()-t0)+'ms', e.message, e.cause?.code ?? ''); }
}
