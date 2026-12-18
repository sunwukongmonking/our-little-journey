import { CITY_MAP } from './model.js';

/**
 * One pan/zoom city map powered by a local copy of Leaflet (global L).
 * The hand-made city picture is a plain image overlay in a simple pixel CRS.
 */
export function createCityMap({ container, onSpotSelect }) {
  let map = null;
  let currentCity = null;
  let fitZoom = 0;
  let spotsCenter = null;
  const markers = new Map();
  let activeId = null;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toLatLng = (x, y) => window.L.latLng(CITY_MAP.height * (1 - y), CITY_MAP.width * x);
  const center = () => window.L.latLng(CITY_MAP.height / 2, CITY_MAP.width / 2);

  function syncZoomAttr() {
    if (!map) return;
    container.dataset.zoom = map.getZoom().toFixed(2);
    // At the whole-city view only the numbered dots show; labels appear as
    // soon as she zooms in a little (or on hover / focus).
    container.classList.toggle('show-labels', map.getZoom() >= fitZoom + 0.49);
  }

  function close() {
    if (map) {
      map.remove();
      map = null;
    }
    currentCity = null;
    fitZoom = 0;
    spotsCenter = null;
    activeId = null;
    markers.clear();
    container.replaceChildren();
    container.dataset.zoom = '';
    container.dataset.city = '';
    container.classList.remove('is-ready');
  }

  function open(city) {
    const L = window.L;
    if (!L) throw new Error('Leaflet 没有加载');

    close();
    currentCity = city;
    container.dataset.city = city.id;

    const bounds = L.latLngBounds([[0, 0], [CITY_MAP.height, CITY_MAP.width]]);

    map = L.map(container, {
      crs: L.CRS.Simple,
      minZoom: -6,
      maxZoom: 4,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 100,
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: false,
      inertia: true,
      fadeAnimation: false,
    });

    L.imageOverlay(city.map, bounds, {
      interactive: false,
      alt: `${city.name}手绘旅行地图`,
      className: 'city-base',
    }).addTo(map);

    city.spots.forEach((spot, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spot-pin';
      btn.dataset.spotId = spot.id;
      btn.setAttribute('aria-label', `第 ${index + 1} 站：${spot.name}`);

      const dot = document.createElement('span');
      dot.className = 'spot-pin__dot';
      dot.textContent = String(index + 1);
      const label = document.createElement('span');
      label.className = 'spot-pin__label';
      label.textContent = spot.name;
      btn.append(dot, label);

      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        onSpotSelect({ city, spot, index, trigger: btn });
      });

      const icon = L.divIcon({
        className: 'spot-marker',
        html: btn,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });
      const marker = L.marker(toLatLng(spot.x, spot.y), {
        icon,
        keyboard: false,
        riseOnHover: true,
        zIndexOffset: index,
      }).addTo(map);
      markers.set(spot.id, { marker, btn });
    });

    // Center of all the pins: the + button zooms around the memories,
    // not around the blank middle of the whole drawn page.
    const xs = city.spots.map((s) => s.x);
    const ys = city.spots.map((s) => s.y);
    spotsCenter = toLatLng(
      (Math.min(...xs) + Math.max(...xs)) / 2,
      (Math.min(...ys) + Math.max(...ys)) / 2,
    );

    map.on('zoomend', syncZoomAttr);

    map.fitBounds(bounds, { animate: false, padding: [0, 0] });
    fitZoom = map.getZoom();
    map.setMinZoom(fitZoom);
    map.setMaxZoom(fitZoom + 2);
    map.setMaxBounds(bounds.pad(0.2));
    syncZoomAttr();
    container.classList.add('is-ready');
    requestAnimationFrame(() => {
      if (map) map.invalidateSize();
    });
  }

  function zoomIn() {
    if (!map) return;
    const next = Math.min(map.getMaxZoom(), map.getZoom() + 0.5);
    if (spotsCenter) map.setZoomAround(spotsCenter, next, { animate: !reduceMotion() });
    else map.setZoom(next);
  }

  function zoomOut() {
    if (!map) return;
    map.setZoom(Math.max(map.getMinZoom(), map.getZoom() - 0.5), { animate: !reduceMotion() });
  }

  function reset() {
    if (!map) return;
    map.setView(center(), fitZoom, { animate: !reduceMotion() });
  }

  function setActiveSpot(id) {
    activeId = id;
    for (const [key, { btn }] of markers) {
      const on = key === id;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    }
  }

  /**
   * Pan the map (if needed) so the selected pin stays in the visible part
   * next to the memory sheet. Insets are in CSS pixels.
   */
  function focusSpot(id, { bottom = 24, right = 24 } = {}) {
    const L = window.L;
    if (!map || !L) return;
    const entry = markers.get(id);
    if (!entry) return;
    map.panInside(entry.marker.getLatLng(), {
      paddingTopLeft: L.point(28, 102),
      paddingBottomRight: L.point(right + 28, bottom + 12),
      animate: !reduceMotion(),
    });
  }

  return { open, close, zoomIn, zoomOut, reset, setActiveSpot, focusSpot };
}
