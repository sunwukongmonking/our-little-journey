// Bboxes are [west, south, east, north] in degrees (WGS84) and include every spot.
export const CITY_BBOX = {
  tianjin: { west: 117.125, south: 39.075, east: 117.385, north: 39.19 },
  changsha: { west: 112.92, south: 28.155, east: 113.08, north: 28.265 },
  chongqing: { west: 106.34, south: 29.50, east: 106.62, north: 29.66 },
};

export const ZOOM = 15;
export const TILE_URL = (z, x, y) => `https://tile.openstreetmap.de/${z}/${x}/${y}.png`;

export function lonToTileX(lon, z) {
  return Math.floor((lon + 180) / 360 * 2 ** z);
}
export function latToTileY(lat, z) {
  const r = lat * Math.PI / 180;
  return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z);
}
