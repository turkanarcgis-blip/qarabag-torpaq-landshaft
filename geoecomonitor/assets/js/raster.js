import {
  BBOX, STUDY_AREA, DISTRICTS, LULC_CLASSES, SOIL_CLASSES, DEG_CLASSES, NDVI_SHAPE, YEARS,
} from './data.js';
import { clamp, lerp, makeNoise, fbm, ridge, pointInPolygon, colorRamp, rgb, hex2rgb } from './util.js';

export const W = 560;
export const H = 520;

const LON0 = BBOX.west;
const LAT0 = BBOX.north;
const DLON = BBOX.east - BBOX.west;
const DLAT = BBOX.north - BBOX.south;

const xToLon = (x) => LON0 + ((x + 0.5) / W) * DLON;
const yToLat = (y) => LAT0 - ((y + 0.5) / H) * DLAT;

const URBAN = [
  [46.75, 39.83, 0.019], [46.75, 39.76, 0.012], [46.93, 39.99, 0.015],
  [47.13, 40.37, 0.013], [47.03, 39.40, 0.011], [47.15, 39.60, 0.01],
  [46.65, 39.08, 0.009], [46.04, 40.11, 0.008], [46.55, 39.64, 0.008],
];
const WATER = [
  [46.76, 40.02, 0.019], [46.94, 39.15, 0.013], [46.78, 40.14, 0.011], [46.58, 39.30, 0.009],
];

const shapeNoise = makeNoise(515151);

/** Irregular blob test so towns and reservoirs do not look like perfect circles. */
function inBlob(lon, lat, cx, cy, r) {
  const dx = (lon - cx) * Math.cos((lat * Math.PI) / 180);
  const dy = lat - cy;
  const d = Math.hypot(dx, dy);
  if (d > r * 1.35) return false;
  const ang = Math.atan2(dy, dx);
  const wobble = 0.72 + 0.6 * shapeNoise(Math.cos(ang) * 2.2 + 8, Math.sin(ang) * 2.2 + 8);
  return d < r * wobble;
}

const FIELDS = {};
export function getFields() {
  if (FIELDS.ready) return FIELDS;
  const N = W * H;
  const mask = new Uint8Array(N);
  const elev = new Float32Array(N);
  const slope = new Float32Array(N);
  const ndvi90 = new Float32Array(N);
  const ndvi26 = new Float32Array(N);
  const severity = new Float32Array(N);
  const eroRisk = new Float32Array(N);
  const salRisk = new Float32Array(N);
  const lulc = new Uint8Array(N);
  const soil = new Uint8Array(N);
  const veg = new Float32Array(N);

  const nA = makeNoise(1337), nB = makeNoise(90210), nC = makeNoise(4242), nD = makeNoise(777);

  const sites = DISTRICTS;
  const sevOf = sites.map((d) => (d.deg[1] * 25 + d.deg[2] * 50 + d.deg[3] * 75 + d.deg[4] * 100) / 100);

  for (let y = 0; y < H; y++) {
    const lat = yToLat(y);
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const lon = xToLon(x);
      if (!pointInPolygon(lon, lat, STUDY_AREA)) continue;
      mask[i] = 1;

      let wsum = 0, e = 0, v0 = 0, v1 = 0, sv = 0, er = 0, sa = 0;
      for (let k = 0; k < sites.length; k++) {
        const s = sites[k];
        const dx = (lon - s.lon) * Math.cos((lat * Math.PI) / 180);
        const dy = lat - s.lat;
        const w = 1 / (dx * dx + dy * dy + 0.0025);
        wsum += w;
        e += w * s.elev;
        v0 += w * s.ndvi0;
        v1 += w * s.ndvi1;
        sv += w * sevOf[k];
        er += w * s.erosion;
        sa += w * s.salinity;
      }
      e /= wsum; v0 /= wsum; v1 /= wsum; sv /= wsum; er /= wsum; sa /= wsum;

      const nx = (x / W) * 11, ny = (y / H) * 10;
      const rid = ridge(nA, nx * 1.9, ny * 1.9, 5);
      const det = fbm(nB, nx * 6.5, ny * 6.5, 4);
      elev[i] = clamp(e + (e / 2400) * 1700 * (rid - 0.3) + (det - 0.5) * 340, 12, 4200);
      const elevBoost = clamp((elev[i] - 500) / 1600) * 0.11;
      const base90 = clamp(v0 + elevBoost + (fbm(nC, nx * 2.2, ny * 2.2, 4) - 0.5) * 0.34, 0.06, 0.94);
      // the 1990→2026 decline is modulated spatially so ΔNDVI follows terrain belts
      const lossFactor = 0.45 + 1.05 * fbm(nD, nx * 3, ny * 3, 3);
      ndvi90[i] = base90;
      ndvi26[i] = clamp(base90 - (v0 - v1) * lossFactor, 0.04, 0.94);
      severity[i] = clamp(sv + (fbm(nA, nx * 4.1, ny * 4.1, 3) - 0.5) * 18, 0, 100);
      eroRisk[i] = clamp(0.78 * er + (fbm(nB, nx * 5, ny * 5, 3) - 0.5) * 16, 0, 100);
      salRisk[i] = clamp(0.82 * sa + (fbm(nC, nx * 4.4, ny * 4.4, 3) - 0.5) * 14, 0, 100);
    }
  }

  // slope from the elevation gradient (metres per metre)
  for (let y = 1; y < H - 1; y++) {
    const lat = yToLat(y);
    const dxm = (DLON / W) * 111320 * Math.cos((lat * Math.PI) / 180);
    const dym = (DLAT / H) * 110574;
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (!mask[i] || !mask[i - 1] || !mask[i + 1] || !mask[i - W] || !mask[i + W]) continue;
      const gx = (elev[i + 1] - elev[i - 1]) / (2 * dxm);
      const gy = (elev[i + W] - elev[i - W]) / (2 * dym);
      slope[i] = Math.atan(Math.hypot(gx, gy)) * (180 / Math.PI);
    }
  }

  // smoothed slope keeps the derived indices from turning into pixel-level speckle
  const slopeS = new Float32Array(N);
  {
    const R = 3;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let sum = 0, cnt = 0;
        for (let dy = -R; dy <= R; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= H) continue;
          for (let dx = -R; dx <= R; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= W) continue;
            const j = yy * W + xx;
            if (!mask[j]) continue;
            sum += slope[j];
            cnt++;
          }
        }
        slopeS[y * W + x] = cnt ? sum / cnt : slope[y * W + x];
      }
    }
  }

  // salinity risk gets a lowland / low-slope boost, as in the underlying methodology
  for (let i = 0; i < N; i++) {
    if (!mask[i]) continue;
    const lowland = clamp((650 - elev[i]) / 650);
    salRisk[i] = clamp(salRisk[i] * 1.15 + lowland * 30 + (slopeS[i] < 3 ? 4 : 0), 0, 100);
    eroRisk[i] = clamp(eroRisk[i] * 0.95 + clamp((slopeS[i] - 2) / 18) * 55, 0, 100);
    severity[i] = clamp(severity[i] * 0.9 + clamp(slopeS[i], 0, 16) * 1.8 + (fbm(nC, (i % W) / 34, Math.floor(i / W) / 34, 2) - 0.5) * 90, 0, 100);
    veg[i] = clamp(((ndvi26[i] - 0.2) / 0.55) * 100 + (fbm(nD, (i % W) / 9, Math.floor(i / W) / 9, 2) - 0.5) * 10, 0, 100);
  }

  // land cover / soil classification
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!mask[i]) continue;
      const lon = xToLon(x), lat = yToLat(y);
      const nd = ndvi26[i], el = elev[i], sl = slopeS[i];

      let cls = 4; // bare
      if (URBAN.some(([cx, cy, r]) => inBlob(lon, lat, cx, cy, r))) cls = 7;
      else if (WATER.some(([cx, cy, r]) => inBlob(lon, lat, cx, cy, r))) cls = 6;
      else if (el > 2400 || sl > 22) cls = 5;
      else if (nd > 0.60 && el > 400 && el < 2450) cls = 0;
      else if (nd > 0.545) cls = 1;
      else if (el < 650 && sl < 6 && nd > 0.44 && salRisk[i] < 58) cls = 3;
      else if (nd > 0.475) cls = 2;
      else if (nd > 0.42) cls = 2;
      else if (nd > 0.34 && el > 900) cls = 2;
      lulc[i] = cls;

      let s = 4;
      if (el > 1750) s = 0;
      else if (salRisk[i] > 58 && el < 520) s = 5;
      else if (el > 1150) s = 1;
      else if (el > 700) s = 2;
      else if (el > 340) s = 3;
      if (el < 430 && sl < 3.2 && cls !== 6 && cls !== 7) s = 6;
      soil[i] = s;
    }
  }

  Object.assign(FIELDS, {
    ready: true, N, mask, elev, slope, slopeS, ndvi90, ndvi26, severity, eroRisk, salRisk, lulc, soil, veg,
  });
  return FIELDS;
}

/* ------------------------------- ramps ------------------------------- */
const RAMP_NDVI = colorRamp([
  [0, [104, 74, 42]], [0.22, [172, 136, 78]], [0.34, [212, 184, 108]], [0.44, [230, 216, 140]],
  [0.54, [172, 202, 106]], [0.64, [104, 164, 94]], [0.74, [44, 124, 78]], [0.88, [16, 88, 58]],
]);
const RAMP_DNDVI = colorRamp([
  [0, [165, 0, 38]], [0.18, [215, 48, 39]], [0.34, [244, 109, 67]], [0.48, [254, 224, 139]],
  [0.62, [217, 239, 139]], [0.78, [102, 189, 99]], [0.9, [26, 152, 80]], [1, [0, 104, 55]],
]);
const RAMP_HYPSO = colorRamp([
  [0, [52, 78, 60]], [0.14, [96, 122, 78]], [0.32, [152, 160, 96]], [0.5, [190, 172, 120]],
  [0.68, [214, 199, 166]], [0.84, [236, 231, 220]], [1, [255, 255, 255]],
]);
const RAMP_SLOPE = colorRamp([
  [0, [47, 125, 79]], [0.2, [127, 174, 79]], [0.4, [217, 209, 106]], [0.6, [242, 193, 78]],
  [0.78, [239, 138, 72]], [0.9, [217, 95, 74]], [1, [168, 58, 58]],
]);
const RAMP_RISK = colorRamp([
  [0, [216, 240, 208]], [0.25, [207, 224, 138]], [0.5, [242, 193, 78]], [0.75, [239, 138, 72]], [1, [192, 57, 43]],
]);
const RAMP_VEG = colorRamp([
  [0, [232, 245, 236]], [0.35, [127, 208, 163]], [0.7, [47, 158, 107]], [1, [15, 107, 70]],
]);

const classLegend = (classes) => ({ kind: 'class', items: classes.map((c) => ({ color: c.color, label: c.label })) });
const SLOPE_CLASSES = [
  { label: '0–2° (düzən)', color: rgb(RAMP_SLOPE(0.05)) },
  { label: '2–5° (zəif meyil)', color: rgb(RAMP_SLOPE(0.25)) },
  { label: '5–10° (orta)', color: rgb(RAMP_SLOPE(0.45)) },
  { label: '10–15° (güclü)', color: rgb(RAMP_SLOPE(0.62)) },
  { label: '15–20° (çox güclü)', color: rgb(RAMP_SLOPE(0.74)) },
  { label: '20–30° (sıldırım)', color: rgb(RAMP_SLOPE(0.88)) },
  { label: '> 30° (uçqun təhlükəli)', color: rgb(RAMP_SLOPE(1)) },
];
const RISK_CLASSES = [
  { label: 'Çox zəif (< 20)', color: rgb(RAMP_RISK(0.05)) },
  { label: 'Zəif (20–35)', color: rgb(RAMP_RISK(0.3)) },
  { label: 'Orta (35–50)', color: rgb(RAMP_RISK(0.52)) },
  { label: 'Güclü (50–70)', color: rgb(RAMP_RISK(0.76)) },
  { label: 'Çox güclü (> 70)', color: rgb(RAMP_RISK(1)) },
];

export const LAYERS = [
  { key: 'ndvi26', name: 'NDVI — bitki örtüyü indeksi', short: 'NDVI', swatch: '#2f7d4f', tag: 'indeks',
    desc: 'Sentinel-2 əsasında hesablanmış Normallaşdırılmış Nisbi Bitki Örtüyü İndeksi.' },
  { key: 'dndvi', name: 'ΔNDVI — vegetasiya dəyişməsi', short: 'ΔNDVI', swatch: '#d73027', tag: 'overlay',
    desc: '1990 və 2026-cı illər NDVI fərqi; mənfi qiymətlər bitki örtüyünün azalmasını göstərir.' },
  { key: 'degradation', name: 'Torpaq deqradasiyası', short: 'Deqradasiya', swatch: '#ef8a48', tag: 'tematik',
    desc: 'Münbitliyin azalması, eroziya, şorlaşma, çirklənmə və texnogen pozulma üzrə inteqral qiymətləndirmə.' },
  { key: 'erosion', name: 'Eroziya riski', short: 'Eroziya', swatch: '#c0392b', tag: 'risk',
    desc: 'Yamac meyilliliyi, bitki örtüyü və torpaq xassələri əsasında su eroziyası riski.' },
  { key: 'salinity', name: 'Şorlaşma riski', short: 'Şorlaşma', swatch: '#c9a949', tag: 'risk',
    desc: 'Düzən relyef, yeraltı suların səviyyəsi və duz balansı əsasında şorlaşma riski.' },
  { key: 'lulc', name: 'Torpaq örtüyü (LULC)', short: 'LULC', swatch: '#e3c95f', tag: 'təsnifat',
    desc: 'Torpaqdan istifadə və torpaq örtüyünün təsnifatı (8 sinif).' },
  { key: 'soil', name: 'Torpaq xəritəsi', short: 'Torpaq', swatch: '#a37b4f', tag: 'tematik',
    desc: 'Torpaq yarımtip və növmüxtəlifliklərinin əsas xəritəsi.' },
  { key: 'dem', name: 'Rəqəmsal relyef modeli (DEM)', short: 'DEM', swatch: '#d6c7a6', tag: 'relyef',
    desc: 'Hündürlük modeli və hillshade (işıqlandırma) təbəqəsi.' },
  { key: 'slope', name: 'Yamacların meyilliliyi', short: 'Yamac', swatch: '#ef8a48', tag: 'relyef',
    desc: 'DEM əsasında hesablanmış yamac meyilliliyi, dərəcə ilə.' },
  { key: 'veg', name: 'Bitki örtüyünün sıxlığı', short: 'Sıxlıq', swatch: '#2f9e6b', tag: 'indeks',
    desc: 'NDVI-dən törədilmiş bitki örtüyünün sıxlıq faizi.' },
];

const cache = new Map();

function makeCanvas() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
}

function paint(fn, { alpha = 255 } = {}) {
  const { mask, N } = getFields();
  const canvas = makeCanvas();
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;
  let count = 0;
  for (let i = 0; i < N; i++) {
    const o = i * 4;
    if (!mask[i]) { data[o + 3] = 0; continue; }
    const c = fn(i);
    data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = alpha;
    count++;
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, count };
}

const slopeClassAt = (v) => (v < 2 ? 0 : v < 5 ? 1 : v < 10 ? 2 : v < 15 ? 3 : v < 20 ? 4 : v < 30 ? 5 : 6);
const riskClassAt = (v) => (v < 20 ? 0 : v < 35 ? 1 : v < 50 ? 2 : v < 70 ? 3 : 4);
const degClassAt = (v) => (v < 20 ? 0 : v < 35 ? 1 : v < 50 ? 2 : v < 65 ? 3 : 4);

export function renderLayer(key, opts = {}) {
  const f = getFields();

  if (key === 'ndvi' || key === 'ndvi26' || key === 'ndvi1990' || key === 'dndvi' || key === 'ndvi-year') {
    const year = opts.year ?? 2026;
    const cacheKey = `ndvi-${key}-${year}-${opts.scenario || 'base'}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const yearIdx = YEARS.indexOf(year);
    let t = 1;
    if (yearIdx >= 0) t = NDVI_SHAPE[yearIdx];
    else if (year < 1990) t = 0;
    else if (year > 2026) t = 1;

    let mean = 0, sum = 0;
    const { canvas } = paint((i) => {
      if (key === 'dndvi') {
        const dv = f.ndvi26[i] - f.ndvi90[i];
        mean += dv; sum++;
        return RAMP_DNDVI(clamp((dv + 0.3) / 0.3));
      }
      let v;
      if (year <= 1990) v = f.ndvi90[i];
      else if (year >= 2026) v = f.ndvi26[i];
      else v = lerp(f.ndvi90[i], f.ndvi26[i], clamp(t));
      if (year > 2026) {
        const sc = opts.scenario === 'dry' ? -0.019 : opts.scenario === 'restore' ? 0.028 : -0.004;
        v = clamp(v + sc * (year - 2026), 0.02, 0.95);
      }
      mean += v; sum++;
      return RAMP_NDVI((v - 0.1) / 0.72);
    });

    const result = {
      key, canvas, date: year,
      legend: {
        kind: 'ramp',
        gradient: `linear-gradient(90deg, ${[0, 0.2, 0.4, 0.6, 0.8, 1].map((s) => rgb(RAMP_NDVI(s))).join(', ')})`,
        ticks: key === 'dndvi' ? ['−0,30', '−0,22', '−0,15', '−0,08', '0'] : ['0,10', '0,30', '0,50', '0,70', '0,90'],
      },
      stats: { mean: mean / Math.max(sum, 1) },
    };
    if (key === 'ndvi') result.legend.gradient = `linear-gradient(90deg, ${[0, 0.2, 0.4, 0.6, 0.8, 1].map((s) => rgb(RAMP_NDVI(s))).join(', ')})`;
    cache.set(cacheKey, result);
    return result;
  }

  if (cache.has(key)) return cache.get(key);
  let out;

  switch (key) {
    case 'dem': {
      let min = 1e9, max = -1e9;
      const vals = new Float32Array(f.N);
      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          const i = y * W + x;
          if (!f.mask[i]) continue;
          const dzdx = f.elev[i + 1] - f.elev[i - 1];
          const dzdy = f.elev[i + W] - f.elev[i - W];
          // light from the north-west
          const shade = clamp(0.72 + (-dzdx * 0.9 - dzdy * 0.9) / 700, 0.35, 1.45);
          vals[i] = shade;
          if (f.elev[i] < min) min = f.elev[i];
          if (f.elev[i] > max) max = f.elev[i];
        }
      }
      out = paint((i) => {
        const base = RAMP_HYPSO((f.elev[i] - min) / (max - min));
        const s = vals[i] || 1;
        return [clamp(base[0] * s, 0, 255), clamp(base[1] * s, 0, 255), clamp(base[2] * s, 0, 255)];
      });
      out.legend = {
        kind: 'ramp',
        gradient: `linear-gradient(90deg, ${[0, 0.2, 0.4, 0.6, 0.8, 1].map((s) => rgb(RAMP_HYPSO(s))).join(', ')})`,
        ticks: [Math.round(min), Math.round(lerp(min, max, 0.25)), Math.round(lerp(min, max, 0.5)), Math.round(lerp(min, max, 0.75)), Math.round(max)].map((v) => `${v} m`),
      };
      out.stats = { min: Math.round(min), max: Math.round(max) };
      break;
    }
    case 'slope': {
      let mean = 0, n = 0;
      out = paint((i) => {
        mean += f.slopeS[i]; n++;
        return RAMP_SLOPE(slopeClassAt(f.slopeS[i]) / 6);
      });
      out.legend = classLegend(SLOPE_CLASSES);
      out.stats = { mean: mean / Math.max(n, 1) };
      break;
    }
    case 'degradation':
      out = paint((i) => hex2rgb(DEG_CLASSES[degClassAt(f.severity[i])].color));
      out.legend = classLegend(DEG_CLASSES);
      break;
    case 'erosion':
      out = paint((i) => RAMP_RISK(riskClassAt(f.eroRisk[i]) / 4));
      out.legend = classLegend(RISK_CLASSES.map((c) => ({ ...c, label: `Eroziya: ${c.label}` })));
      break;
    case 'salinity':
      out = paint((i) => RAMP_RISK(riskClassAt(f.salRisk[i]) / 4));
      out.legend = classLegend(RISK_CLASSES.map((c) => ({ ...c, label: `Şorlaşma: ${c.label}` })));
      break;
    case 'lulc':
      out = paint((i) => hex2rgb(LULC_CLASSES[f.lulc[i]].color));
      out.legend = classLegend(LULC_CLASSES);
      break;
    case 'soil':
      out = paint((i) => hex2rgb(SOIL_CLASSES[f.soil[i]].color));
      out.legend = classLegend(SOIL_CLASSES);
      break;
    case 'veg': {
      let min = 100, max = 0;
      for (let i = 0; i < f.N; i++) {
        if (!f.mask[i]) continue;
        if (f.veg[i] < min) min = f.veg[i];
        if (f.veg[i] > max) max = f.veg[i];
      }
      out = paint((i) => RAMP_VEG((f.veg[i] - min) / (max - min || 1)));
      out.legend = {
        kind: 'ramp',
        gradient: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((s) => rgb(RAMP_VEG(s))).join(', ')})`,
        ticks: [min, lerp(min, max, 0.25), lerp(min, max, 0.5), lerp(min, max, 0.75), max].map((v) => `${Math.round(v)}%`),
      };
      out.stats = { min: Math.round(min), max: Math.round(max) };
      break;
    }
    default:
      throw new Error(`unknown layer ${key}`);
  }

  out.key = key;
  out.dataUrl = out.canvas.toDataURL('image/png');
  cache.set(key, out);
  return out;
}

/** Shares of each LULC class over the masked raster, in km². */
export function lulcShares(totalAreaKm2) {
  const f = getFields();
  const counts = new Array(LULC_CLASSES.length).fill(0);
  let total = 0;
  for (let i = 0; i < f.N; i++) {
    if (!f.mask[i]) continue;
    counts[f.lulc[i]]++;
    total++;
  }
  return counts.map((c, i) => ({ ...LULC_CLASSES[i], area: (c / total) * totalAreaKm2, share: (c / total) * 100 }));
}

export function degAreaShares(totalAreaKm2) {
  const f = getFields();
  const counts = new Array(5).fill(0);
  let total = 0;
  for (let i = 0; i < f.N; i++) {
    if (!f.mask[i]) continue;
    counts[degClassAt(f.severity[i])]++;
    total++;
  }
  return counts.map((c, i) => ({ ...DEG_CLASSES[i], area: (c / total) * totalAreaKm2, share: (c / total) * 100 }));
}
