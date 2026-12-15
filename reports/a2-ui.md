# A2 arayüzü (T-0023)

Yerleşim ve işlev Gemlik Live arayüzünden alındı; palet art bible'dandır (krem, okr, deniz yeşili), yüzeyler yarı saydamdır. Başlık, logo ve üst şerit yoktur.

## Ekran görüntüleri
`tests/ui.spec.ts` her çalıştığında üretir (git dışı, `reports/shots/`):
- Masaüstü 1280 × 800: `reports/shots/ui-desktop.png`
- Mobil 390 × 844 (menü açık): `reports/shots/ui-mobile.png`

## Bileşenler
- `src/ui/panel.ts`: yan çubuk, mobil "Kontroller" düğmesi, alt bilgi, dil seçimi, gezinme rehberi.
- `src/ui/navigation.ts`: yerlere yumuşak uçuş (veriyle tanımlı liste), kuzeye yönelt, yakınlaştır/uzaklaştır, sıfırla; MapControls ve ok tuşlarıyla uyumlu.
- `src/ui/locator.ts` + `compiler/minimap.ts`: derleyicinin `dist/tiles/minimap.png` (2 m/piksel) yazdığı 2B özet; hedef noktası ve bakış oku gösterilir, tıklama ve ok tuşları kamerayı taşır.
- `src/ui/environment/index.ts`: saat kaydırıcısı, gün döngüsü, canlı/manuel göstergesi, yedi hava modu düğmesi.
- `src/ui/credits.ts`: proje açıklaması ve kaynak bağlantıları (tr/en).
- `src/i18n`: `?lang=` ve localStorage ile kalıcı dil, `html lang` güncellenir.
- `src/styles/main.css`, `public/fonts/` (DM Sans, Instrument Serif; OFL), `lucide-static` (dev bağımlılığı, ikonlar).
- `?cam=` çekimlerinde arayüz hiç oluşturulmaz.

## Bilinen eksikler
- Mobilde hareket ipucu (locator altı) gizli; rehber panelinde var.
- Moda gibi alan dışı yerler alan genişleyince eklenecek.
- Mini harita kot göstermez; yalnızca kıyı, yol ve bina blokları.
- Sürüm damgası `package.json` sürümünden gelir (0.2.0).

## Gemlik Live düzenine uyarlama

Masaüstünde 324 piksel genişliğindeki krem panel ve alt bilgi şeridi sahnenin dışında kalır. Kamera en boy oranını kalan çizim alanından alır. Açılış ve sıfırlama Rıhtım’a bakar. Sabit kamera çekimleri tam ekran kalır.

Dil seçimi Yerler satırında. Saat ölçeği altı saatlik aralıkları gösterir. Hava seçenekleri uzun etiketler için iki sütunda düzenlendi. Sağ üstteki pusula kamera dönüşünü izler. Mini harita sağ altta yer alır.

760 piksel ve altında menü açılınca sahne araçları ve mini harita gizlenir. Kapalı görünüm de `reports/shots/ui-mobile-scene.png` dosyasına kaydedilir. Görüntü testleri ilk üç karenin çizilmesini ve yazı tiplerini bekler.

Kapsam dışında kalan gözlem — Rıhtım çevresinde boş yüzeyler ile düz çatılı, birbirine yakın tonlardaki bina kütleleri belirgin. Arazi yerleşimi T-0022 engelli durumda. Cephe, çatı, kıyı, sokak ve ışık çalışmaları T-0026–T-0030 kapsamındadır.

## Yeni yerler

[Yarımada](shots/peninsula.png) iskeleden batı ufkuna, [Çarşı sokağı](shots/market-street.png) tenteli dükkânlara bakar. Kamera seçimi İstanbul saatini ve hava ayarını değiştirmez. Yarımada karesindeki gün batımı 17.48, açık hava ve tohum 1 ile çekildi.
