// Wait for the "Deploy birthday card to GitHub Pages" workflow and check the live URL.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const token = readFileSync(path.join(root, '.secrets', 'github_token.txt'), 'utf8').trim();
const info = JSON.parse(readFileSync(path.join(root, '.secrets', 'deploy-info.json'), 'utf8'));
const { login, repo, pagesUrl } = info;
const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'birthday-card-builder/1.0' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(url) {
  const r = await fetch('https://api.github.com' + url, { headers, signal: AbortSignal.timeout(30000) });
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch {}
  return { status: r.status, json: j, text: t };
}

let success = false;
for (let i = 0; i < 30; i++) {
  const runs = await api(`/repos/${login}/${repo}/actions/runs?per_page=5`);
  if (runs.status === 200) {
    const list = runs.json.workflow_runs || [];
    if (list.length) {
      const r = list[0];
      console.log(`run: ${r.name} | ${r.status} | ${r.conclusion ?? '-'} | ${r.html_url}`);
      if (r.status === 'completed') { success = r.conclusion === 'success'; break; }
    } else console.log('no workflow runs yet...');
  } else console.log('runs api', runs.status, runs.text.slice(0, 160));
  await sleep(6000);
}

const pages = await api(`/repos/${login}/${repo}/pages`);
console.log('pages:', pages.status, JSON.stringify({ status: pages.json?.status, build_type: pages.json?.build_type, html_url: pages.json?.html_url }));
if (success) {
  for (let i = 0; i < 12; i++) {
    try {
      const r = await fetch(pagesUrl, { redirect: 'follow', signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0' } });
      const t = await r.text();
      console.log('live:', r.status, r.url, 'bytes', t.length, 'hasTitle', t.includes('给小敏的生日信'));
      if (r.status === 200 && t.includes('给小敏的生日信')) { console.log('LIVE_OK', pagesUrl); break; }
    } catch (e) { console.log('live fetch err', e.message); }
    await sleep(5000);
  }
}
process.exitCode = success ? 0 : 1;
