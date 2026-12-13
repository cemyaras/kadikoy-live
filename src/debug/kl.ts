import * as THREE from 'three/webgpu';

export interface KlMetrics {
  backend: string;
  drawCalls: number;
  triangles: number;
  frames: number;
  frameMsAvg: number;
  frameMsP95: number;
}

export interface KlHandle {
  ready: boolean;
  metrics(): KlMetrics;
}

declare global {
  interface Window {
    __kl?: KlHandle;
  }
}

export interface SceneParams {
  seed: number;
  hour: number | null;
  weather: string;
  fixed: boolean;
}

const WINDOW = 120;

// ?cam=x,y,z,tx,ty,tz[,fov] — named sets are resolved to this form by the shots tool.
export function applyParams(
  params: URLSearchParams,
  camera: THREE.PerspectiveCamera,
  sun: THREE.DirectionalLight,
  scene: THREE.Scene,
): SceneParams {
  const cam = params.get('cam');
  if (cam) {
    const v = cam.split(',').map(Number);
    if (v.length >= 6 && v.every(Number.isFinite)) {
      camera.position.set(v[0], v[1], v[2]);
      camera.lookAt(v[3], v[4], v[5]);
      if (v[6]) camera.fov = v[6];
      camera.updateProjectionMatrix();
    }
  }

  const tParam = params.get('t');
  const hour = tParam !== null && Number.isFinite(Number(tParam)) ? Number(tParam) : null;
  if (hour !== null) {
    const a = ((hour - 6) / 12) * Math.PI;
    sun.position.set(Math.cos(a) * 20, Math.max(Math.sin(a), 0.05) * 20, 8);
    sun.intensity = Math.sin(a) > 0 ? 2 : 0.2;
  }

  const weather = params.get('weather') ?? 'clear';
  if (weather === 'fog') scene.fog = new THREE.Fog(0xb8c4cc, 20, 120);
  if (weather === 'overcast') sun.intensity *= 0.4;

  const seed = Number(params.get('seed') ?? 0) || 0;
  return { seed, hour, weather, fixed: cam !== null };
}

export function createKl(renderer: THREE.WebGPURenderer, backend: string) {
  const deltas: number[] = [];
  let last = 0;
  let frames = 0;
  const kl: KlHandle = {
    ready: false,
    metrics() {
      const sorted = [...deltas].sort((a, b) => a - b);
      const avg = sorted.length ? sorted.reduce((s, x) => s + x, 0) / sorted.length : 0;
      const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
      return {
        backend,
        drawCalls: renderer.info.render.drawCalls,
        triangles: renderer.info.render.triangles,
        frames,
        frameMsAvg: avg,
        frameMsP95: p95,
      };
    },
  };
  window.__kl = kl;
  return {
    afterRender(now: number) {
      if (last) {
        deltas.push(now - last);
        if (deltas.length > WINDOW) deltas.shift();
      }
      last = now;
      frames++;
      if (frames >= 3) kl.ready = true;
    },
  };
}
