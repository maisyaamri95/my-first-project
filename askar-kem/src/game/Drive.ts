import type { Group } from 'three';
import type { Box, Circle } from '../world/Camp';

// Arcade driving for the camp's vehicles: bicycle-model steering, circle-vs-box collision, own collider follows the hull.
export interface VSpec { max: number; accel: number; brake: number; turn: number; len: number; wid: number; heavy: boolean; cam: number }
export const SPECS: Record<string, VSpec> = {
  '4x4': { max: 25, accel: 6.5, brake: 12, turn: 0.62, len: 2.25, wid: 1.0, heavy: false, cam: 7.5 },
  lori: { max: 20, accel: 3.6, brake: 9, turn: 0.5, len: 3.7, wid: 1.25, heavy: true, cam: 11 },
  '8x8': { max: 22, accel: 4.2, brake: 10, turn: 0.45, len: 4.1, wid: 1.4, heavy: true, cam: 11.5 },
  trek: { max: 15, accel: 3.8, brake: 12, turn: 0.9, len: 2.7, wid: 1.35, heavy: true, cam: 10 },
};

export class Vehicle {
  speed = 0;
  steer = 0;
  hits = 0;
  hitCool = 0;
  constructor(public id: string, public name: string, public mesh: Group, public box: Box, public spec: VSpec) {}
  get x(): number { return this.mesh.position.x; }
  get z(): number { return this.mesh.position.z; }
  get h(): number { return this.mesh.rotation.y; }
  get kmh(): number { return Math.abs(this.speed) * 3.6; }

  update(dt: number, throttle: number, steerIn: number, handbrake: boolean, colliders: Box[], treeHit: (x: number, z: number, r: number) => Circle | null): boolean {
    const sp = this.spec;
    this.hitCool = Math.max(0, this.hitCool - dt);
    if (throttle > 0) this.speed += (this.speed < 0 ? sp.brake : sp.accel) * throttle * dt;
    else if (throttle < 0) this.speed += (this.speed > 0.3 ? -sp.brake : -sp.accel * 0.6) * -throttle * dt;
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 1.6 * dt);
    if (handbrake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), sp.brake * 1.4 * dt);
    this.speed = Math.max(-5, Math.min(sp.max, this.speed));
    this.steer += (steerIn - this.steer) * Math.min(1, dt * 5);
    // yaw rate = v * tan(steer) / wheelbase, softened at speed
    const k = 1 / (1 + Math.abs(this.speed) / 18);
    this.mesh.rotation.y -= this.speed * Math.tan(this.steer * sp.turn) / (sp.len * 1.4) * k * dt;
    const h = this.mesh.rotation.y;
    this.mesh.position.x += Math.sin(h) * this.speed * dt;
    this.mesh.position.z += Math.cos(h) * this.speed * dt;
    // collision: three circles along the hull
    let hit = false;
    const R = sp.wid;
    for (const f of [-0.7, 0, 0.7]) {
      const cx = this.mesh.position.x + Math.sin(h) * sp.len * f, cz = this.mesh.position.z + Math.cos(h) * sp.len * f;
      for (const b of colliders) {
        if (b === this.box) continue;
        const nx = Math.max(b.minX, Math.min(cx, b.maxX)), nz = Math.max(b.minZ, Math.min(cz, b.maxZ));
        const dx = cx - nx, dz = cz - nz, d = Math.hypot(dx, dz);
        if (d < R) {
          const push = R - d + 0.01;
          if (d > 1e-4) { this.mesh.position.x += dx / d * push; this.mesh.position.z += dz / d * push; }
          else { this.mesh.position.x -= Math.sin(h) * push * Math.sign(this.speed || 1); this.mesh.position.z -= Math.cos(h) * push * Math.sign(this.speed || 1); }
          hit = true;
        }
      }
      const t = treeHit(cx, cz, R);
      if (t) { const dx = cx - t.x, dz = cz - t.z, d = Math.hypot(dx, dz) || 1; this.mesh.position.x += dx / d * (t.r + R - d); this.mesh.position.z += dz / d * (t.r + R - d); hit = true; }
    }
    let counted = false;
    if (hit && Math.abs(this.speed) > 2.5 && this.hitCool <= 0) { this.hits++; this.hitCool = 1; counted = true; }
    if (hit) this.speed *= 0.4;
    this.syncBox();
    return counted;
  }

  syncBox(): void {
    const h = this.mesh.rotation.y, c = Math.abs(Math.cos(h)), s = Math.abs(Math.sin(h));
    const hx = this.spec.wid * c + this.spec.len * s, hz = this.spec.wid * s + this.spec.len * c;
    this.box.minX = this.x - hx; this.box.maxX = this.x + hx; this.box.minZ = this.z - hz; this.box.maxZ = this.z + hz;
  }
}
