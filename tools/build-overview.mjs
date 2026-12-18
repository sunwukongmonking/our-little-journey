import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoMercator, geoPath } from 'd3-geo';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const cacheDir = path.join(root, 'tools', 'cache');
mkdirSync(cacheDir, { recursive: true });
const geoFile = path.join(cacheDir, 'china.json');

if (!existsSync(geoFile)) {
  const url = 'https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json';
  const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  writeFileSync(geoFile, Buffer.from(await r.arrayBuffer()));
  console.log('downloaded china.json');
}

const geo = JSON.parse(readFileSync(geoFile, 'utf8'));
const reverseGeometry = (geom) => {
  if (!geom) return geom;
  if (geom.type === 'Polygon') {
    return { ...geom, coordinates: geom.coordinates.map((ring) => ring.slice().reverse()) };
  }
  if (geom.type === 'MultiPolygon') {
    return { ...geom, coordinates: geom.coordinates.map((poly) => poly.map((ring) => ring.slice().reverse())) };
  }
  return geom;
};
// DataV rings wind the GeoJSON way; d3-geo reads spherical polygons the other way.
const features = (geo.features || []).map((f) => ({ ...f, geometry: reverseGeometry(f.geometry) }));
console.log('features:', features.length, features.slice(0, 6).map(f => f.properties?.name).join(', '));
const fc = { type: 'FeatureCollection', features };

const W = 1000, H = 760;
// Mercator shape is what most Chinese readers recognise; fit with a generous margin.
const projection = geoMercator().fitExtent([[46, 30], [W - 46, H - 30]], fc);
const pathGen = geoPath(projection);

const colours = ['#ebdfc5', '#f0e6cf', '#e8dabf', '#eee2c9', '#eadfc7'];

let paths = '';
features.forEach((f, i) => {
  const d = pathGen(f);
  if (!d) return;
  const fill = colours[i % colours.length];
  paths += `<path d="${d}" fill="${fill}" stroke="#9b8367" stroke-opacity=".72" stroke-width="1.35" stroke-linejoin="round"/>`;
});

// A faint inner outline to add a hand-inked feel.
const defs = `
  <filter id="rough" x="-3%" y="-3%" width="106%" height="106%">
    <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <radialGradient id="wash" cx="50%" cy="45%" r="62%">
    <stop offset="0%" stop-color="#f0e3c8" stop-opacity=".85"/>
    <stop offset="100%" stop-color="#f0e3c8" stop-opacity="0"/>
  </radialGradient>
`;

const star = (x, y, s = 7, opacity = .5) => {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 4 * i;
    const r = i % 2 === 0 ? s : s * 0.28;
    pts.push(`${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="#b4513a" opacity="${opacity}"/>`;
};

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="手绘中国旅行路线示意底图">
  <defs>${defs}</defs>
  <rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="#f8f1e1"/>
  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="25" fill="none" stroke="#a88d6b" stroke-opacity=".4" stroke-width="1.5"/>
  <rect x="15" y="15" width="${W - 30}" height="${H - 30}" rx="18" fill="none" stroke="#b89f7e" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="1 7" stroke-linecap="round"/>
  <ellipse cx="500" cy="390" rx="420" ry="320" fill="url(#wash)"/>
  <g filter="url(#rough)" opacity=".97">${paths}</g>
  <!-- little compass -->
  <g transform="translate(884 664)" opacity=".72">
    <circle r="30" fill="#f8f1e1" stroke="#a88d6b" stroke-width="1.2"/>
    <circle r="23" fill="none" stroke="#a88d6b" stroke-width=".8" stroke-dasharray="1 4"/>
    <path d="M0 -20 L5 0 L0 20 L-5 0 Z" fill="#b4513a" opacity=".8"/>
    <path d="M-20 0 L0 -5 L20 0 L0 5 Z" fill="#7d6d5c" opacity=".55"/>
    <circle r="2.4" fill="#f8f1e1"/>
    <text x="0" y="-36" text-anchor="middle" font-family="Georgia, serif" font-size="12" fill="#7d6d5c" letter-spacing="1">N</text>
  </g>
  ${star(129, 105, 8, .45)}
  ${star(156, 136, 4, .45)}
  ${star(860, 124, 5, .35)}
  <text x="50" y="714" font-family="Georgia, 'Times New Roman', serif" font-size="13" letter-spacing="3.6" fill="#8d7a66">OUR LITTLE JOURNEY · 2026</text>
  <path d="M50 100 h76" stroke="#b4513a" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
  <path d="M50 112 h44" stroke="#b4513a" stroke-width="1.6" stroke-linecap="round" opacity=".42"/>
</svg>
`;

const out = path.join(root, 'site', 'assets', 'maps');
mkdirSync(out, { recursive: true });
writeFileSync(path.join(out, 'overview.svg'), svg);
console.log('wrote overview.svg', svg.length, 'bytes');
console.log('map bounds px:', pathGen.bounds(fc).flat().map(n => n.toFixed(1)).join(', '));

const cityPoints = {
  tianjin: [117.20, 39.13],
  changsha: [112.975, 28.20],
  chongqing: [106.55, 29.56],
};
const positions = {};
for (const [id, lonlat] of Object.entries(cityPoints)) {
  const [x, y] = projection(lonlat);
  positions[id] = { x: +(x / W).toFixed(4), y: +(y / H).toFixed(4) };
}
console.log('overview positions:', JSON.stringify(positions));
writeFileSync(path.join(cacheDir, 'overview-positions.json'), JSON.stringify(positions, null, 2));
