import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { Color } from 'three';
import { colors, type Layer, type Mesh } from './mesh.js';

const extension = 'EXT_meshopt_compression';
const align = (size: number) => (size + 3) & ~3;

export function glb(meshes: Map<Layer, Mesh>): Buffer {
  const chunks: Uint8Array[] = [];
  const bufferViews: object[] = [];
  const accessors: object[] = [];
  let compressed = 0;
  let decoded = 0;

  function view(data: Float32Array | Uint32Array | Uint8Array, stride: number, mode: 'ATTRIBUTES' | 'TRIANGLES') {
    const count = data.byteLength / stride;
    const encoded = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(data.buffer), count, stride, mode);
    const index = bufferViews.length;
    bufferViews.push({
      buffer: 1, byteOffset: decoded, byteLength: data.byteLength,
      target: mode === 'ATTRIBUTES' ? 34962 : 34963,
      extensions: {
        [extension]: {
          buffer: 0, byteOffset: compressed, byteLength: encoded.length, byteStride: stride, count, mode,
        },
      },
    });
    chunks.push(encoded, Buffer.alloc(align(encoded.length) - encoded.length));
    compressed += align(encoded.length);
    decoded += data.byteLength;
    return index;
  }

  const materials: object[] = [];
  const primitives = Array.from(meshes, ([layer, mesh], material) => {
    const positions = new Float32Array(mesh.positions);
    const indices = new Uint32Array(mesh.indices);
    if (!indices.length) throw new Error(`Boş geometri: ${layer}`);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    positions.forEach((v, i) => {
      min[i % 3] = Math.min(min[i % 3], v);
      max[i % 3] = Math.max(max[i % 3], v);
    });
    const position = accessors.length;
    accessors.push({
      bufferView: view(positions, 12, 'ATTRIBUTES'), componentType: 5126,
      count: positions.length / 3, type: 'VEC3', min, max,
    }, {
      bufferView: view(indices, 4, 'TRIANGLES'), componentType: 5125,
      count: indices.length, type: 'SCALAR',
    });
    const attributes: { POSITION: number; COLOR_0?: number; _DETAIL?: number } = { POSITION: position };
    if (mesh.detail.length) {
      attributes._DETAIL = accessors.length;
      accessors.push({
        bufferView: view(new Float32Array(mesh.detail), 4, 'ATTRIBUTES'), componentType: 5126,
        count: positions.length / 3, type: 'SCALAR',
      });
    }
    if (mesh.colors) {
      attributes.COLOR_0 = accessors.length;
      accessors.push({
        bufferView: view(mesh.colors, 4, 'ATTRIBUTES'), componentType: 5121, normalized: true,
        count: positions.length / 3, type: 'VEC4',
      });
    }
    materials.push({
      name: layer,
      pbrMetallicRoughness: {
        baseColorFactor: [...new Color(colors[layer]).toArray(), 1], metallicFactor: 0, roughnessFactor: 1,
      },
    });
    return { attributes, indices: position + 1, material };
  });

  const json = Buffer.from(JSON.stringify({
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives }], materials, accessors, bufferViews,
    extensionsUsed: [extension], extensionsRequired: [extension],
    buffers: [
      { byteLength: compressed },
      { byteLength: decoded, extensions: { [extension]: { fallback: true } } },
    ],
  }));
  const jsonLength = align(json.length);
  const header = Buffer.alloc(20);
  header.write('glTF');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + jsonLength + compressed, 8);
  header.writeUInt32LE(jsonLength, 12);
  header.write('JSON', 16);
  const bin = Buffer.alloc(8);
  bin.writeUInt32LE(compressed);
  bin.write('BIN\0', 4);
  return Buffer.concat([header, json, Buffer.alloc(jsonLength - json.length, 0x20), bin, ...chunks]);
}
