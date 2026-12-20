/* Demo data for the Layihə 1 MVP. All values are synthetic and only
   illustrate the workflow described in the project proposal. */
window.PROJECT = {
  title:
    "Qarabağ və Şərqi Zəngəzur iqtisadi rayonlarının torpaq-landşaft komplekslərinin aerokosmik materiallar və CİS texnologiyaları əsasında qiymətləndirilməsi və bərpa tədbirlərinin hazırlanması",
  shortTitle:
    "Torpaq-landşaft komplekslərinin aerokosmik materiallar və CİS əsasında qiymətləndirilməsi",
  region: "Qarabağ və Şərqi Zəngəzur iqtisadi rayonları",
  institution:
    "Bakı Dövlət Universiteti, Ekologiya və torpaqşünaslıq fakültəsi, Coğrafi ekologiya kafedrası",
  period: [1990, 2026],
  demoNote:
    "Bütün göstəricilər sintetik demo modeli əsasında hesablanmışdır və real ölçmə nəticəsi deyil.",
};

/* Degradation classes (%), Jenks-like fixed breaks for the demo. */
window.DEGRADATION_CLASSES = [
  { max: 30, label: "Zəif", color: "#2fbf8f" },
  { max: 38, label: "Orta-zəif", color: "#8fcf5a" },
  { max: 46, label: "Orta", color: "#f0b429" },
  { max: 54, label: "Güclü", color: "#e8792b" },
  { max: 100, label: "Çox güclü", color: "#c9184a" },
];

window.SLOPE_CLASSES = [
  { max: 12, label: "0–12%", color: "#2fbf8f" },
  { max: 22, label: "12–22%", color: "#8fcf5a" },
  { max: 32, label: "22–32%", color: "#f0b429" },
  { max: 42, label: "32–42%", color: "#e8792b" },
  { max: 100, label: "> 42%", color: "#c9184a" },
];

window.VEGETATION_CLASSES = [
  { max: 0.4, label: "< 0,40", color: "#c9184a" },
  { max: 0.48, label: "0,40–0,48", color: "#e8792b" },
  { max: 0.55, label: "0,48–0,55", color: "#f0b429" },
  { max: 0.62, label: "0,55–0,62", color: "#8fcf5a" },
  { max: 1, label: "> 0,62", color: "#2fbf8f" },
];

/* Synthetic district indicators. area in km², degradation and slope in %,
   ndvi = mean growing-season NDVI for the reference year. */
window.DISTRICTS = [
  { id: "kelbecer", name: "Kəlbəcər", lat: 40.11, lng: 46.04, area: 3050, degradation: 38, slope: 42, ndvi1990: 0.68, ndvi2026: 0.54, driver: "Meşə itkisi və yol şəbəkəsi" },
  { id: "lacin", name: "Laçın", lat: 39.64, lng: 46.55, area: 1840, degradation: 32, slope: 38, ndvi1990: 0.71, ndvi2026: 0.58, driver: "Yamac eroziyası" },
  { id: "qubadli", name: "Qubadlı", lat: 39.34, lng: 46.58, area: 802, degradation: 44, slope: 34, ndvi1990: 0.62, ndvi2026: 0.45, driver: "Meşə itkisi və qeyri-qanuni tikinti" },
  { id: "zengilan", name: "Zəngilan", lat: 39.08, lng: 46.66, area: 707, degradation: 41, slope: 31, ndvi1990: 0.6, ndvi2026: 0.44, driver: "Bitki örtüyünün seyrəlməsi" },
  { id: "cebrayil", name: "Cəbrayıl", lat: 39.4, lng: 47.03, area: 1050, degradation: 52, slope: 18, ndvi1990: 0.55, ndvi2026: 0.36, driver: "Şorlaşma və suvarma pozuntusu" },
  { id: "fuzuli", name: "Füzuli", lat: 39.6, lng: 47.14, area: 1386, degradation: 47, slope: 15, ndvi1990: 0.58, ndvi2026: 0.41, driver: "Şorlaşma və texnogen pozulma" },
  { id: "agdam", name: "Ağdam", lat: 39.99, lng: 46.93, area: 1154, degradation: 49, slope: 12, ndvi1990: 0.57, ndvi2026: 0.39, driver: "Texnogen pozulma və şorlaşma" },
  { id: "xocavend", name: "Xocavənd", lat: 39.8, lng: 47.02, area: 1458, degradation: 36, slope: 36, ndvi1990: 0.66, ndvi2026: 0.52, driver: "Yamac eroziyası" },
  { id: "susa", name: "Şuşa", lat: 39.76, lng: 46.75, area: 289, degradation: 29, slope: 47, ndvi1990: 0.7, ndvi2026: 0.58, driver: "Turizm yükü və eroziya" },
  { id: "xocali", name: "Xocalı", lat: 39.91, lng: 46.79, area: 936, degradation: 34, slope: 40, ndvi1990: 0.69, ndvi2026: 0.55, driver: "Meşə itkisi" },
  { id: "xankendi", name: "Xankəndi", lat: 39.82, lng: 46.75, area: 8, degradation: 26, slope: 22, ndvi1990: 0.52, ndvi2026: 0.42, driver: "Urbanizasiya təzyiqi" },
  { id: "agdere", name: "Ağdərə", lat: 40.21, lng: 46.82, area: 1700, degradation: 31, slope: 44, ndvi1990: 0.72, ndvi2026: 0.6, driver: "Meşə itkisi və eroziya" },
];

window.INDICES = {
  ndvi: {
    label: "NDVI",
    full: "Normallaşdırılmış Nisbi Bitki Örtüyü İndeksi",
    formula: "(NIR − RED) / (NIR + RED)",
    min: 0,
    max: 1,
    digits: 2,
    note: "Bitki örtüyünün sıxlığını və vegetasiya vəziyyətini göstərir; deqradasiyanın əsas indikatorudur.",
  },
  savi: {
    label: "SAVI",
    full: "Torpaqla Tənzimlənən Bitki Örtüyü İndeksi",
    formula: "((NIR − RED) / (NIR + RED + L)) × (1 + L), L = 0,5",
    min: 0,
    max: 1,
    digits: 2,
    note: "Seyrək bitki örtüyü olan yarımsəhra və quru çöl sahələrində torpaq fonunun təsirini azaldır.",
  },
  ndmi: {
    label: "NDMI",
    full: "Normallaşdırılmış Fərq Rütubət İndeksi",
    formula: "(NIR − SWIR1) / (NIR + SWIR1)",
    min: -0.2,
    max: 0.6,
    digits: 2,
    note: "Torpaq və bitki örtüyünün nəmlik rejimini, suvarma pozuntularını qiymətləndirir.",
  },
  ndwi: {
    label: "NDWI",
    full: "Normallaşdırılmış Fərq Su İndeksi",
    formula: "(GREEN − NIR) / (GREEN + NIR)",
    min: -0.7,
    max: 0,
    digits: 2,
    note: "Səth sularının, suvarma kanallarının və bataqlıq sahələrinin paylanmasını müəyyən edir.",
  },
};

/* Derived demo indices: fixed linear relations to NDVI keep the demo
   internally consistent. */
window.indexValue = function (district, key, year) {
  const ndvi = year === 1990 ? district.ndvi1990 : district.ndvi2026;
  switch (key) {
    case "ndvi":
      return ndvi;
    case "savi":
      return Math.min(0.95, ndvi * 0.86 + 0.04);
    case "ndmi":
      return ndvi * 0.55 - 0.12;
    case "ndwi":
      return ndvi * 0.42 - 0.55;
    default:
      return ndvi;
  }
};

window.classFor = function (value, classes) {
  return classes.find((c) => value <= c.max) || classes[classes.length - 1];
};
