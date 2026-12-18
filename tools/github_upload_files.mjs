// Upload the files listed in .secrets/changed-files.txt via GitHub's Contents API.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const token = readFileSync(path.join(root, '.secrets', 'github_token.txt'), 'utf8').trim();
const { login, repo } = JSON.parse(readFileSync(path.join(root, '.secrets', 'deploy-info.json'), 'utf8'));
const files = readFileSync(path.join(root, '.secrets', 'changed-files.txt'), 'utf8')
  .split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
const message = process.argv[2] || 'feat: springy three-city switcher on the city page';
const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'birthday-card-builder' };
const base = `https://api.github.com/repos/${login}/${repo}/contents/`;
const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

let ok = 0;
for (const rel of files) {
  if (!rel) continue;
  let buf;
  try { buf = readFileSync(path.join(root, rel)); } catch { console.log('skip (not a file):', rel); continue; }
  const content = buf.toString('base64');
  let sha;
  try {
    const g = await fetch(base + encPath(rel) + '?ref=main', { headers, signal: AbortSignal.timeout(20000) });
    if (g.status === 200) { const j = await g.json(); sha = j.sha; }
  } catch (e) { console.log('lookup failed', rel, e.message); }
  try {
    const body = { message, content, branch: 'main', ...(sha ? { sha } : {}) };
    const r = await fetch(base + encPath(rel), { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    const t = await r.text();
    console.log(r.status, rel, r.ok ? 'ok' : t.slice(0, 200));
    if (r.ok) ok++;
  } catch (e) { console.log('put failed', rel, e.message); }
}
console.log(`uploaded ${ok}/${files.length}`);
process.exitCode = ok === files.length ? 0 : 1;
