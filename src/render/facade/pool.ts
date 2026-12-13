import * as T from 'three/webgpu';

export interface Instance {
  matrix: T.Matrix4;
  color?: T.Color;
  slot: number;
}

export class Pool {
  readonly mesh: T.InstancedMesh;
  private readonly active: Instance[] = [];

  constructor(scene: T.Scene, material: T.Material, geometry: T.BufferGeometry, capacity: number) {
    this.mesh = new T.InstancedMesh(geometry, material, capacity);
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  private write(instance: Instance, slot: number) {
    instance.slot = slot;
    this.active[slot] = instance;
    this.mesh.setMatrixAt(slot, instance.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
    if (instance.color) {
      this.mesh.setColorAt(slot, instance.color);
      this.mesh.instanceColor!.needsUpdate = true;
    }
  }

  add(instance: Instance) {
    this.write(instance, this.mesh.count++);
    this.mesh.visible = true;
    this.mesh.boundingSphere = null;
  }

  remove(instance: Instance) {
    // Çizilen önekte boşluk bırakmadan son modülü boşalan yuvaya taşı.
    const last = this.active.pop()!;
    if (last !== instance) this.write(last, instance.slot);
    this.mesh.count--;
    this.mesh.visible = this.mesh.count > 0;
    this.mesh.boundingSphere = null;
  }
}
