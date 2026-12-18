const q = '[out:json][timeout:25];node(28.19,112.96,28.20,112.97)[\"place\"];out 1;';
const urls = [
  ['osm.jp', 'https://overpass.osm.jp/api/interpreter'],
  ['osm.ru', 'https://overpass.openstreetmap.ru/api/interpreter'],
  ['osm.ch', 'https://overpass.osm.ch/api/interpreter'],
  ['de', 'https://overpass-api.de/api/interpreter'],
  ['fr', 'https://overpass.openstreetmap.fr/api/interpreter'],
  ['kumi', 'https://overpass.kumi.systems/api/interpreter'],
  ['coffee', 'https://overpass.private.coffee/api/interpreter'],
  ['mailru', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'],
  ['overpass.osm.rambler', 'https://overpass.osm.rambler.ru/cgi/interpreter'],
  ['photon', 'https://photon.komoot.io/api/?q=%E6%B4%AA%E5%B4%96%E6%B4%9E&limit=1'],
  ['photon cn', 'https://photon.komoot.io/api/?q=%E6%B9%98%E6%BD%AD%E5%A4%A7%E5%AD%A6&limit=1&lang=zh'],
  ['geocode maps.co', 'https://geocode.maps.co/search?q=%E6%B4%AA%E5%B4%96%E6%B4%9E'],
  ['wikidata', 'https://www.wikidata.org/w/api.php?action=wbsearchentities&search=%E7%BA%A2%E5%B2%A9%E6%B4%9E&language=zh&format=json'],
];
for (const [name, url] of urls) {
  const t0 = Date.now();
  try {
    const isOP = name !== 'photon' && name !== 'photon cn' && name !== 'geocode maps.co' && name !== 'wikidata';
    const r = await fetch(url, isOP ? { method: 'POST', headers: { 'User-Agent': 'birthday-card-builder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(30000) } : { headers: { 'User-Agent': 'birthday-card-builder/1.0' }, signal: AbortSignal.timeout(30000) });
    const t = await r.text();
    const ok = t.includes('"elements"') && !t.includes('runtime error');
    console.log(name.padEnd(20), r.status, (Date.now()-t0)+'ms', t.length, ok ? 'JSON-OK' : t.slice(0, 140).replace(/\s+/g, ' '));
  } catch (e) { console.log(name.padEnd(20), 'ERR', (Date.now()-t0)+'ms', e.message, e.cause?.code ?? ''); }
}
