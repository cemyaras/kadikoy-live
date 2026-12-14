# A2 — Altın sahnede arazi

**Kot aralığı 0,00–29,98 m.** [K13 profilinin](a2-terrain-data.md) yaklaşık uçlarında
`heightAt(-213.61, 43.83)` Rıhtım'da 1,62 m, `heightAt(262.01, -133.82)`
Altıyol yönünde 18,99 m verdi: 508 m'de **+17,37 m**. Boğa çevresinde
`heightAt(293.05, 77.8)` 19,01 m. Bunlar ölçülmüş sokak kotları değil;
30 m kaynak verinin 5 m aralıklı, yumuşatılmış örnekleri.

## Karo ve yükseklik alanı

[16 karonun](s2-compile.md) GLB toplamı **291.000 → 708.788 bayt**
(+417.788 bayt, +%143,6). Ayrı `terrain.bin` 74.676 bayt; karolar ve alan
birlikte 783.464 bayt. Bu toplamlara manifest ve uygulama kodu dahil değil.

Manifest v2'de `terrain` güneybatıdaki `(x0, z0)` düğümünü, hücre boyunu,
boyutları, kaynağı ve lisansı bildirir. 147 × 127 little-endian float32
örnek batıdan doğuya, satırlar güneyden kuzeye (−Z) ilerler. K7 gereği
FABDEM V1-2 (CC BY-NC-SA 4.0) kotları OSM (ODbL) karolarına yazılmaz.
Tarayıcı, ilk çizimden önce katmanları birleştirir.

Kara ve yollar aynı 5 m hücrelerin merkezden bölünmüş yüzlerine kırpılır.
Deniz ve ortak kıyı köşeleri 0 m'dedir. Yol, çizilen üçgen yüzeyi 6 cm
yukarıdan izler; `heightAt` ise hücre içinde bilineer örnekler. Bina parçaları
karo sınırlarında aynı tabanı ve çatıyı kullanır: taban ayak izinin en düşük
kotu, çatı alan ağırlıklı ortalama kot + K3 yüksekliğidir.

## Altın kameralar

Chromium WebGL2 / SwiftShader, `npm run shots -- --cams golden`.
Her hücre **çizim çağrısı (fark) / üçgen (fark)**; farklar [düz sahneye](a2-golden.md)
göre. Masaüstü 1440 × 900, mobil 390 × 844 CSS px. Sayaçlar tüm kareyi
kapsar; kamera yüksekliği, görünürlük ve detay seviyesi de farkı etkiler.
Referans görüntüler değiştirilmedi.

| Kamera | Masaüstü | Mobil |
|---|---:|---:|
| Panorama | 62 (−1) / 149.444 (+93.217) | 45 (−3) / 123.771 (+75.379) |
| Altıyol | 35 (−4) / 379.317 (+5.883) | 32 (−4) / 375.053 (+2.653) |
| Çarşı | 62 (−1) / 475.376 (+24.581) | 53 (−1) / 457.560 (+12.666) |
| Rıhtım | 60 (0) / 161.357 (+51.592) | 40 (0) / 115.494 (+28.165) |
| İskele | 61 (0) / 259.318 (+46.411) | 51 (0) / 234.208 (+33.333) |
| Kuşbakışı | 59 (0) / 152.428 (+102.888) | 59 (0) / 152.428 (+102.888) |

**Rıhtım:** Gece kıyının gerisindeki ışıklı yapı sıraları solda yükseliyor.
Ancak yol karanlıkta kalıyor; eğimi bina yüksekliklerinden ayırmak zor.
Mobilde vapur kadrajı dolduruyor ve yokuş daha da az seçiliyor.

**Altıyol:** Masaüstünde sağdaki yolun kavşaktan yukarı çıkışı ve soldaki
zeminin alçalması okunuyor. Mobilde sağ kol büyük ölçüde kadraj dışında;
eğim daha belirsiz. Boğa ve mozaik görünmüyor, yüksek kotlarda cepheler
çıplak, Çarşı'da bazı balkonlar zemin seviyesinde. Cephe, sokak eşyası,
simge ve iskele kotları T-0022'ye, ayrıntılı rıhtım duvarı T-0028'e kaldı.
