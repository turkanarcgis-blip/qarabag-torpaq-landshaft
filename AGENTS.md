# AGENTS.md

## Repo purpose
Static MVP site for "Layihə 1" — soil-landscape assessment of the Qarabağ and
Şərqi Zəngəzur economic regions. No build step; files are served as-is.

## Structure
- `index.html` — all five sections (about, work packages, map, indices, results) live here.
- `css/style.css` — dark GIS theme, responsive breakpoints at 1100px and 780px.
- `js/data.js` — demo dataset: 12 districts, degradation/slope/NDVI classes, index helpers.
- `js/app.js` — tab routing, Leaflet map layers, index charts and tables.
- `vendor/leaflet/` — local Leaflet 1.x; keep local so the site has no CDN dependency.

## Conventions
- UI language is Azerbaijani; use `İ`/`ı` correctly and decimal comma in displayed numbers.
- All figures are synthetic demo values. Keep the "demo məlumat" disclaimers if data changes.
- Map basemap: Esri Dark Gray Canvas tiles (network required for tiles only).

## Local check
```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Deploy
GitHub Pages serves `main` at the repository root; pushing to `main` republishes the site
(https://turkanarcgis-blip.github.io/qarabag-torpaq-landshaft/).
