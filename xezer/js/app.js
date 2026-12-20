(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const nf = new Intl.NumberFormat("az-AZ");
  const fmt = (n, digits) =>
    digits === undefined
      ? nf.format(Math.round(n))
      : nf.format(Number(n).toFixed(digits)).replace(/\./g, ",");

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const state = {
    view: "about",
    scenario: "m15",
    horizon: "2030",
    selected: null
  };

  const views = ["about", "problem", "map", "method", "scenario", "results"];
  let map = null;
  let shapes = null;

  /* ---------------------------- metrics ---------------------------- */
  function metrics(seg, scenarioId, horizonId) {
    const sc = window.SCENARIOS[scenarioId];
    const f = window.HORIZONS[horizonId].factor;
    const share = Math.min(sc.area * f, 0.92);
    return {
      area: Math.round(seg.lowland * share),
      buildings: Math.round(seg.buildings * Math.min(sc.bld * f, 0.95)),
      roads: Math.round(seg.roads * Math.min(sc.road * f, 0.95)),
      wetland: Math.round(seg.wetland * sc.wet * f),
      risk: clamp(Math.round(100 * (0.62 * Math.min(share / 0.55, 1) + 0.38 * seg.sensitivity)), 0, 99)
    };
  }

  const totals = () =>
    window.SEGMENTS.reduce(
      (acc, seg) => {
        const m = metrics(seg, state.scenario, state.horizon);
        acc.area += m.area;
        acc.buildings += m.buildings;
        acc.roads += m.roads;
        acc.wetland += m.wetland;
        return acc;
      },
      { area: 0, buildings: 0, roads: 0, wetland: 0 }
    );

  const riskColor = (r) => (r <= 45 ? "#4ade80" : r <= 60 ? "#fbbf24" : r <= 75 ? "#fb923c" : "#ef5b6b");
  const riskClass = (r) => (r <= 45 ? "Aşağı" : r <= 60 ? "Orta" : r <= 75 ? "Yüksək" : "Çox yüksək");

  /* ---------------------------- routing ---------------------------- */
  function show(view) {
    if (views.indexOf(view) === -1) view = "about";
    state.view = view;
    $$(".view").forEach((v) => v.classList.toggle("is-active", v.id === "view-" + view));
    $$(".tab").forEach((t) => t.classList.toggle("is-active", t.dataset.view === view));
    if (view === "map") {
      initMap();
      setTimeout(() => map && map.invalidateSize(), 60);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------------------------- tables ---------------------------- */
  function fillTables() {
    $("#teamBody").innerHTML = window.TEAM.map(
      (t) => `<tr><td><b>${t.role}</b></td><td>${t.duty}</td></tr>`
    ).join("");

    $("#modelBody").innerHTML = window.MODELS.map(
      (m) => `<tr><td><b>${m.part}</b></td><td>${m.data}</td><td>${m.use}</td></tr>`
    ).join("");

    $("#wpBody").innerHTML = window.WORK_PACKAGES.map(
      (w) =>
        `<tr><td><b>${w.id}</b> ${w.title}</td><td>${w.start}–${w.end}</td><td>${w.work}</td><td>${w.out}</td></tr>`
    ).join("");

    $("#indicatorBody").innerHTML = window.INDICATORS.map(
      (i) => `<tr><td><b>${i.name}</b></td><td>${i.method}</td><td>${i.report}</td></tr>`
    ).join("");

    $("#practiceGrid").innerHTML = window.PRACTICES.map(
      (p) => `<article class="practice">
        <span class="country">${p.country}</span>
        <h3>${p.name}</h3>
        <p>${p.approach}</p>
        <div class="use">${p.use}</div>
      </article>`
    ).join("");

    $("#riskBody").innerHTML = window.RISKS.map(
      (r) => `<tr><td>${r.risk}</td><td>${r.impact}</td><td>${r.fix}</td></tr>`
    ).join("");

    $("#budgetBody").innerHTML = window.BUDGET.map(
      (b) => `<tr><td><b>${b.cat}</b></td><td>${b.detail}</td></tr>`
    ).join("");

    $("#sourceList").innerHTML = window.SOURCES.map((s) => `<li>${s}</li>`).join("");

    $("#timeline").innerHTML = window.WORK_PACKAGES.map(
      (w) => `<div class="tl-row">
        <span class="tl-label"><b>${w.id}</b>${w.title}</span>
        <span class="tl-track"><span class="tl-bar" style="left:${((w.start - 1) / 24) * 100}%;width:${((w.end - w.start + 1) / 24) * 100}%">${w.start}–${w.end}</span></span>
      </div>`
    ).join("") + `<div class="tl-scale"><span></span><span class="tl-months">
      <span>ay 1</span><span>6</span><span>12</span><span>18</span><span>24</span></span></div>`;

    $("#factGrid").innerHTML = [
      { v: "2,27 m", t: "səviyyə enməsi, 1995–2024", s: "Milli Adaptasiya Planı, 2024" },
      { v: "2,5 m", t: "qalxma mərhələsi, 1977–1995", s: "eyni mənbə" },
      { v: "≈8 m", t: "2100-ə qədər enmə, SSP2-4.5", s: "model aralığı 2–15 m" },
      { v: "≈14 m", t: "2100-ə qədər enmə, SSP5-8.5", s: "model aralığı 11–21 m" },
      { v: "≈2 m", t: "2050-yə qədər əlavə enmə", s: "Dünya Bankı, Aktau hesabatı" },
      { v: "+1 m", t: "geri qalxma stress-testi", s: "proqnoz deyil, dayanıqlılıq yoxlaması" }
    ].map((f) => `<article class="fact"><b>${f.v}</b><span>${f.t}</span><small>${f.s}</small></article>`).join("");
  }

  /* ---------------------------- map ---------------------------- */
  function initMap() {
    if (map) return;
    map = L.map("mapCanvas", { zoomControl: true, attributionControl: true, minZoom: 6, maxZoom: 12 })
      .setView([40.1, 49.3], 8);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 16, attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ" }
    ).addTo(map);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 16, pane: "shadowPane" }
    ).addTo(map);

    shapes = L.layerGroup().addTo(map);
    drawShapes();
  }

  function drawShapes() {
    if (!shapes) return;
    shapes.clearLayers();

    window.SEGMENTS.forEach((seg) => {
      const m = metrics(seg, state.scenario, state.horizon);
      const radius = Math.sqrt((m.area * 1e6) / Math.PI) * 1.8;
      const color = riskColor(m.risk);
      const active = state.selected === seg.id;

      const circle = L.circle([seg.lat, seg.lng], {
        radius: Math.max(radius, 4000),
        color: color,
        weight: active ? 2.6 : 1.2,
        opacity: active ? 1 : 0.85,
        fillColor: color,
        fillOpacity: active ? 0.42 : 0.22
      }).addTo(shapes);

      circle.bindTooltip(
        `<b>${seg.name}</b><br>${m.area} km² · risk ${m.risk}`,
        { className: "seg-tip", direction: "top", offset: [0, -6], permanent: !!seg.pilot }
      );

      circle.bindPopup(
        `<b>${seg.name}</b><br><span style="color:#8aa3b5">${seg.role}</span><br><br>
         <b>${m.area} km²</b> ${window.SCENARIOS[state.scenario].mode === "rise" ? "su altında qalan sahə" : "quruda açılan sahə"}<br>
         Bina: ${m.buildings} · Yol: ${m.roads} km<br>
         Sulaq dəyişməsi: ${m.wetland > 0 ? "-" : "+"}${Math.abs(m.wetland)} km²<br>
         Risk indeksi: <b>${m.risk}</b> (${riskClass(m.risk)})`
      );

      circle.on("click", () => selectSegment(seg.id, false));
    });

    if (map && !map._fitted) {
      map.fitBounds(L.featureGroup(shapes.getLayers()).getBounds(), { padding: [26, 26], maxZoom: 9 });
      map._fitted = true;
    }
  }

  function selectSegment(id, fly) {
    state.selected = state.selected === id ? null : id;
    drawShapes();
    renderSegmentList();
    const seg = window.SEGMENTS.find((s) => s.id === id);
    if (fly && seg && map) map.flyTo([seg.lat, seg.lng], 9, { duration: 0.8 });
  }

  function renderSegmentList() {
    $("#segmentList").innerHTML = window.SEGMENTS.map((seg) => {
      const m = metrics(seg, state.scenario, state.horizon);
      return `<li><button data-seg="${seg.id}" class="${state.selected === seg.id ? "is-active" : ""}">
        <i class="dot" style="--c:${riskColor(m.risk)}"></i>
        <span class="name">${seg.name}</span>
        <span class="val">${m.area} km²</span>
      </button></li>`;
    }).join("");
  }

  function renderMapKpis() {
    const t = totals();
    const rise = window.SCENARIOS[state.scenario].mode === "rise";
    $("#mapKpis").innerHTML = `
      <div class="map-kpi"><span>${rise ? "Su altında qalan" : "Quruda açılan"}</span><b>${fmt(t.area)} km²</b></div>
      <div class="map-kpi"><span>Təsirə düşən bina</span><b>${fmt(t.buildings)}</b></div>
      <div class="map-kpi"><span>Yol uzunluğu</span><b>${fmt(t.roads)} km</b></div>
      <div class="map-kpi"><span>Sulaq sahə dəyişməsi</span><b>${t.wetland > 0 ? "−" : "+"}${fmt(Math.abs(t.wetland))} km²</b></div>`;
    $("#scenarioHint").textContent =
      window.SCENARIOS[state.scenario].hint + " · " + window.HORIZONS[state.horizon].label + " üfüqü";
  }

  function renderSwitches() {
    $("#scenarioSwitch").innerHTML = Object.values(window.SCENARIOS)
      .map((s) => `<button data-sc="${s.id}" class="${state.scenario === s.id ? "is-active" : ""}">${s.label}</button>`)
      .join("");
    $("#horizonSwitch").innerHTML = Object.values(window.HORIZONS)
      .map((h) => `<button data-hz="${h.id}" class="${state.horizon === h.id ? "is-active" : ""}">${h.label}</button>`)
      .join("");
  }

  /* ---------------------------- charts ---------------------------- */
  function barChart() {
    const svg = $("#barChart");
    const W = 620, H = 320;
    const padL = 150, padR = 56, padT = 14, padB = 22;
    const rows = window.SEGMENTS
      .map((s) => ({ name: s.name, ...metrics(s, state.scenario, state.horizon) }))
      .sort((a, b) => b.area - a.area);
    const max = Math.max.apply(null, rows.map((r) => r.area)) || 1;
    const rowH = (H - padT - padB) / rows.length;

    const bars = rows.map((r, i) => {
      const w = ((W - padL - padR) * r.area) / max;
      const y = padT + i * rowH + rowH * 0.18;
      const h = rowH * 0.64;
      const color = riskColor(r.risk);
      const label = r.name.length > 22 ? r.name.slice(0, 21) + "…" : r.name;
      return `<g>
        <text x="${padL - 10}" y="${y + h / 2 + 4}" text-anchor="end" fill="#93a9bb" font-size="10.5">${label}</text>
        <rect x="${padL}" y="${y}" width="${W - padL - padR}" height="${h}" rx="4" fill="rgba(255,255,255,0.04)"></rect>
        <rect x="${padL}" y="${y}" width="${Math.max(w, 2)}" height="${h}" rx="4" fill="${color}" opacity="0.85"></rect>
        <text x="${padL + Math.max(w, 2) + 8}" y="${y + h / 2 + 4}" fill="#dbe8f2" font-size="10.5" font-variant-numeric="tabular-nums">${r.area} km²</text>
      </g>`;
    }).join("");

    svg.innerHTML = bars;
    const rise = window.SCENARIOS[state.scenario].mode === "rise";
    $("#barSub").textContent =
      (rise ? "Su altında qalan sahə, km²" : "Quruda açılan sahə, km²") +
      " · " + window.SCENARIOS[state.scenario].label + " · " + window.HORIZONS[state.horizon].label;
  }

  function levelChart() {
    const svg = $("#levelChart");
    const W = 640, H = 300;
    const padL = 46, padR = 84, padT = 16, padB = 30;
    const x0 = 1977, x1 = 2100;
    const yMin = -15, yMax = 3.2;
    const px = (year) => padL + ((year - x0) / (x1 - x0)) * (W - padL - padR);
    const py = (v) => padT + ((yMax - v) / (yMax - yMin)) * (H - padT - padB);

    const grid = [0, -5, -10, -15]
      .map(
        (v) => `<line x1="${padL}" x2="${W - padR}" y1="${py(v)}" y2="${py(v)}" stroke="rgba(120,170,205,0.14)" stroke-dasharray="3 4"/>
        <text x="${padL - 8}" y="${py(v) + 4}" text-anchor="end" fill="#6f879a" font-size="10">${v} m</text>`
      )
      .join("");

    const xTicks = [1980, 2000, 2020, 2050, 2100]
      .map(
        (y) => `<text x="${px(y)}" y="${H - 8}" text-anchor="middle" fill="#6f879a" font-size="10">${y}</text>
        <line x1="${px(y)}" x2="${px(y)}" y1="${padT}" y2="${H - padB}" stroke="rgba(120,170,205,0.07)"/>`
      )
      .join("");

    const series = window.LEVEL_SERIES;
    const line = series.map(([y, v], i) => (i ? "L" : "M") + px(y).toFixed(1) + " " + py(v).toFixed(1)).join(" ");
    const area = line + ` L ${px(series[series.length - 1][0])} ${py(yMin)} L ${px(series[0][0])} ${py(yMin)} Z`;

    const last = series[series.length - 1];
    const proj = window.PROJECTIONS.map((p) => {
      const mx = (px(last[0]) + px(p.year)) / 2;
      return `<path d="M ${px(last[0])} ${py(last[1])} Q ${mx} ${py((last[1] + p.value) / 2)} ${px(p.year)} ${py(p.value)}"
          fill="none" stroke="rgba(56,189,248,0.55)" stroke-width="1.6" stroke-dasharray="5 4"/>
        <circle cx="${px(p.year)}" cy="${py(p.value)}" r="3" fill="#38bdf8"/>
        <text x="${px(p.year) + 7}" y="${py(p.value) + 3.5}" fill="#9dc2dc" font-size="9.5">${fmt(p.value, 1)} m</text>`;
    }).join("");

    const stress = `<line x1="${padL}" x2="${W - padR}" y1="${py(1)}" y2="${py(1)}" stroke="rgba(251,191,36,0.45)" stroke-width="1.2" stroke-dasharray="2 5"/>
      <text x="${W - padR + 4}" y="${py(1) + 3.5}" fill="#fbbf24" font-size="9.5">+1 m stress</text>`;

    svg.innerHTML = `
      ${grid}${xTicks}${stress}
      <path d="${area}" fill="rgba(56,189,248,0.08)"/>
      <path d="${line}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${proj}
      <circle cx="${px(last[0])}" cy="${py(last[1])}" r="3.4" fill="#38bdf8"/>
      <text x="${px(last[0]) - 6}" y="${py(last[1]) + 14}" text-anchor="end" fill="#dbe8f2" font-size="9.5">2024 · ${fmt(last[1], 2)} m</text>
      <text x="${padL}" y="${padT - 4}" fill="#6f879a" font-size="9.5">1977 bazisinə nisbətən, m</text>`;

    $("#levelFoot").innerHTML =
      "Bərk xətt: 1977–1995 qalxma və 1995–2024 enmə (MMAP 2024 göstəriciləri əsasında təxmini interpolyasiya). " +
      "Kəsik xətlər: ədəbiyyatdakı proqnoz aralıqları (SSP2-4.5, SSP5-8.5, Dünya Bankı). Rəqəmlər bir-biri ilə müqayisə edilərkən dövr və datum fərqi nəzərə alınmalıdır.";
  }

  function scenarioTable() {
    const horizon = state.horizon;
    const rows = Object.values(window.SCENARIOS).map((sc) => {
      const t = window.SEGMENTS.reduce(
        (acc, seg) => {
          const m = metrics(seg, sc.id, horizon);
          acc.area += m.area;
          acc.bld += m.buildings;
          acc.road += m.roads;
          acc.wet += m.wetland;
          return acc;
        },
        { area: 0, bld: 0, road: 0, wet: 0 }
      );
      const active = state.scenario === sc.id;
      return `<tr${active ? ' style="background:rgba(56,189,248,0.07)"' : ""}>
        <td><b>${sc.label}</b>${active ? " · seçilmiş" : ""}</td>
        <td>${sc.level > 0 ? "+" : "−"}${String(Math.abs(sc.level)).replace(".", ",")} m</td>
        <td>${fmt(t.area)} km²</td>
        <td>${fmt(t.bld)}</td>
        <td>${fmt(t.road)}</td>
        <td>${t.wet > 0 ? "−" : "+"}${fmt(Math.abs(t.wet))} km²</td>
      </tr>`;
    }).join("");
    $("#scenBody").innerHTML = rows;
    $("#scenSub").textContent = horizon + " üfüqü üzrə cəmlənmiş demo göstəricilər";
  }

  /* ---------------------------- wiring ---------------------------- */
  function init() {
    fillTables();
    renderSwitches();
    renderSegmentList();
    renderMapKpis();
    barChart();
    levelChart();
    scenarioTable();

    $$(".tab").forEach((t) => (t.onclick = () => (location.hash = "#" + t.dataset.view)));
    $$("[data-goto]").forEach((b) => (b.onclick = () => (location.hash = "#" + b.dataset.goto)));

    $("#scenarioSwitch").onclick = (e) => {
      const b = e.target.closest("button[data-sc]");
      if (!b) return;
      state.scenario = b.dataset.sc;
      renderSwitches();
      drawShapes();
      renderSegmentList();
      renderMapKpis();
      barChart();
      scenarioTable();
    };

    $("#horizonSwitch").onclick = (e) => {
      const b = e.target.closest("button[data-hz]");
      if (!b) return;
      state.horizon = b.dataset.hz;
      renderSwitches();
      drawShapes();
      renderSegmentList();
      renderMapKpis();
      barChart();
      scenarioTable();
    };

    $("#segmentList").onclick = (e) => {
      const b = e.target.closest("button[data-seg]");
      if (b) selectSegment(b.dataset.seg, true);
    };

    window.addEventListener("hashchange", () => show(location.hash.replace("#", "")));
    show(location.hash.replace("#", "") || "about");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
