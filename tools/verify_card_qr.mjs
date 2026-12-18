import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
try {
  await page.goto(pathToFileURL(path.resolve('交付/备用入口卡片.html')).href, { waitUntil: 'load' });
  const res = await page.evaluate(async () => {
    if (!('BarcodeDetector' in window)) return { supported: false };
    const img = document.querySelector('.qr img');
    if (!img.complete) await new Promise((r) => { img.onload = r; });
    const bd = new BarcodeDetector({ formats: ['qr_code'] });
    const codes = await bd.detect(img);
    return { supported: true, values: codes.map((c) => c.rawValue) };
  });
  console.log(JSON.stringify(res));
} catch (e) {
  console.log('QR verify not available:', e.message);
} finally {
  await browser.close();
}
