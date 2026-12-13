# A2 — Altın kameralar ve K9 hava matrisi

[Referans dizini](shots/baseline/) (`reports/shots/baseline/`): 12 `golden` ve
14 `weather` PNG. Dosya adları `<kamera>-desktop.png` ve `<kamera>-mobile.png`.
[Kameralar](../scripts/shots/cameras.json) `seed=1` ile sabit; dar ekranda
konum ve hedef değişmeden gerektiğinde dikey görüş açısı genişliyor.

## §7 — Görüntü dizini ve sayaçlar

Chromium, WebGL2 / SwiftShader. Bağlantılar **çizim çağrısı / üçgen** sayısını
ve ilgili kareyi gösterir. Saatler İstanbul saatidir.

| Kamera | Saat ve hava | Masaüstü (1440 × 900) | Mobil (390 × 844 CSS px) |
|---|---|---:|---:|
| 1. Denizden panorama | 17.00 açık | [63 / 56.227](shots/baseline/panorama-desktop.png) | [48 / 48.392](shots/baseline/panorama-mobile.png) |
| 2. Boğa ve Altıyol | 12.00 açık | [39 / 373.434](shots/baseline/altiyol-desktop.png) | [36 / 372.400](shots/baseline/altiyol-mobile.png) |
| 3. Çarşı içi | 12.00 açık | [63 / 450.795](shots/baseline/carsi-desktop.png) | [54 / 444.894](shots/baseline/carsi-mobile.png) |
| 4. Rıhtım | 21.00 açık | [60 / 109.765](shots/baseline/rihtim-desktop.png) | [40 / 87.329](shots/baseline/rihtim-mobile.png) |
| 5. İskele meydanı | 17.00 yağmur | [61 / 212.907](shots/baseline/iskele-desktop.png) | [51 / 200.875](shots/baseline/iskele-mobile.png) |
| 6. Tam kuşbakışı | 14.00 açık | [59 / 49.540](shots/baseline/golden-overview-desktop.png) | [59 / 49.540](shots/baseline/golden-overview-mobile.png) |

Gece iki karede de yanaşan vapurun iki ucu ve suya yansıyan ışıklar görünür.
Otobüs simülasyonu A3’e ait. Kuşbakışında kamera 1.060 m’den dik bakıyor;
mobilde alanın doğu ve batı uçlarını korumak için üstte ve altta boşluk kalıyor.

K9 matrisi 5. kadrajı ve 17.00 saatini sabit tutar. `weather-rain` ile
`iskele` aynı koşulu farklı dosya adlarıyla kaydeder.

| K9 | Masaüstü | Mobil |
|---|---:|---:|
| Açık | [60 / 208.107](shots/baseline/weather-clear-desktop.png) | [50 / 196.075](shots/baseline/weather-clear-mobile.png) |
| Parçalı bulutlu | [60 / 208.107](shots/baseline/weather-partly-desktop.png) | [50 / 196.075](shots/baseline/weather-partly-mobile.png) |
| Kapalı | [60 / 208.107](shots/baseline/weather-overcast-desktop.png) | [50 / 196.075](shots/baseline/weather-overcast-mobile.png) |
| Yağmurlu | [61 / 212.907](shots/baseline/weather-rain-desktop.png) | [51 / 200.875](shots/baseline/weather-rain-mobile.png) |
| Sağanak / fırtına | [61 / 212.907](shots/baseline/weather-storm-desktop.png) | [51 / 200.875](shots/baseline/weather-storm-mobile.png) |
| Karlı | [61 / 210.007](shots/baseline/weather-snow-desktop.png) | [51 / 197.975](shots/baseline/weather-snow-mobile.png) |
| Sisli | [60 / 208.107](shots/baseline/weather-fog-desktop.png) | [50 / 196.075](shots/baseline/weather-fog-mobile.png) |

## §8 — Tanınabilirlik ve açık değerlendirmeler

1. **Panorama:** Alçak gün ışığında uzun iskele, sarı bacalı vapur ve kıyıdan
   yükselen sık yapı dokusu birlikte okunuyor. Mobilde kıyının daha kısa bir
   kesimi görünüyor. Çarşı tek tek yapılardan çok siluetiyle seçiliyor.
2. **Altıyol:** Eğik baş, boynuzlar ve bronz gövde siyah-beyaz çiçekli mozaik
   üzerinde belirgin. Mobilde kavşak kolları daralsa da heykel bütün kalıyor.
3. **Çarşı:** Dar sokağın iki yanında çizgili tenteler, vitrinler ve balkonlar
   derinlik veriyor. Mobilde de sokak ekseni açık. Belirgin bir yer işareti
   olmadığından burayı başka çarşılardan ayırmak ilk iki kareye göre daha zor.

**İnsan görsel onayı açık.** Kadıköy’ü bilen birinin ilk üç kareyi tanıması
henüz doğrulanmadı. SSIM ≥ 0,98 yalnızca referansla benzerliği sınar.

## Taslak bütçelerle karşılaştırma

İki setteki en yüksek sabit kare değerleri / [taslak üst sınırlar](../docs/architecture.md):

| Ölçüm | Masaüstü | Mobil |
|---|---:|---:|
| Çizim çağrısı | 63 / 400 | 59 / 200 |
| Üçgen | 450.795 / 3.000.000 | 444.894 / 1.000.000 |
| İlk yükleme | 0,587 MB / 15 MB | 0,587 MB / 15 MB |
| Çizim piksel oranı | 1 / 2 | **2 / 1,5 — aşıyor** |

Üretim önizlemesinde iki temiz tarayıcı bağlamında `__kl.ready` anına kadar
Navigation ve Resource Timing `transferSize` toplamı profil başına **587.157 bayt**.
HTML, ana ve ortak JS, manifest ve 16 karo dahil; açılmış gövde toplamı
1.347.413 bayt. [Karo toplamı](s2-compile.md) tek başına 291.000 bayt.

Mobil emülasyonda cihaz DPR’si 3, çizim tamponu oranı 2. Mobil taslak sınırı
aşılıyor; uygulama ayarı değiştirilmedi. **Cihaz FPS ölçümü açık:** yazılım
render’ı M3’te 60 FPS veya iPhone 14’te ≥ 30 FPS hedefini doğrulamaz.
