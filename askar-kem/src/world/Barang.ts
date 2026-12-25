// Small things people hold or that lie about in a scene: cups, tools, torches, flags, balls. Built from simple solids, metres.
import { BoxGeometry, BufferGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector2, type Object3D, type Texture } from 'three';
import { flagTex } from './Textures';
import { model } from './Models';

const mats = new Map<string, MeshStandardMaterial>();
/** a shared plain material */
export function warna(c: number, rough = 0.7, metal = 0, glow = 0): MeshStandardMaterial {
  const k = [c, rough, metal, glow].join(); let m = mats.get(k); if (!m) mats.set(k, m = new MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, side: DoubleSide, emissive: glow ? c : 0, emissiveIntensity: glow })); return m;
}
const put = (g: Object3D, geo: BufferGeometry, m: MeshStandardMaterial, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): Mesh => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d), cyl = (a: number, b: number, h: number, n = 14, open = false) => new CylinderGeometry(a, b, h, n, 1, open), bola = (r: number, n = 14) => new SphereGeometry(r, n, Math.max(8, n - 4));
const besi = () => warna(0x9aa0a4, 0.35, 0.8), hitam = () => warna(0x17181a, 0.5, 0.1), kayu = () => warna(0x8a5f38, 0.8), putih = () => warna(0xf1efe8, 0.5), hijau = () => warna(0x3b4a2a, 0.8), kuning = () => warna(0xe8b41c, 0.5);
const pingkuk = (r: number, h: number) => new LatheGeometry([[0, 0], [r * 0.55, 0], [r * 0.6, h * 0.08], [r * 0.9, h * 0.55], [r, h], [r * 0.95, h * 0.98], [r * 0.82, h * 0.5], [0, h * 0.14]].map(p => new Vector2(p[0], p[1])), 20);

const B: Record<string, (g: Group) => void> = {
  cawan: g => { put(g, cyl(0.036, 0.028, 0.08), putih(), 0, 0.02); put(g, new TorusGeometry(0.024, 0.006, 6, 14), putih(), 0.045, 0.02); put(g, cyl(0.032, 0.032, 0.004), warna(0x7a4a22, 0.2), 0, 0.052); },
  gelas: g => { put(g, cyl(0.036, 0.028, 0.11), new MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.05 }), 0, 0.03); put(g, cyl(0.032, 0.026, 0.08), warna(0xc98a4a, 0.2), 0, 0.02); },
  botol: g => { put(g, cyl(0.034, 0.034, 0.19), new MeshStandardMaterial({ color: 0xa8d8f0, transparent: true, opacity: 0.55, roughness: 0.1 })); put(g, cyl(0.014, 0.03, 0.05), putih(), 0, 0.115); put(g, cyl(0.016, 0.016, 0.02), warna(0x2a6ac0), 0, 0.15); },
  telefon: g => { put(g, box(0.074, 0.15, 0.009), hitam()); put(g, new PlaneGeometry(0.066, 0.138), warna(0x6fb6e8, 0.3, 0, 0.7), 0, 0, 0.0052); },
  radio_tangan: g => { put(g, box(0.062, 0.15, 0.034), hitam()); put(g, cyl(0.006, 0.008, 0.17, 8), hitam(), 0.02, 0.155); put(g, box(0.04, 0.03, 0.002), warna(0x8ad06a, 0.4, 0, 0.6), 0, 0.045, 0.018); },
  papan_klip: g => { put(g, box(0.23, 0.31, 0.007), warna(0x7a5230)); put(g, box(0.21, 0.27, 0.002), putih(), 0, -0.01, 0.005); put(g, box(0.09, 0.025, 0.014), besi(), 0, 0.14, 0.006); for (let i = 0; i < 7; i++) put(g, box(0.15, 0.004, 0.001), warna(0x55585c), -0.01, 0.08 - i * 0.03, 0.0065); },
  spana: g => { put(g, box(0.024, 0.2, 0.009), besi()); put(g, new TorusGeometry(0.02, 0.009, 6, 14, 4.6), besi(), 0, 0.12, 0, 0, 0, -0.75); },
  tukul: g => { put(g, cyl(0.012, 0.014, 0.3, 8), kayu()); put(g, box(0.1, 0.034, 0.034), besi(), 0, 0.16); },
  penyapu: g => { put(g, cyl(0.012, 0.012, 1.25, 8), kayu(), 0, -0.3); put(g, cyl(0.03, 0.1, 0.28, 12), warna(0xc9a24a, 0.95), 0, -1.02); },
  mop: g => { put(g, cyl(0.012, 0.012, 1.3, 8), warna(0x3a6ab0), 0, -0.3); put(g, cyl(0.04, 0.13, 0.16, 12), warna(0xe5e2da, 0.98), 0, -1.0); },
  buku: g => { put(g, box(0.16, 0.22, 0.026), warna(0x2f4a6a)); put(g, box(0.15, 0.21, 0.02), putih(), 0.006); },
  mikrofon: g => { put(g, cyl(0.014, 0.018, 0.16, 10), hitam()); put(g, bola(0.028), warna(0x55585c, 0.4, 0.6), 0, 0.1); },
  teropong: g => { for (const x of [-0.035, 0.035]) { put(g, cyl(0.026, 0.022, 0.13, 12), hitam(), x, 0, 0, Math.PI / 2); put(g, cyl(0.024, 0.024, 0.004, 12), warna(0x6a3a7a, 0.1, 0.4), x, 0, 0.066, Math.PI / 2); } put(g, box(0.03, 0.02, 0.05), hitam()); },
  pengesan: g => { put(g, cyl(0.012, 0.012, 1.25, 8), hitam(), 0, -0.28, 0.32, 0.72); put(g, cyl(0.13, 0.13, 0.024, 24), warna(0x2a2c2e), 0, -0.82, 0.79); put(g, box(0.07, 0.07, 0.13), hijau(), 0, 0.14, -0.05); },
  peta: g => { const m = new MeshStandardMaterial({ color: 0xdfe5c4, roughness: 0.9, side: DoubleSide }); put(g, box(0.42, 0.3, 0.003), m); for (let i = 0; i < 5; i++) { put(g, new TorusGeometry(0.03 + i * 0.022, 0.0016, 4, 26), warna(0x9a6a3a), -0.06, 0.02, 0.003); } put(g, box(0.36, 0.006, 0.002), warna(0x3a7ac0), 0, -0.07, 0.003, 0, 0, 0.2); put(g, box(0.006, 0.26, 0.002), warna(0xc03a2a), 0.12, 0, 0.003); },
  kompas: g => { put(g, cyl(0.034, 0.034, 0.014, 22), hijau()); put(g, cyl(0.029, 0.029, 0.003, 22), putih(), 0, 0.008); put(g, box(0.004, 0.003, 0.046), warna(0xd0281c), 0, 0.011); },
  bola: g => { put(g, bola(0.11, 20), putih()); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y); put(g, bola(0.032, 8), hitam(), Math.cos(a) * r * 0.086, y * 0.086, Math.sin(a) * r * 0.086); } },
  bola_keranjang: g => { put(g, bola(0.12, 20), warna(0xc8641e, 0.8)); for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) put(g, new TorusGeometry(0.1205, 0.0025, 4, 30), hitam(), 0, 0, 0, x, y); },
  bola_tampar: g => { put(g, bola(0.105, 20), warna(0xf2e25a, 0.7)); for (const x of [0, 1.05, 2.1]) put(g, new TorusGeometry(0.1055, 0.006, 4, 26), warna(0x2a5ab0), 0, 0, 0, 0, x); },
  bola_takraw: g => { for (let i = 0; i < 9; i++) put(g, new TorusGeometry(0.066, 0.007, 5, 22), warna(0xc8963e, 0.8), 0, 0, 0, i * 0.7, i * 1.1); put(g, bola(0.058, 10), warna(0x6a4a20, 0.95)); },
  bulu: g => { put(g, bola(0.013, 8), putih(), 0, -0.03); put(g, new ConeGeometry(0.03, 0.06, 12, 1, true), putih(), 0, 0.005, 0, Math.PI); },
  raket: g => { put(g, cyl(0.007, 0.012, 0.36, 8), warna(0x1d3a7a)); const h = put(g, new TorusGeometry(0.1, 0.006, 6, 26), warna(0xd0281c), 0, 0.31); h.scale.y = 1.25; for (let i = -4; i <= 4; i++) { put(g, box(0.001, 0.22, 0.001), putih(), i * 0.02, 0.31); put(g, box(0.18, 0.001, 0.001), putih(), 0, 0.31 + i * 0.025); } },
  payung: g => { put(g, cyl(0.008, 0.008, 0.95, 8), besi(), 0, 0.3); put(g, new ConeGeometry(0.62, 0.26, 10, 1, true), warna(0x274a7a, 0.6), 0, 0.82); put(g, new TorusGeometry(0.03, 0.007, 6, 12, Math.PI), hitam(), 0.03, -0.18, 0, Math.PI); },
  hadiah: g => { put(g, box(0.22, 0.16, 0.18), warna(0xb02a4a, 0.4)); put(g, box(0.226, 0.166, 0.03), warna(0xe8c547, 0.35)); put(g, box(0.03, 0.166, 0.186), warna(0xe8c547, 0.35)); for (const s of [-1, 1]) put(g, new TorusGeometry(0.03, 0.009, 6, 14), warna(0xe8c547, 0.35), s * 0.03, 0.1, 0, 0, s * 0.6); },
  bunga: g => { for (let i = 0; i < 7; i++) { const a = i * 0.9, r = i ? 0.045 : 0; put(g, cyl(0.004, 0.004, 0.24, 5), warna(0x3f7a34), Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5); put(g, bola(0.026, 10), warna(i % 2 ? 0xc22038 : 0xe05a78, 0.6), Math.cos(a) * r, 0.13 + (i % 3) * 0.015, Math.sin(a) * r); } put(g, new ConeGeometry(0.07, 0.2, 14, 1, true), warna(0xf3ead8, 0.6), 0, 0, 0, Math.PI); },
  cincin: g => { put(g, box(0.06, 0.03, 0.06), warna(0x2a1840, 0.6)); put(g, box(0.06, 0.06, 0.008), warna(0x2a1840, 0.6), 0, 0.045, -0.028, -0.3); put(g, new TorusGeometry(0.012, 0.0022, 8, 20), warna(0xf0c860, 0.15, 1), 0, 0.026); put(g, bola(0.005, 8), warna(0xffffff, 0.02, 0.2, 0.4), 0, 0.039); },
  medik: g => { put(g, box(0.3, 0.2, 0.13), warna(0xb0241c, 0.6)); put(g, box(0.09, 0.03, 0.004), putih(), 0, 0, 0.067); put(g, box(0.03, 0.09, 0.004), putih(), 0, 0, 0.067); put(g, new TorusGeometry(0.045, 0.008, 6, 14, Math.PI), hitam(), 0, 0.1); },
  stetoskop: g => { put(g, new TorusGeometry(0.075, 0.005, 6, 24, 4.4), hitam(), 0, 0, 0, 0, 0, 2.5); put(g, cyl(0.018, 0.018, 0.01, 14), besi(), 0, -0.13); put(g, cyl(0.004, 0.004, 0.08, 6), hitam(), 0, -0.09); },
  bendera: g => { put(g, cyl(0.006, 0.006, 0.5, 6), putih(), 0, 0.1); const m = new MeshStandardMaterial({ map: flagTex(), side: DoubleSide, roughness: 0.8 }); put(g, new PlaneGeometry(0.32, 0.18, 8, 1), m, 0.165, 0.26); },
  baton: g => { put(g, cyl(0.02, 0.02, 0.15, 10), hitam(), 0, -0.05); put(g, cyl(0.022, 0.02, 0.32, 12), warna(0xff5a2a, 0.4, 0, 0.9), 0, 0.18); },
  suluh: g => { put(g, cyl(0.02, 0.018, 0.16, 12), hitam(), 0, 0, 0, Math.PI / 2); put(g, cyl(0.032, 0.022, 0.05, 14), hitam(), 0, 0, 0.1, Math.PI / 2); put(g, cyl(0.028, 0.028, 0.004, 14), warna(0xfff3c8, 0.2, 0, 2.5), 0, 0, 0.126, Math.PI / 2); },
  kamera: g => { put(g, box(0.14, 0.095, 0.06), hitam()); put(g, cyl(0.036, 0.04, 0.09, 18), hitam(), 0, 0, 0.07, Math.PI / 2); put(g, cyl(0.032, 0.032, 0.004, 18), warna(0x3a3f7a, 0.05, 0.5), 0, 0, 0.116, Math.PI / 2); put(g, box(0.05, 0.03, 0.04), hitam(), 0, 0.06); },
  hos: g => { put(g, cyl(0.03, 0.045, 0.34, 14), warna(0xc8341e, 0.4), 0, 0, 0.1, Math.PI / 2); put(g, cyl(0.022, 0.03, 0.1, 14), besi(), 0, 0, 0.31, Math.PI / 2); put(g, box(0.03, 0.11, 0.03), hitam(), 0, -0.07, 0.06); },
  dayung: g => { put(g, cyl(0.016, 0.016, 1.35, 8), kayu(), 0, 0.2); put(g, box(0.17, 0.42, 0.018), kuning(), 0, -0.62); },
  tali: g => { for (let i = 0; i < 5; i++) put(g, new TorusGeometry(0.1 + (i % 2) * 0.012, 0.011, 6, 24), warna(0xd8c48a, 0.95), 0, i * 0.016 - 0.03, 0, Math.PI / 2 + 0.06 * (i % 3)); },
  cangkul: g => { put(g, cyl(0.015, 0.017, 1.1, 8), kayu(), 0, -0.1); put(g, box(0.18, 0.2, 0.012), besi(), 0, -0.6, 0.06, -0.6); },
  kayu: g => { put(g, cyl(0.017, 0.022, 1.7, 8), warna(0x6a4a2a, 0.95), 0, 0.1); },
  senduk: g => { put(g, cyl(0.007, 0.007, 0.38, 8), kayu(), 0, 0.02); put(g, bola(0.042, 12), besi(), 0, -0.19).scale.y = 0.45; },
  kuali: g => { put(g, pingkuk(0.24, 0.1), warna(0x26282a, 0.35, 0.6)); put(g, cyl(0.013, 0.013, 0.24, 8), kayu(), 0, 0.09, 0.33, Math.PI / 2); },
  pinggan: g => { put(g, pingkuk(0.125, 0.028), putih()); put(g, bola(0.05, 12), warna(0xf5f0e2, 0.95), -0.03, 0.026).scale.set(1, 0.7, 1); put(g, bola(0.03, 10), warna(0x9a3a1c, 0.5), 0.045, 0.026, 0.02).scale.set(1.2, 0.6, 1); put(g, bola(0.026, 10), warna(0x4a8a34, 0.7), 0.03, 0.024, -0.045).scale.set(1.3, 0.5, 1); },
  mangkuk: g => { put(g, pingkuk(0.085, 0.06), putih()); put(g, cyl(0.07, 0.07, 0.004, 18), warna(0xc9752a, 0.3), 0, 0.045); },
  talam: g => { put(g, cyl(0.2, 0.18, 0.02, 24), besi()); for (let i = 0; i < 4; i++) { put(g, cyl(0.032, 0.026, 0.09, 12), warna([0xc98a4a, 0xd84a5a, 0x7a4a22, 0xd8b04a][i], 0.2), Math.cos(i * 1.57) * 0.09, 0.055, Math.sin(i * 1.57) * 0.09); } },
  ketupat: g => { for (let i = 0; i < 3; i++) { const b = put(g, box(0.075, 0.075, 0.04), warna(i % 2 ? 0x8aa83a : 0xa2bd4c, 0.8), (i - 1) * 0.07, -0.05 - (i % 2) * 0.05); b.rotation.z = Math.PI / 4; put(g, cyl(0.002, 0.002, 0.13, 4), warna(0x8aa83a), (i - 1) * 0.07, 0.04); } },
  lemang: g => { put(g, cyl(0.034, 0.034, 0.7, 14), warna(0x6a7a34, 0.7)); for (const y of [-0.2, 0.12]) put(g, new TorusGeometry(0.035, 0.004, 6, 16), warna(0x4a5824), 0, y, 0, Math.PI / 2); put(g, cyl(0.028, 0.028, 0.01, 12), warna(0xf3eeda), 0, 0.35); },
  limau: g => { for (const [x, y, z] of [[0, 0, 0], [0.06, 0, 0.01], [0.03, 0, 0.055], [0.03, 0.05, 0.02]]) put(g, bola(0.034, 12), warna(0xe8841c, 0.6), x, y, z); },
  angpau: g => { put(g, box(0.09, 0.16, 0.006), warna(0xc41e24, 0.5)); put(g, cyl(0.022, 0.022, 0.002, 18), warna(0xe8c547, 0.3, 0.5), 0, 0.01, 0.004, Math.PI / 2); },
  sampul: g => { put(g, box(0.09, 0.16, 0.006), warna(0x2a7a44, 0.5)); put(g, cyl(0.018, 0.018, 0.002, 4), warna(0xe8c547, 0.3, 0.5), 0, 0.01, 0.004, Math.PI / 2); },
  lilin: g => { put(g, cyl(0.014, 0.014, 0.12, 10), putih()); put(g, new ConeGeometry(0.008, 0.028, 8), warna(0xffb84a, 0.3, 0, 3), 0, 0.076); },
  lampu: g => { put(g, pingkuk(0.05, 0.03), warna(0xa85a2a, 0.8)); put(g, new ConeGeometry(0.008, 0.028, 8), warna(0xffb84a, 0.3, 0, 3), 0.03, 0.045); },
  colok: g => { for (const x of [-0.008, 0, 0.008]) { put(g, cyl(0.0018, 0.0018, 0.3, 4), warna(0xa03a2a), x, 0.05); put(g, bola(0.003, 6), warna(0xff6a2a, 0.3, 0, 3), x, 0.2); } },
  baldi: g => { put(g, cyl(0.14, 0.11, 0.26, 18, true), warna(0x2a6ab0, 0.5)); put(g, cyl(0.11, 0.11, 0.01, 18), warna(0x2a6ab0), 0, -0.125); put(g, new TorusGeometry(0.13, 0.004, 5, 18, Math.PI), besi(), 0, 0.13); },
  guni: g => { put(g, new CapsuleGeometry(0.15, 0.34, 6, 14), warna(0xcdbb90, 0.98), 0, 0, 0, 0, 0, Math.PI / 2).scale.set(1, 1, 0.75); },
  kotak: g => { put(g, box(0.4, 0.28, 0.3), warna(0xb58a5a, 0.95)); put(g, box(0.402, 0.284, 0.05), warna(0xd8bd8a, 0.6)); },
  tin: g => { put(g, cyl(0.042, 0.042, 0.115, 16), besi()); put(g, cyl(0.0425, 0.0425, 0.085, 16), warna(0x9a2a24, 0.5)); },
  jerigen: g => { put(g, box(0.17, 0.4, 0.3), hijau()); put(g, cyl(0.03, 0.03, 0.06, 10), hijau(), 0, 0.22, 0.09); put(g, box(0.03, 0.03, 0.14), hijau(), 0, 0.22, -0.03); },
  peluru: g => { put(g, cyl(0.052, 0.052, 0.36, 18), warna(0x5a6238, 0.5, 0.3)); put(g, new ConeGeometry(0.052, 0.2, 18), warna(0x5a6238, 0.5, 0.3), 0, 0.28); put(g, cyl(0.053, 0.053, 0.02, 18), warna(0xb8924a, 0.3, 0.8), 0, -0.1); },
  grenad: g => { const m = model('grenad'); m.scale.setScalar(1); g.add(m); },
  antena: g => { put(g, cyl(0.008, 0.012, 1.8, 6), hitam(), 0, 0.8); for (const y of [0.9, 1.25, 1.6]) put(g, cyl(0.004, 0.004, 0.5 - (y - 0.9) * 0.35, 6), besi(), 0, y, 0, 0, 0, Math.PI / 2); },
  kad: g => { put(g, box(0.086, 0.054, 0.002), warna(0xd8e4ec, 0.4)); put(g, box(0.022, 0.028, 0.001), warna(0x8a6a50), -0.026, 0, 0.0016); put(g, box(0.04, 0.005, 0.001), warna(0x2a3a5a), 0.014, 0.012, 0.0016); put(g, box(0.03, 0.004, 0.001), warna(0x5a6a7a), 0.01, 0, 0.0016); },
  sijil: g => { put(g, box(0.3, 0.21, 0.004), warna(0xf6f0de, 0.8)); put(g, box(0.27, 0.18, 0.002), warna(0xfdfaf0, 0.8), 0, 0, 0.003); put(g, cyl(0.022, 0.022, 0.003, 18), warna(0xc8322a, 0.4), 0.09, -0.055, 0.005, Math.PI / 2); for (let i = 0; i < 3; i++) put(g, box(0.16 - i * 0.03, 0.007, 0.001), warna(0x3a3a3a), 0, 0.05 - i * 0.025, 0.0045); },
  medal: g => { put(g, box(0.034, 0.05, 0.004), warna(0xc41e24, 0.6), 0, 0.04); put(g, cyl(0.022, 0.022, 0.005, 20), warna(0xe8c547, 0.2, 0.9), 0, 0, 0, Math.PI / 2); },
  tasbih: g => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; put(g, bola(0.005, 6), warna(0x5a3a22), Math.cos(a) * 0.045, Math.sin(a) * 0.06); } },
  sepit: g => { for (const x of [-0.006, 0.006]) put(g, cyl(0.003, 0.004, 0.24, 6), kayu(), x, 0.08, 0, 0.1, 0, x * 6); },
  joran: g => { put(g, cyl(0.003, 0.009, 2.1, 6), hitam(), 0, 0.9, 0.25, 0.28); put(g, cyl(0.022, 0.022, 0.03, 12), besi(), 0.02, 0.02, 0.02, 0, 0, Math.PI / 2); },
  kunci: g => { put(g, new TorusGeometry(0.014, 0.003, 6, 16), besi(), 0, 0.02); put(g, box(0.006, 0.045, 0.003), besi(), 0, -0.015); put(g, box(0.01, 0.005, 0.003), besi(), 0.005, -0.03); },
  topeng: g => { put(g, bola(0.1, 16), warna(0x1c1e20, 0.4), 0, 0, 0).scale.set(0.9, 1.1, 0.5); put(g, box(0.14, 0.06, 0.02), warna(0x9ac8e0, 0.05, 0.3), 0, 0.03, 0.045); put(g, cyl(0.034, 0.04, 0.05, 14), warna(0x3a3c3e), 0, -0.06, 0.06, Math.PI / 2); },
};
export type BarangId = string;
const simpan = new Map<string, Group>();
export function barang(id: BarangId): Group { let g = simpan.get(id); if (!g) { g = new Group(); const f = B[id]; if (!f) throw new Error('barang ' + id); f(g); simpan.set(id, g); } return g.clone(true); }
export const adaBarang = (id: string) => id in B;
/** items that hang from the hand rather than stand up in it */
const GANTUNG = new Set(['baldi', 'medik', 'jerigen', 'payung_tutup', 'ketupat']);
const KAITAN = 'pegang';
/** put a thing in a person's hand (0 right, 1 left); null takes it away */
export function pegang(s: { hands: Object3D[] }, id: BarangId | null, tangan = 0, map?: Texture): void {
  const h = s.hands[tangan], ada = h.getObjectByName(KAITAN); if (ada) h.remove(ada); if (!id) return;
  const g = barang(id), w = new Group(); w.name = KAITAN; w.add(g); w.position.set(0, -0.085, 0.022); if (GANTUNG.has(id)) { w.position.set(0, -0.12, 0); g.position.y = id === 'baldi' ? -0.26 : -0.12; } else w.rotation.x = Math.PI / 2;
  if (map) g.traverse(o => { const m = o as Mesh; if (m.isMesh && m.geometry instanceof PlaneGeometry) m.material = new MeshStandardMaterial({ map, side: DoubleSide }); }); h.add(w);
}
