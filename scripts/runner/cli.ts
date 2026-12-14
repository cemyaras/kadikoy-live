import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { header, isKind, routes, route } from "./config.js";
import type { Entry } from "./tasks.js";

const quote = (s: string) => /^[\w./=-]+$/.test(s) ? s : `'${s.replaceAll("'", "'\\''")}'`;
const show = (args: string[]) => console.log(["copilot", ...args].map(quote).join(" "));

export function classify({ doc }: Entry, cwd: string, dry: boolean) {
  const args = ["-p", `Görevi sınıflandır:\n${doc}`, "--decision", "choice",
    ...Object.keys(routes).flatMap(k => ["--choice", k]), "--no-ask-user", "--output-format", "json"];
  if (dry) {
    show(args);
    console.warn("Dry-run: sınıflandırma yerine standard gösteriliyor.");
  } else {
    const r = spawnSync("copilot", args, { cwd, encoding: "utf8" });
    if (r.status === 0) {
      try {
        const value = JSON.parse(r.stdout)?.answer?.value;
        if (isKind(value)) return value;
      } catch (e) {
        if (!(e instanceof SyntaxError)) throw e;
      }
    }
    console.warn("Decision başarısız, standard kullanılacak:", r.error?.message || r.stderr || r.stdout);
  }
  return "standard";
}

export function command({ task, doc }: Entry, attempt: number, session: string, limit: number, retry: string) {
  const { model, effort } = route(task.type || "standard", attempt);
  const prompt = attempt === 2 ? retry :
    `${header}\n\n${doc}\n${task.context.map(p => `@${p}`).join("\n")}`;
  const name = `${task.id}-${session}-${attempt}`;
  const usageFile = resolve(".worktrees", `${name}.json`);
  const args = ["-p", prompt, "--model", model, "--effort", effort, "--max-ai-credits", String(limit),
    "--no-ask-user", "--assisted-approval", "--session-id", session, "--output-format", "json", "--usage-output-file", usageFile,
    `--share=${resolve("logs", `${name}.md`)}`, "--deny-tool", "shell(git push)",
    ...["data/**", "dist/**", "logs/**", "*.parquet", "*.glb", "*.ktx2"].flatMap(p => ["--deny-tool", `read(${p})`]),
    ...task.touches.flatMap(p => ["--allow-tool", `write(${p})`]),
    ...["npm", "npx", "python", "python3", "uv"].flatMap(p => ["--allow-tool", `shell(${p}:*)`])];
  return { model, effort, args, usageFile, print: () => show(args) };
}

export async function run(cwd: string, program: string, args: string[], onLine?: (s: string) => void) {
  // Ajan ve kabul komutları bu işaretle çalışır; `approve` bu ortamda reddedilir (K14).
  const env = { ...process.env, KADIKOY_RUNNER_CHILD: "1" };
  const child = spawn(program, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
  const tail: string[] = [];
  function keep(line: string) {
    tail.push(line);
    if (tail.length > 80) tail.shift();
  }
  createInterface({ input: child.stdout }).on("line", onLine ?? keep);
  createInterface({ input: child.stderr }).on("line", keep);
  const [code, signal] = await once(child, "close");
  return { code, signal, tail: tail.join("\n") };
}

type Metrics = { usage: { inputTokens: number; outputTokens: number } };
export async function invoke(cwd: string, { args, usageFile }: ReturnType<typeof command>) {
  let nano: number | undefined;
  let output: number | null = null;
  let error = "";
  const result = await run(cwd, "copilot", args, line => {
    try {
      const { type, data, exitCode } = JSON.parse(line);
      if (type === "session.usage_checkpoint") nano = data.totalNanoAiu;
      if (type === "assistant.message" && Number.isSafeInteger(data.outputTokens)) {
        output = (output ?? 0) + data.outputTokens;
      }
      if (type === "session.error") error = data.message;
      if (type === "result" && exitCode) error ||= `Copilot: ${exitCode}`;
    } catch (e) {
      error = `Geçersiz Copilot JSONL: ${e}`;
    }
  });
  let inputTokens: number | null = null;
  let outputTokens: number | null = null;
  if (existsSync(usageFile)) {
    const raw = readFileSync(usageFile, "utf8");
    unlinkSync(usageFile);
    const stats: { totalNanoAiu: number; modelMetrics: Record<string, Metrics> } = JSON.parse(raw);
    nano = stats.totalNanoAiu ?? nano;
    const models = Object.values(stats.modelMetrics);
    inputTokens = models.reduce((n, m) => n + m.usage.inputTokens, 0);
    outputTokens = models.reduce((n, m) => n + m.usage.outputTokens, 0);
  }
  if (result.code !== 0) error ||= result.tail || `Copilot: ${result.signal ?? result.code}`;
  return { nano, inputTokens, outputTokens, output, error };
}
