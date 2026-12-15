import { expect, test } from '@playwright/test';
import type { Mesh, Scene } from 'three/webgpu';

test('rıhtım gerçek kara-deniz sınırını izler ve iskelelerde korkuluk kesilir', async ({page}) => {
  await page.route('**/geometry-test', route => route.fulfill({contentType:'text/html',body:'<main></main>'}));
  await page.goto('/geometry-test');
  const result = await page.evaluate(async ([tiles, shore]) => {
    const { loadTiles }: typeof import('../src/tiles') = await import(tiles);
    const { addShore, shoreline, pierZone }: typeof import('../src/render/shore') = await import(shore);
    const { group, fitTerrain } = await loadTiles();
    fitTerrain();
    const scene = group as unknown as Scene;
    const edges = shoreline(scene);
    const info = addShore(scene);
    const wall = (scene.getObjectByName('quay') as Mesh).geometry.getAttribute('position');
    const degree = new Map<string,number>();
    let index = 0, missing = 0, gates = 0;
    for (const [a,b] of edges) {
      const gate = [a,b,a.clone().lerp(b,0.5)].some(pierZone);
      if (gate) gates++;
      for (const [i,p] of [a,b].entries()) {
        const key = p.x + ':' + p.z;
        degree.set(key, (degree.get(key) ?? 0) + 1);
        const j = index + (i ? 4 : 2);
        if (wall.getX(j) !== p.x || wall.getZ(j) !== p.z ||
            Math.abs(wall.getY(j) - p.y - (gate ? 0 : 0.19)) > 0.001) missing++;
        if (wall.getY(index+i) >= 0) missing++;
      }
      index += gate ? 6 : 18;
    }
    const fence = (scene.getObjectByName('railing') as Mesh).geometry.getAttribute('position');
    return { ...info, missing, gates, ends:[...degree.values()].filter(n => n === 1).length,
      panels: fence.count / 6 };
  }, ['/src/tiles/index.ts','/src/render/shore/index.ts']);
  console.log(result);
  expect(result.edges).toBeGreaterThan(100);
  expect(result.ends).toBe(2);
  expect(result.missing).toBe(0);
  expect(result.gates).toBeGreaterThan(0);
  expect(result.panels).toBe(result.edges-result.gates);
  expect(result.posts).toBeGreaterThan(0);
});
