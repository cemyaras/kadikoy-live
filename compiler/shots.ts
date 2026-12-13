import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const golden = [
  { name: 'panorama', position: [-475, 85, -150], target: [-95, 8, -75], fov: 42, time: 17, weather: 'clear', seed: 1 },
  { name: 'altiyol', position: [294, 2, 66], target: [246, 5, 60], fov: 60, time: 12, weather: 'clear', seed: 1 },
  { name: 'carsi', position: [-115, 2, 129], target: [-85, 5, 84], fov: 65, time: 12, weather: 'clear', seed: 1 },
  { name: 'rihtim', position: [-350, 55, -270], target: [-235, 0, -75], fov: 42, time: 21, weather: 'clear', seed: 1 },
  { name: 'iskele', position: [-250, 39, -190], target: [-165, 0, -65], fov: 50, time: 17, weather: 'rain', seed: 1 },
  { name: 'golden-overview', position: [0, 970, 650], target: [0, 0, 0], fov: 35, time: 14, weather: 'clear', seed: 1 },
];

const args = process.argv.slice(2);
const source = 'scripts/shots';
const config = JSON.parse(readFileSync(join(source, 'cameras.json'), 'utf8'));

function run(directory: string) {
  execFileSync('tsx', [join(directory, 'index.ts'), ...args], { stdio: 'inherit' });
}

if (!args.includes('golden') || config.sets.golden) {
  run(source);
} else {
  // Araç yalnızca kendi dizinindeki cameras.json'u okuyor. Orijinal ayarları
  // değiştirmeden aynı çekim, metrik ve SSIM kodunu ek kamera setiyle çalıştır.
  const dir = mkdtempSync('compiler/.shots-');
  try {
    for (const file of ['index.ts', 'ssim.browser.js']) {
      copyFileSync(join(source, file), join(dir, file));
    }
    config.sets.golden = golden;
    writeFileSync(join(dir, 'cameras.json'), JSON.stringify(config));
    run(dir);
  } finally {
    rmSync(dir, { recursive: true });
  }
}
