const urls = [
  'https://raw.githack.com/sunwukongmonking/our-little-journey/main/site/index.html',
  'https://raw.githack.com/sunwukongmonking/our-little-journey/main/site/assets/css/style.css',
  'https://raw.githack.com/sunwukongmonking/our-little-journey/main/site/data/trips.js',
  'https://rawcdn.githack.com/sunwukongmonking/our-little-journey/main/site/index.html',
  'https://cdn.statically.io/gh/sunwukongmonking/our-little-journey/main/site/index.html',
  'https://cdn.statically.io/gh/sunwukongmonking/our-little-journey/main/site/assets/css/style.css',
  'https://cdn.statically.io/gh/sunwukongmonking/our-little-journey/main/site/data/trips.js',
  'https://gitcdn.link/repo/sunwukongmonking/our-little-journey/main/site/index.html',
];
for (const u of urls) {
  try {
    const r = await fetch(u, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    const t = await r.text();
    console.log(r.status, String(r.headers.get('content-type') || '').slice(0, 30).padEnd(32), String(t.length).padStart(7), /<title>|给小敏/.test(t), u);
  } catch (e) { console.log('ERR', e.message, u); }
}
