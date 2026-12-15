# Veri Kaynakları

Her kaynak için: kapsam, gerçek/tahmini ayrımı, erişim ve lisans. Doğrulama tarihi 2026-12-13.

| Kaynak | Kullanım | Gerçek mi? | Erişim | Lisans | Durum |
|---|---|---|---|---|---|
| OpenStreetMap | Bina ayak izi, kat sayısı (%11), yollar, kıyı, ağaçlar (az), T3, vapur rotaları, dükkân POI'leri | Gerçek, eksik | Overpass mirror (`maps.mail.ru` çalıştı; `overpass-api.de` bu IP'yi engelledi), Geofabrik extract | ODbL | ✅ |
| Overture Maps 2026-11-18.0 | Ek ayak izleri (490 Microsoft ML) | Gerçek/ML | S3 GeoParquet (DuckDB) | ODbL (+ bazı kaynaklar CDLA) | ✅ |
| GlobalBuildingAtlas (TUM) | Yükseklik tahmini (fallback) | Tahmini (ML, ~3 m) | GitHub `zhu-xlab/GlobalBuildingAtlas`, mediaTUM | Yükseklikler CC BY-NC 4.0 | ⚠️ README lisans notu okundu (T-0003): ODbL poligon / CC BY-NC 4.0 poligon+yükseklik, birleştirme lisans etkisi yaratabilir; tam hukuki onay bekliyor |
| FABDEM | Arazi (K13) | Gerçek, ML ile bina/ağaç çıkarılmış (30 m çıplak zemin) | Bristol Üniversitesi veri deposu | CC BY-NC-SA 4.0; arazi katmanı ayrı lisanslanır (K7 notu) | ✅ V1-2, N40E029 karosu zip'ten Range ile çekildi (T-0020); `data/canonical/golden/terrain.*` |
| Copernicus GLO-30 | Yalnızca FABDEM'in kaynağı; doğrudan kullanılmaz | Gerçek ama kaba (30 m, yüzey modeli) | AWS Open Data | Ücretsiz, atıf | ⚠️ |
| OSM `ele`/`incline`, kıyı çizgisi | Arazi kontrol noktaları | Gerçek, çok seyrek | OSM ile aynı | ODbL | ✅ kıyı kullanıldı; sahnede 0 `ele`, 16 `incline` (T-0020) |
| İBB Açık Veri | GTFS (IETT, toplu taşıma) | Gerçek | CKAN API (`data.ibb.gov.tr`) | `ibb-license` | ✅ var / ⚠️ lisans metni |
| Open-Meteo | Canlı hava | Gerçek (model) | Tarayıcıdan doğrudan (CORS açık) | Ticari olmayan kullanım ücretsiz | ✅ |
| Şehir Hatları tarifesi | Vapur seferleri | Temsili | Açık veri yok. Üç hat için temsili tarife, gerçek sefer bilgisi değildir | — | ⚠️ |
| Sentinel-2 | Görsel referans | Gerçek | Copernicus | Serbest | ⚠️ |

## Kullanılmayanlar
- Google Open Buildings: Türkiye kapsam dışı ✅.
- İBB 3B İstanbul: anahtarlı gateway ✅; açık erişim yok.
- Esri/Google/Mapbox görüntüleri: türetilmiş kullanım kısıtlı ⚠️; yalnızca göz referansı.
- Google Street View'dan OSM'e veri aktarmak yasak.

## Kurallar
- Kaynak sürümü sabitlenir ve `pipeline/` içinde kayıtlıdır.
- Her özellik `source` ve `height_source` taşır: `osm_height`, `osm_levels`, `gba`, `rule`, `asset`.
- Büyük veri dosyaları git'e ve LLM bağlamına girmez; agent'lar yalnızca özet raporları okur.
