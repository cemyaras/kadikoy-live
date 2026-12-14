import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { matchesGlob } from "node:path";
import { createInterface } from "node:readline/promises";
import { classify, command, invoke, run } from "./cli.js";
import { minCredits } from "./config.js";
import { loadTasks, save, type Entry } from "./tasks.js";

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trimEnd();
const main = (...args: string[]) => git(".", ...args);
const trailer = "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>";

function commitState({ file, task }: Entry, attempted: boolean) {
  const files = [file, "state/STATUS.md"];
  if (attempted) files.push("state/runs.jsonl");
  main("add", "--", ...files);
  main("commit", "--only", "-m", `${task.id}: ${task.status}`, "-m", trailer, "--", ...files);
}

function inspect(cwd: string, base: string, touches: string[]) {
  git(cwd, "add", "-A");
  const diff = (...args: string[]) => git(cwd, "diff", "--cached", "--no-renames", ...args, base);
  const files = diff("--name-only", "-z").split("\0").filter(Boolean);
  const outside = files.filter(file => !touches.some(glob => matchesGlob(file, glob)));
  if (outside.length) throw Error(`Kapsam dışı: ${outside.join(", ")}`);
  return diff("--numstat").split("\n").reduce((sum, row) => {
    const [added, removed] = row.split("\t");
    return sum + (+added || 0) + (+removed || 0);
  }, 0);
}

function merge(cwd: string, message: string) {
  if (git(cwd, "diff", "--cached", "--name-only")) {
    git(cwd, "commit", "-m", message, "-m", trailer);
  }
  if (main("branch", "--show-current") !== "main") throw Error("main değişti");
  try {
    main("merge", "--no-edit", git(cwd, "rev-parse", "HEAD"));
  } catch (e) {
    const conflicts = main("diff", "--name-only", "--diff-filter=U");
    if (conflicts) {
      main("merge", "--abort");
      throw Error(`Merge çakışması: ${conflicts}`);
    }
    throw e;
  }
}

async function execute(tasks: Entry[], entry: Entry, dry: boolean) {
  const { task } = entry;
  const { id, budget, touches } = task;
  const cwd = `.worktrees/${id}`;
  let session = randomUUID();
  let limit = budget.max_credits;
  const minimum = `Copilot CLI en az ${minCredits} kredi istiyor; bütçe artırımı için insan onayı gerekli.`;
  if (dry) {
    console.log(`git worktree add --detach ${cwd} main\ncd ${cwd}`);
    task.type ||= classify(entry, cwd, true);
    entry.doc.set("type", task.type);
    entry.doc.set("status", "running");
    command(entry, 1, session, limit, "").print();
    if (limit < minCredits) console.warn(minimum);
    return;
  }
  if (main("branch", "--show-current") !== "main" || main("status", "--porcelain")) {
    throw Error("Runner için temiz bir yerel main gerekli.");
  }
  mkdirSync("state", { recursive: true });
  if (limit < minCredits) {
    save(tasks, entry, "blocked", minimum);
    commitState(entry, false);
    throw Error(minimum);
  }
  mkdirSync("logs", { recursive: true });
  const base = main("rev-parse", "main");
  main("worktree", "add", "--detach", cwd, base);
  if (existsSync(`${cwd}/package-lock.json`)) {
    execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd, stdio: "inherit" });
  }
  task.type ||= classify(entry, cwd, false);
  save(tasks, entry, "running", task.notes);
  let spent = 0;
  let previous = { nano: 0, input: 0, output: 0 };
  let retry = "";
  const max = Math.min(budget.max_attempts, 3);
  for (let attempt = 1; attempt <= max; attempt++) {
    if (attempt === 3) {
      session = randomUUID();
      previous = { nano: 0, input: 0, output: 0 };
      limit = Math.floor(budget.max_credits - spent / 1e9);
    }
    const start = Date.now();
    const cmd = command(entry, attempt, session, limit, retry);
    const checks = [];
    let credits = null, inputTokens = null, outputTokens = null;
    let reviewRequired = task.type === "architecture" ||
      touches.some(p => /^(src\/render|compiler|(?:src\/)?(?:contracts?|schemas?))(\/|$)/.test(p));
    let notes = "";
    let status: "done" | "awaiting-approval" | "blocked" | "running" = "blocked";
    try {
      const head = main("rev-parse", "HEAD");
      const usage = await invoke(cwd, cmd);
      if (main("rev-parse", "HEAD") !== head) throw Error("Ajan çalışırken main değişti; inceleme gerekli.");
      const { nano } = usage;
      if (nano == null || !Number.isSafeInteger(nano) || nano < previous.nano) {
        throw Error(usage.error || "Kredi kullanımı doğrulanamadı.");
      }
      credits = (nano - previous.nano) / 1e9;
      spent += nano - previous.nano;
      inputTokens = usage.inputTokens === null ? null : usage.inputTokens - previous.input;
      outputTokens = usage.outputTokens === null ? usage.output : usage.outputTokens - previous.output;
      previous = { nano, input: usage.inputTokens ?? 0, output: usage.outputTokens ?? 0 };
      if (spent > budget.max_credits * 1e9) throw Error("Kredi bütçesi aşıldı.");
      if (usage.error) throw Error(usage.error);
      const lines = inspect(cwd, base, touches);
      reviewRequired ||= lines > 300;
      if (git(cwd, "diff", "--cached", "--name-only", base, "--", "package.json", "package-lock.json")) {
        await run(cwd, "npm", ["install", "--no-audit", "--no-fund"]);
      }
      for (const check of task.acceptance) {
        const result = await run(cwd, "sh", ["-c", `exec 2>&1\n${check}`]);
        checks.push({ command: check, ...result });
        if (result.code !== 0) {
          retry = `${check} (${result.signal ?? result.code})\n${result.tail}`;
          notes = `${check} başarısız: ${result.tail.split("\n").slice(-4).join(" ").slice(-400)}`;
          break;
        }
        if (check.includes("--compare") && /ssim["\s:=]+0\.\d*[1-9]/i.test(result.tail)) reviewRequired = true;
      }
      if (!notes) {
        const finalLines = inspect(cwd, base, touches);
        reviewRequired ||= attempt > 1 || finalLines > 300;
        merge(cwd, `${id}: ${task.title}`);
        status = task.gate ? "awaiting-approval" : "done";
        notes = `${attempt}. denemede kontroller geçti, main ile birleştirildi.` +
          (task.gate ? ` Kullanıcı onayı bekleniyor: npm run task -- approve ${id}` : "");
      } else if (spent >= budget.max_credits * 1e9) {
        notes += " Kredi bütçesi tükendi.";
      } else if (attempt === 2 && max === 3 && budget.max_credits - spent / 1e9 < minCredits) {
        notes += ` ${minimum}`;
      } else if (attempt < max) {
        status = "running";
      }
    } catch (e) {
      notes = String(e).slice(0, 600);
    }
    appendFileSync("state/runs.jsonl", JSON.stringify({
      id, type: task.type, model: cmd.model, effort: cmd.effort, session, attempt,
      timestamp: new Date(start), durationMs: Date.now() - start, credits, inputTokens, outputTokens,
      checks, reviewRequired, status, notes,
    }) + "\n");
    save(tasks, entry, status, notes);
    console.log(`${id} [${status}] ${notes}`);
    if (status !== "running") break;
  }
  commitState(entry, true);
  if (task.status === "done" || task.status === "awaiting-approval") main("worktree", "remove", cwd);
  else process.exitCode = 1;
}

// Aşama kapısı (K14): yalnızca kullanıcı, ana çalışma ağacında ve etkileşimli terminalde onaylar.
async function approve(id: string) {
  if (!process.stdin.isTTY || !process.stdout.isTTY || process.env.CI || process.env.KADIKOY_RUNNER_CHILD) {
    throw Error("approve yalnızca kullanıcı tarafından etkileşimli terminalde çalıştırılır.");
  }
  if (main("rev-parse", "--git-dir") !== main("rev-parse", "--git-common-dir") ||
      main("branch", "--show-current") !== "main") {
    throw Error("approve yalnızca ana çalışma ağacında, main dalında çalışır.");
  }
  const tasks = loadTasks();
  const entry = tasks.find(t => t.task.id === id);
  if (!entry || entry.task.status !== "awaiting-approval") throw Error(`${id} onay beklemiyor.`);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`${id} (${entry.task.title}) çıktısını incelediysen onay için kimliği yaz: `);
  rl.close();
  if (answer.trim() !== id) throw Error("Onay verilmedi.");
  const timestamp = new Date();
  const notes = `${entry.task.notes} Kullanıcı onayladı: ${timestamp.toISOString().slice(0, 10)}.`.trim();
  mkdirSync("state", { recursive: true });
  appendFileSync("state/runs.jsonl", JSON.stringify({ id, timestamp, approval: true, status: "done" }) + "\n");
  save(tasks, entry, "done", notes);
  commitState(entry, true);
  console.log(`${id} [done] onaylandı.`);
}

async function start() {
  const args = process.argv.slice(2);
  if (args[0] === "approve") {
    if (args.length !== 2 || !/^T-\d{4}$/.test(args[1])) throw Error("npm run task -- approve <T-XXXX>");
    return approve(args[1]);
  }
  const dry = args.includes("--dry-run");
  const [id] = args.filter(a => a !== "--dry-run");
  if (!id || args.length !== (dry ? 2 : 1)) throw Error("npm run task -- <T-XXXX|next|all> [--dry-run]");
  if (id === "all" && !dry) {
    for (;;) {
      const tasks = loadTasks();
      const entry = tasks.find(({ task }) => task.status === "pending" &&
        task.depends_on.every(dep => tasks.some(t => t.task.id === dep && t.task.status === "done")));
      if (!entry) return console.log("Çalıştırılabilir görev kalmadı.");
      await execute(tasks, entry, false);
      if (entry.task.status !== "done") return;
    }
  }
  const tasks = loadTasks();
  const ready = ({ task }: Entry) => task.status === "pending" &&
    task.depends_on.every(dep => tasks.some(t => t.task.id === dep && t.task.status === "done"));
  const entry = tasks.find(t => id === "next" || id === "all" ? ready(t) : t.task.id === id);
  if (!entry) throw Error(`Uygun görev bulunamadı: ${id}`);
  if (!dry && !ready(entry)) throw Error(`${id} pending değil veya bağımlılıkları tamamlanmamış.`);
  await execute(tasks, entry, dry);
}

start().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
