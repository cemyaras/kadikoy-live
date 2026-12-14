# Kadıköy Live — Harness Tasarımı (K6) v0.1

Durum: onaylandı (2026-12-13). Platform: yalnızca GitHub Copilot CLI (K11).
Etiketler: ✅ CLI veya resmi belgelerden doğrulandı · ⚠️ açık konu

## 1. İlkeler
- Orchestrator koddur, LLM değildir. LLM yalnızca kod yazar, plan çıkarır ve yorum gerektiren review yapar.
- Her görev temiz bir oturumda başlar; agent'lar arasında konuşma geçmişi aktarılmaz, yalnızca dosyalar aktarılır.
- Kalite kararlarını önce deterministik kontroller verir; LLM review koşullu çalışır.
- Her görevin deneme ve kredi sınırı vardır; sonsuz döngü yapısal olarak imkânsızdır.
- Harness küçük kalır: hedef ~300 satır script + görev şeması + kalite kontrol scripti.

## 2. Doğrulanmış CLI yetenekleri (Copilot CLI 1.0.125, 2026-12-13)
- ✅ `-p` etkileşimsiz çalışma; kesintide sıfırdan farklı çıkış kodu; `--output-format json` (JSONL); `--share=PATH` transkript.
- ✅ `--model`, `--effort` (low…max), `--agent`, `--no-ask-user`.
- ✅ `--max-ai-credits=N`: **oturum toplamı** için yumuşak tavan, en az 30 (`copilot help limits`). Bir yanıt tavanı aşabilir; sonraki çağrı engellenir. CLI 25'i reddetti. Runner sınırı yükseltmez; 30'un altında yeni oturum başlatmadan görevi `blocked` yapar.
- ✅ `--session-id UUID`: aynı UUID ile iki `-p` çağrısında ikinci çağrı `session.resume` üretti ve ilk istemdeki sözcüğü hatırladı.
- ✅ `-w/--worktree`: izole Git worktree.
- ✅ `--allow-tool`, `--deny-tool`, `--available-tools`, `--allow-url`; `--assisted-approval` (güvenlik incelemesiyle otomatik onay).
- ✅ `copilot -p --decision` (decision models, public preview): ucuz evet/hayır veya çoktan seçmeli sınıflandırma.
- ✅ Dynamic workflows (public preview): kodla tanımlanan, paralel adım, checkpoint ve resume destekli iş akışları; `copilot workflow run`.
- ✅ JSONL'de `session.usage_checkpoint.data.totalNanoAiu` birikimli kredi (10⁹ birim = 1 kredi), `assistant.message.data.outputTokens` çıktı tokenı verir. Son `result.usage` tek başına yeterli değil. Runner ayrıca `--usage-output-file` ile `modelMetrics.*.usage.inputTokens/outputTokens` toplamlarını alır, geçici dosyayı siler. Aynı oturumda yalnızca önceki sayaçlardan farkı kaydeder. Kredi doğrulanamazsa durur.
- ✅ `copilot help config`: `gpt-6-luna`, `claude-haiku-5.5`, `claude-sonnet-5.5`, `gpt-6.2-sol`, `claude-opus-5.5`. Statik listede olmayan `gpt-6.3-astra` doğrudan `-p --model gpt-6.3-astra` ile doğrulandı (`session.start.data.selectedModel`, çıkış 0).
- ✅ `--decision choice --choice … --output-format json` denemesinde sınıf `decision.result` olayının `answer.value` alanındaydı. Bu yanıt kullanım sayacı vermedi; varsa sınıflandırma maliyeti ölçülen toplama dahil değil.

## 3. Repo içindeki durum dosyaları
```
AGENTS.md                 # ≤150 satır: proje haritası, kurallar, yasak dizinler, komutlar
docs/decisions.md         # karar kaydı (ADR)
docs/art-bible.md
docs/architecture.md
tasks/T-0001.yaml ...     # her görev bir dosya
state/runs.jsonl          # her deneme: görev, model, süre, kredi, kontrol sonuçları
state/STATUS.md           # runner tarafından üretilir
logs/                     # transkriptler (git dışı)
```

### Görev dosyası şeması (taslak)
```yaml
id: T-0007
title: Deniz shader'ına köpük ekle
type: graphics            # mechanical | standard | graphics | architecture
depends_on: [T-0005]
touches: [src/render/sea/**]   # paralellik ve review kuralları için
context:                  # agent'a verilecek dosyalar (repo baştan okunmaz)
  - src/render/sea/sea-material.ts
  - docs/art-bible.md#deniz
goal: Deniz yüzeyine stilize köpük ekle.
acceptance:               # deterministik kontroller
  - npm run typecheck
  - npm run test -- sea
  - npm run shots -- --cams golden --compare
budget: { max_credits: 30, max_attempts: 3 }
status: pending           # pending | running | awaiting-approval | done | blocked
gate: false               # true: aşama çıkışı; kontroller geçince awaiting-approval (K14)
notes: ""                 # denemeler arası kısa özet (transkript değil)
```

## 4. Runner akışı
1. Bağımlılıkları tamamlanmış ilk görevi seç.
2. Worktree aç (`-w` veya `git worktree add`).
3. İstem oluştur: sabit başlık (önbellek için her görevde aynı) + görev dosyası + `@dosya` bağlamları.
4. `copilot -p` çalıştır: `--model`, `--effort`, `--max-ai-credits`, `--no-ask-user`, `--session-id`, izinli araç listesi, `--output-format json`, `--share`.
5. Kabul kontrollerini çalıştır.
6. Geçerse: v0'da yalnızca `reviewRequired` kaydet; yerel main'e birleştir, görevi `done` yap.
7. Kalırsa: tekrar deneme ve eskalasyon politikası (bölüm 6).
8. `runs.jsonl` ve `STATUS.md` güncelle.

## 5. Model yönlendirme (K10)
| type | Model | Effort |
|---|---|---|
| mechanical | GPT-6 Luna veya Claude Haiku 5.5 | low |
| standard | Claude Sonnet 5.5 veya GPT-6.2 Sol | medium |
| graphics | GPT-6.3 Astra | high |
| architecture | GPT-6.3 Astra (veya Opus 5.5) | high |
| planlama (kilometre taşı başına bir kez) | GPT-6.3 Astra | high |
Çalışan tablo: `scripts/runner/config.ts`. v0 ilk iki satırda Luna ve Sonnet'i, grafik ve mimaride sırasıyla medium ve high Astra'yı kullanır. `type` boşsa decision modeli sınıflandırır; başarısızsa `standard` yazılır.

## 6. Tekrar deneme ve eskalasyon
1. Deneme: atanan model.
2. Deneme: aynı model, aynı oturum (`--session-id`; önbellek korunur), yalnızca başarısız kontrolün son ~80 satır çıktısıyla.
3. Deneme: yeni oturum ve `notes` özeti; Luna → Sonnet, Sonnet → Astra, zaten Astra kullanan görevlerde alternatif Opus 5.5 high. Yeni tavan kalan tam kredidir.
4. En çok `min(max_attempts, 3)` deneme. Hâlâ başarısız veya kredi bütçesi aşıldıysa → `blocked` + nedeni. v0 tek görev çalıştırır; sonraki bağımsız görev için tekrar `next` çağrılır.

## 7. Koşullu review
Aşağıdakilerden biri doğruysa çalışır:
- Diff > 300 satır.
- `touches` alanı çekirdek dizinlere değiyor (render çekirdeği, derleyici, veri sözleşmesi).
- type = architecture.
- Görev ancak 2. veya 3. denemede geçti.
- Görsel fark eşiğin altında kalmış ama sıfır değil (yorum gerektiriyor).

Reviewer, uygulayıcıdan farklı model ailesindendir (GPT yazdıysa Opus 5.5, Claude yazdıysa Astra 6.3). Salt okunur araçlarla çalışır ve yapılandırılmış karar döndürür: `approve` veya `changes` + sorun listesi.
En fazla bir düzeltme turu yapılır; ikinci `changes` kararında görev `blocked` olur.

Görsel review: yalnızca graphics görevlerinde veya ekran görüntüsü farkı eşiği aştığında. Astra, art bible ölçütleriyle referans görüntüleri değerlendirir.

## 8. İzinler ve insan onayı
- Otomatik: worktree içinde dosya düzenleme, `npm`/`python`/test/build komutları, yerel git commit, kontroller geçtiyse yerel main'e birleştirme.
- Push: yalnızca kullanıcı elle yapar; agent'lar için `git push` yasak.
- Yasak: her türlü `git push`, worktree dışında silme, izin listesi dışındaki ağ erişimi.
- İnsan onayı yalnızca şunlarda: yeni bağımlılık, yeni veri kaynağı veya lisans değişikliği, karar kaydında (ADR) değişiklik, kredi tavanının yükseltilmesi, aşama çıkışı (K14).
- Aşama kapısı (K14): `gate: true` olan görev kontroller geçince `awaiting-approval` olur; yalnızca kullanıcı `npm run task -- approve <id>` ile `done` yapar. Komut etkileşimli terminal, ana çalışma ağacı ve `main` dalı ister; runner'ın başlattığı süreçlerde (`KADIKOY_RUNNER_CHILD`) reddedilir. Runner, ajan çalışırken `main` değişirse görevi durdurur. Copilot CLI izin kuralları `npm run`'ın alt komutunu ayırt edemediği için `npm run task` ayrıca yasaklanamaz.

## 9. Context ve token yönetimi
- AGENTS.md kısa tutulur; ayrıntı belgelere yönlendirilir.
- Bağlam paketi: yalnızca görev dosyasındaki `context` listesi.
- Otomatik repo haritası (dosya listesi + dışa aktarılan semboller, ~2k token) gerektiğinde eklenir.
- `data/`, `dist/`, büyük üretilmiş dosyalar `--deny-tool`/talimatla yasaklanır.
- Modüller < 400 satır.
- Sabit istem başlığı ve deneme içinde aynı model (önbellek).
- Denemeler arası aktarım: transkript değil, `notes` özeti ve kontrol çıktısının sonu.

## 10. Ölçüm
`runs.jsonl` alanları: `id`, `type`, `model`, `effort`, `session`, `attempt`, `timestamp`, `durationMs`, `credits`, `inputTokens`, `outputTokens`, `checks` (komut, çıkış, son 80 satır), `reviewRequired`, `status`, `notes`. Ölçülemeyen sayaçlar `null`. Görsel fark için v0 başarılı `--compare` çıktısında `SSIM: 0.99` gibi sıfır ile bir arasındaki değerleri tanır.
Haftalık özet: tip başına ortalama kredi, ilk denemede başarı oranı, eskalasyon oranı, review'ların bulduğu sorun oranı → yönlendirme tablosu buna göre ayarlanır.

## 11. Paralellik
Başlangıçta seri çalışma. `touches` alanları çakışmayan bağımsız görevlerde en fazla 2 worktree paralel.

## 12. Yapılmayacaklar
LLM orchestrator, agent'lar arası sohbet, uzun ömürlü agent'lar, harness için özel arayüz.

## 13. Kademeli kurulum
- A0: runner v0 (tek görev, elle tetikleme, kontroller, kayıt, tekrar deneme, eskalasyon ve review bayrağı).
- İlk 10 görevden sonra: reviewer ve haftalık ölçüm.
- Paralel değerlendirme: aynı akışın Copilot dynamic workflow olarak yazılması; stabil ve ölçülebilir ise runner'ın yerini alabilir.
