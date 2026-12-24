# Torpaq-Landşaft · Layihə 1 (MVP)

Qarabağ və Şərqi Zəngəzur iqtisadi rayonlarının torpaq-landşaft komplekslərinin aerokosmik
materiallar və CİS texnologiyaları əsasında qiymətləndirilməsi layihəsinin statik MVP təqdimatı.

## İki versiya

| Versiya | Link | Xarakter |
| --- | --- | --- |
| Əsas MVP | https://turkanarcgis-blip.github.io/qarabag-torpaq-landshaft/ | 5 bölmə: layihə haqqında, fəaliyyətlər, xəritə, indekslər, nəticələr |
| GeoEcoMonitor | https://turkanarcgis-blip.github.io/qarabag-torpaq-landshaft/geoecomonitor/ | Geniş versiya: icmal qrafikləri, 10 tematik qat, rayon cədvəli, bərpa tədbirləri generatoru |
| Xəzər sahil monitorinqi | https://turkanarcgis-blip.github.io/qarabag-torpaq-landshaft/xezer/ | Ayrı layihə təklifi: səviyyə ssenariləri, sahil seqmentləri xəritəsi, 24 aylıq iş qrafiki, adaptasiya variantları |

Versiyalar arasında keçid hər iki səhifənin yuxarı panelindədir.

## Əsas MVP bölmələri

| Bölmə | Məzmun |
| --- | --- |
| 01 Layihə haqqında | Məqsəd, qısa məzmun, elmi baza, məsul təşkilat |
| 02 Fəaliyyətlər | 4 iş paketi və metodoloji ardıcıllıq |
| 03 Xəritə | Rayonlar üzrə deqradasiya, meyillilik və NDVI qatları (Leaflet) |
| 04 İndekslər | NDVI, SAVI, NDMI, NDWI, ΔNDVI — 1990 və 2026 müqayisəsi |
| 05 Gözlənilən nəticələr | Tematik xəritələr, qiymətləndirmə, bərpa tədbirləri |

## Texniki qeydlər

- Statik sayt: build addımı yoxdur, GitHub Pages `main / (root)` üzərindən yayımlanır.
- Leaflet və onun CSS-i `vendor/` qovluğunda lokaldır; xəritə altlığı Esri Dark Gray Canvas.
- Bütün göstəricilər sintetik demo modelidir, real ölçmə nəticəsi deyil.
- Məlumat: `js/data.js` (12 rayon, 4 indeks, deqradasiya və meyillilik sinifləri).
- GeoEcoMonitor `geoecomonitor/` qovluğundadır (öz `assets/` strukturu ilə, ES modulları).
- Xəzər layihəsi `xezer/` qovluğundadır (öz `css/`, `js/`, `vendor/` strukturu ilə, klassik skriptlər).

## Lokal işə salma

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Müəllif

Bakı Dövlət Universiteti, Ekologiya və torpaqşünaslıq fakültəsi, Coğrafi ekologiya kafedrası.
