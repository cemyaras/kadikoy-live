import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseDocument } from "yaml";
import { isKind, type Kind } from "./config.js";

type Task = {
  id: string;
  title: string;
  type?: Kind | "" | null;
  depends_on: string[];
  touches: string[];
  context: string[];
  goal: string;
  acceptance: string[];
  budget: { max_credits: number; max_attempts: number };
  gate?: boolean;
  status: "pending" | "running" | "awaiting-approval" | "done" | "blocked";
  notes: string;
};

const text = (v: unknown): v is string => typeof v === "string" && !!v.trim();
const list = (v: unknown): v is string[] => Array.isArray(v) && v.every(text);
const local = (path: string) => !/^(\/|[A-Za-z]:)|(^|\/)\.\.(\/|$)|[\\\0\r\n]/.test(path);
const fields = ["id", "title", "type", "depends_on", "touches", "context", "goal", "acceptance", "budget", "gate", "status", "notes"];
const statuses = ["pending", "running", "awaiting-approval", "done", "blocked"];

function validate(t: unknown, id: string): asserts t is Task {
  if (!t || typeof t !== "object") throw Error(`${id}: YAML nesnesi gerekli`);
  const task = t as Partial<Task>;
  const b = task.budget;
  if (Object.keys(task).some(key => !fields.includes(key)) ||
      task.id !== id || !text(task.title) || !text(task.goal) || typeof task.notes !== "string" ||
      (task.type != null && task.type !== "" && !isKind(task.type)) ||
      !list(task.depends_on) || !task.depends_on.every(d => /^T-\d{4}$/.test(d) && d !== id) ||
      !list(task.touches) || !task.touches.length || !task.touches.every(local) ||
      !list(task.context) || !task.context.every(p => local(p) && !/(^|\/)(data|dist|logs)\/|\.(parquet|glb|ktx2)(#|$)/i.test(p)) ||
      !list(task.acceptance) || !task.acceptance.length || task.acceptance.some(c => /\bgit\s+push\b/.test(c)) ||
      !b || Object.keys(b).length !== 2 || !Number.isSafeInteger(b.max_attempts) || b.max_attempts < 1 ||
      !Number.isFinite(b.max_credits) || b.max_credits <= 0 ||
      (task.gate !== undefined && typeof task.gate !== "boolean") ||
      (task.status === "awaiting-approval" && !task.gate) ||
      !task.status || !statuses.includes(task.status)) {
    throw Error(`${id}: geçersiz görev şeması (tasks/README.md)`);
  }
}

export function loadTasks() {
  const tasks = readdirSync("tasks").filter(f => /^T-.*\.yaml$/.test(f)).sort().map(name => {
    const file = `tasks/${name}`;
    const doc = parseDocument(readFileSync(file, "utf8"));
    if (doc.errors.length) throw doc.errors[0];
    if (!/^T-\d{4}\.yaml$/.test(name)) throw Error(`Geçersiz görev adı: ${name}`);
    const task: unknown = doc.toJS();
    validate(task, name.slice(0, -5));
    return { file, doc, task };
  });
  for (const { task } of tasks) {
    for (const dep of task.depends_on) {
      if (!tasks.some(t => t.task.id === dep)) throw Error(`${task.id}: bilinmeyen bağımlılık ${dep}`);
    }
  }
  return tasks;
}

export type Entry = ReturnType<typeof loadTasks>[number];

export function save(tasks: Entry[], { file, task, doc }: Entry, status: Task["status"], notes: string) {
  task.status = status;
  task.notes = notes;
  if (task.type) doc.set("type", task.type);
  doc.set("status", status);
  doc.set("notes", notes);
  writeFileSync(file, doc.toString({ lineWidth: 0 }));
  const rows = tasks.map(({ task: t }) => `| ${t.id} | ${t.title.replaceAll("|", "\\|")} | ${t.status} |`);
  writeFileSync("state/STATUS.md", `# Durum\n\n| Görev | Başlık | Durum |\n|---|---|---|\n${rows.join("\n")}\n`);
}
