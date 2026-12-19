import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene, SphereGeometry, Vector3,
} from 'three';
import { camoTex } from '../world/Textures';
import type { Box, Circle } from '../world/Camp';

export type Pose = 'bebas' | 'sedia' | 'senang' | 'hormat';
export const SKINS = [0xc99a72, 0xa8714a, 0x7a4e30];

export interface World {
  colliders: Box[];
  treeHit(x: number, z: number, r: number): Circle | null;
}

const camoMat = () => new MeshStandardMaterial({ map: camoTex(), roughness: 0.95 });

/** A soldier in field uniform: camo shirt and trousers, beret, black boots. */
export class Soldier {
  root = new Group();
  pos = new Vector3();
  heading = 0;
  targetHeading = 0;
  speed = 0;
  pose: Pose = 'bebas';
  marching = false;
  private phase = 0;
  private legs: Group[] = [];
  private arms: Group[] = [];
  private fore: Group[] = [];
  private torso = new Group();
  private head = new Group();
  rifle: Object3D;

  constructor(scene: Scene, skin = SKINS[1], beret = 0x2f4a24, public radius = 0.32) {
    const skinM = new MeshStandardMaterial({ color: skin, roughness: 0.7 });
    const camo = camoMat();
    const boot = new MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.1 });
    const beretM = new MeshStandardMaterial({ color: beret, roughness: 0.95 });
    const belt = new MeshStandardMaterial({ color: 0x2b2b22, roughness: 0.8 });

    this.torso.position.y = 0.98;
    const chest = new Mesh(new CapsuleGeometry(0.2, 0.34, 6, 14), camo);
    chest.scale.set(1.18, 1, 0.74); chest.position.y = 0.3; chest.castShadow = true;
    this.torso.add(chest);
    const beltM = new Mesh(new CylinderGeometry(0.205, 0.205, 0.07, 16), belt); beltM.scale.set(1.18, 1, 0.76); beltM.position.y = 0.04; this.torso.add(beltM);
    const collar = new Mesh(new CylinderGeometry(0.09, 0.12, 0.08, 12), camo); collar.position.y = 0.6; this.torso.add(collar);
    // pockets
    for (const s of [-1, 1]) { const pk = new Mesh(new BoxGeometry(0.12, 0.1, 0.03), camo); pk.position.set(s * 0.11, 0.42, 0.155); this.torso.add(pk); }
    this.head.position.y = 0.66;
    const neck = new Mesh(new CylinderGeometry(0.05, 0.055, 0.1, 8), skinM); neck.position.y = 0.02; this.head.add(neck);
    const face = new Mesh(new SphereGeometry(0.115, 20, 14), skinM); face.scale.set(0.9, 1.08, 1); face.position.y = 0.15; face.castShadow = true; this.head.add(face);
    const nose = new Mesh(new BoxGeometry(0.028, 0.04, 0.04), skinM); nose.position.set(0, 0.14, 0.11); this.head.add(nose);
    const ears = new Mesh(new BoxGeometry(0.25, 0.05, 0.03), skinM); ears.position.set(0, 0.15, 0); this.head.add(ears);
    // beret: flattened disc pulled to the right, badge on the left
    const ber = new Mesh(new SphereGeometry(0.135, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), beretM);
    ber.scale.set(1.05, 0.5, 1.1); ber.position.set(-0.025, 0.235, -0.005); ber.rotation.z = 0.22; this.head.add(ber);
    const band = new Mesh(new CylinderGeometry(0.118, 0.118, 0.03, 18), new MeshStandardMaterial({ color: 0x1a1a1a })); band.position.y = 0.225; this.head.add(band);
    const badge = new Mesh(new CylinderGeometry(0.022, 0.022, 0.01, 10), new MeshStandardMaterial({ color: 0xd4b04a, metalness: 0.9, roughness: 0.3 }));
    badge.rotation.x = Math.PI / 2; badge.position.set(0.05, 0.25, 0.105); this.head.add(badge);
    this.torso.add(this.head);
    this.root.add(this.torso);

    for (const s of [-1, 1]) {
      const arm = new Group(); arm.position.set(s * 0.26, 0.54, 0);
      const upper = new Mesh(new CapsuleGeometry(0.062, 0.22, 4, 10), camo); upper.position.y = -0.14; upper.castShadow = true; arm.add(upper);
      const fore = new Group(); fore.position.y = -0.28; arm.add(fore);
      const fm = new Mesh(new CapsuleGeometry(0.052, 0.2, 4, 10), camo); fm.position.y = -0.11; fore.add(fm);
      const hand = new Mesh(new SphereGeometry(0.05, 10, 8), skinM); hand.position.y = -0.26; fore.add(hand);
      this.torso.add(arm); this.arms.push(arm); this.fore.push(fore);
      const leg = new Group(); leg.position.set(s * 0.1, 0.98, 0);
      const thigh = new Mesh(new CapsuleGeometry(0.088, 0.36, 4, 10), camo); thigh.position.y = -0.25; thigh.castShadow = true; leg.add(thigh);
      const shin = new Mesh(new CapsuleGeometry(0.075, 0.3, 4, 10), camo); shin.position.y = -0.64; leg.add(shin);
      const bt = new Mesh(new BoxGeometry(0.12, 0.2, 0.28), boot); bt.position.set(0, -0.88, 0.04); bt.castShadow = true; leg.add(bt);
      this.root.add(leg); this.legs.push(leg);
    }

    // rifle (generic service rifle shape), slung on the back unless held
    this.rifle = new Group();
    const rm = new MeshStandardMaterial({ color: 0x1b1d1c, roughness: 0.5, metalness: 0.4 });
    const body = new Mesh(new BoxGeometry(0.05, 0.09, 0.62), rm); this.rifle.add(body);
    const brl = new Mesh(new CylinderGeometry(0.012, 0.012, 0.36, 8), rm); brl.rotation.x = Math.PI / 2; brl.position.z = 0.48; this.rifle.add(brl);
    const stock = new Mesh(new BoxGeometry(0.045, 0.12, 0.24), rm); stock.position.set(0, -0.02, -0.4); this.rifle.add(stock);
    const mag = new Mesh(new BoxGeometry(0.035, 0.16, 0.06), rm); mag.position.set(0, -0.11, 0.08); mag.rotation.x = 0.2; this.rifle.add(mag);
    this.rifle.position.set(0.05, 0.35, -0.2); this.rifle.rotation.set(0.15, 0, 0.9);
    this.torso.add(this.rifle);
    this.rifle.visible = false;

    scene.add(this.root);
  }

  place(x: number, z: number, h: number): void {
    this.pos.set(x, 0, z); this.heading = this.targetHeading = h; this.speed = 0; this.sync(0);
  }

  /** move with a world-space wish direction (length 0..1); turns toward it */
  move(dt: number, wx: number, wz: number, run: boolean, world: World | null, runSpeed = 5.2): void {
    const wish = Math.min(1, Math.hypot(wx, wz));
    if (wish > 0.05) this.targetHeading = Math.atan2(wx, wz);
    const want = wish * (run ? runSpeed : 1.8);
    this.speed += Math.max(-10 * dt, Math.min(8 * dt, want - this.speed));
    this.turnToward(dt, run ? 9 : 7);
    this.pos.x += Math.sin(this.heading) * this.speed * dt;
    this.pos.z += Math.cos(this.heading) * this.speed * dt;
    if (world) this.collide(world);
  }

  turnToward(dt: number, rate: number): void {
    let d = this.targetHeading - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.heading += d * Math.min(1, dt * rate);
  }

  collide(world: World): void {
    const R = this.radius;
    for (const b of world.colliders) {
      const x = this.pos.x, z = this.pos.z;
      if (x > b.minX - R && x < b.maxX + R && z > b.minZ - R && z < b.maxZ + R) {
        const pen = [x - (b.minX - R), b.maxX + R - x, z - (b.minZ - R), b.maxZ + R - z];
        const k = pen.indexOf(Math.min(...pen));
        if (k === 0) this.pos.x -= pen[0]; else if (k === 1) this.pos.x += pen[1]; else if (k === 2) this.pos.z -= pen[2]; else this.pos.z += pen[3];
      }
    }
    const t = world.treeHit(this.pos.x, this.pos.z, R);
    if (t) {
      const dx = this.pos.x - t.x, dz = this.pos.z - t.z, d = Math.hypot(dx, dz) || 1;
      this.pos.x = t.x + dx / d * (t.r + R); this.pos.z = t.z + dz / d * (t.r + R);
    }
  }

  sync(dt: number): void {
    const sp = Math.min(1, Math.abs(this.speed) / 5.2);
    const moving = Math.abs(this.speed) > 0.08;
    this.phase += dt * (moving ? 2.4 + Math.abs(this.speed) * 1.5 : 0);
    const s = Math.sin(this.phase);
    const amp = moving ? (this.marching ? 0.55 : 0.4 + sp * 0.55) : 0;
    const k = Math.min(1, dt * 12);
    const lerp = (o: Object3D, ax: 'x' | 'y' | 'z', v: number) => { o.rotation[ax] += (v - o.rotation[ax]) * k; };
    // legs
    lerp(this.legs[0], 'x', s * amp); lerp(this.legs[1], 'x', -s * amp);
    // arms by pose
    let aL = -s * amp * (this.marching ? 1.3 : 0.8), aR = s * amp * (this.marching ? 1.3 : 0.8), fL = 0, fR = 0, zL = 0, zR = 0, yA = 0, yB = 0;
    if (!moving) {
      if (this.pose === 'sedia') { aL = aR = 0; zL = 0.05; zR = -0.05; }
      if (this.pose === 'senang') { aL = aR = 0.25; yA = 2.2; yB = -2.2; fL = fR = -1.4; } // hands clasped behind the back
      if (this.pose === 'hormat') { aR = 0; zR = 0; aL = -2.3; zL = -0.55; fL = -2.0; } // right-hand salute (index 0 = right side? see below)
      if (this.pose === 'bebas') { aL = aR = 0.05; zL = 0.08; zR = -0.08; }
    }
    // arms[0] is at -x (the soldier's right, since forward is +z and left is +x)
    lerp(this.arms[0], 'x', aL); lerp(this.arms[1], 'x', aR);
    lerp(this.arms[0], 'z', -zL); lerp(this.arms[1], 'z', -zR);
    lerp(this.arms[0], 'y', yA); lerp(this.arms[1], 'y', yB);
    lerp(this.fore[0], 'x', fL); lerp(this.fore[1], 'x', fR);
    lerp(this.torso, 'x', moving ? sp * 0.16 : 0);
    const bob = moving ? Math.abs(Math.cos(this.phase)) * 0.045 : 0;
    this.root.position.set(this.pos.x, bob, this.pos.z);
    this.root.rotation.y = this.heading;
  }
}
