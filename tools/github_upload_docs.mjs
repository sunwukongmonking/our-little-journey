// Upload the local documentation/QR files to GitHub through the REST API.
// (git push to github.com was flaky on this network; api.github.com worked.)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const token = readFileSync(path.join(root, '.secrets', 'github_token.txt'), 'utf8').trim();
const { login, repo } = JSON.parse(readFileSync(path.join(root, '.secrets', 'deploy-info.json'), 'utf8'));
const files = [
  'README.md',
  'docs/实施记录.md',
  'tools/check_live.mjs',
  'tools/check_mirrors.mjs',
  'tools/github_wait.mjs',
  'tools/make_qr.mjs',
  '交付/NFC与上线说明.md',
  '交付/备用入口卡片.html',
  '交付/备用二维码.png',
];
const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'birthday-card-builder' };
const apiBase = `https://api.github.com/repos/${login}/${repo}/contents/`;
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

let ok = 0;
for (const rel of files) {
  const buf = readFileSync(path.join(root, rel));
  const content = buf.toString('base64');
  let sha;
  try {
    const g = await fetch(apiBase + encPath(rel) + '?ref=main', { headers, signal: AbortSignal.timeout(20000) });
    if (g.status === 200) { const j = await g.json(); sha = j.sha; }
  } catch (e) { console.log('lookup failed', rel, e.message); }
  try {
    const body = { message: 'docs: add delivery guide, QR backup card and implementation notes', content, branch: 'main', ...(sha ? { sha } : {}) };
    const r = await fetch(apiBase + encPath(rel), { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    const t = await r.text();
    console.log(r.status, rel, r.ok ? 'ok' : t.slice(0, 200));
    if (r.ok) ok++;
  } catch (e) { console.log('put failed', rel, e.message); }
}
console.log(`uploaded ${ok}/${files.length}`);
