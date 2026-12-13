# Görevler

Her görev bir YAML dosyasıdır. Şema ve akış: [docs/harness.md](../docs/harness.md) §3–§7.

| Alan | Anlamı |
|---|---|
| `type` | `mechanical` · `standard` · `graphics` · `architecture` → model seçimi |
| `depends_on` | Önce bitmesi gereken görevler |
| `touches` | Değiştirilebilecek yollar (glob) |
| `context` | Agent'a verilecek dosyalar |
| `acceptance` | Hepsi 0 ile çıkmalı |
| `budget` | `max_credits` (görev toplamı), `max_attempts` |
| `status` | `pending` · `running` · `done` · `blocked` |
| `notes` | Denemeler arası kısa özet (transkript değil) |

## Runner hazır olana kadar (T-0001)
Görevleri Copilot CLI ile elle çalıştır. Repo kökünde:

```sh
copilot -p "tasks/T-0001.yaml görevini AGENTS.md kurallarına göre uygula. @AGENTS.md @tasks/T-0001.yaml" \
  --model gpt-6.3-astra --effort high --max-ai-credits 30 --no-ask-user --assisted-approval \
  --deny-tool 'shell(git push)' --share logs/T-0001.md
```

Model adlarının tam yazımını `/model` ile kontrol et. Bitince `status` alanını elle güncelle.
