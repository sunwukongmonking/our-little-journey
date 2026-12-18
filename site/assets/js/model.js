export const CITY_MAP = Object.freeze({ width: 1200, height: 1600 });

const ID_RE = /^[a-z0-9-]+$/;

const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const unit = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;

/**
 * Check the shape of trips data and return a list of human-readable issues.
 * An empty array means the data is usable.
 */
export function validateTrips(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return ['数据必须是一个对象'];

  const letter = data.letter;
  if (!letter || typeof letter !== 'object') {
    errors.push('letter 缺失');
  } else {
    if (!nonEmpty(letter.to)) errors.push('letter.to 不能为空');
    if (!Array.isArray(letter.paragraphs) || letter.paragraphs.length === 0) {
      errors.push('letter.paragraphs 至少要有一段');
    } else {
      letter.paragraphs.forEach((p, i) => {
        if (!nonEmpty(p)) errors.push(`letter.paragraphs[${i}] 不能为空`);
      });
    }
    for (const key of ['signoff', 'signature', 'date']) {
      if (!nonEmpty(letter[key])) errors.push(`letter.${key} 不能为空`);
    }
  }

  if (!nonEmpty(data.overviewTitle)) errors.push('overviewTitle 不能为空');
  if (typeof data.overviewSubtitle !== 'string') errors.push('overviewSubtitle 必须是字符串');

  const cities = data.cities;
  if (!Array.isArray(cities) || cities.length === 0) {
    errors.push('cities 至少要有一座城市');
    return errors;
  }

  const cityIds = new Set();
  cities.forEach((city, ci) => {
    const cp = `cities[${ci}]`;
    if (!nonEmpty(city.id) || !ID_RE.test(city.id)) errors.push(`${cp}.id 只能是小写字母、数字、连字符`);
    else if (cityIds.has(city.id)) errors.push(`${cp}.id 重复："${city.id}"`);
    else cityIds.add(city.id);

    if (!nonEmpty(city.name)) errors.push(`${cp}.name 不能为空`);
    if (!nonEmpty(city.map)) errors.push(`${cp}.map 不能为空`);
    if (typeof city.dateLabel !== 'string') errors.push(`${cp}.dateLabel 必须是字符串（可空）`);

    if (!city.overview || typeof city.overview !== 'object') {
      errors.push(`${cp}.overview 缺失`);
    } else {
      if (!unit(city.overview.x)) errors.push(`${cp}.overview.x 必须是 0 到 1 之间的数`);
      if (!unit(city.overview.y)) errors.push(`${cp}.overview.y 必须是 0 到 1 之间的数`);
      if (city.overview.side !== undefined && !['left', 'right'].includes(city.overview.side)) {
        errors.push(`${cp}.overview.side 只能是 left 或 right`);
      }
    }

    if (!Array.isArray(city.spots) || city.spots.length === 0) {
      errors.push(`${cp}.spots 至少要有一个标点`);
      return;
    }

    const spotIds = new Set();
    city.spots.forEach((spot, si) => {
      const sp = `${cp}.spots[${si}]`;
      if (!nonEmpty(spot.id) || !ID_RE.test(spot.id)) errors.push(`${sp}.id 只能是小写字母、数字、连字符`);
      else if (spotIds.has(spot.id)) errors.push(`${sp}.id 重复："${spot.id}"`);
      else spotIds.add(spot.id);

      if (!nonEmpty(spot.name)) errors.push(`${sp}.name 不能为空`);
      if (typeof spot.dateLabel !== 'string') errors.push(`${sp}.dateLabel 必须是字符串（可空）`);
      if (!unit(spot.x)) errors.push(`${sp}.x 必须是 0 到 1 之间的数（${spot.id ?? '?'}）`);
      if (!unit(spot.y)) errors.push(`${sp}.y 必须是 0 到 1 之间的数（${spot.id ?? '?'}）`);

      if (!Array.isArray(spot.photos) || spot.photos.length === 0) {
        errors.push(`${sp}.photos 至少要有一张照片`);
        return;
      }
      spot.photos.forEach((photo, pi) => {
        const pp = `${sp}.photos[${pi}]`;
        if (!nonEmpty(photo.src)) errors.push(`${pp}.src 不能为空`);
        if (!nonEmpty(photo.alt)) errors.push(`${pp}.alt 不能为空（${spot.id ?? '?'}）`);
        if (!nonEmpty(photo.caption)) errors.push(`${pp}.caption 不能为空`);
      });
    });
  });

  return errors;
}

export function totalSpots(data) {
  return (data?.cities ?? []).reduce((n, c) => n + (c.spots?.length ?? 0), 0);
}

export function totalPhotos(data) {
  return (data?.cities ?? []).reduce(
    (n, c) => n + (c.spots ?? []).reduce((m, s) => m + (s.photos?.length ?? 0), 0),
    0,
  );
}

export function getCity(data, id) {
  return (data?.cities ?? []).find((c) => c.id === id) ?? null;
}
