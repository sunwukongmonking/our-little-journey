// Idempotently create the public repo and ask GitHub to build Pages via Actions.
// Requires .secrets/github_token.txt (written by tools/github_device_auth.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const token = readFileSync(path.join(root, '.secrets', 'github_token.txt'), 'utf8').trim();
const API = 'https://api.github.com';
const REPO = 'our-little-journey';

const headers = {
  Authorization: 'Bearer ' + token,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'birthday-card-builder/1.0',
};

async function api(method, url, body) {
  const res = await fetch(API + url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* ignore */ }
  return { status: res.status, json, text };
}

const me = (await api('GET', '/user')).json;
console.log('account:', me.login);
let repo = await api('GET', `/repos/${me.login}/${REPO}`);
if (repo.status === 404) {
  repo = await api('POST', '/user/repos', {
    name: REPO,
    description: 'A little birthday letter and a hand-drawn map of the places we have been.',
    private: false,
    has_issues: false,
    has_projects: false,
    has_wiki: false,
    auto_init: false,
  });
  console.log('create repo:', repo.status);
  if (!repo.json?.full_name) throw new Error('create repo failed: ' + repo.text.slice(0, 400));
} else if (repo.status === 200) {
  console.log('repo already exists:', repo.json.full_name, 'private=', repo.json.private);
} else {
  throw new Error('repo lookup failed: ' + repo.status + ' ' + repo.text.slice(0, 200));
}

let pages = await api('GET', `/repos/${me.login}/${REPO}/pages`);
if (pages.status === 404) {
  const create = await api('POST', `/repos/${me.login}/${REPO}/pages`, { build_type: 'workflow' });
  console.log('create pages:', create.status, create.text.slice(0, 200));
  pages = await api('GET', `/repos/${me.login}/${REPO}/pages`);
} else {
  console.log('pages exists:', JSON.stringify({ build_type: pages.json?.build_type, status: pages.json?.status, html_url: pages.json?.html_url }));
}
console.log('repo_url:', `https://github.com/${me.login}/${REPO}`);
console.log('expected_pages_url:', `https://${me.login}.github.io/${REPO}/`);
writeFileSync(path.join(root, '.secrets', 'deploy-info.json'), JSON.stringify({
  login: me.login, repo: REPO, repoUrl: `https://github.com/${me.login}/${REPO}`,
  pagesUrl: `https://${me.login}.github.io/${REPO}/`, pages: pages.json ?? null,
}, null, 2));
console.log('setup done');
