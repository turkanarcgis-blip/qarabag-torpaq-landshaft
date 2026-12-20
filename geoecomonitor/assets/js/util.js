export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Deterministic value-noise field in [0,1]. */
export function makeNoise(seed) {
  return function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x - ix), fy = smooth(y - iy);
    const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  };
}

export function fbm(noise, x, y, octaves = 4, lac = 2.02, gain = 0.5) {
  let amp = 1, freq = 1, sum = 0, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * freq, y * freq);
    norm += amp;
    amp *= gain;
    freq *= lac;
  }
  return sum / norm;
}

/** Ridged noise – gives mountain-chain like structures. */
export function ridge(noise, x, y, octaves = 4) {
  return Math.abs(fbm(noise, x, y, octaves) * 2 - 1);
}

/** Ray casting point-in-polygon on [lon, lat] pairs. */
export function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Sutherland–Hodgman clip keeping a*x + b*y + c <= 0. */
function clipHalfPlane(poly, a, b, c) {
  const out = [];
  const n = poly.length;
  const side = (p) => a * p[0] + b * p[1] + c;
  for (let i = 0; i < n; i++) {
    const cur = poly[i], nxt = poly[(i + 1) % n];
    const sc = side(cur), sn = side(nxt);
    if (sc <= 0) out.push(cur);
    if ((sc < 0 && sn > 0) || (sc > 0 && sn < 0)) {
      const t = sc / (sc - sn);
      out.push([cur[0] + (nxt[0] - cur[0]) * t, cur[1] + (nxt[1] - cur[1]) * t]);
    }
  }
  return out;
}

/** Voronoi cells (clipped to bounds polygon) for a list of sites. */
export function voronoiCells(sites, bounds) {
  return sites.map((site, i) => {
    let cell = bounds.slice();
    for (let j = 0; j < sites.length; j++) {
      if (i === j || !cell.length) continue;
      const s = sites[i], o = sites[j];
      const a = 2 * (o.lon - s.lon);
      const b = 2 * (o.lat - s.lat);
      const c = -(o.lon * o.lon + o.lat * o.lat - s.lon * s.lon - s.lat * s.lat);
      cell = clipHalfPlane(cell, a, b, c);
    }
    return cell;
  });
}

const nf = new Intl.NumberFormat('az-AZ');
export function fmt(v, digits = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  if (digits === 0) return nf.format(Math.round(v)).replace(/\u00a0/g, ' ');
  return v.toFixed(digits).replace('.', ',');
}
export function pct(v, digits = 0) {
  return `${fmt(v, digits)}%`;
}

export function colorRamp(stops) {
  return (t) => {
    const x = clamp(t);
    for (let i = 1; i < stops.length; i++) {
      const [p1, c1] = stops[i];
      const [p0, c0] = stops[i - 1];
      if (x <= p1) {
        const k = (x - p0) / (p1 - p0 || 1);
        return [
          Math.round(lerp(c0[0], c1[0], k)),
          Math.round(lerp(c0[1], c1[1], k)),
          Math.round(lerp(c0[2], c1[2], k)),
        ];
      }
    }
    return stops[stops.length - 1][1];
  };
}

export const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
export const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

export function debounce(fn, ms = 150) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}
