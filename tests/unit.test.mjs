import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTrips, totalSpots, totalPhotos, getCity, CITY_MAP } from '../site/assets/js/model.js';
import { wrapIndex, stepIndex } from '../site/assets/js/gallery.js';
import data from '../site/data/trips.js';

const clone = () => structuredClone(data);

test('trips 数据通过校验，数量正确', () => {
  assert.deepEqual(validateTrips(data), []);
  assert.equal(data.cities.length, 3);
  assert.equal(totalSpots(data), 18);
  assert.equal(totalPhotos(data), 27);
  assert.deepEqual(CITY_MAP, { width: 1200, height: 1600 });
});

test('标点 x 越界会报错并带出路径与 id', () => {
  const d = clone();
  d.cities[0].spots[0].x = 1.2;
  const errors = validateTrips(d);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /x/);
  assert.ok(errors[0].includes(d.cities[0].spots[0].id));
});

test('同一城市内标点 id 不能重复', () => {
  const d = clone();
  d.cities[1].spots[1].id = d.cities[1].spots[0].id;
  assert.ok(validateTrips(d).some((e) => e.includes('重复')));
});

test('没有照片或缺 alt 会报错', () => {
  const a = clone();
  a.cities[0].spots[0].photos = [];
  assert.ok(validateTrips(a).length > 0);
  const b = clone();
  b.cities[0].spots[0].photos[0].alt = '   ';
  assert.ok(validateTrips(b).some((e) => e.includes('alt')));
});

test('getCity 找不到时返回 null', () => {
  assert.equal(getCity(data, 'changsha'), data.cities[1]);
  assert.equal(getCity(data, 'nope'), null);
});

test('内容里没有占位文字', () => {
  assert.equal(JSON.stringify(data).includes('【占位】'), false);
});

test('每个标点坐标都在 0–1 之间，且同一城市的标点在手机一屏内有间距', () => {
  for (const c of data.cities) {
    for (const s of c.spots) {
      assert.ok(s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1, `${c.id}/${s.id}`);
    }
    // 相邻标点在 390x520 的整城视图上至少相隔 28 CSS px（圆心距）
    const points = c.spots.map((s) => [s.x * 390, s.y * 520]);
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const d = Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
        if (d < 28) {
          assert.fail(`${c.id}: ${c.spots[i].id} 与 ${c.spots[j].id} 太近 (${d.toFixed(1)}px)`);
        }
      }
    }
  }
});

test('照片索引循环', () => {
  assert.equal(wrapIndex(-1, 3), 2);
  assert.equal(wrapIndex(3, 3), 0);
  assert.equal(stepIndex(2, 1, 3), 0);
  assert.equal(stepIndex(0, -1, 4), 3);
  assert.equal(stepIndex(0, 1, 1), 0);
  assert.equal(wrapIndex(0, 0), 0);
});

test('照片文件与生成路径一一对应（抽查命名）', () => {
  const allPhotos = data.cities.flatMap((c) => c.spots.flatMap((s) => s.photos.map((p) => p.src)));
  assert.equal(new Set(allPhotos).size, 27);
  assert.ok(allPhotos.every((p) => /^assets\/photos\/[a-z]+\/[a-z-]+-\d\d\.webp$/.test(p)));
});
