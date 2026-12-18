// Generate the printable backup card + QR PNG.  Usage: node tools/make_qr.mjs <url>
import QRCode from 'qrcode';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url = process.argv[2] || 'https://sunwukongmonking.github.io/our-little-journey/';
const dir = path.join(root, '交付');
mkdirSync(dir, { recursive: true });

await QRCode.toFile(path.join(dir, '备用二维码.png'), url, {
  errorCorrectionLevel: 'M', margin: 3, width: 1200,
  color: { dark: '#352a21', light: '#fffaf0' },
});

const qr = await QRCode.toDataURL(url, {
  errorCorrectionLevel: 'M', margin: 2, width: 720,
  color: { dark: '#352a21', light: '#fffaf0' },
});
const pretty = url.replace(/^https?:\/\//, '');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>备用入口小卡片（打印用）</title>
<style>
  @page { size: A7; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #e9e0d0; }
  body { display: flex; justify-content: center; padding: 24px; }
  .card {
    position: relative; width: 74mm; height: 105mm; overflow: hidden;
    display: flex; flex-direction: column; align-items: center;
    padding: 8mm 6mm 6mm; text-align: center;
    background: #fffaf0; color: #352a21; border: 1px solid #cbb894;
    font-family: "Kaiti SC", "STKaiti", "KaiTi", "WenKai", serif;
    box-shadow: 0 10px 30px rgba(60,40,20,.18);
  }
  .card::before { content: ""; position: absolute; inset: 3mm; border: 1px dashed rgba(140,110,75,.45); border-radius: 2mm; pointer-events: none; }
  .tiny { position: relative; font-family: Georgia, "Times New Roman", serif; font-size: 7pt; letter-spacing: .22em; color: #8b7761; }
  h1 { position: relative; margin: 4.5mm 0 1.2mm; font-weight: 400; font-size: 17pt; letter-spacing: .06em; }
  p { position: relative; margin: 0; font-size: 9.5pt; line-height: 1.6; color: #5a493a; }
  .qr { position: relative; margin: 3.6mm 0 2.2mm; padding: 2mm; background: #fffaf0; border: 1px solid rgba(90,70,50,.18); border-radius: 2mm; }
  .qr img { display: block; width: 44mm; height: 44mm; }
  .url { position: relative; margin-top: 1mm; max-width: 60mm; font-family: Georgia, serif; font-size: 6.3pt; letter-spacing: .01em; color: #8b7761; overflow-wrap: anywhere; }
  .star { position: absolute; top: 5mm; right: 7mm; color: #b4513a; font-size: 12pt; opacity: .7; }
  @media print { html, body { background: #fff; } body { padding: 0; } .card { box-shadow: none; } }
</style>
</head>
<body>
  <div class="card">
    <span class="star">✦</span>
    <div class="tiny">ONE MORE WAY TO OPEN IT</div>
    <h1>碰一碰没打开？</h1>
    <p>扫这里，一样的信和地图。</p>
    <div class="qr"><img src="${qr}" alt="打开贺卡网页的二维码"></div>
    <p>把手机轻轻对准二维码就好</p>
    <div class="url">${pretty}</div>
  </div>
</body>
</html>
`;
writeFileSync(path.join(dir, '备用入口卡片.html'), html, 'utf8');
console.log('QR for', url);
console.log('wrote 交付/备用二维码.png and 交付/备用入口卡片.html');
