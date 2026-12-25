import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Scene, CylinderGeometry, type BufferGeometry, type Matrix4 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { signTex } from './Textures';
import { kosong, type Box } from './Camp';
import { bahan, type BahanId } from './Bahan';
import { banyak, letak, model, papan } from './Models';
import { Trafik } from './Trafik';
import { Warga, type Tempat } from './Warga';
import { Soldier, SKINS } from '../player/Soldier';

// Public road south of the main gate, a small town (Pekan Seri Gajah) with a police station, community hall (flood relief
// centre), supply depot and shops, plus a police roadblock and some civilian traffic. All names are fictional.

export const TOWN = {
  roadEnd: 520,
  junction: 400,
  roadblock: { x: -2.5, z: 262 },
  depot: { x: 52, z: 424 },
  dewan: { x: -42, z: 424 },
  balai: { x: -42, z: 380 },
  mamak: { x: 44, z: 387 },
  kedai: { x: 23, z: 388.5 },
  petrol: { x: 72, z: 385 },
  mall: { x: 116, z: 389 },
  klinik: { x: -74, z: 388 },
  sekolah: { x: -106, z: 388 },
  bengkel: { x: 28.5, z: 388.5 },
  masjid: { x: -76, z: 412.5 },
  kuil: { x: -104, z: 414 },
  tokong: { x: -130, z: 414 },
  gereja: { x: -156, z: 414 },
  taman: { x: 98, z: 415 },
  rumah: { x: 122, z: 412.5 },
  kampung: { x: 15, z: 478 },
  hentian: { x: 8.5, z: 345 },
};
/** true when the point is on the public road / town (outside the camp fence) */
export const outsideCamp = (x: number, z: number) => z > 124.5;
/** speed limit at a point, km/h */
export function speedLimit(x: number, z: number): number {
  if (!outsideCamp(x, z)) return 30;
  if (z > 360 && z < 460 && Math.abs(x) < 90) return 50;
  return 80;
}

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);

/** a parked saloon car (Blender model) */
export function sedan(color: number, police = false): Group {
  const g = model('kereta', color);
  if (police) {
    const stripe = new Mesh(new BoxGeometry(1.76, 0.12, 2.6), std({ color: 0x1d3a8a, roughness: 0.4 })); stripe.position.set(0, 0.72, 0); g.add(stripe);
    for (const [x, c] of [[-0.26, 0x2244ff], [0.26, 0xff2222]] as const) { const b = new Mesh(new BoxGeometry(0.48, 0.1, 0.24), std({ color: c, emissive: c, emissiveIntensity: 1.6 })); b.position.set(x, 1.52, -0.2); g.add(b); }
  }
  return g;
}

export interface Civ { s: Soldier; x: number; z: number; h: number; kind: 'awam' | 'polis'; name: string; walk?: [number, number][]; leg: number }
export interface Town {
  civs: Civ[]; trafik: Trafik; warga: Warga; root: Group;
  update(dt: number, night: number, player: { x: number; z: number; r: number }, cam: { x: number; z: number }, wet: number, far: number): void;
  setVisible(v: boolean): void;
}

export function buildTown(scene: Scene, colliders: Box[]): Town {
  const root = new Group(); scene.add(root);
  const layer = (m: MeshStandardMaterial, k: number) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.polygonOffset = true; c.polygonOffsetFactor = -k; c.polygonOffsetUnits = -k; return c; };
  const pad = (id: BahanId, m: number, w: number, d: number, x: number, z: number, y = 0.012, wet = 0.5, tint = 0xffffff) => { const p = new Mesh(new PlaneGeometry(w, d), layer(bahan(id, w, d, m, tint, { wet }), 1 + y * 100)); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; root.add(p); kosong.push({ minX: x - w / 2 - 0.3, maxX: x + w / 2 + 0.3, minZ: z - d / 2 - 0.3, maxZ: z + d / 2 + 0.3 }); };
  const len = TOWN.roadEnd - 124, J = TOWN.junction;
  pad('asfalt', 4, 10.4, len, 0, 124 + len / 2, 0.02, 0.75); pad('asfalt', 4, 384, 9.6, 0, J, 0.022, 0.75);
  // paint: one merged mesh for every line on the road
  const cat: BufferGeometry[] = [], strip = (w: number, d: number, x: number, z: number) => { cat.push(new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, 0.036, z)); };
  for (let z = 128; z < TOWN.roadEnd; z += 8) if (Math.abs(z - J) > 14) strip(0.13, 3.6, 0, z);
  for (let x = -188; x < 188; x += 8) if (Math.abs(x) > 14) strip(3.6, 0.13, x, J);
  for (const s of [-4.75, 4.75]) { strip(0.13, J - 5 - 124, s, (124 + J - 5) / 2); strip(0.13, TOWN.roadEnd - J - 5, s, (TOWN.roadEnd + J + 5) / 2); for (const q of [-1, 1]) strip(184, 0.13, q * 98, J + s * 0.94); }
  for (const s of [-1, 1]) { strip(4.4, 0.35, s * 2.4, J - s * 6.6); strip(0.35, 4.2, -s * 7, J - s * 2.3); for (let i = 0; i < 9; i++) { strip(0.5, 2.6, -4.2 + i * 1.05, J + s * 9.4); strip(2.6, 0.5, s * 10.4, J - 4 + i); } }
  const paint = new Mesh(mergeGeometries(cat)!, std({ color: 0xe9e9e2, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); paint.receiveShadow = true; root.add(paint);
  // pavements with kerbs, and the open storm drain on the far side of them
  const kaki: BufferGeometry[] = [], lk: BufferGeometry[] = [];
  for (const s of [-1, 1]) for (const [a, b] of [[7, 60], [84, 186]] as const) { const w = b - a, x = (a + b) / 2; for (const q of [-1, 1]) { pad('paver', 1.2, w, 2.4, q * x, J + s * 6.4, 0.06, 0.4); kaki.push(new BoxGeometry(w, 0.12, 0.16).translate(q * x, 0.05, J + s * 5.15)); lk.push(new PlaneGeometry(w, 0.5).rotateX(-Math.PI / 2).translate(q * x, 0.045, J + s * 7.9)); } }
  root.add(new Mesh(mergeGeometries(kaki)!, bahan('simen', 40, 0.2, 1)), new Mesh(mergeGeometries(lk)!, std({ color: 0x2c2d28, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -5 })));

  // ---- buildings
  const wall = (x0: number, x1: number, z0: number, z1: number) => { colliders.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) }); };
  /** face 1 = front to +z, -1 = front to -z; the collider leaves `depan` metres of verandah open in front */
  const put = (id: string, x: number, z: number, w: number, d: number, face: 1 | -1, names: [string, string, string][] = [], depan = 0, solid = true, paintC?: number): Group => {
    const g = model(id, paintC); g.position.set(x, 0, z); if (face < 0) g.rotation.y = Math.PI; root.add(g); names.forEach(([t, sub, c], i) => papan(g, i, signTex(t, sub, c), 0.25));
    if (solid) wall(x - w / 2, x + w / 2, face > 0 ? z - d / 2 : z - d / 2 + depan, face > 0 ? z + d / 2 - depan : z + d / 2); kosong.push({ minX: x - w / 2 - 1, maxX: x + w / 2 + 1, minZ: z - d / 2 - 1, maxZ: z + d / 2 + 1 }); return g;
  };
  pad('simen', 2.5, 54, 9, 36, J - 12, 0.03); pad('asfalt', 4, 28, 26, 72, J - 21, 0.03); pad('asfalt', 4, 50, 8, 116, J - 11.5, 0.03); pad('simen', 2.5, 92, 7, -74, J - 11, 0.03); pad('simen', 2.5, 120, 9, -96, J + 12, 0.03); pad('simen', 2.5, 60, 8, 32, J + 11.5, 0.03);
  put('kedai', 23, J - 18.5, 18, 13, 1, [['KEDAI RUNCIT AH SENG', 'Barang dapur · Surat khabar', '#8a1f1f'], ['BENGKEL MOTOR JAYA', 'Servis · Tayar · Minyak hitam', '#1c3a6a'], ['KEDAI GUNTING RAMBUT', 'Potongan askar RM8', '#1f5a3a']], 2.6);
  { const g = put('mamak', 44, J - 18.5, 14, 13, 1, [['RESTORAN MAMAK SERI GAJAH', 'Roti canai · Teh tarik · 24 jam', '#1f6a3a'], ['MENU', 'Roti canai 1.50 · Mi goreng 7 · Teh tarik 2', '#26323a'], ['BOLA SEPAK', 'Malaysia 2 - 1', '#0f3a2a']], 0, false); void g; wall(37, 51, J - 25, J - 22.4); }
  put('petrol', 72, J - 22, 24, 20, 1, [['MINYAK SEJAHTERA', 'RON95 RM2.05', '#0a5a4a']], 0, false); wall(60, 84, J - 32, J - 26);
  put('mall', 116, J - 26, 44, 22, 1, [['PLAZA GAJAH', 'Pasar raya · Panggung · Fesyen', '#5a1f4a']]);
  put('awam', -42, J - 18, 22, 9, 1, [['BALAI POLIS SERI GAJAH', 'Tegas · Adil · Berhemah', '#1d3a8a']]); put('awam', -74, J - 18, 22, 9, 1, [['KLINIK KESIHATAN', 'Buka 8.00 pagi - 5.00 petang', '#0f6a6a']]); put('awam', -106, J - 18, 22, 9, 1, [['SK SERI GAJAH', 'Ilmu penyuluh hidup', '#7a2b22']]);
  put('awam', -42, J + 22, 22, 9, -1, [['DEWAN ORANG RAMAI', 'Pusat Pemindahan Sementara', '#7a2b22']]); put('hangar', 52, J + 27, 24, 20, -1, [['DEPOT BEKALAN DAERAH', 'Terima bekalan 0800-1800', '#3a3f44']]);
  put('masjid', -76, J + 26, 15, 18, -1, [], 3); put('kuil', -104, J + 22, 9, 9, -1); put('tokong', -130, J + 22, 11, 9, -1); put('gereja', -156, J + 24, 10, 15, -1);
  [98, 112, 126, 140, 154, 168].forEach((x, i) => { put('teres', x, J + 20, 14, 16, -1, [[String(i * 2 + 1), 'Jln Melati', '#2a2f33'], [String(i * 2 + 2), 'Jln Melati', '#2a2f33']], 5.5); });
  put('flat', 160, J - 24, 30, 9, 1); pad('asfalt', 4, 34, 10, 160, J - 13, 0.03);
  for (const [x, z, f] of [[17, 462, -1], [31, 470, -1], [17, 492, -1], [32, 500, -1], [-18, 452, 1], [-33, 462, 1], [-19, 484, 1], [-35, 496, 1]] as const) { const g = model('kampung'); g.position.set(x, 0, z); g.rotation.y = x > 0 ? -Math.PI / 2 : Math.PI / 2; root.add(g); void f; wall(x - 4, x + 4, z - 4.7, z + 4.7); pad('tanah', 3, 12, 13, x, z, 0.014, 0.6); }
  for (const s of [-1, 1]) for (const [a, b] of [[448, 504]] as const) pad('tanah', 3, 3.5, b - a, s * 10, (a + b) / 2, 0.013, 0.7);

  // ---- street furniture
  const at: Record<string, Matrix4[]> = {}, stand = (id: string, x: number, z: number, ry = 0, s = 1) => { (at[id] ??= []).push(letak(x, z, ry, s)); };
  for (let z = 146; z < TOWN.roadEnd; z += 36) if (Math.abs(z - J) > 14) stand('lampu_jalan', 6.4, z, 0);
  for (const s of [-1, 1]) for (let x = 24; x < 186; x += 32) stand('lampu_jalan', s * x, J - 7.6, -Math.PI / 2);
  for (let z = 134; z < TOWN.roadEnd; z += 34) stand('tiang_letrik', -8.6, z, Math.PI / 2);
  for (const [x, z, r] of [[8.6, 345, -Math.PI / 2], [-8.6, 352, Math.PI / 2]] as const) { const g = model('hentian'); g.position.set(x, 0, z); g.rotation.y = r; root.add(g); papan(g, 0, signTex('HENTIAN BAS', 'Pekan Seri Gajah', '#1d3a8a')); }
  for (const [x, z] of [[14, J - 9], [33, J - 9], [-30, J - 9], [-62, J - 9], [-92, J + 9]] as const) stand('bangku', x, z, z < J ? 0 : Math.PI);
  for (let i = 0; i < 9; i++) stand('kon', -0.3 + Math.sin(i) * 0.2, TOWN.roadblock.z - 14 + i * 3.4);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) if (!(i === 1 && k === 0)) stand('kerusi', 39.4 + i * 4.6 + Math.sin(c * 1.571) * 0.85, J - 17 + k * 3.4 + Math.cos(c * 1.571) * 0.85, c * 1.571 + Math.PI);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if (!(i === 1 && k === 0)) { stand('meja_mamak', 39.4 + i * 4.6, J - 17 + k * 3.4); wall(39.05 + i * 4.6, 39.75 + i * 4.6, J - 17.35 + k * 3.4, J - 16.65 + k * 3.4); }
  for (let i = 0; i < 6; i++) { stand(i % 2 ? 'kapcai' : 'skuter', 30.5 + i * 0.95, J - 10.4, Math.PI); }
  for (const id of Object.keys(at)) root.add(banyak(id, at[id], undefined, id !== 'kon'));
  [[104, 0xb8bcc2], [110, 0x8e1b1b], [118, 0xeeeeee], [126, 0x1d2a44], [150, 0x5a6a4a], [166, 0xc7a13a], [-50, 0xeeeeee], [-80, 0x2f6a8a]].forEach(([x, c]) => { const g = sedan(c); g.position.set(x, 0, J - 11.2); g.rotation.y = x % 4 ? 0 : Math.PI; root.add(g); wall(x - 0.95, x + 0.95, J - 13.3, J - 9.1); });
  // flood relief tents by the hall, supply boxes at the depot
  for (const x of [-56, -28]) { const g = model('khemah'); g.position.set(x, 0, J + 14); root.add(g); }
  for (let i = 0; i < 6; i++) { const g = model('kotak'); g.position.set(-36 + (i % 3) * 0.75, Math.floor(i / 3) * 0.45, J + 13.5); root.add(g); }
  // signs
  const pole = std({ color: 0x8a8d8f, metalness: 0.7, roughness: 0.4 }), faceSign = (w: number, h: number, t: string, sub: string, c: string, x: number, y: number, z: number, ry: number) => {
    const g = new Group(), m = new Mesh(new BoxGeometry(w, h, 0.05), [pole, pole, pole, pole, std({ map: signTex(t, sub, c), roughness: 0.5, emissive: 0xffffff, emissiveMap: signTex(t, sub, c), emissiveIntensity: 0.12 }), pole]); m.position.y = y; g.add(m);
    for (const s of w > 2 ? [-w * 0.38, w * 0.38] : [0]) { const p = new Mesh(new CylinderGeometry(0.05, 0.05, y + h / 2, 8), pole); p.position.set(s, (y + h / 2) / 2, -0.06); p.castShadow = true; g.add(p); } g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); };
  const limitSign = (x: number, z: number, n: number, rot = 0) => { const t = signTex(String(n), '', '#ffffff'); const red = std({ color: 0xc41414, roughness: 0.5 }), g = new Group(), r = new Mesh(new CylinderGeometry(0.42, 0.42, 0.04, 28).rotateX(Math.PI / 2), red), d = new Mesh(new PlaneGeometry(0.52, 0.3), new MeshBasicMaterial({ map: t })), p = new Mesh(new CylinderGeometry(0.035, 0.035, 2.6, 8), pole); r.position.y = d.position.y = 2.3; d.position.z = 0.03; p.position.set(0, 1.3, -0.05); g.add(r, d, p); g.position.set(x, 0, z); g.rotation.y = rot; root.add(g); };
  limitSign(6.6, 112, 30, 0); limitSign(6.6, 134, 80, Math.PI); limitSign(6.6, 352, 50, Math.PI); limitSign(-6.6, 470, 50);
  faceSign(5.4, 1.5, 'PEKAN SERI GAJAH', 'Selamat datang · Welcome', '#1d5a2e', 8.6, 3, 330, Math.PI); faceSign(5.4, 1.5, 'KEM BUKIT GAJAH', 'Kawasan larangan · 1 km', '#7a1f1f', -8.6, 3, 372, 0); faceSign(4, 1.1, 'KG. SERI GAJAH', 'Kampung angkat tentera', '#5a3a1a', 8.4, 2.4, 446, Math.PI); faceSign(4, 1.1, 'TAMAN MELATI', 'Jalan Melati 1 - 6', '#1f4a6a', 88, 2.4, J + 9, Math.PI);

  // police roadblock
  const rb = TOWN.roadblock; faceSign(4.2, 1.1, 'SEKATAN JALAN RAYA', 'Polis · Perlahan', '#1d3a8a', -7.2, 1.6, rb.z - 22, Math.PI);
  const pcar = sedan(0xf2f2f2, true); pcar.position.set(-7.5, 0, rb.z + 4); root.add(pcar); wall(-8.4, -6.6, rb.z + 1.8, rb.z + 6.2);
  const lights: PointLight[] = [], kuat: number[] = []; for (const [x, z] of [[4, 200], [4, 262], [4, 330], [0, J], [30, J - 9], [44, J - 17], [72, J - 18], [-42, J - 10], [116, J - 11]] as const) { const l = new PointLight(0xffd9a0, 0, 30, 1.5); l.position.set(x, x === 44 ? 3 : 6, z); root.add(l); lights.push(l); kuat.push(x === 44 ? 13 : 42); }

  // named people who stay put, and police officers
  const civs: Civ[] = [];
  const add = (kind: Civ['kind'], name: string, x: number, z: number, h: number, shirt: number, pants: number, skin: number, look: number, walk?: [number, number][], dress?: (s: Soldier) => void) => {
    const s = new Soldier(root as unknown as Scene, SKINS[skin], 0x1c2a4a); s.setLook(look); s.setCivvies(shirt, pants, kind === 'polis'); dress?.(s);
    s.place(x, z, h); s.pose = kind === 'polis' ? 'senang' : 'bebas'; civs.push({ s, x, z, h, kind, name, walk, leg: 0 });
  };
  add('polis', 'Sarjan Polis Faizal', rb.x - 3.2, rb.z, Math.PI / 2, 0x1c2a4a, 0x1c2a4a, 1, 2);
  add('polis', 'Konstabel Mei Ling', rb.x - 3.2, rb.z - 5, Math.PI / 2, 0x1c2a4a, 0x1c2a4a, 0, 5);
  add('polis', 'Inspektor Ravi', -39, J - 9.5, 0, 0x1c2a4a, 0x1c2a4a, 2, 7);
  add('awam', 'Pak Long Hamid (Ketua Kampung)', -38, J + 11.5, Math.PI, 0xf2f2f2, 0x3a3a3a, 1, 9, undefined, s => s.setMelayu(0x2a5a4a, false));
  add('awam', 'Mak Cik Rosnah', -44, J + 11, Math.PI, 0xa83a6a, 0x2a2a6a, 1, 4, undefined, s => s.setWoman(0xa83a6a, 0x2a2a6a, 0xe8d8c8));
  add('awam', 'Encik Tan (pemilik kedai)', 18.5, J - 10.8, 0, 0x3a7ab8, 0x2a2a2a, 0, 1);
  add('awam', 'Encik Kumar (mekanik)', 23, J - 10.8, 0, 0x2a3a5a, 0x22262e, 2, 8);
  add('awam', 'Abang Rahim (mamak)', 45, J - 21.4, 0, 0xf4f4ee, 0x2a2a2a, 1, 6);
  add('awam', 'Adik Aiman', 34, J - 9, 0.3, 0xf0c020, 0x1a3a7a, 1, 3, [[28, J - 8.6], [36, J - 8.6]], s => s.setKid(0.66));
  add('awam', 'Encik Muthu', 58, J - 8, -0.4, 0x7a3a2a, 0x3a3a3a, 2, 10, [[56, J - 6.4], [90, J - 6.4]]);
  add('awam', 'Cik Farah', -30, J - 7, 0, 0x5aa85a, 0x2a2a2a, 1, 11, [[-30, J - 6.4], [-12, J - 6.4]], s => s.setWanitaKasual(0x5aa85a, 0x2a2a3a, 0xd8b0a0));

  const warga = new Warga(root as unknown as Scene), T = warga.tempat, P = (x: number, z: number, h: number, o: Partial<Tempat> = {}) => { T.push({ x, z, h, dari: 420, hingga: 1320, ...o }); };
  // mamak: seated customers and people chatting; shops, bus stop, walkers on the pavements
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) if (!(i === 1 && k === 0)) for (const c of [0, 2]) P(39.4 + i * 4.6 + Math.sin(c * 1.571) * 0.8, J - 17 + k * 3.4 + Math.cos(c * 1.571) * 0.8, c * 1.571 + Math.PI, { g: (i + c) % 2 ? 'makan' : 'minum', dari: 390, hingga: 1440, teduh: true });
  for (const s of [-1, 1]) for (const [a, b] of [[14, 58], [86, 180]] as const) for (const q of [-1, 1]) for (let i = 0; i < 2; i++) { const z = J + q * (6 + i * 0.8); P(s * (i ? a : b), z, 0, { laluan: i ? [[s * b, z], [s * a, z]] : [[s * a, z], [s * b, z]], hingga: 1290 }); }
  P(19.5, J - 9.4, Math.PI, { g: 'cakap' }); P(27, J - 11, 0.6, { g: 'baiki', dari: 540, hingga: 1110 }); P(32.6, J - 10.6, -0.5, { g: 'telefon' }); P(51.5, J - 11, 2, { g: 'cakap' }); P(52.6, J - 11.6, 5, { g: 'cakap' });
  P(70, J - 20.5, 1.5, { g: 'pam', teduh: true }); P(77, J - 20.5, -1.5, { g: 'pam', teduh: true }); P(8, 344, -1.57, { g: 'telefon', teduh: true }); P(8, 346.4, -1.57, { baju: 'sekolah', teduh: true, dari: 700, hingga: 860 }); P(-8, 351, 1.57, { g: 'biasa', teduh: true });
  P(108, J - 9, 0, { g: 'cakap' }); P(109.2, J - 8.6, -2, { g: 'cakap' }); P(115, J - 13.6, 0, { g: 'telefon' }); P(121, J - 13.8, 0.5, { g: 'gambar' }); P(-74, J - 12.6, Math.PI, { g: 'cakap', dari: 480, hingga: 1020 }); P(-73, J - 13.6, 0, { g: 'cakap', baju: 'wanita', dari: 480, hingga: 1020 });
  for (let i = 0; i < 6; i++) P(-112 + i * 2.3, J - 10.5 - (i % 2), i * 1.1, { baju: 'sekolah', g: i % 3 ? 'biasa' : 'cakap', dari: i < 3 ? 410 : 760, hingga: i < 3 ? 460 : 850, hari: w => w < 6 });
  for (let i = 0; i < 5; i++) { P(-80 + i * 2, J + 14.5, 0, { baju: i % 2 ? 'melayu' : 'wanita', g: i % 2 ? 'salam' : 'cakap', dari: 770, hingga: 860, hari: w => w === 5 }); P(-80 + i * 2, J + 14.5, 0, { baju: 'melayu', dari: 1160, hingga: 1280, g: 'cakap' }); }
  [98, 112, 126, 140, 154].forEach((x, i) => { P(x - 4, J + 12.6, Math.PI, { g: (['sapu', 'cakap', 'baiki', 'senam', 'telefon'] as const)[i], baju: i % 2 ? 'awam' : 'wanita', dari: 430, hingga: 1140 }); P(x + 3, J + 10.4, 0, { baju: 'budak', dari: 990, hingga: 1140, laluan: [[x + 3, J + 10], [x - 5, J + 10.6]], lari: true }); });
  for (const [x, z] of [[11, 462], [11, 492], [-12, 452], [-13, 484]] as const) { P(x, z + 5, x > 0 ? -1.5 : 1.5, { g: 'sapu', baju: 'wanita', dari: 420, hingga: 620 }); P(x, z + 2, x > 0 ? -1.2 : 1.2, { g: 'cakap', baju: 'melayu', dari: 980, hingga: 1200 }); P(x, z, 0, { baju: 'budak', laluan: [[x, z + 8], [x, z - 8]], lari: true, dari: 960, hingga: 1150 }); }
  const trafik = new Trafik(root as unknown as Scene, J);

  return {
    civs, trafik, warga, root,
    update(dt, night, player, cam, wet, far) {
      lights.forEach((l, i) => { l.intensity = night * kuat[i]; });
      const near = cam.z > 60; root.visible = cam.z > -60 && cam.x < 300; if (!root.visible) return;
      const orang = civs.filter(v => Math.abs(v.s.pos.x) < 5.4 || Math.abs(v.s.pos.z - J) < 5).map(v => ({ x: v.s.pos.x, z: v.s.pos.z, r: 0.5 })); orang.push(player);
      trafik.update(dt, cam, orang, rb.z, wet, far);
      for (const v of civs) {
        const d = Math.hypot(v.s.pos.x - cam.x, v.s.pos.z - cam.z); v.s.root.visible = near && d < 110; if (!v.s.root.visible) continue;
        if (v.walk) { const [tx, tz] = v.walk[v.leg], dx = tx - v.s.pos.x, dz = tz - v.s.pos.z, q = Math.hypot(dx, dz); if (q < 0.6) v.leg = (v.leg + 1) % v.walk.length; v.s.move(dt, dx / (q || 1) * 0.7, dz / (q || 1) * 0.7, false, null); }
        v.s.sync(dt);
      }
    },
    setVisible(v) { root.visible = v; },
  };
}
