// Fresh-browser check of the public Netlify mirror (mobile viewport).
import { chromium } from 'playwright';

const url = 'https://cheery-clafoutis-424d95.netlify.app/?mirror=' + Date.now();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 });
const page = await context.newPage();
const bad = [];
page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
try {
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.locator('#letter-close').waitFor({ state: 'visible', timeout: 30000 });
  console.log('ready in', Date.now() - t0, 'ms | signature:', (await page.locator('.letter-signature').innerText()).trim());
  await page.locator('#letter-close').click();
  await page.locator('#letter-layer').waitFor({ state: 'hidden' });
  await page.locator('.city-pin[data-city-id="changsha"]').click();
  await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
  await page.waitForFunction(() => { const im = document.querySelector('#city-map img.city-base'); return im && im.complete && im.naturalWidth > 0; }, null, { timeout: 60000 });
  const map = await page.locator('#city-map img.city-base').evaluate((im) => [im.naturalWidth, im.naturalHeight]);
  console.log('map loaded:', map, '| pins:', await page.locator('.spot-pin').count());
  await page.locator('.spot-pin[data-spot-id="juzizhou"]').click();
  await page.locator('#memory-sheet').waitFor({ state: 'visible' });
  await page.waitForFunction(() => { const im = document.querySelector('#sheet-photo'); return im && im.complete && im.naturalWidth > 0; }, null, { timeout: 60000 });
  console.log('photo loaded:', await page.locator('#sheet-photo').evaluate((im) => [im.naturalWidth, im.naturalHeight]), '| title:', (await page.locator('#sheet-title').innerText()).trim());
  console.log('bad responses:', bad);
  await page.screenshot({ path: 'C:/Users/sunwukong/Downloads/heka-netlify-check.png' });
} catch (e) {
  console.log('MIRROR CHECK FAILED:', e.message);
  console.log('bad responses:', bad);
  process.exitCode = 1;
} finally {
  await browser.close();
}
