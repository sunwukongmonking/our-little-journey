import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [target, out, w = '1000', h = '760'] = process.argv.slice(2);
if (!target) { console.error('usage: node tools/shot-url.mjs <file-or-url> <out.png> [w h]'); process.exit(1); }
const url = /^https?:/.test(target) ? target : pathToFileURL(path.resolve(target)).href;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
try {
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.waitForTimeout(900);
  await page.screenshot({ path: out });
  console.log('saved', out);
} finally {
  await browser.close();
}
