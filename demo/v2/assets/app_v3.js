/* Caspian EcoGeoAI — MVP v3 interfeys məntiqi.
   Bütün göstəricilər arxivlənmiş payload-dan oxunur; burada heç nə yenidən hesablanmır. */
(() => {
  "use strict";

  const NAV = [
    ["home", "Əsas səhifə"],
    ["about", "Layihə haqqında"],
    ["aoi", "Tədqiqat ərazisi"],
    ["sat", "Peyk məlumatları"],
    ["water", "Su səthinin dinamikası"],
    ["idx", "Spektral indekslər"],
    ["shore", "Sahil xəttinin dinamikası"],
    ["level", "Xəzər dənizinin səviyyəsi"],
    ["eco", "Ekoloji göstəricilər"],
    ["sar", "Sentinel-1 SAR"],
    ["geoai", "GeoAI və maşın öyrənməsi"],
    ["method", "Metodologiya"],
    ["results", "Nəticələr və göstəricilər"],
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const num = (v, d = 1) =>
    v === null || v === undefined || Number.isNaN(+v)
      ? "—"
      : Number(v).toFixed(d).replace(".", ",");

  const CLASS_EN = {
    C1: "Open water",
    C2a: "Frequent water",
    C2b: "Intermittent water",
    C2c: "Rare water",
    C0: "Never water",
  };
  const className = (c) => CLASS_EN[c.code] || c.name;

  const YEARS = Array.from({ length: 26 }, (_, i) => 2000 + i);
  let P = null;
  let LV = null;
  let HIST = null;

  /* ---------- naviqasiya ---------- */
  function buildNav() {
    $("#nav").innerHTML = NAV.map(
      ([id, label], i) =>
        `<button data-t="${id}"><span class="num">${String(i).padStart(2, "0")}</span>${label}</button>`
    ).join("");
    $$("#nav button").forEach((b) => {
      b.onclick = () => show(b.dataset.t);
    });
    $$("[data-go]").forEach((b) => { b.onclick = () => show(b.dataset.go); });
  }

  function show(id) {
    $$("main section").forEach((s) => s.classList.toggle("on", s.id === id));
    $$("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.t === id));
    window.scrollTo(0, 0);
    if (id === "home" || id === "aoi" || id === "shore") requestAnimationFrame(fitAll);
  }

  /* ---------- xəritə ---------- */
  const MAPS = {};

  function initMap(key) {
    const shell = $(`#${key}-map`);
    const stage = $(`#${key}-stage`);
    if (!shell || !stage) return;
    const st = { s: 1, tx: 0, ty: 0, drag: null };
    MAPS[key] = st;

    const apply = () => {
      stage.style.transform = `translate(${st.tx}px,${st.ty}px) scale(${st.s})`;
      const z = $(`#${key}-zoom`);
      if (z) z.textContent = num(st.s, 2) + "×";
      const bar = $(`#${key}-bar`);
      const lbl = $(`#${key}-barlbl`);
      if (bar && P) {
        const mPerPx = (P.aoi.bounds_32639[2] - P.aoi.bounds_32639[0]) / Math.max(1, shell.clientWidth);
        const metres = (mPerPx * 90) / st.s;
        const nice = niceNum(metres);
        bar.style.width = (nice / mPerPx) * st.s + "px";
        if (lbl) lbl.textContent = nice >= 1000 ? nice / 1000 + " km" : nice + " m";
      }
    };

    const fit = () => { st.s = 1; st.tx = 0; st.ty = 0; apply(); };

    shell.addEventListener("pointerdown", (e) => {
      st.drag = { x: e.clientX - st.tx, y: e.clientY - st.ty };
      shell.classList.add("drag");
      shell.setPointerCapture(e.pointerId);
    });
    shell.addEventListener("pointermove", (e) => {
      if (st.drag) {
        st.tx = e.clientX - st.drag.x;
        st.ty = e.clientY - st.drag.y;
        apply();
        return;
      }
      if (!P) return;
      const r = shell.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width;
      const fy = (e.clientY - r.top) / r.height;
      const b = P.aoi.bounds_32639;
      const E = Math.round(b[0] + fx * (b[2] - b[0]));
      const N = Math.round(b[3] - fy * (b[3] - b[1]));
      const c = $(`#${key}-coord`);
      if (c) c.textContent = `Şərq ${E.toLocaleString("az-AZ")}  Şimal ${N.toLocaleString("az-AZ")}`;
    });
    const stop = () => { st.drag = null; shell.classList.remove("drag"); };
    shell.addEventListener("pointerup", stop);
    shell.addEventListener("pointercancel", stop);
    shell.addEventListener("pointerleave", stop);
    shell.addEventListener("wheel", (e) => {
      e.preventDefault();
      st.s = Math.min(8, Math.max(0.6, st.s * (e.deltaY < 0 ? 1.15 : 0.87)));
      apply();
    }, { passive: false });

    $$(`[data-map="${key}"]`).forEach((b) => {
      b.onclick = () => {
        const a = b.dataset.act;
        if (a === "in") st.s = Math.min(8, st.s * 1.3);
        if (a === "out") st.s = Math.max(0.6, st.s / 1.3);
        if (a === "fit") fit();
        apply();
      };
    });
    st.fit = fit;
    st.apply = apply;
    fit();
  }

  function niceNum(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n >= 5 ? 5 : n >= 2 ? 2 : 1) * p;
  }

  function fitAll() { Object.values(MAPS).forEach((m) => m.fit && m.fit()); }

  /* ---------- qatlar ---------- */
  const LAYER_SRC = {
    strata: "data/map/strata.png",
    occ: "data/map/occurrence.png",
    shore: "data/strata_map_shorelines.png",
  };

  function bindLayers() {
    $$("[data-layer]").forEach((b) => {
      b.onclick = () => {
        const group = b.dataset.layer.startsWith("aoi-") ? "aoi" : "home";
        const key = b.dataset.layer.replace(/^aoi-/, "");
        $$(`[data-layer]`).forEach((x) => {
          const g = x.dataset.layer.startsWith("aoi-") ? "aoi" : "home";
          if (g === group) x.classList.toggle("on", x === b);
        });
        const img = $(`#${group}-img`);
        if (img) img.src = LAYER_SRC[key];
      };
    });
  }

  function renderLegends() {
    if (!P) return;
    const cls = P.stage_a.map(
      (c) => `<span><i class="sw" style="background:${c.colour}"></i>${c.code} ${className(c)}</span>`
    ).join("");
    const shore = `<span><i class="sw" style="background:#ff3d71;height:3px"></i>Landsat 8 2022</span>
      <span><i class="sw" style="background:#00e676;height:3px"></i>Sentinel-2 2022</span>`;
    const occ = `<span><i class="sw" style="background:linear-gradient(90deg,#0e2642,#6ec1ff)"></i>Su təkrarlanması 0 → 1</span>`;
    if ($("#home-legend")) $("#home-legend").innerHTML = cls + shore;
    if ($("#aoi-legend")) $("#aoi-legend").innerHTML = cls + occ + shore;
    if ($("#eco-legend")) $("#eco-legend").innerHTML = cls;
  }

  /* ---------- KPI ---------- */
  function renderKpis() {
    const ann = P.stage5.annual;
    const y2000 = ann.find((d) => d.year === 2000);
    const y2025 = ann.find((d) => d.year === 2025);
    const set = (id, v) => { const e = $(`#${id}`); if (e) e.innerHTML = v; };
    if (y2000) set("k-w2000", `${num(y2000.area_mean, 2)} <small>km²</small>`);
    if (y2025) set("k-w2025", `${num(y2025.area_mean, 2)} <small>km²</small>`);
    if (y2000 && y2025) {
      const d = y2025.area_mean - y2000.area_mean;
      set("k-delta", `${d > 0 ? "+" : "−"}${num(Math.abs(d), 1)} <small>km²</small>`);
      set("res-delta", `${d > 0 ? "+" : "−"}${num(Math.abs(d), 2)} km²`);
    }
    const s = P.shorelines.layers.reduce((a, l) => a + l.length_km, 0);
    set("k-shore", `${num(s, 2)} <small>km</small>`);
    const max = ann.reduce((a, b) => (b.area_mean > a.area_mean ? b : a));
    const min = ann.reduce((a, b) => (b.area_mean < a.area_mean ? b : a));
    set("w-max", `${num(max.area_mean, 1)} <small>km²</small>`);
    set("w-min", `${num(min.area_mean, 1)} <small>km²</small>`);
    set("w-max-y", `${max.year} · ${max.n} sensor-il`);
    set("w-min-y", `${min.year} · ${min.n} sensor-il`);
    const mean = ann.reduce((a, b) => a + b.area_mean, 0) / ann.length;
    set("w-mean", `${num(mean, 1)} <small>km²</small>`);
    set("res-max", `${num(max.area_mean, 2)} km²`);
    set("res-max-y", `${max.year}`);
    set("res-min", `${num(min.area_mean, 2)} km²`);
    set("res-min-y", `${min.year}`);
  }

  /* ---------- AOI ---------- */
  function renderAoi() {
    const b = P.aoi.bounds_32639;
    $("#aoi-area").textContent = `${num(P.aoi.area_km2, 2)} km²`;
    $("#aoi-x").textContent = `${Math.round(b[0]).toLocaleString("az-AZ")} – ${Math.round(b[2]).toLocaleString("az-AZ")} m`;
    $("#aoi-y").textContent = `${Math.round(b[1]).toLocaleString("az-AZ")} – ${Math.round(b[3]).toLocaleString("az-AZ")} m`;
  }

  /* ---------- sensor kartları ---------- */
  const SENSOR_META = {
    L5: { full: "Landsat 5 TM", res: "30 m", role: "Optik" },
    L7: { full: "Landsat 7 ETM+", res: "30 m", role: "Optik" },
    L8: { full: "Landsat 8 OLI", res: "30 m", role: "Optik" },
    L9: { full: "Landsat 9 OLI-2", res: "30 m", role: "Optik" },
    S2: { full: "Sentinel-2 MSI", res: "20 m", role: "Optik" },
  };

  function renderSensors() {
    const acc = P.stage5.accepted;
    const cards = P.coverage.sensors.map((s) => {
      const rows = acc.filter((r) => r.sensor === s);
      const ys = rows.map((r) => r.year).sort((a, b) => a - b);
      const scenes = Object.entries(P.coverage.grid)
        .filter(([k]) => k.startsWith(s + "|"))
        .reduce((a, [, g]) => a + (g.scenes || 0), 0);
      const meta = SENSOR_META[s] || { full: P.coverage.sensor_names[s], res: "—", role: "—" };
      return `<div class="card">
        <div class="row" style="justify-content:space-between;margin-bottom:6px">
          <b>${meta.full}</b>
          <span class="chip ${ys.length ? "ok" : "plan"}">${ys.length ? "Məlumat var" : "Məlumat yoxdur"}</span>
        </div>
        <table>
          <tr><td>Rol</td><td class="num">${meta.role} · ${meta.res}</td></tr>
          <tr><td>Qəbul edilmiş il</td><td class="num">${ys.length}</td></tr>
          <tr><td>İl aralığı</td><td class="num">${ys.length ? ys[0] + "–" + ys[ys.length - 1] : "—"}</td></tr>
          <tr><td>Arxivdə səhnə</td><td class="num">${scenes}</td></tr>
        </table>
      </div>`;
    }).join("");

    const sar = `<div class="card">
      <div class="row" style="justify-content:space-between;margin-bottom:6px">
        <b>Sentinel-1 SAR</b><span class="chip no">NO-GO</span></div>
      <table>
        <tr><td>Rol</td><td class="num">Radar · VV/VH</td></tr>
        <tr><td>Qəbul edilmiş il</td><td class="num">0</td></tr>
        <tr><td>İl aralığı</td><td class="num">—</td></tr>
        <tr><td>Arxivdə səhnə</td><td class="num">0</td></tr>
      </table>
    </div>`;
    $("#sensor-cards").innerHTML = cards + sar;
  }

  function renderCoverage() {
    const grid = P.coverage.grid;
    let h = "<tr><th>Sensor</th>" + YEARS.map((y) => `<th class="num">${String(y).slice(2)}</th>`).join("") + "</tr>";
    P.coverage.sensors.forEach((s) => {
      h += `<tr><td>${P.coverage.sensor_names[s]}</td>`;
      YEARS.forEach((y) => {
        const g = grid[`${s}|${y}`];
        if (!g) { h += `<td class="num" style="color:#2b3b4d">·</td>`; return; }
        const col = g.summer_lowcloud > 0 ? "color:#34d399" : "color:#f5b942";
        h += `<td class="num" style="${col}" title="${s} ${y}: ${g.scenes} səhnə, ${g.summer_lowcloud} buludsuz yay">${g.scenes}</td>`;
      });
      h += "</tr>";
    });
    $("#cov-table").innerHTML = h;
    $("#missing-years").innerHTML = `<p class="muted small" style="margin:0 0 8px">
      Qəbul edilmiş məhsulu olmayan illər: <b style="color:var(--amber)">${P.timeline.missing.join(", ")}</b></p>
      <p class="muted small" style="margin:0">24 ildə məlumat var; 2 il boşluq kimi saxlanılır və
      interpolyasiya edilmir.</p>`;
    $("#s1-note").textContent = P.sentinel1.note;
    $("#sar-note").textContent = P.sentinel1.note;
  }

  /* ---------- illik su qrafiki ---------- */
  function waterChart() {
    const A = P.stage5.annual;
    const byYear = new Map(A.map((d) => [d.year, d]));
    const W = 980, H = 330, L = 56, R = 16, T = 22, B = 38;
    const vals = A.flatMap((d) => [d.area_min, d.area_max]);
    const ymin = Math.min(...vals), ymax = Math.max(...vals);
    const pad = (ymax - ymin) * 0.08;
    const y0 = ymin - pad, y1 = ymax + pad;
    const sx = (y) => L + ((y - 2000) / 25) * (W - L - R);
    const sy = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);

    let g = "";
    for (let i = 0; i <= 4; i++) {
      const v = y0 + ((y1 - y0) * i) / 4;
      g += `<line class="grid-l" x1="${L}" y1="${sy(v)}" x2="${W - R}" y2="${sy(v)}"/>`;
      g += `<text x="${L - 8}" y="${sy(v) + 3}" text-anchor="end">${Math.round(v)}</text>`;
    }
    YEARS.forEach((y) => {
      if (y % 5 === 0) g += `<text x="${sx(y)}" y="${H - 14}" text-anchor="middle">${y}</text>`;
    });

    // fasiləsiz boşluq illərini bir zolaq kimi göstər
    const runs = [];
    P.timeline.missing.slice().sort((a, b) => a - b).forEach((y) => {
      const last = runs[runs.length - 1];
      if (last && y === last[1] + 1) last[1] = y;
      else runs.push([y, y]);
    });
    runs.forEach(([a, b]) => {
      const x0 = sx(a) - 12, x1 = sx(b) + 12;
      g += `<rect x="${x0}" y="${T}" width="${x1 - x0}" height="${H - T - B}" fill="#f87171" opacity="0.08"/>`;
      g += `<text x="${(x0 + x1) / 2}" y="${H - B - 8}" text-anchor="middle" fill="#e88f8f" font-size="9">məlumat yoxdur</text>`;
    });

    let seg = [];
    const flush = () => {
      if (seg.length > 1)
        g += `<path d="${seg.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ")}"
          fill="none" stroke="#22d3ee" stroke-width="2.2"/>`;
      seg = [];
    };
    YEARS.forEach((y) => {
      const d = byYear.get(y);
      if (!d) { flush(); return; }
      seg.push([sx(y), sy(d.area_mean)]);
    });
    flush();

    YEARS.forEach((y) => {
      const d = byYear.get(y);
      if (!d) return;
      const x = sx(y);
      g += `<line x1="${x}" y1="${sy(d.area_min)}" x2="${x}" y2="${sy(d.area_max)}" stroke="#2f7fa8" stroke-width="1.6"/>`;
      g += `<circle cx="${x}" cy="${sy(d.area_mean)}" r="3.6" fill="#22d3ee"><title>${y}: ${num(d.area_mean, 2)} km² (n=${d.n})</title></circle>`;
    });
    g += `<text x="${(W + L) / 2}" y="${H - 1}" text-anchor="middle" class="lbl">İl</text>`;
    g += `<text x="10" y="${T - 6}" class="lbl">km²</text>`;
    $("#water-chart").innerHTML =
      `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="İllik su sahəsi 2000–2025">
        <line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>
        <line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>${g}</svg>`;
  }

  /* ---------- il seçimi ---------- */
  const PLAYER = { timer: null };

  function renderSceneControls() {
    const acc = P.stage5.accepted;
    $("#sel-sensor").innerHTML = P.coverage.sensors
      .map((s) => `<option value="${s}">${P.coverage.sensor_names[s]}</option>`).join("");
    const fillYears = () => {
      // il yalnız o halda «məlumat yoxdur» sayılır ki, heç bir sensor üzrə məhsul olmasın
      const have = new Set(acc.map((r) => r.year));
      $("#sel-year").innerHTML = YEARS.map(
        (y) => `<option value="${y}">${y}${have.has(y) ? "" : " — məlumat yoxdur"}</option>`
      ).join("");
      const first = YEARS.find((y) => have.has(y));
      if (first) $("#sel-year").value = first;
      showScene();
    };
    $("#sel-sensor").onchange = () => { fillYears(); };
    $("#sel-year").onchange = () => { autoSensor(); syncPlayer(); showScene(); };

    const range = $("#pl-range");
    if (range) {
      range.oninput = () => {
        stopPlayer();
        $("#sel-year").value = range.value;
        autoSensor();
        showScene();
        syncPlayer();
      };
    }
    const prev = $("#pl-prev"), next = $("#pl-next"), play = $("#pl-play");
    if (prev) prev.onclick = () => { stopPlayer(); stepYear(-1); };
    if (next) next.onclick = () => { stopPlayer(); stepYear(1); };
    if (play) play.onclick = () => (PLAYER.timer ? stopPlayer() : startPlayer());

    fillYears();
    syncPlayer();
  }

  // cari ildə məlumatı olan sensora keç
  function autoSensor() {
    const y = +$("#sel-year").value;
    const cur = $("#sel-sensor").value;
    const ok = P.stage5.accepted.some((r) => r.sensor === cur && r.year === y);
    if (ok) return;
    const alt = P.coverage.sensors.find((s) => P.stage5.accepted.some((r) => r.sensor === s && r.year === y));
    if (alt) $("#sel-sensor").value = alt;
  }

  function stepYear(delta) {
    const cur = +$("#sel-year").value;
    const y = Math.min(2025, Math.max(2000, cur + delta));
    $("#sel-year").value = y;
    autoSensor();
    showScene();
    syncPlayer();
  }

  function syncPlayer() {
    const y = +$("#sel-year").value;
    const range = $("#pl-range");
    if (range) range.value = y;
    const lbl = $("#pl-year");
    if (lbl) lbl.textContent = y;
  }

  function startPlayer() {
    const btn = $("#pl-play");
    if (btn) { btn.textContent = "❚❚ Dayan"; btn.classList.add("on"); }
    PLAYER.timer = setInterval(() => {
      const y = +$("#sel-year").value;
      if (y >= 2025) { stopPlayer(); return; }
      stepYear(1);
    }, 900);
  }

  function stopPlayer() {
    if (PLAYER.timer) clearInterval(PLAYER.timer);
    PLAYER.timer = null;
    const btn = $("#pl-play");
    if (btn) { btn.textContent = "▶ Oynat"; btn.classList.remove("on"); }
  }

  function showScene() {
    const s = $("#sel-sensor").value;
    const y = +$("#sel-year").value;
    const r = P.stage5.accepted.find((x) => x.sensor === s && x.year === y);
    const empty = $("#scene-empty");
    const img = $("#preview");
    if (!r) {
      img.removeAttribute("src");
      img.style.display = "none";
      $("#scene-table").innerHTML = "";
      const chip = $("#qc-chip");
      chip.textContent = "Məlumat yoxdur";
      chip.className = "chip no";
      const alt = P.stage5.accepted.filter((x) => x.year === y).map((x) => P.coverage.sensor_names[x.sensor]);
      empty.innerHTML = alt.length
        ? `Seçilmiş sensor üzrə ${y}-ci ildə qəbul edilmiş səhnə yoxdur. Həmin il üzrə məlumat
           <b>${alt.join(", ")}</b> sensorunda mövcuddur — sensoru dəyişin.`
        : `${y}-ci il üzrə heç bir sensor üzrə qəbul edilmiş məhsul yoxdur. İl boşluq kimi göstərilir
           və interpolyasiya edilmir.`;
      empty.style.display = "block";
      return;
    }
    empty.style.display = "none";
    img.style.display = "block";
    const key = `${s}_${y}`;
    img.src = P.previews.includes(key) ? `data/previews/${key}.png` : "";
    const qc = { HIGH: "YÜKSƏK", MEDIUM: "ORTA", LOW: "AŞAĞI" }[r.confidence_level] || r.confidence_level;
    const chip = $("#qc-chip");
    chip.textContent = `Keyfiyyət: ${qc}`;
    chip.className = "chip " + (r.confidence_level === "HIGH" ? "ok" : r.confidence_level === "LOW" ? "no" : "warn");
    const rows = [
      ["Su sahəsi", `${num(r.water_area_km2, 2)} km²`],
      ["Etibarlı örtük", num(r.valid_coverage, 3)],
      ["Orta müşahidə sayı", num(r.mean_observations, 1)],
      ["Otsu həddi", num(r.otsu_threshold, 3)],
      ["Otsu ayrıcılığı", num(r.otsu_separability, 3)],
      ["Səhnələr", r.n_scenes],
    ];
    $("#scene-table").innerHTML =
      `<tr><th>Göstərici</th><th class="num">Dəyər</th></tr>` +
      rows.map(([a, b]) => `<tr><td>${a}</td><td class="num">${b}</td></tr>`).join("");
  }

  function renderCompare() {
    const acc = P.stage5.accepted;
    let h = `<tr><th>Sensor</th><th class="num">İl</th><th class="num">Səhnə</th><th>Status</th></tr>`;
    P.coverage.sensors.forEach((s) => {
      const rows = acc.filter((r) => r.sensor === s);
      h += `<tr><td>${P.coverage.sensor_names[s]}</td><td class="num">${rows.length}</td>
        <td class="num">${rows.reduce((a, r) => a + r.n_scenes, 0)}</td>
        <td>${rows.length ? '<span class="chip ok">Qəbul</span>' : '<span class="chip plan">—</span>'}</td></tr>`;
    });
    $("#cmp-table").innerHTML = h;

    const y25 = acc.filter((r) => r.year === 2025);
    const block = y25.length
      ? `<table>
          <tr><th>Sensor</th><th class="num">Su sahəsi</th><th class="num">Örtük</th><th class="num">Səhnə</th></tr>
          ${y25.map((r) => `<tr><td>${P.coverage.sensor_names[r.sensor]}</td>
            <td class="num">${num(r.water_area_km2, 2)} km²</td>
            <td class="num">${num(r.valid_coverage, 3)}</td>
            <td class="num">${r.n_scenes}</td></tr>`).join("")}
        </table>`
      : `<div class="note">2025-ci il üçün qəbul edilmiş məhsul yoxdur.</div>`;
    $("#cmp-2025").innerHTML = block;
    const rc = $("#res-cmp");
    if (rc) rc.innerHTML = block;
  }

  /* ---------- spektral indekslər ---------- */
  function renderIdx() {
    const items = [
      ["NDVI", "Bitki örtüyü", "plan", "Hesablanmayıb", "(NIR − Qırmızı) / (NIR + Qırmızı)"],
      ["MNDWI", "Su səthi", "ok", "Hesablanıb", "(Yaşıl − SWIR1) / (Yaşıl + SWIR1)"],
      ["NDMI", "Rütubət", "plan", "Hesablanmayıb", "(NIR − SWIR1) / (NIR + SWIR1)"],
      ["NDWI", "Su səthi (McFeeters)", "plan", "Hesablanmayıb", "(Yaşıl − NIR) / (Yaşıl + NIR)"],
      ["SAVI", "Torpaq düzəlişli bitki örtüyü", "plan", "Hesablanmayıb", "((NIR − Qırmızı) / (NIR + Qırmızı + L)) × (1 + L)"],
    ];
    $("#idx-cards").innerHTML = items.map(([code, name, st, label, formula]) => `
      <div class="card">
        <div class="row" style="justify-content:space-between;margin-bottom:8px">
          <b>${code}</b><span class="chip ${st}">${label}</span></div>
        <div class="small muted" style="margin-bottom:6px">${name}</div>
        <div class="small" style="color:var(--dim2);font-family:ui-monospace,monospace">${formula}</div>
      </div>`).join("");

    const have = new Set(P.stage5.accepted.map((r) => r.year));
    $("#idx-year").innerHTML = YEARS.map(
      (y) => `<option value="${y}">${y}${have.has(y) ? "" : " — məlumat yoxdur"}</option>`
    ).join("");
    const first = YEARS.find((y) => have.has(y));
    if (first) $("#idx-year").value = first;
    $("#idx-year").onchange = showIdx;
    showIdx();
  }

  function showIdx() {
    const y = +$("#idx-year").value;
    const r = P.stage5.accepted.find((x) => x.year === y);
    const img = $("#idx-preview");
    if (!r) {
      img.removeAttribute("src");
      img.style.display = "none";
      $("#idx-empty").style.display = "block";
      return;
    }
    $("#idx-empty").style.display = "none";
    img.style.display = "block";
    const key = `${r.sensor}_${y}`;
    img.src = P.previews.includes(key) ? `data/previews/${key}.png` : "";
  }

  /* ---------- sahil xətti ---------- */
  const MONTHS_AZ = {
    January: "yanvar", February: "fevral", March: "mart", April: "aprel",
    May: "may", June: "iyun", July: "iyul", August: "avqust",
    September: "sentyabr", October: "oktyabr", November: "noyabr", December: "dekabr",
  };

  function azWindow(w) {
    let out = w;
    Object.entries(MONTHS_AZ).forEach(([en, az]) => { out = out.replace(en, az); });
    return out;
  }

  function renderShore() {
    const S = P.shorelines;
    let h = `<tr><th>Qat</th><th class="num">Obyekt</th><th class="num">Uzunluq</th>
      <th class="num">AOI daxili</th><th class="num">Otsu</th><th class="num">Ayrıcılıq</th></tr>`;
    S.layers.forEach((l) => {
      h += `<tr><td><i class="sw" style="background:${l.colour};height:3px"></i> ${l.label}
          <span class="muted small">${l.resolution}</span></td>
        <td class="num">${l.features}</td><td class="num">${num(l.length_km, 2)} km</td>
        <td class="num">${num(l.inside_aoi_pct, 0)}%</td>
        <td class="num">${num(l.otsu, 3)}</td>
        <td class="num">${num(l.separability, 3)}</td></tr>`;
    });
    h += `<tr><td class="muted">Pəncərə</td><td colspan="5" class="num muted">${azWindow(S.window)}</td></tr>`;
    h += `<tr><td class="muted">CRS</td><td colspan="5" class="num muted">${S.crs} · ${S.aoi_crs_match ? "AOI ilə uyğundur" : "UYĞUNSUZDUR"}</td></tr>`;
    $("#shore-table").innerHTML = h;
    $("#shore-note").innerHTML =
      `<b>Validasiya olunmayıb.</b> Avtomatik MNDWI/Otsu çıxarışıdır; müstəqil istinad məlumatları ilə
       validasiya aparılmayıb. AOI kənarındakı kəsmə artefaktı 60 m buferlə çıxarılıb — buna görə AOI
       sərhədinə yaxın real sahil xəttinin bir hissəsi də itmiş ola bilər.
       <div class="muted small" style="margin-top:8px">Mənbə: ${S.source}</div>`;
  }

  /* ---------- səviyyə ---------- */
  function renderLevel() {
    const M = LV.months;
    const W = 980, H = 300, L = 58, R = 16, T = 16, B = 34;
    const vals = M.map((m) => m.level_m);
    const ymin = Math.min(...vals), ymax = Math.max(...vals);
    const pad = (ymax - ymin) * 0.1;
    const y0 = ymin - pad, y1 = ymax + pad;
    const sx = (i) => L + (i / (M.length - 1)) * (W - L - R);
    const sy = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);

    let g = "";
    for (let i = 0; i <= 4; i++) {
      const v = y0 + ((y1 - y0) * i) / 4;
      g += `<line class="grid-l" x1="${L}" y1="${sy(v)}" x2="${W - R}" y2="${sy(v)}"/>`;
      g += `<text x="${L - 8}" y="${sy(v) + 3}" text-anchor="end">${num(v, 2)}</text>`;
    }
    M.forEach((m, i) => {
      if (m.month === 1 && m.year % 5 === 0)
        g += `<text x="${sx(i)}" y="${H - 12}" text-anchor="middle">${m.year}</text>`;
    });
    g += `<path d="${M.map((m, i) => (i ? "L" : "M") + sx(i) + " " + sy(m.level_m)).join(" ")}"
      fill="none" stroke="#22d3ee" stroke-width="1.6"/>`;
    g += `<text x="10" y="${T - 5}" class="lbl">m</text>`;
    $("#level-chart").innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img"
      aria-label="Aylıq səviyyə 2000–2025">
      <line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>
      <line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>${g}</svg>`;

    const byYear = new Map();
    M.forEach((m) => {
      if (!byYear.has(m.year)) byYear.set(m.year, []);
      byYear.get(m.year).push(m.level_m);
    });
    const ann = [...byYear.entries()]
      .map(([y, a]) => ({ y, v: a.reduce((x, z) => x + z, 0) / a.length }))
      .sort((a, b) => a.y - b.y);
    const W2 = 460, H2 = 250, L2 = 46, R2 = 10, T2 = 12, B2 = 30;
    const v2 = ann.map((d) => d.v);
    const lo = Math.min(...v2), hi = Math.max(...v2);
    const p2 = (hi - lo) * 0.15;
    const q0 = lo - p2, q1 = hi + p2;
    const bx = (i) => L2 + (i + 0.15) * ((W2 - L2 - R2) / ann.length);
    const bw = ((W2 - L2 - R2) / ann.length) * 0.7;
    const by = (v) => H2 - B2 - ((v - q0) / (q1 - q0)) * (H2 - T2 - B2);
    let g2 = "";
    for (let i = 0; i <= 3; i++) {
      const v = q0 + ((q1 - q0) * i) / 3;
      g2 += `<line class="grid-l" x1="${L2}" y1="${by(v)}" x2="${W2 - R2}" y2="${by(v)}"/>`;
      g2 += `<text x="${L2 - 6}" y="${by(v) + 3}" text-anchor="end">${num(v, 1)}</text>`;
    }
    ann.forEach((d, i) => {
      g2 += `<rect x="${bx(i)}" y="${by(d.v)}" width="${bw}" height="${H2 - B2 - by(d.v)}"
        fill="#22d3ee" opacity="0.55" rx="2"><title>${d.y}: ${num(d.v, 3)} m</title></rect>`;
      if (d.y % 5 === 0)
        g2 += `<text x="${bx(i) + bw / 2}" y="${H2 - 10}" text-anchor="middle">${d.y}</text>`;
    });
    $("#level-annual").innerHTML = `<svg class="chart" viewBox="0 0 ${W2} ${H2}"
      role="img" aria-label="İllik orta səviyyə">
      <line class="axis" x1="${L2}" y1="${H2 - B2}" x2="${W2 - R2}" y2="${H2 - B2}"/>${g2}</svg>`;

    const hiM = M.reduce((a, b) => (b.level_m > a.level_m ? b : a));
    const loM = M.reduce((a, b) => (b.level_m < a.level_m ? b : a));
    $("#l-max").innerHTML = `${num(hiM.level_m, 2)} <small>m</small>`;
    $("#l-max-m").textContent = `${hiM.year}-${String(hiM.month).padStart(2, "0")}`;
    $("#l-min").innerHTML = `${num(loM.level_m, 2)} <small>m</small>`;
    $("#l-min-m").textContent = `${loM.year}-${String(loM.month).padStart(2, "0")}`;
    const d = M[M.length - 1].level_m - M[0].level_m;
    $("#l-delta").innerHTML = `${d > 0 ? "+" : "−"}${num(Math.abs(d), 2)} <small>m</small>`;

    scatter();
  }

  function scatter() {
    const pts = P.geoai.points;
    const W = 460, H = 250, L = 52, R = 14, T = 14, B = 40;
    const xs = pts.map((p) => p.level), ys = pts.map((p) => p.area);
    const x0 = Math.min(...xs), x1 = Math.max(...xs);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    const px = (v) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R);
    const py = (v) => H - B - ((v - y0) / (y1 - y0 || 1)) * (H - T - B);
    let g = "";
    for (let i = 0; i <= 3; i++) {
      const v = y0 + ((y1 - y0) * i) / 3;
      g += `<line class="grid-l" x1="${L}" y1="${py(v)}" x2="${W - R}" y2="${py(v)}"/>`;
      g += `<text x="${L - 6}" y="${py(v) + 3}" text-anchor="end">${Math.round(v)}</text>`;
    }
    for (let i = 0; i <= 3; i++) {
      const v = x0 + ((x1 - x0) * i) / 3;
      g += `<text x="${px(v)}" y="${H - 22}" text-anchor="middle">${num(v, 1)}</text>`;
    }
    g += pts.map((p) => `<circle cx="${px(p.level)}" cy="${py(p.area)}" r="3.4" fill="#f5b942" opacity="0.85">
      <title>${p.year} ${p.sensor}: səviyyə ${num(p.level, 3)} m, ${num(p.area, 1)} km²</title></circle>`).join("");
    g += `<text x="${(W + L) / 2}" y="${H - 4}" text-anchor="middle" class="lbl">Xəzər səviyyəsi (m)</text>`;
    g += `<text x="8" y="${T - 4}" class="lbl">km²</text>`;
    $("#level-scatter").innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img"
      aria-label="Səviyyə–sahə əlaqəsi">
      <line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>
      <line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>${g}</svg>`;
    const s = P.geoai.documented_slope;
    $("#level-note").textContent =
      `n = ${P.geoai.n} sensor-il · sənədləşdirilmiş meyl ≈${s.value_km2_per_m} km² su səviyyəsinin ` +
      `hər metri üçün (${s.detail}); mənbə: ${s.source}. Yalnız kəşfiyyat xarakterli assosiasiya — ` +
      `model qurulmamışdır.`;
  }

  /* ---------- çoxillik səviyyə sırası (1922–2025) ---------- */
  function renderLevelHistory() {
    if (!HIST || !$("#hist-chart")) return;
    const S = HIST.series;
    const W = 980, H = 260, L = 58, R = 16, T = 14, B = 30;
    const vals = S.map((d) => d.level_bs);
    const ymin = Math.min(...vals), ymax = Math.max(...vals);
    const pad = (ymax - ymin) * 0.08;
    const y0 = ymin - pad, y1 = ymax + pad;
    const x0 = S[0].year, x1 = S[S.length - 1].year;
    const sx = (yr) => L + ((yr - x0) / (x1 - x0)) * (W - L - R);
    const sy = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);

    let g = "";
    for (let i = 0; i <= 4; i++) {
      const v = y0 + ((y1 - y0) * i) / 4;
      g += `<line class="grid-l" x1="${L}" y1="${sy(v)}" x2="${W - R}" y2="${sy(v)}"/>`;
      g += `<text x="${L - 8}" y="${sy(v) + 3}" text-anchor="end">${num(v, 1)}</text>`;
    }
    for (let yr = 1930; yr <= 2020; yr += 10)
      g += `<text x="${sx(yr)}" y="${H - 10}" text-anchor="middle">${yr}</text>`;

    let d = "", open = false, prev = null;
    S.forEach((p) => {
      if (prev !== null && p.year - prev > 1) { open = false; }
      d += (open ? "L" : "M") + sx(p.year).toFixed(1) + " " + sy(p.level_bs).toFixed(1);
      open = true;
      prev = p.year;
    });
    g += `<path d="${d}" fill="none" stroke="#22d3ee" stroke-width="1.7"/>`;
    HIST.missing_years.forEach((y) => {
      g += `<line x1="${sx(y - 0.5)}" y1="${T}" x2="${sx(y - 0.5)}" y2="${H - B}"
        stroke="#f5b942" stroke-dasharray="3 4" opacity=".45"/>`;
    });
    g += `<text x="${L + 4}" y="${T + 10}" class="lbl">m BS</text>`;
    $("#hist-chart").innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img"
      aria-label="Xəzər səviyyəsi 1922–2025">
      <line class="axis" x1="${L}" y1="${H - B}" x2="${W - R}" y2="${H - B}"/>
      <line class="axis" x1="${L}" y1="${T}" x2="${L}" y2="${H - B}"/>${g}</svg>`;

    const hi = S.reduce((a, b) => (b.level_bs > a.level_bs ? b : a));
    const lo = S.reduce((a, b) => (b.level_bs < a.level_bs ? b : a));
    const first = S[0], last = S[S.length - 1];
    const delta = last.level_bs - first.level_bs;
    $("#hist-kpi").innerHTML = `
      <div class="kpi" style="flex:1"><div class="lbl">Ən yüksək illik səviyyə</div>
        <div class="val">${num(hi.level_bs, 2)} <small>m</small></div>
        <div class="hint">${hi.year}</div></div>
      <div class="kpi" style="flex:1"><div class="lbl">Ən aşağı illik səviyyə</div>
        <div class="val">${num(lo.level_bs, 2)} <small>m</small></div>
        <div class="hint">${lo.year}</div></div>
      <div class="kpi" style="flex:1"><div class="lbl">1922 → 2025 dəyişmə</div>
        <div class="val">${delta > 0 ? "+" : "−"}${num(Math.abs(delta), 2)} <small>m</small></div>
        <div class="hint">${HIST.n_records} qeyd · ${HIST.missing_years.length} il boş</div></div>`;

    let h = `<tr><th>İl</th><th class="num">Səviyyə, m BS</th><th class="num">Dəyişmə</th></tr>`;
    let prevV = null;
    S.forEach((p) => {
      const dd = prevV === null ? null : p.level_bs - prevV;
      h += `<tr><td>${p.year}</td><td class="num">${num(p.level_bs, 2)}</td>
        <td class="num muted">${dd === null ? "—" : (dd > 0 ? "+" : "−") + num(Math.abs(dd), 2)}</td></tr>`;
      prevV = p.level_bs;
    });
    $("#hist-table").innerHTML = h;
  }

  /* ---------- ekologiya ---------- */
  function renderEco() {
    let h = `<tr><th>Sinif</th><th>Qayda</th><th class="num">km²</th><th class="num">% AOI</th></tr>`;
    P.stage_a.forEach((c) => {
      h += `<tr><td><i class="sw" style="background:${c.colour}"></i> ${c.code} ${className(c)}</td>
        <td class="muted">${c.rule}</td><td class="num">${num(c.area_km2, 2)}</td>
        <td class="num">${num(c.pct, 2)}</td></tr>`;
    });
    $("#eco-classes").innerHTML = h;
  }

  function renderGeoAI() {
    $("#geoai-blocked").innerHTML = P.geoai.blocked.map((b) => `<li>${b}</li>`).join("");
  }

  /* ---------- başlat ---------- */
  async function boot() {
    buildNav();
    const [p, lv, hist] = await Promise.all([
      fetch("data/demo_payload.json?v=3").then((r) => r.json()),
      fetch("data/level_series.json?v=3").then((r) => r.json()),
      fetch("data/caspian_level_history.json?v=1").then((r) => r.json()),
    ]);
    P = p;
    LV = lv;
    HIST = hist;

    renderKpis();
    renderAoi();
    renderSensors();
    renderCoverage();
    waterChart();
    renderSceneControls();
    renderCompare();
    renderIdx();
    renderShore();
    renderLevel();
    renderLevelHistory();
    renderEco();
    renderGeoAI();
    renderLegends();
    bindLayers();

    ["home", "aoi", "shore"].forEach(initMap);
    const start = (location.hash || "").replace("#", "");
    show(NAV.some(([id]) => id === start) ? start : NAV[0][0]);
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
