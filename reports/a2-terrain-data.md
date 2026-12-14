# A2 arazi verisi (FABDEM V1-2)

Üretim: `uv run --with-requirements pipeline/requirements.txt python -m pipeline.terrain`. Kaynak: N40E029_FABDEM_V1-2.tif (https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn/N40E020-N50E030_FABDEM_V1-2.zip), zip'ten HTTP Range ile çekildi. Lisans CC BY-NC-SA 4.0 (ODbL katmanlardan ayrı dosya, K7).

## Çıktı

- `data/canonical/golden/terrain.bin` + `terrain.json`; 147×127 float32, hücre 5 m, EPSG:32635, birim m.
- Orijin (güneybatı örnek noktası): (670031.2, 4539447.0); sahne orijini (670396.228, 4539762.050) ızgara düğümüdür.
- Yükseklik 0.0…30.0 m; kara oranı 0.91; sha256 `3a2097ab3a4fe0d9…`.
- İşlem: 150 m tamponlu kırpma, bilineer örnekleme, Gauss σ=12 m yumuşatma, kıyıdan 20 m içinde kara 0 m'den başlar; deniz ≤ 0 m.

## Kıyı çizgisi

149 kıyı örneğinde (en küçük / en büyük / ortalama):

- Ham FABDEM yüksekliği: 0.04 / 0.78 / 0.37 m (0 m'den sapma, ham kaynak–kıyı farkı).
- Üretilen arazi: 0.00 / 0.06 / 0.02 m (hedef 0 m).

## Eğim (kara hücreleri)

| Birim | En küçük | En büyük | Ortalama |
|---|---|---|---|
| derece | 0.01 | 9.85 | 2.87 |
| % | 0.01 | 17.37 | 5.02 |

## OSM kontrol noktaları (`ele`, `incline`)

Sahne kutusunda 0 `ele` düğümü, 16 `incline` yolu bulundu.

`incline` yolları: way/828832045 (0%), way/828832049 (0%), way/828832050 (0%), way/828832053 (0%), way/828832056 (up), way/828832059 (up), way/828832060 (0%), way/828832061 (up), way/828832063 (0%), way/828832064 (up), way/828832065 (0%), way/829190513 (down), way/1101862532 (up), way/1575904204 (0%), way/1575904205 (0%), way/1575904206 (0%) (yalnızca kaydedildi; eğimle eşleştirilmedi).

## Rıhtım–Altıyol yükseliş profili

Uç noktalar yaklaşık: (29.0232, 40.9909) → (29.0289, 40.9924) (boylam, enlem); düz hat 508 m, toplam yükseliş +17.4 m, ortalama eğim %3.4.

| Mesafe (m) | Yükseklik (m) |
|---|---|
| 0 | 1.6 |
| 46 | 2.3 |
| 92 | 2.7 |
| 138 | 4.5 |
| 185 | 5.4 |
| 231 | 6.6 |
| 277 | 10.6 |
| 323 | 12.9 |
| 369 | 14.4 |
| 415 | 15.7 |
| 462 | 17.9 |
| 508 | 19.0 |

## Bilinen sınırlamalar

- Kaynak çözünürlüğü 30 m; örnekleme ve yumuşatma ayrıntı eklemez, kaldırım/rampa/istinat kotları yoktur.
- ML bina/ağaç çıkarımı artıklar bırakabilir (yoğun binalı hücrelerde tümsek/çukur); rıhtım ve mendirek kaba kalır.
- Kıyı kotu OSM çizgisine göre 20 m içinde 0 m'ye eritilir; orada eğim yapay olabilir.
- Profil uç noktaları yaklaşık koordinatlardır; gerçek Rıhtım/Altıyol noktalarıyla doğrulanmadı.
