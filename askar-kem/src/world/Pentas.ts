// A stage: one self-contained place for a scene (room, street, forest edge), built at the origin and thrown away afterwards.
import { AmbientLight, Box3, BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector2, Vector3, type Object3D, type Scene, type Texture } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bahan, wet, type BahanId } from './Bahan';
import { banyak, model, papan as tampalPapan } from './Models';
import { Hutan, paku, semak, ufuk, type PokokAt, type PokokId } from './Pokok';
import { flagTex, signTex, tekstur } from './Textures';
import { barang, warna } from './Barang';
import { Zarah, type ZarahId } from './Zarah';
import { Barisan, type Klip, type PilihanBarisan } from './Barisan';
import { Soldier } from '../player/Soldier';
import type { Box, Surface } from './Camp';

export type BahanAda = BahanId | number;
export interface Lubang { x: number; l: number; y: number; t: number }
export interface LampuP { x: number; y: number; z: number; c: number; i: number; d: number }
export interface BilikOpt { t?: number; dinding?: BahanAda; warna?: number; lantai?: BahanAda; warnaLantai?: number; jubin?: number; pintu?: { s: 0 | 1 | 2 | 3; x: number; l?: number; terbuka?: boolean }[]; tingkap?: { s: 0 | 1 | 2 | 3; x: number; l?: number; y?: number; t?: number }[]; siling?: boolean; x?: number; z?: number; kawasan?: number }
let bil = 0;
export class Pentas {
  readonly root = new Group(); colliders: Box[] = []; lampuList: LampuP[] = []; dalam = false; tanah = false; permukaan: Surface = 'hard'; had: [number, number, number, number] = [-30, 30, -30, 30];
  /** fog range, and how strongly the sky lights the place */
  kabus: [number, number] = [120, 900]; env = 1; langit = 1; bayang = 26; hutan: Hutan | null = null; zarah: Zarah[] = []; barisan: Barisan[] = []; gerak: ((dt: number, t: number) => void)[] = []; private buang: { dispose(): void }[] = []; titik = new Map<string, Object3D>();
  constructor(private scene: Scene) { this.root.name = 'pentas'; scene.add(this.root); void AmbientLight; }

  private bahanOf(b: BahanAda, w: number, d: number, m: number, c = 0xffffff, basah?: number): MeshStandardMaterial { return typeof b === 'number' ? warna(b, 0.85) : bahan(b, w, d, m, c, basah === undefined ? {} : { wet: basah }); }
  /** a floor or ground patch; edge pieces of road, courts, mats */
  lantai(b: BahanAda, w: number, d: number, o: { x?: number; z?: number; y?: number; m?: number; c?: number; basah?: number; ry?: number } = {}): Mesh {
    const m = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), this.bahanOf(b, w, d, o.m ?? 2, o.c, o.basah)); m.position.set(o.x ?? 0, o.y ?? 0.002 + (bil = (bil + 1) % 9) * 0.0012, o.z ?? 0); m.rotation.y = o.ry ?? 0; m.receiveShadow = true; this.root.add(m); this.buang.push(m.geometry); return m;
  }
  /** a round patch */
  bulat(c: BahanAda, r: number, o: { x?: number; z?: number; y?: number; m?: number; warna?: number } = {}): Mesh { const m = new Mesh(new CylinderGeometry(r, r, 0.012, 40), this.bahanOf(c, r * 2, r * 2, o.m ?? 2, o.warna)); m.position.set(o.x ?? 0, o.y ?? 0.006, o.z ?? 0); m.receiveShadow = true; this.root.add(m); this.buang.push(m.geometry); return m; }
  /** solid box; h = [halfheights off] use tepi=false for no collision */
  kotak(w: number, h: number, d: number, b: BahanAda | MeshStandardMaterial, x: number, z: number, o: { y?: number; ry?: number; rx?: number; rz?: number; langgar?: boolean; m?: number; c?: number } = {}): Mesh {
    const m = new Mesh(new BoxGeometry(w, h, d), typeof b === 'object' ? b : this.bahanOf(b, Math.max(w, d), typeof b === 'number' ? 1 : h > 1 ? h : Math.min(w, d), o.m ?? 1.5, o.c)); m.position.set(x, (o.y ?? 0) + h / 2, z); m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); m.castShadow = m.receiveShadow = true; this.root.add(m); this.buang.push(m.geometry); if (o.langgar !== false && (o.y ?? 0) < 1.2 && h + (o.y ?? 0) > 0.35) this.halang(m); return m;
  }
  silinder(r: number, h: number, b: BahanAda | MeshStandardMaterial, x: number, z: number, o: { y?: number; r2?: number; rx?: number; rz?: number; langgar?: boolean } = {}): Mesh { const m = new Mesh(new CylinderGeometry(o.r2 ?? r, r, h, 20), typeof b === 'object' ? b : this.bahanOf(b, r * 6, h, 1.5)); m.position.set(x, (o.y ?? 0) + h / 2, z); m.rotation.set(o.rx ?? 0, 0, o.rz ?? 0); m.castShadow = m.receiveShadow = true; this.root.add(m); this.buang.push(m.geometry); if (o.langgar !== false && h > 0.35 && (o.y ?? 0) < 1.2) this.halang(m); return m; }
  bola(r: number, b: BahanAda, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1]): Mesh { const m = new Mesh(new SphereGeometry(r, 24, 16), this.bahanOf(b, r * 6, r * 3, 1.5)); m.position.set(x, y, z); m.scale.set(...s); m.castShadow = m.receiveShadow = true; this.root.add(m); this.buang.push(m.geometry); return m; }
  /** people cannot walk through this object */
  halang(o: Object3D, kecil = 0): Box { o.updateWorldMatrix(true, true); const b = new Box3().setFromObject(o), c: Box = { minX: b.min.x + kecil, maxX: b.max.x - kecil, minZ: b.min.z + kecil, maxZ: b.max.z - kecil }; this.colliders.push(c); return c; }
  dindingHalang(x0: number, z0: number, x1: number, z1: number): void { this.colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }); }

  /** a model from the asset library. langgar: true = its bounds, number = bounds shrunk by that much */
  prop(id: string, x: number, z: number, o: { ry?: number; y?: number; s?: number; cat?: number; langgar?: boolean | number; nama?: string } = {}): Group {
    const g = model(id, o.cat); g.position.set(x, o.y ?? 0, z); g.rotation.y = o.ry ?? 0; if (o.s) g.scale.setScalar(o.s); this.root.add(g); if (o.langgar !== false && (o.y ?? 0) < 1) this.halang(g, typeof o.langgar === 'number' ? o.langgar : 0.04); if (o.nama) this.titik.set(o.nama, g); return g;
  }
  /** many copies of one model: [x, z, ry, s, y] */
  ramaiProp(id: string, at: number[][], cat?: number, langgar = false): Group { const g = banyak(id, at.map(a => new Matrix4().makeRotationY(a[2] ?? 0).scale(new Vector3().setScalar(a[3] ?? 1)).setPosition(a[0], a[4] ?? 0, a[1])), cat); this.root.add(g); if (langgar) { const b = new Box3().setFromObject(model(id, cat)), r = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 * 0.85; for (const a of at) this.colliders.push({ minX: a[0] - r, maxX: a[0] + r, minZ: a[1] - r, maxZ: a[1] + r }); } return g; }
  /** a small hand-size thing lying somewhere */
  benda(id: string, x: number, y: number, z: number, o: { ry?: number; rx?: number; rz?: number; s?: number; nama?: string } = {}): Group { const g = barang(id); g.position.set(x, y, z); g.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0); if (o.s) g.scale.setScalar(o.s); this.root.add(g); if (o.nama) this.titik.set(o.nama, g); return g; }
  /** sign board on two posts, or flat on a wall when y > 1.9 */
  papan(t: string, sub: string, x: number, z: number, o: { w?: number; h?: number; y?: number; ry?: number; bg?: string; tiang?: boolean; map?: Texture } = {}): Group {
    const w = o.w ?? 3, h = o.h ?? w * 0.19, map = o.map ?? signTex(t, sub, o.bg), g = new Group(), y = o.y ?? 1.7, f = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 })); f.position.set(0, y, 0.032); g.add(f);
    const b = new Mesh(new BoxGeometry(w + 0.06, h + 0.06, 0.05), warna(0x3a3f38)); b.position.set(0, y, 0); b.castShadow = true; g.add(b); if (o.tiang !== false) for (const s of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.035, 0.035, y, 8), warna(0x6a6f72, 0.4, 0.6)); p.position.set(s * w * 0.42, y / 2, -0.03); p.castShadow = true; g.add(p); }
    g.position.set(x, 0, z); g.rotation.y = o.ry ?? 0; this.root.add(g); this.buang.push(f.geometry, f.material as MeshStandardMaterial, b.geometry); return g;
  }
  papanModel(g: Group, i: number, t: string, sub = '', bg?: string): void { tampalPapan(g, i, signTex(t, sub, bg)); }
  /** a picture on a wall or screen */
  gambar(map: Texture, w: number, h: number, x: number, y: number, z: number, ry = 0, glow = 0.1): Mesh { const m = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow, side: DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; this.root.add(m); this.buang.push(m.geometry, m.material as MeshStandardMaterial); return m; }

  /** a room seen from inside; the camera can stand outside because walls only show their inner face. sides: 0 north(-z) 1 east 2 south 3 west */
  bilik(w: number, d: number, o: BilikOpt = {}): void {
    const h = o.t ?? 2.9, x0 = o.x ?? 0, z0 = o.z ?? 0, ld = o.dinding ?? 'cat', cw = o.warna ?? 0xffffff; this.dalam = true; this.env = 0.5; this.langit = 0.45; this.bayang = 14; this.had = [x0 - w / 2, x0 + w / 2, z0 - d / 2, z0 + d / 2];
    this.lantai(o.lantai ?? 'jubin', w, d, { x: x0, z: z0, y: 0, m: o.jubin ?? 1.6, c: o.warnaLantai });
    const sisi: [number, number, number, number][] = [[w, x0, z0 - d / 2, 0], [d, x0 + w / 2, z0, -Math.PI / 2], [w, x0, z0 + d / 2, Math.PI], [d, x0 - w / 2, z0, Math.PI / 2]];
    sisi.forEach(([len, x, z, ry], s) => {
      const lub: Lubang[] = [...(o.pintu ?? []).filter(p => p.s === s && p.terbuka).map(p => ({ x: p.x, l: p.l ?? 1.2, y: 0, t: 2.2 })), ...(o.tingkap ?? []).filter(t => t.s === s).map(t => ({ x: t.x, l: t.l ?? 1.8, y: t.y ?? 1, t: t.t ?? 1.4 }))].sort((a, b) => a.x - b.x);
      const g = dindingGeo(len, h, lub), m = new Mesh(g, typeof ld === 'number' ? warna1(ld) : satuMuka(bahan(ld, 1, 1, 1, cw))); const grp = new Group(); grp.position.set(x, 0, z); grp.rotation.y = ry; m.receiveShadow = true; m.castShadow = true; grp.add(m); this.buang.push(g);
      const sk = dindingGeo(len, 0.1, lub.filter(l => l.y === 0).map(l => ({ ...l, t: 0.1 }))), kaki = new Mesh(sk, warna1(0x5a5248)); kaki.position.z = 0.012; grp.add(kaki); this.buang.push(sk); this.root.add(grp);
      for (const p of (o.pintu ?? []).filter(p => p.s === s)) { const pt = model('pintu_m'); pt.position.set(p.x, 0, 0.02); if (p.l) pt.scale.x = p.l / 1.2; grp.add(pt); }
      for (const t of (o.tingkap ?? []).filter(t => t.s === s)) { const tk = model('tingkap_m'); tk.position.set(t.x, (t.y ?? 1), 0); tk.scale.set((t.l ?? 1.8) / 1.8, (t.t ?? 1.4) / 1.4, 1); grp.add(tk); }
    });
    if (o.siling !== false) { const s = new Mesh(new PlaneGeometry(w, d).rotateX(Math.PI / 2), warna1(0xf2efe8)); s.position.set(x0, h, z0); s.castShadow = true; s.receiveShadow = true; this.root.add(s); this.buang.push(s.geometry); }
    const k = 0.3; this.dindingHalang(x0 - w / 2 - k, z0 - d / 2 - k, x0 + w / 2 + k, z0 - d / 2 + 0.02); this.dindingHalang(x0 - w / 2 - k, z0 + d / 2 - 0.02, x0 + w / 2 + k, z0 + d / 2 + k); this.dindingHalang(x0 - w / 2 - k, z0 - d / 2, x0 - w / 2 + 0.02, z0 + d / 2); this.dindingHalang(x0 + w / 2 - 0.02, z0 - d / 2, x0 + w / 2 + k, z0 + d / 2);
  }
  /** one lamp; the first five light the scene for real, all of them show a glowing shade when `rupa` */
  lampu(x: number, y: number, z: number, c = 0xffe2b0, i = 9, d = 9, rupa: 'siling' | 'kalimantang' | '' = 'kalimantang'): void {
    this.lampuList.push({ x, y, z, c, i, d }); if (rupa === 'kalimantang') { const m = new Mesh(new BoxGeometry(1.2, 0.05, 0.1), new MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: 2.2 })); m.position.set(x, y + 0.12, z); this.root.add(m); this.buang.push(m.geometry, m.material as MeshStandardMaterial); }
    if (rupa === 'siling') { const m = new Mesh(new SphereGeometry(0.14, 16, 10), new MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: 2 })); m.position.set(x, y + 0.1, z); this.root.add(m); this.buang.push(m.geometry, m.material as MeshStandardMaterial); }
  }
  /** road with lane marks along z (or x when ry) */
  jalan(w: number, l: number, o: { x?: number; z?: number; ry?: number; garis?: boolean; bahu?: boolean } = {}): void {
    const x = o.x ?? 0, z = o.z ?? 0, ry = o.ry ?? 0, g = new Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.root.add(g); const r = new Mesh(new PlaneGeometry(w, l).rotateX(-Math.PI / 2), bahan('asfalt', w, l, 3, 0xffffff, { wet: 0.7 })); r.position.y = 0.012; r.receiveShadow = true; g.add(r); this.buang.push(r.geometry);
    if (o.bahu !== false) for (const s of [-1, 1]) { const b = new Mesh(new PlaneGeometry(1.4, l).rotateX(-Math.PI / 2), bahan('tanah', 1.4, l, 2.2, 0xd8c8a8, { wet: 0.6 })); b.position.set(s * (w / 2 + 0.7), 0.006, 0); b.receiveShadow = true; g.add(b); this.buang.push(b.geometry); }
    if (o.garis !== false) { const p: BufferGeometry[] = []; for (let i = -l / 2 + 2; i < l / 2; i += 6) p.push(new PlaneGeometry(0.12, 3).rotateX(-Math.PI / 2).translate(0, 0.018, i)); for (const s of [-1, 1]) p.push(new PlaneGeometry(0.12, l).rotateX(-Math.PI / 2).translate(s * (w / 2 - 0.25), 0.018, 0)); const m = new Mesh(mergeGeometries(p)!, warna(0xe8e6dc, 0.7)); m.receiveShadow = true; g.add(m); this.buang.push(m.geometry); }
  }
  /** a sheet of water; keruh = muddy flood water */
  air(w: number, d: number, x = 0, z = 0, y = 0.05, keruh = false, arus = 0.02): Mesh {
    const nm = tekstur('air_n', [w / 5, d / 5]).clone(); nm.repeat.set(w / 5, d / 5); nm.needsUpdate = true; const m = new MeshStandardMaterial({ color: keruh ? 0x7a6040 : 0x2c4a3c, normalMap: nm, normalScale: new Vector2(0.5, 0.5), roughness: keruh ? 0.16 : 0.07, metalness: 0.05, transparent: true, opacity: keruh ? 0.93 : 0.82, envMapIntensity: 1.3 });
    const o = new Mesh(new PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.receiveShadow = true; this.root.add(o); this.buang.push(o.geometry, m, nm); this.gerak.push(dt => { nm.offset.y += arus * dt * 2; nm.offset.x += arus * dt * 0.6; }); return o;
  }
  pokok(list: [number, number, PokokId, number?][]): void { const l: PokokAt[] = list.map(([x, z, id, s]) => ({ x, z, id, s: s ?? 1 })); if (this.hutan) { l.push(...this.hutan.list); this.hutan.root.removeFromParent(); } this.hutan = new Hutan(this.root as unknown as Scene, l); for (const [x, z, id] of list) if (!['pisang', 'buluh'].includes(id)) this.colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 }); }
  /** scattered trees in a box, keeping clear where `kosong` says so */
  rimba(x0: number, x1: number, z0: number, z1: number, n: number, ids: PokokId[], kosong: (x: number, z: number) => boolean, benih = 7): void { let s = benih; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; const l: [number, number, PokokId, number][] = []; for (let i = 0; i < n * 6 && l.length < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (kosong(x, z) || l.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.2)) continue; l.push([x, z, ids[Math.floor(r() * ids.length)], 0.75 + r() * 0.55]); } this.pokok(l); }
  semak(boxes: number[][], padat = 26, saiz = 0.34, c = 0x9fc070): void { const m = semak(boxes, padat, saiz, c); this.root.add(m); this.buang.push(m.geometry); }
  /** natural undergrowth: round shrubs [x, z, width, height] and ferns [x, z, size] */
  belukar(at: number[][], pakis: number[][] = [], c = 0x7c9a58): void { if (at.length) this.semak(at.map(([x, z, w, h]) => [x, 0, z, w, h, w * 0.9, 1]), 15, 0.5, c); if (pakis.length) { const m = paku(pakis); this.root.add(m); this.buang.push(m.geometry); } }
  /** distant trees all around */
  ufuk(r = 150, h = 24, x = 0, z = 0, c = 0xffffff): void { const m = ufuk(r, h, c); m.position.set(x, 0, z); this.root.add(m); const mt = m.material as MeshStandardMaterial; this.buang.push(m.geometry, mt, mt.map!); }
  api(x: number, z: number, s = 1, y = 0.15): { api: Zarah; asap: Zarah; bara: Zarah } { const a = this.zar('api', x, y, z, s), b = this.zar('asap', x, y + s * 1.1, z, s), c = this.zar('bara', x, y, z, s); return { api: a, asap: b, bara: c }; }
  zar(id: ZarahId, x: number, y: number, z: number, s = 1, n?: number): Zarah { const q = new Zarah(this.root, id, x, y, z, s, n); this.zarah.push(q); return q; }
  /** strings of small flags between two points */
  bunting(x0: number, z0: number, x1: number, z1: number, y = 3.6, warnaB: number[] = [0xc8202c, 0xf2f0e8, 0x1c2f7a, 0xf2c21c]): void {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 0.42), g = new BufferGeometry().copy(new PlaneGeometry(0.26, 0.3)), ry = -Math.atan2(z1 - z0, x1 - x0), im = new InstancedMesh(g, new MeshStandardMaterial({ side: DoubleSide, roughness: 0.9 }), n), m = new Matrix4(); const c = warnaB.map(k => warna(k).color);
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; m.makeRotationY(ry).setPosition(x0 + (x1 - x0) * k, y - Math.sin(k * Math.PI) * L * 0.045, z0 + (z1 - z0) * k); im.setMatrixAt(i, m); im.setColorAt(i, c[i % c.length]); } im.castShadow = true; this.root.add(im); this.buang.push(g, im.material as MeshStandardMaterial);
  }
  /** flag pole with the national flag; `papar` picks another picture */
  tiang(x: number, z: number, h = 7, map: Texture = flagTex(), naik = 1): { set(k: number): void } {
    this.silinder(0.05, h, warna(0xe8e8e4, 0.35, 0.5), x, z, { langgar: false }); const geo = new PlaneGeometry(2.1, 1.05, 14, 1), m = new Mesh(geo, new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.85 })); m.castShadow = true; m.position.set(x + 1.08, 0, z); this.root.add(m); this.buang.push(geo, m.material as MeshStandardMaterial);
    const p = geo.attributes.position, ax = Array.from({ length: p.count }, (_, i) => p.getX(i) + 1.05); const set = (k: number) => { m.position.y = 1 + k * (h - 1.7); m.visible = k > 0.01; }; set(naik); this.gerak.push((_, t) => { for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(ax[i] * 2.6 - t * 4.4) * 0.09 * ax[i]); p.needsUpdate = true; }); return { set };
  }
  ramai(bina: (s: Soldier) => void, klip: Klip[], n: number, o?: PilihanBarisan): Barisan { const b = new Barisan(this.root, bina, klip, n, o); this.barisan.push(b); return b; }

  update(dt: number, t: number, cam: Vector3): void { this.hutan?.update(cam); for (const z of this.zarah) z.update(dt); for (const f of this.gerak) f(dt, t); for (const b of this.barisan) b.update(dt); }
  dispose(): void { this.root.removeFromParent(); for (const b of this.barisan) b.dispose(); for (const z of this.zarah) z.dispose(); for (const d of this.buang) d.dispose(); this.scene.remove(this.root); }
}
const satu = new Map<MeshStandardMaterial | number, MeshStandardMaterial>();
/** plain colour, front side only */
const warna1 = (c: number): MeshStandardMaterial => { let m = satu.get(c); if (!m) satu.set(c, m = new MeshStandardMaterial({ color: c, roughness: 0.92 })); return m; };
/** wall texture whose UVs are already in metres */
const satuMuka = (b: MeshStandardMaterial): MeshStandardMaterial => { let m = satu.get(b); if (!m) { m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; satu.set(b, m); } return m; };
/** wall len x h with holes, facing +z, UVs at a third per metre */
function dindingGeo(len: number, h: number, lub: Lubang[]): BufferGeometry {
  const P: BufferGeometry[] = [], add = (x0: number, x1: number, y0: number, y1: number) => { if (x1 - x0 < 0.005 || y1 - y0 < 0.005) return; const g = new PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3, p.getY(i) / 3); P.push(g); };
  let x = -len / 2; for (const l of lub) { add(x, l.x - l.l / 2, 0, h); add(l.x - l.l / 2, l.x + l.l / 2, 0, l.y); add(l.x - l.l / 2, l.x + l.l / 2, l.y + l.t, h); x = l.x + l.l / 2; } add(x, len / 2, 0, h); return mergeGeometries(P)!;
}
export { wet };
