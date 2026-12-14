# Görevler

Her görev bir YAML dosyasıdır. Şema ve akış: [docs/harness.md](../docs/harness.md) §3–§7.

| Alan | Anlamı |
|---|---|
| `id`, `title`, `goal` | Dosya adıyla eşleşen `T-XXXX`, başlık ve görev tanımı |
| `type` | `mechanical` · `standard` · `graphics` · `architecture`; boşsa decision ile belirlenir, hata halinde `standard` |
| `depends_on` | Önce bitmesi gereken görevler |
| `touches` | Değiştirilebilecek yollar (glob) |
| `context` | Agent'a verilecek dosyalar |
| `acceptance` | Hepsi 0 ile çıkmalı |
| `budget` | `max_credits` (görev toplamı), `max_attempts` |
| `gate` | İsteğe bağlı; `true` ise aşama çıkışıdır ve kullanıcı onayı ister (K14) |
| `status` | `pending` · `running` · `awaiting-approval` · `done` · `blocked` |
| `notes` | Denemeler arası kısa özet (transkript değil) |

## Runner v0
Repo kökünde Node.js 22.5+ ve oturum açılmış Copilot CLI ile:

```sh
npm ci
npm run typecheck
npm run task -- T-0002 --dry-run
npm run task -- next
npm run task -- T-0006
```

`next` kimlik sırasıyla bağımlılıkları `done` olan ilk `pending` görevi seçer.
`--dry-run` Copilot çağırmaz, dosya yazmaz; açık kimlikle henüz hazır olmayan görevleri de gösterir.
Gerçek koşu temiz bir yerel `main` ister. `acceptance` komutları worktree içinde kabukta çalışır;
yalnızca güvendiğin görevleri çalıştır. CLI yeni oturum için en az 30 kredi ister. Daha düşük
bütçeler otomatik yükseltilmez; insan onayı gerekir.

Runner başarılı değişiklikleri yerel `main` ile birleştirir ve worktree'yi kaldırır.
Görev ve `state/` kayıtlarını ayrı commit eder, push yapmaz. `blocked` olursa oluşturulmuş
`.worktrees/<id>` inceleme için korunur. Yeniden denemeden önce değişiklikleri değerlendir,
worktree'yi kaldır ve görevi `pending` yap. Elle yürütülen T-0001'in durumunu da elle güncelle.

## Aşama kapısı
`gate: true` olan görev kontroller geçince `main` ile birleştirilir ama `awaiting-approval`
durumunda kalır; ona bağlı görevler başlamaz. Raporu ve görüntüleri inceledikten sonra
etkileşimli bir terminalde onayla:

```sh
npm run task -- approve T-0031
```

Komut görev kimliğini yeniden yazmanı ister; ajanların başlattığı süreçlerde çalışmaz.
