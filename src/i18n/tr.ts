export const tr = {
  app: { title: 'Kadıköy Live' },
  shell: {
    title: '3B KEŞİF', loading: 'Şehir modeli hazırlanıyor…', area: 'BÖLGE GENEL BAKIŞ',
    drag: 'Döndürmek için sürükle', scroll: 'Yakınlaşmak için kaydır', pinch: 'Yakınlaşmak için iki parmakla sıkıştır',
  },
  debug: { backend: 'Arka uç', fps: 'FPS' },
  environment: { live: 'İstanbul saati', time: 'Saat', weather: 'Hava durumu' },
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
