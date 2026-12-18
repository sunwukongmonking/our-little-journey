// Fresh-browser check of the real GitHub Pages URL (mobile viewport).
import { chromium } from 'playwright';

const url = 'https://sunwukongmonking.github.io/our-little-journey/?live=' + Date.now();
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 2 });
const page = await context.newPage();
try {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.locator('#letter-close').waitFor({ state: 'visible', timeout: 30000 });
  const sig = (await page.locator('.letter-signature').innerText()).trim();
  const text = await page.locator('#letter-layer').innerText();
  console.log('signature:', sig, '| no旧称呼:', !text.includes('我的小敏') && !text.includes('永远爱你的'), '| no signoff element:', (await page.locator('.letter-signoff').count()) === 0);
  await page.screenshot({ path: 'C:/Users/sunwukong/Downloads/heka-live-mobile-letter-final.png' });

  await page.locator('#letter-close').click();
  await page.locator('#letter-layer').waitFor({ state: 'hidden' });
  await page.locator('.city-pin[data-city-id="changsha"]').click();
  await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
  console.log('city:', (await page.locator('#city-title').textContent()).trim(),
    '| center:', (await page.locator('.city-switch.is-center').innerText()).trim(),
    '| sides:', (await page.locator('.city-switch.is-side').allInnerTexts()).map(s => s.trim()).join(','));
  await page.locator('.city-switch.is-left').click();
  await page.waitForFunction(() => document.querySelector('#city-title').textContent === '天津');
  await page.waitForTimeout(800);
  console.log('after left click:', (await page.locator('.city-switch.is-center').innerText()).trim(), '| pins', await page.locator('.spot-pin').count());
  await page.screenshot({ path: 'C:/Users/sunwukong/Downloads/heka-live-mobile-city-final.png' });
} finally {
  await browser.close();
}
