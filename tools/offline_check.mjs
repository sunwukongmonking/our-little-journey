// Open the single-file offline HTML through file:// and run through the flow.
import { chromium } from 'playwright';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const file = path.resolve('交付', '给小敏的生日贺卡.html');
const url = pathToFileURL(file).href;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 });
const page = await context.newPage();
const remoteRequests = [];
const errors = [];
page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) remoteRequests.push(r.url()); });
page.on('pageerror', (e) => errors.push(String(e)));
try {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.locator('#letter-close').waitFor({ state: 'visible', timeout: 20000 });
  const sig = (await page.locator('.letter-signature').innerText()).trim();
  const text = await page.locator('#letter-layer').innerText();
  console.log('file url loads; signature =', sig, '| no old wording =', !text.includes('我的小敏') && !text.includes('永远爱你的'));
  await page.screenshot({ path: 'C:/Users/sunwukong/Downloads/heka-offline-letter-final.png' });

  await page.locator('#letter-close').click();
  await page.locator('#letter-layer').waitFor({ state: 'hidden' });
  await page.locator('.city-pin[data-city-id="changsha"]').click();
  await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
  await page.waitForTimeout(900);
  const mapNatural = await page.locator('#city-map img.city-base').evaluate((im) => [im.complete, im.naturalWidth, im.naturalHeight]);
  console.log('changsha map natural:', mapNatural, '| pins:', await page.locator('.spot-pin').count());

  await page.locator('.spot-pin[data-spot-id="juzizhou"]').click();
  await page.locator('#memory-sheet').waitFor({ state: 'visible' });
  await page.waitForTimeout(600);
  const photo = await page.locator('#sheet-photo').evaluate((im) => [im.complete, im.naturalWidth, im.naturalHeight]);
  console.log('photo:', photo, '| title:', (await page.locator('#sheet-title').innerText()).trim());
  await page.locator('#sheet-next').click();
  console.log('second photo:', await page.locator('#sheet-photo').evaluate((im) => [im.complete, im.naturalWidth, im.naturalHeight]));
  await page.keyboard.press('Escape');
  await page.locator('#memory-sheet').waitFor({ state: 'hidden' });
  await page.locator('.city-switch.is-left').click();
  await page.waitForFunction(() => document.querySelector('#city-title').textContent === '天津');
  await page.waitForTimeout(800);
  console.log('after switcher left: center =', (await page.locator('.city-switch.is-center').innerText()).trim(), '| pins:', await page.locator('.spot-pin').count());
  await page.screenshot({ path: 'C:/Users/sunwukong/Downloads/heka-offline-city-final.png' });

  console.log('remote requests:', remoteRequests, '| page errors:', errors);
  if (remoteRequests.length || errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
