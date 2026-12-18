import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../tools/serve.mjs';

test('serves index.html and 404s unknown paths', async () => {
  const s = await startServer({ port: 0 });
  try {
    const home = await fetch(`${s.url}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type') ?? '', /text\/html/);
    const miss = await fetch(`${s.url}/missing.txt`);
    assert.equal(miss.status, 404);
    const traversal = await fetch(`${s.url}/..%2f%E8%AE%BE%E8%AE%A1%E8%AF%B4%E6%98%8E.md`);
    assert.ok([403, 404].includes(traversal.status));
    const css = await fetch(`${s.url}/assets/css/style.css`);
    assert.equal(css.status, 200);
    assert.match(css.headers.get('content-type') ?? '', /text\/css/);
  } finally {
    await s.close();
  }
});
