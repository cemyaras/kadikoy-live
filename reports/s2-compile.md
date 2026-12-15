# S2 — Altın sahne

K3 yüksekliği saçak kotunu belirler. Eğimli çatılar bu kotun üzerine çıkar.
İşaretlenen yaya geçidi sayısı 21. Kıyı uzaklık alanı 419 ortak köşeden örneklenir.
`npm run compile -- --area golden` · © OpenStreetMap katkıcıları (ODbL), 2026-12-13T00:00:00Z.
GeoParquet: EPSG:32635; sahne orijini (doğu, kuzey): 670396.228, 4539762.050 m.
Manifest sınırları [minX, minZ, maxX, maxZ], X doğu, Z güney. Tek LOD, GLB + EXT_meshopt_compression.
Bina AO (COLOR_0, doğrusal RGB): 133–255 / 255.
Mini harita: minimap.png, 2 m/piksel, 13190 bayt (ODbL).
Ayrı arazi: FABDEM V1-2 (CC BY-NC-SA 4.0), 147 × 127 float32, 0.00–29.98 m; 74676 bayt.

**16 karo** (250 × 250 m), toplam **1001492 bayt**.

| Karo | GLB (bayt) |
|---|---:|
| -2_-2 | 17028 |
| -2_-1 | 84476 |
| -2_0 | 34948 |
| -2_1 | 5476 |
| -1_-2 | 35548 |
| -1_-1 | 131980 |
| -1_0 | 164544 |
| -1_1 | 36968 |
| 0_-2 | 39888 |
| 0_-1 | 135844 |
| 0_0 | 133212 |
| 0_1 | 34420 |
| 1_-2 | 10096 |
| 1_-1 | 71812 |
| 1_0 | 44772 |
| 1_1 | 20480 |

## Bina yükseklikleri (karo kesiminden önce)

| height_source | Adet |
|---|---:|
| osm_height | 1 |
| osm_levels | 85 |
| gba | 0 |
| rule | 1224 |

GBA lisans onayı beklediği için kullanılmadı. OSM yüksekliği veya kat sayısı yoksa
bina tipi ve OSM kimliğiyle belirlenen kat sayısı kullanıldı (3,2 m/kat).
Ayak izi olmayan nokta binalar dahil edilmedi.

## Özel objeler

Yükseklik sayıları kanoniktir. Karo kesiminden önce yalnızca şu gri kütleler çıkarıldı (merkez X, Z):

- `way/102190096`: -343.01, -33.21 m
- `way/102190099`: 32.45, 44.89 m
- `way/560203763`: -235.93, -171.86 m
- `way/694298362`: -55.89, 52.86 m
