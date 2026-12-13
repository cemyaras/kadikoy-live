# A2 — Ağaç ve sokak eşyası

Altın sahne, `seed=1`: **303 temsili yerleşim**. Yeni POI yok.

| Tür | Adet | Görünürlük |
|---|---:|---|
| Çınar | 82 | L0/L1 |
| Ihlamur | 70 | L0/L1 |
| Durak | 2 | L0 |
| Sokak lambası | 21 | L0 |
| Simit tezgâhı | 9 | L0 |
| Kedi evi | 8 | L0 |
| Baba | 111 | L0 |

S2’de birleşik yol yüzeyi OSM kimliği taşımıyor. Karo kesitleri atlandı;
yönlü sınır kenarının uçları ve örnek sırası yerel özellik kimliğini oluşturuyor.
Aynı seed ile plan tekrarlandı, seed 2 ile değişti. Yol, deniz ve bina çatı
izdüşümlerine karşı taban payı denetlendi. Merkez ve çevredeki 16 noktadan
atılan 5.151 düşey ışının tamamı ilk olarak karaya değdi. Kapı verisi olmadığı
için eşya ile tüm cepheler arasında en az 2,4 m bırakıldı. İskeleler, cami,
kilise ve Boğa çevresi 25–55 m yarıçaplarla korundu.

## Gündüz ve gece

WebGL2, `?seed=1&webgl=1&t=12` ve `t=21`; yakın kontroller için `cam` değerleri:

- `-152,3,-142,-160.6,1.6,-138,52`: Rıhtım durağının bankı ve sarı saçak şeridi
  yol dışında. Arkada açık gövdeli geniş çınar ve koyu gövdeli, sarı-yeşil,
  daha dar ıhlamur ayrılıyor.
- `-139,3,-81,-145.7,2.7,-85.6,60`: öğlen lamba sönük; gece başlık ve zeminde
  yumuşak kenarlı sodyum lekesi var. İkisi de `night` ile değişiyor; ek ışık yok.
  Sabit `rihtim` kamerası L0 dışında, kıyıda yalnız ağaçlar görünüyor.
- `-106,1.8,137,-108.5,1,142,48` ve `-136,1,121,-134.4,0.5,118.1,46`:
  öğlen Çarşı’da çizgili tezgâh ile kedi evi ve kabı yolun dışında.
  Sabit mobil Çarşı kadrajı dar sokağa bakıyor; tezgâh kameranın arkasında.

Kamera hareketinde eşya 60 m altında, ağaçlar 350 m dahil etkin.
Çarşı → kuşbakışı → Çarşı geçişinde etkin yerleşim sayısı 149 → 0 → 149 oldu.

## Mobil çizim maliyeti

390 × 844, WebGL2 / SwiftShader. Toplamlar `shots -- --cams golden` çıktısı;
katman farkı aynı kameralarda sokak havuzları açık ve kapalı çizilerek ölçüldü.
Sayaçlar cihaz FPS ölçümü değildir.

| Kamera | Toplam çağrı | Toplam üçgen | Ek çağrı | Ek üçgen |
|---|---:|---:|---:|---:|
| panorama | 42 | 68.215 | 3 | 28.968 |
| altiyol | 55 | 407.237 | 3 | 14.484 |
| carsi | 54 | 444.894 | 4 | 61.326 |
| rihtim | 40 | 87.329 | 3 | 43.026 |
| iskele | 43 | 193.887 | 3 | 52.398 |
| golden-overview | 33 | 25.048 | 0 | 0 |

Rıhtım gece yakın planında dokuz etkin lamba ve dokuz zemin lekesiyle
katmanın tamamı 6 ek çağrı ve 60.010 ek üçgen üretti.
