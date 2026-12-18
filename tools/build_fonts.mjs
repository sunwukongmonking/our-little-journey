import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const subsetFont = require('subset-font');

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cache = path.join(root, 'tools', 'cache', 'fonts');
const outDir = path.join(root, 'site', 'assets', 'fonts');
mkdirSync(cache, { recursive: true });
mkdirSync(outDir, { recursive: true });

async function download(url, dest) {
  const r = await fetch(url, { headers: { 'User-Agent': 'birthday-card-builder/1.0' }, signal: AbortSignal.timeout(90000) });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
  writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  console.log('downloaded', path.basename(dest), statSync(dest).size);
}

const maTtf = path.join(cache, 'MaShanZheng-Regular.ttf');
if (!existsSync(maTtf)) {
  await download('https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/mashanzheng/MaShanZheng-Regular.ttf', maTtf);
}
const maLicense = path.join(cache, 'MaShanZheng-OFL.txt');
if (!existsSync(maLicense)) {
  await download('https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/mashanzheng/OFL.txt', maLicense);
}

// Characters used anywhere on the site (data + static UI strings + CSS content).
const files = [
  'site/index.html',
  'site/data/trips.js',
  'site/assets/css/style.css',
  'site/assets/js/app.js',
  'site/assets/js/letter.js',
  'site/assets/js/overview.js',
  'site/assets/js/city-map.js',
  'site/assets/js/sheet.js',
  'site/assets/js/model.js',
  'site/assets/js/gallery.js',
];
let text = '';
for (const rel of files) text += readFileSync(path.join(root, rel), 'utf8') + '\n';
// ASCII + common punctuation, in case a character only appears at runtime.
text += ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;!?()[]{}<>+-*/=#%&@_\'"`~|\\^$，。！？：；、（）《》“”‘’…—·～';
const chars = [...new Set([...text])].filter((ch) => ch >= ' ' && ch !== '\uFEFF').join('');
console.log('unique chars:', [...chars].length);

const wenkaiPath = path.join(root, 'node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-500-normal.woff2');
if (!existsSync(wenkaiPath)) throw new Error('WenKai font file not found: ' + wenkaiPath);
const wenkai = await subsetFont(readFileSync(wenkaiPath), chars, { targetFormat: 'woff2' });
writeFileSync(path.join(outDir, 'wenkai-subset.woff2'), wenkai);
console.log('wenkai-subset.woff2', wenkai.length);

const mashan = await subsetFont(readFileSync(maTtf), chars, { targetFormat: 'woff2' });
writeFileSync(path.join(outDir, 'mashan-subset.woff2'), mashan);
console.log('mashan-subset.woff2', mashan.length);

// licences travel with the fonts
writeFileSync(path.join(outDir, 'LICENSE-LXGWWenKai.txt'), readFileSync(path.join(root, 'node_modules/@fontsource/lxgw-wenkai/LICENSE')));
writeFileSync(path.join(outDir, 'LICENSE-MaShanZheng.txt'), readFileSync(maLicense));
console.log('done');
