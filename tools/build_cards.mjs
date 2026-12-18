// Build the two printable A7 card faces (greeting side + backup-QR side).
// Fonts are subset + embedded so the HTML prints / screenshots identically.
import QRCode from 'qrcode';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const subsetFont = require('subset-font');
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dir = path.join(root, '交付');
mkdirSync(dir, { recursive: true });

const OFFICIAL = 'https://sunwukongmonking.github.io/our-little-journey/';
const MIRROR = 'https://cheery-clafoutis-424d95.netlify.app/';

// QR PNG (still the convenient standalone file) + inline data URL for the backup face.
await QRCode.toFile(path.join(dir, '备用二维码.png'), MIRROR, {
  errorCorrectionLevel: 'M', margin: 3, width: 1200,
  color: { dark: '#352a21', light: '#fffaf0' },
});
const qr = await QRCode.toDataURL(MIRROR, {
  errorCorrectionLevel: 'M', margin: 2, width: 720,
  color: { dark: '#352a21', light: '#fffaf0' },
});

// Subset fonts for exactly the text printed on the two faces.
const chars = [...new Set([...(
  '碰一碰没打开？扫这里，一样的信和地图。把手机轻轻对准二维码就好。' +
  '小敏，生日快乐！用手机背面轻轻碰一碰这张卡片，有份小惊喜在等你。' +
  '正式站备用站ONE MORE WAY TO OPEN ITHAPPY BIRTHDAY · 2026.12.22' +
  ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,:;!?/+-—…✦' +
  OFFICIAL + MIRROR
)])].join('');
const brush = await subsetFont(readFileSync(path.join(root, 'tools/cache/fonts/MaShanZheng-Regular.ttf')), chars, { targetFormat: 'woff2' });
const kai = await subsetFont(readFileSync(path.join(root, 'node_modules/@fontsource/lxgw-wenkai/files/lxgw-wenkai-latin-500-normal.woff2')), chars, { targetFormat: 'woff2' });
const brushUri = 'data:font/woff2;base64,' + brush.toString('base64');
const kaiUri = 'data:font/woff2;base64,' + kai.toString('base64');

const baseCss = `
@font-face { font-family: "CardBrush"; src: url("${brushUri}") format("woff2"); font-display: block; }
@font-face { font-family: "CardKai"; src: url("${kaiUri}") format("woff2"); font-display: block; }
@page { size: 74mm 105mm; margin: 0; }
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #e9e0d0; }
body { display: flex; justify-content: center; padding: 24px; color: #352a21; font-family: "CardKai", "KaiTi", "STKaiti", "Kaiti SC", serif; }
.card { position: relative; width: 74mm; height: 105mm; margin: 0; padding: 7.5mm 5.2mm 5mm; overflow: hidden; display: flex; flex-direction: column; align-items: center; text-align: center; background: #fffaf0; border: 1px solid #cbb894; box-shadow: 0 10px 30px rgba(60,40,20,.18); }
.card::before { content: ""; position: absolute; inset: 2.8mm; border: 1px dashed rgba(150,116,78,.42); border-radius: 2.2mm; pointer-events: none; }
.card > * { position: relative; }
.tiny { font-family: Georgia, "Times New Roman", serif; font-size: 6.4pt; line-height: 1.5; letter-spacing: .2em; color: #8b7761; }
p { margin: 0; }
h1 { margin: 0; font-weight: 400; }
.urls { width: 100%; margin-top: auto; padding-top: 2.2mm; border-top: 1px solid rgba(130,100,70,.28); text-align: left; font-size: 5.35pt; line-height: 1.5; color: #7d6a56; }
.url { display: flex; align-items: baseline; gap: 1.3mm; }
.url + .url { margin-top: 1.1mm; }
.url-label { flex: none; font-family: "CardKai", "KaiTi", serif; font-size: 5.7pt; letter-spacing: .06em; color: #8b7761; }
.url-value { font-family: Georgia, "Times New Roman", serif; letter-spacing: 0; word-break: break-all; }
@media print { html, body { background: #fff; } body { display: block; padding: 0; } .card { box-shadow: none; margin: 0 auto; } }
`;

const urls = `
  <footer class="urls">
    <div class="url"><span class="url-label">正式站</span><span class="url-value">${OFFICIAL}</span></div>
    <div class="url"><span class="url-label">备用站</span><span class="url-value">${MIRROR}</span></div>
  </footer>`;

// ---------------- greeting side ----------------
const frontCss = `
.face-hello { padding-top: 8mm; }
.hello-to { margin-top: 4.2mm; font-family: "CardBrush", "CardKai", serif; font-size: 19pt; line-height: 1; letter-spacing: .2em; text-indent: .2em; color: #5a493a; }
.hello-title { margin-top: 1.7mm; font-family: "CardBrush", "CardKai", serif; font-size: 41pt; line-height: 1.08; letter-spacing: .03em; text-indent: .03em; white-space: nowrap; color: #352a21; }
.hello-rule { display: flex; align-items: center; gap: 2mm; width: 44mm; margin: 2.5mm 0 3.1mm; color: #b4513a; }
.hello-rule span { flex: 1; height: 1px; background: rgba(180,81,58,.45); }
.hello-rule i { font-style: normal; font-size: 8pt; line-height: 1; opacity: .82; }
.face-hello .tap { font-size: 9.4pt; line-height: 1.5; letter-spacing: .01em; color: #5a493a; }
.face-hello .surprise { margin-top: 1.35mm; font-family: "CardBrush", "CardKai", serif; font-size: 17.2pt; line-height: 1.25; letter-spacing: .08em; color: #b4513a; }
.tap-art { width: 27mm; height: 19mm; margin-top: 1.6mm; flex: none; }
`;
const frontHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>小敏，生日快乐 · 贺卡正面</title>
<style>${baseCss}${frontCss}</style>
</head>
<body>
<div class="card face-hello">
  <div class="tiny">HAPPY BIRTHDAY · 2026.12.22</div>
  <div class="hello-to">小敏</div>
  <h1 class="hello-title">生日快乐</h1>
  <div class="hello-rule" aria-hidden="true"><span></span><i>✦</i><span></span></div>
  <p class="tap">用手机背面轻轻碰一碰这张卡片</p>
  <p class="surprise">有份小惊喜在等你</p>
  <svg class="tap-art" viewBox="0 0 140 100" aria-hidden="true">
    <g fill="none" stroke="#8e7258" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="25" y="21" width="30" height="58" rx="6" transform="rotate(-14 40 50)"/>
      <path d="M35 69h6" transform="rotate(-14 40 50)"/>
    </g>
    <g fill="none" stroke="#b4513a" stroke-width="2.4" stroke-linecap="round">
      <path d="M72 38c6.4 9 6.4 21 0 30"/>
      <path d="M81 31c10 13 10 30 0 43" opacity=".75"/>
      <path d="M90 24c14 18 14 40 0 57" opacity=".45"/>
    </g>
    <path d="M111 25l2.8 7 7 2.8-7 2.8-2.8 7-2.8-7-7-2.8 7-2.8z" fill="#b4513a" opacity=".72"/>
    <circle cx="20" cy="37" r="1.8" fill="#b4513a" opacity=".4"/>
  </svg>
${urls}
</div>
</body>
</html>
`;
writeFileSync(path.join(dir, '生日贺卡_正面.html'), frontHtml, 'utf8');

// ---------------- backup-QR side ----------------
const backCss = `
.face-backup { padding-top: 7.4mm; }
.face-backup .star { position: absolute; top: 5mm; right: 6.6mm; color: #b4513a; font-size: 11pt; opacity: .7; }
.face-backup h1 { margin: 3.5mm 0 1mm; font-family: "CardKai", "KaiTi", serif; font-size: 17.5pt; line-height: 1.2; letter-spacing: .08em; }
.face-backup p { font-size: 9.3pt; line-height: 1.6; color: #5a493a; }
.face-backup .qr { margin: 3.1mm 0 2.1mm; padding: 1.8mm; background: #fffaf0; border: 1px solid rgba(90,70,50,.16); border-radius: 1.8mm; }
.face-backup .qr img { display: block; width: 42mm; height: 42mm; }
`;
const backHtml = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>备用入口小卡片（打印用）</title>
<style>${baseCss}${backCss}</style>
</head>
<body>
<div class="card face-backup">
  <span class="star" aria-hidden="true">✦</span>
  <div class="tiny">ONE MORE WAY TO OPEN IT</div>
  <h1>碰一碰没打开？</h1>
  <p>扫这里，一样的信和地图。</p>
  <div class="qr"><img src="${qr}" alt="打开贺卡备用入口的二维码"></div>
  <p>把手机轻轻对准二维码就好</p>
  ${urls}
</div>
</body>
</html>
`;
writeFileSync(path.join(dir, '备用入口卡片.html'), backHtml, 'utf8');
console.log('wrote 交付/生日贺卡_正面.html + 交付/备用入口卡片.html (fonts', brush.length, '+', kai.length, 'bytes)');
console.log('official:', OFFICIAL);
console.log('mirror:  ', MIRROR);
