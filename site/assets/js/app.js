import data from '../../data/trips.js';
import { validateTrips, getCity, totalSpots, totalPhotos } from './model.js';
import { createLetterDialog } from './letter.js';
import { renderOverview } from './overview.js';
import { createCityMap } from './city-map.js';
import { createMemorySheet } from './sheet.js';
import { createCitySwitcher } from './city-switcher.js';

const $ = (sel, root = document) => root.querySelector(sel);

const els = {
  app: $('#app'),
  layer: $('#letter-layer'),
  overview: $('#overview'),
  overviewTitle: $('#overview-title'),
  openLetter: $('#open-letter'),
  cityView: $('#city-view'),
  cityTitle: $('#city-title'),
  cityDates: $('#city-dates'),
  citySwitcher: $('#city-switcher'),
  cityMap: $('#city-map'),
  backOverview: $('#back-overview'),
  zoomIn: $('#zoom-in'),
  zoomOut: $('#zoom-out'),
  zoomReset: $('#zoom-reset'),
  sheet: $('#memory-sheet'),
};

let letter = null;
let cityMap = null;
let sheet = null;
let citySwitcher = null;
let activeCityId = null;

function showOverview() {
  if (!cityMap) return;
  if (sheet && sheet.isOpen()) sheet.close();
  cityMap.close();
  els.cityView.hidden = true;
  els.overview.hidden = false;
  document.body.dataset.view = 'overview';
  const previous = activeCityId;
  activeCityId = null;
  const pin = previous
    ? els.overview.querySelector(`.city-pin[data-city-id="${previous}"]`)
    : null;
  (pin || els.overviewTitle).focus({ preventScroll: true });
}

function showCity(cityId, { animate = false } = {}) {
  const city = getCity(data, cityId);
  if (!city || !cityMap || !citySwitcher) return;
  if (sheet && sheet.isOpen()) sheet.close();
  activeCityId = cityId;

  els.overview.hidden = true;
  els.cityView.hidden = false;
  document.body.dataset.view = 'city';

  els.cityTitle.textContent = city.name;
  els.cityDates.textContent = city.dateLabel || '';
  els.cityDates.hidden = !city.dateLabel;
  citySwitcher.setCity(cityId, { animate });

  try {
    cityMap.open(city);
  } catch (err) {
    console.error('打开城市地图失败', err);
  }
  if (!animate) citySwitcher.focusCurrent();
}

function handleSpotSelect({ city, spot, trigger }) {
  if (!cityMap || !sheet) return;
  cityMap.setActiveSpot(spot.id);
  sheet.open({ city, spot, trigger });

  const isDesktop = window.matchMedia('(min-width: 900px)').matches;
  const bottom = isDesktop
    ? 20
    : Math.max(180, Math.min(window.innerHeight * 0.68, els.sheet.offsetHeight || 420));
  const right = isDesktop ? Math.min(420, Math.round(window.innerWidth * 0.38)) : 20;
  cityMap.focusSpot(spot.id, { bottom, right });
}

function init() {
  const problems = validateTrips(data);
  if (problems.length) console.error('trips 数据有问题：', problems);

  renderOverview({ section: els.overview, data, onSelectCity: showCity });

  cityMap = createCityMap({
    container: els.cityMap,
    onSpotSelect: handleSpotSelect,
  });

  sheet = createMemorySheet({
    el: els.sheet,
    onClose: () => { if (cityMap) cityMap.setActiveSpot(null); },
  });

  citySwitcher = createCitySwitcher({
    track: els.citySwitcher,
    data,
    onSelectCity: (cityId) => showCity(cityId, { animate: true }),
  });

  letter = createLetterDialog({
    data,
    layer: els.layer,
    appRoot: els.app,
    onClose: () => {
      document.body.dataset.view = 'overview';
      els.openLetter.focus({ preventScroll: true });
    },
  });

  els.openLetter.addEventListener('click', () => letter.open());
  els.backOverview.addEventListener('click', showOverview);
  els.zoomIn.addEventListener('click', () => cityMap.zoomIn());
  els.zoomOut.addEventListener('click', () => cityMap.zoomOut());
  els.zoomReset.addEventListener('click', () => cityMap.reset());

  // Small quality-of-life: expose counts for the curious (not used by the UI).
  document.documentElement.dataset.spots = String(totalSpots(data));
  document.documentElement.dataset.photos = String(totalPhotos(data));

  letter.open();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
