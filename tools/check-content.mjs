import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import data from '../site/data/trips.js';
import { validateTrips, totalSpots, totalPhotos } from '../site/assets/js/model.js';

const site = path.dirname(fileURLToPath(new URL('../site/index.html', import.meta.url)));
const errors = validateTrips(data);

if (JSON.stringify(data).includes('【占位】')) errors.push('内容里还留着【占位】');

const requireFile = (rel, label, maxBytes) => {
  const p = path.join(site, rel);
  if (!existsSync(p)) { errors.push(`${label} 缺失：${rel}`); return; }
  const st = statSync(p);
  if (st.size === 0) errors.push(`${label} 是空文件：${rel}`);
  if (maxBytes && st.size > maxBytes) errors.push(`${label} 超过 ${maxBytes / 1024}KB：${rel}（${(st.size / 1024).toFixed(1)}KB）`);
};

if (data.cities.length < 3) errors.push('至少要有 3 座城市');
requireFile('assets/maps/overview.svg', '总览图', 800 * 1024);
for (const city of data.cities) {
  requireFile(city.map, `${city.name}地图`, 1400 * 1024);
  if (city.spots.length < 2) errors.push(`${city.name} 至少要有 2 个标点`);
  for (const spot of city.spots) {
    for (const photo of spot.photos) requireFile(photo.src, `${spot.name} 的照片`, 350 * 1024);
  }
}

if (errors.length) {
  console.log(`内容检查失败（${errors.length} 项）：`);
  for (const e of errors) console.log('  ✖ ' + e);
  process.exitCode = 1;
} else {
  console.log(`内容检查通过：${data.cities.length} 座城市，${totalSpots(data)} 个地方，${totalPhotos(data)} 张照片`);
}
