# 生日贺卡网页 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. （也可用 subagent-driven-development；本次时间紧，推荐 executing-plans。）

**Goal:** 做出一个 NFC 一碰即开的手绘风生日贺卡静态网页：先是一封短信；合上后是中国总览与长沙 / 重庆 / 天津三张可拖动缩放的手绘城市地图；每城多个标点，点开看照片和当时的话。

**Architecture:** `site/` 就是可部署的纯静态成品：一个 `index.html` + 原生 CSS / ES modules + 本地 Leaflet 1.9.4 + 本地 SVG 手绘地图 + 本地 WebP 照片与字体，运行时零第三方请求。全部内容（信、城市、标点、照片、文案）集中在 `site/data/trips.js`。`tools/` 放本地服务器、地图生成、照片压缩、内容检查、二维码；`tests/` 用 Node 内置测试器 + Playwright 做单元与端到端测试。

**Tech Stack:** HTML / CSS / 原生 ES modules；Leaflet 1.9.4（本地，`CRS.Simple` + `L.svgOverlay`）；Node 24（`node --test`、Playwright、d3-geo 仅构建时）；Python 3.14 + Pillow（照片）；fonttools（字体子集，如需要）；OSM Overpass（仅构建时取数）。

**Spec:** `D:\临时工作\贺卡\设计说明.md`

**Deadline:** 生日是 **2026-12-22**。今天 12-18。目标：12-19 晚之前有一个可访问的线上 URL（NFC 贴纸 12-19 到货，用户用安卓手机写入）；12-20 晚之前真实内容上线；12-21 用真机验证主入口 + 备用入口并写卡、封盒。内容之后还能改，URL 不变。

**Environment:** 本机 `node` / `npm` 不在 PATH。用：
`C:\Users\sunwukong\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe`；
pnpm 用 `node C:\Users\sunwukong\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs …`；
Python 用 `C:\Users\sunwukong\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`（已装 Pillow）。
本机 Chrome 在 `C:\Program Files\Google\Chrome\Application\chrome.exe`，Playwright 用 `chromium.launch({ channel: 'chrome' })` 即可，不必下载浏览器（缓存里还有 chromium-1248）。
项目根目录：`D:\临时工作\贺卡`。下面的相对路径都相对于它。

## Global Constraints

- 只读静态页：没有后台、账号、登录、数据库、编辑功能、访问统计、分享按钮、背景音乐。
- 除了加载本站资源，运行时不发任何第三方请求：Leaflet、字体、地图 SVG、照片、二维码（备用卡上）全部本地。不引 CDN、不调用在线地图 API。
- 中文优先，`<html lang="zh-CN">`；手机优先（参考 390×844，兼容 360×640–430×932，桌面 1280+）。
- 兼容底线：iOS 15+ Safari / 微信内置浏览器，Android 8+ Chrome / 微信内置浏览器；只用成熟 Web 能力。
- 所有可点区域 ≥ 44×44px；有清晰 `:focus-visible`；尊重 `prefers-reduced-motion: reduce`（大动画关闭）。
- 页面 `<meta name="robots" content="noindex, nofollow">`，根目录 `robots.txt` 写 `User-agent: * / Disallow: /`。不发统计。
- 站点内只放成品素材：`site/` 会被公开（GitHub Pages 免费版要求公开仓库）。原图、草稿、没用上的照片放 `素材/`（.gitignore 排除），不进仓库。
- 城市地图 SVG 统一 `viewBox="0 0 1200 1600"`、`data-city="<id>"`；标点坐标用 0–1 的归一化值（x 向右、y 向下）。总览 SVG `viewBox="0 0 1000 760"`。
- 照片：长边 ≤ 1600px，WebP quality 80，单张目标 ≤ 300KB（硬上限 350KB）；剥离 EXIF / 位置信息；每张必须有 alt 文字。
- 首屏（信 + 总览）≤ 2MB；城市地图尺寸目标 ≤ 500KB/张；照片进入城市/打开回忆卡时再加载（`loading="lazy"` 或 JS 换 src）。
- 重要文案（按钮）固定为：`收好这封信，去看看我们走过的地方`。
- 占位内容一律包含 `【占位】` 三个字；`tools/check-content.mjs` 会拒绝它，防止把占位内容发上线。
- 时间：每个任务的测试必须通过后，再做下一个任务。不扩大范围；任何新增想法写进 `docs/ideas.md`，不阻塞 12-22。

## Review Focus

1. **照片坏了 / 特别高或特别窄** → 不能撑破卡片或显示破图标；加载失败有占位文案。测试放在 Task 6。
2. **超长地点名、长段落、一个城市 6–8 个标点** → 标题不溢出、回忆卡可滚动、标点仍可点。测试放在 Task 9。
3. **360×640 小屏 + 系统大字号** → 信的按钮和回忆卡仍够得着、能滚动。测试放在 Task 9。
4. **反复进出城市 / 反复开关回忆卡 / 先开信再关** → 标点不重复、旧卡片内容不乱入、焦点不丢。测试放在 Task 5、6。
5. **触屏手势冲突** → 地图内双指是缩放地图而不是放大整页；卡片内滚动不带动地图。自动检查放在 Task 9，真机检查放在 Task 10。

---
## 文件地图（任务开始前先看全貌）

```
贺卡/
  package.json  .gitignore  README.md  设计说明.md
  docs/superpowers/plans/2026-12-18-birthday-card.md   ← 本文件
  site/
    index.html
    robots.txt
    assets/
      css/style.css
      js/  app.js  letter.js  overview.js  city-map.js  sheet.js  model.js  gallery.js
      vendor/leaflet/  leaflet.js  leaflet.css  LICENSE  images/*
      maps/  overview.svg  changsha.svg  chongqing.svg  tianjin.svg
      photos/<city>/<spot>-01.webp …
      fonts/  wenkai-subset.woff2  LICENSE…
      favicon.svg
    data/trips.js
  tools/  serve.mjs  build-maps.mjs  build-overview.mjs  process_photos.py
          build_fonts.py  check-content.mjs  make_qr.mjs  screenshots.mjs
  tests/  smoke.test.mjs  unit.test.mjs  map-art.test.mjs  e2e.test.mjs
  .github/workflows/pages.yml   netlify.toml
  交付/  NFC与上线说明.md  备用二维码.png  备用入口卡片.html
```

必需 DOM id（测试会用到，别改名）：

| 区域 | id / class |
|---|---|
| 信封层 | `#letter-layer`、`#letter-close`、`#letter-paper` |
| 主内容 | `#app`（信封打开时 `inert` + `aria-hidden="true"`） |
| 总览 | `#overview`、`#overview-map`、`#overview-count`、`#overview-title`、`#overview-subtitle`、`#open-letter`、`.city-pin[data-city-id]` |
| 城市 | `#city-view`、`#city-title`、`#city-dates`、`#city-map`、`#back-overview`、`#zoom-in`、`#zoom-out`、`#zoom-reset`、`.spot-pin`（带 `data-spot-id`） |
| 回忆卡 | `#memory-sheet`、`#sheet-close`、`#sheet-title`、`#sheet-note`、`#sheet-date`、`#sheet-photo`、`#sheet-prev`、`#sheet-next`、`#sheet-count`、`#sheet-dots`、`#sheet-fallback` |

`site/data/trips.js` 的形状（`export default` 一个对象；英文键，内容中文）：

```js
export default {
  letter: {
    to: "给我最爱的 XX：",
    paragraphs: ["第一段……", "第二段……"],
    signoff: "永远爱你的",
    signature: "XX",
    date: "2026.12.22"
  },
  overviewTitle: "我们走过的地方",
  overviewSubtitle: "点一座城市，翻开那几天",
  cities: [
    {
      id: "changsha", name: "长沙", dateLabel: "2025 · 春",
      overview: { x: 0.52, y: 0.64 },          // 0–1，相对总览图（总览 svg viewBox 1000×760）
      map: "assets/maps/changsha.svg",
      spots: [
        {
          id: "juzizhou", name: "橘子洲", x: 0.42, y: 0.68,
          dateLabel: "2025.04", note: "……",
          photos: [ { src: "assets/photos/changsha/juzizhou-01.webp", alt: "在橘子洲头的合影" } ]
        }
      ]
    }
  ]
};
```

---

### Task 1: 工程骨架、本地静态服务器、测试底座

**Files:**
- Create: `package.json`, `.gitignore`, `tools/serve.mjs`, `tests/smoke.test.mjs`, `site/index.html`（最小占位）
- Test: `tests/smoke.test.mjs`

**Interfaces:**
- `tools/serve.mjs` 导出 `export async function startServer({ root, port = 4173 } = {}) → Promise<{ url, port, close }>`。
  - `root` 默认 `fileURLToPath(new URL('../site/', import.meta.url))`；`port: 0` 让系统挑空端口；`url` 形如 `http://127.0.0.1:PORT`。
  - `GET /` → `site/index.html`（200，`content-type: text/html; charset=utf-8`）；按扩展名给 css/js/mjs/json/svg/webp/png/jpg/woff2/ico 正确的 MIME；未知路径 404；路径穿越（`..`）拒绝；目录不列目录。
  - 直接运行（`node tools/serve.mjs`）时监听 4173 并打印 `http://127.0.0.1:4173`。
- `package.json`：`"private": true, "type": "module"`，scripts：`serve` / `test` / `test:e2e` / `check`；devDependencies 先加 `playwright`（`pnpm add -D playwright`，用上面的 pnpm 路径）。
- `.gitignore`：`node_modules/`、`tools/cache/`、`素材/`、`tests/screenshots/`。

- [ ] **Step 1：写失败测试 `tests/smoke.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../tools/serve.mjs';

test('serves index.html and 404s unknown paths', async () => {
  const s = await startServer({ port: 0 });
  try {
    const home = await fetch(`${s.url}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type') ?? '', /text\/html/);
    const miss = await fetch(`${s.url}/missing.txt`);
    assert.equal(miss.status, 404);
    const traversal = await fetch(`${s.url}/..%2f设计说明.md`);
    assert.ok([403, 404].includes(traversal.status));
  } finally { await s.close(); }
});
```

- [ ] **Step 2：运行 `node --test tests/smoke.test.mjs`** → 预期 FAIL：`ERR_MODULE_NOT_FOUND`（tools/serve.mjs 不存在）。
- [ ] **Step 3：实现** `tools/serve.mjs`、`package.json`、`.gitignore`，以及一个能打开的最小 `site/index.html`（UTF-8、`lang="zh-CN"`、包含 `我们走过的地方` 占位标题即可）。
- [ ] **Step 4：运行 `node --test tests/smoke.test.mjs`** → 预期 PASS。
- [ ] **Step 5：提交** — `git init`（若未初始化），提交 `chore: static site skeleton and dev server`。

---

### Task 2: 数据模型、校验、占位内容

**Files:**
- Create: `site/assets/js/model.js`, `site/data/trips.js`, `tests/unit.test.mjs`
- Modify: `site/index.html`（不变即可）

**Interfaces（`site/assets/js/model.js`）:**
```js
export const CITY_MAP = Object.freeze({ width: 1200, height: 1600 });
export function validateTrips(data): string[]   // [] 表示通过；否则每条是一个带路径的中文问题描述
export function totalSpots(data): number        // 所有城市 spots 数量之和
export function getCity(data, id): object | null
```

**校验规则（`validateTrips`）：** 收集所有问题，不提前返回。
- `letter.to`、`signoff`、`signature`、至少一段非空 `paragraphs`；`overviewTitle` 非空。
- `cities` 至少 1 项；城市 `id` 匹配 `/^[a-z0-9-]+$/` 且唯一；`name`、`map` 非空；`overview.x`、`overview.y` 为 0–1 的有限数。
- 每城 `spots` 至少 1 项；城内 `id` 唯一且匹配 `/^[a-z0-9-]+$/`；`name`、`note` 非空；`x`、`y` 为 0–1 的有限数。
- 每 spot 至少 1 张照片；每张 `src`、`alt` 非空。
- 错误文案示例：`cities[0].spots[1].x 必须是 0 到 1 之间的数`、`cities[1].spots[0].id 重复："hongyadong"`。

**占位内容（`trips.js`）：** 3 座城市 × 2 个标点；所有正文带 `【占位】` 前缀；长沙第一个标点配 2 张照片（供多图轮播测试），其余 1 张；`letter` 也全部用 `【占位】`。照片路径指向 Task 8 才生成的文件（此阶段不必真实存在）。

- [ ] **Step 1：写失败测试 `tests/unit.test.mjs`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTrips, totalSpots, getCity, CITY_MAP } from '../site/assets/js/model.js';
import data from '../site/data/trips.js';
const clone = () => structuredClone(data);

test('当前 trips 数据通过校验', () => {
  assert.deepEqual(validateTrips(data), []);
  assert.equal(totalSpots(data), data.cities.reduce((n, c) => n + c.spots.length, 0));
  assert.deepEqual(CITY_MAP, { width: 1200, height: 1600 });
});
test('标点 x 越界会报错并带出路径与 id', () => {
  const d = clone(); d.cities[0].spots[0].x = 1.2;
  const errors = validateTrips(d);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /x/);
  assert.ok(errors[0].includes(d.cities[0].spots[0].id));
});
test('同一城市内标点 id 不能重复', () => {
  const d = clone(); d.cities[1].spots[1].id = d.cities[1].spots[0].id;
  assert.ok(validateTrips(d).some(e => e.includes('重复')));
});
test('没有照片或缺 alt 会报错', () => {
  const a = clone(); a.cities[0].spots[0].photos = [];
  assert.ok(validateTrips(a).length > 0);
  const b = clone(); b.cities[0].spots[0].photos[0].alt = '   ';
  assert.ok(validateTrips(b).some(e => e.includes('alt')));
});
test('getCity 找不到时返回 null', () => {
  assert.equal(getCity(data, 'changsha'), data.cities[0]);
  assert.equal(getCity(data, 'nope'), null);
});
```

- [ ] **Step 2：运行 `node --test tests/unit.test.mjs`** → FAIL（模块不存在）。
- [ ] **Step 3：实现 `model.js` 与 `trips.js`。**
- [ ] **Step 4：运行 `node --test tests/smoke.test.mjs tests/unit.test.mjs`** → 全 PASS。
- [ ] **Step 5：提交** `feat: content model and placeholder trips data`。

---

### Task 3: 首屏的信（弹窗、可重读、Esc、焦点）

**Files:**
- Create: `site/assets/js/letter.js`, `site/assets/js/app.js`, `tests/e2e.test.mjs`
- Modify: `site/index.html`（真正的骨架）、`site/assets/css/style.css`（设计变量 + 信）

**Interfaces:**
- `site/assets/js/letter.js`：`export function createLetterDialog({ data, layer, appRoot, onClose }) → { open, close, isOpen }`。
  - `open()`：给 `layer` 加 `.is-open`（CSS 显示）；`appRoot.inert = true` 且 `aria-hidden="true"`（若不支持 inert 也要设 aria-hidden）；给 `<html>` 加 `.is-locked`（`overflow:hidden`）；把焦点移到 `#letter-close`。
  - **只有** `#letter-close` 可关（以及 Esc）；Esc 也走 `close()`。焦点在层内循环（Tab / Shift+Tab 不跑出去）。
  - `close()`：淡出约 220ms 后隐藏（之后 `#letter-layer` 对 Playwright 是 `hidden`）；去掉 `inert` / `aria-hidden` / `.is-locked`；调用 `onClose()`；焦点回到总览里的 `#open-letter` 或一个标题上（不能丢到 body）。
  - 内容全部用 `textContent` / DOM API 写入，不把数据拼进 innerHTML。
  - 信件渲染：`letter.to`、`letter.paragraphs`、`letter.signoff`、`letter.signature`、`letter.date`；外层 `#letter-paper` 是米白纸卡，一个印章装饰（`.letter-seal`，写「生日快乐」），按钮 `#letter-close` 文案固定 `收好这封信，去看看我们走过的地方`，后面可跟 →。
- `site/assets/js/app.js`：`import data from '../../data/trips.js'`；创建 dialog，页面加载即 `letter.open()`；`onClose` 时进入总览（Task 4 接上）。
- `site/index.html` 骨架（此任务先有这些）：

```html
<body data-view="letter">
  <div id="letter-layer" class="letter-layer" aria-hidden="true"></div> <!-- role=dialog aria-modal=true 由 JS 或 HTML 加 -->
  <main id="app"> <!-- 总览 section 先放标题/信封/占位；城市 section 下个任务加 --> </main>
  <noscript><p>请打开 JavaScript 来看这封信。</p></noscript>
  <script type="module" src="assets/js/app.js"></script>
</body>
```

- CSS 变量（全站统一，后面任务沿用）：`--paper:#f4ecda; --paper-2:#efe4cd; --ink:#3a2f26; --muted:#7d6d5c; --accent:#b4513a; --accent-deep:#8f3d2c; --water:#cfdfd6; --shadow:0 18px 50px rgba(60,40,20,.18);`；正文字体先用系统栈 `"Kaiti SC","STKaiti","KaiTi",serif`（Task 9 换自托管字体）；字号基准 16–17px；正文行高约 1.9。
- 信层样式：`position:fixed; inset:0; z-index:100; display:grid; place-items:center; padding: max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom)); background: rgba(50,36,22,.45); backdrop-filter: blur(3px); overflow-y:auto;`；未开时 `visibility:hidden; opacity:0`（不能只是 `display:none` 否则没法淡出）。纸卡最大宽约 520px，像一张对折信纸/卡片，轻微纸纹；`@media (prefers-reduced-motion: reduce)` 下过渡时长 ≤ 0.01s。
- E2E helper（写进 `tests/e2e.test.mjs`，后面的任务继续用它）：

```js
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from '../tools/serve.mjs';
import data from '../site/data/trips.js';

let server, browser;
before(async () => {
  server = await startServer({ port: 0 });
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(async () => { await browser?.close(); await server?.close(); });

async function openApp(width = 390, height = 844, extra = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 700, ...extra });
  const page = await context.newPage();
  await page.goto(server.url, { waitUntil: 'networkidle' });
  await page.locator('#letter-close').waitFor({ state: 'visible' });
  return { context, page };
}
```

- [ ] **Step 1：写失败测试**（接在 helper 后面）：

```js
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
  } finally { await context.close(); }
});
```

- [ ] **Step 2：运行 `node --test tests/e2e.test.mjs`** → FAIL（没有 `#letter-close`）。
- [ ] **Step 3：实现 `letter.js`、`app.js`、骨架 HTML、信与基础 CSS。**
- [ ] **Step 4：运行 `node --test tests/e2e.test.mjs`** → PASS；再跑 `tests/smoke.test.mjs`。
- [ ] **Step 5：提交** `feat: birthday letter dialog`。

---

### Task 4: 总览页（手绘图 + 三枚城市图钉 + 进入/返回）

**Files:**
- Create: `site/assets/js/overview.js`, `site/assets/maps/overview.svg`（先占位版：`viewBox="0 0 1000 760"` 的暖色纸底 + 淡描边，Task 7 换真图）
- Modify: `site/index.html`、`site/assets/css/style.css`、`site/assets/js/app.js`、`tests/e2e.test.mjs`

**Interfaces:**
- `site/assets/js/overview.js`：`export function renderOverview({ section, data, onSelectCity }) → void`。
  - `section` 是 `#overview`。在 `#overview-map` 里放：`<img class="overview-art" src="assets/maps/overview.svg" alt="手绘旅行路线示意图">`、一条装饰虚线（`<svg class="overview-route">` 用 `viewBox="0 0 100 100" preserveAspectRatio="none"` 折线穿过各城市点位，`vector-effect: non-scaling-stroke`，若只有 1 城就不画），以及每城一个 `<button class="city-pin" data-city-id="<id>">`（内含小图钉和城市名）。
  - 城市定位：`button.style.setProperty('--x', (city.overview.x*100)+'%')`、`--y` 同理；CSS 用 `left:var(--x); top:var(--y)`。按钮最小 44×44（视觉图钉可小），`aria-label` 如 `长沙，2 个地方`。点击调用 `onSelectCity(city.id)`。
  - 设 `#overview-title` = `data.overviewTitle`；`#overview-subtitle` = `data.overviewSubtitle`；`#overview-count` = `${cities.length} 座城市 · ${totalSpots(data)} 个地方`。
  - 城市顺序即 `data.cities` 顺序（用于虚线）。
- `app.js`：维护 `view`（`'letter' | 'overview' | 'city'`）。
  - `#open-letter` 点击 → `letter.open()`。
  - 信封关闭后 → 总览可见（`#overview` 没有 `hidden`），焦点在总览内合理位置；`#app` 可交互。
  - 此任务先做城市切换的骨架：`#city-view` 里暂时只有 `#back-overview`、`#city-title`、`#city-dates` 和空 `#city-map`；点击城市 → 隐藏 `#overview`、显示 `#city-view`、填 `#city-title`/`#city-dates`（`dateLabel` 可能缺省 → 空字符串），焦点移到 `#city-title`（`tabindex="-1"`）或返回按钮；点 `#back-overview` 回去并把焦点还给刚才的 `.city-pin`。
  - 之后的 Task 5 再把城市地图放进来。
- CSS：`.city-pin` 定位用 `transform: translate(-50%, -100%)` 或以锚点为中心；外观是朱砂色图钉 + 旁边手写城市名，hover/focus 轻轻放大；总览是一张居中的纸，宽 `min(100%, 720px)`，`img` 宽 100% 高 auto；移动端小标题与计数在上方，全部一屏内能看到三个图钉。
- [ ] **Step 1：追加失败测试到 `tests/e2e.test.mjs`：**

```js
test('合上信是总览，三枚城市图钉可进入并返回', async () => {
  const { context, page } = await openApp();
  try {
    await page.locator('#letter-close').click();
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#overview').isVisible(), true);
    assert.equal(await page.locator('.city-pin').count(), data.cities.length);
    const first = data.cities[0];
    await page.locator(`.city-pin[data-city-id="${first.id}"]`).click();
    await page.locator('#city-view').waitFor({ state: 'visible' });
    await page.locator('#overview').waitFor({ state: 'hidden' });
    assert.equal((await page.locator('#city-title').innerText()).trim(), first.name);
    await page.locator('#back-overview').click();
    await page.locator('#overview').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#city-view').isVisible(), false);
  } finally { await context.close(); }
});
```

- [ ] **Step 2：运行 `node --test tests/e2e.test.mjs`** → 预期 FAIL（无 `.city-pin`）。
- [ ] **Step 3：实现 `overview.js`、`#city-view` 骨架、`app.js` 状态切换、样式、占位 `overview.svg`（非空文件，含 `<rect>`）。
- [ ] **Step 4：再跑 E2E** → 全 PASS。
- [ ] **Step 5：提交** `feat: overview map with city pins`。

---

### Task 5: 城市地图（本地 Leaflet、SVG 底图、标点、缩放/复位）

**Files:**
- Add: `site/assets/vendor/leaflet/leaflet.js`、`leaflet.css`、`LICENSE`、`images/*`（从 `npm` 的 `leaflet@1.9.4` 包复制 dist 内容；许可证 BSD-2-Clause）
- Create: `site/assets/js/city-map.js`；3 个占位城市图：`site/assets/maps/{changsha,chongqing,tianjin}.svg`（`viewBox="0 0 1200 1600"`，`data-city="<id>"`，淡纸色 `<rect>` + 一行 `data-placeholder="true"` 的标记，Task 7 覆盖成真图）
- Modify: `site/index.html`（Leaflet css/js 引用；`#city-view` 内的 `#city-map`、三个缩放按钮）、`site/assets/css/style.css`、`site/assets/js/app.js`、`tests/e2e.test.mjs`

**Interfaces（`city-map.js`，使用全局 `L`；index.html 在 module 脚本之前用普通 `<script src="assets/vendor/leaflet/leaflet.js"></script>` 引它）：**
```js
export function createCityMap({ container, onSpotSelect }) // container = #city-map
  → { open(city, svgText), close(), zoomIn(), zoomOut(), reset(), setActiveSpot(spotId|null), focusSpot(spotId) }
```
- `open(city, svgText)`：重建（每次 `container.replaceChildren()` 再 `L.map`）；`CRS.Simple`；坐标：`lat = 1600 * (1 - y)`, `lng = 1200 * x`（x/y 是 0–1 归一化值），bounds = `[[0, 0], [1600, 1200]]`；把 `svgText` 解析成 SVG 节点插进 `L.svgOverlay(svg, bounds, { interactive:false })`。`fitBounds(bounds)` 得到全城视图的 `fitZoom`；`minZoom = fitZoom`，`maxZoom = fitZoom + 2`（约 4 倍）；`zoomSnap: 0.25, zoomDelta: 0.5`；`zoomControl:false`、`attributionControl:false`；保留拖动、双指缩放、双击、滚轮。
- 标点：每 spot 一个 `L.marker(latLng, { icon: L.divIcon({ className:'spot-marker', html: '<button type="button" class="spot-pin" data-spot-id="…" aria-label="第 N 站：名字">…</button>', iconSize:[56,64], iconAnchor:[28,58] }) , riseOnHover:true, keyboard:false })`。按钮的点击（`addEventListener('click')`，阻止冒泡）调用 `onSpotSelect({ city, spot, index, trigger })`。**每次 open 之前先清空旧的 markers/map 实例**，不能重复。
  - divIcon 里的 HTML 用 `document.createElement` 生成 DOM 再 `outerHTML` 或在容器插好后再绑定；避免把名字直接拼进 `innerHTML`（若拼，先做 `escapeHtml`）。按钮 44×44 命中区；视觉是小图钉 + 序号 + 名字小标签。
- `container.dataset.zoom = map.getZoom().toFixed(2)` 在 `zoomend` 更新（初始 open 后也要设）。`focusSpot(id)` 用 `map.panInside(latlng, …)` 把标点移到拿开回忆卡后仍可见的区域（由 app 传入 padding 或方法内按窗口宽高与 sheet 尺寸估算）。`setActiveSpot(id)` 给对应按钮加 `.is-active`（去掉其他的）。
- `zoomIn()/zoomOut()` 调 `map.zoomIn(0.5)/map.zoomOut(0.5)`；`reset()` 调 `map.setZoom(fitZoom, {animate:true})`（必要时先 `map.setView(center, fitZoom)`；尊重减少动效）。
- `close()`：`map.remove()`，`container.replaceChildren()`，`container.dataset.zoom = ''`。
- `app.js`：点城市 → 显示 `#city-view`、拉取 `fetch(city.map)` → `cityMap.open(city, svgText)`（加载中 `#city-view` 加 `.is-loading`；失败显示一行「地图没展开，刷新再试一次」）。`#back-overview` → `cityMap.close()` + 回总览。三个缩放按钮 → `zoomIn/zoomOut/reset`。每次进入城市都 `reset` 到全城视图。
- CSS：`#city-map { position:fixed; inset:0; z-index:1; background:var(--paper); }`；顶栏（返回、城市名、日期）`position:fixed; z-index:20; pointer-events:none`、内部按钮 `pointer-events:auto`；缩放按钮右下（`z-index:20`，44px），避开 `env(safe-area-inset-bottom)`；`.leaflet-container{font:inherit;background:var(--paper)}`；`.spot-pin` 手绘风；`.spot-pin.is-active` 有高亮环。

- [ ] **Step 1：追加失败测试：**

```js
test('城市地图有对应标点，缩放按钮与复位有效', async () => {
  const { context, page } = await openApp();
  try {
    await page.locator('#letter-close').click();
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
    const city = data.cities[0];
    await page.locator(`.city-pin[data-city-id="${city.id}"]`).click();
    await page.locator('#city-view').waitFor({ state: 'visible' });
    await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
    assert.equal((await page.locator('#city-title').innerText()).trim(), city.name);
    assert.equal(await page.locator('#city-map .spot-pin').count(), city.spots.length);
    const readZoom = () => page.locator('#city-map').getAttribute('data-zoom').then(Number);
    const z0 = await readZoom();
    await page.locator('#zoom-in').click();
    await page.waitForFunction(z => Number(document.querySelector('#city-map').dataset.zoom) > z, z0);
    const z1 = await readZoom();
    assert.ok(z1 > z0);
    await page.locator('#zoom-reset').click();
    await page.waitForFunction(z => Math.abs(Number(document.querySelector('#city-map').dataset.zoom) - z) < 0.01, z0);
    // 滚轮缩放
    const box = await page.locator('#city-map').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -400);
    await page.waitForFunction(z => Number(document.querySelector('#city-map').dataset.zoom) > z, z0);
    await page.locator('#zoom-reset').click();
    await page.locator('#back-overview').click();
    await page.locator('#overview').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#city-view').isVisible(), false);
    assert.equal(await page.locator('#overview').isVisible(), true);
  } finally { await context.close(); }
});

test('反复进出不同城市，标点数量正确不累积', async () => {
  // 依次进入 city[0] → 回 → city[1] → 回 → city[0]；每次 .spot-pin 数量 === spots.length；
  // 回到总览后 #city-view 不可见。用 for 循环写。
});
```

- [ ] **Step 2：运行 E2E** → FAIL。
- [ ] **Step 3：安装/复制 Leaflet、写 `city-map.js`、改 HTML/CSS/app、写 3 个占位 SVG。**
- [ ] **Step 4：运行 E2E** → PASS。若 `L.svgOverlay` 的缩放/定位行为有偏差：确认 SVG 节点有 `width="1200" height="1600"` 与 viewBox；检查 `map.setMaxZoom` 在 `fitBounds` 之后的顺序。仍不行就用 `L.imageOverlay`（会把 SVG 作为 `<img>` 栅格化，但最终缩放档位仍清楚）；验收看截图。
- [ ] **Step 5：提交** `feat: pan-zoom city maps with spot markers`。

---

### Task 6: 回忆卡（手机底部 / 桌面右侧）+ 多图切换 + 焦点归位 + 坏图兜底

**Files:**
- Create: `site/assets/js/gallery.js`, `site/assets/js/sheet.js`
- Modify: `site/index.html`（`#memory-sheet` 骨架）、`site/assets/css/style.css`、`site/assets/js/app.js`、`tests/unit.test.mjs`、`tests/e2e.test.mjs`

**Interfaces:**
- `gallery.js`：
```js
export function wrapIndex(index, length): number   // 循环取模；length<=0 返回 0
export function stepIndex(index, delta, length): number
```
- `sheet.js`：`export function createMemorySheet({ el, onClose }) → { open({ city, spot, trigger }), close(), isOpen() }`，`el` = `#memory-sheet`。
  - `open`：填 `#sheet-title`（spot.name）、`#sheet-date`（spot.dateLabel 可空 → 隐藏）、`#sheet-note`（spot.note）、`#sheet-photo` 的 `src` 和 `alt`（第一张）、`#sheet-count` = `1 / N`；生成 `N` 个圆点按钮到 `#sheet-dots`（点第 i 个跳转）；`#sheet-prev/#sheet-next` 在 N=1 时隐藏（用 `hidden`），否则 `aria-label="上一张/下一张"`；给 `el` 加 `.is-open`，`el.hidden=false`；焦点移到 `#sheet-close`（或卡片本身 `tabindex=-1`），`aria-modal="false"`、`role="dialog"`、`aria-labelledby="sheet-title"`。记住 `trigger`，关闭时把焦点还给触发它的 `.spot-pin`。
  - 翻页：`#sheet-next`/`#sheet-prev` 或键盘左右方向键 → `stepIndex`；更新 `src/alt/count/当前点`；用 `loading="lazy"` 可选。照片切换时先淡一下。
  - **坏图兜底**：监听 `#sheet-photo` 的 `error`；出错时给 `#memory-sheet` 加 `.is-photo-broken` 并显示 `#sheet-fallback`（如「这张照片躲起来了」），切换下一张时移除状态。`#sheet-photo` 的 CSS：`width:100%; max-height:min(48vh,420px); object-fit:cover; border:10px solid #fffdf6; border-radius:2px; box-shadow:…`（拍立得感）。
  - 手势：在照片区上横向拖动 > 40px 且有下一张 → 上一张/下一张（pointerdown/up，`touch-action: pan-y`）；卡片顶部小把手向下拖 > 70px → close()。提供关闭按钮 × → close()；Esc（键盘）→ close()。`close()` 移除 `.is-open`，等约 260ms 后 `hidden=true`，然后调用 `onClose()`。
  - 背景点击不强制关（防止误触）；`aria`：给 `#sheet-title`。
- `app.js`：`cityMap = createCityMap({ container, onSpotSelect: ({city,spot,index,trigger}) => { cityMap.setActiveSpot(spot.id); sheet.open({city,spot,trigger}); cityMap.focusSpot(spot.id); } })`；`sheet` 的 `onClose` → `cityMap.setActiveSpot(null)`（焦点由 sheet 自己还给 trigger）。如果点另一个标点时卡片已开：`sheet.open` 重用/更新（不要叠两个）；`setActiveSpot` 更新。返回总览前先 `sheet.close()`；切换城市先 `cityMap.close()`。
- `index.html` 中 `#memory-sheet` 的骨架（可照此写）：

```html
<aside id="memory-sheet" class="sheet" role="dialog" aria-modal="false" aria-labelledby="sheet-title" hidden>
  <div class="sheet__handle" aria-hidden="true"></div>
  <button id="sheet-close" class="sheet__close" type="button" aria-label="关闭回忆卡">×</button>
  <h3 id="sheet-title"></h3>
  <p id="sheet-date"></p>
  <div class="sheet__gallery">
    <button id="sheet-prev" class="gallery-arrow" type="button" aria-label="上一张">‹</button>
    <figure class="polaroid">
      <img id="sheet-photo" alt="" decoding="async">
      <div id="sheet-fallback" hidden>这张照片躲起来了</div>
    </figure>
    <button id="sheet-next" class="gallery-arrow" type="button" aria-label="下一张">›</button>
  </div>
  <p id="sheet-count"></p>
  <div id="sheet-dots"></div>
  <p id="sheet-note"></p>
</aside>
```
- CSS：手机（默认，<900px）`position:fixed; left:0; right:0; bottom:0; z-index:40; max-height:72vh; overflow-y:auto; overscroll-behavior:contain; border-radius:22px 22px 0 0; background:var(--paper); transform:translateY(105%); transition:transform .28s ease; padding-bottom:max(24px,env(safe-area-inset-bottom))`，`.is-open{transform:none}`；桌面 `@media (min-width:900px)`：`top:0; right:0; left:auto; bottom:0; width:min(420px,38vw); max-height:none; border-radius:0; transform:translateX(105%)`。`.sheet[hidden]{display:none}`。
- [ ] **Step 1：先写单测（`tests/unit.test.mjs` 追加）：**

```js
import { wrapIndex, stepIndex } from '../site/assets/js/gallery.js';
test('照片索引循环', () => {
  assert.equal(wrapIndex(-1, 3), 2);
  assert.equal(wrapIndex(3, 3), 0);
  assert.equal(stepIndex(2, 1, 3), 0);
  assert.equal(stepIndex(0, -1, 4), 3);
  assert.equal(stepIndex(0, 1, 1), 0);
  assert.equal(wrapIndex(0, 0), 0);
});
```
- [ ] **Step 2：跑 unit → FAIL。**
- [ ] **Step 3：写 gallery.js 让 unit PASS。**
- [ ] **Step 4：追加 E2E 失败测试：**

```js
test('点标点开回忆卡，可翻图，Esc 关闭并归还焦点', async () => {
  const { context, page } = await openApp();
  try {
    await page.locator('#letter-close').click();
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
    const city = data.cities[0];
    await page.locator(`.city-pin[data-city-id="${city.id}"]`).click();
    await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
    const spot = city.spots[0];
    const pin = page.locator(`.spot-pin[data-spot-id="${spot.id}"]`);
    await pin.click();
    await page.locator('#memory-sheet').waitFor({ state: 'visible' });
    assert.equal((await page.locator('#sheet-title').innerText()).trim(), spot.name);
    assert.ok((await page.locator('#sheet-note').innerText()).includes(spot.note));
    const src = () => page.locator('#sheet-photo').getAttribute('src');
    assert.ok((await src()).endsWith(spot.photos[0].src));
    if (spot.photos.length > 1) {
      await page.locator('#sheet-next').click();
      assert.ok((await src()).endsWith(spot.photos[1].src));
      assert.match(await page.locator('#sheet-count').innerText(), /2\s*\/\s*\d+/);
    }
    await page.keyboard.press('Escape');
    await page.locator('#memory-sheet').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#memory-sheet').isVisible(), false);
    assert.equal(await pin.evaluate(el => el === document.activeElement), true);
  } finally { await context.close(); }
});

test('回忆卡坏图有兜底；桌面在右侧、手机在底部', async () => {
  // 手机：打开第一标点的卡片，boundingBox().y > 844 * 0.2 且 bottom <= 844+2；
  // 用 evaluate 给 #sheet-photo 派发 error 事件 → #sheet-fallback 可见；
  // 桌面：openApp(1280, 900) → 卡片 boundingBox().x > 1280/2。
});
```
- [ ] **Step 5：实现 `sheet.js`、HTML、CSS、app 接线；跑 unit + e2e → 全 PASS。**
- [ ] **Step 6：提交** `feat: memory sheet with photo gallery`。

---

### Task 7: 手绘地图美术（三张城市矢量图 + 中国总览）

**Files:**
- Create: `tools/build-maps.mjs`、`tools/build-overview.mjs`（或合并为一个 `build-maps.mjs --overview`）、`tools/screenshots.mjs`、`tests/map-art.test.mjs`
- 产出：`site/assets/maps/{changsha,chongqing,tianjin}.svg`、`site/assets/maps/overview.svg`；把 `build-overview` 输出的三城百分比坐标写进 `site/data/trips.js` 的 `overview`
- Modify: `package.json`（devDeps 加 `d3-geo`；scripts 可加 `"maps"`、`"shots"`）

**做法（构建时取数，运行时零请求）：**
- `tools/build-maps.mjs`：
  - 每城一个 bbox（经纬度，`[west, south, east, north]`），先按主城区取：长沙约 `[112.88, 28.13, 113.04, 28.27]`，重庆约 `[106.42, 29.50, 106.62, 29.63]`，天津约 `[117.13, 39.06, 117.27, 39.18]`。**最终以用户标的点为准**：标点不在框内就扩大或平移 bbox，重新生成。
  - Overpass（`https://overpass-api.de/api/interpreter`，备选 `https://overpass.kumi.systems/api/interpreter`；POST，`Accept: application/json`，`User-Agent: birthday-card-build/1.0`）取：`highway~^(motorway|trunk|primary|secondary|tertiary)$` 的 way；`waterway~^(river|canal)$`；`natural=water` 的 way/relation；`leisure=park`；`railway~^(subway|rail)$`（可选）。`out geom`。原始 JSON 缓存到 `tools/cache/osm/<city>.json`；已存在就直接用（离线可重建；`--refresh` 才重新请求）。
  - 投影：等距圆柱 + 纬度余弦修正（或按 bbox 直接线性），保持长宽比，等比缩放置于 1200×1600 画布中央（四周留白 = 纸面）。生成路径时做**确定性的手绘抖动**（seeded random 抖动每个点 1.5–2.5px，不要随机每次变；不要大面积 SVG 滤镜，避免手机上缩放卡顿）。
  - 图层顺序：纸底 `<rect>`（或透明同纸色）→ 水（`#cfdfd6`，面填充；河用圆头线，宽 6–14）→ 公园（`#e3e9d5`）→ 次干道（淡褐 `#d8c8af`，2–3）→ 主干道（`#c9b393`，4–7，可加浅色描边）→ 轨道（虚线，可选）→ 文字标签（`#786656`，字距略松，使用 `font-family="WenKai, Kaiti SC, KaiTi, serif"`）→ 装饰（小罗盘 / 指北针、"手绘示意" 小字、角落小印章）。
  - `LABELS` 常量（每城手写 5–12 个）：江河名（湘江、嘉陵江、长江、海河）、区域/地标名（五一广场、岳麓山、橘子洲、解放碑、洪崖洞、磁器口、五大道、天津之眼等），`{text,x,y,size?,rotate?}` 坐标为 0–1；文字不能压住标点位置太多（拿到标点后避开）。可选加 1–3 个简单线描小插画（山、桥、摩天轮），量力而行，不影响主流程。
  - 输出 SVG 头部带 `data-city`、`viewBox="0 0 1200 1600"`、`role="img"`、`aria-label="长沙手绘地图"`；体积目标 ≤ 500KB。
- `tools/build-overview.mjs`：
  - 下载中国省级边界 GeoJSON（阿里云 DataV GeoAtlas：`https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json`）缓存到 `tools/cache/china.json`；用 `d3-geo` 投影（如 `geoMercator`/`geoConicEqualArea` fit 到 1000×760），把各省画成淡淡赭色填充 + 细墨线轮廓，做同样轻微抖动/留白；`viewBox="0 0 1000 760"`；加一点纸纹/晕染；不画城市名（HTML 按钮提供）。
  - 计算三城在你选的投影下的 x/y 百分比（0–1）并打印（JSON），填进 `trips.js`；`overview` 坐标就是相对总览图的百分比。
  - 画面角落留小字「手绘路线示意 · 非标准地图」。
- `tools/screenshots.mjs`：用 Playwright（Chrome）起本地服务器，在 390×844 下截：信、总览、长沙城市图、打开卡片；桌面 1280×900 也截总览/城市/卡片。存 `tests/screenshots/`（gitignore）。我（实施者）用图片查看工具亲眼过一遍，不满意就调色/调密度/调标签。
- `tests/map-art.test.mjs`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import data from '../site/data/trips.js';
test('城市 SVG 与总览 SVG 规格正确', () => {
  for (const c of data.cities) {
    const s = readFileSync(new URL('../site/' + c.map, import.meta.url), 'utf8');
    assert.match(s, /viewBox="0 0 1200 1600"/);
    assert.ok(s.includes(`data-city="${c.id}"`));
    assert.ok(s.includes('<path'));
    assert.ok(statSync(new URL('../site/' + c.map, import.meta.url)).size < 500 * 1024);
  }
  const o = readFileSync(new URL('../site/assets/maps/overview.svg', import.meta.url), 'utf8');
  assert.match(o, /viewBox="0 0 1000 760"/);
  assert.ok(statSync(new URL('../site/assets/maps/overview.svg', import.meta.url)).size < 800 * 1024);
});
```

- [ ] **Step 1：写 `tests/map-art.test.mjs` 并把 placeholder SVG 换成真图前先跑一次** → FAIL（没有 `<path>` 等）。
- [ ] **Step 2：写构建脚本、拉数据、生成四张 SVG，并按输出更新 `trips.js` 的 `overview` 坐标 / 标签避开标点。**
- [ ] **Step 3：`node --test tests/map-art.test.mjs`** → PASS；`node tools/screenshots.mjs` 并**亲眼看图**：能认出三座城市的江河/路网，淡雅、不死板，图钉与标签不打架，移动端文字可读。不满意继续调。
- [ ] **Step 4：重跑 `node --test tests/e2e.test.mjs`** → PASS。
- [ ] **Step 5：提交** `feat: hand-drawn vector maps from open geodata`。

---

### Task 8: 真实内容接入、照片处理、内容检查

**Files:**
- Create: `tools/process_photos.py`、`tools/check-content.mjs`、`素材/`（用户提供；gitignored）→ 产出 `site/assets/photos/**`
- Modify: `site/data/trips.js`（真实文案）、`package.json`（`"check": "node tools/check-content.mjs"`）

**用户输入约定（`素材/`）：**
- `素材/照片/<city-id>/<spot-id>/任意文件名.jpg|jpeg|png|webp…`（每个标点一个子文件夹；顺序按文件名自然排序）。
- 文字（可直接发聊天里，由我整理进 `trips.js`）：信（称呼、正文、落款、日期）、每城标点清单与顺序/日期、每处 1–3 句话、每张照片的 alt/说明（可后补）。
- `tools/process_photos.py`：读 `贺卡/素材/照片`，输出 `site/assets/photos/<city-id>/<spot-id>-01.webp`（两位序号）；用 Pillow：`ImageOps.exif_transpose` → 转 RGB（透明铺纸色）→ 长边缩到 ≤1600 → 保存 WebP quality=80 method=6；打印每个文件的原/新大小；不覆盖源文件，输出目录先清掉旧同名输出。**不把 素材/ 提交进 git。**
- `tools/check-content.mjs`：`import data from '../site/data/trips.js'`、`validateTrips`；失败项列成清单 `process.exitCode=1`。检查：
  1. `validateTrips(data).length === 0`；
  2. `JSON.stringify(data)` 不包含 `【占位】`；
  3. 每个 `city.map`、每张 `photo.src` 在 `site/` 下存在且非空；
  4. 每张 webp ≤ 350KB；
  5. 至少 3 座城市；每个城市至少 2 个标点（真实内容）；每张照片有 alt（validator 已查）。
  - 通过打印：`内容检查通过：3 座城市，N 个地方，M 张照片`。
- [ ] **Step 1：写 `process_photos.py`，先用占位图或首批真实照片跑通，确认输出文件存在且小于 350KB。**
- [ ] **Step 2：写 `check-content.mjs`；在 `【占位】` 还没清完时跑它 → 预期 FAIL 且列出「占位」；**
- [ ] **Step 3：根据用户提供的文字与照片，把 `site/data/trips.js` 全部换成真实内容（照片路径对齐输出文件名；日期、顺序、alt 都填好）；如有地点不在原 bbox 里，回 Task 7 调 bbox 重建 SVG；重新排标签避让。**
- [ ] **Step 4：`node tools/check-content.mjs` → 通过；`node --test tests/unit.test.mjs tests/e2e.test.mjs` → 全 PASS；`node tools/screenshots.mjs` 过目真实内容版截图。**
- [ ] **Step 5：提交** `content: real letter, trips and photos`。

---

### Task 9: 字体、视觉打磨、可访问性、多尺寸与边界

**Files:**
- Add: `site/assets/fonts/wenkai-subset.woff2` + 字体 LICENSE、`tools/build_fonts.py`、`site/assets/favicon.svg`、`site/robots.txt`
- Modify: `site/assets/css/style.css`（全局）、`site/index.html`（`<meta name="robots"...>`、`<link rel="preload">` font、title、theme-color）、`tests/e2e.test.mjs`

**内容：**
- 字体：下载开源「霞鹜文楷 LXGW WenKai」Regular（SIL OFL 1.1，官方 GitHub release 或 npm 包；存 `tools/cache/fonts/`），`tools/build_fonts.py` 用 `fonttools subset`（需要 `pip install fonttools brotli`）按 `site/data/trips.js` + `index.html` + JS 里的字符串收集字，加 ASCII 数字标点，输出子集 woff2（目标 ≤ 400KB）；`@font-face { font-family:"WenKai"; src:url("../fonts/wenkai-subset.woff2") format("woff2"); font-display:swap; }`；字体栈 `"WenKai","Kaiti SC","STKaiti","KaiTi",serif`。若下载不成，退回系统楷体栈并记录原因；不要引外网字体。
- 质感细节（克制）：纸纹（CSS repeating radial/线性渐变或内联 SVG noise data URI，别让首屏超重）、信纸卷边/细边框、印章、拍立得白边与阴影、图钉的手绘感（不规则描边用 border-radius 变体 + 轻微 rotate）、总览的虚线路线、过渡 0.2–0.6s。检查颜色对比度：正文与 muted 文字在纸色上要清楚（至少 4.5:1 级别，muted 别太淡）。
- 页面 `<title>给你的一封生日信</title>` 之类（别太通用）；`theme-color` = paper；favicon 做一个小信封/图钉 SVG。
- `robots.txt`：`User-agent: *`、`Disallow: /`；HTML meta robots noindex,nofollow。
- a11y：`@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; transition-duration:.01ms !important; scroll-behavior:auto !important; } }`；`:focus-visible` 2px accent outline，offset 3–4px；`#sheet-photo` alt 从数据来；图片 `draggable=false`。
- 多尺寸：在 360×640、390×844、430×932、1280×900、1440×900 下截图检查：信、总览（三个图钉都在首屏内、标题不换行难看）、城市、卡片。无横向滚动条：`html,body{max-width:100%;overflow-x:hidden}` 只能兜底，先真修布局。
- 回忆卡在手机的最大高度、内边距和可滚动；长文本不撑破：`overflow-wrap:anywhere` 用于标题，note 可滚动。
- E2E 追加：

```js
test('360 小屏不横向溢出；信在大字号下仍可滚动够到按钮', async () => {
  const { context, page } = await openApp(360, 640);
  try {
    await page.evaluate(() => { document.documentElement.style.fontSize = '22px'; });
    const btn = page.locator('#letter-close');
    await btn.scrollIntoViewIfNeeded();
    const bb = await btn.boundingBox();
    assert.ok(bb && bb.y + bb.height <= 640 + 1 && bb.x >= 0 && bb.x + bb.width <= 361);
    await btn.click();
    await page.locator('#letter-layer').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await page.locator('.city-pin').first().click();
    await page.locator('#city-map .spot-pin').first().waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    assert.equal(await page.locator('#city-map').evaluate(el => getComputedStyle(el).touchAction === 'none' || getComputedStyle(el.querySelector('.leaflet-container')).touchAction === 'none'), true);
  } finally { await context.close(); }
});

test('超长标题与长文案不溢出，卡片可滚动', async () => {
  // 打开第一标点的卡片后，evaluate 把 #sheet-title 和 #sheet-note 改成超长文本；
  // 断言 document.documentElement.scrollWidth <= innerWidth+1 且 sheet 的 scrollHeight >= clientHeight。
});

test('减少了动态效果时过渡近乎为零', async () => {
  const ctx = await browser.newContext({ viewport:{width:390,height:844}, hasTouch:true, reducedMotion:'reduce' });
  const page = await ctx.newPage();
  await page.goto(server.url, { waitUntil:'networkidle' });
  await page.locator('#letter-close').waitFor({ state:'visible' });
  const d = await page.locator('#letter-paper').evaluate(el => getComputedStyle(el).transitionDuration);
  assert.ok(d.split(',').every(v => parseFloat(v) < 0.05));
  await ctx.close();
});
```

- [ ] **Step 1：把上面三个测试先加进 `tests/e2e.test.mjs`，运行 → 至少「大字号」或「减少动态」会 FAIL（按预期）。**
- [ ] **Step 2：做字体（下载、子集、@font-face、preload）、favicon、robots、meta；调 CSS 细节。**
- [ ] **Step 3：跑全部测试（smoke、unit、map-art、e2e）→ 全 PASS。**
- [ ] **Step 4：`node tools/screenshots.mjs`，逐个视口看图，修任何溢出/遮挡/对比度问题。**
- [ ] **Step 5：提交** `style: typography, polish and accessibility`。

---

### Task 10: 上线（GitHub Pages 主 + Netlify 镜像）、二维码、NFC 说明、真机验收

**Files:**
- Create: `.github/workflows/pages.yml`、`netlify.toml`、`tools/make_qr.mjs`、`交付/NFC与上线说明.md`、`交付/备用二维码.png`、`交付/备用入口卡片.html`
- Modify: `README.md`（最终状态、URL、如何改内容）；可能 `site/data/trips.js`（最后一轮文字微调）

**步骤：**
- [ ] **1. 收尾提交**：`git status` 干净；`.gitignore` 确实排除 `node_modules/`、`tools/cache/`、`素材/`、`tests/screenshots/`；仓库根是 `贺卡`，`site/` 是成品。
- [ ] **2. GitHub Pages**：在 GitHub 建公开仓库（需要用户登录/授权）。加 `.github/workflows/pages.yml`（checkout → configure-pages → upload-pages-artifact `path: site` → deploy-pages；permissions `pages: write`、`id-token: write`；`on: push branches:[main]`）。推送后在仓库 Settings → Pages 选 GitHub Actions（或用 `gh api`）。URL 形如 `https://<用户名>.github.io/<仓库名>/`。等 Actions 绿了，`fetch` 200 并在浏览器打开。**注意**：站点是子路径，所有资源用相对路径（不要写 `/assets/...` 开头）。
- [ ] **3. Netlify 镜像**：加 `netlify.toml`：`[build] publish = "site"`。用户用 GitHub 登录 Netlify → Add new site → Import existing project → 选仓库，build command 留空，publish `site` → 得到 `https://<随机名>.netlify.app`。**先不要锁定 NFC**；等实测。
- [ ] **4. 二维码**：`pnpm add -D qrcode`；`tools/make_qr.mjs <镜像URL>` → `交付/备用二维码.png`（≥600px，深墨色 #3a2f26 印在纸色/白底上，留白足够），并生成 `交付/备用入口卡片.html`（A7 大小可打印：二维码 + 「碰一碰没打开？扫这里」+ 小箭头；只用本地字体/内联样式，可打印）。二维码目标用**镜像 URL**（NFC 写主入口）。
- [ ] **5. 上线验证（你 + 我）**：
  - 我：对本机可达的线上 URL 用 `fetch` 查 200、标题、资源无 404；用 Playwright 打开线上页走一遍主流程（如网络允许）；把截图留档。
  - 你：用你的安卓手机在 Wi-Fi 和移动数据（关 Wi-Fi）各打开主入口和镜像：信 → 总览 → 城市 → 标点 → 回忆卡 → 返回，都正常。**以你的真机结果为准**；若 GitHub Pages 在你的移动网络不稳定，就把 NFC 写镜像 URL、二维码指向 GitHub Pages（两条互换）。把最终结果写进说明。
- [ ] **6. NFC 写入（你操作，我写步骤）**：`交付/NFC与上线说明.md` 要有：
  - 最终两个 URL（主入口、备用）与二维码文件；
  - 安卓写 NTAG 贴纸步骤：打开 NFC 开关 → 用 NFC 写入工具（按你的手机品牌/应用商店选：如 NFC Tools 一类）→ 添加 URL/URI 记录 → 粘贴最终 URL → 把手机 NFC 天线区贴住贴纸直到成功 → 用手机再碰一次确认自动打开浏览器。提示：贴纸放在卡纸/纸盒上，远离金属、磁吸壳和电池；手机壳太厚就先取下。
  - **测试清单**：写入后，用自己的手机碰两次（浏览器打开是目标页、标题对）；再用她的安卓手机（如可得）试一次；确认后**再**用工具锁定贴纸（写保护）防误覆盖；锁了以后不能改，**确认最终 URL 前不要锁**。若她的手机碰不开：解锁屏幕、开 NFC、把手机上半背面的 NFC 区域对准贴纸中心、换个位置慢慢移动；还是不行就扫备用二维码。
  - 重新发布内容：改 `site/data/trips.js` / 换 `site/assets/photos/` → commit → push → GitHub Actions 自动重新部署；Netlify 自动更新；URL 不变。不要删仓库、不要把 Pages 关掉。
  - 出问题：如果 GitHub Pages 打不开，先用二维码进 Netlify 镜像；若想以后换默认入口，未锁定的贴纸可重写。
- [ ] **7. 最终验收**：`node tools/check-content.mjs`、`node --test tests/*.test.mjs`（或逐条）、`node tools/screenshots.mjs` 全绿；README 写上最终 URL 与后续改内容方式；`git push`；把 `交付/` 里的说明与二维码交给你。
- [ ] **8. 提交** `release: deploy config, QR backup and NFC guide`。

---

## 执行注意

- 先做 Task 1–4（骨架 + 信 + 总览）拿到一个线上能开的 URL，再回头做地图美术；**12-19 晚前先部署一次**（哪怕是占位内容），让 NFC 可以先写最终 URL，之后内容更新不动 URL。如果部署一再受登录拖延：先把 URL 选 Netlify（步骤短），GitHub Pages 随后补上。
- 若 12-20 中午还缺用户的某部分素材：先用现有真实内容和占位图上线，把缺的项列给用户；继续补，不要拖到 12-22。
- 时间不够时优先级：信 → 总览 → 城市切换 → 回忆卡 → 真实照片 → 手绘美术 → 字体/细节 → 镜像和二维码 → NICE-TO-HAVE（地标小插画、路线虚线等）。
