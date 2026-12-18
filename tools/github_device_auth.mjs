// GitHub device login (same public OAuth app used by the GitHub CLI).
// Prints a one-time code; the human confirms at github.com/login/device.
// On success the access token goes to .secrets/github_token.txt (gitignored).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const sec = path.join(root, '.secrets');
mkdirSync(sec, { recursive: true });
const CLIENT_ID = '178c6fc778ccc68e1d6a';
const SCOPE = 'repo workflow';

async function post(url, params, headers = {}) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', ...headers },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error(`non-JSON ${res.status}: ${text.slice(0, 200)}`); }
}

const start = await post('https://github.com/login/device/code', { client_id: CLIENT_ID, scope: SCOPE });
if (!start.device_code) { console.log('failed to start device flow:', JSON.stringify(start)); process.exit(1); }
console.log(`DEVICE_URL=${start.verification_uri}`);
console.log(`USER_CODE=${start.user_code}`);
console.log(`EXPIRES_IN=${start.expires_in}`);
writeFileSync(path.join(sec, 'device_pending.json'), JSON.stringify({ user_code: start.user_code, at: Date.now() }));

let interval = (start.interval || 5) + 1;
const expiresAt = Date.now() + (start.expires_in || 900) * 1000;
let slow = 0;
while (Date.now() < expiresAt) {
  await new Promise((r) => setTimeout(r, interval * 1000));
  try {
    const out = await post('https://github.com/login/oauth/access_token', {
      client_id: CLIENT_ID,
      device_code: start.device_code,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });
    if (out.access_token) {
      writeFileSync(path.join(sec, 'github_token.txt'), out.access_token, 'utf8');
      writeFileSync(path.join(sec, 'github_token_scope.txt'), out.scope || SCOPE, 'utf8');
      console.log('AUTH_OK scope=' + (out.scope || ''));
      process.exit(0);
    }
    if (out.error === 'authorization_pending') continue;
    if (out.error === 'slow_down') { interval += 5; continue; }
    console.log('AUTH_ERROR ' + JSON.stringify(out));
    process.exit(2);
  } catch (e) {
    slow += 1;
    console.log('poll error (will retry): ' + e.message);
    if (slow > 20) process.exit(3);
  }
}
console.log('AUTH_EXPIRED');
process.exit(4);
