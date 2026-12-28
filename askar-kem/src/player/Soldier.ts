import {
  BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, Texture, TorusGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { model } from '../world/Models';
import { camoTex, fabricNormal, feltNormal, feltTex, lorengTex, oliveTex } from '../world/Textures';
import { butM, kainM, kasutM, kulit, Orang, WAJAH, type Pakai } from './Orang';

const TMP = new Vector3();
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
// materials shared by every soldier (fewer GPU state changes)
const M = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
const SHARED = {
  glove: M({ color: 0xf2f0ea, roughness: 0.8 }), band: M({ color: 0x18140f, roughness: 0.6 }), gold: M({ color: 0xd4b04a, metalness: 0.9, roughness: 0.28 }), felt: M({ color: 0xffffff }),
};

// ---------------------------------------------------------------- gear: built once, cloned for everyone
const kit = new Map<string, Group>();
const gear = (key: string, make: (g: Group) => void): Group => { let g = kit.get(key); if (!g) { g = new Group(); make(g); bake(g); kit.set(key, g); } return g.clone(true); };
const put = (g: Object3D, geo: BufferGeometry, m: MeshStandardMaterial, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Mesh => { const o = new Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
const rb = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
/** merge meshes that share a material */
function bake(g: Group): void {
  g.updateMatrixWorld(true); const by = new Map<MeshStandardMaterial, BufferGeometry[]>(); const all: Mesh[] = [];
  g.traverse(o => { if (o instanceof Mesh) all.push(o); });
  for (const m of all) { const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); (by.get(m.material as MeshStandardMaterial) ?? by.set(m.material as MeshStandardMaterial, []).get(m.material as MeshStandardMaterial)!).push(q); }
  g.clear(); for (const [m, gs] of by) { const q = new Mesh(gs.length > 1 ? mergeGeometries(gs, false)! : gs[0], m); q.castShadow = true; g.add(q); }
}
const G = {
  web: M({ color: 0x3a4230, roughness: 0.92, normalMap: fabricNormal(), normalScale: new Vector2(0.5, 0.5) }),
  strap: M({ color: 0x2a2e21, roughness: 0.9 }), black: M({ color: 0x131312, roughness: 0.5 }), wood: M({ color: 0x5a3a20, roughness: 0.7 }), camo: M({ map: camoTex(), normalMap: fabricNormal(), normalScale: FN, roughness: 0.93, side: DoubleSide }),
  dalam: M({ color: 0x2c3a22, roughness: 0.9 }), dalamP: M({ color: 0xe9e6dd, roughness: 0.9 }),
  bottle: M({ color: 0x3b4a2a, roughness: 0.6 }), songkok: M({ color: 0x0b0b0d, roughness: 0.95, map: feltTex() }), white: M({ color: 0xf1efe8, roughness: 0.75 }), helm: M({ color: 0x1a2f55, roughness: 0.25, metalness: 0.1 }), visor: M({ color: 0x1b2226, roughness: 0.05, metalness: 0.5 }),
};
// headgear is modelled on a head 0.154 wide and 0.21 deep, y = 0 at the crown
const beretGear = (g: Group, m: MeshStandardMaterial) => {
  const R = 40, rows = [[0.0, -0.078, 0], [0.004, -0.066, 0], [0.018, -0.045, 0.2], [0.026, -0.022, 0.55], [0.018, 0.0, 0.85], [-0.012, 0.012, 1], [-0.05, 0.016, 1], [-0.1, 0.017, 1]], pos: number[] = [], uv: number[] = [], idx: number[] = [];
  rows.forEach(([r, y, k], i) => { for (let j = 0; j <= R; j++) { const t = j / R * Math.PI * 2, sx = Math.sin(t), cz = Math.cos(t), rr = Math.max(0.001, 1 + r / 0.1); pos.push(sx * 0.083 * rr - k * 0.026, y - k * sx * -0.026 * (sx < 0 ? 1.5 : 0.5) - k * 0.004, cz * 0.111 * rr - k * 0.006); uv.push(j / R * 6, i / 7 * 2); } });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < R; j++) { const q = i * (R + 1) + j; idx.push(q, q + 1, q + R + 1, q + 1, q + R + 2, q + R + 1); }
  const b = new BufferGeometry(); b.setAttribute('position', new Float32BufferAttribute(pos, 3)); b.setAttribute('uv', new Float32BufferAttribute(uv, 2)); b.setIndex(idx); b.computeVertexNormals(); put(g, b, m, 0, 0, 0);
  const band = new TorusGeometry(1, 0.055, 8, 40); put(g, band, SHARED.band, 0, -0.077, 0, Math.PI / 2).scale.set(0.084, 0.112, 0.1);
  const bd = put(g, new CylinderGeometry(0.017, 0.02, 0.006, 6), SHARED.gold, 0.04, -0.045, 0.113, Math.PI / 2 - 0.1, 0, -0.35); bd.scale.set(1, 1, 1.15);
};
const hatGear = (g: Group) => {
  put(g, new CylinderGeometry(0.094, 0.1, 0.085, 28), G.camo, 0, -0.036, 0).scale.set(0.9, 1, 1.16); put(g, new CylinderGeometry(0.1, 0.1, 0.02, 28), G.web, 0, -0.068, 0).scale.set(0.905, 1, 1.165);
  const br = new CylinderGeometry(0.1, 0.168, 0.02, 32, 1, true); put(g, br, G.camo, 0, -0.088, 0).scale.set(0.92, 1, 1.1);
};
const helmGear = (g: Group) => {
  put(g, new SphereGeometry(0.128, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), G.camo, 0, -0.096, -0.004).scale.set(0.93, 1, 1.14); put(g, new TorusGeometry(0.127, 0.007, 8, 32), G.web, 0, -0.114, -0.004, Math.PI / 2).scale.set(0.93, 1.14, 1);
  put(g, rb(0.035, 0.04, 0.02), G.black, 0, -0.055, 0.134); for (const x of [-1, 1]) { put(g, rb(0.012, 0.035, 0.09), G.black, x * 0.121, -0.1, 0); put(g, new CylinderGeometry(0.004, 0.004, 0.15, 6), G.strap, x * 0.079, -0.18, 0.03, 0.35, 0, x * 0.14); }
  put(g, new TorusGeometry(0.062, 0.005, 6, 16, Math.PI), G.strap, 0, -0.205, 0.045, 0.55, 0, Math.PI);
};
const songkokGear = (g: Group) => { put(g, new CylinderGeometry(0.093, 0.1, 0.085, 32), G.songkok, 0, -0.026, 0).scale.set(0.86, 1, 1.14); };
const topiGear = (g: Group) => { // open-face motorcycle helmet with a visor
  put(g, new SphereGeometry(0.132, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.56), G.helm, 0, -0.098, -0.008).scale.set(0.95, 1, 1.1); put(g, new SphereGeometry(0.133, 24, 10, Math.PI + 0.55, Math.PI - 1.1, Math.PI * 0.5, Math.PI * 0.2), G.helm, 0, -0.098, -0.008).scale.set(0.95, 1, 1.1);
  put(g, new SphereGeometry(0.137, 24, 10, 0.5, Math.PI - 1, Math.PI * 0.38, Math.PI * 0.26), G.visor, 0, -0.098, -0.004).scale.set(0.95, 1, 1.1);
};
// headgear in any colour: caps, hard hats, peaked caps and festival headdresses (illustrations, simplified)
const warnaM = new Map<string, MeshStandardMaterial>();
const cat = (c: number, rough = 0.8, metal = 0): MeshStandardMaterial => { const k = c + '|' + rough + '|' + metal; let m = warnaM.get(k); if (!m) warnaM.set(k, m = M({ color: c, roughness: rough, metalness: metal, side: DoubleSide })); return m; };
export type Topi = 'beret' | 'hat' | 'helm' | 'songkok' | 'topi' | 'cap' | 'keras' | 'peak' | 'tanjak' | 'ketapu' | 'sugu' | 'siga' | 'serban' | 'bunga' | '';
const TOPI: Record<string, (g: Group, c: number) => void> = {
  cap: (g, c) => { const m = cat(c); put(g, new SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 0, -0.072, 0).scale.set(0.9, 0.86, 1.14); const b = put(g, new CylinderGeometry(0.075, 0.08, 0.008, 24, 1, false, -Math.PI / 2, Math.PI), m, 0, -0.066, 0.085, 0.1); b.scale.set(1.02, 1, 1.05); put(g, new SphereGeometry(0.008, 8, 6), m, 0, 0.014, 0); },
  keras: (g, c) => { const m = cat(c, 0.35); put(g, new SphereGeometry(0.125, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), m, 0, -0.068, 0).scale.set(0.92, 0.82, 1.12); put(g, new CylinderGeometry(0.128, 0.142, 0.012, 32), m, 0, -0.07, 0.008).scale.set(0.93, 1, 1.12); put(g, rb(0.02, 0.012, 0.22), m, 0, 0.034, 0); put(g, new CylinderGeometry(0.004, 0.004, 0.16, 6), G.strap, 0.08, -0.15, 0.03, 0.3); put(g, new CylinderGeometry(0.004, 0.004, 0.16, 6), G.strap, -0.08, -0.15, 0.03, 0.3); },
  peak: (g, c) => { const m = cat(c, 0.85); put(g, new CylinderGeometry(0.1, 0.1, 0.05, 32), cat(0x14161c, 0.7), 0, -0.05, 0).scale.set(0.88, 1, 1.14); put(g, new CylinderGeometry(0.135, 0.104, 0.045, 32), m, 0, -0.008, -0.002).scale.set(0.9, 1, 1.1); put(g, new CylinderGeometry(0.13, 0.135, 0.012, 32), m, 0, 0.02, -0.002).scale.set(0.9, 1, 1.1); const v = put(g, new CylinderGeometry(0.078, 0.086, 0.006, 24, 1, false, -Math.PI / 2, Math.PI), cat(0x0b0b0d, 0.15), 0, -0.076, 0.082, 0.42); v.scale.set(1.02, 1, 0.8); put(g, new CylinderGeometry(0.018, 0.02, 0.006, 10), SHARED.gold, 0, -0.02, 0.117, Math.PI / 2 - 0.2); },
  tanjak: (g, c) => { const m = cat(c, 0.55), k = cat(0xc9a24a, 0.4, 0.5); put(g, new CylinderGeometry(0.1, 0.102, 0.06, 28, 1, true), m, 0, -0.05, 0).scale.set(0.9, 1, 1.14); put(g, new TorusGeometry(0.101, 0.006, 6, 28), k, 0, -0.074, 0, Math.PI / 2).scale.set(0.9, 1.14, 1); const f = put(g, new ConeSafe(0.07, 0.17, 4), m, -0.045, 0.05, 0.01, 0, 0.4, 0.5); f.scale.set(1, 1, 0.35); const f2 = put(g, new ConeSafe(0.05, 0.12, 4), m, 0.03, 0.015, 0.03, 0.2, 0, -0.4); f2.scale.set(1, 1, 0.4); },
  ketapu: (g, c) => { put(g, new CylinderGeometry(0.1, 0.102, 0.05, 28, 1, true), cat(c), 0, -0.052, 0).scale.set(0.92, 1, 1.15); for (let i = 0; i < 9; i++) { const a = -0.75 + i * 0.19; const f = put(g, new ConeSafe(0.017, 0.34, 5), cat(i % 2 ? 0xe9e4d4 : 0x2a211c, 0.95), Math.sin(a) * 0.17, 0.09 + Math.cos(a) * 0.05, -0.085, -0.22, 0, -a); f.scale.set(1, 1, 0.25); } for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; put(g, new SphereGeometry(0.009, 8, 6), cat([0xd8b03a, 0xb7322a, 0xf0ead8][i % 3]), Math.sin(a) * 0.094, -0.05, Math.cos(a) * 0.118); } },
  sugu: g => { const s = cat(0xd9dde0, 0.25, 0.85); put(g, new TorusGeometry(0.098, 0.008, 8, 28), s, 0, -0.055, 0, Math.PI / 2).scale.set(0.9, 1.14, 1); for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275, h = 0.15 - Math.abs(i - 4) * 0.012; put(g, new CylinderGeometry(0.003, 0.004, h, 6), s, Math.sin(a) * 0.085, 0.01 + Math.cos(a) * 0.03, 0.02, 0, 0, -a * 0.8); put(g, new SphereGeometry(0.01, 8, 6), s, Math.sin(a) * (0.085 + h * 0.42), 0.02 + Math.cos(a) * (0.03 + h * 0.5), 0.02); } },
  siga: (g, c) => { put(g, new CylinderGeometry(0.1, 0.103, 0.055, 24, 1, true), cat(c, 0.7), 0, -0.05, 0).scale.set(0.91, 1, 1.14); const k = cat(0xd8a93a, 0.6); put(g, new TorusGeometry(0.102, 0.007, 6, 28), k, 0, -0.07, 0, Math.PI / 2).scale.set(0.91, 1.14, 1); const f = put(g, new ConeSafe(0.05, 0.13, 4), cat(c, 0.7), 0.04, 0.03, 0.03, 0.1, 0, -0.55); f.scale.set(1, 1, 0.35); put(g, new ConeSafe(0.022, 0.06, 4), k, 0.065, 0.055, 0.035, 0.1, 0, -0.55).scale.set(1, 1, 0.4); },
  serban: (g, c) => { const m = cat(c, 0.95); for (let i = 0; i < 5; i++) { const q = put(g, new TorusGeometry(0.093 - i * 0.012, 0.026, 8, 26), m, 0, -0.058 + i * 0.024, -0.004, Math.PI / 2 + (i % 2 ? 0.14 : -0.14), 0, 0); q.scale.set(0.9, 1.12, 0.9); } put(g, new SphereGeometry(0.05, 14, 8), m, 0, 0.034, 0).scale.set(1, 0.6, 1.1); },
  bunga: (g, c) => { for (const [x, y, z] of [[-0.075, -0.045, 0.05], [-0.082, -0.06, 0.02], [-0.07, -0.028, 0.03]]) { put(g, new SphereGeometry(0.018, 10, 8), cat(c, 0.7), x, y, z); put(g, new SphereGeometry(0.007, 6, 5), cat(0xf2d94a), x - 0.012, y, z + 0.01); } },
};
/** cone with its base at the origin side, so feathers and folds grow outwards */
/** soft contact shadow under the boots, so people sit on the ground even in the shade */
const TAPAK_G = new PlaneGeometry(1.15, 1.0).rotateX(-Math.PI / 2); let tapakM: MeshBasicMaterial | null = null;
function tapakMat(): MeshBasicMaterial {
  if (tapakM) return tapakM; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.45, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return tapakM = new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
}
class ConeSafe extends CylinderGeometry { constructor(r: number, h: number, n: number) { super(0.001, r, h, n); } }
// torso gear: origin at the hip joint
const webGear = (g: Group) => {
  put(g, new CylinderGeometry(0.2, 0.2, 0.055, 28), G.web, 0, 0.08, 0.03).scale.set(1.05, 1, 0.84);
  for (const x of [-1, 1]) {
    put(g, rb(0.045, 0.36, 0.012), G.web, x * 0.1, 0.28, 0.196, -0.05, 0, x * 0.1); put(g, rb(0.045, 0.4, 0.012), G.web, x * 0.09, 0.28, -0.14, 0, 0, -x * 0.12); put(g, rb(0.045, 0.012, 0.3), G.web, x * 0.11, 0.49, 0.03);
    put(g, rb(0.085, 0.12, 0.06, 0.015), G.web, x * 0.13, 0.06, 0.2, 0, x * 0.35); put(g, rb(0.088, 0.045, 0.066, 0.012), G.web, x * 0.13, 0.115, 0.202, 0, x * 0.35);
  }
  put(g, new CylinderGeometry(0.038, 0.038, 0.14, 14), G.bottle, 0.1, 0.05, -0.17); put(g, rb(0.09, 0.1, 0.07, 0.02), G.web, 0.1, 0.03, -0.17); put(g, rb(0.13, 0.12, 0.07, 0.02), G.web, -0.08, 0.06, -0.17);
};
const vestGear = (g: Group) => {
  put(g, rb(0.33, 0.34, 0.05, 0.03), G.camo, 0, 0.29, 0.195, -0.04); put(g, rb(0.34, 0.38, 0.05, 0.03), G.camo, 0, 0.3, -0.14, 0.05); for (const x of [-1, 1]) { put(g, rb(0.05, 0.2, 0.26, 0.02), G.camo, x * 0.2, 0.2, 0.03); put(g, rb(0.075, 0.03, 0.34, 0.012), G.camo, x * 0.115, 0.5, 0.03); }
  for (const x of [-0.1, 0, 0.1]) { put(g, rb(0.085, 0.14, 0.045, 0.012), G.web, x, 0.2, 0.24); put(g, rb(0.088, 0.05, 0.05, 0.012), G.web, x, 0.265, 0.242); }
  put(g, rb(0.05, 0.12, 0.035), G.black, 0.13, 0.4, 0.228); put(g, new CylinderGeometry(0.004, 0.004, 0.16, 6), G.black, 0.145, 0.52, 0.225); put(g, rb(0.09, 0.07, 0.03), G.web, -0.09, 0.39, 0.226); put(g, new CylinderGeometry(0.2, 0.2, 0.05, 26), G.web, 0, 0.09, 0.03).scale.set(1.05, 1, 0.84);
};
const packGear = (g: Group) => {
  put(g, rb(0.36, 0.5, 0.22, 0.06), G.camo, 0, 0.3, -0.26); put(g, rb(0.34, 0.1, 0.24, 0.04), G.camo, 0, 0.58, -0.26); put(g, new CylinderGeometry(0.06, 0.06, 0.4, 14).rotateZ(Math.PI / 2), G.web, 0, 0.02, -0.26);
  for (const x of [-1, 1]) {
    put(g, rb(0.1, 0.3, 0.12, 0.03), G.camo, x * 0.23, 0.22, -0.26); put(g, rb(0.055, 0.02, 0.38), G.strap, x * 0.1, 0.515, 0.02, 0.05); put(g, rb(0.05, 0.3, 0.016), G.strap, x * 0.1, 0.37, 0.207, -0.08); put(g, rb(0.06, 0.03, 0.025), G.black, x * 0.1, 0.24, 0.212);
    put(g, new CylinderGeometry(0.035, 0.035, 0.16, 12), G.bottle, x * 0.29, 0.22, -0.26);
  }
  put(g, rb(0.22, 0.025, 0.016), G.strap, 0, 0.4, 0.21); for (const y of [0.18, 0.42]) put(g, rb(0.38, 0.025, 0.02), G.strap, 0, y, -0.375);
  put(g, rb(0.03, 0.42, 0.06), G.black, -0.2, 0.32, -0.38, 0, 0, 0.2); put(g, new CylinderGeometry(0.018, 0.018, 0.12, 8), G.wood, -0.245, 0.56, -0.38, 0, 0, 0.2); put(g, new CylinderGeometry(0.055, 0.055, 0.44, 14).rotateZ(Math.PI / 2), G.web, 0, 0.68, -0.26);
};
/** high-visibility or rescue vest, sashes and collars worn over other clothes */
const rompiGear = (c: number) => (g: Group) => { const m = cat(c, 0.7), s = cat(0xe8ecec, 0.2, 0.3); for (const z of [0.186, -0.136]) { put(g, rb(0.32, 0.4, 0.02, 0.01), m, 0, 0.28, z, z > 0 ? -0.05 : 0.04); put(g, rb(0.324, 0.035, 0.024), s, 0, 0.2, z, z > 0 ? -0.05 : 0.04); for (const x of [-0.1, 0.1]) put(g, rb(0.032, 0.39, 0.024), s, x, 0.285, z, z > 0 ? -0.05 : 0.04); } for (const x of [-1, 1]) { put(g, rb(0.02, 0.3, 0.27, 0.01), m, x * 0.172, 0.2, 0.025); put(g, rb(0.075, 0.02, 0.31, 0.01), m, x * 0.11, 0.488, 0.025); } };
const pelampungGear = (g: Group) => { const m = cat(0xe8641c, 0.75); put(g, rb(0.32, 0.38, 0.09, 0.03), m, 0, 0.28, 0.2, -0.04); put(g, rb(0.33, 0.4, 0.07, 0.03), m, 0, 0.29, -0.15, 0.05); for (const x of [-1, 1]) { put(g, rb(0.04, 0.22, 0.25, 0.02), m, x * 0.19, 0.2, 0.03); put(g, rb(0.09, 0.05, 0.32, 0.02), m, x * 0.11, 0.5, 0.03); } for (const y of [0.18, 0.32]) put(g, rb(0.36, 0.03, 0.01), G.strap, 0, y, 0.25, -0.04); };
const selempangGear = (c: number, tepi = 0xd8a93a) => (g: Group) => { const m = cat(c, 0.6), k = cat(tepi, 0.4, 0.4); for (const z of [0.188, -0.132]) { const s = put(g, rb(0.09, 0.62, 0.008), m, 0, 0.26, z, z > 0 ? -0.04 : 0.03, 0, z > 0 ? 0.62 : -0.62); void s; for (const e of [-0.044, 0.044]) put(g, rb(0.01, 0.62, 0.01), k, Math.cos(0.62) * e, 0.26 + Math.sin(z > 0 ? 0.62 : -0.62) * e, z, z > 0 ? -0.04 : 0.03, 0, z > 0 ? 0.62 : -0.62); } };
const marikGear = (g: Group) => { for (let r = 0; r < 4; r++) { const n = 26; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; put(g, new SphereGeometry(0.011, 6, 5), cat([0xc7362c, 0xe6b93a, 0x2f6a3a, 0xf0ead8][(i + r) % 4]), Math.sin(a) * (0.1 + r * 0.021), 0.5 - r * 0.018 - Math.max(0, Math.cos(a)) * r * 0.016, 0.025 + Math.cos(a) * (0.095 + r * 0.021)); } } };
const beltGear = (g: Group) => { put(g, new CylinderGeometry(0.2, 0.2, 0.05, 30), M({ color: 0xf0eee6, roughness: 0.5 }), 0, 0.12, 0.022).scale.set(1.03, 1, 0.84); put(g, rb(0.06, 0.05, 0.012), SHARED.gold, 0, 0.12, 0.192); };
/** fabrics people wear in town */
const batik = (hue: string, dark: string) => () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = dark; x.fillRect(0, 0, 256, 256); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const px = r() * 256, py = r() * 256, R = 14 + r() * 20, n = 5 + Math.floor(r() * 3); for (const [ox, oy] of [[0, 0], [256, 0], [0, 256], [-256, 0], [0, -256]]) { x.save(); x.translate(px + ox, py + oy); x.strokeStyle = '#efe2c0'; x.lineWidth = 1.6; x.fillStyle = hue; for (let k = 0; k < n; k++) { x.rotate(Math.PI * 2 / n); x.beginPath(); x.ellipse(0, R * 0.6, R * 0.28, R * 0.55, 0, 0, 7); x.fill(); x.stroke(); } x.fillStyle = '#f3d98a'; x.beginPath(); x.arc(0, 0, R * 0.2, 0, 7); x.fill(); x.restore(); } } const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; return t; };
const songket = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#c9a24a'; x.lineWidth = 3; for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { x.save(); x.translate(i * 32 + 16, j * 32 + 16); x.rotate(Math.PI / 4); x.strokeRect(-9, -9, 18, 18); x.fillStyle = '#c9a24a'; x.fillRect(-3, -3, 6, 6); x.restore(); } const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; return t; };
/** woven red-brown cloth with hooked diamonds, after the look of pua kumbu (own drawing) */
const puaTex = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#5a1c14'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.save(); x.translate(i * 64 + 32, j * 64 + 32); x.rotate(Math.PI / 4); for (const [r, s] of [[21, '#d9b98a'], [15, '#1c0f0c'], [9, '#b0402a'], [4, '#e6d2ac']] as [number, string][]) { x.fillStyle = s; x.fillRect(-r, -r, r * 2, r * 2); } x.restore(); } x.fillStyle = '#1c0f0c'; for (let i = 0; i < 4; i++) { x.fillRect(i * 64 - 3, 0, 6, 256); x.fillStyle = '#c98f3a'; x.fillRect(i * 64 - 1, 0, 2, 256); x.fillStyle = '#1c0f0c'; } const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; return t; };
const celoreng = { key: 'celoreng', tex: camoTex, scale: 3.4 }, hijau = { key: 'olive', tex: oliveTex, scale: 3 };
const BATIK = [['#b8453a', '#5a1f2a'], ['#3c7fa8', '#1c3350'], ['#4d9a6a', '#1f4030'], ['#c98a35', '#55341a']].map(([a, b], i) => ({ key: 'batik' + i, tex: batik(a, b), scale: 2.6 }));

/** colours of the service patterns are illustrations made for this game */
const CORAK = { celoreng, hijau, laut: { key: 'lor_laut', tex: () => lorengTex('lor_laut', ['#4a5f7a', '#8fa0b0', '#26364d', '#141c2c']), scale: 3.4 }, udara: { key: 'lor_udara', tex: () => lorengTex('lor_udara', ['#6d7f8c', '#a7b1b5', '#46545f', '#2a333c']), scale: 3.4 }, pua: { key: 'pua', tex: puaTex, scale: 2.2 } };
export interface Seragam { jaket: number; seluar?: number; corak?: keyof typeof CORAK; potong?: 'jaket' | 'kemeja' | 'jubah' | 'kurung'; topi?: [Topi, number]; beret?: number; tudung?: number | null; sarung?: number; dalam?: number; atas?: ['web' | 'vest' | 'belt' | 'pelampung' | 'rompi' | 'selempang' | 'marik', number?][] }
/** A person: soldier in any dress, or a civilian (setCivvies, setWoman, setMelayu, setKid). */
export class Soldier {
  /** camera position, set by the main loop: picks the near or far body */
  static eye = new Vector3(0, 0, 1e6);
  static nearAt = 16;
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
  hands: Group[] = [];
  torso = new Group();
  private pelvis = new Group();
  private jv = new Map<Object3D, { x: number; y: number; z: number }>();
  private bobY = 0; private bobV = 0;
  readonly head = new Group();
  rifle: Object3D;
  dress: Dress = 'celoreng';
  body: Orang;
  private beretM: MeshStandardMaterial;
  private cap = new Group();
  private gearG = new Group();
  private tab: Mesh;
  pack: Group;
  private face = Math.floor(Math.random() * 10); private hair: 'a' | 'b' | 'c' = 'a'; private misai = Math.random() < 0.16;
  private civ: 'askar' | 'awam' | 'wanita' | 'melayu' = 'askar';
  private kidType = false;
  private hatKind = '';
  /** direct joint angles for exercise poses and gestures; null = normal animation. a/za/f = both arms, a2/za2/f2 = the left arm on its own */
  ovr: { a?: number; za?: number; ya?: number; f?: number; hip?: number; knee?: number; torso?: number; a2?: number; za2?: number; ya2?: number; f2?: number; splay?: number; keepLegs?: boolean; head?: number; foot?: number; y?: number; pitch?: number; bend?: number; halus?: boolean } | null = null;
  private halus: Record<string, number> = {}; private tapak: Mesh;

  constructor(scene: Scene, private skin = SKINS[1], beret = 0x2f4a24, public radius = 0.32) {
    this.beretM = M({ color: beret, map: feltTex(), normalMap: feltNormal(), normalScale: new Vector2(0.8, 0.8), roughness: 1, side: DoubleSide });
    this.root.add(this.torso, this.pelvis); this.torso.add(this.head);
    for (let i = 0; i < 2; i++) {
      const arm = new Group(), fore = new Group(), hand = new Group(); arm.add(fore); fore.add(hand); this.torso.add(arm); this.arms.push(arm); this.fore.push(fore); this.hands.push(hand);
      const leg = new Group(), shin = new Group(), foot = new Group(); leg.add(shin); shin.add(foot); this.pelvis.add(leg); this.legs.push(leg); this.shins.push(shin); this.feet.push(foot);
    }
    this.body = new Orang({ root: this.root, pelvis: this.pelvis, torso: this.torso, head: this.head, arms: this.arms, fore: this.fore, hand: this.hands, legs: this.legs, shins: this.shins, feet: this.feet });
    this.tab = new Mesh(new BoxGeometry(0.045, 0.07, 0.01), M({ color: 0x2a3020, roughness: 0.8 })); this.tab.position.set(0, 0.36, 0.198); this.tab.visible = false; this.torso.add(this.tab);
    this.pack = gear('pack', packGear); this.pack.visible = false; this.torso.add(this.gearG, this.pack); this.head.add(this.cap);
    // bullpup 5.56 mm service rifle, slung across the chest
    this.rifle = rifleModel(); this.rifle.position.set(-0.03, 0.27, 0.27); this.rifle.rotation.set(0.62, Math.PI / 2, 0, 'YXZ'); this.torso.add(this.rifle); this.rifle.visible = false;
    this.tapak = new Mesh(TAPAK_G, tapakMat()); this.tapak.renderOrder = 1; this.root.add(this.tapak);
    this.body.setType('L'); this.setDress('celoreng');
    scene.add(this.root);
  }

  dispose(): void { this.root.removeFromParent(); this.body.dispose(); this.tab.geometry.dispose(); this.beretM.dispose(); }

  setBeret(color: number): void { this.beretM.color.setHex(color); }
  /** face 0..11, skin tone, hair a/b/c, moustache */
  setLook(face: number, skin?: number, hair?: 'a' | 'b' | 'c', misai?: boolean): void { this.face = face; if (skin !== undefined) this.skin = skin; if (hair) this.hair = hair; if (misai !== undefined) this.misai = misai; this.redress(); }
  get look(): { face: number; skin: number; hair: string } { return { face: this.face, skin: this.skin, hair: this.hair }; }

  private hat(kind: string): void {
    if (kind === this.hatKind) return; this.hatKind = kind; this.cap.clear(); if (!kind) return;
    const h = this.body.head, j = this.body.joints.head, w = (h.max[0] - h.min[0]) / 0.1875, d = (h.eye[2] + 0.02 - h.min[2]) / 0.214;
    this.cap.position.set(0, h.top - j[1] + 0.006, (h.eye[2] + 0.02 + h.min[2]) / 2 - j[2] - 0.004); const k = (this.female ? 1.05 : 1); this.cap.scale.set(w * k, (w + d) / 2, d * k);
    const g = kind === 'beret' ? gear('beret', q => beretGear(q, SHARED.felt)) : kind === 'hat' ? gear('hat', hatGear) : kind === 'helm' ? gear('helm', helmGear) : kind === 'songkok' ? gear('songkok', songkokGear) : kind === 'topi' ? gear('topi', topiGear) : (() => { const [n, c] = kind.split('#'); return gear(kind, q => TOPI[n](q, parseInt(c || '1a1a1a', 16))); })();
    if (kind === 'beret') g.traverse(o => { if (o instanceof Mesh && o.material === SHARED.felt) o.material = this.beretM; });
    this.cap.add(g);
  }
  /** motorcycle helmet on or off (off restores the headdress) */
  helmet(on: boolean): void { if (on) this.hat('topi'); else this.redress(); }

  /** swap the field camouflage for another cloth pattern (e.g. navy); only this soldier's uniform changes */
  setCamoMap(tex: Texture): void {
    const base = G.camo as MeshStandardMaterial, mat = base.clone();
    mat.map = tex; mat.needsUpdate = true;
    this.root.traverse(o => { const m = o as Mesh; if (m.isMesh && m.material === base) m.material = mat; });
  }
  private patch: Mesh | null = null;
  /** formation patch on the left sleeve (hidden in PT kit) */
  setPatch(tex: Texture | null): void {
    if (!tex) { if (this.patch) this.patch.visible = false; return; }
    if (!this.patch) {
      this.patch = new Mesh(new PlaneGeometry(0.075, 0.09), M({ transparent: true, alphaTest: 0.3, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
      this.patch.position.set(0.073, -0.12, 0.01); this.patch.rotation.y = Math.PI / 2; this.arms[1].add(this.patch);
    }
    const m = this.patch.material as MeshStandardMaterial;
    if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    this.patch.visible = this.dress !== 'pt' && this.civ === 'askar';
  }

  private slides: Mesh[] = [];
  /** rank slides on top of both shoulders (a canvas texture of the slide), null hides them */
  setSlides(tex: Texture | null): void {
    if (!tex) { this.slides.forEach(m => { m.visible = false; }); return; }
    if (!this.slides.length) {
      const mat = M({ transparent: true, alphaTest: 0.3, roughness: 0.6, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 });
      this.arms.forEach((arm, i) => {
        const sx = i === 0 ? -1 : 1;
        const hold = new Group(); hold.position.set(-sx * 0.045, 0.062, 0.004); hold.rotation.set(-Math.PI / 2, 0, 0);
        const m = new Mesh(new PlaneGeometry(0.1, 0.1), mat); m.rotation.set(0, sx * 0.3, sx * Math.PI / 2);
        hold.add(m); arm.add(hold); this.slides.push(m);
      });
    }
    const m = this.slides[0].material as MeshStandardMaterial;
    if (m.map !== tex) { m.map = tex; m.needsUpdate = true; }
    this.slides.forEach(x => { x.visible = true; });
  }

  /** show a rank tab on the chest; officers' tabs are gold-edged */
  setTab(officer: boolean | null): void {
    this.tab.visible = officer !== null && this.dress !== 'pt';
    (this.tab.material as MeshStandardMaterial).color.setHex(officer ? 0xc9a53a : 0x1d2216);
  }

  female = false; private wearFn: (() => void) | null = null;
  private redress(): void { this.hatKind = '-'; this.wearFn?.(); }
  private wear(list: Pakai[], hair: string | null): void { this.body.dress(list, this.face, this.skin, hair, this.misai && this.body.type === 'L'); }

  setDress(d: Dress): void {
    this.civ = 'askar'; this.wearFn = () => this.setDress(d); this.dress = d;
    if (this.patch) this.patch.visible = d !== 'pt' && !!(this.patch.material as MeshStandardMaterial).map;
    const cl = d === 'istiadat' ? { c: 0x3a4a2e, p: undefined } : d === 'kerja' ? { c: 0xffffff, p: hijau } : { c: 0xffffff, p: celoreng };
    const scarf: Pakai[] = this.female ? [{ part: 'tudung_askar', mat: kainM('tudung_askar', d === 'pt' ? 0x15171a : 0x1d2219) }] : [], hair = this.female ? null : 'a';
    if (d === 'pt') this.wear([{ part: this.female ? 'tangan' : 'lengan', mat: this.skinM() }, ...(this.female ? [{ part: 'kemeja' as const, mat: kainM('kemeja', 0x3d4a2a) }, { part: 'seluar' as const, mat: kainM('seluar', 0x15171a) }] : [{ part: 'baju' as const, mat: kainM('baju', 0x3d4a2a) }, { part: 'betis' as const, mat: this.skinM() }, { part: 'seluar_pendek' as const, mat: kainM('seluar_pendek', 0x15171a) }]), { part: 'kasut', mat: kasutM() }, ...scarf], this.female ? null : this.hair === 'a' ? 'a' : 'a');
    else this.wear([{ part: 'tangan', mat: d === 'istiadat' ? SHARED.glove : this.skinM() }, { part: 'dalam', mat: G.dalam }, { part: 'jaket', mat: kainM('jaket', cl.c, cl.p) }, { part: 'seluar_but', mat: kainM('seluar_but', cl.c, cl.p) }, { part: 'but', mat: butM() }, ...scarf], hair);
    this.hat(d === 'hutan' ? 'hat' : d === 'tempur' ? 'helm' : d === 'pt' ? '' : 'beret');
    this.gearG.clear(); if (d === 'hutan') this.gearG.add(gear('web', webGear)); if (d === 'tempur') this.gearG.add(gear('vest', vestGear)); if (d === 'istiadat') this.gearG.add(gear('belt', beltGear));
    this.pack.visible = d === 'hutan';
    if (d === 'pt') this.tab.visible = false;
  }
  private skinM(): MeshStandardMaterial { return kulit(this.body.type, this.skin, WAJAH[this.face].tua > 0.5); }
  private bare(): void { this.gearG.clear(); this.pack.visible = false; this.tab.visible = false; this.rifle.visible = false; if (this.patch) this.patch.visible = false; }

  /** civilian clothes, or a police uniform with a navy beret. style: kemeja (long sleeves), baju (T-shirt), batik */
  setCivvies(shirt: number, pants: number, police = false, style: 'baju' | 'kemeja' | 'batik' = this.face % 3 === 0 ? 'kemeja' : this.face % 3 === 1 ? 'batik' : 'baju'): void {
    this.civ = 'awam'; this.wearFn = () => this.setCivvies(shirt, pants, police, style); this.bare(); if (this.body.type === 'L' && this.hair === 'a' && !police) this.hair = (['a', 'b', 'c'] as const)[this.face % 3];
    if (police) { this.wear([{ part: 'tangan', mat: this.skinM() }, { part: 'dalam', mat: G.dalam }, { part: 'jaket', mat: kainM('jaket', shirt) }, { part: 'seluar_but', mat: kainM('seluar_but', pants) }, { part: 'but', mat: butM() }], 'a'); this.hat('beret'); this.gearG.add(gear('web', webGear)); return; }
    const hair = this.body.type === 'L' ? this.hair : this.body.type === 'P' ? (this.hair === 'c' ? 'c' : this.hair) : 'a';
    const top: Pakai[] = style === 'baju' ? [{ part: 'lengan', mat: this.skinM() }, { part: 'baju', mat: kainM('baju', shirt) }] : [{ part: 'tangan', mat: this.skinM() }, { part: 'dalam', mat: G.dalamP }, { part: 'kemeja', mat: style === 'batik' ? kainM('kemeja', 0xffffff, BATIK[shirt % BATIK.length]) : kainM('kemeja', shirt) }];
    this.wear([...top, { part: 'seluar', mat: kainM('seluar', pants) }, { part: 'kasut', mat: kasutM() }], hair); this.hat('');
  }

  /** civilian woman: baju kurung, kain and a tudung (null = hair) */
  setWoman(baju: number, kain: number, tudung: number | null): void {
    if (this.body.type === 'L') { this.body.setType(this.kidType ? 'K' : 'P'); this.female = true; }
    this.civ = 'wanita'; this.wearFn = () => this.setWoman(baju, kain, tudung); this.bare();
    this.wear([{ part: 'tangan', mat: this.skinM() }, { part: 'kurung', mat: kainM('kurung', baju, undefined, 0.8) }, { part: 'kain', mat: kainM('kain', kain, undefined, 0.8) }, { part: 'kasut', mat: kasutM(0x8a6a55) }, ...(tudung !== null ? [{ part: 'tudung' as const, mat: kainM('tudung', tudung, undefined, 0.85) }] : [])], tudung === null ? this.hair : null); this.hat('');
  }
  /** a woman in everyday clothes: T-shirt or blouse and trousers, with or without a tudung */
  setWanitaKasual(top: number, pants: number, tudung: number | null): void {
    this.body.setType('P'); this.female = true; this.civ = 'wanita'; this.wearFn = () => this.setWanitaKasual(top, pants, tudung); this.bare();
    this.wear([{ part: tudung === null ? 'lengan' : 'tangan', mat: this.skinM() }, tudung === null ? { part: 'baju', mat: kainM('baju', top) } : { part: 'kemeja', mat: kainM('kemeja', top) }, { part: 'dalam', mat: G.dalamP }, { part: 'seluar', mat: kainM('seluar', pants) }, { part: 'kasut', mat: kasutM() }, ...(tudung !== null ? [{ part: 'tudung' as const, mat: kainM('tudung', tudung, undefined, 0.85) }] : [])], tudung === null ? this.hair : null); this.hat('');
  }
  /** baju Melayu with samping and songkok: Raya, weddings, Friday prayers */
  setMelayu(colour: number, songket_ = true): void {
    this.civ = 'melayu'; this.wearFn = () => this.setMelayu(colour, songket_); this.bare();
    this.wear([{ part: 'tangan', mat: this.skinM() }, { part: 'baju_melayu', mat: kainM('baju_melayu', colour, undefined, 0.75) }, { part: 'seluar', mat: kainM('seluar', colour, undefined, 0.75) }, { part: 'samping', mat: kainM('samping', 0x7a2430, songket_ ? { key: 'songket', tex: songket, scale: 3 } : undefined, 0.6) }, { part: 'kasut', mat: kasutM(0x333333) }], 'a'); this.hat('songkok');
  }

  /** any other uniform or costume: jacket, trousers, cloth pattern, headdress and what goes over it */
  setSeragam(o: Seragam): void {
    this.civ = 'askar'; this.dress = 'kerja'; this.wearFn = () => this.setSeragam(o); this.bare();
    const p = o.corak ? CORAK[o.corak] : undefined, s = o.seluar ?? o.jaket, tu = o.tudung === undefined ? (this.female ? 0x1d2219 : null) : o.tudung;
    const atas: Pakai[] = o.potong === 'kemeja' ? [{ part: 'kemeja', mat: kainM('kemeja', o.jaket, p) }, { part: 'seluar', mat: kainM('seluar', s, p) }, { part: 'kasut', mat: kasutM(0x222222) }] : o.potong === 'jubah' ? [{ part: 'baju_melayu', mat: kainM('baju_melayu', o.jaket, p, 0.75) }, { part: 'seluar', mat: kainM('seluar', s, undefined, 0.8) }, { part: 'kasut', mat: kasutM(0x553322) }] : o.potong === 'kurung' && this.body.type !== 'L' ? [{ part: 'kurung', mat: kainM('kurung', o.jaket, p, 0.75) }, { part: 'kain', mat: kainM('kain', s, p, 0.75) }, { part: 'kasut', mat: kasutM(0x8a6a55) }] : [{ part: 'jaket', mat: kainM('jaket', o.jaket, p) }, { part: 'seluar_but', mat: kainM('seluar_but', s, p) }, { part: 'but', mat: butM() }];
    this.wear([{ part: 'tangan', mat: o.sarung !== undefined ? cat(o.sarung) : this.skinM() }, { part: 'dalam', mat: o.dalam !== undefined ? cat(o.dalam) : G.dalam }, ...atas, ...(tu !== null && this.body.type === 'P' ? [{ part: 'tudung_askar' as const, mat: kainM('tudung_askar', tu) }] : [])], this.body.type === 'P' && tu !== null ? null : this.body.type === 'L' ? 'a' : this.hair);
    if (o.beret !== undefined) this.setBeret(o.beret); const [tp, tc] = o.topi ?? ['', 0]; this.hat(!tp ? '' : ['beret', 'hat', 'helm', 'songkok', 'topi'].includes(tp) ? tp : `${tp}#${tc.toString(16).padStart(6, '0')}`);
    for (const g of o.atas ?? []) { const [n, c] = g; this.gearG.add(n === 'web' ? gear('web', webGear) : n === 'vest' ? gear('vest', vestGear) : n === 'belt' ? gear('belt', beltGear) : n === 'pelampung' ? gear('pelampung', pelampungGear) : n === 'marik' ? gear('marik', marikGear) : n === 'selempang' ? gear('selempang' + c, selempangGear(c ?? 0x7a2430)) : gear('rompi' + c, rompiGear(c ?? 0xd8e02a))); }
  }
  /** a life jacket or vest over whatever is worn now */
  tambahRompi(n: 'pelampung' | 'rompi', c = 0xd8e02a): void { this.gearG.add(n === 'pelampung' ? gear('pelampung', pelampungGear) : gear('rompi' + c, rompiGear(c))); }
  tambahAtas(n: 'selempang' | 'marik' | 'belt' | 'web', c = 0x7a2430): void { this.gearG.add(n === 'marik' ? gear('marik', marikGear) : n === 'belt' ? gear('belt', beltGear) : n === 'web' ? gear('web', webGear) : gear('selempang' + c, selempangGear(c))); }

  /** a woman in uniform: dark tudung under the headdress */
  setFemaleSoldier(): void { if (this.female) return; this.female = true; this.body.setType('P'); this.setDress(this.dress); }

  /** a child (real proportions, not a shrunken adult) */
  setKid(scale = 0.62): void {
    this.kidType = true; this.body.setType('K'); this.root.scale.setScalar(scale / 0.62); this.redress();
  }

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
    if (this.rifle.visible && this.pose !== 'hormat' && !this.marching && r < 0.5) { aR = -0.12 + aR * 0.15; fR = -1.62; zR = 0.16; yA = 0.5; aL = -0.62 + aL * 0.15; fL = -1.12; zL = -0.06; yB = -0.5; }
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
    this.torso.position.y = this.pelvis.position.y + breathe * 0.004;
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
    let o = this.ovr;
    if (o?.halus) { // ease from the last pose instead of snapping
      const k = 1 - Math.exp(-dt * 9), q: Record<string, number> = {}; for (const [n, v] of Object.entries(o)) if (typeof v === 'number') q[n] = this.halus[n] = n in this.halus ? this.halus[n] + (v - this.halus[n]) * k : v; o = q;
    } else this.halus = {};
    if (this.ovr) o = o!;
    if (o) {
      if (o.y !== undefined) this.root.position.y = o.y; this.root.rotation.x = o.pitch ?? this.root.rotation.x * (this.ovr!.halus ? 0 : 1);
      if (o.a !== undefined) { this.arms[0].rotation.x = this.arms[1].rotation.x = o.a; this.arms[0].rotation.z = -(o.za ?? 0.12); this.arms[1].rotation.z = o.za ?? 0.12; this.arms[0].rotation.y = this.arms[1].rotation.y = 0; }
      if (o.f !== undefined) this.fore[0].rotation.x = this.fore[1].rotation.x = o.f;
      if (o.hip !== undefined) this.legs[0].rotation.x = this.legs[1].rotation.x = o.hip;
      if (o.knee !== undefined) { this.shins[0].rotation.x = this.shins[1].rotation.x = o.knee; this.feet[0].rotation.x = this.feet[1].rotation.x = -o.knee * 0.4; }
      if (o.foot !== undefined) this.feet[0].rotation.x = this.feet[1].rotation.x = o.foot;
      if (o.torso !== undefined) { this.torso.rotation.set(o.torso, 0, o.bend ?? 0); this.pelvis.rotation.set(0, 0, 0); }
      if (o.ya !== undefined) { this.arms[0].rotation.y = -o.ya; this.arms[1].rotation.y = o.ya; }
      if (o.a2 !== undefined) this.arms[1].rotation.x = o.a2; if (o.za2 !== undefined) this.arms[1].rotation.z = o.za2; if (o.ya2 !== undefined) this.arms[1].rotation.y = o.ya2; if (o.f2 !== undefined) this.fore[1].rotation.x = o.f2;
      if (o.splay !== undefined) { this.legs[0].rotation.z = -o.splay; this.legs[1].rotation.z = o.splay; }
      if (o.head !== undefined) this.head.rotation.x = o.head;
      this.wasOvr = true; this.root.rotation.z = 0;
    } else if (this.wasOvr) { this.wasOvr = false; this.root.rotation.x = 0; this.legs[0].rotation.z = this.legs[1].rotation.z = 0; }
    this.tapak.visible = !(o && ((o.pitch ?? 0) || (o.y ?? 0) > 0.2)) && this.root.position.y < 0.2; this.tapak.position.y = 0.036 - this.root.position.y;
    this.root.getWorldPosition(TMP); this.body.update(dt, TMP.distanceTo(Soldier.eye), Soldier.nearAt);
  }
  private wasOvr = false;
}

/** bullpup rifle (Blender model) shared by soldiers and the first-person view */
export function rifleModel(): Group { return model('senapang'); }
