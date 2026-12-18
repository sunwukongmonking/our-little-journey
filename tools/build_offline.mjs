// Build a single-file, fully offline copy of the card in 交付/.
// Everything (CSS, fonts, Leaflet, JS modules, map art, 27 photos) is inlined,
// so the .html can be sent in a chat and opened by double-click with no server.
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const site = path.join(root, 'site');
const outFile = path.join(root, '交付', '给小敏的生日贺卡.html');

const MIME = { '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };
const cache = new Map();
function dataUri(file) {
  const abs = path.resolve(file);
  if (cache.has(abs)) return cache.get(abs);
  const mime = MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream';
  const uri = `data:${mime};base64,${readFileSync(abs).toString('base64')}`;
  cache.set(abs, uri);
  return uri;
}

function inlineCssUrls(css, cssDir) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (match, quote, ref) => {
    const clean = ref.trim();
    if (clean.startsWith('data:') || clean.startsWith('#')) return match;
    const file = path.resolve(cssDir, clean.split(/[?#]/)[0]);
    if (existsSync(file)) return `url("${dataUri(file)}")`;
    return match;
  });
}

function stripModule(code) {
  return code
    .replace(/^import[^\n]*\n/gm, '')
    .replace(/^export\s+/gm, '');
}

// ---- data with photos/maps replaced by data URIs ----
let trips = readFileSync(path.join(site, 'data', 'trips.js'), 'utf8');
for (const city of ['tianjin', 'changsha', 'chongqing']) {
  trips = trips.replaceAll(`assets/maps/${city}.jpg`, dataUri(path.join(site, 'assets/maps', `${city}.jpg`)));
}
let photoCount = 0;
trips = trips.replace(/assets\/photos\/[a-z0-9\-/]+\.webp/g, (rel) => {
  const file = path.join(site, rel);
  if (!existsSync(file)) throw new Error('missing photo ' + rel);
  photoCount++;
  return dataUri(file);
});
trips = trips.replace(/^export default/m, 'const data =');

// ---- module bundle ----
const files = ['model.js', 'gallery.js', 'letter.js', 'overview.js', 'city-map.js', 'sheet.js', 'city-switcher.js'];
let bundle = '';
for (const f of files) {
  let code = readFileSync(path.join(site, 'assets/js', f), 'utf8');
  if (f === 'overview.js') code = code.replaceAll('assets/maps/overview.svg', dataUri(path.join(site, 'assets/maps/overview.svg')));
  bundle += `\n/* ---------- ${f} ---------- */\n${stripModule(code)}\n`;
}
bundle += `\n/* ---------- trips data (photos/maps inlined) ---------- */\n${stripModule(trips)}\n`;
bundle += `\n/* ---------- app.js ---------- */\n${stripModule(readFileSync(path.join(site, 'assets/js/app.js'), 'utf8'))}\n`;
if (/^\s*(import|export)\s/m.test(bundle)) throw new Error('an import/export survived the bundle');
bundle = bundle.replace(/<\/script/gi, '<\\/script');

// ---- CSS ----
const leafletCss = inlineCssUrls(readFileSync(path.join(site, 'assets/vendor/leaflet/leaflet.css'), 'utf8'), path.join(site, 'assets/vendor/leaflet'));
const styleCss = inlineCssUrls(readFileSync(path.join(site, 'assets/css/style.css'), 'utf8'), path.join(site, 'assets/css'));
const leafletJs = readFileSync(path.join(site, 'assets/vendor/leaflet/leaflet.js'), 'utf8').replace(/<\/script/gi, '<\\/script');

// ---- HTML ----
let html = readFileSync(path.join(site, 'index.html'), 'utf8');
const drop = (re, label) => { if (!re.test(html)) throw new Error('index.html pattern not found: ' + label); html = html.replace(re, ''); };
drop(/\n\s*<link rel="preload"[^>]*>/, 'preload link');
drop(/\n\s*<link rel="icon"[^>]*>/, 'favicon link (will be replaced)');
html = html.replace('<link rel="stylesheet" href="assets/vendor/leaflet/leaflet.css">', `<style>\n${leafletCss}\n</style>`);
html = html.replace('<link rel="stylesheet" href="assets/css/style.css">', `<style>\n${styleCss}\n</style>`);
html = html.replace('<head>', `<head>\n  <link rel="icon" href="${dataUri(path.join(site, 'assets/favicon.svg'))}" type="image/svg+xml">\n  <!-- 离线单文件版：CSS、字体、Leaflet、脚本、地图与 ${photoCount} 张照片全部内嵌，无任何网络请求 -->`);
if (!html.includes('<script src="assets/vendor/leaflet/leaflet.js"></script>')) throw new Error('leaflet script not found');
html = html.replace('<script src="assets/vendor/leaflet/leaflet.js"></script>', `<script>\n${leafletJs}\n</script>`);
if (!html.includes('<script type="module" src="assets/js/app.js"></script>')) throw new Error('app module not found');
html = html.replace('<script type="module" src="assets/js/app.js"></script>', `<script type="module">\n${bundle}\n</script>`);
if (/src="assets\/|href="assets\//.test(html)) throw new Error('some external asset reference survived');

writeFileSync(outFile, html, 'utf8');
console.log(`wrote ${outFile}`);
console.log(`size ${(statSync(outFile).size / 1024 / 1024).toFixed(2)} MB, inlined photos: ${photoCount}`);
