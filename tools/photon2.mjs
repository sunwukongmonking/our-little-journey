const qs = ['笨萝卜', '笨萝卜浏阳菜馆', '东原1891', '重庆融创茂', '重庆融创文旅城', '融创海世界', '天津新华国金中心', '营口道34号 天津', '黄兴路步行街', '五一广场 长沙', '云南菜 长沙'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const q of qs) {
  try {
    let u = 'https://photon.komoot.io/api/?limit=3&q=' + encodeURIComponent(q);
    if (q.includes('笨萝卜') || q.includes('黄兴') || q.includes('五一') || q.includes('云南菜')) u += '&lat=28.198&lon=112.975';
    if (q.includes('东原') || q.includes('融创')) u += '&lat=29.56&lon=106.55';
    if (q.includes('新华国金') || q.includes('营口道')) u += '&lat=39.13&lon=117.2';
    const r = await fetch(u, { headers: { 'User-Agent': 'birthday-card-builder/1.0' }, signal: AbortSignal.timeout(25000) });
    const j = await r.json();
    console.log('\n##', q, r.status, j.features?.length ?? 0);
    for (const f of (j.features || []).slice(0, 3)) {
      const p = f.properties; const c = f.geometry.coordinates;
      console.log('  ', p.name, '|', [p.street, p.district, p.city, p.state].filter(Boolean).join(', '), '|', c[1].toFixed(5), c[0].toFixed(5), '|', p.osm_key, p.osm_value);
    }
  } catch (e) { console.log('ERR', q, e.message); }
  await sleep(400);
}
