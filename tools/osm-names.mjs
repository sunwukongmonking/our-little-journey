const ep = 'https://overpass.osm.ch/api/interpreter';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const groups = [
  ['tianjin', 39.00, 117.05, 39.25, 117.45, '天津之眼|天津西站|中国民航大学|国金|滨海国际机场'],
  ['changsha', 28.10, 112.85, 28.30, 113.10, '笨萝卜|橘子洲|世界之窗|云南菜'],
  ['chongqing', 29.45, 106.30, 29.68, 106.68, '洪崖洞|湖广会馆|朝天门|融创|观音桥|解放碑|UME'],
];
for (const [city, s, w, n, e, names] of groups) {
  const q = `[out:json][timeout:60];
(
  nwr["name"~"${names}"](${s},${w},${n},${e});
);
out center tags 80;`;
  try {
    const res = await fetch(ep, { method: 'POST', headers: { 'User-Agent': 'birthday-card-builder/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q), signal: AbortSignal.timeout(90000) });
    console.log(city, res.status);
    const text = await res.text();
    console.log(text.slice(0, 200));
    try {
      const j = JSON.parse(text);
      for (const el of j.elements) {
        const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
        console.log(' ', el.type, el.id, el.tags.name, (lat?.toFixed(5)), (lon?.toFixed(5)));
      }
    } catch { console.log(text.slice(0, 600)); }
  } catch (e) { console.log('ERR', e.message); }
  await sleep(1500);
}

