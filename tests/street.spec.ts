import { expect, test } from '@playwright/test';
import type { Mesh, Scene } from 'three/webgpu';

test('asfalt, parke, yol çizgisi ve bordür ayrılır, ağaçlar bina ve yolların dışında', async ({page}) => {
  await page.route('**/street-test', route => route.fulfill({contentType:'text/html',body:'<main></main>'}));
  await page.goto('/street-test');
  const result = await page.evaluate(async ([tiles, plan, surface, terrain]) => {
    const { loadTiles }: typeof import('../src/tiles') = await import(tiles);
    const { isTree, planStreet }: typeof import('../src/render/street/plan') = await import(plan);
    const { finishStreets }: typeof import('../src/render/street/surface') = await import(surface);
    const { surfaceAt }: typeof import('../src/terrain') = await import(terrain);
    const { group, fitTerrain } = await loadTiles();
    const scene = group as unknown as Scene;
    fitTerrain();
    finishStreets(scene);
    const trees = planStreet(scene, 1).filter(s => isTree(s.kind));
    const names = new Set<string>();
    let hits = 0, error = 0;
    group.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh || Array.isArray(mesh.material)) return;
      const name = mesh.material.name;
      names.add(name);
      const p = mesh.geometry.getAttribute('position'), idx = mesh.geometry.index;
      if (name === 'walk') for (let i = 0; i < p.count; i++) {
        error = Math.max(error, Math.abs(p.getY(i) - surfaceAt(p.getX(i),p.getZ(i)) - 0.21));
      }
      if (!idx || !['buildings','roads','paving','sea'].includes(name)) return;
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i), b = idx.getX(i+1), c = idx.getX(i+2);
        const ax = p.getX(a), az = p.getZ(a), bx = p.getX(b), bz = p.getZ(b), cx = p.getX(c), cz = p.getZ(c);
        const d = (bx-ax)*(cz-az)-(bz-az)*(cx-ax);
        if (Math.abs(d) < 1e-8) continue;
        const left = Math.min(ax,bx,cx), right = Math.max(ax,bx,cx);
        for (const { point: {x,z} } of trees) {
          if (x < left || x > right) continue;
          const u = ((x-ax)*(cz-az)-(z-az)*(cx-ax))/d;
          const v = ((bx-ax)*(z-az)-(bz-az)*(x-ax))/d;
          if (u >= 0 && v >= 0 && u+v <= 1) hits++;
        }
      }
    });
    return { names:[...names], hits, error, total:trees.length, plane:trees.filter(s => s.kind==='plane').length };
  }, ['/src/tiles/index.ts','/src/render/street/plan.ts','/src/render/street/surface.ts','/src/terrain/index.ts']);
  console.log(result);
  expect(result.names).toEqual(expect.arrayContaining(['roads','walk','paving','paint']));
  expect(result.total).toBeGreaterThan(152);
  expect(result.hits).toBe(0);
  expect(result.error).toBeLessThan(0.00001);
});
