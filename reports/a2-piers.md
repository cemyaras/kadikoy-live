# A2 — Kadıköy iskeleleri

Konumlar S2’nin 2026-12-13T00:00:00Z kesitinden (© OpenStreetMap katkıcıları,
ODbL). EPSG:32635 orijini E 670396,228 / N 4539762,050 m; X doğu, Z güney.
Derleyicinin kısa konum özetindeki ayak izi merkezleri ve ana kenarlar kullanıldı.
Tarihi/modern ayrımı ve mimari ayrıntılar sanat rehberine göre yorumlandı.

| Model | OSM eşleşmesi | Merkez (X, Z), m | Yön |
|---|---|---|---|
| Tarihi | `way/102190096` Kadıköy (Beşiktaş) İskelesi | −343,01 / −33,21 | Batı sınırında kesilen izin uzun cephesi kıyıya paralel, kemerler kuzeybatıya bakıyor. |
| Modern | `way/560203763` Kadıköy İskelesi | −235,93 / −171,86 | Yaklaşık 82 × 18 m yapı, mendirek boyunca kuzeybatıya uzanıyor. |

`compiler/landmarks/index.ts` ortak eşlemesinden yalnızca bu iki bina kimliği
karo kesiminden önce çıkarıldı. Modern yapının X = −250 m kesitinde ikinci
bir kütle kalmadı. Kanonik 1.310 bina, yollar ve kıyı korunuyor. İki model
toplam 10.588 üçgen; her biri tek mesh.

## Su çizgisi ve yanaşma

Su Y = 0. Tarihi ve modern platformların deniz kenarları sırasıyla
−0,25…+0,59 m ve −0,30…+0,76 m aralığında; döşemeler suyla eş düzlemli değil.
`piers.ts` içindeki `ferryBerth.position` vapur merkezidir: (−256,128; 0; −158,192) m.
`direction` açık denize doğru, bordüre paralel birim vektördür (−0,852; 0; −0,524).
Merkez S2 deniz poligonu içinde, kıyıdan 8,72 m açıkta. Merkezden kıyıya
dik ışın modern platforma 8 m’de değdi; korkulukta karşısında 6 m açıklık var.

## Sabit çekimler — WebGL2

- **Panorama, 17.00:** Masaüstünde solda uzun düz çatı, sağda kırmızı kırma çatı
  ve kubbe ayrışıyor. Tarihi iskelenin batı ucu kadraj kenarında sise karışıyor.
- **İskele, yağmur, 17.00:** Ön planda modern iskelenin kara bağlantısı,
  korkuluk ve can simitleri görünüyor. Tarihi iskele bu açının dışında.
- **Rıhtım, 21.00:** Sağda sıcak kemerler ve kubbe kasnağı, solda daha loş
  yatay pencere bantları seçiliyor. Platformlarla su arasında boşluk görünmüyor.

Mobilde üç dar kadraj da modern platformun yalnızca bir bölümünü gösteriyor;
tarihi iskele bu karelerden doğrulanamıyor. Görünen su çizgilerinde döşemeye
taşan su, üst üste binen gri kütle veya karo dikişi görülmedi.
