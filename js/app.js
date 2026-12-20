(() => {
  "use strict";

  const districts = window.DISTRICTS;
  const nf = (value, digits = 0) =>
    Number(value)
      .toLocaleString("az-AZ", { minimumFractionDigits: digits, maximumFractionDigits: digits })
      .replace(/,/g, " ");

  let map = null;
  const state = { layer: "degradation", selected: null, shapes: new Map(), group: null };

  const sumArea = districts.reduce((total, d) => total + d.area, 0);
  const meanDeg = districts.reduce((total, d) => total + d.degradation, 0) / districts.length;

  /* ---------------- tabs ---------------- */

  const tabs = [...document.querySelectorAll(".tab")];
  const views = [...document.querySelectorAll(".view")];

  function show(viewId) {
    views.forEach((v) => v.classList.toggle("active", v.id === `view-${viewId}`));
    tabs.forEach((t) => {
      const on = t.dataset.view === viewId;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    document.querySelector(".main").scrollTop = 0;
    if (viewId === "map") {
      initMap();
      requestAnimationFrame(() => map && map.invalidateSize());
    }
    history.replaceState(null, "", `#${viewId}`);
  }

  /* ---------------- map ---------------- */

  const LAYERS = {
    degradation: {
      label: "Deqradasiya",
      hint: "%",
      classes: window.DEGRADATION_CLASSES,
      value: (d) => d.degradation,
      format: (v) => `${nf(v)}%`,
      title: "Torpaqların deqradasiya dərəcəsi",
    },
    slope: {
      label: "Meyillilik",
      hint: "%",
      classes: window.SLOPE_CLASSES,
      value: (d) => d.slope,
      format: (v) => `${nf(v)}%`,
      title: "Yamacların meyilliliyi",
    },
    vegetation: {
      label: "Bitki örtüyü (NDVI)",
      hint: "2026",
      classes: window.VEGETATION_CLASSES,
      value: (d) => d.ndvi2026,
      format: (v) => v.toFixed(2).replace(".", ","),
      title: "Bitki örtüyünün sıxlığı, NDVI 2026",
    },
  };

  function circleRadius(area) {
    return 6500 + Math.sqrt(area) * 420;
  }

  function initMap() {
    if (map) return;

    map = L.map("map", {
      zoomControl: false,
      minZoom: 7,
      maxZoom: 12,
      attributionControl: true,
    }).setView([39.7, 46.85], 8);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
      { attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ", maxZoom: 16 }
    ).addTo(map);

    L.control.zoom({ position: "bottomleft" }).addTo(map);
    L.control.scale({ position: "bottomleft", imperial: false, maxWidth: 110 }).addTo(map);

    state.group = L.layerGroup().addTo(map);
    drawShapes();
    renderLayerList();
    renderLegend();
    renderKpis();
    renderRank();
  }

  function drawShapes() {
    const group = state.group;
    group.clearLayers();
    state.shapes.clear();

    const layer = LAYERS[state.layer];

    districts.forEach((d) => {
      const value = layer.value(d);
      const cls = window.classFor(value, layer.classes);
      const shape = L.circle([d.lat, d.lng], {
        radius: circleRadius(d.area),
        color: cls.color,
        weight: 1,
        opacity: 0.85,
        fillColor: cls.color,
        fillOpacity: state.selected === d.id ? 0.55 : 0.28,
      })
        .addTo(group)
        .bindTooltip(
          `<b>${d.name}</b><br>${layer.label}: ${layer.format(value)}`,
          { className: "district-tip", direction: "top", offset: [0, -4], sticky: true }
        );

      shape.on("click", () => selectDistrict(d.id));
      shape.on("mouseover", () => shape.setStyle({ fillOpacity: 0.5, weight: 1.6 }));
      shape.on("mouseout", () =>
        shape.setStyle({ fillOpacity: state.selected === d.id ? 0.55 : 0.28, weight: 1 })
      );

      state.shapes.set(d.id, shape);
    });
  }

  function renderLayerList() {
    const host = document.getElementById("layerList");
    host.innerHTML = "";
    Object.entries(LAYERS).forEach(([key, layer]) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `layer-btn${state.layer === key ? " active" : ""}`;
      btn.innerHTML = `<span>${layer.label}</span><span class="mono">${layer.hint}</span>`;
      btn.addEventListener("click", () => {
        state.layer = key;
        renderLayerList();
        renderLegend();
        drawShapes();
      });
      host.appendChild(btn);
    });
  }

  function renderLegend() {
    const host = document.getElementById("legend");
    const layer = LAYERS[state.layer];
    host.innerHTML = "";

    let prev = null;
    layer.classes.forEach((cls) => {
      const row = document.createElement("div");
      row.className = "legend-row";
      const range = prev === null ? `≤ ${cls.max}` : `${prev}–${cls.max}`;
      row.innerHTML = `<i style="background:${cls.color}"></i><span>${cls.label}</span><span class="mono">${range}</span>`;
      host.appendChild(row);
      prev = cls.max;
    });
  }

  function renderKpis() {
    const high = districts.filter((d) => d.degradation > 46).length;
    document.getElementById("kpiArea").textContent = nf(sumArea);
    document.getElementById("kpiDeg").textContent = `${nf(meanDeg, 1)}%`;
    document.getElementById("kpiHigh").textContent = `${nf((high / districts.length) * 100)}%`;
  }

  function renderRank() {
    const host = document.getElementById("rankList");
    host.innerHTML = "";
    [...districts]
      .sort((a, b) => b.degradation - a.degradation)
      .slice(0, 5)
      .forEach((d) => {
        const cls = window.classFor(d.degradation, window.DEGRADATION_CLASSES);
        const row = document.createElement("button");
        row.type = "button";
        row.className = "rank-row";
        row.style.cssText = "background:none;border:0;padding:0;cursor:pointer;text-align:left;width:100%";
        row.innerHTML = `
          <span class="rank-name">${d.name}</span>
          <span class="rank-val">${nf(d.degradation)}%</span>
          <span class="rank-bar"><i style="width:${d.degradation}%;background:${cls.color}"></i></span>`;
        row.addEventListener("click", () => selectDistrict(d.id, true));
        host.appendChild(row);
      });
  }

  function selectDistrict(id, fly) {
    state.selected = id;
    const d = districts.find((item) => item.id === id);
    if (!d) return;

    if (fly && map) map.flyTo([d.lat, d.lng], 9, { duration: 0.6 });
    drawShapes();
    if (state.shapes.get(id)) state.shapes.get(id).bringToFront();

    const cls = window.classFor(d.degradation, window.DEGRADATION_CLASSES);
    const delta = d.ndvi2026 - d.ndvi1990;
    document.getElementById("districtDetail").innerHTML = `
      <div class="detail-title">${d.name}</div>
      <div class="detail-sub">${nf(d.area)} km² · demo göstərici</div>
      <div class="detail-rows">
        <div class="detail-row"><span>Deqradasiya</span><b>${nf(d.degradation)}%</b></div>
        <div class="detail-row"><span>Sinif</span><b class="detail-class"><i style="background:${cls.color}"></i>${cls.label}</b></div>
        <div class="detail-row"><span>Meyillilik</span><b>${nf(d.slope)}%</b></div>
        <div class="detail-row"><span>NDVI 1990</span><b>${d.ndvi1990.toFixed(2).replace(".", ",")}</b></div>
        <div class="detail-row"><span>NDVI 2026</span><b>${d.ndvi2026.toFixed(2).replace(".", ",")}</b></div>
        <div class="detail-row"><span>ΔNDVI</span><b>${delta.toFixed(2).replace(".", ",")}</b></div>
        <div class="detail-row"><span>Əsas amil</span><b style="text-align:right;max-width:140px">${d.driver}</b></div>
      </div>`;
  }

  /* ---------------- indices ---------------- */

  const indexKeys = Object.keys(window.INDICES);
  let activeIndex = "ndvi";

  function renderIndexChips() {
    const host = document.getElementById("indexChips");
    host.innerHTML = "";
    indexKeys.forEach((key) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `chip${activeIndex === key ? " active" : ""}`;
      btn.textContent = window.INDICES[key].label;
      btn.setAttribute("aria-pressed", String(activeIndex === key));
      btn.addEventListener("click", () => {
        activeIndex = key;
        renderIndexChips();
        renderIndex();
      });
      host.appendChild(btn);
    });
  }

  function renderIndex() {
    const meta = window.INDICES[activeIndex];
    const digits = meta.digits;
    const fmt = (v) => v.toFixed(digits).replace(".", ",");

    document.getElementById("indexTitle").textContent = meta.label;
    document.getElementById("indexRange").textContent = `${fmt(meta.min)}–${fmt(meta.max)}`;
    document.getElementById("indexNote").innerHTML = `<b>${meta.full}</b> · <span class="mono">${meta.formula}</span><br>${meta.note}`;

    const span = meta.max - meta.min;
    const toPct = (v) => Math.max(2, Math.min(100, ((v - meta.min) / span) * 100));

    const bars = document.getElementById("barList");
    bars.innerHTML = "";

    const rows = [...districts].sort((a, b) => b.ndvi2026 - a.ndvi2026);
    rows.forEach((d) => {
      const v90 = window.indexValue(d, activeIndex, 1990);
      const v26 = window.indexValue(d, activeIndex, 2026);
      const delta = v26 - v90;
      const severity = activeIndex === "ndvi" || activeIndex === "savi" ? (v26 < 0.45 ? "critical" : v26 < 0.55 ? "low" : "") : "";
      const row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = `
        <span class="bar-name">${d.name}</span>
        <span class="bar-track">
          <span class="bar bar--1990" style="width:${toPct(v90)}%"></span>
          <span class="bar bar--2026 ${severity}" style="width:${toPct(v26)}%"></span>
        </span>
        <span class="bar-delta neg">${delta.toFixed(digits).replace(".", ",")}</span>`;
      bars.appendChild(row);
    });

    const tbody = document.querySelector("#indexTable tbody");
    tbody.innerHTML = "";
    [...districts]
      .sort((a, b) => a.name.localeCompare(b.name, "az"))
      .forEach((d) => {
        const v90 = window.indexValue(d, activeIndex, 1990);
        const v26 = window.indexValue(d, activeIndex, 2026);
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${d.name}</td>
          <td class="num">${fmt(v90)}</td>
          <td class="num">${fmt(v26)}</td>
          <td class="num neg">${(v26 - v90).toFixed(digits).replace(".", ",")}</td>`;
        tbody.appendChild(tr);
      });

    const mean = (year) =>
      districts.reduce((sum, d) => sum + window.indexValue(d, activeIndex, year), 0) / districts.length;
    const m90 = mean(1990);
    const m26 = mean(2026);

    document.getElementById("indexFootnote").textContent =
      `Region üzrə orta: 1990 — ${fmt(m90)}, 2026 — ${fmt(m26)} ` +
      `(${((m26 - m90) / Math.abs(m90) * 100).toFixed(1).replace(".", ",")}%). ` +
      "Göstəricilər sintetik demo modeli əsasında hesablanmışdır.";
  }

  document.getElementById("btnReset").addEventListener("click", () => {
    if (map) map.flyTo([39.7, 46.85], 8, { duration: 0.6 });
  });

  renderIndexChips();
  renderIndex();

  tabs.forEach((tab) => tab.addEventListener("click", () => show(tab.dataset.view)));
  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (views.some((v) => v.id === `view-${id}`)) show(id);
  });
  document.querySelectorAll("[data-goto]").forEach((btn) =>
    btn.addEventListener("click", () => show(btn.dataset.goto))
  );

  const initial = (location.hash || "#about").slice(1);
  show(views.some((v) => v.id === `view-${initial}`) ? initial : "about");
})();
