# S2 — Altın sahne gri kutu

`npm run compile -- --area golden` · © OpenStreetMap katkıcıları (ODbL), 2026-12-13T00:00:00Z.
GeoParquet: EPSG:32635; sahne orijini (doğu, kuzey): 670396.228, 4539762.050 m.
Manifest sınırları [minX, minZ, maxX, maxZ], X doğu, Z güney. Tek LOD, GLB + EXT_meshopt_compression.
Bina AO (COLOR_0, doğrusal RGB): 133–255 / 255.
Mini harita: minimap.png, 2 m/piksel, 13192 bayt (ODbL).
Ayrı arazi: FABDEM V1-2 (CC BY-NC-SA 4.0), 147 × 127 float32, 0.00–29.98 m; 74676 bayt.

**16 karo** (250 × 250 m), toplam **708788 bayt**. GIS ve derleme: **4.61 sn**.

| Karo | GLB (bayt) |
|---|---:|
| -2_-2 | 11976 |
| -2_-1 | 46820 |
| -2_0 | 28784 |
| -2_1 | 5124 |
| -1_-2 | 26516 |
| -1_-1 | 109156 |
| -1_0 | 93924 |
| -1_1 | 23144 |
| 0_-2 | 27764 |
| 0_-1 | 100512 |
| 0_0 | 96876 |
| 0_1 | 26184 |
| 1_-2 | 9696 |
| 1_-1 | 50200 |
| 1_0 | 36276 |
| 1_1 | 15836 |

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
