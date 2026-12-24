/**
 * Demo data layer.
 * District geometry is approximate (Voronoi cells clipped to the study-area outline),
 * and all thematic indicators are synthetic values generated for MVP demonstration.
 */

export const STUDY_AREA = [
  [46.10, 40.44], [46.60, 40.55], [47.14, 40.53], [47.52, 40.42],
  [47.70, 40.14], [47.66, 39.86], [47.42, 39.66], [47.22, 39.45],
  [46.96, 39.14], [46.62, 38.94], [46.30, 39.18], [46.06, 39.54],
  [45.94, 39.86], [46.02, 40.16],
];

export const BBOX = { west: 45.9, south: 38.9, east: 47.72, north: 40.58 };

export const LAYER_BOUNDS = [[BBOX.south, BBOX.west], [BBOX.north, BBOX.east]];

export const DISTRICTS = [
  { id: 'agdam', name: 'Ağdam', region: 'Qarabağ', lon: 46.93, lat: 39.99, area: 1154, elev: 350,
    ndvi0: 0.68, ndvi1: 0.49, deg: [14, 30, 34, 18, 4], erosion: 34, salinity: 22, contamination: 12, technogenic: 22,
    suitability: 62, soil: 'Boz-qəhvəyi torpaqlar' },
  { id: 'agcabedi', name: 'Ağcabədi', region: 'Qarabağ', lon: 47.46, lat: 40.05, area: 1570, elev: 60,
    ndvi0: 0.62, ndvi1: 0.47, deg: [22, 34, 28, 13, 3], erosion: 12, salinity: 30, contamination: 8, technogenic: 6,
    suitability: 80, soil: 'Çəmən-çöl və boz torpaqlar' },
  { id: 'berde', name: 'Bərdə', region: 'Qarabağ', lon: 47.13, lat: 40.37, area: 957, elev: 80,
    ndvi0: 0.66, ndvi1: 0.52, deg: [30, 36, 24, 9, 1], erosion: 14, salinity: 24, contamination: 7, technogenic: 5,
    suitability: 82, soil: 'Çəmən-çöl torpaqlar' },
  { id: 'fuzuli', name: 'Füzuli', region: 'Qarabağ', lon: 47.15, lat: 39.60, area: 1390, elev: 450,
    ndvi0: 0.64, ndvi1: 0.44, deg: [16, 28, 32, 19, 5], erosion: 30, salinity: 26, contamination: 10, technogenic: 18,
    suitability: 58, soil: 'Boz-qəhvəyi və şorakət torpaqlar' },
  { id: 'xocali', name: 'Xocalı', region: 'Qarabağ', lon: 46.79, lat: 39.91, area: 940, elev: 800,
    ndvi0: 0.72, ndvi1: 0.55, deg: [18, 26, 32, 19, 5], erosion: 38, salinity: 8, contamination: 9, technogenic: 20,
    suitability: 54, soil: 'Qəhvəyi dağ-meşə torpaqlar' },
  { id: 'xocavend', name: 'Xocavənd', region: 'Qarabağ', lon: 47.11, lat: 39.79, area: 1458, elev: 700,
    ndvi0: 0.74, ndvi1: 0.57, deg: [20, 30, 30, 16, 4], erosion: 33, salinity: 7, contamination: 9, technogenic: 17,
    suitability: 56, soil: 'Qəhvəyi dağ-meşə torpaqlar' },
  { id: 'susa', name: 'Şuşa', region: 'Qarabağ', lon: 46.75, lat: 39.76, area: 290, elev: 1400,
    ndvi0: 0.70, ndvi1: 0.58, deg: [22, 30, 29, 15, 4], erosion: 42, salinity: 3, contamination: 6, technogenic: 14,
    suitability: 38, soil: 'Dağ-çəmən və qəhvəyi dağ-meşə torpaqlar' },
  { id: 'terter', name: 'Tərtər', region: 'Qarabağ', lon: 46.93, lat: 40.34, area: 957, elev: 250,
    ndvi0: 0.65, ndvi1: 0.51, deg: [24, 33, 28, 12, 3], erosion: 20, salinity: 22, contamination: 7, technogenic: 9,
    suitability: 74, soil: 'Çəmən-çöl və boz-qəhvəyi torpaqlar' },
  { id: 'xankendi', name: 'Xankəndi', region: 'Qarabağ', lon: 46.75, lat: 39.83, area: 8, elev: 900,
    ndvi0: 0.48, ndvi1: 0.42, deg: [6, 18, 30, 32, 14], erosion: 22, salinity: 4, contamination: 26, technogenic: 48,
    suitability: 12, soil: 'Qəhvəyi dağ-meşə torpaqlar (urban)' },
  { id: 'cebrayil', name: 'Cəbrayıl', region: 'Şərqi Zəngəzur', lon: 47.03, lat: 39.40, area: 1050, elev: 300,
    ndvi0: 0.60, ndvi1: 0.43, deg: [14, 26, 33, 21, 6], erosion: 29, salinity: 20, contamination: 11, technogenic: 26,
    suitability: 52, soil: 'Boz-qəhvəyi və şorakət torpaqlar' },
  { id: 'kelbecer', name: 'Kəlbəcər', region: 'Şərqi Zəngəzur', lon: 46.04, lat: 40.11, area: 3050, elev: 1900,
    ndvi0: 0.76, ndvi1: 0.63, deg: [24, 32, 28, 13, 3], erosion: 40, salinity: 3, contamination: 6, technogenic: 15,
    suitability: 30, soil: 'Dağ-çəmən torpaqlar' },
  { id: 'qubadli', name: 'Qubadlı', region: 'Şərqi Zəngəzur', lon: 46.58, lat: 39.34, area: 810, elev: 600,
    ndvi0: 0.66, ndvi1: 0.48, deg: [18, 30, 31, 17, 4], erosion: 34, salinity: 10, contamination: 9, technogenic: 19,
    suitability: 50, soil: 'Qəhvəyi və qəhvəyi dağ-meşə torpaqlar' },
  { id: 'lacin', name: 'Laçın', region: 'Şərqi Zəngəzur', lon: 46.55, lat: 39.64, area: 1840, elev: 1500,
    ndvi0: 0.75, ndvi1: 0.61, deg: [24, 33, 28, 12, 3], erosion: 38, salinity: 3, contamination: 6, technogenic: 12,
    suitability: 34, soil: 'Dağ-çəmən və qəhvəyi dağ-meşə torpaqlar' },
  { id: 'zengilan', name: 'Zəngilan', region: 'Şərqi Zəngəzur', lon: 46.65, lat: 39.08, area: 710, elev: 500,
    ndvi0: 0.63, ndvi1: 0.46, deg: [16, 28, 32, 19, 5], erosion: 26, salinity: 14, contamination: 15, technogenic: 32,
    suitability: 49, soil: 'Boz-qəhvəyi torpaqlar' },
];

export const DEG_CLASSES = [
  { key: 'none', label: 'Deqradasiya yoxdur', color: '#2e9e6b', badge: 'b-none' },
  { key: 'low', label: 'Zəif', color: '#a9c93f', badge: 'b-low' },
  { key: 'mid', label: 'Orta', color: '#f2c14e', badge: 'b-mid' },
  { key: 'high', label: 'Güclü', color: '#ef8a48', badge: 'b-high' },
  { key: 'vhigh', label: 'Çox güclü', color: '#e8505f', badge: 'b-vhigh' },
];

export const DEG_TYPES = [
  { key: 'erosion', label: 'Eroziya', color: '#d9723f' },
  { key: 'salinity', label: 'Şorlaşma və şorakətləşmə', color: '#c9a949' },
  { key: 'contamination', label: 'Çirklənmə', color: '#a855c9' },
  { key: 'technogenic', label: 'Texnogen pozulma', color: '#5b7fa8' },
];

export const LULC_CLASSES = [
  { key: 'forest', label: 'Meşə', color: '#16624a' },
  { key: 'shrub', label: 'Kolluq və seyrək meşə', color: '#4f8f52' },
  { key: 'pasture', label: 'Otlaq və çəmən', color: '#9dbf5a' },
  { key: 'crop', label: 'Əkin sahələri', color: '#e3c95f' },
  { key: 'bare', label: 'Çılpaq torpaq və seyrək bitki', color: '#b08050' },
  { key: 'rock', label: 'Qaya səthləri', color: '#8a8f98' },
  { key: 'water', label: 'Su obyektləri', color: '#2f7fb5' },
  { key: 'urban', label: 'Yaşayış məntəqələri', color: '#d6547a' },
];

export const SOIL_CLASSES = [
  { key: 'alpine', label: 'Dağ-çəmən torpaqlar', color: '#5f7a58' },
  { key: 'forest', label: 'Qəhvəyi dağ-meşə torpaqlar', color: '#6d4526' },
  { key: 'brown', label: 'Qəhvəyi torpaqlar', color: '#a26c33' },
  { key: 'grey', label: 'Boz-qəhvəyi torpaqlar', color: '#c39a62' },
  { key: 'meadow', label: 'Çəmən-çöl və boz torpaqlar', color: '#e2cf9b' },
  { key: 'saline', label: 'Şorakət və şoran torpaqlar', color: '#d9dfc9' },
  { key: 'alluvial', label: 'Allüvial-çəmən torpaqlar', color: '#5d9b70' },
];

export const YEARS = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2022, 2024, 2026, 2027];

/** Normalised vegetation-loss trajectory (0 at 1990 → 1 at 2026). */
export const NDVI_SHAPE = [0, 0.55, 0.63, 0.68, 0.74, 0.80, 0.85, 0.91, 0.96, 1, 1.02];

export const SCENARIOS = {
  base: { label: 'Bazis', ndvi2027: -0.004, note: 'Mövcud tendensiya davam edir' },
  dry: { label: 'Quraqlıq', ndvi2027: -0.019, note: 'Yağıntının 15% azalması ssenarisi' },
  restore: { label: 'Bərpa', ndvi2027: 0.028, note: 'Bərpa tədbirlərinin tətbiqi ssenarisi' },
};

/** Restoration measure catalogue with normative cost estimates (AZN/ha). */
export const MEASURES = {
  erosion: [
    { name: 'Kontur-çoxsıralı əkin və terraslama', cost: 850, term: '2–3 il',
      desc: 'Yamacın konturları boyunca əkin zolaqlarının yaradılması, su ilə yuyulmanın qarşısının alınması.' },
    { name: 'Meşə-ameliorativ zolaqların salınması', cost: 620, term: '3–5 il',
      desc: 'Külək və su eroziyasını azaldan çoxillik ağac-kol zolaqlarının yaradılması.' },
    { name: 'Çoxillik ot örtüyünün bərpası', cost: 340, term: '1–2 il',
      desc: 'Torpaq səthinin çoxillik otlarla örtülməsi, üzvi maddənin bərpası.' },
    { name: 'Aqrotexniki qorunma tədbirləri', cost: 210, term: '1 il',
      desc: 'Şum dərinliyinin tənzimlənməsi, yamac boyu şumlamanın dayandırılması.' },
  ],
  salinity: [
    { name: 'Kollektor-drenaj şəbəkəsinin bərpası', cost: 1450, term: '3–4 il',
      desc: 'Yeraltı su səviyyəsinin tənzimlənməsi, duzların kök qatından uzaqlaşdırılması.' },
    { name: 'Kimyəvi meliorasiya (gipsləmə)', cost: 980, term: '2 il',
      desc: 'Şorakət torpaqlarda natriumun kalsiumla əvəz edilməsi.' },
    { name: 'Yuyucu su rejiminin tətbiqi', cost: 430, term: '2–3 il',
      desc: 'Suvarma normalarının artırılması ilə duzların yuyulması.' },
    { name: 'Şoradavamlı bitki örtüyünün yerləşdirilməsi', cost: 260, term: '2–3 il',
      desc: 'Şoradavamlı yem və texniki bitkilərin introduksiyası.' },
  ],
  contamination: [
    { name: 'Çirklənmə monitorinqi və xəritələnməsi', cost: 180, term: '6 ay',
      desc: 'Ağır metallar və neft məhsulları üzrə torpaq nümunələrinin laboratoriya analizi.' },
    { name: 'Ağır metalların fitoremediasiyası', cost: 1240, term: '3–5 il',
      desc: 'Hiperakkumulyator bitkilər vasitəsilə torpağın təmizlənməsi.' },
    { name: 'Çirklənmiş sahələrin rekultivasiyası', cost: 2200, term: '2–4 il',
      desc: 'Çirklənmiş qatın çıxarılması, təmiz torpaq qatının verilməsi.' },
  ],
  technogenic: [
    { name: 'Texnogen pozulmuş sahələrin rekultivasiyası', cost: 3100, term: '3–5 il',
      desc: 'Relyefin hamarlanması, münbit qatın bərpası, yaşıllaşdırma.' },
    { name: 'Torpaq üst qatının bərpası və qorunması', cost: 1850, term: '2–3 il',
      desc: 'Münbit qatın toplanması, saxlanması və yenidən yerləşdirilməsi.' },
    { name: 'Minalardan təmizlənmiş sahələrin torpaq tədqiqi', cost: 290, term: '6 ay',
      desc: 'Təhlükəsizlik yoxlamasından sonra torpaq-landşaft tədqiqatlarının aparılması.' },
  ],
  vegetation: [
    { name: 'Meşəbərpa və tinglik salınması', cost: 1150, term: '5–8 il',
      desc: 'Yerli ağac növləri ilə meşə örtüyünün bərpası, NDVI göstəricisinin artırılması.' },
    { name: 'Yem bitkiləri və otlaq rotasiyası', cost: 380, term: '2–3 il',
      desc: 'Otlaq yükünün azaldılması, yem bazasının yaxşılaşdırılması.' },
    { name: 'Su-bataqlıq landşaftlarının bərpası', cost: 640, term: '3–4 il',
      desc: 'Hidroloji rejimin bərpası, rütubətsevən landşaftların qorunması.' },
  ],
  monitoring: [
    { name: 'Sentinel-2 əsasında rüblük monitorinq', cost: 45, term: 'daimi',
      desc: 'Buludsuz kompozitlər üzrə NDVI, SAVI, NDMI, NDWI və ΔNDVI indekslərinin hesablanması.' },
    { name: 'Torpaq kəsimləri və laboratoriya analizləri', cost: 320, term: 'illik',
      desc: 'Humus, pH, duz tərkibi və ağır metallar üzrə nəzarət ölçmələri.' },
  ],
};

export const TYPE_TO_MEASURE_KEY = {
  erosion: 'erosion',
  salinity: 'salinity',
  contamination: 'contamination',
  technogenic: 'technogenic',
};

export const TYPE_LABELS = {
  erosion: 'Eroziya',
  salinity: 'Şorlaşma və şorakətləşmə',
  contamination: 'Çirklənmə',
  technogenic: 'Texnogen pozulma',
  vegetation: 'Bitki örtüyünün azalması (NDVI)',
};

/** Severity index 0–100 from the degradation class shares. */
export function severityIndex(d) {
  const [a, b, c, e, f] = d.deg;
  return (b * 25 + c * 50 + e * 75 + f * 100) / 100;
}

export function degradedShare(d) {
  const [, , c, e, f] = d.deg;
  return c + e + f;
}

export function mainProblem(d) {
  const entries = [
    ['erosion', d.erosion],
    ['salinity', d.salinity],
    ['contamination', d.contamination],
    ['technogenic', d.technogenic],
  ];
  entries.sort((x, y) => y[1] - x[1]);
  return entries[0][0];
}

export function ndviAt(d, year) {
  const idx = YEARS.indexOf(year);
  const t = idx >= 0 ? NDVI_SHAPE[idx] : 1;
  const base = d.ndvi0 + (d.ndvi1 - d.ndvi0) * t;
  if (year === 2027) return d.ndvi1 - 0.004;
  return base;
}

export function regionAggregate(region) {
  const list = region === 'all' ? DISTRICTS : DISTRICTS.filter((d) => d.region === region);
  const area = list.reduce((s, d) => s + d.area, 0);
  const avg = (key) => list.reduce((s, d) => s + d[key] * d.area, 0) / area;
  return {
    list,
    area,
    ndvi0: avg('ndvi0'),
    ndvi1: avg('ndvi1'),
    elev: avg('elev'),
    suitability: avg('suitability'),
    severity: list.reduce((s, d) => s + severityIndex(d) * d.area, 0) / area,
    erosion: list.reduce((s, d) => s + d.erosion * d.area, 0) / area,
    salinity: list.reduce((s, d) => s + d.salinity * d.area, 0) / area,
    contamination: list.reduce((s, d) => s + d.contamination * d.area, 0) / area,
    technogenic: list.reduce((s, d) => s + d.technogenic * d.area, 0) / area,
    degShares: [0, 1, 2, 3, 4].map(
      (i) => list.reduce((s, d) => s + d.deg[i] * d.area, 0) / area,
    ),
  };
}
