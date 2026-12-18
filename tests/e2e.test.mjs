import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../tools/serve.mjs';
import data from '../site/data/trips.js';

let server;
let browser;

before(async () => {
  server = await startServer({ port: 0 });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function openApp(width = 390, height = 844, extra = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 700, ...extra });
  const page = await context.newPage();
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.locator('#letter-close').waitFor({ state: 'visible' });
  return { context, page };
}

async function closeLetter(page) {
  await page.locator('#letter-close').click();
  await page.locator('#letter-layer').waitFor({ state: 'hidden' });
}

async function openCity(page, cityId) {
  await page.locator(`.city-pin[data-city-id="${cityId}"]`).click();
  await page.locator('#city-view').waitFor({ state: 'visible' });
  await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
}

test('首屏是信，可合上、重读、Esc 关闭', async () => {
  const { context, page } = await openApp();
  try {
    assert.equal(await page.locator('#letter-layer').isVisible(), true);
    assert.ok((await page.locator('#letter-layer').innerText()).includes(data.letter.paragraphs[0]));
    assert.equal(await page.locator('#app').getAttribute('aria-hidden'), 'true');
    await page.locator('#letter-close').click();
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#app').getAttribute('aria-hidden'), null);
    await page.locator('#open-letter').click();
    await page.locator('#letter-layer').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
  } finally {
    await context.close();
  }
});

test('合上信是总览，三枚城市图钉可进入并返回', async () => {
  const { context, page } = await openApp();
  try {
    await closeLetter(page);
    assert.equal(await page.locator('#overview').isVisible(), true);
    assert.equal(await page.locator('.city-pin').count(), data.cities.length);
    assert.ok((await page.locator('#overview-count').innerText()).includes('18 个地方'));
    const first = data.cities[0];
    await openCity(page, first.id);
    assert.equal((await page.locator('#city-title').textContent()).trim(), first.name);
    await page.locator('#back-overview').click();
    await page.locator('#overview').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#city-view').isVisible(), false);
  } finally {
    await context.close();
  }
});

test('城市地图有对应标点，缩放按钮与复位有效', async () => {
  const { context, page } = await openApp();
  try {
    await closeLetter(page);
    const city = data.cities[1];
    await openCity(page, city.id);
    assert.equal((await page.locator('#city-title').textContent()).trim(), city.name);
    assert.equal(await page.locator('#city-map .spot-pin').count(), city.spots.length);
    const readZoom = () => page.locator('#city-map').getAttribute('data-zoom').then(Number);
    const z0 = await readZoom();
    await page.locator('#zoom-in').click();
    await page.waitForFunction((z) => Number(document.querySelector('#city-map').dataset.zoom) > z, z0);
    assert.ok((await readZoom()) > z0);
    await page.locator('#zoom-reset').click();
    await page.waitForFunction((z) => Math.abs(Number(document.querySelector('#city-map').dataset.zoom) - z) < 0.01, z0);
    await page.locator('#zoom-out').click();
    await page.waitForTimeout(450);
    assert.equal(await readZoom(), z0, '整城视图是最小缩放，不能再缩小');
    await page.locator('#zoom-in').click();
    await page.waitForFunction((z) => Number(document.querySelector('#city-map').dataset.zoom) > z, z0);
    await page.locator('#zoom-out').click();
    await page.waitForFunction((z) => Math.abs(Number(document.querySelector('#city-map').dataset.zoom) - z) < 0.01, z0);
    await page.locator('#zoom-reset').click();
    await page.locator('#back-overview').click();
    await page.locator('#overview').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#city-view').isVisible(), false);
  } finally {
    await context.close();
  }
});

test('二级页面顶部可循环切换城市：两侧名字更小更灰，点击后有动画且切换成功', async () => {
  const { context, page } = await openApp();
  try {
    await closeLetter(page);
    await openCity(page, 'changsha');
    const track = page.locator('#city-switcher');
    const center = page.locator('#city-switcher .city-switch.is-center');
    assert.equal((await center.innerText()).trim(), '长沙');
    assert.equal(await track.locator('.city-switch').count(), 3);
    assert.equal(await track.locator('.city-switch.is-side').count(), 2);
    const sideTexts = (await track.locator('.city-switch.is-side').allInnerTexts()).map((t) => t.trim());
    assert.deepEqual(sideTexts.sort(), ['天津', '重庆'].sort());

    const styles = await page.evaluate(() => {
      const c = document.querySelector('#city-switcher .city-switch.is-center');
      const s = document.querySelector('#city-switcher .city-switch.is-side');
      return { center: getComputedStyle(c).color, side: getComputedStyle(s).color, cTransform: getComputedStyle(c).transform, sTransform: getComputedStyle(s).transform, transition: getComputedStyle(s).transitionProperty };
    });
    assert.notEqual(styles.center, styles.side, '两侧城市颜色应更淡更灰');
    assert.notEqual(styles.cTransform, styles.sTransform, '两侧城市应缩得更小');
    assert.ok(styles.transition.includes('color'));

    // 点左边（天津）：它滑到中间；动画结束后依然恰好三个名字
    await track.locator('.city-switch.is-left').click();
    await page.waitForFunction(() => document.querySelector('#city-title').textContent === '天津');
    await page.waitForTimeout(760);
    assert.equal((await page.locator('#city-switcher .city-switch.is-center').innerText()).trim(), '天津');
    assert.equal(await page.locator('#city-switcher .city-switch').count(), 3);
    assert.equal(await page.locator('#city-map .spot-pin').count(), data.cities[0].spots.length);
    assert.equal((await page.locator('.city-switch.is-left').innerText()).trim(), '重庆');
    assert.equal((await page.locator('.city-switch.is-right').innerText()).trim(), '长沙');

    // 再点右边（长沙）：又滚回原来的城市，标点也换成长沙的 4 个
    await page.locator('.city-switch.is-right').click();
    await page.waitForFunction(() => document.querySelector('#city-title').textContent === '长沙');
    await page.waitForTimeout(760);
    assert.equal((await page.locator('#city-switcher .city-switch.is-center').innerText()).trim(), '长沙');
    assert.equal(await page.locator('#city-switcher .city-switch').count(), 3);
    assert.equal(await page.locator('#city-map .spot-pin').count(), data.cities[1].spots.length);
  } finally {
    await context.close();
  }
});

test('反复进出不同城市，标点数量正确不累积', async () => {
  const { context, page } = await openApp();
  try {
    await closeLetter(page);
    for (const id of [data.cities[0].id, data.cities[2].id, data.cities[0].id]) {
      await openCity(page, id);
      const city = data.cities.find((c) => c.id === id);
      assert.equal(await page.locator('.spot-pin').count(), city.spots.length);
      await page.locator('#back-overview').click();
      await page.locator('#overview').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#city-view').isVisible(), false);
    }
  } finally {
    await context.close();
  }
});

test('点标点开回忆卡，可翻图、坏图兜底，Esc 关闭并归还焦点', async () => {
  const { context, page } = await openApp();
  try {
    await closeLetter(page);
    const city = data.cities[1];
    await openCity(page, city.id);
    const spot = city.spots.find((s) => s.photos.length > 1) || city.spots[0];
    const pin = page.locator(`.spot-pin[data-spot-id="${spot.id}"]`);
    await pin.click();
    await page.locator('#memory-sheet').waitFor({ state: 'visible' });
    assert.equal((await page.locator('#sheet-title').innerText()).trim(), spot.name);
    assert.equal((await page.locator('#sheet-note').innerText()).trim(), spot.photos[0].caption);
    const src = () => page.locator('#sheet-photo').getAttribute('src');
    assert.ok((await src()).endsWith(spot.photos[0].src));
    if (spot.photos.length > 1) {
      await page.locator('#sheet-next').click();
      assert.ok((await src()).endsWith(spot.photos[1].src));
      assert.match(await page.locator('#sheet-count').innerText(), /2\s*\/\s*\d+/);
    }
    await page.locator('#sheet-photo').evaluate((img) => img.dispatchEvent(new Event('error')));
    assert.equal(await page.locator('#sheet-fallback').isVisible(), true);
    await page.locator('#sheet-prev').click();
    assert.equal(await page.locator('#sheet-fallback').isVisible(), false);
    await page.keyboard.press('Escape');
    await page.locator('#memory-sheet').waitFor({ state: 'hidden' });
    assert.equal(await pin.evaluate((el) => el === document.activeElement), true);
  } finally {
    await context.close();
  }
});

test('桌面回忆卡在右侧；手机在底部', async () => {
  {
    const { context, page } = await openApp(1280, 900);
    try {
      await closeLetter(page);
      await openCity(page, data.cities[1].id);
      await page.locator('.spot-pin').first().click();
      await page.locator('#memory-sheet').waitFor({ state: 'visible' });
      await page.waitForTimeout(400);
      const box = await page.locator('#memory-sheet').boundingBox();
      assert.ok(box.x > 1280 / 2, `desktop sheet x=${box.x}`);
    } finally {
      await context.close();
    }
  }
  {
    const { context, page } = await openApp();
    try {
      await closeLetter(page);
      await openCity(page, data.cities[1].id);
      await page.locator('.spot-pin').first().click();
      await page.locator('#memory-sheet').waitFor({ state: 'visible' });
      await page.waitForTimeout(400);
      const box = await page.locator('#memory-sheet').boundingBox();
      assert.ok(box.y > 844 * 0.2 && box.y + box.height <= 844 + 2, `mobile sheet ${JSON.stringify(box)}`);
    } finally {
      await context.close();
    }
  }
});

test('360 小屏不横向溢出，信在大字号下仍可滚动够到按钮', async () => {
  const { context, page } = await openApp(360, 640);
  try {
    await page.evaluate(() => { document.documentElement.style.fontSize = '22px'; });
    const btn = page.locator('#letter-close');
    await btn.scrollIntoViewIfNeeded();
    const bb = await btn.boundingBox();
    assert.ok(bb && bb.y + bb.height <= 641 && bb.x >= 0 && bb.x + bb.width <= 361);
    await btn.click();
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await openCity(page, data.cities[1].id);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    const touchAction = await page.locator('#city-map').evaluate((el) => getComputedStyle(el).touchAction);
    assert.equal(touchAction, 'none');
  } finally {
    await context.close();
  }
});

test('减少了动态效果时过渡近乎为零', async () => {
  const { context, page } = await openApp(390, 844, { reducedMotion: 'reduce' });
  try {
    const d = await page.locator('#letter-paper').evaluate((el) => getComputedStyle(el).transitionDuration);
    assert.ok(d.split(',').every((v) => parseFloat(v) < 0.05), d);
  } finally {
    await context.close();
  }
});

test('运行时不发出本站之外的请求', async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await context.newPage();
  const external = [];
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (!['127.0.0.1', 'localhost'].includes(u.hostname)) external.push(req.url());
  });
  try {
    await page.goto(server.url, { waitUntil: 'networkidle' });
    await closeLetter(page);
    await openCity(page, data.cities[2].id);
    await page.locator('.spot-pin').first().click();
    await page.locator('#memory-sheet').waitFor({ state: 'visible' });
    await page.waitForTimeout(300);
    assert.deepEqual(external, []);
  } finally {
    await context.close();
  }
});
