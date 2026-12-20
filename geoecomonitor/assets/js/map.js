import { DISTRICTS, STUDY_AREA, LAYER_BOUNDS, severityIndex, mainProblem, degradedShare } from './data.js';
import { voronoiCells } from './util.js';

export const districtGeometry = (() => {
  const sites = DISTRICTS.map((d) => ({ lon: d.lon, lat: d.lat }));
  const cells = voronoiCells(sites, STUDY_AREA);
  return new Map(DISTRICTS.map((d, i) => [d.id, cells[i].map(([lon, lat]) => [lat, lon])]));
})();

export function createMap(el, handlers = {}) {
  const map = L.map(el, {
    zoomControl: true,
    attributionControl: true,
    minZoom: 8,
    maxZoom: 14,
    zoomSnap: 0.25,
  });

  map.fitBounds(LAYER_BOUNDS, { padding: [16, 16] });

  map.createPane('raster');
  map.getPane('raster').style.zIndex = 250;
  map.getPane('raster').style.pointerEvents = 'none';

  const dark = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    { attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors', maxZoom: 16 },
  );
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  });
  dark.addTo(map);

  const overlay = L.imageOverlay(
    'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
    LAYER_BOUNDS,
    {
      opacity: 0.78,
      pane: 'raster',
      className: 'raster-layer',
      interactive: false,
    },
  ).addTo(map);

  const districtLayer = L.layerGroup().addTo(map);
  const polygons = new Map();

  DISTRICTS.forEach((d) => {
    const geom = districtGeometry.get(d.id);
    const poly = L.polygon(geom, {
      color: 'rgba(226,238,250,0.34)',
      weight: 1,
      fillColor: '#ffffff',
      fillOpacity: 0,
      dashArray: '3 3',
    });
    poly.bindTooltip(
      `<b>${d.name}</b><br><span style="opacity:.7">${d.region} · ${d.area} km²</span>`,
      { sticky: true, direction: 'top', className: 'district-tip' },
    );
    poly.on('mouseover', () => poly.setStyle({ fillOpacity: 0.06, color: 'rgba(53,214,164,0.8)' }));
    poly.on('mouseout', () => poly.setStyle({ fillOpacity: 0, color: 'rgba(226,238,250,0.34)' }));
    poly.on('click', () => {
      polygons.forEach((p) => p.setStyle({ color: 'rgba(226,238,250,0.34)', weight: 1 }));
      poly.setStyle({ color: '#35d6a4', weight: 2 });
      handlers.onDistrict?.(d);
    });
    poly.addTo(districtLayer);
    polygons.set(d.id, poly);
  });

  // study-area outline
  L.polygon(STUDY_AREA.map(([lon, lat]) => [lat, lon]), {
    color: 'rgba(90,169,255,0.75)',
    weight: 1.6,
    fill: false,
    dashArray: '6 5',
    interactive: false,
  }).addTo(map);

  L.control.layers({ 'Tünd xəritə': dark, 'OpenStreetMap': osm }, { 'Rayon sərhədləri': districtLayer }, {
    position: 'bottomright',
    collapsed: true,
  }).addTo(map);

  return {
    map,
    overlay,
    districtLayer,
    polygons,
    setImage(url) {
      overlay.setUrl(url);
    },
    setOpacity(v) {
      overlay.setOpacity(v);
    },
    toggleDistricts(show) {
      if (show) districtLayer.addTo(map);
      else map.removeLayer(districtLayer);
    },
    resetView() {
      map.fitBounds(LAYER_BOUNDS, { padding: [16, 16] });
    },
    focusDistrict(d) {
      const poly = polygons.get(d.id);
      if (poly) {
        map.fitBounds(poly.getBounds(), { padding: [40, 40], maxZoom: 11.5 });
        polygons.forEach((p) => p.setStyle({ color: 'rgba(226,238,250,0.34)', weight: 1 }));
        poly.setStyle({ color: '#35d6a4', weight: 2 });
      }
    },
    invalidate() {
      map.invalidateSize();
    },
  };
}

export function districtFacts(d) {
  return [
    ['Sahə', `${d.area} km²`],
    ['Orta hündürlük', `${d.elev} m`],
    ['NDVI 1990', d.ndvi0.toFixed(2).replace('.', ',')],
    ['NDVI 2026', d.ndvi1.toFixed(2).replace('.', ',')],
    ['Deqradasiya indeksi', severityIndex(d).toFixed(0)],
    ['Deqradasiyaya məruz', `${degradedShare(d).toFixed(0)}%`],
    ['Aparıcı problem', mainProblem(d) === 'erosion' ? 'Eroziya' : mainProblem(d) === 'salinity' ? 'Şorlaşma' : mainProblem(d) === 'contamination' ? 'Çirklənmə' : 'Texnogen pozulma'],
    ['Yararlılıq indeksi', `${d.suitability}/100`],
  ];
}
