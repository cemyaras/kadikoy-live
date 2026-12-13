# S2 — Altın sahne gri kutu

`npm run compile -- --area golden` · © OpenStreetMap katkıcıları (ODbL), 2026-12-13T00:00:00Z.
GeoParquet: EPSG:32635; sahne orijini (doğu, kuzey): 670396.228, 4539762.050 m.
Manifest sınırları [minX, minZ, maxX, maxZ], X doğu, Z güney. Tek LOD, GLB + EXT_meshopt_compression.
Bina AO (COLOR_0, doğrusal RGB): 133–255 / 255.

**16 karo** (250 × 250 m), toplam **291000 bayt**. GIS ve derleme: **1.73 sn**.

| Karo | GLB (bayt) |
|---|---:|
| -2_-2 | 5868 |
| -2_-1 | 15492 |
| -2_0 | 5548 |
| -2_1 | 1280 |
| -1_-2 | 12436 |
| -1_-1 | 49068 |
| -1_0 | 23248 |
| -1_1 | 7768 |
| 0_-2 | 14076 |
| 0_-1 | 45636 |
| 0_0 | 44944 |
| 0_1 | 13596 |
| 1_-2 | 5488 |
| 1_-1 | 21504 |
| 1_0 | 14856 |
| 1_1 | 10192 |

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
