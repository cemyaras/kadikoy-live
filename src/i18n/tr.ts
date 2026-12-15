export const tr = {
  app: { title: 'Kadıköy Live' },
  shell: {
    loading: 'Şehir modeli hazırlanıyor…', controls: 'Kontroller', close: 'Kapat',
    places: 'Yerler', language: 'Dil', tr: 'TR', en: 'EN', area: 'Kadıköy, İstanbul', coverage: '0,44 km²',
    scene: '3B şehir. Ok tuşlarıyla kaydır, Shift ve ok tuşlarıyla döndür.',
    north: 'Kuzeye yönelt', closer: 'Yakınlaştır', farther: 'Uzaklaştır', reset: 'Görünümü sıfırla',
    locator: 'Mini harita. Gitmek için tıkla veya ok tuşlarıyla kaydır.', mapError: 'Harita yüklenemedi',
    guide: 'Gezinme rehberi', pan: 'Kaydır', orbit: 'Döndür', zoom: 'Yakınlaştır',
    drag: 'Sürükle', right: 'Sağ tuşla sürükle', rotate: 'İki parmakla çevir',
    scroll: 'Tekerleği kaydır', pinch: 'Sıkıştır', keys: 'Klavye', arrows: 'Oklar / Shift + oklar',
    about: 'Bilgi ve atıflar', sources: 'Kaynaklar',
  },
  storefronts: {
    shopBooks: 'SAHAF', shopFish: 'BALIKÇI', shopFlowers: 'ÇİÇEKÇİ',
    shopBakery: 'FIRIN', shopCafe: 'KAHVE', shopFruit: 'MANAV',
  },
  places: {
    shops: 'Çarşı sokağı', horizon: 'Yarımada',
    square: 'İskele Meydanı', quay: 'Rıhtım', market: 'Çarşı', mosque: 'Osmanağa',
    bull: 'Boğa ve Altıyol', overview: 'Kuşbakışı',
  },
  credits: {
    intro: 'Kadıköy’ü İskele’den Altıyol’a gerçek coğrafi verilerle modelleyen, açık kaynaklı ve ticari olmayan bir 3B şehir simülasyonu.',
    osm: '© OpenStreetMap katkıcıları · Harita ve türetilmiş veri — ODbL',
    overture: 'Overture Maps · Microsoft ML dahil bina izleri — ODbL / CDLA-Permissive-2.0',
    gba: 'GlobalBuildingAtlas · Bina yükseklikleri (kullanılmadı) — CC BY-NC 4.0',
    terrain: 'FABDEM V1-2 · Ayrı arazi katmanı — CC BY-NC-SA 4.0',
    dem: 'Copernicus DEM GLO-30 · FABDEM kaynağı © DLR 2010–2014, Airbus 2014–2018',
    transit: 'İBB Açık Veri · Toplu taşıma tarifeleri (GTFS)', software: 'Yazılım ve yazı tipleri',
    engine: 'three.js · MIT', icons: 'Lucide / Feather · ISC / MIT', sans: 'DM Sans · OFL 1.1',
    serif: 'Instrument Serif · OFL 1.1', inspiration: 'İlham', gemlik: 'Gemlik Live', indiranagar: 'Indiranagar Live',
  },
  debug: { backend: 'Arka uç', fps: 'FPS' },
  environment: {
    live: 'İstanbul saati', time: 'Saat', weather: 'Hava durumu', manual: 'Manuel',
    play: 'Gün döngüsünü oynat', pause: 'Döngüyü durdur', slider: 'Günün saati',
  },
  liveWeather: {
    option: 'Canlı', loading: 'Hava yükleniyor…', ok: 'Canlı hava güncel',
    timeout: 'Hava isteği zaman aşımına uğradı', invalid: 'Hava yanıtı geçersiz',
    network: 'Hava bağlantısı kurulamadı', source: 'Hava: Open-Meteo.com (CC BY 4.0)',
  },
  weather: {
    clear: 'Açık', partly: 'Parçalı bulutlu', overcast: 'Kapalı', rain: 'Yağmurlu',
    storm: 'Sağanak/Fırtına', snow: 'Karlı', fog: 'Sisli',
  },
} as const;
