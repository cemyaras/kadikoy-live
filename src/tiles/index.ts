import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Group, Mesh, type BufferGeometry } from 'three/webgpu';
import { loadTerrain, surfaceAt, type Terrain } from '../terrain';
import { fitBuildings, type Part } from './buildings';

interface Manifest {
  version: number;
  terrain: Terrain;
  tiles: { uri: string; lod: number; parts: Part[] }[];
}

export async function loadTiles() {
  const path = import.meta.env.DEV ? 'dist/tiles/' : 'tiles/';
  const base = new URL(import.meta.env.BASE_URL + path, document.baseURI);
  const response = await fetch(new URL('manifest.json', base));
  if (!response.ok) throw new Error(`manifest.json: HTTP ${response.status}`);
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Karo manifesti bulunamadı: npm run compile -- --area golden');
  }
  const manifest: Manifest = await response.json();
  if (manifest.version !== 2 || !Array.isArray(manifest.tiles) || !manifest.tiles.length ||
      !manifest.tiles.every(tile => tile.lod === 0 && typeof tile.uri === 'string' && Array.isArray(tile.parts))) {
    throw new Error('Geçersiz karo manifesti');
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await loadTerrain(base, manifest.terrain);
  const tiles = await Promise.all(manifest.tiles.map(async tile => {
    const response = await fetch(new URL(tile.uri, base));
    const data = await response.arrayBuffer();
    if (!response.ok || data.byteLength < 12) throw new Error(`${tile.uri}: HTTP ${response.status}, ${data.byteLength} bayt`);
    const { scene } = await loader.parseAsync(data, base.href);
    return { scene, parts: tile.parts };
  }));
  const group = new Group();
  const water = new Set<string>();
  const buildings: { geometry: BufferGeometry; parts: Part[] }[] = [];
  const surfaces: Mesh[] = [];
  for (const tile of tiles) {
    tile.scene.traverse(object => {
      if (!(object instanceof Mesh) || Array.isArray(object.material)) return;
      const layer = object.material.name;
      object.castShadow = layer === 'buildings';
      object.receiveShadow = layer !== 'sea';
      if (layer === 'sea') {
        const p = object.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i++) water.add(`${p.getX(i)}:${p.getZ(i)}`);
      } else if (layer === 'buildings') {
        buildings.push({ geometry: object.geometry, parts: tile.parts });
      } else surfaces.push(object);
    });
    group.add(tile.scene);
  }
  // K7: kotlar ODbL karolarına yazılmaz. S3 planı özgün K3 boylarını
  // okuduktan sonra, ilk çizimden önce bir kez birleştir.
  function fitTerrain() {
    fitBuildings(buildings, manifest.terrain.cell);
    for (const { geometry, material } of surfaces) {
      const land = !Array.isArray(material) && material.name === 'land';
      const p = geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        const h = land && water.has(`${x}:${z}`) ? 0 : surfaceAt(x, z);
        p.setY(i, p.getY(i) + h);
      }
    }
    for (const { geometry } of [...buildings, ...surfaces]) {
      geometry.getAttribute('position').needsUpdate = true;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
  }
  return { group, fitTerrain };
}
