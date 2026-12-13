# A2 — Apartman ve tarihi Çarşı dağıtımı

Altın sahne, seed 1, WebGL2. `tests/facade-lod.spec.ts` sabit Çarşı kamerasında
planları, kütlelerin LOD işaretlerini ve yakın modüllerin havuz atamalarını sayar.
L2 de uygulanmış sayılır; L0 sütunu kamera kırpmasından önceki bina sayısıdır.

| Tip | Uygun | Uygulanan | Çarşı L0 |
|---|---:|---:|---:|
| Apartman (4–10 kat) | 806 | 806 | 23 |
| Tarihi dükkân (2–3 kat) | 71 | 71 | 18 |
| Toplam | 877 | 877 | 41 |

**Dışlamalar** (ilk uyan neden): 14 özel obje koruması, 11 kat aralığı dışında,
225 Çarşı dışındaki alçak yapı, 128 alan sınırı dışında, 55 uygun yol cephesi yok.
877 + 433 = 1.310. K3 değişmedi; kat sayısı mevcut yüksekliğin 3,2 m'ye
bölünüp yuvarlanmasıyla bulunur. Alt alan sınırı dükkânda 20, apartmanda 45 m²;
üst sınır 650 m². Aynı yükseklikte ters kesitler tek planda birleşir. Kesitlere,
ortak duvarlara ve önü kapalı kenarlara vitrin konmaz. 3–38 m kenarda tente için
1,5 m boşluk ve dış normale doğru en fazla 10 m'de engelsiz yol aranır.
Çatıya ekipman sığmaması yalnızca ekipmanı eler. Örnekleme kotası yok.

**Konum sınırı:** Çarşı alanı, iskele meydanı ve Söğütlüçeşme–Altıyol koridoru
sahne metreleriyle yaklaşık tanımlı. S2 kütlelerinde OSM kimliği yok. İskele bölgesi,
Çarşı'daki bağımsız simge adayları ve Boğa çevresi korunuyor; bunlar kesin
Osmanağa/Aya Efimia eşleşmeleri değil. Kimlik doğrulaması T-0013/14 kapsamındadır.
Halkada 60 m altında L0, dışarıda en çok L1, 350 m ötesinde yalnızca uzak cephe var.

**Çekimler** (`npm run shots -- --cams golden`, öğle):
Çarşı'da solda kırmızı-krem çizgiler, sağda okr ve düz yeşil tenteler, orta planda
ikili uzun pencereler ve kiremit saçaklar görülüyor. Kiremit sıraları mevcut çatı
yüzeyinde; yükseklik değişmiyor. Altıyol sağ köşede okr sıva, cam balkonlar ve
kırmızı çizgili tente; geride açık sıva ve çatıda depo/çanak var. Solda kitsiz
kütleler de kalıyor. Palet, balkon dizisi, tente ve depo/çanak seçimi yerel ID + seed'e bağlı.

Çarşı'da 555 bina L0/L1, 322 bina L2; 454 ekipman etkin. Yakın ve orta havuzlarda
7.921 pencere aksının 3.280'i gece için seçildi. Camlar sıcak, vitrinler kırık beyaz;
emisyon ortamın `night` katsayısıyla çarpılır. L2'de hücre ve bina seed'i kullanılır.
Öğlen katsayı 0, 21.00'de 1; pencere başına ışık yok.

| Mobil kamera | Draw call | Üçgen | [A2 LOD](a2-lod.md) farkı |
|---|---:|---:|---:|
| panorama | 34 | 19.670 | −156 |
| altiyol | 47 | 370.734 | +18.542 |
| carsi | 49 | 382.401 | +45.362 |
| rihtim | 35 | 30.584 | +8.694 |
| iskele | 39 | 134.278 | +14.200 |
| golden-overview | 31 | 20.045 | 0 |

En yüksek mobil kare Çarşı: 1 milyon üçgen bütçesinin %38,2'si.
Sayaçlar tüm sahneye ait; cihaz FPS ölçümü değil.
