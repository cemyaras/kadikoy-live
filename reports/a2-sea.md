# A2 — Deniz ve iskeleye yanaşan vapur

TSL dalgaları `sea` yüzeyinin dünya X/Z koordinatlarında hesaplanıyor.
Kıyı poligonu ve Y = 0 su çizgisi değişmedi. Deniz rengi ve ufuk ortamdan,
parıltı yönü güneşten geliyor. Gece salon ışıkları gövde çevresinde yansıyor.

## Yanaşma ve açıklık

Çift uçlu vapur tek mesh (6.508 üçgen, 58,4 × 14,5 m). Döngü 120 sn:
48 sn yaklaşma, 24 sn bekleme, 48 sn açılma. Açık uçta hız sıfıra iner ve
vapur yönünü değiştirmeden geri gelir. 21.00 çekiminde merkezin bağlantıya
uzaklığı yaklaşık 30 m; 21.00.22–21.00.46 arasında merkez `ferryBerth.position`
üzerinde (X −256,128; Z −158,192 m). Dalga ve hareket aynı simülasyon
saniyesine bağlı; sabit kamerada ardışık kareler piksel düzeyinde eşleşti.

Beklemede modellerin sınırlarını vapurun yerel eksenlerinde ölçtüm.
Modern iskelenin en dış noktası X = −7,78 m, vapurun yakın kenarı
X = −7,25 m: **en az 0,53 m açıklık** var. Vapur iskeleye paralel kalıyor;
açılırken 68 m boyunca ilerleyip bordürden 12 m daha uzaklaşıyor.

## Altın sahne — WebGL2

- **Masaüstü (1440 × 900):** Gece Rıhtım'da gövdeyle modern platform
  arasındaki su ve ışık yansımaları kesintisiz. Kuşbakışında vapur kıyıdan
  ayrı, iskelenin deniz tarafında. Yağmurlu İskele'de dalgalar döşemeye taşmıyor.
- **Mobil (390 × 844):** Gece Rıhtım'da vapurun iki ucu da kadrajda.
  Solda görünen platform köşesiyle koyu gövde arasında su şeridi kalıyor;
  arkadaki kıyı gövdeden ayrılıyor. Dar panoramada vapur kadraj dışında.

İki profilde de görünen su yüzeyinde karo dikişi veya kıyıyla kesişme
görülmedi. Altın kameralar yaklaşmayı gösteriyor; bekleme açıklığı sabit
çekimden değil, yukarıdaki geometri ölçümünden geliyor.
