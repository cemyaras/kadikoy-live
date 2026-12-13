# Mimari (v0.1)

Durum: K4 ve K5 onaylı; ayrıntılar spike'larla (S1–S3) netleşecek.

## Genel akış
```
Ham kaynaklar ──► Python GIS hattı ──► data/canonical/*.parquet ──► TS derleyici ──► dist/tiles/*.glb + manifest.json ──► Tarayıcı
 (OSM, Overture,    (indir, kırp,        (bina, yol, kıyı,           (mesh, LOD,        (statik hosting)                (three.js
  GBA, DEM)          birleştir, doğrula)   ağaç, POI + kaynak)         atlas, AO bake)                                    WebGPURenderer)
```

## Koordinat sistemi
- Projeksiyon EPSG:32635 (UTM 35N), sabit sahne orijini (altın sahne merkezine yakın). Birim metre; X doğu, Y yukarı, Z güney.
- Grid convergence güneş ve pusula hesaplarında düzeltilir (Gemlik'teki yaklaşım).

## Veri hattı (`pipeline/`, Python)
- Kaynak sürümleri sabitlenir (Overture release, OSM snapshot tarihi).
- Aşamalar: fetch → clip → merge/dedup → enrich (yükseklik zinciri K3, tipoloji, dükkân POI'leri) → validate → promote.
- Çıktı: kanonik GeoParquet; her özellik için `source`, `height_source`, `confidence`.
- Ham ve ara veriler git'e girmez (`data/` git dışı).

## Derleyici (`compiler/`, TypeScript/Node)
- Kanonik veriden 250 m sabit ızgara karoları üretir: GLB + `EXT_meshopt_compression` + KTX2.
- Karo başına 2–3 LOD; cephe modülleri (balkon, pencere, tente) için instance tabloları.
- AO ve kirlenme vertex rengine bake edilir.
- Tüm prosedürel rastgelelik özellik ID'sinden seed'lenir (`Math.random()` yasak).
- Global veriler (yol ağı, vapur rotaları, T3 hattı) karolara bölünmez; ayrı grafik dosyaları.
- `manifest.json`: karo listesi, sınırlar, LOD seviyeleri, sürüm.

## Runtime (`src/`, TypeScript + three.js)
- `WebGPURenderer` + TSL; WebGL2 fallback. `onBeforeCompile`/`ShaderMaterial` kullanılmaz.
- Karo streaming (kamera mesafesine göre), dekodlama Web Worker'da.
- Ortak instanced modül havuzları (görünür alan genelinde).
- Simülasyon saat + seed ile deterministik; URL parametreleri: `?t=`, `?weather=`, `?cam=`, `?seed=`.
- Hava ve saat: Canlı (Open-Meteo) veya manuel (K9).
- Arayüz metinleri `tr`/`en` sözlüklerinden.

## Hosting
- Statik, GitHub Pages (`.github/workflows/pages.yml`): main'e push ve elle tetikleme; `npm ci` → `typecheck` → `build` → yayın.
- Vite `base` = `BASE_PATH` ortam değişkeni (varsayılan `/`); workflow `/<repo-adı>/` verir. Çalışma zamanı yolları `import.meta.env.BASE_URL` üzerinden çözülür.
- Derlenmiş veri (karolar, manifest) repoya girmez:
  1. Veri yerelde derlenir: `npm run compile`.
  2. `npm run release:data -- <sürüm>` `dist/tiles/` çıktısını `data-<sürüm>.tar.gz` olarak arşivler ve `gh release create data-<sürüm>` ile GitHub Release asset'i yükler (yalnızca elle çalıştırılır).
  3. Pages workflow'u kökteki `DATA_VERSION` dosyasındaki sürümün asset'ini indirip `dist/tiles/` altına açar. `DATA_VERSION` yoksa veya boşsa bu adım atlanır, yalnızca uygulama yayınlanır.

## Taslak bütçeler (S1 sonrası kesinleşecek)
| | Masaüstü (M3) | iPhone 14 |
|---|---|---|
| Kare hızı | 60 fps | ≥ 30 fps |
| Draw call | ≤ 400 | ≤ 200 |
| Ekrandaki üçgen | ≤ 3M | ≤ 1M |
| İlk yükleme (altın sahne) | ≤ 15 MB | ≤ 15 MB |
| devicePixelRatio | ≤ 2 | ≤ 1,5 |

## Planlanan dizin yapısı
```
pipeline/   Python GIS hattı
compiler/   TS mesh derleyici
src/        tarayıcı uygulaması
assets/     Blender kaynakları ve dışa aktarılmış GLB'ler (önemli binalar, kitler, sokak eşyası)
scripts/    harness runner, kontroller, ekran görüntüsü araçları
tasks/      görev dosyaları
state/      çalışma kayıtları (runs.jsonl, STATUS.md)
docs/       kalıcı belgeler
data/       (git dışı) ham ve kanonik veri
dist/       (git dışı) derleme çıktısı
```
