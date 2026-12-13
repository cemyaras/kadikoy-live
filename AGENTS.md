# AGENTS.md — Kadıköy Live

Kadıköy'ün gerçek coğrafi verisine dayanan, tarayıcıda çalışan, stilize gerçekçi 3D şehir simülasyonu.
Kişisel, ticari olmayan, açık kaynak proje.

## Önce oku (yalnızca görevin ihtiyacı kadar)
| Konu | Belge |
|---|---|
| Kararlar (bağlayıcı) | [docs/decisions.md](docs/decisions.md) |
| Görsel hedef, palet, altın sahne | [docs/art-bible.md](docs/art-bible.md) |
| Mimari, dizinler, bütçeler | [docs/architecture.md](docs/architecture.md) |
| Veri kaynakları ve lisanslar | [docs/data-sources.md](docs/data-sources.md) |
| Harness, görev akışı, izinler | [docs/harness.md](docs/harness.md) |
| Aşamalar | [docs/roadmap.md](docs/roadmap.md) |

Görev dosyası (`tasks/T-XXXX.yaml`) çalışma tanımındır. `context` listesinde olmayan dosyaları ancak gerekiyorsa oku; repoyu baştan tarama.

## Kurallar
- Kapsam: yalnızca görevin `touches` alanındaki dosyaları değiştir. Kapsam dışı bir sorun görürsen düzeltme; görev notuna yaz.
- Kararlar: `docs/decisions.md` ile çelişen bir şey yapma. Karar gerekiyorsa dur ve görev notuna "karar gerekli" yaz.
- Yeni bağımlılık, yeni veri kaynağı veya lisans değişikliği: insan onayı olmadan ekleme.
- Okuma yasak: `data/`, `dist/`, `logs/`, `*.parquet`, `*.glb`, `*.ktx2`, büyük JSON/GeoJSON. Bunun yerine özet raporları (`state/`, `reports/`) kullan.
- Git: worktree içinde commit serbest. `git push` her koşulda yasak. Geçmişi yeniden yazma.
- Rastgelelik: prosedürel içerikte `Math.random()` yasak; özellik ID'sinden seed'lenmiş üreteç kullan.
- Render: `WebGPURenderer` + TSL. `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile`, `EffectComposer` kullanma.
- Modül boyutu: kaynak dosyalar < 400 satır.
- Metinler: arayüz metinleri yalnızca `tr`/`en` sözlüklerinde.
- Gerçek marka adı/logosu kullanma.

## Bitirme
- Görevin `acceptance` komutlarını çalıştır; hepsi geçmeden "bitti" deme.
- Son mesajın kısa olsun: ne değişti, hangi kontroller geçti, açık kalan ne. Uzun açıklama yazma.

## Komutlar
- `npm run dev` — Vite geliştirme sunucusu (`?debug=1` panel, `?webgl=1` WebGL2 zorla)
- `npm run build` — üretim derlemesi (`dist/`)
- `npm run typecheck` — runner, uygulama ve test tip denetimi
- `npm run test:smoke` — Playwright smoke testi
- `npm run task -- <id|next|all>` — harness runner (`all`: ilk takılan göreve kadar zincir)
- `npm run shots -- --cams <set> [--compare]` — sabit kamera görüntüleri ve metrikler (`reports/shots/`, `reports/metrics.json`)
