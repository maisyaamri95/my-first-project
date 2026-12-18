import { CapsuleGeometry, Group, Mesh, MeshStandardMaterial, Scene, SphereGeometry, BoxGeometry, Vector3 } from 'three';
import type { Box } from '../world/MapBuilder';

export interface WalkInput { fwd: number; turn: number; run: boolean }
/** an obstacle box with its own heading (cars) */
export interface OBB { x: number; z: number; h: number; hw: number; hl: number; speed?: number }

// The driver as a person you can walk around with: simple rounded body,
// arm and leg swing, collision with buildings and cars.
export class Walker {
  root = new Group();
  pos = new Vector3();
  heading = 0;
  speed = 0;
  private phase = 0;
  private legs: Group[] = [];
  private arms: Group[] = [];
  private torso: Group;
  bumped = 0; // >0 right after a moving car pushed us

  constructor(scene: Scene) {
    const skin = new MeshStandardMaterial({ color: 0xa8714a, roughness: 0.7 });
    const shirt = new MeshStandardMaterial({ color: 0x1f5fa8, roughness: 0.85 });
    const jeans = new MeshStandardMaterial({ color: 0x23293a, roughness: 0.9 });
    const shoe = new MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
    const hair = new MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });

    this.torso = new Group();
    this.torso.position.y = 0.98;
    const chest = new Mesh(new CapsuleGeometry(0.19, 0.36, 6, 14), shirt);
    chest.scale.set(1.15, 1, 0.72); chest.position.y = 0.3; chest.castShadow = true;
    this.torso.add(chest);
    const neck = new Mesh(new CapsuleGeometry(0.05, 0.06, 4, 8), skin); neck.position.y = 0.62; this.torso.add(neck);
    const head = new Mesh(new SphereGeometry(0.115, 20, 14), skin); head.scale.set(0.9, 1.08, 1); head.position.y = 0.77; head.castShadow = true; this.torso.add(head);
    const hairCap = new Mesh(new SphereGeometry(0.12, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
    hairCap.scale.set(0.92, 1.05, 1.02); hairCap.position.set(0, 0.79, -0.008); this.torso.add(hairCap);
    const nose = new Mesh(new BoxGeometry(0.03, 0.04, 0.04), skin); nose.position.set(0, 0.76, 0.11); this.torso.add(nose);
    this.root.add(this.torso);

    for (const s of [-1, 1]) {
      const arm = new Group(); arm.position.set(s * 0.25, 0.54, 0);
      const upper = new Mesh(new CapsuleGeometry(0.06, 0.22, 4, 10), shirt); upper.position.y = -0.14; upper.castShadow = true; arm.add(upper);
      const fore = new Mesh(new CapsuleGeometry(0.048, 0.24, 4, 10), skin); fore.position.y = -0.42; arm.add(fore);
      this.torso.add(arm); this.arms.push(arm);
      const leg = new Group(); leg.position.set(s * 0.1, 0.98, 0);
      const thigh = new Mesh(new CapsuleGeometry(0.085, 0.36, 4, 10), jeans); thigh.position.y = -0.25; thigh.castShadow = true; leg.add(thigh);
      const shin = new Mesh(new CapsuleGeometry(0.07, 0.36, 4, 10), jeans); shin.position.y = -0.67; leg.add(shin);
      const foot = new Mesh(new BoxGeometry(0.11, 0.08, 0.26), shoe); foot.position.set(0, -0.94, 0.05); leg.add(foot);
      this.root.add(leg); this.legs.push(leg);
    }
    this.root.visible = false;
    scene.add(this.root);
  }

  place(x: number, z: number, h: number): void {
    this.pos.set(x, 0, z); this.heading = h; this.speed = 0;
    this.sync();
  }

  update(dt: number, inp: WalkInput, walls: Box[], cars: OBB[]): void {
    this.heading += inp.turn * 2.6 * dt;
    const want = inp.fwd > 0 ? (inp.run ? 5.6 : 1.9) : inp.fwd < 0 ? -1.2 : 0;
    this.speed += Math.max(-12 * dt, Math.min(9 * dt, want - this.speed));
    this.pos.x += Math.sin(this.heading) * this.speed * dt;
    this.pos.z += Math.cos(this.heading) * this.speed * dt;
    const R = 0.32;
    for (const b of walls) {
      const x = this.pos.x, z = this.pos.z;
      if (x > b.minX - R && x < b.maxX + R && z > b.minZ - R && z < b.maxZ + R) {
        const pen = [x - (b.minX - R), b.maxX + R - x, z - (b.minZ - R), b.maxZ + R - z];
        const k = pen.indexOf(Math.min(...pen));
        if (k === 0) this.pos.x -= pen[0]; else if (k === 1) this.pos.x += pen[1]; else if (k === 2) this.pos.z -= pen[2]; else this.pos.z += pen[3];
      }
    }
    this.bumped = Math.max(0, this.bumped - dt);
    for (const c of cars) {
      // into the car's frame
      const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
      const sh = Math.sin(c.h), ch = Math.cos(c.h);
      const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
      const ex = c.hw + R - Math.abs(lx), ez = c.hl + R - Math.abs(lz);
      if (ex <= 0 || ez <= 0) continue;
      let px = 0, pz = 0;
      if (ex < ez) px = Math.sign(lx) * ex; else pz = Math.sign(lz) * ez;
      if ((c.speed ?? 0) > 3) { px *= 2.5; pz *= 2.5; this.bumped = 0.6; this.speed = 0; }
      this.pos.x += px * ch + pz * sh;
      this.pos.z += -px * sh + pz * ch;
    }
    const sp = Math.abs(this.speed);
    this.phase += dt * (sp > 0.05 ? 2.2 + sp * 1.6 : 0) * Math.sign(this.speed || 1);
    if (sp < 0.05) this.phase *= Math.max(0, 1 - dt * 8);
    this.sync();
  }

  private sync(): void {
    const sp = Math.min(1, Math.abs(this.speed) / 5.6);
    const amp = Math.abs(this.speed) > 0.05 ? 0.45 + sp * 0.5 : 0;
    const s = Math.sin(this.phase);
    this.legs[0].rotation.x = s * amp; this.legs[1].rotation.x = -s * amp;
    this.arms[0].rotation.x = -s * amp * 0.8; this.arms[1].rotation.x = s * amp * 0.8;
    this.torso.rotation.x = sp * 0.18;
    const bob = Math.abs(Math.cos(this.phase)) * 0.04 * (amp > 0 ? 1 : 0);
    this.root.position.set(this.pos.x, bob, this.pos.z);
    this.root.rotation.y = this.heading;
  }
}
