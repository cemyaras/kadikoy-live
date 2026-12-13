# S3 — Kadıköy apartmanı kiti (v0)

Modüller (prosedürel TS, instanced): dükkânlı zemin kat (tente + kepenk), kat pencere aksı, balkon bandı, köşe, çatı ekipmanı.
Uygulama: altın sahnede kurala uyan ≥ 50 bina; renk, tente ve balkon tipi bina ID'sinden seed'li.

## Ölçüm (headless WebGL2, `npm run shots -- --cams golden`)
| Kamera | Draw call (masaüstü / mobil) | Üçgen |
|---|---|---|
| panorama | 56 / 33 | ~440 bin |
| altiyol | 61 / 41 | ~527 bin |
| carsi | 47 / 39 | ~592 bin |
Draw call bütçenin çok altında; üçgen sayısı iPhone hedefinin (≤ 1M) içinde.

## Değerlendirme
- Sokak seviyesinde (Altıyol, Çarşı) okr/bej apartman, balkon bandı ve çizgili tenteler art bible §2–§3 ile uyumlu.
- Kuşbakışı ve panoramada sahne tanınabilir (Rıhtım, Söğütlüçeşme, Altıyol ekseni); kit uygulanmayan binalar düz gri kutu kaldığı için ayrım belirgin.
- Eksikler: kit uygulanmayan binalar, uzak LOD cephesi, kiremit/çatı çeşitliliği, ışık (gece emissive), AO bake, sokak eşyası, ağaçlar.
