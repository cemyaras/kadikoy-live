# Yol Haritası

| Aşama | İçerik | Çıkış ölçütü |
|---|---|---|
| A0 Kurulum | Belgeler, runner v0, proje iskeleti, veri denetimi, spike görevleri | Runner bir görevi uçtan uca çalıştırıp kaydediyor |
| A1 Spike'lar | S1 motor, S2 veri derleme, S3 bina kiti | K4 teyit edildi, performans bütçeleri sabitlendi |
| A2 Altın sahne | İskele–Çarşı–Boğa; önemli objeler, kitler, sokak eşyası, gece/gündüz, hava | Referans görüntüler onaylandı (kalite standardı) |
| A3 Çekirdek | Rıhtım–Bahariye–Süreyya; vapur, T3, otobüs; TR/EN arayüz | Bütçeler içinde çekirdek alan |
| A4 Yaşam katmanı | Yaya, kedi, martı, trafik yoğunluğu, maç günü | Deterministik simülasyon testleri |
| A5 Genişleme | Moda, Haydarpaşa, Fenerbahçe | Karo streaming ile genişleme |

## A0 görevleri
Bkz. [tasks/](../tasks/). Sıra: T-0001 → (T-0002 ∥ T-0003) → T-0004 → (T-0005 ∥ T-0006) → T-0007. T-0008 (GitHub Pages) T-0002 sonrası herhangi bir zamanda.
T-0001 runner olmadığı için elle çalıştırılır (bkz. tasks/README.md).

## A2 — Altın sahne görevleri

T-0009 planından sonra runner, ön koşulları biten en küçük kimliği seçer. Aynı ön koşuldan
çıkan işler birbirini beklemez; ortak dosyalara yazan görevler ayrı ayrı çalıştırılır.

| Görev | Çıktı | Doğrudan ön koşullar |
|---|---|---|
| T-0010 | Güneş, gölge, vertex AO bake, gökyüzü, sis ve ufuk geçişi | T-0009 |
| T-0011 | Kamera hareketinde L0/L1/L2 ve uzak cephe | T-0009 |
| T-0012 | Tüm uygun apartmanlar, tarihi çarşı, çeşitlilik ve gece pencereleri | T-0010, T-0011 |
| T-0013 | Tarihi ve modern iskele, özel kütle eşlemesi ve yanaşma noktası | T-0010 |
| T-0014 | Osmanağa Camii, Aya Efimia, Boğa ve çakıl mozaik | T-0013 |
| T-0015 | TSL deniz ve tarifesiz vapur döngüsü | T-0013 |
| T-0016 | Çınar, ıhlamur, sokak eşyası ve gece lambaları | T-0010 |
| T-0017 | Gerçek/manuel saat, yedi manuel hava modu ve TR/EN kontroller | T-0010 |
| T-0018 | K9 canlı hava: Open-Meteo ve WMO eşlemesi | T-0017 |
| T-0019 | Kalıcı `golden` ve `weather` setleri, masaüstü/mobil baseline ve §8 raporu | T-0012, T-0014, T-0015, T-0016, T-0017 |

Ara çekimler mevcut `compiler/shots.ts` setini kullanır. T-0019, kadrajları `scripts/shots/cameras.json`'a
taşır. Sabit çekimler canlı ağa bağlı olmadığından T-0018'i beklemez. A2 çıkışı için canlı mod da
tamamlanmalı ve [art bible §7–§8](art-bible.md) görüntüleri insan tarafından onaylanmalıdır.
Tarifeli ulaşım, T3 ve otobüs hareketi A3 kapsamındadır.
