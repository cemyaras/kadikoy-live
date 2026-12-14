# Karar Kaydı

Etiketler: 🟢 karar verildi · 🟡 açık/öneri · ✅ doğrulandı · ⚠️ doğrulanmadı veya varsayım

Bir karar değişirse eski satır silinmez; altına tarihli bir "değişti" notu eklenir.
Bu dosyadaki kararları değiştirmek insan onayı gerektirir (bkz. [harness.md](harness.md) §8).

## Kararlar

| No | Tarih | Konu | Karar |
|---|---|---|---|
| K1 | 2026-12-13 | Sanat yönü | 🟢 Stilize gerçekçilik. Diorama çerçevesi/minyatür lensi zorunlu değil; ileride isteğe bağlı görünüm modu. |
| K2 | 2026-12-13 | Kapsam sırası | 🟢 Altın sahne (İskele–Çarşı–Boğa) → çekirdek (Rıhtım–Bahariye–Süreyya) → Moda → Haydarpaşa ve Fenerbahçe (önce siluet). |
| K3 | 2026-12-13 | Bina yükseklikleri | 🟢 Elle veri girişi yok. Zincir: OSM `building:levels`/`height` → GBA tahmini → tipoloji/mahalle kuralı + seed'li çeşitlilik. Her binada `height_source`. Önemli binalar asset olarak modellenir. |
| K4 | 2026-12-13 | Motor | 🟢 three.js `WebGPURenderer` + TSL, WebGL2 fallback otomatik. S1 spike ölçümüyle teyit edilir. |
| K5 | 2026-12-13 | Mimari | 🟢 Python GIS → kanonik GeoParquet; TypeScript/Node mesh derleyici; Blender yalnızca asset; 250 m karolar (GLB + meshopt + KTX2) + global simülasyon grafları + manifest. Bkz. [architecture.md](architecture.md). |
| K6 | 2026-12-13 | Harness | 🟢 Küçük deterministik runner + görev YAML'ları + kontroller + koşullu, farklı aileden review. Kontroller geçerse yerel main'e otomatik merge; push yalnızca kullanıcı. Dynamic workflows paralel denenir. Bkz. [harness.md](harness.md). |
| K7 | 2026-12-13 | Lisans | 🟢 Kod MIT; türetilmiş veri ODbL; atıflar [ATTRIBUTION.md](../ATTRIBUTION.md). Proje ticari değildir. |
| | 2026-12-14 | K7 değişti | 🟢 İstisna: FABDEM'den türetilen arazi katmanı CC BY-NC-SA 4.0 ile ayrı dosyalarda tutulur ve ayrı atıf alır; ODbL verilerle aynı dosyada birleştirilmez. |
| K8 | 2026-12-13 | Art bible ve altın sahne | 🟢 Bkz. [art-bible.md](art-bible.md). Kutu 29.0215–29.0300 E, 40.9885–40.9940 N. |
| K9 | 2026-12-13 | Hava durumu | 🟢 "Canlı" (Open-Meteo, WMO kodu → hazır ayar) + manuel: Açık, Parçalı bulutlu, Kapalı, Yağmurlu, Sağanak/Fırtına, Karlı, Sisli. Hava bir parametre setidir; geçişler yumuşak. Saat de canlı/manuel. Her hazır ayar referans görüntü matrisine girer. |
| K10 | 2026-12-13 | Model rolleri | 🟡 Grafik/shader/görsel review: GPT-6.3 Astra. Mimari: Astra veya Opus 5.5 (S1'de ölçülür). Standart: Sonnet 5.5 / GPT-6.2 Sol. Mekanik: GPT-6 Luna / Haiku 5.5. Review farklı aileden. |
| K11 | 2026-12-13 | Platform | 🟢 Bütün agent işleri GitHub Copilot (CLI/SDK) üzerinden. Codex Plus isteğe bağlı yedek. |
| K13 | 2026-12-14 | Arazi | 🟢 Ana kaynak FABDEM (Copernicus GLO-30'dan bina ve ağaçları ML ile çıkarılmış, 30 m çıplak zemin). OSM `ele`/`incline` ve kıyı çizgisi (deniz = 0 m) kontrol noktasıdır. GLO-30 yüzey modeli olduğu için doğrudan kullanılmaz. GeoTIFF okumak için `rasterio` pipeline bağımlılığı onaylıdır. Arazi her şeyin tabanıdır: bina taban kotu, yol, kaldırım, iskele, kıyı ve hareket grafları araziye oturur. |
| K14 | 2026-12-14 | Aşama kapısı | 🟢 Aşama çıkış görevleri, kabul komutları geçtikten sonra `done` yerine `awaiting-approval` olur. Yalnızca kullanıcı `npm run task -- approve <id>` ile `done` yapabilir; ajanlar bu komutu çalıştıramaz. Art bible §8 tanınabilirlik ölçütünü kullanıcı değerlendirir. |
| K15 | 2026-12-14 | A2 yeniden açıldı | 🟢 T-0019 kullanıcı onayı almadı; A2 kapanmadı. Revizyon kapsamı: arazi (K13); bina renk/malzeme çeşitliliği; çatılar (kırma, teras, çatı katı); kıyı, rıhtım ve deniz kenarı; cephe detayı (balkon, cumba, doğrama); sokak zemini ve kaldırımlar; ağaç yoğunluğu; ışık ve renk tonu. |
| K16 | 2026-12-14 | Arayüz | 🟢 Yerlere hızlı geçiş (İskele, Altıyol, Çarşı, Moda…), TR/EN dil seçimi, saat ve hava panelinin yenilenmesi, atıf ve bilgi paneli, mini harita. Ayrı başlık/logo yok. Araziden bağımsızdır; A2 revizyonuyla paralel yürür. |
| K17 | 2026-12-14 | Hareket sırası | 🟢 Araziden bağımsız olanlar (vapur tarifesi ve birden fazla vapur, martılar) A2 revizyonuyla paralel. T3, İETT otobüsleri (GTFS), araç trafiği ve kediler arazi onayından sonra A3'ün ilk işleri. Yayalar A4'te kalır. |

## Açık sorular
- Şirket Copilot kredi miktarı (`/usage` ile öğrenilecek). Görev bütçeleri buna göre ayarlanacak.
- iPhone 14'ün iOS sürümü (WebGPU için iOS 26+).
- Android test cihazı yok.
- GBA lisans metni (CC BY-NC 4.0) ve İBB açık veri lisansı metni okunmadı.
- FABDEM sürümü, indirme adresi ve Kadıköy karosunun doğruluğu henüz doğrulanmadı (arazi görevinde yapılacak).

## Doğrulanmış bulgular (2026-12-13)

### Veri — bbox 29.010–29.045 E, 40.975–41.002 N
- ✅ OSM: 7.769 bina; `height` 16 (%0,2); `building:levels` 873 (%11); 366 isimli bina; 2.314 yol, `lanes` 192 (%8), `width` 7; `natural=tree` 139; coastline 7 way; ferry route 15; T3 Kadıköy–Moda tramvay relation'ı var.
- ✅ Overture 2026-11-18.0: 8.244 bina (7.754 OSM + 490 Microsoft ML); `height` 16, `num_floors` 847, `roof_shape` 20.
- ✅ Altın sahne kutusunda 1.310 OSM binası.
- ✅ Google Open Buildings 2.5D Temporal Türkiye'yi kapsamıyor.
- ✅ "İTÜ İstanbul Bina Atlası", İTÜ Earth3Bee Lab'in GBA görselleştirmesi; ayrı veri seti değil.
- ✅ İBB açık veri portalında bina ayak izi, kat sayısı, DEM, ortofoto yok; IETT GTFS ve toplu taşıma GTFS var; Şehir Hatları için yalnızca sefer sayıları.
- ✅ İBB 3B İstanbul: ArcGIS JS + I3S mesh, anahtarlı gateway (doğrudan erişim 401).
- ✅ Open-Meteo CORS açık; MET Norway CORS açık ama User-Agent şartı nedeniyle proxy gerekebilir (⚠️).

### Teknoloji
- ✅ three.js r187 (2026-10-30). `WebGPURenderer` belgede hâlâ "deneysel"; `onBeforeCompile`, `ShaderMaterial`, `EffectComposer` desteklenmiyor; `WebGLRenderer` bakımda.
- ✅ WebGPU (caniuse): Chrome/Edge/Android Chrome ve iOS Safari 26+ destekli; macOS Safari kısmi; Firefox varsayılan kapalı.
- ✅ Copilot fiyatları (1M token, giriş/çıkış): GPT-6.3 Astra $8/$40; Opus 5.5 $4/$20; Sonnet 5.5 ve GPT-6.2 Sol $2/$10; GPT-6 Luna ve Haiku 5.5 $0,10/$0,50.
- ✅ Copilot CLI: `-p`, `--output-format json`, `--model`, `--effort`, `--max-ai-credits`, `--session-id`, `-w`, `--allow-tool`/`--deny-tool`, `--assisted-approval`, `--decision` (preview), `copilot workflow run` (preview).

### Referans projeler
- ✅ Gemlik Live: three ^0.180, Vite, TS; tek JSON, ana thread'de kurulum, tiling/LOD/worker yok, ~1,8k bina sınırı; yükseklikler tahmini; `onBeforeCompile` tabanlı materyaller (WebGPU yoluna taşınmaz). Yeniden kullanılacaklar: veri hattı sözleşmesi, provenance, seed'li çeşitlilik, güneş hesabı, kıyı → deniz poligonu.

## Test cihazları
- iPhone 14 (iOS sürümü bilinmiyor)
- MacBook Pro M3, 16 GB (Chrome, Safari, Firefox)

## Bütçe politikası (2026-12-13, kullanıcı onayı)
- 🟢 K12 Görev bütçeleri kaliteyi kısıtlamayacak düzeyde tutulur (1 kredi = $0,01). Varsayılan görev toplamı: mekanik 40, standart 100, grafik 200, mimari 250. Grafik işler Astra 6.3 + high effort.
  - Gerekçe: ilk 6 denemenin 4'ü 30–50 kredilik bütçeye takıldı; deneme başına gerçek maliyet 30–45 kredi.
