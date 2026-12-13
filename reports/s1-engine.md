# S1 — Motor spike'ı

Sahne (`spikes/s1/`): 3.000 bina (BatchedMesh), 50.000 instanced pencere modülü, 200 araç (morph target ile GPU'da hareket), deniz ve zemin düzlemi, 2048² gölgeli güneş. Ortografik kamera, sabit 1280×720 çizim boyutu.
Ölçüm: 60 kare ısınma + 600 kare. Sekme gizlenirse ölçüm iptal olur.

## Nasıl ölçülür
1. `npm run dev -- --host` (iPhone için Mac ile aynı Wi-Fi; terminaldeki `Network` adresini kullan).
2. Her yapılandırma için ayrı aç, sekmeyi ön planda tut, ~15 sn bekle:
   - `/spikes/s1/?mode=gpu` — WebGPURenderer (WebGPU)
   - `/spikes/s1/?mode=fallback` — WebGPURenderer (forceWebGL)
   - `/spikes/s1/?mode=gl` — WebGLRenderer
3. Ekrandaki değerleri tabloya yaz. Aynı yapılandırmayı 2 kez ölç, daha kötüsünü yaz.
4. Ekran yenileme hızına kilitli değerler (ör. tam 16,67 ms) "≤ vsync" demektir; asıl karşılaştırma p95 ve takılmalardır.

## Sonuçlar
| Cihaz / tarayıcı | Mod | Ortalama ms | p95 ms | Draw call | Üçgen | GPU belleği | Açılış ms |
|---|---|---|---|---|---|---|---|
| MacBook M3 / Chrome | gpu | | | | | | |
| MacBook M3 / Chrome | fallback | | | | | | |
| MacBook M3 / Chrome | gl | | | | | | |
| MacBook M3 / Safari | gpu | | | | | | |
| MacBook M3 / Safari | gl | | | | | | |
| MacBook M3 / Firefox | fallback | | | | | | |
| MacBook M3 / Firefox | gl | | | | | | |
| iPhone 14 / Safari | gpu | | | | | | |
| iPhone 14 / Safari | fallback | | | | | | |
| iPhone 14 / Safari | gl | | | | | | |

## Karar ölçütü (K4)
`fallback` (WebGL2 yolu) `gl`'den en fazla %20 yavaşsa (p95) WebGPURenderer kalır. Aksi hâlde karar yeniden değerlendirilir.

## Bilinen sınırlar
- Araçlar tek birleşik mesh ve tek morph hedefiyle hareket ediyor; gerçek simülasyonda instance başına GPU animasyonu kullanılacak.
- Pencereler yalnızca bir cepheye diziliyor; çizim maliyeti gerçek dağılımı temsil eder, görünüm temsil etmez.
