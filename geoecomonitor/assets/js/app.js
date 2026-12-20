import {
  DISTRICTS, DEG_CLASSES, DEG_TYPES, LULC_CLASSES, YEARS, SCENARIOS, MEASURES,
  TYPE_TO_MEASURE_KEY, TYPE_LABELS, severityIndex, degradedShare, mainProblem, regionAggregate, ndviAt,
} from './data.js';
import { fmt, pct, clamp, debounce } from './util.js';
import { renderLayer, lulcShares, LAYERS } from './raster.js';
import { drawChart } from './charts.js';
import { createMap, districtFacts } from './map.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const state = {
  view: 'about',
  scenario: 'base',
  layer: 'ndvi26',
  year: 2026,
  opacity: 0.78,
  sortKey: 'severity',
  sortDir: 'desc',
  search: '',
  region: 'all',
  selectedDistrict: null,
};

let mapView = null;

/* ----------------------------- helpers ----------------------------- */
const totalArea = DISTRICTS.reduce((s, d) => s + d.area, 0);

function download(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 2600);
}

function degradeBadge(sev) {
  const cls = DEG_CLASSES[sev < 20 ? 0 : sev < 35 ? 1 : sev < 50 ? 2 : sev < 65 ? 3 : 4];
  return `<span class="badge ${cls.badge}">${cls.label} · ${fmt(sev, 0)}</span>`;
}

function riskIndex(d) {
  return severityIndex(d) * (d.area / 1000) * (1 + (100 - d.suitability) / 100);
}

function avgNdvi(list, year) {
  const area = list.reduce((s, d) => s + d.area, 0);
  const sum = list.reduce((s, d) => {
    let v;
    if (year === 2027) {
      const delta = SCENARIOS[state.scenario].ndvi2027;
      v = clamp(d.ndvi1 + delta * (0.6 + severityIndex(d) / 100), 0, 1);
    } else {
      v = ndviAt(d, year);
    }
    return s + v * d.area;
  }, 0);
  return sum / area;
}

/* ------------------------------ tabs ------------------------------- */
function switchView(view) {
  state.view = view;
  $$('.tab').forEach((t) => t.classList.toggle('is-active', t.dataset.view === view));
  $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${view}`));
  if (view === 'map') {
    initMapIfNeeded();
    setTimeout(() => mapView.invalidate(), 60);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ----------------------------- overview ---------------------------- */
function renderKpis() {
  const all = regionAggregate('all');
  const degradedSharePct = all.degShares[2] + all.degShares[3] + all.degShares[4];
  const degradedArea = (degradedSharePct / 100) * all.area;
  const ndviDelta = all.ndvi1 - all.ndvi0;
  const arable = DISTRICTS.filter((d) => d.suitability >= 60);
  const priority = DISTRICTS.filter((d) => severityIndex(d) > 40);

  const cards = [
    { label: 'Tədqiqat sahəsi', value: fmt(all.area), unit: 'km²', note: '2 iqtisadi rayon · 14 inzibati rayon', tone: '' },
    { label: 'Deqradasiyaya məruz', value: fmt(degradedArea), unit: 'km²', note: `${pct(degradedSharePct)} sahə — orta və güclü dərəcə`, tone: 'k-warn' },
    { label: 'Orta NDVI 2026', value: fmt(all.ndvi1, 2), unit: '', note: `1990: ${fmt(all.ndvi0, 2)} · Δ ${fmt(ndviDelta, 2)}`, tone: 'k-danger' },
    { label: 'Kənd təsərrüfatına yararlı', value: fmt(arable.reduce((s, d) => s + d.area, 0)), unit: 'km²', note: `${arable.length} rayon · yararlılıq ≥ 60`, tone: 'k-blue' },
    { label: 'Prioritet rayonlar', value: fmt(priority.length), unit: '', note: 'risk indeksi yüksək · bərpa tələb edir', tone: 'k-warn' },
  ];

  $('#kpiGrid').innerHTML = cards
    .map(
      (c) => `<article class="kpi ${c.tone}">
        <div class="kpi-label">${c.label}</div>
        <div class="kpi-value">${c.value}<small>${c.unit}</small></div>
        <div class="kpi-note">${c.note}</div>
      </article>`,
    )
    .join('');
}

function renderNdviChart() {
  const q = DISTRICTS.filter((d) => d.region === 'Qarabağ');
  const z = DISTRICTS.filter((d) => d.region === 'Şərqi Zəngəzur');
  const series = [
    { name: 'Ümumi', color: '#f5b642', values: YEARS.map((y) => avgNdvi(DISTRICTS, y)), dashedFrom: 9 },
    { name: 'Qarabağ', color: '#5aa9ff', values: YEARS.map((y) => avgNdvi(q, y)), fill: false, dashedFrom: 9 },
    { name: 'Şərqi Zəngəzur', color: '#35d6a4', values: YEARS.map((y) => avgNdvi(z, y)), fill: false, dashedFrom: 9 },
  ];
  drawChart($('#chartNdvi'), 'line', {
    labels: YEARS,
    series,
    markerIndex: 8,
    yMin: 0.3,
  });

  $('#ndviLegend').innerHTML = series
    .map((s) => `<span><i class="dot" style="background:${s.color}"></i>${s.name}</span>`)
    .join('');

  const v0 = avgNdvi(DISTRICTS, 1990);
  const v26 = avgNdvi(DISTRICTS, 2026);
  const v27 = avgNdvi(DISTRICTS, 2027);
  const change = ((v26 - v0) / v0) * 100;
  $('#ndviFoot').innerHTML = `
    <span>1990 → 2026: <b class="trend-down">${fmt(change, 1)}%</b></span>
    <span>2026: ${fmt(v26, 3)}</span>
    <span>2027 proqnozu (${SCENARIOS[state.scenario].label}): ${fmt(v27, 3)}</span>
    <span>${SCENARIOS[state.scenario].note}</span>`;
}

function renderDegChart() {
  const all = regionAggregate('all');
  const items = DEG_CLASSES.map((c, i) => ({ ...c, value: all.degShares[i] })).filter((d) => d.value > 0.05);

  drawChart($('#chartDeg'), 'donut', {
    items,
    centerValue: `${fmt(all.degShares[2] + all.degShares[3] + all.degShares[4], 0)}%`,
    centerLabel: 'deqradasiyaya məruz',
  });
  $('#degLegend').innerHTML = items
    .map(
      (d) => `<li><span class="sw" style="background:${d.color}"></span>${d.label}<b>${fmt(d.value, 1)}%</b></li>`,
    )
    .join('');
}

function renderLulcChart() {
  const shares = lulcShares(totalArea).sort((a, b) => b.area - a.area);
  const short = {
    forest: 'Meşə', shrub: 'Kolluq', pasture: 'Otlaq/çəmən', crop: 'Əkin',
    bare: 'Çılpaq torpaq', rock: 'Qaya', water: 'Su', urban: 'Yaşayış',
  };
  drawChart($('#chartLulc'), 'bars', {
    items: shares.filter((s) => s.area >= 1).map((s) => ({ label: short[s.key], value: s.area, color: s.color })),
    labelWidth: 86,
    fmtValue: (d) => fmt(d.value),
  });
}

function renderDegTypesChart() {
  const all = regionAggregate('all');
  const items = DEG_TYPES.map((t) => ({
    label: t.key === 'salinity' ? 'Şorlaşma' : t.key === 'contamination' ? 'Çirklənmə' : t.key === 'technogenic' ? 'Texnogen' : 'Eroziya',
    value: (all[t.key] / 100) * all.area,
    color: t.color,
  })).sort((a, b) => b.value - a.value);
  drawChart($('#chartDegTypes'), 'bars', {
    items,
    labelWidth: 78,
    fmtValue: (d) => fmt(d.value),
  });
}

function renderRank() {
  const list = DISTRICTS.slice().sort((a, b) => riskIndex(b) - riskIndex(a)).slice(0, 6);
  const max = riskIndex(list[0]);
  $('#rankList').innerHTML = list
    .map((d, i) => {
      const r = riskIndex(d);
      const sev = severityIndex(d);
      const color = DEG_CLASSES[sev < 20 ? 0 : sev < 35 ? 1 : sev < 50 ? 2 : sev < 65 ? 3 : 4].color;
      return `<li>
        <span class="idx">${String(i + 1).padStart(2, '0')}</span>
        <div>
          <div>${d.name} <span style="color:var(--muted-2);font-size:11px">· ${d.region}</span></div>
          <div class="bar"><i style="width:${(r / max) * 100}%;background:${color}"></i></div>
        </div>
        <span class="val">${fmt(r, 0)}</span>
      </li>`;
    })
    .join('');
}

function renderInsights() {
  const all = regionAggregate('all');
  const byDegraded = DISTRICTS.slice().sort((a, b) => degradedShare(b) - degradedShare(a));
  const byErosion = DISTRICTS.slice().sort((a, b) => b.erosion - a.erosion);
  const bySal = DISTRICTS.slice().sort((a, b) => b.salinity - a.salinity);
  const byTech = DISTRICTS.slice().sort((a, b) => b.technogenic - a.technogenic);
  const drop = ((all.ndvi1 - all.ndvi0) / all.ndvi0) * 100;

  const items = [
    { tone: 'warn', ic: '↓', text: `1990–2026-cı illərdə orta NDVI ${fmt(all.ndvi0, 2)}-dən ${fmt(all.ndvi1, 2)}-yə düşüb (−${fmt(Math.abs(drop), 0)}%). Azalma bütün landşaft vahidlərində qeydə alınır.` },
    { tone: 'danger', ic: '▲', text: `Deqradasiya payı ən yüksək olan rayonlar: ${byDegraded.slice(0, 3).map((d) => `${d.name} (${fmt(degradedShare(d), 0)}%)`).join(', ')}.` },
    { tone: '', ic: '◔', text: `Eroziya riski dağlıq relyefdə cəmləşir — ${byErosion.slice(0, 3).map((d) => `${d.name} ${fmt(d.erosion, 0)}%`).join(', ')}. Yamac meyilliliyi 15°-dən çox olan sahələr üçün terraslama tələb olunur.` },
    { tone: '', ic: '≈', text: `Şorlaşma düzən landşaftlarda üstünlük təşkil edir: ${bySal.slice(0, 3).map((d) => `${d.name} ${fmt(d.salinity, 0)}%`).join(', ')}. Kollektor-drenaj şəbəkəsinin bərpası prioritetdir.` },
    { tone: 'warn', ic: '▣', text: `Texnogen pozulma urban və infrastruktur sahələrində yüksəkdir: ${byTech.slice(0, 2).map((d) => `${d.name} ${fmt(d.technogenic, 0)}%`).join(', ')}.` },
    { tone: '', ic: '✓', text: `“${SCENARIOS[state.scenario].label}” ssenarisi üzrə 2027-ci il proqnozu: orta NDVI ${fmt(avgNdvi(DISTRICTS, 2027), 3)}.` },
  ];

  $('#insightList').innerHTML = items
    .map((i) => `<li class="${i.tone}"><span class="ic">${i.ic}</span><span>${i.text}</span></li>`)
    .join('');
}

function renderRegionTable() {
  const rows = [
    { name: 'Qarabağ', agg: regionAggregate('Qarabağ') },
    { name: 'Şərqi Zəngəzur', agg: regionAggregate('Şərqi Zəngəzur') },
    { name: 'Ümumi', agg: regionAggregate('all') },
  ];
  $('#regionTable').innerHTML = `
    <thead><tr><th>Region</th><th>Sahə, km²</th><th>NDVI 1990</th><th>NDVI 2026</th><th>Δ</th><th>Deqradasiya</th><th>Yararlılıq</th></tr></thead>
    <tbody>${rows
      .map(
        (r) => `<tr>
          <td class="strong" style="font-weight:${r.name === 'Ümumi' ? 700 : 500}">${r.name}</td>
          <td class="num">${fmt(r.agg.area)}</td>
          <td class="num">${fmt(r.agg.ndvi0, 2)}</td>
          <td class="num">${fmt(r.agg.ndvi1, 2)}</td>
          <td class="num" style="color:${r.agg.ndvi1 - r.agg.ndvi0 < 0 ? 'var(--danger)' : 'var(--accent)'}">${fmt(r.agg.ndvi1 - r.agg.ndvi0, 2)}</td>
          <td class="num">${fmt(r.agg.severity, 0)}</td>
          <td class="num">${fmt(r.agg.suitability, 0)}/100</td>
        </tr>`,
      )
      .join('')}</tbody>`;
}

function renderOverview() {
  renderKpis();
  renderNdviChart();
  renderDegChart();
  renderLulcChart();
  renderDegTypesChart();
  renderRank();
  renderInsights();
  renderRegionTable();
}

/* ---------------------------- data table --------------------------- */
const COLUMNS = [
  { key: 'name', label: 'Rayon' },
  { key: 'region', label: 'Region' },
  { key: 'area', label: 'Sahə, km²', num: true },
  { key: 'elev', label: 'Hünd., m', num: true },
  { key: 'ndvi0', label: 'NDVI 1990', num: true },
  { key: 'ndvi1', label: 'NDVI 2026', num: true },
  { key: 'delta', label: 'ΔNDVI', num: true },
  { key: 'severity', label: 'Deqradasiya', num: true },
  { key: 'degraded', label: 'Məruz, %', num: true },
  { key: 'erosion', label: 'Eroziya, %', num: true },
  { key: 'salinity', label: 'Şorlaşma, %', num: true },
  { key: 'suitability', label: 'Yararlılıq', num: true },
];

function tableRows() {
  let rows = DISTRICTS.map((d) => ({
    ...d,
    delta: d.ndvi1 - d.ndvi0,
    severity: severityIndex(d),
    degraded: degradedShare(d),
    raw: d,
  }));
  if (state.region !== 'all') rows = rows.filter((r) => r.region === state.region);
  if (state.search) {
    const q = state.search.toLocaleLowerCase('az');
    rows = rows.filter((r) => r.name.toLocaleLowerCase('az').includes(q));
  }
  const k = state.sortKey;
  const dir = state.sortDir === 'asc' ? 1 : -1;
  rows.sort((a, b) => (typeof a[k] === 'string' ? a[k].localeCompare(b[k]) * dir : (a[k] - b[k]) * dir));
  return rows;
}

function renderTable() {
  const rows = tableRows();
  const thead = $('#dataTable thead');
  const tbody = $('#dataTable tbody');

  thead.innerHTML = `<tr>${COLUMNS.map(
    (c) => `<th class="sortable" data-key="${c.key}">${c.label}<span class="arrow">${
      state.sortKey === c.key ? (state.sortDir === 'asc' ? '▲' : '▼') : '↕'
    }</span></th>`,
  ).join('')}</tr>`;

  tbody.innerHTML = rows
    .map(
      (r) => `<tr data-id="${r.id}">
        <td class="strong" style="font-weight:${r.name === 'Ümumi' ? 700 : 500}">${r.name}</td>
        <td>${r.region}</td>
        <td class="num">${fmt(r.area)}</td>
        <td class="num">${fmt(r.elev)}</td>
        <td class="num">${fmt(r.ndvi0, 2)}</td>
        <td class="num">${fmt(r.ndvi1, 2)}</td>
        <td class="num" style="color:${r.delta < 0 ? 'var(--danger)' : 'var(--accent)'}">${fmt(r.delta, 2)}</td>
        <td>${degradeBadge(r.severity)}</td>
        <td class="num">${fmt(r.degraded, 0)}</td>
        <td class="num">${fmt(r.erosion, 0)}</td>
        <td class="num">${fmt(r.salinity, 0)}</td>
        <td><span class="score"><span class="track"><i style="width:${r.suitability}%"></i></span><b>${r.suitability}</b></span></td>
      </tr>`,
    )
    .join('');

  $('#tableFoot').innerHTML = `<span>${rows.length} rayon göstərilir</span><span>Ümumi sahə: ${fmt(rows.reduce((s, r) => s + r.area, 0))} km²</span><span>Orta deqradasiya indeksi: ${fmt(rows.reduce((s, r) => s + r.severity * r.area, 0) / Math.max(rows.reduce((s, r) => s + r.area, 0), 1), 0)}</span>`;

  thead.querySelectorAll('th').forEach((th) => {
    th.onclick = () => {
      const key = th.dataset.key;
      if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        state.sortKey = key;
        state.sortDir = COLUMNS.find((c) => c.key === key)?.num ? 'desc' : 'asc';
      }
      renderTable();
    };
  });

  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.onclick = () => {
      const d = DISTRICTS.find((x) => x.id === tr.dataset.id);
      if (!d) return;
      openDistrictOnMap(d);
    };
  });
}

function exportCsv() {
  const rows = tableRows();
  const head = COLUMNS.map((c) => c.label).join(';');
  const body = rows
    .map((r) => COLUMNS.map((c) => (typeof r[c.key] === 'number' ? r[c.key].toFixed(2).replace('.', ',') : r[c.key])).join(';'))
    .join('\n');
  download('torpaq-landshaft-gostericileri.csv', `\ufeff${head}\n${body}`, 'text/csv');
  toast('CSV faylı yükləndi');
}

/* ------------------------------- map ------------------------------- */
function initMapIfNeeded() {
  if (mapView) return;
  mapView = createMap($('#map'), {
    onDistrict: (d) => showDistrictInfo(d),
  });

  $('#layerList').innerHTML = LAYERS.map(
    (l) => `<button class="layer-item" data-key="${l.key}" title="${l.name}">
      <span class="sw" style="background:${l.swatch}"></span>
      <span>${l.short}</span>
      <span class="tag">${l.tag}</span>
    </button>`,
  ).join('');

  $$('#layerList .layer-item').forEach((btn) => {
    btn.onclick = () => selectLayer(btn.dataset.key);
  });

  selectLayer(state.layer);
}

function renderLegend(legend) {
  const el = $('#legend');
  if (!legend) { el.innerHTML = ''; return; }
  if (legend.kind === 'ramp') {
    el.innerHTML = `<li style="display:block"><div class="ramp" style="background:${legend.gradient}"></div></li>
      <li class="ticks">${legend.ticks.map((t) => `<span>${t}</span>`).join('')}</li>`;
    return;
  }
  el.innerHTML = legend.items
    .map((i) => `<li><span class="sw" style="background:${i.color}"></span>${i.label}</li>`)
    .join('');
}

function selectLayer(key) {
  state.layer = key;
  $$('#layerList .layer-item').forEach((b) => b.classList.toggle('is-active', b.dataset.key === key));

  const meta = LAYERS.find((l) => l.key === key);
  const res = renderLayer(key, { year: state.year, scenario: state.scenario });
  mapView.setImage(res.canvas.toDataURL('image/png'));
  mapView.setOpacity(state.opacity);
  renderLegend(res.legend);
  updateMapStats(res, meta);
  $('#layerDesc').textContent = meta.desc;

  const isNdvi = key.startsWith('ndvi') || key === 'dndvi';
  $('#yearRange').disabled = !isNdvi;
  $('#yearRange').style.opacity = isNdvi ? 1 : 0.4;
  $('#yearHint').textContent = isNdvi
    ? 'İl slayderi NDVI qatını dəyişir; 2027 proqnoz ssenarisinə uyğundur.'
    : 'Seçilmiş qat üçün il slayderi aktiv deyil.';
}

function updateMapStats(res, meta) {
  const cells = [`<div>Qat<b>${meta.short}</b></div>`];
  if (res.stats?.mean !== undefined) {
    const isNdviLayer = meta.key.startsWith('ndvi');
    cells.push(`<div>Orta<b>${fmt(res.stats.mean, isNdviLayer ? 3 : 1)}${isNdviLayer ? '' : ''}</b></div>`);
  }
  if (res.stats?.min !== undefined) {
    const unit = meta.key === 'dem' ? ' m' : meta.key === 'veg' ? '%' : '';
    cells.push(`<div>Min / Maks<b>${fmt(res.stats.min)} / ${fmt(res.stats.max)}${unit}</b></div>`);
  }
  if (meta.key.startsWith('ndvi') || meta.key === 'dndvi') {
    cells.push(`<div>Peyk<b>Sentinel-2 · Landsat</b></div>`);
  }
  cells.push(`<div>Sahə<b>${fmt(totalArea)} km²</b></div>`);
  $('#mapStats').innerHTML = cells.join('');
}

function showDistrictInfo(d) {
  const el = $('#mapInfo');
  el.classList.remove('is-hidden');
  const facts = districtFacts(d);
  el.innerHTML = `
    <button class="close" id="closeInfo">×</button>
    <div class="region">${d.region} iqtisadi rayonu</div>
    <h4>${d.name} rayonu</h4>
    <dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <button class="btn" id="btnToPlan">Bərpa planı yarat →</button>`;

  $('#closeInfo').onclick = () => el.classList.add('is-hidden');
  $('#btnToPlan').onclick = () => {
    $('#restDistrict').value = d.id;
    syncRestoreDefaults();
    switchView('restore');
  };
}

function openDistrictOnMap(d) {
  switchView('map');
  initMapIfNeeded();
  setTimeout(() => {
    mapView.focusDistrict(d);
    showDistrictInfo(d);
  }, 120);
}

function exportMapPng() {
  const res = renderLayer(state.layer, { year: state.year, scenario: state.scenario });
  const meta = LAYERS.find((l) => l.key === state.layer);
  const canvas = document.createElement('canvas');
  canvas.width = res.canvas.width;
  canvas.height = res.canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#070c14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(res.canvas, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText(`${meta.name} — GeoEcoMonitor`, 14, 24);
  ctx.font = '11px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText(`Demo məlumat · ${new Date().toLocaleDateString('az-AZ')}`, 14, 42);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `qat-${meta.key}.png`;
  a.click();
  toast('Qat PNG kimi yükləndi');
}

/* ---------------------------- restoration -------------------------- */
function syncRestoreDefaults() {
  const d = DISTRICTS.find((x) => x.id === $('#restDistrict').value) || DISTRICTS[0];
  const problem = mainProblem(d);
  $('#restType').value = problem;
  const areaHa = Math.round((d.area * 100 * d[problem]) / 100);
  $('#restArea').value = Math.max(100, Math.round(areaHa / 100) * 100);
}

function initRestore() {
  $('#restDistrict').innerHTML = DISTRICTS.map((d) => `<option value="${d.id}">${d.name} — ${d.region}</option>`).join('');
  const typeKeys = ['erosion', 'salinity', 'contamination', 'technogenic', 'vegetation'];
  $('#restType').innerHTML = typeKeys.map((k) => `<option value="${k}">${TYPE_LABELS[k]}</option>`).join('');

  $('#restDistrict').onchange = syncRestoreDefaults;
  syncRestoreDefaults();
  $('#btnBuildPlan').onclick = buildPlan;

  renderPriorityTable();
}

function buildPlan() {
  const d = DISTRICTS.find((x) => x.id === $('#restDistrict').value);
  const type = $('#restType').value;
  const areaHa = Math.max(1, Number($('#restArea').value) || 0);
  const key = TYPE_TO_MEASURE_KEY[type] || 'monitoring';
  const sev = severityIndex(d);
  const measureKey = type === 'vegetation' ? 'vegetation' : key;
  const measures = MEASURES[measureKey] || MEASURES.monitoring;

  const items = measures.map((m) => ({ ...m, total: m.cost * areaHa }));
  MEASURES.monitoring.forEach((m) => items.push({ ...m, total: m.cost * areaHa }));
  const total = items.reduce((s, m) => s + m.total, 0);

  const typeWeight = { erosion: 1, salinity: 1.05, contamination: 0.9, technogenic: 1.15, vegetation: 1.2 }[type] || 1;
  const gain = (0.018 + (sev / 100) * 0.045) * typeWeight;
  const priority = sev >= 50 ? 'Yüksək' : sev >= 35 ? 'Orta' : 'Aşağı';
  const duration = type === 'technogenic' ? '3–5 il' : type === 'salinity' ? '2–4 il' : type === 'erosion' ? '2–3 il' : '3–5 il';

  const plan = {
    district: d.name,
    region: d.region,
    degradationType: TYPE_LABELS[type],
    affectedAreaHa: areaHa,
    severityIndex: Number(sev.toFixed(1)),
    priority,
    totalCostAzn: Math.round(total),
    duration,
    expectedNdviGain: Number(gain.toFixed(3)),
    measures: items.map((m) => ({ name: m.name, normativeAznPerHa: m.cost, totalAzn: Math.round(m.total), term: m.term })),
    generatedAt: new Date().toISOString(),
  };

  $('#planTitle').textContent = `${d.name} rayonu — ${TYPE_LABELS[type]}`;
  $('#planSub').textContent = `${d.region} iqtisadi rayonu · ${fmt(areaHa)} ha · deqradasiya indeksi ${fmt(sev, 0)} · prioritet: ${priority}`;
  $('#btnExportPlan').classList.remove('is-hidden');
  $('#btnExportPlan').onclick = () => {
    download(`berpa-plani-${d.id}.json`, JSON.stringify(plan, null, 2), 'application/json');
    toast('Plan JSON kimi yükləndi');
  };

  $('#planOutput').innerHTML = `
    <div class="plan-summary">
      <div><span>Təsirlənmiş sahə</span><b>${fmt(areaHa)} ha</b></div>
      <div><span>Təxmini xərc</span><b>${fmt(total / 1e6, 2)} mln AZN</b></div>
      <div><span>Müddət</span><b>${duration}</b></div>
      <div><span>Gözlənilən ΔNDVI</span><b>+${fmt(gain, 3)}</b></div>
    </div>
    <div class="measure-list">
      ${items
        .map(
          (m) => `<div class="measure">
            <div class="measure-head"><b>${m.name}</b><span class="cost">${fmt(m.total / 1e6, 2)} mln AZN</span></div>
            <p>${m.desc}</p>
            <div class="meta"><span>Normativ: ${fmt(m.cost)} AZN/ha</span><span>Müddət: ${m.term}</span></div>
          </div>`,
        )
        .join('')}
    </div>
    <p class="hint">Qeyd: ${TYPE_LABELS[type]} üzrə tədbirlər paketi ${fmt(areaHa)} ha sahə üçün hesablanıb.
      Göstəricilər normativ xərc əsasında təxmini qiymətləndirmədir və dəqiq smeta layihələndirmə mərhələsində dəqiqləşdirilməlidir.</p>`;

  toast('Tədbir planı hazırlandı');
}

function renderPriorityTable() {
  const rows = DISTRICTS
    .map((d) => {
      const sev = severityIndex(d);
      const problem = mainProblem(d);
      const measure = (MEASURES[TYPE_TO_MEASURE_KEY[problem]] || MEASURES.monitoring)[0];
      const affectedHa = (d.area * 100 * d[problem]) / 100;
      return { d, sev, problem, measure, cost: (affectedHa * measure.cost) / 1e6, risk: riskIndex(d) };
    })
    .sort((a, b) => b.risk - a.risk);

  $('#priorityTable tbody').innerHTML = rows
    .map(
      (r, i) => `<tr data-id="${r.d.id}">
        <td class="num">${i + 1}</td>
        <td class="strong">${r.d.name}</td>
        <td>${r.d.region}</td>
        <td class="num">${fmt(r.d.area)}</td>
        <td>${degradeBadge(r.sev)}</td>
        <td>${TYPE_LABELS[r.problem]}</td>
        <td>${r.measure.name}</td>
        <td class="num">${fmt(r.cost, 1)}</td>
      </tr>`,
    )
    .join('');

  $('#priorityTable tbody').querySelectorAll('tr').forEach((tr) => {
    tr.onclick = () => {
      const d = DISTRICTS.find((x) => x.id === tr.dataset.id);
      $('#restDistrict').value = d.id;
      syncRestoreDefaults();
      buildPlan();
      $('#planCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  });
}

/* ------------------------------ wiring ----------------------------- */
function init() {
  $$('.tab').forEach((t) => (t.onclick = () => switchView(t.dataset.view)));

  $$('#scenarioSwitch button').forEach((b) => {
    b.onclick = () => {
      state.scenario = b.dataset.scenario;
      $$('#scenarioSwitch button').forEach((x) => x.classList.toggle('is-active', x === b));
      renderNdviChart();
      renderInsights();
      if (mapView && state.layer.startsWith('ndvi')) selectLayer(state.layer);
      toast(`Proqnoz ssenarisi: ${SCENARIOS[state.scenario].label}`);
    };
  });

  $('#searchInput').oninput = debounce((e) => {
    state.search = e.target.value.trim();
    renderTable();
  }, 160);
  $('#regionFilter').onchange = (e) => {
    state.region = e.target.value;
    renderTable();
  };
  $('#btnExportCsv').onclick = exportCsv;

  $('#layerOpacity').oninput = (e) => {
    state.opacity = Number(e.target.value) / 100;
    $('#opacityValue').textContent = `${e.target.value}%`;
    if (mapView) mapView.setOpacity(state.opacity);
  };
  $('#yearRange').oninput = (e) => {
    state.year = Number(e.target.value);
    $('#yearValue').textContent = state.year;
    if (mapView) selectLayer(state.layer);
  };
  $('#btnResetView').onclick = () => mapView && mapView.resetView();
  $('#btnToggleDistricts').onclick = (e) => {
    const on = !e.currentTarget.classList.contains('is-on');
    e.currentTarget.classList.toggle('is-on', on);
    if (mapView) mapView.toggleDistricts(on);
  };
  $('#btnExportMap').onclick = exportMapPng;

  renderOverview();
  renderTable();
  initRestore();
}

init();
