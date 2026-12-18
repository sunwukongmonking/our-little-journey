const q = `[out:json][timeout:60];
(
  nwr["name"~"天津国金|天津之眼|中国民航大学|笨萝卜|长沙世界之窗|橘子洲|洪崖洞|湖广会馆|融创海世界|观音桥|解放碑|朝天门"](27.0,105.0,40.5,118.0);
);
out center tags 60;`;
const endpoints = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
for (const ep of endpoints) {
  try {
    const res = await fetch(ep, {
      method: 'POST',
      headers: { 'User-Agent': 'birthday-card-builder/1.0', 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'data=' + encodeURIComponent(q),
      signal: AbortSignal.timeout(60000),
    });
    console.log(ep, res.status, res.headers.get('content-type'));
    const text = await res.text();
    console.log(text.slice(0, 1500));
    if (res.ok) { (await import('node:fs')).writeFileSync(new URL('./cache/osm-test.json', import.meta.url), text); break; }
  } catch (e) { console.log('ERR', ep, e.message); }
}
