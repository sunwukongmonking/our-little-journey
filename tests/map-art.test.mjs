import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import data from '../site/data/trips.js';

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

test('三张城市地图是 2400×3200 的 JPEG，大小合理', () => {
  for (const c of data.cities) {
    const url = new URL('../site/' + c.map, import.meta.url);
    const buf = readFileSync(url);
    const size = jpegSize(buf);
    assert.deepEqual(size, { width: 2400, height: 3200 }, c.id);
    assert.ok(buf.length > 300 * 1024 && buf.length < 1400 * 1024, `${c.id} jpg ${buf.length}`);
  }
});

test('总览 SVG 规格正确，体积合理', () => {
  const url = new URL('../site/assets/maps/overview.svg', import.meta.url);
  const s = readFileSync(url, 'utf8');
  assert.match(s, /viewBox="0 0 1000 760"/);
  assert.ok(s.includes('<path'));
  assert.ok(statSync(url).size < 800 * 1024);
});

test('字体子集文件存在且不过大', () => {
  for (const f of ['wenkai-subset.woff2', 'mashan-subset.woff2']) {
    const p = new URL('../site/assets/fonts/' + f, import.meta.url);
    const sz = statSync(p).size;
    assert.ok(sz > 10 * 1024 && sz < 500 * 1024, `${f}: ${sz}`);
  }
});
