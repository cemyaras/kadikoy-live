# A2 — Çarşı ve Altıyol

S2 derleme özeti, 2026-12-13T00:00:00Z (© OpenStreetMap katkıcıları, ODbL).
Koordinatlar EPSG:32635 sahne orijinine göre metre; X doğu, Z güney.

| Simge | X, Z | Konum ve yön dayanağı |
|---|---|---|
| Osmanağa Camii | 32,45 / 44,89 | `way/102190099` “Osman Ağa Cami”; uzun kenar doğuya 18 m, güneye 14,4 m ilerliyor. |
| Aya Efimia | −55,89 / 52,86 | `way/694298362` Çarşı’daki `church` / `greek_orthodox` izi. Ad etiketi yok; eşleşme tahmini. Güney kenarı boyunca ΔX=13,3 ve ΔZ=3,4 m. |
| Boğa | 293,4 / 77,8 | `way/285574893` Altıyol Meydanı içindeki dairesel `way/694950207` yaya yolunun yaklaşık merkezi. Baş, Söğütlüçeşme’nin `way/659774206` koluna paralel kuzeybatıya bakıyor. Heykelin noktası ve yönü ölçülmüş değil. |

Kule konumları, yükseklikler ve bezemeler yorumdur. S2, iki bina izini karo kesiminden
önce dışlıyor; bunlardan cephe üretilmiyor. Boğa için bina veya yol silinmedi.
Mozaik tek yüzeyde üretiliyor; Y=0,17 m ile yolun 11 cm üstünde. Altında aynı
düzlemde kapak yok. Uzakta doku mip seviyeleriyle süzülüyor.

## Görünüm kontrolü

WebGL2, öğle, açık hava. Ek kadrajları tekrarlamak için `?webgl=1&t=12&seed=1&cam=`
sonuna aşağıdaki değerleri ekleyin (690 × 475).

- **Altıyol:** Sabit `golden/altiyol` kamerası (294, 2, 66) batıya bakıyor.
  Masaüstü ve mobilde cadde ve tenteler var; Boğa kadraj dışında. Kamera seti
  değiştirilmedi. `292,1.8,70,293.4,1.2,77.8,44` sokak kadrajında eğik baş,
  iki boynuz, bronz gövde ve siyah-beyaz çiçek deseni seçiliyor. Yüzeyde yol taşması görülmedi.
- **Osmanağa yakın:** `32,23,-6,32,18,45,53` — almaşık duvarlar, kemerli giriş,
  kurşun kubbe ve tek minare külahına kadar görünür.
- **Aya Efimia yakın:** `-88,24,30,-56,13,53,47` — ön çatılar alt cepheyi
  kısmen örtüyor; sarı gövde, çan, açık kule ve haç ayırt ediliyor.
- **Ortak L2:** `-15,216,-280,-12,8,50,17` — iki yapıya da 350 m’den uzak.
  Solda kubbe ve minare, sağda komşu çatıların üstünde çan kulesi kalıyor.
  İki ölçekte de simgelerin üzerinde ikinci bir gri kütle veya apartman cephesi görülmedi.
