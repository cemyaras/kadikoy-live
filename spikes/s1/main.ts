import { WebGLRenderer } from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { city } from './scene';

const tr = {
  gpu: 'WebGPURenderer · WebGPU', fallback: 'WebGPURenderer · WebGL2', gl: 'WebGLRenderer',
  running: 'Isınma ve ölçüm sürüyor…', unsupported: 'İstenen arka uç kullanılamıyor.',
  hidden: 'Sekme gizlendi. Ölçümü yeniden başlatın.', failed: 'Ölçüm hatası',
  mean: 'Ortalama', calls: 'Çizim çağrısı', triangles: 'Üçgen', memory: 'GPU belleği',
  startup: 'Açılış', missing: 'Yok',
};
const en = {
  gpu: tr.gpu, fallback: tr.fallback, gl: tr.gl,
  running: 'Warming up and measuring…', unsupported: 'Requested backend unavailable.',
  hidden: 'Tab hidden. Restart the measurement.', failed: 'Measurement error',
  mean: 'Mean', calls: 'Draw calls', triangles: 'Triangles', memory: 'GPU memory',
  startup: 'Startup', missing: 'N/A',
};
const english = navigator.language.startsWith('en');
document.documentElement.lang = english ? 'en' : 'tr';
const t = english ? en : tr;
const status = document.querySelector('pre')!;
const mode = new URLSearchParams(location.search).get('mode') ?? 'gpu';
for (const key of ['gpu', 'fallback', 'gl'] as const) {
  const link = document.createElement('a');
  link.href = `?mode=${key}`;
  link.textContent = t[key];
  if (key === mode) link.setAttribute('aria-current', 'page');
  document.querySelector('nav')!.append(link);
}

let interrupted = document.hidden;
document.addEventListener('visibilitychange', () => { interrupted ||= document.hidden; });

async function run() {
  status.textContent = t.running;
  if (!['gpu', 'fallback', 'gl'].includes(mode)) throw new Error(t.unsupported);
  const canvas = document.querySelector('canvas')!;
  const renderer = mode === 'gl' ? new WebGLRenderer({ canvas })
    : new WebGPURenderer({ canvas, forceWebGL: mode === 'fallback' });
  if (renderer instanceof WebGPURenderer) {
    await renderer.init();
    const gpu = 'isWebGPUBackend' in renderer.backend && renderer.backend.isWebGPUBackend === true;
    if (gpu !== (mode === 'gpu')) throw new Error(t.unsupported);
  }
  renderer.setSize(1280, 720, false);
  renderer.shadowMap.enabled = true;
  renderer.info.autoReset = false;
  const { scene, camera, animate } = city();
  const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve));
  const start = await frame();
  let previous = start;
  const samples: number[] = [];
  let calls = 0;
  let triangles = 0;
  let startup = 0;
  for (let i = 0; i < 660; i++) {
    if (interrupted) throw new Error(t.hidden);
    animate((previous - start) / 1000);
    renderer.info.reset();
    renderer.render(scene, camera);
    const now = await frame();
    if (interrupted) throw new Error(t.hidden);
    if (i === 0) startup = now;
    if (i >= 60) {
      samples.push(now - previous);
      const stats = renderer.info.render;
      calls += 'drawCalls' in stats ? stats.drawCalls : stats.calls;
      triangles += stats.triangles;
    }
    previous = now;
  }
  samples.sort((a, b) => a - b);
  const average = (sum: number) => (sum / samples.length).toFixed(2);
  const memory = renderer.info.memory;
  status.textContent = [
    `${t.mean}: ${average(samples.reduce((a, b) => a + b))} ms`,
    `p95: ${samples[Math.ceil(samples.length * 0.95) - 1].toFixed(2)} ms`,
    `${t.calls}: ${average(calls)}`, `${t.triangles}: ${average(triangles)}`,
    `${t.memory}: ${'total' in memory ? (memory.total / 1048576).toFixed(2) + ' MiB' : t.missing}`,
    `${t.startup}: ${startup.toFixed(2)} ms`,
  ].join('\n');
}

run().catch(error => { status.textContent = `${t.failed}: ${error}`; });
