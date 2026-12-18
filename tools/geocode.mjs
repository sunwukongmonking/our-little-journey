import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cacheDir = path.join(root, 'tools', 'cache');
mkdirSync(cacheDir, { recursive: true });
const cacheFile = path.join(cacheDir, 'geocode.json');
const cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};

const queries = [
  ['tianjin', '天津滨海国际机场'],
  ['tianjin', '中国民航大学'],
  ['tianjin', '天津西站'],
  ['tianjin', '天津国金大厦'],
  ['tianjin', '天津国金中心'],
  ['tianjin', '天津之眼'],
  ['changsha', '笨萝卜 长沙'],
  ['changsha', '橘子洲'],
  ['changsha', '长沙世界之窗'],
  ['chongqing', '湖广会馆 重庆'],
  ['chongqing', '朝天门'],
  ['chongqing', '洪崖洞'],
  ['chongqing', 'UME影城 南滨'],
  ['chongqing', '重庆融创海世界'],
  ['chongqing', '解放碑'],
  ['chongqing', '观音桥'],
];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
for (const [city, q] of queries) {
  const key = `${city}|${q}`;
  if (cache[key]) continue;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=zh-CN&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'birthday-card-builder/1.0 (personal gift project)' }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) { console.log('HTTP', res.status, q); continue; }
    const json = await res.json();
    cache[key] = json.slice(0, 3).map(x => ({ name: x.display_name, lat: Number(x.lat), lon: Number(x.lon), type: x.type, cls: x.category }));
    console.log('OK', q, '=>', cache[key].map(x => `${x.name} (${x.lat.toFixed(4)}, ${x.lon.toFixed(4)})`).join(' | '));
    writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
    await sleep(1100);
  } catch (e) { console.log('ERR', q, e.message); }
}
console.log('done');
