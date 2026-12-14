import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Mesh, MeshBasicMaterial, type Color, type Scene } from 'three/webgpu';

interface Manifest {
  version: number;
  tiles: { uri: string; lod: number }[];
}

export async function loadTiles(scene: Scene, seaColor: Color) {
  const path = import.meta.env.DEV ? 'dist/tiles/' : 'tiles/';
  const base = new URL(import.meta.env.BASE_URL + path, document.baseURI);
  const response = await fetch(new URL('manifest.json', base));
  if (!response.ok) throw new Error(`manifest.json: HTTP ${response.status}`);
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Karo manifesti bulunamadı: npm run compile -- --area golden');
  }
  const manifest: Manifest = await response.json();
  if (manifest.version !== 1 || !Array.isArray(manifest.tiles) || !manifest.tiles.length ||
      !manifest.tiles.every(tile => tile.lod === 0 && typeof tile.uri === 'string')) {
    throw new Error('Geçersiz karo manifesti');
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const tiles = await Promise.all(manifest.tiles.map(async tile => {
    const response = await fetch(new URL(tile.uri, base));
    const data = await response.arrayBuffer();
    if (!response.ok || data.byteLength < 12) throw new Error(`${tile.uri}: HTTP ${response.status}, ${data.byteLength} bayt`);
    return loader.parseAsync(data, base.href);
  }));
  const sea = new MeshBasicMaterial({ name: 'sea' });
  sea.color = seaColor;
  for (const tile of tiles) {
    tile.scene.traverse(object => {
      if (!(object instanceof Mesh) || Array.isArray(object.material)) return;
      object.castShadow = object.material.name === 'buildings';
      if (object.material.name === 'sea') object.material = sea;
      else object.receiveShadow = true;
    });
    scene.add(tile.scene);
  }
}
