import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D, Scene, SphereGeometry, Vector3,
} from 'three';
import { camoTex } from '../world/Textures';

/** what the soldier is wearing: field (beret), PT kit, jungle (bush hat + webbing), range/combat (helmet + vest) */
export type Dress = 'celoreng' | 'pt' | 'hutan' | 'tempur';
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
  dress: Dress = 'celoreng';
  private mats: { shirt: MeshStandardMaterial; skin: MeshStandardMaterial; camo: MeshStandardMaterial; pt: MeshStandardMaterial; shorts: MeshStandardMaterial; boot: MeshStandardMaterial; shoe: MeshStandardMaterial };
  private parts: { upper: Mesh[]; fore: Mesh[]; thigh: Mesh[]; shin: Mesh[]; boot: Mesh[]; chest: Mesh[] } = { upper: [], fore: [], thigh: [], shin: [], boot: [], chest: [] };
  private beretG = new Group();
  private hatG = new Group();
  private helmetG = new Group();
  private webbingG = new Group();
  private vestG = new Group();
  private beretM: MeshStandardMaterial;
  private tab: Mesh;

  constructor(scene: Scene, skin = SKINS[1], beret = 0x2f4a24, public radius = 0.32) {
    const skinM = new MeshStandardMaterial({ color: skin, roughness: 0.7 });
    const camo = camoMat();
    const boot = new MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.1 });
    const beretM = new MeshStandardMaterial({ color: beret, roughness: 0.95 });
    this.beretM = beretM;
    const pt = new MeshStandardMaterial({ color: 0x3d4a2a, roughness: 0.9 });
    const shorts = new MeshStandardMaterial({ color: 0x15171a, roughness: 0.8 });
    const shoe = new MeshStandardMaterial({ color: 0x22252b, roughness: 0.6 });
    this.mats = { shirt: camo, skin: skinM, camo, pt, shorts, boot, shoe };
    const belt = new MeshStandardMaterial({ color: 0x2b2b22, roughness: 0.8 });

    this.torso.position.y = 0.98;
    const chest = new Mesh(new CapsuleGeometry(0.2, 0.34, 6, 14), camo);
    chest.scale.set(1.18, 1, 0.74); chest.position.y = 0.3; chest.castShadow = true; this.parts.chest.push(chest);
    this.torso.add(chest);
    const beltM = new Mesh(new CylinderGeometry(0.205, 0.205, 0.07, 16), belt); beltM.scale.set(1.18, 1, 0.76); beltM.position.y = 0.04; this.torso.add(beltM);
    const collar = new Mesh(new CylinderGeometry(0.09, 0.12, 0.08, 12), camo); collar.position.y = 0.6; this.torso.add(collar); this.parts.chest.push(collar);
    // pockets
    for (const s of [-1, 1]) { const pk = new Mesh(new BoxGeometry(0.12, 0.1, 0.03), camo); pk.position.set(s * 0.11, 0.42, 0.155); this.torso.add(pk); this.parts.chest.push(pk); }
    // rank tab on the chest (field uniform), hidden until set
    this.tab = new Mesh(new BoxGeometry(0.05, 0.075, 0.015), new MeshStandardMaterial({ color: 0x2a3020, roughness: 0.8 }));
    this.tab.position.set(0, 0.42, 0.165); this.tab.visible = false; this.torso.add(this.tab);
    this.head.position.y = 0.66;
    const neck = new Mesh(new CylinderGeometry(0.05, 0.055, 0.1, 8), skinM); neck.position.y = 0.02; this.head.add(neck);
    const face = new Mesh(new SphereGeometry(0.115, 20, 14), skinM); face.scale.set(0.9, 1.08, 1); face.position.y = 0.15; face.castShadow = true; this.head.add(face);
    const nose = new Mesh(new BoxGeometry(0.028, 0.04, 0.04), skinM); nose.position.set(0, 0.14, 0.11); this.head.add(nose);
    const ears = new Mesh(new BoxGeometry(0.25, 0.05, 0.03), skinM); ears.position.set(0, 0.15, 0); this.head.add(ears);
    // beret: flattened disc pulled to the right, badge on the left
    const ber = new Mesh(new SphereGeometry(0.135, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), beretM);
    ber.scale.set(1.05, 0.5, 1.1); ber.position.set(-0.025, 0.235, -0.005); ber.rotation.z = 0.22; this.beretG.add(ber);
    const band = new Mesh(new CylinderGeometry(0.118, 0.118, 0.03, 18), new MeshStandardMaterial({ color: 0x1a1a1a })); band.position.y = 0.225; this.beretG.add(band);
    const badge = new Mesh(new CylinderGeometry(0.022, 0.022, 0.01, 10), new MeshStandardMaterial({ color: 0xd4b04a, metalness: 0.9, roughness: 0.3 }));
    badge.rotation.x = Math.PI / 2; badge.position.set(0.05, 0.25, 0.105); this.beretG.add(badge);
    this.head.add(this.beretG);
    // jungle bush hat in the same camo
    const brim = new Mesh(new CylinderGeometry(0.21, 0.21, 0.012, 20), camo); brim.position.y = 0.22; this.hatG.add(brim);
    const crown = new Mesh(new CylinderGeometry(0.12, 0.125, 0.1, 16), camo); crown.position.y = 0.27; this.hatG.add(crown);
    this.hatG.visible = false; this.head.add(this.hatG);
    // combat helmet with camo cover
    const shell = new Mesh(new SphereGeometry(0.15, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), camo); shell.scale.set(1, 0.85, 1.08); shell.position.y = 0.19; this.helmetG.add(shell);
    const rim = new Mesh(new CylinderGeometry(0.152, 0.158, 0.03, 18), new MeshStandardMaterial({ color: 0x3a412a, roughness: 0.9 })); rim.position.y = 0.19; this.helmetG.add(rim);
    this.helmetG.visible = false; this.head.add(this.helmetG);
    this.torso.add(this.head);
    this.root.add(this.torso);

    for (const s of [-1, 1]) {
      const arm = new Group(); arm.position.set(s * 0.26, 0.54, 0);
      const upper = new Mesh(new CapsuleGeometry(0.062, 0.22, 4, 10), camo); upper.position.y = -0.14; upper.castShadow = true; arm.add(upper); this.parts.upper.push(upper);
      const fore = new Group(); fore.position.y = -0.28; arm.add(fore);
      const fm = new Mesh(new CapsuleGeometry(0.052, 0.2, 4, 10), camo); fm.position.y = -0.11; fore.add(fm); this.parts.fore.push(fm);
      const hand = new Mesh(new SphereGeometry(0.05, 10, 8), skinM); hand.position.y = -0.26; fore.add(hand);
      this.torso.add(arm); this.arms.push(arm); this.fore.push(fore);
      const leg = new Group(); leg.position.set(s * 0.1, 0.98, 0);
      const thigh = new Mesh(new CapsuleGeometry(0.088, 0.36, 4, 10), camo); thigh.position.y = -0.25; thigh.castShadow = true; leg.add(thigh); this.parts.thigh.push(thigh);
      const shin = new Mesh(new CapsuleGeometry(0.075, 0.3, 4, 10), camo); shin.position.y = -0.64; leg.add(shin); this.parts.shin.push(shin);
      const bt = new Mesh(new BoxGeometry(0.12, 0.2, 0.28), boot); bt.position.set(0, -0.88, 0.04); bt.castShadow = true; leg.add(bt); this.parts.boot.push(bt);
      this.root.add(leg); this.legs.push(leg);
    }

    // webbing (belt order with pouches and yoke) for the jungle
    const web = new MeshStandardMaterial({ color: 0x343b26, roughness: 0.9 });
    for (const sx of [-1, 1]) {
      const strap = new Mesh(new BoxGeometry(0.04, 0.5, 0.012), web); strap.position.set(sx * 0.1, 0.32, 0.158); strap.rotation.z = sx * 0.12; this.webbingG.add(strap);
      const back = strap.clone(); back.position.z = -0.158; this.webbingG.add(back);
      const pouch = new Mesh(new BoxGeometry(0.09, 0.1, 0.07), web); pouch.position.set(sx * 0.16, 0.06, 0.13); this.webbingG.add(pouch);
    }
    const wb = new Mesh(new CylinderGeometry(0.215, 0.215, 0.06, 16), web); wb.scale.set(1.18, 1, 0.78); wb.position.y = 0.06; this.webbingG.add(wb);
    const bottle = new Mesh(new CylinderGeometry(0.04, 0.04, 0.13, 10), web); bottle.position.set(0.08, 0.04, -0.17); this.webbingG.add(bottle);
    this.webbingG.visible = false; this.torso.add(this.webbingG);
    // load-carrying vest for the range
    const vestM = new MeshStandardMaterial({ map: camoTex(), color: 0xb0b0a0, roughness: 0.95 });
    const vest = new Mesh(new CapsuleGeometry(0.215, 0.22, 4, 14), vestM); vest.scale.set(1.2, 1, 0.82); vest.position.y = 0.3; this.vestG.add(vest);
    for (const sx of [-0.12, 0, 0.12]) { const mp = new Mesh(new BoxGeometry(0.075, 0.12, 0.05), web); mp.position.set(sx, 0.2, 0.18); this.vestG.add(mp); }
    this.vestG.visible = false; this.torso.add(this.vestG);

    // bullpup 5.56 mm service rifle: magazine behind the grip, integrated optic, folding foregrip
    this.rifle = rifleModel();
    this.rifle.position.set(0.05, 0.35, -0.2); this.rifle.rotation.set(0.15, 0, 0.9);
    this.torso.add(this.rifle);
    this.rifle.visible = false;

    scene.add(this.root);
  }

  setBeret(color: number): void { this.beretM.color.setHex(color); }

  /** show a rank tab on the chest; officers' tabs are gold-edged */
  setTab(officer: boolean | null): void {
    this.tab.visible = officer !== null;
    (this.tab.material as MeshStandardMaterial).color.setHex(officer ? 0xc9a53a : 0x1d2216);
  }

  setDress(d: Dress): void {
    this.dress = d;
    const m = this.mats, pt = d === 'pt';
    for (const x of this.parts.chest) x.material = pt ? m.pt : m.camo;
    for (const x of this.parts.upper) x.material = pt ? m.pt : m.camo;
    for (const x of this.parts.fore) x.material = pt ? m.skin : m.camo;
    for (const x of this.parts.thigh) x.material = pt ? m.shorts : m.camo;
    for (const x of this.parts.shin) x.material = pt ? m.skin : m.camo;
    for (const x of this.parts.boot) { x.material = pt ? m.shoe : m.boot; x.scale.y = pt ? 0.6 : 1; x.position.y = pt ? -0.92 : -0.88; }
    this.beretG.visible = d === 'celoreng';
    this.hatG.visible = d === 'hutan';
    this.helmetG.visible = d === 'tempur';
    this.webbingG.visible = d === 'hutan';
    this.vestG.visible = d === 'tempur';
    if (pt) this.tab.visible = false;
  }

  /** civilian clothes (short sleeves) or a police uniform with a navy beret */
  setCivvies(shirt: number, pants: number, police = false): void {
    const sm = new MeshStandardMaterial({ color: shirt, roughness: 0.85 }), pm = new MeshStandardMaterial({ color: pants, roughness: 0.85 });
    for (const x of this.parts.chest) x.material = sm;
    for (const x of this.parts.upper) x.material = sm;
    for (const x of this.parts.fore) x.material = police ? sm : this.mats.skin;
    for (const x of this.parts.thigh) x.material = pm;
    for (const x of this.parts.shin) x.material = pm;
    for (const x of this.parts.boot) x.material = this.mats.shoe;
    this.beretG.visible = police; this.hatG.visible = false; this.helmetG.visible = false; this.webbingG.visible = false; this.vestG.visible = false;
    this.tab.visible = false;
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

/** bullpup rifle mesh shared by soldiers (and scaled up for the first-person view) */
export function rifleModel(): Group {
  const g = new Group();
  const body = new MeshStandardMaterial({ color: 0x343a2c, roughness: 0.6, metalness: 0.1 });  // olive polymer stock
  const metal = new MeshStandardMaterial({ color: 0x1b1d1c, roughness: 0.45, metalness: 0.6 });
  const glass = new MeshStandardMaterial({ color: 0x0b1820, roughness: 0.05, metalness: 0.9 });
  const stock = new Mesh(new BoxGeometry(0.06, 0.11, 0.42), body); stock.position.z = -0.12; g.add(stock);
  const butt = new Mesh(new BoxGeometry(0.06, 0.15, 0.06), body); butt.position.set(0, -0.015, -0.33); g.add(butt);
  const mag = new Mesh(new BoxGeometry(0.035, 0.15, 0.06), new MeshStandardMaterial({ color: 0x8c8c80, roughness: 0.4, transparent: true, opacity: 0.85 }));
  mag.position.set(0, -0.12, -0.12); mag.rotation.x = -0.15; g.add(mag); // translucent magazine
  const guard = new Mesh(new BoxGeometry(0.05, 0.03, 0.2), body); guard.position.set(0, -0.08, 0.06); g.add(guard);
  const grip = new Mesh(new BoxGeometry(0.035, 0.11, 0.04), body); grip.position.set(0, -0.12, 0.05); grip.rotation.x = 0.2; g.add(grip);
  const fgrip = new Mesh(new BoxGeometry(0.03, 0.12, 0.035), body); fgrip.position.set(0, -0.1, 0.2); fgrip.rotation.x = -0.15; g.add(fgrip);
  const rec = new Mesh(new CylinderGeometry(0.022, 0.022, 0.3, 10), metal); rec.rotation.x = Math.PI / 2; rec.position.set(0, 0.03, 0.15); g.add(rec);
  const brl = new Mesh(new CylinderGeometry(0.011, 0.011, 0.24, 8), metal); brl.rotation.x = Math.PI / 2; brl.position.set(0, 0.03, 0.42); g.add(brl);
  const fh = new Mesh(new CylinderGeometry(0.016, 0.016, 0.05, 8), metal); fh.rotation.x = Math.PI / 2; fh.position.set(0, 0.03, 0.55); g.add(fh);
  // carry handle with built-in 1.5x optic
  const handle = new Mesh(new BoxGeometry(0.03, 0.05, 0.18), body); handle.position.set(0, 0.095, 0.0); g.add(handle);
  const optic = new Mesh(new CylinderGeometry(0.025, 0.025, 0.2, 12), metal); optic.rotation.x = Math.PI / 2; optic.position.set(0, 0.13, 0.0); g.add(optic);
  const lens = new Mesh(new CylinderGeometry(0.022, 0.022, 0.005, 12), glass); lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.13, 0.1); g.add(lens);
  return g;
}
