import { clamp, fmt, debounce } from './util.js';

const registry = new Map();

const FONT = '11px Inter, system-ui, sans-serif';
const FONT_SM = '10px Inter, system-ui, sans-serif';

function prepare(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 320;
  const h = canvas.clientHeight || 220;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLine(canvas, cfg) {
  const { ctx, w, h } = prepare(canvas);
  const pad = { l: 38, r: 14, t: 14, b: 24 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;
  const labels = cfg.labels;
  const all = cfg.series.flatMap((s) => s.values.filter((v) => v !== null && v !== undefined));
  const yMin = cfg.yMin ?? Math.floor(Math.min(...all) * 10) / 10 - 0.02;
  const yMax = cfg.yMax ?? Math.ceil(Math.max(...all) * 10) / 10 + 0.02;
  const X = (i) => pad.l + (labels.length === 1 ? plotW / 2 : (i / (labels.length - 1)) * plotW);
  const Y = (v) => pad.t + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

  ctx.font = FONT_SM;
  ctx.textBaseline = 'middle';
  const ticks = 4;
  for (let i = 0; i <= ticks; i++) {
    const v = yMin + ((yMax - yMin) * i) / ticks;
    const y = Y(v);
    ctx.strokeStyle = 'rgba(148,178,214,0.10)';
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
    ctx.fillStyle = '#6b8099';
    ctx.textAlign = 'right';
    ctx.fillText(fmt(v, 2), pad.l - 7, y);
  }

  ctx.textAlign = 'center';
  labels.forEach((lab, i) => {
    if (labels.length > 8 && i % 2 === 1 && i !== labels.length - 1) return;
    ctx.fillStyle = i === cfg.markerIndex ? '#e8f0fa' : '#6b8099';
    ctx.fillText(String(lab), X(i), h - 9);
  });

  if (cfg.markerIndex !== undefined && cfg.markerIndex !== null) {
    const x = X(cfg.markerIndex);
    ctx.strokeStyle = 'rgba(232,240,250,0.25)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, pad.t);
    ctx.lineTo(x, pad.t + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  cfg.series.forEach((s) => {
    const pts = s.values
      .map((v, i) => (v === null || v === undefined ? null : { x: X(i), y: Y(v), i }))
      .filter(Boolean);
    if (!pts.length) return;
    if (s.fill !== false) {
      const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
      grad.addColorStop(0, `${s.color}33`);
      grad.addColorStop(1, `${s.color}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pad.t + plotH);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, pad.t + plotH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();

    if (s.dashedFrom !== undefined && s.dashedFrom !== null) {
      const startIdx = s.dashedFrom;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      for (let i = startIdx; i < s.values.length; i++) {
        const v = s.values[i];
        if (v === null || v === undefined) continue;
        const x = X(i), y = Y(v);
        if (i === startIdx) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = s.color;
    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.i === cfg.markerIndex ? 3.6 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  if (cfg.hoverIndex !== undefined && cfg.hoverIndex !== null) {
    const hi = cfg.hoverIndex;
    const x = X(hi);
    ctx.strokeStyle = 'rgba(232,240,250,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, pad.t);
    ctx.lineTo(x, pad.t + plotH);
    ctx.stroke();

    const rows = cfg.series
      .map((s) => ({ name: s.name, color: s.color, v: s.values[hi] }))
      .filter((r) => r.v !== null && r.v !== undefined);
    const bw = 116;
    const bh = 18 + rows.length * 15;
    let bx = x + 10;
    if (bx + bw > w - 4) bx = x - bw - 10;
    const by = pad.t + 6;
    ctx.fillStyle = 'rgba(9,16,27,0.94)';
    ctx.strokeStyle = 'rgba(148,178,214,0.22)';
    roundRect(ctx, bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8ea4bd';
    ctx.font = FONT_SM;
    ctx.fillText(labels[hi], bx + 9, by + 11);
    rows.forEach((r, i) => {
      const y = by + 24 + i * 15;
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(bx + 11, y, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfdceb';
      ctx.fillText(r.name, bx + 19, y);
      ctx.fillStyle = '#e8f0fa';
      ctx.textAlign = 'right';
      ctx.fillText(fmt(r.v, 3), bx + bw - 9, y);
      ctx.textAlign = 'left';
    });
  }

  return { X, plotW, pad };
}

function drawDonut(canvas, cfg) {
  const { ctx, w, h } = prepare(canvas);
  const cx = w / 2, cy = h / 2;
  const r = Math.min(w, h) / 2 - 12;
  const total = cfg.items.reduce((s, d) => s + d.value, 0) || 1;
  let a = -Math.PI / 2;
  cfg.items.forEach((d) => {
    const angle = (d.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a, a + angle);
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 20;
    ctx.lineCap = 'butt';
    ctx.stroke();
    a += angle;
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f0fa';
  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillText(cfg.centerValue ?? '', cx, cy - 2);
  ctx.fillStyle = '#6b8099';
  ctx.font = FONT_SM;
  ctx.fillText(cfg.centerLabel ?? '', cx, cy + 16);
}

function fitText(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t + '…';
}

function drawBars(canvas, cfg) {
  const { ctx, w, h } = prepare(canvas);
  const items = cfg.items;
  const pad = { l: Math.min(cfg.labelWidth ?? 96, w * 0.4), r: cfg.valueWidth ?? 62, t: 6, b: 6 };
  const rowH = Math.min(26, (h - pad.t - pad.b) / Math.max(items.length, 1));
  const max = cfg.max ?? Math.max(...items.map((d) => d.value)) * 1.06;
  const plotW = Math.max(20, w - pad.l - pad.r);
  ctx.font = '10px Inter, system-ui, sans-serif';
  items.forEach((d, i) => {
    const y = pad.t + i * rowH + rowH / 2;
    const bh = Math.min(11, rowH * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, pad.l, y - bh / 2, plotW, bh, 3);
    ctx.fill();
    const bw = clamp(d.value / max) * plotW;
    ctx.fillStyle = d.color;
    roundRect(ctx, pad.l, y - bh / 2, Math.max(bw, 2), bh, 3);
    ctx.fill();

    ctx.fillStyle = '#8ea4bd';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitText(ctx, d.label, pad.l - 12), pad.l - 9, y);
    ctx.fillStyle = '#cfdceb';
    ctx.textAlign = 'left';
    ctx.fillText(cfg.fmtValue ? cfg.fmtValue(d) : fmt(d.value, 1), pad.l + plotW + 8, y);
  });
}

function render(canvas, type, cfg) {
  if (type === 'line') drawLine(canvas, cfg);
  else if (type === 'donut') drawDonut(canvas, cfg);
  else if (type === 'bars') drawBars(canvas, cfg);
}

export function drawChart(canvas, type, cfg) {
  registry.set(canvas, { type, cfg });
  render(canvas, type, cfg);

  if (type === 'line') {
    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const state = registry.get(canvas);
      if (!state) return;
      const pad = { l: 38, r: 14 };
      const plotW = rect.width - pad.l - pad.r;
      const rel = clamp((e.clientX - rect.left - pad.l) / plotW);
      const idx = Math.round(rel * (state.cfg.labels.length - 1));
      state.hover = idx;
      drawLine(canvas, { ...state.cfg, hoverIndex: idx });
    };
    canvas.onmouseleave = () => {
      const state = registry.get(canvas);
      if (state) drawLine(canvas, { ...state.cfg });
    };
  }
}

window.addEventListener('resize', debounce(() => {
  registry.forEach(({ type, cfg }, canvas) => render(canvas, type, cfg));
}, 160));
