import {
  BoxGeometry, BufferGeometry, ConeGeometry, DoubleSide, CapsuleGeometry, CircleGeometry, Float32BufferAttribute, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, Scene, SphereGeometry, Texture, TorusGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { camoTex, fabricNormal, feltNormal, feltTex, hairTex, oliveTex, skinNormal, skinTex } from '../world/Textures';

/** what the soldier is wearing: field (beret), PT kit, jungle (bush hat + webbing), range/combat (helmet + vest) */
export type Dress = 'celoreng' | 'pt' | 'hutan' | 'tempur' | 'istiadat' | 'kerja';
import type { Box, Circle } from '../world/Camp';

export type Pose = 'bebas' | 'sedia' | 'senang' | 'hormat' | 'naik';
export const SKINS = [0xc99a72, 0xa8714a, 0x7a4e30];

export interface World {
  colliders: Box[];
  treeHit(x: number, z: number, r: number): Circle | null;
}

const FN = new Vector2(0.55, 0.55);
const camoMat = () => new MeshStandardMaterial({ map: camoTex(), normalMap: fabricNormal(), normalScale: FN, roughness: 0.93 });
// materials shared by every soldier (fewer GPU state changes)
const M = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
const SHARED = {
  green: M({ color: 0x34402a, roughness: 0.7, normalMap: fabricNormal(), normalScale: new Vector2(0.3, 0.3) }),
  olive: M({ map: oliveTex(), normalMap: fabricNormal(), normalScale: FN, roughness: 0.9 }),
  iris: M({ color: 0x3b2414, roughness: 0.7 }),
  lid: M({ color: 0x1a1210, roughness: 0.8 }),
  glove: M({ color: 0xf2f0ea, roughness: 0.8 }),
  eyeW: M({ color: 0xe2dccf, roughness: 0.45 }),
  pupil: M({ color: 0x0d0907, roughness: 0.6 }),
  brow: M({ color: 0x15100c, roughness: 0.9 }),
  lip: M({ color: 0x5a3328, roughness: 0.6 }),
  hair: M({ map: hairTex(), color: 0x9a9a9a, roughness: 0.95 }),
  band: M({ color: 0x18140f, roughness: 0.6 }),
  gold: M({ color: 0xd4b04a, metalness: 0.9, roughness: 0.28 }),
  sole: M({ color: 0x080808, roughness: 0.9 }),
  tape: M({ color: 0x23281b, roughness: 0.9 }),
  buckle: M({ color: 0x9a8f6a, metalness: 0.8, roughness: 0.35 }),
};

// ---------------------------------------------------------------- the sculpted head
// A sphere pushed into a head shape: smooth gaussian bumps along the surface normal for the brow,
// nose, cheekbones, lips and chin, and dips for the eye sockets. One mesh, so no seams or balls.
const HEAD = (() => {
  const R = 0.105;
  const G = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) => Math.exp(-((x - cx) ** 2 / (sx * sx) + (y - cy) ** 2 / (sy * sy)));
  const shape = (d: Vector3): Vector3 => {
    // base: narrower side to side, taller, the jaw tapering toward the chin
    let x = d.x * R * 0.86, y = d.y * R * 1.1, z = d.z * R * 0.97;
    if (y < 0) { const t = Math.min(1, -y / (R * 1.1)); x *= 1 - 0.3 * t * t; z *= 1 - 0.12 * t * t * (d.z < 0 ? 1.6 : 1); }
    if (d.z < 0) z *= 1.04; // fuller back of the skull
    const front = Math.min(1, Math.max(0, (d.z - 0.25) / 0.5));
    const ax = Math.abs(x);
    let k = 0;
    // nose: a ridge down the middle that grows toward the tip, with soft wings beside the tip
    k += 0.021 * G(x, y, 0, -0.026, 0.0085, 0.024) * (0.35 + 0.65 * Math.min(1, Math.max(0, (0.01 - y) / 0.05)));
    k += 0.006 * G(ax, y, 0.011, -0.043, 0.007, 0.006);
    k -= 0.004 * G(x, y, 0, -0.052, 0.007, 0.004); // under the nose
    k += 0.006 * G(ax, y, 0.03, 0.03, 0.026, 0.008); // brow ridge
    k -= 0.009 * G(ax, y, 0.031, 0.012, 0.014, 0.0095); // eye sockets
    k += 0.005 * G(ax, y, 0.047, -0.02, 0.022, 0.018); // cheekbones
    k += 0.004 * G(x, y, 0, -0.06, 0.017, 0.007); // lips
    k -= 0.0025 * G(x, y, 0, -0.072, 0.014, 0.004); // groove under the lower lip
    k += 0.006 * G(x, y, 0, -0.093, 0.02, 0.012); // chin
    const n = new Vector3(x, y, z).normalize();
    return new Vector3(x, y, z).addScaledVector(n, k * front);
  };
  const geo = new SphereGeometry(1, 56, 42);
  const p = geo.attributes.position, v = new Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const o = shape(v); p.setXYZ(i, o.x, o.y, o.z); }
  geo.computeVertexNormals();
  // hair cap: same shape, a little larger, only above a hairline that is high at the front and low at the back
  const hairSrc = new SphereGeometry(1, 40, 30).toNonIndexed();
  const hp = hairSrc.attributes.position, keep: number[] = [];
  for (let i = 0; i < hp.count; i += 3) {
    let ok = true; const tri: number[] = [];
    for (let j = 0; j < 3; j++) {
      v.fromBufferAttribute(hp, i + j).normalize();
      const line = -0.25 + 0.72 * Math.min(1, Math.max(0, (v.z + 0.05) / 0.7)) - 0.06 * Math.max(0, Math.abs(v.x) - 0.6); // y threshold on the unit sphere
      if (v.y < line) ok = false;
      const o = shape(v).multiplyScalar(1.035); tri.push(o.x, o.y + 0.002, o.z);
    }
    if (ok) keep.push(...tri);
  }
  const hair = new BufferGeometry(); hair.setAttribute('position', new Float32BufferAttribute(keep, 3));
  const huv: number[] = []; for (let i = 0; i < keep.length; i += 3) huv.push(keep[i] * 6 + 0.5, keep[i + 1] * 6 + keep[i + 2] * 3);
  hair.setAttribute('uv', new Float32BufferAttribute(huv, 2)); hair.computeVertexNormals();
  /** z of the face surface at (x, y) relative to the skull centre */
  const front = (x: number, y: number): number => {
    let best = 0, bd = 1e9;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z <= 0) continue; const dd = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2; if (dd < bd) { bd = dd; best = z; } }
    return best;
  };
  return { geo, hair, front };
})();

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
  private shins: Group[] = [];
  private feet: Group[] = [];
  /** set true by sync() on the frame a heel touches the ground */
  stepped = false;
  private stepIdx = 0;
  private lean = 0; private roll = 0;
  private lastSpeed = 0; private lastHeading = 0;
  private idleT = Math.random() * 10;
  private arms: Group[] = [];
  private fore: Group[] = [];
  private torso = new Group();
  private pelvis = new Group();
  private hairMesh: Mesh | null = null;
  private jv = new Map<Object3D, { x: number; y: number; z: number }>();
  private bobY = 0; private bobV = 0;
  private head = new Group();
  rifle: Object3D;
  dress: Dress = 'celoreng';
  private mats: { shirt: MeshStandardMaterial; skin: MeshStandardMaterial; camo: MeshStandardMaterial; olive: MeshStandardMaterial; pt: MeshStandardMaterial; shorts: MeshStandardMaterial; boot: MeshStandardMaterial; shoe: MeshStandardMaterial; green: MeshStandardMaterial; glove: MeshStandardMaterial };
  private parts: { upper: Mesh[]; fore: Mesh[]; thigh: Mesh[]; shin: Mesh[]; boot: Mesh[]; chest: Mesh[]; hand: Mesh[] } = { upper: [], fore: [], thigh: [], shin: [], boot: [], chest: [], hand: [] };
  private beretG = new Group();
  private hatG = new Group();
  private helmetG = new Group();
  private webbingG = new Group();
  private vestG = new Group();
  private beretM: MeshStandardMaterial;
  private tab: Mesh;
  pack = new Group();
  /** direct joint angles for exercise poses; null = normal animation */
  ovr: { a?: number; za?: number; f?: number; hip?: number; knee?: number; torso?: number } | null = null;

  constructor(scene: Scene, skin = SKINS[1], beret = 0x2f4a24, public radius = 0.32) {
    // skin: pore/blotch map multiplied by the tone, fine normal detail, slightly sheened
    const skinM = new MeshStandardMaterial({ color: skin, map: skinTex(), normalMap: skinNormal(), normalScale: new Vector2(0.35, 0.35), roughness: 0.58 });
    const camo = camoMat();
    const boot = new MeshStandardMaterial({ color: 0x111111, roughness: 0.4, metalness: 0.1 });
    const beretM = new MeshStandardMaterial({ color: beret, map: feltTex(), normalMap: feltNormal(), normalScale: new Vector2(0.8, 0.8), roughness: 1 });
    this.beretM = beretM;
    const pt = new MeshStandardMaterial({ color: 0x3d4a2a, roughness: 0.9, normalMap: fabricNormal(), normalScale: FN });
    const shorts = new MeshStandardMaterial({ color: 0x15171a, roughness: 0.75, normalMap: fabricNormal(), normalScale: new Vector2(0.3, 0.3) });
    const shoe = new MeshStandardMaterial({ color: 0x22252b, roughness: 0.6 });
    this.mats = { shirt: camo, skin: skinM, camo, olive: SHARED.olive, pt, shorts, boot, shoe, green: SHARED.green, glove: SHARED.glove };
    const belt = new MeshStandardMaterial({ color: 0x2b2b22, roughness: 0.8 });

    this.torso.position.y = 0.98;
    // shirt: lathe profile (waist -> chest -> shoulders), flattened front to back
    const shirtProf = [
      [0.0, -0.02], [0.175, -0.02], [0.18, 0.08], [0.2, 0.22], [0.215, 0.36], [0.21, 0.46], [0.18, 0.54], [0.1, 0.6], [0.0, 0.61],
    ].map(([r, y]) => new Vector2(r, y));
    const chest = new Mesh(new LatheGeometry(shirtProf, 22), camo);
    chest.scale.set(1.12, 1, 0.68); chest.castShadow = true; this.parts.chest.push(chest);
    this.torso.add(chest);
    const beltM = new Mesh(new CylinderGeometry(0.2, 0.2, 0.06, 20), belt); beltM.scale.set(1.12, 1, 0.7); beltM.position.y = 0.02; this.torso.add(beltM);
    const buckle = new Mesh(new BoxGeometry(0.05, 0.04, 0.012), SHARED.buckle);
    buckle.position.set(0, 0.02, 0.143); this.torso.add(buckle);
    // open collar with two lapels
    const collar = new Mesh(new CylinderGeometry(0.075, 0.105, 0.06, 14, 1, true), camo); collar.position.y = 0.6; this.torso.add(collar); this.parts.chest.push(collar);
    for (const sx of [-1, 1]) {
      const lap = new Mesh(new BoxGeometry(0.07, 0.09, 0.01), camo); lap.position.set(sx * 0.045, 0.55, 0.125); lap.rotation.set(-0.35, 0, sx * 0.5); this.torso.add(lap); this.parts.chest.push(lap);
    }
    // button placket and chest pockets with flaps
    const placket = new Mesh(new BoxGeometry(0.025, 0.5, 0.01), camo); placket.position.set(0, 0.3, 0.146); this.torso.add(placket); this.parts.chest.push(placket);
    for (const sx of [-1, 1]) {
      const pk = new Mesh(new RoundedBoxGeometry(0.11, 0.12, 0.025, 2, 0.008), camo); pk.position.set(sx * 0.1, 0.38, 0.142); this.torso.add(pk); this.parts.chest.push(pk);
      const fl = new Mesh(new RoundedBoxGeometry(0.115, 0.035, 0.03, 2, 0.008), camo); fl.position.set(sx * 0.1, 0.45, 0.146); this.torso.add(fl); this.parts.chest.push(fl);
    }
    // name tape above the right pocket (dark strip), rank tab on the chest (hidden until set)
    const tape = new Mesh(new BoxGeometry(0.1, 0.022, 0.006), SHARED.tape);
    tape.position.set(-0.1, 0.48, 0.152); this.torso.add(tape); this.parts.chest.push(tape);
    this.tab = new Mesh(new BoxGeometry(0.05, 0.075, 0.015), new MeshStandardMaterial({ color: 0x2a3020, roughness: 0.8 }));
    this.tab.position.set(0, 0.42, 0.158); this.tab.visible = false; this.torso.add(this.tab);

    // head: one smooth sculpted mesh (brow, eye sockets, nose, cheekbones, lips, chin), then eyes, brows, ears and hair
    this.head.position.y = 0.62;
    const neck = new Mesh(new CylinderGeometry(0.05, 0.058, 0.13, 16), skinM); neck.position.y = 0.04; this.head.add(neck);
    const HY = 0.18; // skull centre height inside the head group
    const skull = new Mesh(HEAD.geo, skinM); skull.position.y = HY; skull.castShadow = true; this.head.add(skull);
    for (const sx of [-1, 1]) {
      // ears: flattened, set against the side of the skull
      const ear = new Mesh(new SphereGeometry(0.027, 16, 12), skinM); ear.scale.set(0.16, 1, 0.62); ear.position.set(sx * 0.088, HY - 0.006, -0.012); ear.rotation.set(0.12, sx * 0.35, 0); this.head.add(ear);
      // eye: white set into the socket, iris and pupil just proud of it, a thin dark lash line along the top
      const ex = sx * 0.031, ey = HY + 0.012, ez = HEAD.front(ex, 0.012);
      const eyeW = new Mesh(new SphereGeometry(0.012, 14, 10), SHARED.eyeW); eyeW.scale.set(1.25, 0.62, 0.5); eyeW.position.set(ex, ey, ez - 0.004); this.head.add(eyeW);
      const iris = new Mesh(new CircleGeometry(0.0062, 16), SHARED.iris); iris.position.set(ex, ey, ez + 0.0034); this.head.add(iris);
      const pupil = new Mesh(new CircleGeometry(0.0028, 12), SHARED.pupil); pupil.position.set(ex, ey, ez + 0.0038); this.head.add(pupil);
      const lash = new Mesh(new TorusGeometry(0.0145, 0.0012, 4, 14, Math.PI), SHARED.lid); lash.scale.set(1.05, 0.42, 1); lash.position.set(ex, ey - 0.0005, ez + 0.0026); this.head.add(lash);
      // brows: flat strips lying on the brow ridge
      const brow = new Mesh(new BoxGeometry(0.03, 0.0055, 0.004), SHARED.brow);
      brow.position.set(sx * 0.033, HY + 0.03, HEAD.front(sx * 0.033, 0.03) + 0.001); brow.rotation.set(-0.25, sx * -0.35, sx * -0.1); this.head.add(brow);
    }
    // lips: a slightly darker band, flat on the face
    const lip = new Mesh(new BoxGeometry(0.03, 0.006, 0.003), SHARED.lip); lip.position.set(0, HY - 0.06, HEAD.front(0, -0.06) + 0.0005); lip.rotation.x = 0.25; this.head.add(lip);
    // cropped hair: the top and back of the skull, slightly larger than the head
    const hair = new Mesh(HEAD.hair, SHARED.hair); hair.position.y = HY; hair.name = 'hair'; this.head.add(hair); this.hairMesh = hair;
    // beret: soft crown pulled down to the right, leather band, badge over the left eye
    const berProf = [[0.106, 0], [0.118, 0.009], [0.137, 0.022], [0.147, 0.038], [0.143, 0.053], [0.122, 0.065], [0.07, 0.072], [0, 0.074]].map(([r, y]) => new Vector2(r, y));
    const ber = new Mesh(new LatheGeometry(berProf, 28), beretM);
    ber.scale.set(1, 1, 1.06); ber.position.set(-0.03, 0.238, -0.012); ber.rotation.z = 0.3; ber.castShadow = true; this.beretG.add(ber);
    const band = new Mesh(new TorusGeometry(0.109, 0.012, 8, 24), SHARED.band); band.rotation.x = Math.PI / 2; band.position.y = 0.245; band.scale.set(0.95, 1.04, 1); this.beretG.add(band);
    const badge = new Mesh(new CylinderGeometry(0.02, 0.024, 0.01, 6), SHARED.gold);
    badge.rotation.x = Math.PI / 2; badge.position.set(0.045, 0.268, 0.1); this.beretG.add(badge);
    this.head.add(this.beretG);
    // jungle bush hat in the same camo
    const brim = new Mesh(new CylinderGeometry(0.2, 0.21, 0.012, 24), camo); brim.position.y = 0.245; this.hatG.add(brim);
    const crown = new Mesh(new CylinderGeometry(0.115, 0.122, 0.1, 18), camo); crown.position.y = 0.295; this.hatG.add(crown);
    const hband = new Mesh(new CylinderGeometry(0.124, 0.124, 0.025, 18), new MeshStandardMaterial({ color: 0x343b26 })); hband.position.y = 0.26; this.hatG.add(hband);
    this.hatG.visible = false; this.head.add(this.hatG);
    // combat helmet with camo cover and chin strap
    const shell = new Mesh(new SphereGeometry(0.15, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), camo); shell.scale.set(1, 0.86, 1.08); shell.position.y = 0.205; this.helmetG.add(shell);
    const rim = new Mesh(new TorusGeometry(0.152, 0.012, 8, 24), new MeshStandardMaterial({ color: 0x3a412a, roughness: 0.9 })); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.08, 1); rim.position.y = 0.205; this.helmetG.add(rim);
    const strap = new Mesh(new TorusGeometry(0.098, 0.006, 6, 18, Math.PI), new MeshStandardMaterial({ color: 0x23261b })); strap.position.set(0, 0.17, 0.0); strap.rotation.set(0, Math.PI / 2, Math.PI); this.helmetG.add(strap);
    this.helmetG.visible = false; this.head.add(this.helmetG);
    this.torso.add(this.head);
    this.root.add(this.torso);
    this.pelvis.position.y = 0.98; this.root.add(this.pelvis);

    const gloveM = skinM;
    for (const s of [-1, 1]) {
      const arm = new Group(); arm.position.set(s * 0.225, 0.52, 0);
      const shoulder = new Mesh(new SphereGeometry(0.075, 14, 10), camo); shoulder.scale.set(1, 0.9, 0.95); arm.add(shoulder); this.parts.upper.push(shoulder);
      const upper = new Mesh(new CylinderGeometry(0.066, 0.056, 0.27, 14), camo); upper.position.y = -0.14; upper.castShadow = true; arm.add(upper); this.parts.upper.push(upper);
      const fore = new Group(); fore.position.y = -0.28; arm.add(fore);
      const elbow = new Mesh(new SphereGeometry(0.056, 12, 8), camo); fore.add(elbow); this.parts.fore.push(elbow);
      const fm = new Mesh(new CylinderGeometry(0.054, 0.044, 0.23, 14), camo); fm.position.y = -0.115; fore.add(fm); this.parts.fore.push(fm);
      const cuff = new Mesh(new CylinderGeometry(0.047, 0.047, 0.025, 14), camo); cuff.position.y = -0.225; fore.add(cuff); this.parts.fore.push(cuff);
      const palm = new Mesh(new RoundedBoxGeometry(0.06, 0.085, 0.032, 2, 0.012), gloveM); palm.position.y = -0.28; fore.add(palm); this.parts.hand.push(palm);
      const thumb = new Mesh(new CapsuleGeometry(0.011, 0.03, 3, 6), gloveM); thumb.position.set(-s * 0.03, -0.27, 0.014); thumb.rotation.z = -s * 0.5; fore.add(thumb); this.parts.hand.push(thumb);
      this.torso.add(arm); this.arms.push(arm); this.fore.push(fore);
      const leg = new Group(); leg.position.set(s * 0.098, 0, 0);
      const hip = new Mesh(new SphereGeometry(0.1, 14, 10), camo); hip.scale.set(1, 0.8, 0.95); hip.position.y = -0.02; leg.add(hip); this.parts.thigh.push(hip);
      const thigh = new Mesh(new CylinderGeometry(0.094, 0.074, 0.44, 14), camo); thigh.position.y = -0.24; thigh.castShadow = true; leg.add(thigh); this.parts.thigh.push(thigh);
      // knee joint: everything below hangs from shinG so the leg can bend
      const shinG = new Group(); shinG.position.y = -0.46; leg.add(shinG); this.shins.push(shinG);
      const knee = new Mesh(new SphereGeometry(0.074, 12, 8), camo); shinG.add(knee); this.parts.shin.push(knee);
      const shin = new Mesh(new CylinderGeometry(0.074, 0.07, 0.3, 14), camo); shin.position.y = -0.16; shinG.add(shin); this.parts.shin.push(shin);
      // trousers bloused over the boot top
      const blouse = new Mesh(new TorusGeometry(0.066, 0.022, 8, 16), camo); blouse.rotation.x = Math.PI / 2; blouse.position.y = -0.3; blouse.name = 'blouse'; shinG.add(blouse); this.parts.shin.push(blouse);
      // ankle joint at the boot
      const bt = new Group(); bt.position.set(0, -0.42, 0.035); this.feet.push(bt);
      const shaft = new Mesh(new CylinderGeometry(0.068, 0.072, 0.16, 14), boot); shaft.position.set(0, 0.03, -0.035); shaft.name = 'shaft'; bt.add(shaft);
      const foot = new Mesh(new RoundedBoxGeometry(0.115, 0.09, 0.27, 3, 0.04), boot); foot.position.set(0, -0.045, 0.01); bt.add(foot);
      const sole = new Mesh(new RoundedBoxGeometry(0.12, 0.025, 0.28, 2, 0.01), SHARED.sole); sole.position.set(0, -0.09, 0.01); bt.add(sole);
      shaft.castShadow = foot.castShadow = true;
      shinG.add(bt); this.parts.boot.push(shaft, foot);
      this.pelvis.add(leg); this.legs.push(leg);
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
    // field pack (bergen) for load marches and jumps
    const packM = new MeshStandardMaterial({ map: camoTex(), color: 0x9a9a88, roughness: 0.95 });
    const bag = new Mesh(new RoundedBoxGeometry(0.36, 0.5, 0.22, 3, 0.06), packM); bag.position.set(0, 0.3, -0.27); bag.castShadow = true; this.pack.add(bag);
    const lid = new Mesh(new RoundedBoxGeometry(0.34, 0.1, 0.24, 2, 0.04), packM); lid.position.set(0, 0.58, -0.27); this.pack.add(lid);
    for (const sx of [-1, 1]) { const sp = new Mesh(new RoundedBoxGeometry(0.1, 0.3, 0.12, 2, 0.03), packM); sp.position.set(sx * 0.23, 0.22, -0.27); this.pack.add(sp); }
    const roll = new Mesh(new CylinderGeometry(0.06, 0.06, 0.38, 10).rotateZ(Math.PI / 2), web); roll.position.set(0, 0.03, -0.27); this.pack.add(roll);
    // straps over the shoulders and down the chest, compression straps, side bottles, parang and a sleeping mat
    const strapM = new MeshStandardMaterial({ color: 0x2c3022, roughness: 0.9 });
    for (const sx of [-0.1, 0.1]) {
      const over = new Mesh(new BoxGeometry(0.05, 0.02, 0.36), strapM); over.position.set(sx, 0.56, -0.02); over.rotation.x = 0.15; this.pack.add(over);
      const front = new Mesh(new BoxGeometry(0.05, 0.34, 0.02), strapM); front.position.set(sx, 0.38, 0.19); front.rotation.x = -0.12; this.pack.add(front);
      const buckle = new Mesh(new BoxGeometry(0.06, 0.03, 0.025), new MeshStandardMaterial({ color: 0x111111, roughness: 0.4 })); buckle.position.set(sx, 0.24, 0.205); this.pack.add(buckle);
    }
    const sternum = new Mesh(new BoxGeometry(0.22, 0.025, 0.02), strapM); sternum.position.set(0, 0.42, 0.2); this.pack.add(sternum);
    for (const y of [0.18, 0.42]) { const cs = new Mesh(new BoxGeometry(0.38, 0.025, 0.02), strapM); cs.position.set(0, y, -0.385); this.pack.add(cs); }
    for (const sx of [-1, 1]) { const wbt = new Mesh(new CylinderGeometry(0.035, 0.035, 0.16, 10), new MeshStandardMaterial({ color: 0x3b4a2a, roughness: 0.7 })); wbt.position.set(sx * 0.29, 0.22, -0.27); this.pack.add(wbt); }
    const sheath = new Mesh(new BoxGeometry(0.03, 0.42, 0.06), new MeshStandardMaterial({ color: 0x1f1f1a, roughness: 0.8 })); sheath.position.set(-0.2, 0.32, -0.36); sheath.rotation.z = 0.2; this.pack.add(sheath);
    const handleP = new Mesh(new CylinderGeometry(0.018, 0.018, 0.12, 8), new MeshStandardMaterial({ color: 0x5a3a20, roughness: 0.7 })); handleP.position.set(-0.24, 0.57, -0.36); handleP.rotation.z = 0.2; this.pack.add(handleP);
    const mat = new Mesh(new CylinderGeometry(0.055, 0.055, 0.42, 12).rotateZ(Math.PI / 2), new MeshStandardMaterial({ color: 0x4f5a3a, roughness: 0.9 })); mat.position.set(0, 0.68, -0.27); this.pack.add(mat);
    this.pack.visible = false; this.torso.add(this.pack);

    // bullpup 5.56 mm service rifle: magazine behind the grip, integrated optic, folding foregrip
    this.rifle = rifleModel();
    this.rifle.position.set(0.05, 0.35, -0.2); this.rifle.rotation.set(0.15, 0, 0.9);
    this.torso.add(this.rifle);
    this.rifle.visible = false;

    this.bake();
    scene.add(this.root);
  }

  /** merge sibling meshes that share a material (and outfit slot) into one draw call each */
  private bake(): void {
    const tag = new Map<Mesh, string>();
    for (const [k, list] of Object.entries(this.parts)) for (const m of list) tag.set(m, k);
    const parents: Object3D[] = [];
    this.root.traverse(o => { if (o.children.length) parents.push(o); });
    for (const par of parents) {
      const buckets = new Map<string, Mesh[]>();
      for (const ch of par.children) {
        if (!(ch instanceof Mesh) || ch.children.length || ch.name || ch === this.tab) continue;
        const key = (ch.material as MeshStandardMaterial).uuid + '|' + (tag.get(ch) ?? '-');
        (buckets.get(key) ?? buckets.set(key, []).get(key)!).push(ch);
      }
      for (const list of buckets.values()) {
        if (list.length < 2) continue;
        const geos = list.map(m => { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(m.matrix); });
        const merged = mergeGeometries(geos, false);
        if (!merged) continue;
        const mesh = new Mesh(merged, list[0].material);
        mesh.castShadow = list.some(m => m.castShadow);
        for (const m of list) { par.remove(m); m.geometry.dispose(); }
        geos.forEach(g => g.dispose());
        par.add(mesh);
        const t = tag.get(list[0]);
        if (t) { const arr = this.parts[t as keyof typeof this.parts]; this.parts[t as keyof typeof this.parts] = [...arr.filter(m => !list.includes(m)), mesh]; tag.set(mesh, t); }
      }
    }
  }

  dispose(): void {
    this.root.removeFromParent();
    this.root.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
  }

  setBeret(color: number): void { this.beretM.color.setHex(color); }

  private patch: Mesh | null = null;
  /** formation patch on the left sleeve (hidden in PT kit) */
  setPatch(tex: Texture | null): void {
    if (!tex) { if (this.patch) this.patch.visible = false; return; }
    if (!this.patch) {
      this.patch = new Mesh(new PlaneGeometry(0.075, 0.09), new MeshStandardMaterial({ transparent: true, alphaTest: 0.3, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
      this.patch.position.set(0.064, -0.1, 0.004); this.patch.rotation.y = Math.PI / 2;
      this.arms[1].add(this.patch);
    }
    const m = this.patch.material as MeshStandardMaterial;
    if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    this.patch.visible = this.dress !== 'pt';
  }

  private slides: Mesh[] = [];
  /** rank slides on top of both shoulders (a canvas texture of the slide), null hides them */
  setSlides(tex: Texture | null): void {
    if (!tex) { this.slides.forEach(m => { m.visible = false; }); return; }
    if (!this.slides.length) {
      const mat = new MeshStandardMaterial({ transparent: true, alphaTest: 0.3, roughness: 0.6, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 });
      this.arms.forEach((arm, i) => {
        const sx = i === 0 ? -1 : 1;
        const hold = new Group(); hold.position.set(-sx * 0.01, 0.07, 0); hold.rotation.x = -Math.PI / 2;
        const m = new Mesh(new PlaneGeometry(0.12, 0.12), mat); m.rotation.z = sx * Math.PI / 2;
        hold.add(m); arm.add(hold); this.slides.push(m);
      });
    }
    const m = this.slides[0].material as MeshStandardMaterial;
    if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    this.slides.forEach(x => { x.visible = true; });
  }

  /** show a rank tab on the chest; officers' tabs are gold-edged */
  setTab(officer: boolean | null): void {
    this.tab.visible = officer !== null;
    (this.tab.material as MeshStandardMaterial).color.setHex(officer ? 0xc9a53a : 0x1d2216);
  }

  setDress(d: Dress): void {
    this.dress = d;
    if (this.patch) this.patch.visible = d !== 'pt' && !!(this.patch.material as MeshStandardMaterial).map;
    const m = this.mats, pt = d === 'pt', cl = d === 'istiadat' ? m.green : d === 'kerja' ? m.olive : m.camo;
    for (const x of this.parts.chest) x.material = pt ? m.pt : cl;
    for (const x of this.parts.upper) x.material = pt ? m.pt : cl;
    for (const x of this.parts.fore) x.material = pt ? m.skin : cl;
    for (const x of this.parts.thigh) x.material = pt ? m.shorts : cl;
    for (const x of this.parts.shin) x.material = pt ? m.skin : cl;
    for (const x of this.parts.hand) x.material = d === 'istiadat' ? m.glove : m.skin;
    for (const x of this.parts.boot) x.material = pt ? m.shoe : m.boot;
    for (const x of this.parts.boot) if (x.name === 'shaft') x.visible = !pt;
    for (const x of this.parts.shin) if (x.name === 'blouse') x.visible = !pt;
    this.beretG.visible = d === 'celoreng' || d === 'istiadat' || d === 'kerja';
    this.hatG.visible = d === 'hutan';
    this.helmetG.visible = d === 'tempur';
    this.webbingG.visible = d === 'hutan';
    this.pack.visible = d === 'hutan';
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
    for (const x of this.parts.hand) x.material = this.mats.skin;
    this.beretG.visible = police; this.hatG.visible = false; this.helmetG.visible = false; this.webbingG.visible = false; this.vestG.visible = false;
    this.tab.visible = false;
  }

  /** civilian woman: baju kurung (long sleeves), long kain over the legs and a tudung */
  setWoman(baju: number, kain: number, tudung: number): void {
    this.setCivvies(baju, kain);
    const bm = new MeshStandardMaterial({ color: baju, roughness: 0.85 });
    for (const x of this.parts.fore) x.material = bm;
    for (const x of [...this.parts.thigh, ...this.parts.shin]) x.visible = false;
    for (const x of this.parts.boot) x.material = new MeshStandardMaterial({ color: 0x5a4636, roughness: 0.7 });
    const km = new MeshStandardMaterial({ color: kain, roughness: 0.9, side: DoubleSide });
    const skirt = new Mesh(new CylinderGeometry(0.17, 0.25, 0.86, 22, 1, true), km); skirt.position.y = -0.45; skirt.castShadow = true; this.pelvis.add(skirt);
    // the baju kurung hangs below the waist over the kain
    const hem = new Mesh(new CylinderGeometry(0.2, 0.235, 0.3, 22, 1, true), bm); hem.position.y = -0.1; this.pelvis.add(hem);
    const tm = new MeshStandardMaterial({ color: tudung, roughness: 0.8, side: DoubleSide });
    // open at the face: the sphere skips a slice facing +z
    const cap = new Mesh(new SphereGeometry(0.128, 28, 18, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9), tm);
    cap.scale.set(1.02, 1.16, 1.06); cap.position.set(0, 0.185, -0.006); this.head.add(cap);
    const drape = new Mesh(new ConeGeometry(0.29, 0.34, 24, 1, true), tm); drape.position.set(0, 0.5, -0.01); drape.castShadow = true; this.torso.add(drape);
    if (this.hairMesh) this.hairMesh.visible = false;
    this.beretG.visible = false;
  }

  /** a woman in uniform: dark tudung under the headdress, tucked into the collar; slightly smaller frame */
  female = false;
  setFemaleSoldier(colour = 0x1d2219): void {
    if (this.female) return; this.female = true;
    const tm = new MeshStandardMaterial({ color: colour, roughness: 0.85, side: DoubleSide });
    const cap = new Mesh(new SphereGeometry(0.128, 28, 18, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9), tm);
    cap.scale.set(1.0, 1.12, 1.04); cap.position.set(0, 0.18, -0.006); this.head.add(cap);
    const neck = new Mesh(new CylinderGeometry(0.068, 0.1, 0.13, 20, 1, true), tm); neck.position.set(0, 0.64, 0.0); this.torso.add(neck);
    if (this.hairMesh) this.hairMesh.visible = false;
    this.root.scale.setScalar(0.95);
  }

  /** a child: same rig, smaller */
  setKid(scale = 0.62): void { this.root.scale.setScalar(scale); }

  place(x: number, z: number, h: number): void {
    this.pos.set(x, 0, z); this.heading = this.targetHeading = h; this.speed = 0; this.sync(0);
  }

  /** move with a world-space wish direction (length 0..1); turns toward it */
  move(dt: number, wx: number, wz: number, run: boolean, world: World | null, runSpeed = 5.2): void {
    const wish = Math.min(1, Math.hypot(wx, wz));
    if (wish > 0.05) this.targetHeading = Math.atan2(wx, wz);
    let want = wish * (run ? runSpeed : 1.7);
    // a sharp change of direction costs speed (plant, turn, push off again)
    let d = this.targetHeading - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    if (wish > 0.05 && Math.abs(d) > 1.2) want *= 0.35;
    const acc = want > this.speed ? (this.speed < 1.8 ? 4.5 : 3.2) : 7;
    this.speed += Math.max(-acc * dt, Math.min(acc * dt, want - this.speed));
    // turning: quick at a walk, wider arcs at a run
    const maxTurn = (this.speed > 3 ? 3.4 : 6) * dt;
    this.heading += Math.max(-maxTurn, Math.min(maxTurn, d * Math.min(1, dt * 10)));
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
    const v = Math.abs(this.speed);
    const moving = v > 0.08;
    // turn rate (for leaning into corners and stepping on the spot)
    let dh = this.heading - this.lastHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    const turn = dt > 0 ? dh / dt : 0;
    this.lastHeading = this.heading;
    const accel = dt > 0 ? (v - this.lastSpeed) / dt : 0;
    this.lastSpeed = v;
    // the gait is driven by distance, so feet don't skate: one full cycle = two steps
    const stride = this.marching ? 1.5 : 1.0 + v * 0.4;
    const shuffle = !moving && Math.abs(turn) > 1.2 ? 0.9 : 0; // small steps when turning on the spot
    this.phase += dt * (v + shuffle) / stride * Math.PI * 2;
    const ph = this.phase;
    const r = Math.min(1, Math.max(0, (v - 2.2) / 2.6)); // walk -> run blend
    const g = moving ? Math.min(1, v / 0.9) : shuffle ? 0.35 : 0; // gait strength (fades in from standing)
    // heel strike when a leg is fully forward
    const idx = Math.floor((ph - Math.PI / 2) / Math.PI);
    this.stepped = (moving || shuffle > 0) && idx !== this.stepIdx;
    this.stepIdx = idx;

    // joints follow their targets through damped springs: limbs keep a little momentum and
    // settle softly instead of snapping, and the arms trail the body (follow-through)
    const spring = (o: Object3D, ax: 'x' | 'y' | 'z', target: number, w: number, z = 0.8) => {
      let v = this.jv.get(o); if (!v) { v = { x: 0, y: 0, z: 0 }; this.jv.set(o, v); }
      const n = Math.max(1, Math.ceil(w * dt / 0.25)), h = dt / n;
      for (let i = 0; i < n; i++) {
        v[ax] += (w * w * (target - o.rotation[ax]) - 2 * z * w * v[ax]) * h;
        o.rotation[ax] += v[ax] * h;
      }
    };
    const sn = Math.sin(ph), cs = Math.cos(ph);
    const smooth = (x: number) => x * x * (3 - 2 * x);
    // legs: hip swing, knee flex in the swing phase, heel strike with the toe up, roll over the
    // foot and push off from the toes behind
    const hipA = this.marching ? 0.5 : (0.4 + r * 0.36) * g;
    const kneeA = this.marching ? 0.25 : (0.7 + r * 1.0) * g;
    for (let i = 0; i < 2; i++) {
      const sgn = i === 0 ? 1 : -1;
      const fwd = sn * sgn;                        // +1 = this leg fully forward
      const swing = Math.max(0, cs * sgn);         // travelling forward through the air
      const stance = 1 - swing;
      const behind = Math.max(0, -fwd);
      // the thigh comes through faster than it goes back (a slightly skewed swing)
      const hip = -(fwd + 0.1 * Math.sin(2 * ph) * sgn * g) * hipA - r * 0.12 * g;
      spring(this.legs[i], 'x', hip, 26);
      // small knee give just after the heel lands (loading), then the big swing-phase bend
      const load = Math.max(0, fwd) * stance * (0.12 + r * 0.2) * g;
      const knee = 0.05 * g + smooth(Math.pow(swing, 1.2)) * kneeA + load + r * 0.18 * g * stance;
      spring(this.shins[i], 'x', knee, 30);
      const heel = Math.max(0, fwd) * Math.max(0, cs * -sgn + 0.4) * (0.28 - r * 0.12) * g;   // toe up at contact
      const push = behind * (0.38 + r * 0.32) * g * stance;                                 // toe-off behind
      spring(this.feet[i], 'x', -knee * 0.5 - heel + push, 32);
      // knees track a touch inward/outward with the hip drop
    }
    // pelvis: turns with the forward leg, drops on the swinging side, tilts forward when running
    const pelYaw = this.marching ? 0 : -sn * (0.055 + r * 0.04) * g;
    spring(this.pelvis, 'y', pelYaw, 16);
    spring(this.pelvis, 'z', this.marching ? 0 : sn * 0.012 * g * (1 - r * 0.5), 20);
    // arms swing against the legs, lagging the shoulders a little; the elbow bends more as the
    // arm comes forward, and the hands drift toward the midline when running
    const armA = this.marching ? 0.75 : (0.3 + r * 0.6) * g;
    const lag = 0.14 * g;
    const asn = Math.sin(ph - lag);
    let aR = asn * armA, aL = -asn * armA;
    const elbowBase = this.marching ? 0 : -(0.28 + r * 1.2) * g - 0.12;
    let fR = elbowBase - Math.max(0, -aR) * 0.18, fL = elbowBase - Math.max(0, -aL) * 0.18;
    let zL = 0.11 + r * 0.04, zR = 0.11 + r * 0.04, yA = -r * 0.07 * g, yB = r * 0.07 * g;
    let wArm = 18, wFore = 17;
    if (!moving) {
      wArm = 16; wFore = 14;
      if (this.pose === 'sedia') { aL = aR = 0; zL = zR = 0.04; fL = fR = 0; yA = yB = 0; }
      if (this.pose === 'senang') { aL = aR = 0.25; yA = 2.2; yB = -2.2; fL = fR = -1.4; zL = zR = 0; } // hands clasped behind the back
      if (this.pose === 'hormat') { aL = 0; zL = 0.04; fL = 0; aR = -2.3; zR = -0.55; fR = -2.0; yA = yB = 0; wArm = 20; wFore = 20; } // right-hand salute
      if (this.pose === 'bebas') { const b = Math.sin(this.idleT * 0.9) * 0.03; aL = 0.05 + b; aR = 0.05 - b; zL = zR = 0.09; fL = fR = -0.14; yA = yB = 0; }
      if (this.pose === 'naik') { aL = aR = -2.75; zL = zR = -0.25; fL = fR = -0.3; yA = yB = 0; } // both hands up
    }
    // arms[0] is at -x (the soldier's right, since forward is +z and left is +x)
    spring(this.arms[0], 'x', aR, wArm); spring(this.arms[1], 'x', aL, wArm);
    spring(this.arms[0], 'z', -zR, wArm); spring(this.arms[1], 'z', zL, wArm);
    spring(this.arms[0], 'y', yA, wArm); spring(this.arms[1], 'y', yB, wArm);
    spring(this.fore[0], 'x', fR, wFore, 0.85); spring(this.fore[1], 'x', fL, wFore, 0.85);
    // torso: lean with speed and acceleration, shoulders counter-rotate against the pelvis,
    // a slight dip and lift of the chest with each footfall
    const wantLean = moving ? 0.03 + r * 0.19 + Math.max(-0.1, Math.min(0.12, accel * 0.025)) : 0;
    this.lean += (wantLean - this.lean) * Math.min(1, dt * 4);
    const c2 = Math.cos(2 * ph);
    spring(this.torso, 'x', this.marching ? 0 : this.lean + c2 * 0.018 * g, 14);
    spring(this.torso, 'y', this.marching ? 0 : sn * (0.06 + r * 0.08) * g, 16);
    spring(this.torso, 'z', this.marching ? 0 : -sn * 0.01 * g * (1 - r * 0.6), 16);
    // head stays level, damps the body's motion and glances into turns
    const look = moving ? Math.max(-0.35, Math.min(0.35, turn * 0.12)) : 0;
    spring(this.head, 'x', -this.torso.rotation.x * 0.75, 12);
    spring(this.head, 'y', -this.torso.rotation.y * 0.85 - this.pelvis.rotation.y * 0.3 + look, 9);
    spring(this.head, 'z', -this.torso.rotation.z * 0.8, 14);
    // idle breathing: chest rises, shoulders follow
    this.idleT += dt;
    const breathe = moving ? 0 : Math.sin(this.idleT * 1.7);
    this.torso.position.y = 0.98 + breathe * 0.005;
    this.torso.scale.set(1, 1, 1 + breathe * 0.012);
    // vertical motion through a soft spring: a walk rises over the planted leg, a run lifts off
    // between steps; the pelvis carries the same bob so hips and chest move together
    const bobT = g * ((1 - r) * (0.011 + 0.02 * c2) + r * (0.045 * -c2 - 0.028));
    const wb = 34, zb = 0.7;
    const nb = Math.max(1, Math.ceil(wb * dt / 0.25)), hb = dt / nb;
    for (let i = 0; i < nb; i++) { this.bobV += (wb * wb * (bobT - this.bobY) - 2 * zb * wb * this.bobV) * hb; this.bobY += this.bobV * hb; }
    // weight shifts over the standing foot; lean into corners
    const sway = sn * 0.01 * g * (1 - r * 0.7);
    const wantRoll = moving ? Math.max(-0.22, Math.min(0.22, -turn * v * 0.035)) : 0;
    this.roll += (wantRoll - this.roll) * Math.min(1, dt * 5);
    const cx = Math.cos(this.heading), sx = Math.sin(this.heading);
    this.root.position.set(this.pos.x - cx * sway, Math.max(-0.04, this.bobY), this.pos.z + sx * sway);
    this.root.rotation.y = this.heading;
    this.root.rotation.z = this.roll;
    // exercise poses (tekan tubi, bangkit tubi, tarik tubi): set joints directly, after the springs
    const o = this.ovr;
    if (o) {
      if (o.a !== undefined) { this.arms[0].rotation.x = this.arms[1].rotation.x = o.a; this.arms[0].rotation.z = -(o.za ?? 0.12); this.arms[1].rotation.z = o.za ?? 0.12; this.arms[0].rotation.y = this.arms[1].rotation.y = 0; }
      if (o.f !== undefined) this.fore[0].rotation.x = this.fore[1].rotation.x = o.f;
      if (o.hip !== undefined) this.legs[0].rotation.x = this.legs[1].rotation.x = o.hip;
      if (o.knee !== undefined) { this.shins[0].rotation.x = this.shins[1].rotation.x = o.knee; this.feet[0].rotation.x = this.feet[1].rotation.x = -o.knee * 0.4; }
      if (o.torso !== undefined) { this.torso.rotation.set(o.torso, 0, 0); this.pelvis.rotation.set(0, 0, 0); }
      this.root.rotation.z = 0;
    }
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
  // top rail with ribs, sling swivels and a slack sling under the rifle, bayonet lug, cheek rest
  const rail = new Mesh(new BoxGeometry(0.022, 0.012, 0.16), metal); rail.position.set(0, 0.07, 0.3); g.add(rail);
  for (let i = 0; i < 6; i++) { const rib = new Mesh(new BoxGeometry(0.026, 0.006, 0.008), metal); rib.position.set(0, 0.079, 0.23 + i * 0.028); g.add(rib); }
  const slingM = new MeshStandardMaterial({ color: 0x2a2e20, roughness: 0.95 });
  const sling = new Mesh(new TorusGeometry(0.33, 0.006, 4, 24, Math.PI), slingM); sling.rotation.set(0, Math.PI / 2, Math.PI); sling.scale.set(1, 0.35, 1); sling.position.set(0.035, -0.06, 0.05); g.add(sling);
  const lug = new Mesh(new BoxGeometry(0.014, 0.02, 0.04), metal); lug.position.set(0, 0.0, 0.5); g.add(lug);
  const cheek = new Mesh(new BoxGeometry(0.065, 0.035, 0.16), body); cheek.position.set(0, 0.07, -0.2); g.add(cheek);
  return g;
}
