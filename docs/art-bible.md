# Kadıköy Live — Art Bible v0.1 ve Altın Sahne Tanımı

Durum: taslak (2026-12-13). Kaynak: Wikimedia Commons'ta incelenen fotoğraflar (aşağıda) ve OSM/Nominatim konumları.
Fotoğraflar yalnızca referans içindir; projeye kopyalanmaz ve dağıtılmaz.

## 1. Görsel tez
"Kadıköy'ün akşamüstü": Batıya bakan kıyıda, Tarihi Yarımada silüetinin arkasında batan güneş; sıcak taş ve sıva tonları,
sarı otobüsler, beyaz-sarı bacalı vapurlar, kalabalık tabelalı çarşı sokakları. Stilize gerçekçilik: oranlar gerçek,
yüzeyler sadeleştirilmiş, renkler hafif doygun ama karikatür değil.

## 2. Fotoğraflardan çıkan karakter gözlemleri
- Kıyı: geniş Rıhtım caddesi, otobüs ve minibüs yoğunluğu, ferforje korkuluklu taş rıhtım, martılar.
- İskeleler: tarihi iskele binası beyaz, kemerli, kırmızı kiremitli kırma çatılı ve küçük kubbeli (gece sıcak sarı ışıklı);
  modern iskele bej beton, büyük "KADIKÖY İSKELESİ" harfleri, can simitli korkuluk.
- Vapur: beyaz üst yapı, koyu alt bant, sarı baca ve siyah baca başı.
- Çarşı ve Söğütlüçeşme: 1950–80'lerin 6–10 katlı apartmanları; bej, okr, gri cepheler; zemin katta dükkân, tente,
  yoğun tabela; çatılarda su deposu, güneş paneli, çanak anten; havai tramvay telleri.
- Tarihi çarşı içi: 2–3 katlı sıvalı yapılar, kiremit çatılar, sarı Aya Efimia kilisesi ve çan kulesi.
- Osmanağa Camii: taş-tuğla almaşık duvar, kurşun kubbe, tek minare, büyük çınarlar.
- Boğa: bronz heykel, siyah-beyaz çakıl mozaik zemin, Altıyol trafiği.
- Yeldeğirmeni ve Moda (sonraki aşamalar): cumbalı, ahşap veya pastel sıralı evler, grafiti duvarları,
  yeşil-krem T3 tramvayı, renkli küre babalar, palmiyeler.
- Haydarpaşa (siluet): gri taş, koyu arduvaz çatı, köşe kuleleri; iç mekân sarı-altın.

## 3. Palet (başlangıç değerleri; altın sahnede kalibre edilecek)
| Rol | Renk |
|---|---|
| Kireç taşı / krem sıva | #E6DAC3 |
| Okr apartman | #D6A35C |
| Bej-gri apartman | #BDB3A2 |
| Kiremit | #B4553C |
| Kurşun kubbe / arduvaz | #6F7A80 |
| Deniz (gündüz) | #3D7A80 |
| Deniz (bulutlu) | #5E7470 |
| Vapur bacası / İETT sarısı | #F0C02E |
| T3 yeşili | #2E5C45 |
| Gece sokak ışığı (sodyum) | #FFB25E |
| Gece dükkân LED | #F4F1E6 |

## 4. Malzeme ve stil kuralları
- Fotoğraf dokusu kullanılmaz. Albedo düşük frekanslı ve el boyaması hissinde olur; kirlenme vertex rengi gradyanı ile
  yapılır (zemine yakın koyulaşma, pencere altı akıntıları).
- PBR roughness/metal kullanılır ama sade tutulur. Normal map yalnızca yakın LOD'da.
- Kenarlarda hafif bevel veya kenar vurgusu; ince detaylar (ferforje, tel) alfa kartlarla yapılır.
- Gerçek marka logoları ve tabelaları kullanılmaz; kurgusal ama Kadıköy'e uygun isimler kullanılır.
- Gölgeler sıcak, ortam ışığı gökyüzü renginden; AO derlemede vertex'e bake edilir.

## 5. Yakınlaştırma seviyeleri ve detay hedefleri
| Seviye | Kamera mesafesi | Görünen |
|---|---|---|
| L0 Sokak | < 60 m | Balkon, pencere doğraması, tente, tabela, insan, kedi, sokak eşyası |
| L1 Mahalle | 60–350 m | Cephe modülleri (instanced), çatı ekipmanı, ağaç, araçlar |
| L2 Semt | > 350 m | Kütle + cephe shader'ı, önemli bina siluetleri, deniz, vapurlar |

Varsayılan kamera: perspektif, dar FOV (~30–35°), 45–55° eğimli kuşbakışı; serbest kamera açık.
Minyatür lensi (tilt-shift) isteğe bağlı mod olarak sonraya bırakıldı.

## 6. Altın sahne
- Alan: İskele – Rıhtım – Çarşı – Osmanağa – Söğütlüçeşme – Boğa (Altıyol).
- Kutu: 29.0215–29.0300 E, 40.9885–40.9940 N (≈ 715 × 610 m), OSM'de 1.310 bina (✅ Overpass, 2026-12-13).
- Detay halkası: iskele meydanı, çarşı içi sokakları ve Söğütlüçeşme–Altıyol ekseni L0 kalitesinde;
  geri kalan binalar L1 kitleriyle.
- Elle modellenecek önemli objeler:
  1. Tarihi Kadıköy İskelesi binası
  2. Modern Kadıköy İskelesi
  3. Osmanağa Camii
  4. Boğa heykeli ve çakıl mozaik zemin
  5. Aya Efimia Kilisesi
  6. Şehir Hatları vapuru
  7. T3 nostaljik tramvay aracı
- Kitler:
  - Kadıköy apartmanı (dükkânlı zemin kat, balkon bandı, alüminyum doğrama, kepenk, çatı ekipmanı)
  - Tarihi çarşı yapısı (2–3 kat, kiremit çatı)
  - Modern ofis/cam cephe (Rıhtım)
- Sokak eşyası: otobüs durağı, simit tezgâhı, balık tezgâhı, çay masaları, kedi evi ve mama kabı, çöp konteyneri,
  babalar, sokak lambası, tente, tabela.
- Ağaçlar: çınar, ıhlamur, at kestanesi; Moda'da palmiye (sonraki aşama).
- Yaşam: vapur yanaşma/kalkma, otobüs ve taksi, T3, yaya kümeleri, martılar, kediler.

## 7. Referans ekran görüntüleri (sabit kameralar)
1. Gün batımı — denizden iskele ve çarşı panoraması
2. Öğle — Boğa ve Altıyol, sokak seviyesi
3. Öğle — çarşı içi sokak
4. Gece — Rıhtım, otobüsler ve yanaşan vapur
5. Yağmurlu akşam — iskele meydanı
6. Kuşbakışı — altın sahnenin tamamı
Her biri masaüstü ve mobil boyutunda alınır.

## 8. Kabul kriterleri (taslak)
- Kadıköy'ü bilen biri 1–3 numaralı görüntülerde yeri tanıyabilmeli.
- Performans hedefleri motor spike'ından sonra sabitlenecek (taslak: masaüstü 60 fps, orta seviye telefon ≥ 30 fps).
- Altın sahnenin ilk yükleme boyutu taslak olarak ≤ 15 MB.

## 9. İncelenen referans fotoğraflar (Wikimedia Commons)
Kadıköy_Ferry_Terminal_in_January_2024_01.jpg · Kadikoy_waterfront_Istanbul_(2834707789).jpg ·
Kadıköy_Rıhtım.jpg · Kadikoy_Meydani.JPG · İstanbul_Şehir_hatları_vapur_IMG_0621.jpg · Kadikoy_Carsi.JPG ·
Carsi_ici_-_panoramio.jpg · Çarşı.jpg · 2021-04-04_Osmanaga-camii-Kadikoy.jpg · İstanbul_-_Kadıköy_Boğa_Heykeli_1886.jpg ·
Sancte_Euphemia_Kadıköy.jpg · Recaizade_Sokak_Sıra_Evleri.jpg · Poyraz_sokak,_kadıköy,_grafiti-1.jpg ·
Kadıköy’de_Halil_Ethem_Sokak’ta_bulunan_dairesel_apartman.jpg · Haydarpaşa_Garı-2.jpg ·
Istanbul_asv2021-11_img52_Nostalgic_tram_T3.jpg
