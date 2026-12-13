# A2 — İstanbul saati ve K9 hava çekimleri

Normal görünüm İstanbul saatini (`Europe/Istanbul`) izler. Kutuyu kaldırınca manuel saat seçilir.
`t` ondalık saattir (`17.5` → 17:30). `cam` varsa arayüz gizlenir; saat, hava, yağış ve deniz
ilk kareden sabittir. Çekimde `t` yoksa 10:00, `weather` yoksa açık hava kullanılır.

İskele, 17:00, aynı kamera ve seed. Y′: 640 × 400 WebGL2 çekiminde ortalama parlaklık (0–255).

| Çekim URL'si | Görüş | Y′ | Görsel fark |
|---|---:|---:|---|
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=clear` | 1650 m | 129,6 | Açık gök, sıcak ufuk, uzun gölgeler ve morumsu deniz |
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=partly` | 1400 m | 135,1 | Parçalı bulutlar, daha az turuncu akşam ışığı |
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=overcast` | 1050 m | 135,1 | Kapalı gök, zayıf doğrudan ışık, gri yeşil su |
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=rain` | 620 m | 113,5 | Yağmur çizgileri, koyulaşan deniz ve puslu arka sıralar |
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=storm` | 325 m | 91,7 | Daha eğik ve sık sağanak, karanlık gök |
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=snow` | 450 m | 158,1 | Yavaş savrulan beyaz taneler, soğuk ve açık tonlar |
| `/?webgl=1&cam=-250,39,-190,-165,0,-65,50&t=17&seed=1&weather=fog` | 120 m | 173,3 | Yağışsız sis, ufukla birleşen deniz, yalnız yakın siluetler |

Parçalı ve kapalı havanın ortalama parlaklığı aynı yuvarlanıyor; kanal başına ortalama
mutlak fark 7,03/255. Yağmur ve sağanak 4.800, kar 1.900 ek üçgen kullanıyor.

**Görev notu:** Deniz tonu anlık değişiyor. Kapsam dışındaki `src/render/sea/index.ts`
dalga parıltısının güneş şiddetini yalnızca malzeme kurulurken alıyor.
