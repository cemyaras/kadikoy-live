# Yol Haritası

| Aşama | İçerik | Çıkış ölçütü |
|---|---|---|
| A0 Kurulum | Belgeler, runner v0, proje iskeleti, veri denetimi, spike görevleri | Runner bir görevi uçtan uca çalıştırıp kaydediyor |
| A1 Spike'lar | S1 motor, S2 veri derleme, S3 bina kiti | K4 teyit edildi, performans bütçeleri sabitlendi |
| A2 Altın sahne | İskele–Çarşı–Boğa; arazi, önemli objeler, kitler, sokak eşyası, gece/gündüz, hava | Referans görüntüleri kullanıcı `approve` ile onayladı (K14) |
| A3 Çekirdek | Rıhtım–Bahariye–Süreyya; T3, otobüs, araç trafiği, kediler | Bütçeler içinde çekirdek alan |
| A4 Yaşam katmanı | Yaya, trafik yoğunluğu, maç günü | Deterministik simülasyon testleri |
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

## A2 revizyonu (2026-12-14)

T-0019 kullanıcı onayı almadığı için A2 açık (K15). Aşama kapısı (K14) runner'da uygulandı.

| Görev | Çıktı | Doğrudan ön koşullar |
|---|---|---|
| T-0020 | FABDEM arazi verisi (K13) | — |
| T-0021 | Arazi yüzeyi, bina tabanları, `heightAt` | T-0020 |
| T-0022 | Sahne objelerinin araziye oturtulması | T-0021 |
| T-0023 | Arayüz (K16) | — (paralel) |
| T-0024 | Temsili vapur tarifesi ve çoklu vapur (K17) | — (paralel) |
| T-0025 | Martılar (K17) | T-0024 |
| T-0026 | Bina renk/malzeme çeşitliliği ve cephe detayı | T-0022 |
| T-0027 | Çatılar | T-0026 |
| T-0028 | Kıyı, rıhtım ve deniz kenarı | T-0022 |
| T-0029 | Sokak zemini, kaldırımlar, ağaç yoğunluğu | T-0022 |
| T-0030 | Işık ve renk tonu | T-0026, T-0027, T-0028, T-0029 |
| T-0031 | A2 çıkışı; `gate: true`, kullanıcı `approve` ile kapatır | T-0023, T-0025, T-0030 |

Kod değiştiren görevlerden sonra yayındaki sitenin güncellenmesi için veri yeniden derlenip
`npm run release:data` ile yayımlanmalı ve `DATA_VERSION` güncellenmelidir.
A3'ün ilk işleri: T3, İETT otobüsleri (GTFS), araç trafiği ve kediler (K17).
