import {
  DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, Object3D, PlaneGeometry, Scene, Sprite, SpriteMaterial, Vector3,
} from 'three';
import { smokeTex } from '../world/Textures';

// Rubber left on the road: a ring buffer of flat quads.
export class SkidMarks {
  private mesh: InstancedMesh;
  private i = 0;
  private last: (Vector3 | null)[] = [null, null, null, null];
  private o = new Object3D();
  constructor(scene: Scene, private max = 3000) {
    const g = new PlaneGeometry(0.22, 1).rotateX(-Math.PI / 2);
    const m = new MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    this.mesh = new InstancedMesh(g, m, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  // call every frame per wheel; on=false breaks the trail
  mark(w: number, p: Vector3, on: boolean): void {
    const prev = this.last[w];
    if (!on) { this.last[w] = null; return; }
    if (!prev) { this.last[w] = p.clone(); return; }
    const dx = p.x - prev.x, dz = p.z - prev.z, len = Math.hypot(dx, dz);
    if (len < 0.35) return;
    if (len > 4) { prev.copy(p); return; }
    this.o.position.set((p.x + prev.x) / 2, 0.035, (p.z + prev.z) / 2);
    this.o.rotation.set(0, Math.atan2(dx, dz), 0);
    this.o.scale.set(1, 1, len + 0.05);
    this.o.updateMatrix();
    this.mesh.setMatrixAt(this.i, this.o.matrix);
    this.i = (this.i + 1) % this.max;
    this.mesh.count = Math.max(this.mesh.count, this.i === 0 ? this.max : this.i);
    this.mesh.instanceMatrix.needsUpdate = true;
    prev.copy(p);
  }
}

interface Puff { s: Sprite; life: number; max: number; vx: number; vy: number; vz: number; grow: number }

export class Smoke {
  private puffs: Puff[] = [];
  private next = 0;
  constructor(scene: Scene, n = 90) {
    const map = smokeTex();
    for (let i = 0; i < n; i++) {
      const s = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      scene.add(s);
      this.puffs.push({ s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 1 });
    }
  }
  spawn(p: Vector3, vx: number, vz: number, shade: number, amount = 1): void {
    const u = this.puffs[this.next];
    this.next = (this.next + 1) % this.puffs.length;
    u.s.position.set(p.x + (Math.random() - 0.5) * 0.4, 0.35, p.z + (Math.random() - 0.5) * 0.4);
    u.s.scale.setScalar(0.8);
    u.life = u.max = 1.2 + Math.random() * 1.1;
    u.vx = vx * 0.25 + (Math.random() - 0.5); u.vz = vz * 0.25 + (Math.random() - 0.5); u.vy = 0.6 + Math.random() * 0.6;
    u.grow = 2.2 + amount * 1.5;
    (u.s.material as SpriteMaterial).color.setScalar(shade);
    u.s.visible = true;
  }
  update(dt: number): void {
    for (const u of this.puffs) {
      if (u.life <= 0) continue;
      u.life -= dt;
      const k = 1 - u.life / u.max;
      u.s.position.x += u.vx * dt; u.s.position.y += u.vy * dt; u.s.position.z += u.vz * dt;
      u.vx *= 0.97; u.vz *= 0.97;
      u.s.scale.setScalar(0.8 + k * u.grow * 2);
      (u.s.material as SpriteMaterial).opacity = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) * 0.75;
      if (u.life <= 0) u.s.visible = false;
    }
  }
}
