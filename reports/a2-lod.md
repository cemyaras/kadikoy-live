# A2 — Hareketli kamerada cephe LOD geçişleri

S3 kurallarına uyan 604 apartmanın planı, yol sorguları, ID ve seed ile seçilen
renkleri, dönüşümleri ve iki kitin geometrileri açılışta bir kez hazırlanıyor.
İlk çizimden önce ve kamera hareketinde mesafe, bina merkezinin zemin
izdüşümüne göre üç boyutlu ölçülüyor. Yalnızca eşik geçen apartmanlar havuz
değiştiriyor. L0 (<60 m) ve L1 (60–350 m) aynı çatı havuzunu kullanıyor.
L2'de (>350 m) modül ve çatı yok; TSL pencere ritmi yalnızca mevcut kütlenin
duvarlarında etkin. Sıva rengi aynı, `COLOR_0` AO çarpanı korunuyor.

## Etkin modüller

`npm run test:smoke -- tests/facade-lod.spec.ts`, WebGL2, seed 1.
L0 ve L1 görünür havuzların `mesh.count` toplamı (kamera kırpmasından önce);
çatı ekipmanı ayrı sayıldı. Her L0/L1 apartmanında bir çatı var.

| Kamera | L0 tam | L1 sade | Çatı | L2 apartman |
|---|---:|---:|---:|---:|
| Uzak, y=760 m | 0 | 0 | 0 | 604 |
| Orta, y≈63 m | 0 | 22651 | 480 | 124 |
| Yakın, y≈33 m | 331 | 23052 | 500 | 104 |
| Sabit Çarşı, y=2 m | 1066 | 16968 | 377 | 227 |

Aynı oturumda yakından ortaya ve uzağa dönüşte dört sayaç da ilk değerlerine
döndü. Sabit Çarşı çekimi kullanıcı hareketi olmadan iki kitle başladı.

## Sabit kare maliyeti

`npm run shots -- --cams golden`, headless WebGL2. Hücreler **draw call / üçgen**,
S3 → A2. S3 için [aydınlatma raporundaki](a2-light.md) değişiklik öncesi
değerler kullanıldı. A2'ye gökyüzü de dahil (+1 çağrı, +1984 üçgen/kare).

| Kamera | Masaüstü | Mobil |
|---|---:|---:|
| panorama | 56 / 439852 → 55 / 25100 | 33 / 434578 → 32 / 19826 |
| altiyol | 61 / 527478 → 62 / 358230 | 41 / 522936 → 41 / 352192 |
| carsi | 47 / 592268 → 48 / 339104 | 39 / 590203 → 40 / 337039 |
| rihtim | 46 / 437034 → 47 / 39990 | 34 / 431030 → 31 / 21890 |
| iskele | 48 / 438115 → 49 / 128151 | 33 / 430042 → 34 / 120078 |
| golden-overview | 59 / 440093 → 51 / 24269 | 39 / 435869 → 31 / 20045 |

Altı kare toplamında üçgen sayısı masaüstünde **%68,2**, mobilde **%69,4**
azaldı. Çizim çağrıları sırasıyla 317 → 312 ve 219 → 209 oldu. Bunlar
geometri ve çizim sayaçlarıdır; GPU süresi veya cihaz FPS ölçümü değildir.
