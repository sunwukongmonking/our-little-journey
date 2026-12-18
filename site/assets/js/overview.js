import { totalSpots } from './model.js';

/**
 * Fill the overview section: title, count, the illustrated map,
 * a dashed route between cities and one pin button per city.
 */
export function renderOverview({ section, data, onSelectCity }) {
  const titleEl = section.querySelector('#overview-title');
  const subtitleEl = section.querySelector('#overview-subtitle');
  const countEl = section.querySelector('#overview-count');
  const mapEl = section.querySelector('#overview-map');

  if (titleEl) titleEl.textContent = data.overviewTitle;
  if (subtitleEl) subtitleEl.textContent = data.overviewSubtitle;
  if (countEl) countEl.textContent = `${data.cities.length} 座城市 · ${totalSpots(data)} 个地方`;
  if (!mapEl) return;

  const frame = document.createElement('div');
  frame.className = 'overview__frame';

  const img = document.createElement('img');
  img.className = 'overview-art';
  img.src = 'assets/maps/overview.svg';
  img.alt = '手绘旅行路线示意图';
  img.draggable = false;
  frame.appendChild(img);

  const svgNS = 'http://www.w3.org/2000/svg';
  const route = document.createElementNS(svgNS, 'svg');
  route.setAttribute('class', 'overview-route');
  route.setAttribute('viewBox', '0 0 100 100');
  route.setAttribute('preserveAspectRatio', 'none');
  route.setAttribute('aria-hidden', 'true');
  if (data.cities.length > 1) {
    const line = document.createElementNS(svgNS, 'polyline');
    line.setAttribute('points', data.cities
      .map((c) => `${(c.overview.x * 100).toFixed(2)},${(c.overview.y * 100).toFixed(2)}`)
      .join(' '));
    route.appendChild(line);
  }
  frame.appendChild(route);

  for (const city of data.cities) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'city-pin';
    btn.dataset.cityId = city.id;
    btn.style.setProperty('--x', `${city.overview.x * 100}%`);
    btn.style.setProperty('--y', `${city.overview.y * 100}%`);
    btn.dataset.side = city.overview.side === 'left' ? 'left' : 'right';
    btn.setAttribute('aria-label', `${city.name}，${city.spots.length} 个地方，点开看看`);

    const dot = document.createElement('span');
    dot.className = 'city-pin__dot';
    dot.setAttribute('aria-hidden', 'true');
    dot.appendChild(document.createElement('i'));

    const label = document.createElement('span');
    label.className = 'city-pin__label';
    label.setAttribute('aria-hidden', 'true');
    const name = document.createElement('span');
    name.className = 'city-pin__name';
    name.textContent = city.name;
    const meta = document.createElement('span');
    meta.className = 'city-pin__meta';
    meta.textContent = `${city.spots.length} 个地方`;
    label.append(name, meta);

    btn.append(dot, label);
    btn.addEventListener('click', () => onSelectCity(city.id));
    frame.appendChild(btn);
  }

  mapEl.replaceChildren(frame);
}
