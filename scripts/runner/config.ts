export const routes = {
  mechanical: { model: "gpt-6-luna", effort: "low" },
  standard: { model: "claude-sonnet-5.5", effort: "medium" },
  graphics: { model: "gpt-6.3-astra", effort: "high" },
  architecture: { model: "gpt-6.3-astra", effort: "high" },
} as const;

export type Kind = keyof typeof routes;
export function isKind(value: unknown): value is Kind {
  return typeof value === "string" && Object.hasOwn(routes, value);
}

export function route(kind: Kind, attempt: number) {
  if (attempt < 3) return routes[kind];
  if (kind === "mechanical") return routes.standard;
  if (kind === "standard") return routes.architecture;
  return { model: "claude-opus-5.5", effort: "high" };
}

export const minCredits = 30;
export const header = `AGENTS.md kurallarına göre aşağıdaki görevi uygula. Yalnızca touches kapsamını değiştir.
Görev ve durum dosyalarını, commit ve merge işlemlerini runner yönetir. Git push yapma.
data/, dist/, logs/, *.parquet, *.glb, *.ktx2 ve büyük JSON/GeoJSON dosyalarını okuma.
Onaylanmamış bağımlılık, veri kaynağı, lisans, ADR veya bütçe değişikliği yapma.
Bitirmeden önce oluşturduğun geçici dosya ve dizinleri sil; kapsam dışındaki bir dosyaya ihtiyaç duyarsan geçici çözüm yazma, görev notuna yaz.`;
