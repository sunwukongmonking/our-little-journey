for (const q of ['lxgw wenkai', 'mashanzheng', 'lxgw-wenkai-webfont']) {
  const r = await fetch('https://registry.npmjs.org/-/v1/search?size=8&text=' + encodeURIComponent(q));
  const j = await r.json();
  console.log('\n##', q);
  for (const o of j.objects || []) console.log(' ', o.package.name, o.package.version, '|', (o.package.description || '').slice(0, 80));
}
// try jsdelivr GH paths
for (const u of [
  'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/mashanzheng/MaShanZheng-Regular.ttf',
  'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/mashanzheng/OFL.txt',
  'https://cdn.jsdelivr.net/gh/lxgw/LxgwWenKai@v1.530/fonts/TTF/LXGWWenKai-Regular.ttf',
  'https://cdn.jsdelivr.net/gh/lxgw/LxgwWenKai@v1.530/fonts/LXGWWenKai-Regular.ttf',
]) {
  try {
    const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
    console.log('HEAD', r.status, r.headers.get('content-length'), u);
  } catch (e) { console.log('ERR', e.message, u); }
}
