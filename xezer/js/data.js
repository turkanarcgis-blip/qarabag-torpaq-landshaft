/* Xəzər sahil monitorinqi — demo data
   Bütün rəqəmlər sintetik demo modeldir; rəsmi ölçmə və ya proqnoz deyil. */

window.SEGMENTS = [
  {
    id: "baki-sumqayit",
    name: "Bakı–Sumqayıt dəhlizi",
    kind: "city",
    pilot: true,
    role: "Pilot 1 · şəhər və infrastruktur",
    lat: 40.46, lng: 49.82,
    coastKm: 62, lowland: 410, buildings: 4200, roads: 180, wetland: 35,
    sensitivity: 0.86,
    issue: "Sahil xəttinin yer dəyişməsi, liman və yanaşma kanallarının dayazlaşması"
  },
  {
    id: "qizilagac",
    name: "Qızılağac sulaq ərazisi",
    kind: "wetland",
    pilot: true,
    role: "Pilot 2 · sulaq və ekoloji",
    lat: 39.15, lng: 49.05,
    coastKm: 48, lowland: 620, buildings: 240, roads: 42, wetland: 620,
    sensitivity: 0.92,
    issue: "Sulaq sahənin dənizlə əlaqəsinin kəsilməsi, suyun qalma müddətinin azalması"
  },
  {
    id: "samur-deveci",
    name: "Samur–Dəvəçi sulaq zonası",
    kind: "wetland",
    role: "Namizəd · sulaq",
    lat: 41.35, lng: 48.85,
    coastKm: 35, lowland: 310, buildings: 180, roads: 31, wetland: 310,
    sensitivity: 0.8,
    issue: "Dayaz sulaq sahələrin quruması, şorlaşmanın artması"
  },
  {
    id: "alet",
    name: "Ələt limanı sahəsi",
    kind: "city",
    role: "Namizəd · infrastruktur",
    lat: 39.95, lng: 49.42,
    coastKm: 18, lowland: 96, buildings: 610, roads: 64, wetland: 12,
    sensitivity: 0.74,
    issue: "Yanaşma kanalının dərinliyi, liman infrastrukturunun məruz qalması"
  },
  {
    id: "lenkeran-astara",
    name: "Lənkəran–Astara sahili",
    kind: "mixed",
    role: "Skrininq · qarışıq",
    lat: 38.62, lng: 48.86,
    coastKm: 74, lowland: 280, buildings: 980, roads: 88, wetland: 96,
    sensitivity: 0.68,
    issue: "Alçaq sahil zolağında yaşayış məntəqələri və kənd təsərrüfatı sahələri"
  },
  {
    id: "sabran-siyazen",
    name: "Şabran–Siyəzən sahili",
    kind: "mixed",
    role: "Skrininq · qarışıq",
    lat: 41.05, lng: 49.15,
    coastKm: 41, lowland: 150, buildings: 420, roads: 37, wetland: 54,
    sensitivity: 0.62,
    issue: "Qumlu sahil, çöküntü balansı və yerli infrastruktur"
  }
];

/* Səviyyə modeli: sahə payı = |səviyyə| × meyl (demo, sintetik) */
window.LEVEL_MODEL = { dropSlope: 0.22, riseSlope: 0.19 };

/* Hazır ssenari düymələri slayderi təyin edir */
window.PRESETS = [
  { id: "m05", label: "−0,5 m", level: -0.5 },
  { id: "m15", label: "−1,5 m", level: -1.5 },
  { id: "p10", label: "+1,0 m", level: 1.0 }
];

window.HORIZONS = {
  2030: { id: "2030", factor: 1, label: "2030" },
  2050: { id: "2050", factor: 1.9, label: "2050" },
  2090: { id: "2090", factor: 3.4, label: "2090" }
};

/* Səviyyə sırası: 1977 bazisinə nisbətən metr.
   1977–1995 qalxma ≈ +2,5 m, 1995–2024 enmə ≈ −2,27 m (MMAP 2024).
   Aralıq illər təxmini interpolyasiyadır. */
window.LEVEL_SERIES = [
  [1977, 0], [1982, 0.85], [1987, 1.65], [1992, 2.28], [1995, 2.5],
  [2000, 2.18], [2005, 1.86], [2010, 1.44], [2015, 1.02], [2020, 0.56], [2024, 0.23]
];

window.PROJECTIONS = [
  { label: "Dünya Bankı · 2050", year: 2050, value: -1.77, note: "≈2 m əlavə enmə" },
  { label: "SSP2-4.5 · 2100", year: 2100, value: -7.77, note: "orta ssenari, model aralığı 2–15 m" },
  { label: "SSP5-8.5 · 2100", year: 2100, value: -13.77, note: "yüksək emissiya, aralıq 11–21 m" }
];

window.WORK_PACKAGES = [
  { id: "İP1", title: "Məlumat və ərazi seçimi", start: 1, end: 4,
    work: "Məlumat auditi, icazələr, şaquli datum, tərəfdaş məlumat sorğusu, pilot seçim matrisi.",
    out: "Məlumat reyestri, iki pilotun əsaslandırılması, yoxlama planı." },
  { id: "İP2", title: "Müşahidə və baza xəritəsi", start: 3, end: 9,
    work: "Altimetriya, stansiya, Landsat/Sentinel, DEM və batimetriyanın emalı; sahil xəttinin tarixçəsi.",
    out: "1993–2026 baza sırası, sahil xəritəsi və xəta aralığı." },
  { id: "İP3", title: "Sahə işi və təsirlər", start: 6, end: 14,
    work: "GNSS/RTK, su və torpaq nümunələri, sulaq sahə müşahidələri, aktiv və istifadəçi məlumatları.",
    out: "Pilot sahələr üzrə ekoloji, qrunt suyu və infrastruktur hesabatı." },
  { id: "İP4", title: "Ssenarilər və adaptasiya yolu", start: 12, end: 20,
    work: "2030, 2050 və 2090 ətrafı ssenarilər; tədbirlərin xərc, ekologiya və sosial təsirə görə müqayisəsi.",
    out: "Tədbir matrisi, qərar hədləri və ssenari xəritələri." },
  { id: "İP5", title: "Məhsullar və yayım", start: 19, end: 24,
    work: "GIS atlası, təlimat, siyasət arayışı, seminar, metod və məlumatların paylaşılması.",
    out: "Yekun hesabat, iki dilli atlas, təlimat, jurnala göndərilmiş məqalə." }
];

window.MODELS = [
  { part: "Müşahidə səviyyəsi", data: "DAHITI, G-REALM, Hydroweb, rəsmi stansiya qeydləri",
    use: "1993–2026 sırası, mövsümi və məkan fərqləri" },
  { part: "Su balansı və ssenari", data: "CMIP6 temperatur, yağıntı, buxarlanma, çay axını; model ansamblı",
    use: "2030, 2050 və əsrin sonu üçün orta və kənar qiymətləndirmə" },
  { part: "Sahil dəyişməsi", data: "Landsat və Sentinel təsvirləri, su xəttinin təsnifatı, DSAS statistikası",
    use: "Sahil yerdəyişməsi, dəyişmə sürəti və ölçmə xətası" },
  { part: "Məruz qalma", data: "DEM, batimetriya, bina, yol, liman, qorunan ərazi; GIS əlaqələndirməsi",
    use: "Hər ssenaridə ərazi və aktivlərə təsir" },
  { part: "Hidrodinamika və morfologiya", data: "TELEMAC-3D və ya Delft3D-FM; XBeach yalnız dalğa prosesi tələb edən sahədə",
    use: "Seçilmiş liman və sahil sahəsi; bütün hövzəyə tətbiq edilmir" },
  { part: "Qrunt suyu və duzluluq", data: "Pyezometr və quyu səviyyəsi, su və torpaq nümunələri; məlumat olarsa MODFLOW/SEAWAT",
    use: "Ölçmə və kalibrləmə mümkün olan pilot" },
  { part: "Ekosistem", data: "Mövsümi su sahəsi, suyun qalma müddəti, əlaqəlilik, sahə yoxlaması",
    use: "Sulaq ərazi və yaşayış mühitinin dəyişməsi" }
];

window.INDICATORS = [
  { name: "Su səviyyəsi", method: "Altimetriya və stansiya sırası; trend və ssenari aralığı",
    report: "Başlanğıc sıra, mövsümi fərq, qeyri-müəyyənlik" },
  { name: "Sahil xəttinin dəyişməsi", method: "Tarixli su sərhədi, DSAS, sahə yoxlaması",
    report: "Dəyişmə sürəti və etibar aralığı" },
  { name: "Quruda açılan sahə", method: "DEM/batimetriya və səviyyə ssenarisi",
    report: "Hər ssenaridə dəyişən sahə" },
  { name: "Sulaq ərazi əlaqəsi", method: "Suyun müşahidə tezliyi, mövsümi sahə, əlaqə xəritəsi",
    report: "Əlaqəsi kəsilə bilən sahələr" },
  { name: "Əhali və infrastruktur", method: "Binalar, yollar, sosial obyektlər, liman",
    report: "Ssenari üzrə təsirə düşən say, uzunluq və sahə" },
  { name: "Qrunt suyu və duzluluq", method: "Pyezometr, quyu səviyyəsi, laboratoriya analizləri",
    report: "Başlanğıc göstərici və sahələrarası fərq" },
  { name: "Sosial istifadə", method: "Razılıqla müsahibə və müzakirə",
    report: "İstifadə, həssaslıq və tədbir təklifləri" }
];

window.PRACTICES = [
  { name: "Delta Proqramı", country: "Niderland",
    approach: "Qeyri-müəyyənlik şəraitində bir neçə tədbir yolu və qərar dəyişmə həddi planlaşdırır.",
    use: "Ölçmə göstəricilərinə bağlı mərhələli tədbirlər hazırlamaq." },
  { name: "Sand Motor", country: "Niderland",
    approach: "Qumun dalğa, külək və cərəyanla sahil boyunca yayılmasından istifadə edir.",
    use: "Yalnız qumlu sahil, çöküntü və ekologiya şərtləri uyğun olduqda qiymətləndirmək." },
  { name: "MOSE", country: "Venesiya",
    approach: "Yüksək su zamanı bağlanan hərəkətli baryer sistemi.",
    use: "Yalnız müvəqqəti yüksək su və geri qalxma ssenarilərində müqayisə etmək." },
  { name: "Medmerry", country: "Birləşmiş Krallıq",
    approach: "Müdafiə xəttini içəri çəkərək yeni yaşayış mühiti yaradır.",
    use: "Torpaq istifadəsi, aktiv dəyəri və icma razılığı uyğun olduqda idarə olunan geri çəkilmə." },
  { name: "Böyük Göllər", country: "ABŞ və Kanada",
    approach: "Göl səviyyəsi dəyişmələrinə uyğun sulaq ərazi və bitki örtüyü idarəçiliyi.",
    use: "Qapalı su hövzəsində sahil ekologiyasını müqayisə etmək." },
  { name: "Salton Sea", country: "ABŞ",
    approach: "Göl çəkildikcə açılan dibdə toz və yaşayış mühiti risklərini azaldır.",
    use: "Açıq dibin torpaq, toz və ekosistem risklərini araşdırmaq." },
  { name: "Aktau", country: "Qazaxıstan",
    approach: "Dünya Bankı araşdırması: su balansı, TELEMAC-3D, lillənmə və liman tədbirləri.",
    use: "Azərbaycan limanları üçün müqayisə bazası." }
];

window.RISKS = [
  { risk: "Rəsmi səviyyə, batimetriya və liman məlumatı gecikir", impact: "Pilot modelinin dəqiqliyi azalır",
    fix: "Sorğuları ilk ayda göndərmək; açıq məlumat və sahə ölçməsi alternativi hazırlamaq." },
  { risk: "Yüksəklik datumları fərqlidir", impact: "Su sərhədi xəritədə səhv yerləşə bilər",
    fix: "Şaquli datumı qeyd etmək, çevirməni yoxlatmaq, GNSS/RTK ilə təsdiqləmək." },
  { risk: "İqlim proqnozları bir-birindən fərqlənir", impact: "Tək rəqəm dəqiq proqnoz kimi anlaşılır",
    fix: "Ansambl, dövr, ssenari və aralığı birlikdə göstərmək; stress-testləri ayrıca qeyd etmək." },
  { risk: "Qorunan sahəyə icazə alınmır", impact: "Sahə işi məhdudlaşır",
    fix: "İcazəni erkən almaq; alternativ sahə və məsafədən müşahidə planı hazırlamaq." },
  { risk: "Hidrodinamik model üçün məlumat azdır", impact: "Model nəticəsi etibarsız ola bilər",
    fix: "Modeli yalnız məlumat və kalibrləmə kifayət edən pilotda qurmaq." },
  { risk: "Təbiətəsaslı tədbir sahəyə uyğun deyil", impact: "Ekoloji zərər və ya yüksək xərc",
    fix: "Yerli növləri, su rejimini, torpağı və həyat dövrü xərcini qiymətləndirmək." },
  { risk: "Yerli iştirak azdır", impact: "Təklif olunan tədbirlər qəbul edilməyə bilər",
    fix: "Liman, balıqçı və sakinlərlə erkən müzakirə; təklifləri qeydə almaq." }
];

window.BUDGET = [
  { cat: "İnsan resursları", detail: "Tədqiqatçı, tələbə köməkçisi, sahə koordinatoru, GIS/məlumat mütəxəssisi" },
  { cat: "Sahə işi", detail: "Nəqliyyat, gecələmə, GNSS/RTK, nümunə və təhlükəsizlik avadanlığı" },
  { cat: "Laboratoriya", detail: "Su, torpaq duzluluğu və zəruri ekoloji analizlər" },
  { cat: "Məlumat və hesablama", detail: "Yüksək ayırdetməli DEM/batimetriya, yaddaş və proqram lisenziyası" },
  { cat: "Əməkdaşlıq", detail: "Tərəfdaş seminarları, yerli müzakirələr, nəticə təqdimatı" },
  { cat: "Nəşr və yayım", detail: "Tərcümə, redaktə, atlasın yerləşdirilməsi, materiallar" },
  { cat: "Dolayı xərclər", detail: "Maliyyələşdiricinin icazə verdiyi həddə və təşkilat qaydasına uyğun" }
];

window.TEAM = [
  { role: "Layihə rəhbərliyi", duty: "Qrafik, tərəfdaşlıq, keyfiyyətə nəzarət və hesabat" },
  { role: "Hidrologiya və iqlim", duty: "Baza səviyyəsi, su balansı, ssenari və qeyri-müəyyənliyin izahı" },
  { role: "GIS və məsafədən zondlama", duty: "Təsvirlər, sahil xətti, aktiv və ekosistem xəritələri, interaktiv atlas" },
  { role: "Sahil mühəndisliyi", duty: "Batimetriya, lokal hidrodinamik və morfoloji modellər, mühəndis variantları" },
  { role: "Ekologiya və sulaq ərazilər", duty: "Yaşayış mühiti, bitki, su əlaqəsi, sahə yoxlaması və icazələr" },
  { role: "Sosial-iqtisadi tədqiqat", duty: "Yerli iştirak, təsirə məruz qalma, ədalət və tədbirlərin qəbulu" },
  { role: "Məlumat koordinatoru", duty: "Metadata, lisenziya, versiya nəzarəti və təhlükəsiz saxlama" }
];

window.SOURCES = [
  "Samant, R. və Prange, M. 2023. Climate-driven 21st century Caspian Sea level decline estimated from CMIP6 projections. Communications Earth & Environment, 4, 357.",
  "Prange, M., Wilke, T. və Wesselingh, F. P. 2020. The other side of sea level change. Communications Earth & Environment, 1, 69.",
  "World Bank. 2025. Improving the Resilience of Port Infrastructure, Shipping and Logistics to Climate-Related Risks and Disasters in the Caspian Sea.",
  "Rapid decline of Caspian Sea level threatens ecosystem integrity, biodiversity protection, and human infrastructure. Communications Earth & Environment, 2025.",
  "Yuan, J. və həmmüəlliflər. 2026. Improved altimetry sea-level grids for monitoring Caspian Sea level variability. DOI 10.1016/j.jag.2026.105706.",
  "Azərbaycan Respublikası. 2024. Initial National Adaptation Plan.",
  "DAHITI. Database for Hydrological Time Series of Inland Waters.",
  "Theia Hydroweb Research. Lake Water Level and Storage.",
  "NASA. Global Reservoir and Lake Monitor.",
  "USGS. Digital Shoreline Analysis System, version 6.",
  "Delta Programme. Adaptive delta management.",
  "Rijkswaterstaat. The Sand Motor.",
  "Deltares. XBeach coastal process model.",
  "UNESCO World Heritage Centre. Venice lagoon flood protection and the MOSE case.",
  "Institution of Civil Engineers. Managed realignment at Medmerry, Sussex.",
  "USDA Climate Hubs. Strategies for Adapting Great Lakes Coastal Ecosystems to Climate Change.",
  "California Salton Sea Program. Habitat and dust suppression projects.",
  "Langevin, C. D. 2009. SEAWAT: variable-density groundwater flow and solute transport. USGS Fact Sheet 2009–3047.",
  "Chen, J. L. və həmmüəlliflər. 2017. Long-term Caspian Sea level change. Geophysical Research Letters, 44(7), 3412–3419.",
  "European Parliament and Council. 2002. Recommendation 2002/413/EC on Integrated Coastal Zone Management in Europe.",
  "Tehran Convention. Framework Convention for the Protection of the Marine Environment of the Caspian Sea."
];

/* Yeni yaranan quru sahələr — zona qaydaları və tədbirlər (demo model) */
window.EXPOSED_ZONES = [
  {
    id: "protect",
    label: "Qoruma",
    color: "#4ade80",
    rule: "Sulaq və ya ekoloji dəyər yüksəkdir",
    measure: "Müşahidə, sərhəd nişanları, yuvalama dövründə giriş qadağası; tikinti və qazıntı yoxdur."
  },
  {
    id: "dust",
    label: "Tozun azaldılması",
    color: "#fbbf24",
    rule: "Toz potensialı yüksək, yaşayış məntəqəsi və yol yaxındır",
    measure: "Səth örtüyü və kobudlaşdırma, çoxsıralı maneələr, nəzarətli giriş; nəticə ölçmə ilə təsdiqlənir."
  },
  {
    id: "study",
    label: "Əlavə tədqiqat",
    color: "#38bdf8",
    rule: "Şoranlıq yüksəkdir və ya məlumat boşluğu var",
    measure: "Şoranlıq və çirklənmə (karbohidrogen, ağır metal) skrininqi; nəticəyə qədər istifadə qadağandır."
  },
  {
    id: "limited",
    label: "Məhdud istifadə",
    color: "#94a3b8",
    rule: "Risk aşağı, hüquqi status aydındır",
    measure: "Şərti istifadə: icazə, monitorinq və qabığın pozulmasına nəzarət."
  }
];

window.EXPOSED_WHAT = {
  mild: [
    "Sahil boyunca ensiz, yerlərdə kəsilməz zolaq açılır; çöküntü hələ nəmdir və qabıq tez bərpa olunur.",
    "Şoranlıq artır, amma küləklə sovrulma hələ məhduddur.",
    "Əsas risk: giriş nəzarətsizdir — maşın və texnika qabığı pozarsa toz potensialı sıçrayır."
  ],
  strong: [
    "Geniş sahə quruya çevrilir: duz qabığı, boş qum və lil zolaqları yaranır.",
    "Qabıq pozulduqca toz emissiyası artır; qrunt suyunun duzluluğu sahil akviferində dəyişir.",
    "Bu mərhələdə zona təsnifatı və ölçmə vacibdir: tikinti və əkin üçün “hazır torpaq” deyil."
  ],
  severe: [
    "Dibin böyük hissəsi quruyur; külək mənbə sahəsi genişlənir və toz hadisələri uzağa daşınır.",
    "Şoranlıq və çirklənmə riski birlikdə artır; ekoloji dəyər də yüksələ bilər (quş yuvalama sahələri).",
    "Yalnız müşahidə kifayət etmir: tozun azaldılması və qoruma zonaları ayrıca planlaşdırılır."
  ],
  rise: [
    "Səviyyə qalxanda yeni quru sahə yaranmır; əksinə, mövcud sahil və sulaq sahələr su altında qalır.",
    "Bu stress-test yeni quru sahələr üçün ehtiyat planın əksini yoxlayır: geri çəkilmə və drenaj.",
    "Ssenarini dəyişin (−0,5 m və ya −1,5 m) ki, yeni quru sahələr üzrə zona təsnifatı görünsün."
  ]
};
