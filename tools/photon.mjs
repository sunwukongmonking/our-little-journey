const qs = ['重庆融创海世界', '重庆融创文旅城', '湖广会馆 重庆', '重庆UME影城 南滨', '洪崖洞', '朝天门', '解放碑', '观音桥', '天津国金大厦', '天津国金中心', '天津之眼', '天津西站', '中国民航大学', '天津滨海国际机场', '笨萝卜 长沙', '长沙世界之窗', '橘子洲', '长沙 云南菜'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (const q of qs) {
  try {
    const r = await fetch('https://photon.komoot.io/api/?limit=3&q=' + encodeURIComponent(q), { headers: { 'User-Agent': 'birthday-card-builder/1.0' }, signal: AbortSignal.timeout(25000) });
    const j = await r.json();
    console.log('\n##', q, r.status, j.features?.length ?? 0);
    for (const f of (j.features || []).slice(0, 3)) {
      const p = f.properties; const c = f.geometry.coordinates;
      console.log('  ', p.name, '|', [p.street, p.district, p.city, p.state, p.country].filter(Boolean).join(', '), '|', c[1].toFixed(5), c[0].toFixed(5), '|', p.osm_key, p.osm_value);
    }
  } catch (e) { console.log('ERR', q, e.message); }
  await sleep(400);
}
