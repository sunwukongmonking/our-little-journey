// Render both card faces to print-quality PNGs (Chrome, 4x CSS pixels ≈ 384 dpi at A7).
import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const jobs = [
  ['交付/生日贺卡_正面.html', '交付/生日贺卡_正面.png'],
  ['交付/备用入口卡片.html', '交付/备用入口卡片.png'],
];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 560, height: 760 }, deviceScaleFactor: 4 });
try {
  for (const [html, png] of jobs) {
    const page = await context.newPage();
    await page.goto(pathToFileURL(path.resolve(html)).href, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const info = await page.evaluate(() => {
      const card = document.querySelector('.card').getBoundingClientRect();
      const urls = document.querySelector('.urls').getBoundingClientRect();
      return {
        card: [Math.round(card.width), Math.round(card.height)],
        urlsBottom: Math.round(urls.bottom), cardBottom: Math.round(card.bottom),
        fits: urls.bottom <= card.bottom + 0.5,
        brush: document.fonts.check('20px CardBrush'),
        kai: document.fonts.check('12px CardKai'),
      };
    });
    await page.locator('.card').screenshot({ path: png });
    console.log(png, JSON.stringify(info));
    await page.close();
  }
} finally {
  await browser.close();
}
