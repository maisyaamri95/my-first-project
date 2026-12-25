// Human bodies (blender/human.py): skinned meshes for three builds (L lelaki, P perempuan, K kanak-kanak),
// clothes as separate parts, faces made by mixing shapes, blink / talk / smile, and a light copy for the distance.
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Matrix4, MeshStandardMaterial, Object3D, Quaternion, SkinnedMesh, Skeleton, Sphere, SRGBColorSpace, Texture, Vector2, Vector3, type Bone,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Badan = 'L' | 'P' | 'K';
export type Bahagian = 'kepala' | 'dalam' | 'tangan' | 'lengan' | 'betis' | 'mata' | 'kening' | 'bulu' | 'gigi' | 'rambut_a' | 'rambut_b' | 'rambut_c' | 'misai' | 'jaket' | 'kemeja' | 'baju' | 'seluar' | 'seluar_but' | 'seluar_pendek' | 'but' | 'kasut' | 'kain' | 'tudung' | 'tudung_askar' | 'kurung' | 'samping' | 'baju_melayu';
interface Part { n: number; m: number; i: number; tex: string; uv0: [number, number]; p: number; w: number; uv: number; j: number; k: number; x: number; d: Record<string, [number, number, number]> }
interface Head { bones: string[]; unit: number; orang: Record<Badan, { joints: Record<string, [number, number, number]>; tip: Record<'L' | 'R', [number, number, number]>; near: Record<string, Part>; far: Record<string, Part>; head: { top: number; min: number[]; max: number[]; eye: number[] } }> }
let H: Head, B: ArrayBuffer;
const img = new Map<string, Texture>();

const bytes = (url: string): ArrayBuffer => { const bin = atob(url.slice(url.indexOf(',') + 1)), b = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i); return b.buffer; };
export async function loadOrang(files: Record<string, string>, progress: (k: number) => void): Promise<void> {
  const get = (n: string) => files['../assets/orang/' + n];
  B = bytes(get('orang.bin')); H = JSON.parse(new TextDecoder().decode(bytes(get('kepala.bin')))) as Head;
  const pics = Object.entries(files).filter(([k]) => k.endsWith('.webp')); let n = 0;
  await Promise.all(pics.map(async ([k, url]) => {
    const name = k.split('/').pop()!.replace('.webp', ''), im = new Image(); im.src = url; await im.decode();
    const t = new Texture(im); t.colorSpace = /_(n|ao)$/.test(name) ? '' : SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; img.set(name, t); progress(++n / pics.length);
  }));
}
export const gambar = (n: string): Texture => img.get(n)!;

// ------------------------------------------------------------------ faces
export interface Rupa { india: number; cina: number; bulat: number; bujur: number; segi: number; hidung: number; mancung: number; mata: number; bibir: number; tua: number; gemuk: number }
const ZERO: Rupa = { india: 0, cina: 0, bulat: 0, bujur: 0, segi: 0, hidung: 0, mancung: 0, mata: 0, bibir: 0, tua: 0, gemuk: 0 };
/** 12 base faces; people share them so geometry stays small */
export const WAJAH: Rupa[] = [
  { ...ZERO }, { ...ZERO, bulat: 0.6, hidung: 0.4 }, { ...ZERO, cina: 1, bujur: 0.4 }, { ...ZERO, india: 0.8, mata: 0.4 }, { ...ZERO, segi: 0.7, bibir: 0.3 }, { ...ZERO, bujur: 0.8, mancung: 0.6 },
  { ...ZERO, hidung: 0.8, bibir: 0.7, segi: 0.3 }, { ...ZERO, mata: 0.8, bulat: 0.4, mancung: 0.3 }, { ...ZERO, india: 0.55, segi: 0.5, hidung: 0.3 }, { ...ZERO, cina: 0.7, bulat: 0.7 }, { ...ZERO, tua: 0.7, segi: 0.4, gemuk: 0.4 }, { ...ZERO, tua: 0.85, bulat: 0.4, hidung: 0.4, gemuk: 0.8 },
];
const EXPR = ['kelip', 'cakap', 'senyum', 'kening'];
const FACE = new Set(['kepala', 'mata', 'kening', 'bulu', 'gigi', 'misai', 'rambut_a', 'rambut_b', 'rambut_c', 'tudung', 'tudung_askar']);
const BALL = new Sphere(new Vector3(0, 0.9, 0), 1.5);

const cache = new Map<string, BufferGeometry>();
function geometry(t: Badan, name: string, near: boolean, face: number): BufferGeometry | null {
  const o = H.orang[t], P = (near ? o.near : o.far)[name]; if (!P) return null;
  const isFace = FACE.has(name), rp = WAJAH[face % WAJAH.length], fat = rp.gemuk;
  const key = `${t}|${name}|${near ? 1 : 0}|${isFace ? face : fat}`; const hit = cache.get(key); if (hit) return hit;
  const u = H.unit, src = new Int16Array(B, P.p, P.m * 3), pos = new Float32Array(P.m * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = src[i] * u;
  const add = (to: Float32Array, k: string, w: number) => {
    const d = P.d[k]; if (!d || !w) return; const ix = new Uint16Array(B, d[0], d[2]), v = new Int16Array(B, d[1], d[2] * 3);
    for (let i = 0; i < d[2]; i++) for (let a = 0; a < 3; a++) to[ix[i] * 3 + a] += v[i * 3 + a] * u * w;
  };
  if (isFace) for (const k of Object.keys(rp) as (keyof Rupa)[]) add(pos, k, rp[k]); else add(pos, 'gemuk', fat);
  if (isFace) { add(pos, 'kening', 0.35); add(pos, 'senyum', 0.12); }
  const map = new Uint16Array(B, P.w, P.n), idx = new Uint16Array(B, P.x, P.i).slice();
  // smooth normals across UV seams
  const nw = new Float32Array(P.m * 3), a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    const q = [map[idx[i]], map[idx[i + 1]], map[idx[i + 2]]]; a.fromArray(pos, q[0] * 3); b.fromArray(pos, q[1] * 3).sub(a); c.fromArray(pos, q[2] * 3).sub(a); b.cross(c);
    for (const v of q) { nw[v * 3] += b.x; nw[v * 3 + 1] += b.y; nw[v * 3 + 2] += b.z; }
  }
  const px = new Float32Array(P.n * 3), nx = new Float32Array(P.n * 3), uv = new Float32Array(P.n * 2), us = new Uint16Array(B, P.uv, P.n * 2);
  for (let i = 0; i < P.n; i++) {
    const m = map[i] * 3; px[i * 3] = pos[m]; px[i * 3 + 1] = pos[m + 1]; px[i * 3 + 2] = pos[m + 2]; const l = Math.hypot(nw[m], nw[m + 1], nw[m + 2]) || 1; nx[i * 3] = nw[m] / l; nx[i * 3 + 1] = nw[m + 1] / l; nx[i * 3 + 2] = nw[m + 2] / l;
    uv[i * 2] = us[i * 2] / 65535 * P.uv0[1] + P.uv0[0]; uv[i * 2 + 1] = us[i * 2 + 1] / 65535 * P.uv0[1] + P.uv0[0];
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(px, 3)); g.setAttribute('normal', new BufferAttribute(nx, 3)); g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(B, P.j, P.n * 4), 4)); g.setAttribute('skinWeight', new BufferAttribute(new Uint8Array(B, P.k, P.n * 4), 4, true));
  g.setIndex(new BufferAttribute(idx, 1));
  if (near && EXPR.some(k => P.d[k])) {
    g.morphTargetsRelative = true;
    g.morphAttributes.position = EXPR.map(k => { const d = new Float32Array(P.m * 3); add(d, k, 1); const e = new Float32Array(P.n * 3); for (let i = 0; i < P.n; i++) for (let q = 0; q < 3; q++) e[i * 3 + q] = d[map[i] * 3 + q]; return new BufferAttribute(e, 3); });
  }
  g.boundingSphere = BALL.clone(); cache.set(key, g); return g;
}

// ------------------------------------------------------------------ materials
const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
const made = new Map<string, MeshStandardMaterial>();
const once = (k: string, f: () => MeshStandardMaterial) => { let m = made.get(k); if (!m) made.set(k, m = f()); return m; };
export function kulit(t: Badan, tone: number, old: boolean): MeshStandardMaterial {
  return once(`k${t}${tone}${old}`, () => std({ map: gambar(old && t === 'L' ? 'kulit_t' : t === 'L' ? 'kulit_l' : 'kulit_p'), color: new Color(tone).multiplyScalar(1.22), roughness: 0.56 }));
}
export const rambut = (t: Badan, s: string, grey = 0): MeshStandardMaterial => once(`r${t}${s}${grey}`, () => std({ map: gambar(`rambut_${t === 'K' ? (s === 'a' ? 'l_c' : 'p_b') : t.toLowerCase() + '_' + s}`), color: new Color(1 + grey * 4, 1 + grey * 4, 1 + grey * 4.2), alphaTest: 0.35, side: DoubleSide, roughness: 0.62 }));
const facial = (n: string): MeshStandardMaterial => once('f' + n, () => std({ map: gambar(n), transparent: true, alphaTest: 0.05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.9, side: DoubleSide }));
const eyeM = (): MeshStandardMaterial => once('mata', () => std({ map: gambar('mata'), roughness: 0.12, envMapIntensity: 0.8 }));
const teeth = (): MeshStandardMaterial => once('gigi', () => std({ color: 0xe9e2d2, roughness: 0.4 }));
/** cloth: colour and/or pattern over the garment's own folds. scale = pattern repeats across the garment */
export function kainM(garment: Bahagian, color: number, pattern?: { key: string; tex: () => Texture; scale: number }, rough = 0.9): MeshStandardMaterial {
  const set = garment === 'jaket' ? 'jaket' : garment === 'kemeja' || garment.startsWith('seluar') ? 'kemeja' : garment === 'baju' ? 'baju' : garment === 'kurung' || garment === 'baju_melayu' ? 'kain' : '';
  return once(`c${garment}${color}${pattern?.key ?? ''}${rough}`, () => {
    const m = std({ color, roughness: rough, side: DoubleSide });
    if (set) { m.normalMap = gambar(set + '_n'); m.normalScale = new Vector2(1.1, 1.1); m.aoMap = gambar(set + '_ao'); m.aoMapIntensity = 1; }
    if (pattern) { const t = pattern.tex().clone(); t.repeat.set(pattern.scale, pattern.scale); t.needsUpdate = true; m.map = t; }
    return m;
  });
}
export const butM = (): MeshStandardMaterial => once('but', () => std({ map: gambar('but'), roughness: 0.38, metalness: 0.05 }));
export const kasutM = (c = 0xffffff): MeshStandardMaterial => once('kasut' + c, () => std({ map: gambar('kasut'), color: c, roughness: 0.65 }));

// ------------------------------------------------------------------ rig
export interface Rig { root: Object3D; pelvis: Object3D; torso: Object3D; head: Object3D; arms: Object3D[]; fore: Object3D[]; hand: Object3D[]; legs: Object3D[]; shins: Object3D[]; feet: Object3D[] }
const DOWN = new Vector3(0, -1, 0);
/** place the joint groups for a build and return the matching inverse bind matrices */
function fit(t: Badan, r: Rig): { inv: Matrix4[]; hip: number } {
  const o = H.orang[t], J = (n: string) => new Vector3().fromArray(o.joints[n]);
  const rot = (a: Vector3, b: Vector3) => new Quaternion().setFromUnitVectors(DOWN, b.clone().sub(a).normalize());
  const q: Record<string, Quaternion> = {}, I = new Quaternion();
  let hip = 0;
  ['R', 'L'].forEach((s, i) => {
    const a = J('arm' + s), f = J('fore' + s), h = J('hand' + s), l = J('leg' + s), k = J('shin' + s), ft = J('foot' + s), tip = new Vector3().fromArray(o.tip[s as 'L']);
    q['arm' + s] = rot(a, f); q['fore' + s] = rot(f, h); q['hand' + s] = rot(h, tip); q['leg' + s] = rot(l, k); q['shin' + s] = rot(k, ft); q['foot' + s] = I;
    const T = J('torso'); hip = ft.y + l.distanceTo(k) + k.distanceTo(ft);
    r.arms[i].position.copy(a).sub(T); r.fore[i].position.set(0, -a.distanceTo(f), 0); r.hand[i].position.set(0, -f.distanceTo(h), 0);
    r.legs[i].position.set(l.x, 0, 0); r.shins[i].position.set(0, -l.distanceTo(k), 0); r.feet[i].position.set(0, -k.distanceTo(ft), 0);
  });
  const T = J('torso'); r.head.position.copy(J('head')).sub(T); r.torso.position.set(0, hip, T.z); r.pelvis.position.set(0, hip, T.z);
  const inv = H.bones.map(b => new Matrix4().compose(J(b), q[b] ?? I, new Vector3(1, 1, 1)).invert());
  return { inv, hip };
}

export interface Pakai { part: Bahagian; mat: MeshStandardMaterial }
/** one person's skinned meshes, bound to the joint groups of a Soldier */
export class Orang {
  type: Badan = 'L'; hip = 0.96; private sk!: Skeleton; private nearG = new Group(); private farG = new Group(); private morphs: SkinnedMesh[] = [];
  private blink = 1 + Math.random() * 4; private talkT = 0; private smileT = 0; private smile = 0; isNear = true;
  constructor(private rig: Rig) { rig.root.add(this.nearG, this.farG); this.farG.visible = false; }
  get head(): { top: number; min: number[]; max: number[]; eye: number[] } { return H.orang[this.type].head; }
  get joints(): Record<string, [number, number, number]> { return H.orang[this.type].joints; }

  setType(t: Badan): void {
    this.type = t; const { inv, hip } = fit(t, this.rig), r = this.rig; this.hip = hip;
    this.sk?.dispose();
    this.sk = new Skeleton([r.pelvis, r.torso, r.head, r.arms[0], r.fore[0], r.hand[0], r.arms[1], r.fore[1], r.hand[1], r.legs[0], r.shins[0], r.feet[0], r.legs[1], r.shins[1], r.feet[1]] as unknown as Bone[], inv);
  }

  private mesh(g: BufferGeometry, m: MeshStandardMaterial, to: Group, cast: boolean): SkinnedMesh {
    const s = new SkinnedMesh(g, m); s.bind(this.sk, new Matrix4()); s.boundingSphere = BALL.clone(); s.castShadow = cast; s.receiveShadow = true; s.name = 'orang'; to.add(s); return s;
  }
  /** dress: garments and which skin shows. face = index into WAJAH */
  dress(wear: Pakai[], face: number, tone: number, hair: string | null, misai = false): void {
    for (const g of [this.nearG, this.farG]) { for (const c of [...g.children]) { g.remove(c); if ((c as SkinnedMesh).userData.own) (c as SkinnedMesh).geometry.dispose(); } }
    this.morphs = []; const t = this.type, old = WAJAH[face % WAJAH.length].tua > 0.5, sk = kulit(t, tone, old), grey = old ? 0.35 : 0;
    const near: Pakai[] = [{ part: 'kepala', mat: sk }, ...wear, { part: 'mata', mat: eyeM() }, { part: 'gigi', mat: teeth() }, { part: 'kening', mat: facial(`kening_${t.toLowerCase()}`) }, { part: 'bulu', mat: facial('bulu') }];
    if (hair) near.push({ part: `rambut_${hair}` as Bahagian, mat: rambut(t, hair, grey) });
    if (misai && t === 'L') near.push({ part: 'misai', mat: facial('misai') });
    for (const w of near) {
      const g = geometry(t, w.part, true, face); if (!g) continue;
      const m = this.mesh(g, w.mat, this.nearG, !['mata', 'gigi', 'kening', 'bulu', 'misai', 'dalam'].includes(w.part)); if (w.part === 'kening' || w.part === 'bulu' || w.part === 'misai') m.renderOrder = 2;
      if (g.morphAttributes.position) this.morphs.push(m);
    }
    // far copy: one mesh per material, without the garment folds
    const by = new Map<MeshStandardMaterial, BufferGeometry[]>(), all: Pakai[] = [{ part: 'kepala', mat: sk }, ...wear];
    if (hair) all.push({ part: `rambut_${hair}` as Bahagian, mat: rambut(t, hair, grey) });
    for (const w of all) { const g = geometry(t, w.part, false, face); if (g) (by.get(w.mat) ?? by.set(w.mat, []).get(w.mat)!).push(g); }
    for (const [m, gs] of by) { const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; if (!g) continue; g.boundingSphere = BALL.clone(); this.mesh(g, m, this.farG, true).userData.own = gs.length > 1; }
  }

  talk(sec: number): void { this.talkT = sec; }
  grin(sec: number): void { this.smileT = sec; }
  /** d = distance to the camera */
  update(dt: number, d: number, nearAt: number): void {
    const n = d < nearAt; if (n !== this.isNear) { this.isNear = n; this.nearG.visible = n; this.farG.visible = !n; }
    if (!n) return;
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.8 + Math.random() * 3.6;
    const k = this.blink < 0 ? Math.sin(Math.min(1, -this.blink / 0.13) * Math.PI) : 0;
    let c = 0; if (this.talkT > 0) { this.talkT -= dt; const x = performance.now() / 1000; c = Math.max(0, 0.35 + 0.4 * Math.sin(x * 17) * Math.sin(x * 7.3) + 0.25 * Math.sin(x * 29)); }
    this.smileT -= dt; this.smile += ((this.smileT > 0 ? 0.9 : 0) - this.smile) * Math.min(1, dt * 5);
    for (const m of this.morphs) { const f = m.morphTargetInfluences!; f[0] = k; f[1] += (c - f[1]) * Math.min(1, dt * 22); f[2] = this.smile; f[3] = this.smile * 0.3; }
  }
  dispose(): void { for (const g of [this.nearG, this.farG]) for (const c of g.children) if ((c as SkinnedMesh).userData.own) (c as SkinnedMesh).geometry.dispose(); this.sk?.dispose(); }
}
