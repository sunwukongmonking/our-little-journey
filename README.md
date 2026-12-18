# 贺卡 · 生日礼物网页

给女朋友的生日贺卡网页：NFC 碰一碰 → 一封短信 → 手绘旅行地图（天津、长沙、重庆）→ 每座城市多个标点 → 照片和当时的话。

## 已上线

- **正式网址（写进 NFC）：** https://sunwukongmonking.github.io/our-little-journey/
- **备用镜像（二维码指向它）：** https://cheery-clafoutis-424d95.netlify.app/ （Netlify 免费版，Drop 上传 `site/`；站点名是平台随机分配的）
- **GitHub 仓库：** https://github.com/sunwukongmonking/our-little-journey （公开；push 到 `main` 自动经 Actions 部署 `site/`）
- **接下来怎么做（写 NFC、验收、打印备用卡）：** [交付/NFC与上线说明.md](交付/NFC与上线说明.md)
- **本地预览：** 在项目根目录执行 `node tools/serve.mjs`，打开 http://127.0.0.1:4173

## 这里有什么

- `site/`：成品静态网站（唯一需要部署的目录）
  - `data/trips.js`：所有文字、城市、标点、照片顺序都在这里
  - `assets/photos/`：27 张压缩后的 WebP 照片
  - `assets/maps/`：手绘风格总览 SVG + 三张城市地图 JPG（2400×3200）
  - `assets/js/`：原生 ES modules；本地 Leaflet 负责拖动 / 缩放
  - `assets/js/city-switcher.js`：二级页面顶部的城市名轮播（左右两个城市名，点一下循环切换，带回弹小动画）
  - `assets/fonts/`：霞鹜文楷 + 马善政毛笔（子集）
- `tools/`：本地服务器、地图与字体构建、照片压缩、内容检查、二维码、GitHub 部署辅助脚本
- `tests/`：9 个端到端 Playwright 测试 + 单元 / 冒烟 / 地图规格测试
- `交付/`：双面 A7 卡片（`生日贺卡_正面.html/.png` 祝福面 + `备用入口卡片.html/.png` 二维码备用面，底部都有带 https 的两个完整网址）、二维码、上线与 NFC 说明
- **离线备份：`交付/给小敏的生日贺卡.html`**（约 9.5 MB 的单文件离线版；照片/地图/字体/脚本全部内嵌，双击即可用浏览器打开，断网也能看，可发给对方留存，不怕 GitHub 删库）
- `docs/`：设计说明、实施计划、[实施记录（取舍与假设）](docs/实施记录.md)
- `素材/`：你的原始照片与文案（只在本地，不在仓库里）

## 验收情况（2026-12-18 晚）

- 内容检查：3 座城市、18 个地方、27 张照片，全部通过（`node tools/check-content.mjs`）
- 单元 / 冒烟 / 地图测试：13 项全部通过
- Playwright 端到端（本机 Chrome，手机 390×844）：10 项全部通过
  - 信可合上、重读、Esc；总览三城可进可退；城市地图缩放 / 复位；**二级页面顶部三城轮播（左右更小更灰、点击循环切换并弹回）**；标点回忆卡翻图、坏图兜底、焦点归位；桌面在右 / 手机在底部；360px 不横向溢出；大字号可滚动；减少动效；运行时不发外站请求
- 线上：GitHub Actions 部署成功，正式网址 HTML / CSS / JS / 字体 / Leaflet / 照片均返回 200；用共享浏览器实际走通了信→总览→长沙→回忆卡。

## 常用脚本（在项目根目录运行）

```powershell
node tools/serve.mjs            # 本地预览 http://127.0.0.1:4173
node tools/check-content.mjs    # 检查文案、照片、尺寸是否齐全
node tests/unit.test.mjs        # 数据/图集逻辑测试
node tests/e2e.test.mjs         # Playwright 端到端（需要本机 Chrome）
node tools/process_photos.py    # 重新压缩 素材/ 里的原图 -> site/assets/photos
node tools/build_maps.py        # 重建三张城市图 + tools/cache/positions.json
node tools/build-overview.mjs   # 重建总览 SVG
node tools/build_fonts.mjs      # 按页面文字重建字体子集（改文案后要重跑）
node tools/build_offline.mjs    # 重新生成单文件离线版 HTML（改了内容/照片后要重跑）
node tools/build_cards.mjs      # 重新生成双面卡片的两个 HTML（内嵌字体与二维码）
node tools/render_cards.mjs     # 用 Chrome 把两面渲染为 PNG（约 384dpi）
```

> 改了 `site/data/trips.js` 的文案后，记得重跑 `build_fonts.mjs`（否则新字可能没在字体子集里，会落到系统字体）；改完跑 `check-content.mjs`，提交并 `git push`。

## 关键日期

2026-12-22 生日；NFC 贴纸 12-19 到货；计划 12-19 上午用安卓手机写入并寄出（天津 → 山东东营）。
