import { chromium, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const PORT = 5173;
const BASE = `http://localhost:${PORT}`;

interface Cam {
  name: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  mobileFov?: number;
  time: number;
  weather: string;
  seed: number;
}
interface CamConfig {
  threshold: number;
  sets: Record<string, Cam[]>;
}

const profiles = [
  { id: 'desktop', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false },
  { id: 'mobile', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true },
];

function parseArgs(argv: string[]) {
  const o = { cams: '', compare: false, updateBaseline: false, threshold: NaN };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--cams') o.cams = argv[++i] ?? '';
    else if (a === '--compare') o.compare = true;
    else if (a === '--update-baseline') o.updateBaseline = true;
    else if (a === '--threshold') o.threshold = Number(argv[++i]);
    else throw new Error(`Bilinmeyen argüman: ${a}`);
  }
  if (!o.cams) throw new Error('Kullanım: npm run shots -- --cams <set> [--compare] [--update-baseline] [--threshold n]');
  if (o.compare && o.updateBaseline) throw new Error('--compare ve --update-baseline birlikte kullanılamaz');
  return o;
}

async function serverUp(): Promise<boolean> {
  try {
    return (await fetch(BASE)).ok;
  } catch {
    return false;
  }
}

async function startServer(): Promise<ChildProcess | null> {
  if (await serverUp()) return null;
  const child = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
    cwd: root,
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    if (await serverUp()) return child;
    await new Promise((r) => setTimeout(r, 300));
  }
  child.kill();
  throw new Error('Vite sunucusu başlamadı');
}

function camUrl(c: Cam, isMobile: boolean): string {
  const fov = isMobile ? c.mobileFov ?? c.fov : c.fov;
  const cam = [...c.position, ...c.target, fov].join(',');
  const q = new URLSearchParams({
    cam,
    t: String(c.time),
    weather: c.weather,
    seed: String(c.seed),
    webgl: '1',
  });
  return `${BASE}/?${q}`;
}

async function ssim(page: Page, a: string, b: string): Promise<{ ssim: number; error?: string }> {
  const fn = readFileSync(join(here, 'ssim.browser.js'), 'utf8');
  const urls = [a, b].map((f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`);
  return page.evaluate(`${fn}(${JSON.stringify(urls)})`) as Promise<{ ssim: number; error?: string }>;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cfg = JSON.parse(readFileSync(join(here, 'cameras.json'), 'utf8')) as CamConfig;
  const cams = cfg.sets[args.cams];
  if (!cams) throw new Error(`Kamera seti yok: ${args.cams} (mevcut: ${Object.keys(cfg.sets).join(', ')})`);
  const threshold = Number.isFinite(args.threshold) ? args.threshold : cfg.threshold;

  const date = new Date().toISOString().slice(0, 10);
  const outDir = join(root, 'reports/shots', date);
  const baseDir = join(root, 'reports/shots/baseline');
  mkdirSync(outDir, { recursive: true });
  mkdirSync(baseDir, { recursive: true });

  const server = await startServer();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const metrics: Record<string, unknown>[] = [];
  const comparisons: Record<string, unknown>[] = [];
  let failed = false;

  try {
    const cmpPage = args.compare ? await (await browser.newContext()).newPage() : null;
    if (cmpPage) await cmpPage.goto('about:blank');
    for (const p of profiles) {
      const ctx = await browser.newContext({
        viewport: p.viewport,
        deviceScaleFactor: p.deviceScaleFactor,
        isMobile: p.isMobile,
        hasTouch: p.isMobile,
      });
      for (const c of cams) {
        const page = await ctx.newPage();
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.goto(camUrl(c, p.isMobile));
        await page.waitForFunction(() => window.__kl?.ready === true, null, { timeout: 30_000 });
        const m = await page.evaluate(() => window.__kl!.metrics());
        const file = `${c.name}-${p.id}.png`;
        const shot = join(outDir, file);
        await page.screenshot({ path: shot });
        await page.close();
        metrics.push({ set: args.cams, cam: c.name, profile: p.id, ...m, errors });

        if (errors.length) failed = true;
        if (cmpPage) {
          const base = join(baseDir, file);
          if (!existsSync(base)) {
            failed = true;
            console.error(`Referans bulunamadı: ${base}`);
            comparisons.push({ cam: c.name, profile: p.id, status: 'no-baseline' });
          } else {
            const r = await ssim(cmpPage, base, shot);
            const pass = !r.error && r.ssim >= threshold;
            if (!pass) failed = true;
            comparisons.push({ cam: c.name, profile: p.id, ssim: r.ssim, threshold, status: pass ? 'pass' : 'fail', error: r.error });
          }
        }
        console.log(`${p.id}/${c.name}: ${m.backend} draw=${m.drawCalls} tri=${m.triangles}`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server?.kill();
  }

  const generatedAt = new Date().toISOString();
  writeFileSync(
    join(root, 'reports/metrics.json'),
    JSON.stringify({ generatedAt, note: 'Yazılım render FPS anlamsız; yalnızca sayaçlar geçerli.', shots: metrics }, null, 2) + '\n',
  );
  if (args.compare) {
    writeFileSync(join(outDir, 'compare.json'), JSON.stringify({ generatedAt, threshold, results: comparisons }, null, 2) + '\n');
    console.log(`SSIM raporu: reports/shots/${date}/compare.json`);
  }
  if (failed) process.exit(1);
  if (args.updateBaseline) {
    for (const p of profiles) {
      for (const c of cams) {
        const file = `${c.name}-${p.id}.png`;
        copyFileSync(join(outDir, file), join(baseDir, file));
      }
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
