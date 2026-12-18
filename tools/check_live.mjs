const base = 'https://sunwukongmonking.github.io/our-little-journey/';
const urls = [
  base, base + 'assets/css/style.css', base + 'assets/js/app.js', base + 'data/trips.js',
  base + 'assets/maps/changsha.jpg', base + 'assets/photos/chongqing/oceanarium-01.webp',
  base + 'assets/fonts/wenkai-subset.woff2', base + 'assets/vendor/leaflet/leaflet.js',
  base + '__preview.html', base + 'robots.txt',
  'https://cdn.jsdelivr.net/gh/sunwukongmonking/our-little-journey@main/site/index.html',
  'https://cdn.jsdelivr.net/gh/sunwukongmonking/our-little-journey@main/site/assets/css/style.css',
  'https://cdn.jsdelivr.net/gh/sunwukongmonking/our-little-journey@main/site/data/trips.js',
  'https://fastly.jsdelivr.net/gh/sunwukongmonking/our-little-journey@main/site/index.html',
  'https://gcore.jsdelivr.net/gh/sunwukongmonking/our-little-journey@main/site/index.html',
];
for (const u of urls) {
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 birthday-card-check' } });
    const buf = await r.arrayBuffer();
    console.log(r.status, String(r.headers.get('content-type') || '').padEnd(28), String(buf.byteLength).padStart(8), u);
  } catch (e) { console.log('ERR', e.message, u); }
}
