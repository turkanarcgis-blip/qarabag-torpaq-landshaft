(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const nf = new Intl.NumberFormat("az-AZ");
  const fmt = (n) => nf.format(Math.round(n));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v) => String(v).replace(".", ",");
  const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1).replace(".", ",");

  const state = { view: "about", level: -1.5, horizon: "2030", selected: null };
  const views = ["about", "problem", "map", "method", "scenario", "results"];

  let map = null;
  let shapes = null;
  let rafId = 0;

  /* ---------------------------- model ---------------------------- */
  function areaShare(level) {
    const slope = level < 0 ? window.LEVEL_MODEL.dropSlope : window.LEVEL_MODEL.riseSlope;
    return Math.min(Math.abs(level) * slope, 0.9);
  }

  function metrics(seg, level, horizonId) {
    const f = window.HORIZONS[horizonId].factor;
    const rise = level > 0;
    const share = clamp(areaShare(level) * f, 0, 0.92);
    return {
      share,
      area: Math.round(seg.lowland * share),
      buildings: Math.round(seg.buildings * Math.min(share * (rise ? 1.79 : 0.82), 0.95)),
      roads: Math.round(seg.roads * Math.min(share * (rise ? 1.37 : 0.97), 0.95)),
      wetland: Math.round(seg.wetland * share * (rise ? 1.16 : 1.15)) * (rise ? 1 : -1),
      risk: clamp(Math.round(100 * (0.62 * Math.min(share / 0.55, 1) + 0.38 * seg.sensitivity)), 0, 99)
    };
  }

  const totals = (level, horizonId) =>
    window.SEGMENTS.reduce(
      (acc, seg) => {
        const m = metrics(seg, level, horizonId);
        acc.area += m.area;
        acc.buildings += m.buildings;
        acc.roads += m.roads;
        acc.wetland += m.wetland;
        return acc;
      },
      { area: 0, buildings: 0, roads: 0, wetland: 0 }
    );

  const riskColor = (r) => (r <= 45 ? "#4ade80" : r <= 60 ? "#fbbf24" : r <= 75 ? "#fb923c" : "#ef5b6b");
  const riskClass = (r) => (r <= 45 ? "aşağı" : r <= 60 ? "orta" : r <= 75 ? "yüksək" : "çox yüksək");
  const levelWord = (l) =>
    l > 0.05 ? "geri qalxma stress-testi" : l > -0.6 ? "mülayim enmə" : l > -1.6 ? "güclü enmə" : "kəskin enmə";

  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
  const zoneById = (id) => window.EXPOSED_ZONES.find((z) => z.id === id) || null;

  /* Yeni yaranan quru sahə: şoranlıq, toz və zona qərarı (demo indekslər) */
  function exposedFor(seg, level, horizonId) {
    const m = metrics(seg, level, horizonId);
    const salinityBase = seg.kind === "wetland" ? 0.32 : seg.kind === "mixed" ? 0.22 : 0.12;
    const salinity = clamp(Math.round(100 * (0.55 * Math.min(m.share / 0.5, 1) + salinityBase)), 0, 99);
    const dust = clamp(Math.round(100 * (0.52 * Math.min(m.share / 0.45, 1) + 0.48 * seg.sensitivity)), 0, 99);
    const eco = seg.kind === "wetland" ? "yüksək" : seg.kind === "mixed" ? "orta" : "aşağı";

    let zone = null;
    if (level < -0.05) {
      if (seg.kind === "wetland") zone = "protect";
      else if (dust >= 72) zone = "dust";
      else if (salinity >= 55) zone = "study";
      else zone = "limited";
    }
    return { m, salinity, dust, eco, zone };
  }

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

  /* ---------------------------- static tables ---------------------------- */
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

    $("#timeline").innerHTML =
      window.WORK_PACKAGES.map(
        (w) => `<div class="tl-row">
        <span class="tl-label"><b>${w.id}</b>${w.title}</span>
        <span class="tl-track"><span class="tl-bar" style="left:${((w.start - 1) / 24) * 100}%;width:${((w.end - w.start + 1) / 24) * 100}%">${w.start}–${w.end}</span></span>
      </div>`
      ).join("") +
      `<div class="tl-scale"><span></span><span class="tl-months">
      <span>ay 1</span><span>6</span><span>12</span><span>18</span><span>24</span></span></div>`;

    $("#factGrid").innerHTML = [
      { v: "2,27 m", t: "səviyyə enməsi, 1995–2024", s: "Milli Adaptasiya Planı, 2024" },
      { v: "2,5 m", t: "qalxma mərhələsi, 1977–1995", s: "eyni mənbə" },
      { v: "≈8 m", t: "2100-ə qədər enmə, SSP2-4.5", s: "model aralığı 2–15 m" },
      { v: "≈14 m", t: "2100-ə qədər enmə, SSP5-8.5", s: "model aralığı 11–21 m" },
      { v: "≈2 m", t: "2050-yə qədər əlavə enmə", s: "Dünya Bankı, Aktau hesabatı" },
      { v: "+1 m", t: "geri qalxma stress-testi", s: "proqnoz deyil, dayanıqlılıq yoxlaması" }
    ]
      .map((f) => `<article class="fact"><b>${f.v}</b><span>${f.t}</span><small>${f.s}</small></article>`)
      .join("");
  }

  /* ---------------------------- map ---------------------------- */
  function initMap() {
    if (map) return;
    map = L.map("mapCanvas", { zoomControl: true, attributionControl: true, minZoom: 6, maxZoom: 12 }).setView(
      [40.1, 49.3],
      8
    );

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
      const m = metrics(seg, state.level, state.horizon);
      const radius = Math.sqrt((m.area * 1e6) / Math.PI) * 1.8;
      const color = riskColor(m.risk);
      const active = state.selected === seg.id;

      const circle = L.circle([seg.lat, seg.lng], {
        radius: Math.max(radius, 3000),
        color: color,
        weight: active ? 2.8 : 1.2,
        opacity: active ? 1 : 0.85,
        fillColor: color,
        fillOpacity: active ? 0.45 : 0.22
      }).addTo(shapes);

      circle.bindTooltip(`<b>${seg.name}</b><br>${m.area} km² · risk ${m.risk}`, {
        className: "seg-tip",
        direction: "top",
        offset: [0, -6],
        permanent: !!seg.pilot
      });

      circle.bindPopup(
        `<b>${seg.name}</b><br><span style="color:#8aa3b5">${seg.role}</span><br><br>
         <b>${m.area} km²</b> ${state.level > 0 ? "su altında qalan sahə" : "quruda açılan sahə"}<br>
         Bina: ${fmt(m.buildings)} · Yol: ${fmt(m.roads)} km<br>
         Sulaq dəyişməsi: ${m.wetland > 0 ? "+" : "−"}${fmt(Math.abs(m.wetland))} km²<br>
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
    renderSegmentDetail();
    const seg = window.SEGMENTS.find((s) => s.id === id);
    if (fly && seg && map) map.flyTo([seg.lat, seg.lng], 9, { duration: 0.8 });
  }

  function renderSegmentList() {
    $("#segmentList").innerHTML = window.SEGMENTS.map((seg) => {
      const m = metrics(seg, state.level, state.horizon);
      return `<li><button data-seg="${seg.id}" class="${state.selected === seg.id ? "is-active" : ""}">
        <i class="dot" style="--c:${riskColor(m.risk)}"></i>
        <span class="name">${seg.name}</span>
        <span class="val">${m.area} km²</span>
      </button></li>`;
    }).join("");
  }

  function renderSegmentDetail() {
    const box = $("#segmentDetail");
    const seg = window.SEGMENTS.find((s) => s.id === state.selected);
    if (!seg) {
      box.innerHTML = `<h2 class="panel-title">Seqment kartı</h2>
        <p class="detail-empty">Xəritədə və ya siyahıda seqment seçin — göstəricilər burada açılır.</p>`;
      return;
    }
    const m = metrics(seg, state.level, state.horizon);
    const rise = state.level > 0;
    const presetBars = window.PRESETS.map((p) => ({ label: p.label, ...metrics(seg, p.level, state.horizon) }));
    const maxArea = Math.max.apply(null, presetBars.map((b) => b.area)) || 1;

    box.innerHTML = `
      <h2 class="panel-title">Seqment kartı</h2>
      <h3 class="detail-title">${seg.name}</h3>
      <p class="detail-role">${seg.role}</p>
      <p class="detail-issue">${seg.issue}</p>
      <div class="detail-grid">
        <div><span>${rise ? "Su altında" : "Quruda açılan"}</span><b>${fmt(m.area)} km²</b></div>
        <div><span>Bina</span><b>${fmt(m.buildings)}</b></div>
        <div><span>Yol</span><b>${fmt(m.roads)} km</b></div>
        <div><span>Sulaq dəyişməsi</span><b>${m.wetland > 0 ? "+" : "−"}${fmt(Math.abs(m.wetland))} km²</b></div>
      </div>
      <div class="risk-row"><span>Risk indeksi</span><b style="color:${riskColor(m.risk)}">${m.risk}</b>
        <span class="risk-name">${riskClass(m.risk)}</span></div>
      <div class="risk-bar"><i style="width:${m.risk}%;background:${riskColor(m.risk)}"></i></div>
      <p class="detail-sub">Ssenari müqayisəsi · ${window.HORIZONS[state.horizon].label}</p>
      <div class="mini-bars">
        ${presetBars
          .map(
            (b) => `<div class="mini-bar">
              <span class="mini-k">${b.label}</span>
              <span class="mini-track"><i style="width:${(b.area / maxArea) * 100}%;background:${riskColor(b.risk)}"></i></span>
              <span class="mini-v">${b.area} km²</span>
            </div>`
          )
          .join("")}
      </div>`;
  }

  function renderMapKpis() {
    const t = totals(state.level, state.horizon);
    const rise = state.level > 0;
    $("#mapKpis").innerHTML = `
      <div class="map-kpi"><span>${rise ? "Su altında qalan" : "Quruda açılan"}</span><b>${fmt(t.area)} km²</b></div>
      <div class="map-kpi"><span>Təsirə düşən bina</span><b>${fmt(t.buildings)}</b></div>
      <div class="map-kpi"><span>Yol uzunluğu</span><b>${fmt(t.roads)} km</b></div>
      <div class="map-kpi"><span>Sulaq sahə dəyişməsi</span><b>${t.wetland > 0 ? "+" : "−"}${fmt(Math.abs(t.wetland))} km²</b></div>`;
    $("#scenarioHint").textContent = `${signed(state.level)} m · ${levelWord(state.level)} · ${
      window.HORIZONS[state.horizon].label
    } üfüqü`;
  }

  function renderControls() {
    $("#scenarioSwitch").innerHTML = window.PRESETS.map(
      (p) =>
        `<button data-level="${p.level}" class="${
          Math.abs(state.level - p.level) < 0.05 ? "is-active" : ""
        }">${p.label}</button>`
    ).join("");

    const expSwitch = $("#exposedSwitch");
    if (expSwitch) {
      expSwitch.innerHTML = window.PRESETS.map(
        (p) =>
          `<button data-level="${p.level}" class="${
            Math.abs(state.level - p.level) < 0.05 ? "is-active" : ""
          }">${p.label}</button>`
      ).join("");
    }

    const expHorizon = $("#exposedHorizon");
    if (expHorizon) {
      expHorizon.innerHTML = Object.values(window.HORIZONS)
        .map((h) => `<button data-hz="${h.id}" class="${state.horizon === h.id ? "is-active" : ""}">${h.label}</button>`)
        .join("");
    }

    $("#horizonSwitch").innerHTML = Object.values(window.HORIZONS)
      .map((h) => `<button data-hz="${h.id}" class="${state.horizon === h.id ? "is-active" : ""}">${h.label}</button>`)
      .join("");

    const slider = $("#levelSlider");
    slider.value = String(state.level);
    $("#levelOut").textContent = signed(state.level) + " m";
    slider.style.setProperty("--pct", ((state.level - slider.min) / (slider.max - slider.min)) * 100 + "%");
  }

  /* ---------------------------- charts ---------------------------- */
  function barChart() {
    const svg = $("#barChart");
    const W = 620, H = 320;
    const padL = 150, padR = 56, padT = 14, padB = 22;
    const rows = window.SEGMENTS.map((s) => ({ id: s.id, name: s.name, ...metrics(s, state.level, state.horizon) })).sort(
      (a, b) => b.area - a.area
    );
    const max = Math.max.apply(null, rows.map((r) => r.area)) || 1;
    const rowH = (H - padT - padB) / rows.length;

    svg.innerHTML = rows
      .map((r, i) => {
        const w = ((W - padL - padR) * r.area) / max;
        const y = padT + i * rowH + rowH * 0.18;
        const h = rowH * 0.64;
        const color = riskColor(r.risk);
        const label = r.name.length > 22 ? r.name.slice(0, 21) + "…" : r.name;
        return `<g class="bar-row" data-seg="${r.id}">
        <title>${r.name}: ${r.area} km² · risk ${r.risk}</title>
        <text x="${padL - 10}" y="${y + h / 2 + 4}" text-anchor="end" fill="#93a9bb" font-size="10.5">${label}</text>
        <rect x="${padL}" y="${y}" width="${W - padL - padR}" height="${h}" rx="4" fill="rgba(255,255,255,0.04)"></rect>
        <rect x="${padL}" y="${y}" width="${Math.max(w, 2)}" height="${h}" rx="4" fill="${color}" opacity="0.85"></rect>
        <text x="${padL + Math.max(w, 2) + 8}" y="${y + h / 2 + 4}" fill="#dbe8f2" font-size="10.5">${r.area} km²</text>
      </g>`;
      })
      .join("");

    $$(".bar-row", svg).forEach((row) => {
      row.addEventListener("click", () => selectSegment(row.dataset.seg, false));
    });

    $("#barSub").textContent =
      (state.level > 0 ? "Su altında qalan sahə, km²" : "Quruda açılan sahə, km²") +
      " · " + signed(state.level) + " m · " + window.HORIZONS[state.horizon].label;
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
        <text x="${px(p.year) + 7}" y="${py(p.value) + 3.5}" fill="#9dc2dc" font-size="9.5">${num(p.value.toFixed(1))} m</text>`;
    }).join("");

    const stress = `<line x1="${padL}" x2="${W - padR}" y1="${py(1)}" y2="${py(1)}" stroke="rgba(251,191,36,0.45)" stroke-width="1.2" stroke-dasharray="2 5"/>
      <text x="${W - padR + 4}" y="${py(1) + 3.5}" fill="#fbbf24" font-size="9.5">+1 m stress</text>`;

    const hover = series
      .map(([y, v], i) => {
        const next = series[i + 1];
        const right = next ? px(next[0]) : px(y) + 16;
        return `<rect class="hover-zone" x="${px(y)}" y="${padT}" width="${right - px(y)}" height="${H - padT - padB}"
          data-year="${y}" data-level="${v}" fill="transparent"></rect>`;
      })
      .join("");

    svg.innerHTML = `
      ${grid}${xTicks}${stress}
      <path d="${area}" fill="rgba(56,189,248,0.08)"/>
      <path d="${line}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${proj}
      <circle cx="${px(last[0])}" cy="${py(last[1])}" r="3.4" fill="#38bdf8"/>
      <text x="${px(last[0]) - 6}" y="${py(last[1]) + 14}" text-anchor="end" fill="#dbe8f2" font-size="9.5">2024 · ${num(
      last[1].toFixed(2)
    )} m</text>
      <text x="${padL}" y="${padT - 4}" fill="#6f879a" font-size="9.5">1977 bazisinə nisbətən, m</text>
      ${hover}`;

    const tip = $("#levelTip");
    const host = tip.parentElement;
    $$(".hover-zone", svg).forEach((zone) => {
      zone.addEventListener("mouseenter", () => {
        tip.hidden = false;
        tip.innerHTML = `<b>${zone.dataset.year}</b> · ${num(Number(zone.dataset.level).toFixed(2))} m`;
        const box = zone.getBoundingClientRect();
        const hostBox = host.getBoundingClientRect();
        tip.style.left = box.left - hostBox.left + box.width / 2 + "px";
        tip.style.top = box.top - hostBox.top + 4 + "px";
      });
      zone.addEventListener("mouseleave", () => (tip.hidden = true));
    });

    $("#levelFoot").innerHTML =
      "Bərk xətt: 1977–1995 qalxma və 1995–2024 enmə (MMAP 2024 göstəriciləri əsasında təxmini interpolyasiya). " +
      "Kəsik xətlər: ədəbiyyatdakı proqnoz aralıqları (SSP2-4.5, SSP5-8.5, Dünya Bankı). Rəqəmlər bir-biri ilə müqayisə edilərkən dövr və datum fərqi nəzərə alınmalıdır.";
  }

  function scenarioTable() {
    $("#scenBody").innerHTML = window.PRESETS.map((p) => {
      const t = totals(p.level, state.horizon);
      const active = Math.abs(state.level - p.level) < 0.05;
      return `<tr${active ? ' style="background:rgba(56,189,248,0.07)"' : ""}>
        <td><b>${p.label}</b>${active ? " · seçilmiş" : ""}</td>
        <td>${signed(p.level)} m</td>
        <td>${fmt(t.area)} km²</td>
        <td>${fmt(t.buildings)}</td>
        <td>${fmt(t.roads)}</td>
        <td>${t.wetland > 0 ? "+" : "−"}${fmt(Math.abs(t.wetland))} km²</td>
      </tr>`;
    }).join("");
    $("#scenSub").textContent = window.HORIZONS[state.horizon].label + " üfüqü üzrə cəmlənmiş demo göstəricilər";
  }

  /* ---------------------------- yeni quru sahələr ssenarisi ---------------------------- */
  function renderExposed() {
    const body = $("#exposedBody");
    if (!body) return;

    const rows = window.SEGMENTS.map((seg) => ({ seg, ...exposedFor(seg, state.level, state.horizon) }));
    const live = rows.filter((r) => r.zone);
    const totalArea = live.reduce((a, r) => a + r.m.area, 0);
    const zoneTotals = window.EXPOSED_ZONES.map((z) => ({
      ...z,
      area: live.filter((r) => r.zone === z.id).reduce((a, r) => a + r.m.area, 0),
      count: live.filter((r) => r.zone === z.id).length
    }));
    const maxArea = Math.max(1, ...zoneTotals.map((z) => z.area));

    $("#exposedKpis").innerHTML = `
      <div class="kpi"><span class="kpi-k">Yeni quru sahə</span><b>${fmt(totalArea)} km²</b>
        <span class="kpi-s">${levelWord(state.level)}</span></div>
      <div class="kpi"><span class="kpi-k">Şoranlıq indeksi</span><b>${live.length ? avg(live.map((r) => r.salinity)) : "—"}</b>
        <span class="kpi-s">0–100, orta</span></div>
      <div class="kpi"><span class="kpi-k">Toz potensialı</span><b>${live.length ? avg(live.map((r) => r.dust)) : "—"}</b>
        <span class="kpi-s">0–100, orta</span></div>
      <div class="kpi"><span class="kpi-k">Qoruma zonası</span><b>${fmt(zoneTotals[0].area)} km²</b>
        <span class="kpi-s">${zoneTotals[0].count} seqment</span></div>`;

    $("#exposedBars").innerHTML = zoneTotals
      .map(
        (z) => `<div class="zone-bar">
          <span class="zone-k"><i class="dot" style="--c:${z.color}"></i>${z.label}</span>
          <span class="zone-track"><i style="width:${(z.area / maxArea) * 100}%;background:${z.color}"></i></span>
          <span class="zone-v">${fmt(z.area)} km²</span>
        </div>`
      )
      .join("");

    body.innerHTML = rows
      .map((r) => {
        const z = r.zone ? zoneById(r.zone) : null;
        return `<tr data-seg="${r.seg.id}" class="${state.selected === r.seg.id ? "is-active" : ""}">
          <td><b>${r.seg.name}</b></td>
          <td>${r.zone ? fmt(r.m.area) + " km²" : "—"}</td>
          <td>${r.zone ? r.salinity : "—"}</td>
          <td>${r.zone ? r.dust : "—"}</td>
          <td>${z ? `<span class="zone-chip" style="--c:${z.color}">${z.label}</span>` : "—"}</td>
          <td>${z ? z.measure : "Yeni quru sahə yaranmır"}</td>
        </tr>`;
      })
      .join("");

    const sel = rows.find((r) => r.seg.id === state.selected);
    $("#exposedPick").innerHTML =
      sel && sel.zone
        ? `<div class="exposed-pick"><b>${sel.seg.name}</b> · ${zoneById(sel.zone).label} · ${fmt(sel.m.area)} km²
            <span>${zoneById(sel.zone).measure}</span>
            <button class="link-btn" data-goto-map="1">Xəritədə göstər →</button></div>`
        : `<div class="exposed-pick">Cədvəldə sətirə klikləyin — zona qərarı və tədbir burada açılır.</div>`;

    const key = state.level > 0.05 ? "rise" : state.level > -0.6 ? "mild" : state.level > -1.6 ? "strong" : "severe";
    $("#exposedWhat").innerHTML = `
      <p class="detail-sub">Nə baş verir · ${signed(state.level)} m · ${window.HORIZONS[state.horizon].label}</p>
      <ul class="check-list">${window.EXPOSED_WHAT[key].map((t) => `<li>${t}</li>`).join("")}</ul>`;
  }

  /* ---------------------------- render ---------------------------- */
  function renderDynamic() {
    renderControls();
    drawShapes();
    renderSegmentList();
    renderSegmentDetail();
    renderMapKpis();
    barChart();
    scenarioTable();
    renderExposed();
  }

  function scheduleRender() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      renderDynamic();
    });
  }

  /* ---------------------------- reveal ---------------------------- */
  function initReveal() {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    $$(".card, .kpi, .fact, .practice, .callout").forEach((el) => {
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  /* ---------------------------- wiring ---------------------------- */
  function init() {
    fillTables();
    renderDynamic();
    levelChart();
    initReveal();

    $$(".tab").forEach((t) => (t.onclick = () => (location.hash = "#" + t.dataset.view)));
    $$("[data-goto]").forEach((b) => (b.onclick = () => (location.hash = "#" + b.dataset.goto)));

    $("#levelSlider").addEventListener("input", (e) => {
      state.level = Number(e.target.value);
      scheduleRender();
    });

    $("#scenarioSwitch").onclick = (e) => {
      const b = e.target.closest("button[data-level]");
      if (!b) return;
      state.level = Number(b.dataset.level);
      renderDynamic();
    };

    $("#horizonSwitch").onclick = (e) => {
      const b = e.target.closest("button[data-hz]");
      if (!b) return;
      state.horizon = b.dataset.hz;
      renderDynamic();
    };

    $("#segmentList").onclick = (e) => {
      const b = e.target.closest("button[data-seg]");
      if (b) selectSegment(b.dataset.seg, true);
    };

    const exposedBody = $("#exposedBody");
    if (exposedBody) {
      exposedBody.onclick = (e) => {
        const tr = e.target.closest("tr[data-seg]");
        if (!tr) return;
        state.selected = state.selected === tr.dataset.seg ? null : tr.dataset.seg;
        renderExposed();
      };
    }

    const expSwitch = $("#exposedSwitch");
    if (expSwitch) {
      expSwitch.onclick = (e) => {
        const b = e.target.closest("button[data-level]");
        if (!b) return;
        state.level = Number(b.dataset.level);
        renderDynamic();
      };
    }

    const expHorizon = $("#exposedHorizon");
    if (expHorizon) {
      expHorizon.onclick = (e) => {
        const b = e.target.closest("button[data-hz]");
        if (!b) return;
        state.horizon = b.dataset.hz;
        renderDynamic();
      };
    }

    const exposedPick = $("#exposedPick");
    if (exposedPick) {
      exposedPick.onclick = (e) => {
        if (!e.target.closest("[data-goto-map]")) return;
        show("map");
        if (state.selected && map) {
          const seg = window.SEGMENTS.find((s) => s.id === state.selected);
          if (seg) map.flyTo([seg.lat, seg.lng], 9, { duration: 0.8 });
        }
      };
    }

    document.addEventListener("keydown", (e) => {
      if (state.view !== "map") return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        state.level = clamp(Number((state.level + (e.key === "ArrowRight" ? 0.1 : -0.1)).toFixed(1)), -2, 1);
        scheduleRender();
      }
    });

    window.addEventListener("hashchange", () => show(location.hash.replace("#", "")));
    show(location.hash.replace("#", "") || "about");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
