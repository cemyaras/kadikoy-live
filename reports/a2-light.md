# A2 — Altın sahne aydınlatması

**S2 bake:** Bina köşelerinde doğrusal AO çarpanı **133–255 / 255** (0,522–1,000).
Tabanda %22 karartmaya, 12 m içindeki en çok örten duvarın mesafe, yön ve
yükseliş açısına göre en fazla %26 eklenir. Bütün karolar aynı duvar dizinini
kullanır; 250 m ızgaranın kesim duvarları örtücü değildir. Sentetik kesitte
iki parçanın ortak taban ve çatı köşelerinde aynı değer ölçüldü.

`COLOR_0` normalize RGBA8 (alfa 255), `EXT_meshopt_compression` ile saklanır.
16 karonun toplamı 245.992 → 292.412 bayt. Malzeme adları ve üçgen indisleri
değişmedi; S3 sahnede 604 apartman oluşturdu.

## Sabit kameralar

- **12.00, Altıyol ve Çarşı:** Açık gök, kısa gölgeler; Çarşı'da binanın
  gölgesi yola düşüyor. Okr cephelerle çizgili tenteler gölgede de ayrışıyor.
- **17.00, panorama:** Batıdan gelen alçak ışık kıyı cephelerini turuncuya
  çeviriyor; uzun gölgeler ve sıcak ufuk belirgin. Yağmurlu iskelede aynı
  saatte ışık zayıflıyor, görüş 620 m'ye iniyor ve arka sıralar gri sise karışıyor.
- **21.00, Rıhtım:** Gökyüzü ve deniz lacivert; iskele ve çatı siluetleri
  seçiliyor. Yerel aydınlatma olmadığı için dükkân ayrıntıları karanlık.
- **14.00, kuşbakışı:** Yol ve bina kesitleri dış sınırda deniz rengine
  yumuşak geçiyor. Alanın biçimi hâlâ seziliyor; su üzerinde parlak çerçeve
  veya iç karo sınırlarında düzenli koyu çizgi görünmüyor.

## Sayaçlar

`npm run shots -- --cams golden`, aynı altı kamera, önce → sonra.
Her hücre **draw call / üçgen**. WebGL2 (Chromium, SwiftShader) yazılım
render'ı; FPS bir cihaz ölçümü değildir.

| Kamera | Masaüstü | Mobil |
|---|---:|---:|
| panorama | 56 / 439852 → 57 / 441836 | 33 / 434578 → 34 / 436562 |
| altiyol | 61 / 527478 → 62 / 529462 | 41 / 522936 → 42 / 524920 |
| carsi | 47 / 592268 → 48 / 594252 | 39 / 590203 → 40 / 592187 |
| rihtim | 46 / 437034 → 47 / 439018 | 34 / 431030 → 35 / 433014 |
| iskele | 48 / 438115 → 49 / 440099 | 33 / 430042 → 34 / 432026 |
| golden-overview | 59 / 440093 → 60 / 442077 | 39 / 435869 → 40 / 437853 |

Her iki profilde de sabit kare farkı **+1 draw call, +1.984 üçgen** (gökyüzü).
Tek 2048² PCF gölge haritası S2 bina kütlelerinden üretiliyor; S3 cepheleri
gölge alıyor. Harita yalnızca ortam güncellendiğinde yenilendiğinden ilk
gölge geçişinin maliyeti bu sabit kare sayaçlarına dahil değil. Post-process yok.
