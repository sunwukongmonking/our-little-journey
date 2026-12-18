import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = path.join(root, 'tools', 'cache', 'fonts'); mkdirSync(dir, { recursive: true });

async function get(url, headers = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': 'birthday-card-builder/1.0', ...headers }, signal: AbortSignal.timeout(60000), redirect: 'follow' });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
  return r;
}
try {
  const r = await get('https://api.github.com/repos/lxgw/LxgwWenKai/releases/latest', { Accept: 'application/vnd.github+json' });
  const j = await r.json();
  console.log('tag', j.tag_name, 'assets', (j.assets || []).map(a => a.name).join(', '));
  const reg = (j.assets || []).find(a => /^LXGWWenKai-Regular\.(ttf|otf|woff2)$/i.test(a.name));
  const cand = reg || (j.assets || []).find(a => /regular/i.test(a.name) && /\.(zip|7z)$/i.test(a.name));
  if (reg) {
    const b = Buffer.from(await (await get(reg.browser_download_url)).arrayBuffer());
    writeFileSync(path.join(dir, 'LXGWWenKai-Regular.ttf'), b);
    console.log('saved LXGWWenKai-Regular.ttf', b.length);
  } else if (cand) console.log('zip candidate', cand.name, cand.browser_download_url);
  else console.log('no regular asset found. all:', (j.assets || []).map(a => a.name));
} catch (e) { console.log('LXGW ERR', e.message); }

try {
  const b = Buffer.from(await (await get('https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf')).arrayBuffer());
  writeFileSync(path.join(dir, 'MaShanZheng-Regular.ttf'), b);
  console.log('saved MaShanZheng', b.length);
} catch (e) { console.log('MaShan ERR', e.message); }
