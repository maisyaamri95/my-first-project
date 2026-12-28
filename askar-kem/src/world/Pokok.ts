// Trees with two levels of detail: full Blender models near the camera, pictures of the same trees further away.
import { BackSide, BufferAttribute, ClampToEdgeWrapping, Color, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Scene, Vector3, BufferGeometry, type WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mentah } from './Models';
import { tekstur } from './Textures';
import { POKOK } from './pokokData';
import { grafik } from '../core/Grafik';
import { masa } from './Bahan';

export type PokokId = keyof typeof POKOK;
export interface PokokAt { x: number; z: number; s: number; id: PokokId }
export const angin = { value: 0.3 };
const NAMES = Object.keys(POKOK) as PokokId[];

/** leaves: no normal flip on the back side, a little light from behind, and sway in the wind */
function leafy(m: MeshStandardMaterial, sway: boolean, key: string): void {
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms) => {
    sh.uniforms.uT = masa; sh.uniforms.uA = angin;
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse += directionalLights[0].color * BRDF_Lambert(diffuseColor.rgb) * vec3(0.9, 1.0, 0.45) * 0.28 * pow(max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction) * 0.5 + 0.5), 2.0);\n#endif');
    if (sway) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform float uA;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ vec4 ip = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float h = max(0.0, position.y - 1.0); float g = sin(uT * 1.3 + ip.x * 0.2 + ip.z * 0.13) + 0.5 * sin(uT * 2.9 + position.x + ip.z); transformed.x += g * h * 0.012 * (0.4 + uA * 1.6); transformed.z += cos(uT * 1.1 + ip.x * 0.17 + position.y) * h * 0.008 * (0.4 + uA * 1.6); transformed.y += sin(uT * 4.0 + position.x * 3.0 + position.z * 2.0) * 0.02 * uA; }\n#endif');
  };
  m.customProgramCacheKey = () => key;
}
/** the packed models use small integers; turn them into floats before moving the points */
function apung(g: BufferGeometry): BufferGeometry { const r = g.clone(); for (const n of ['position', 'normal']) { const a = r.attributes[n]; if (a.array instanceof Float32Array) continue; const f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } r.setAttribute(n, new BufferAttribute(f, 3)); } return r; }
let daunM: MeshStandardMaterial | null = null;
/** the shared leaf material (atlas 2x2: rain tree spray, broadleaf, palm frond, banana) */
export function daunMat(): MeshStandardMaterial { if (!daunM) { daunM = new MeshStandardMaterial({ map: tekstur('daun'), alphaTest: 0.42, vertexColors: true, side: DoubleSide, roughness: 0.8, color: 0xc4d0b0 }); leafy(daunM, true, 'daun'); } return daunM; }
/** clipped hedges (boxes [x, y, z, w, h, d]) or, with a 7th value, natural round shrubs of that size: many small leaf cards */
export function semak(boxes: number[][], density = 26, size = 0.34, tint = 0x9fc070): Mesh {
  let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], base = new Color(tint), n = new Vector3(), t = new Vector3(), b = new Vector3(), c = new Vector3();
  const kad = (nx: number, ny: number, nz: number, y: number, h: number) => {
      n.set(nx + (r() - 0.5) * 1.3, ny + (r() - 0.2) * 0.9, nz + (r() - 0.5) * 1.3).normalize(); t.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); b.crossVectors(n, t);
      const q = size * (0.7 + r() * 0.7), k = P.length / 3, lit = 0.62 + r() * 0.5, low = 0.6 + 0.4 * (c.y - y) / h;
      for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { P.push(c.x + (t.x * u + b.x * (v - 0.5)) * q, c.y + (t.y * u + b.y * (v - 0.5)) * q, c.z + (t.z * u + b.z * (v - 0.5)) * q); N.push(nx * 0.7 + n.x * 0.3, ny * 0.7 + 0.3, nz * 0.7 + n.z * 0.3); U.push(0.5 + (u + 0.5) * 0.5, 0.5 + v * 0.5); C.push(base.r * lit * low, base.g * lit * low, base.b * lit * low); } I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  for (const [x, y, z, w, h, d, bulat] of boxes) {
    if (bulat) { const luas = 1.1 * (w * h + w * d + h * d); for (let i = 0; i < luas * density; i++) { const a = r() * 6.2832, el = Math.asin(Math.min(1, r() * 1.05)), k = 0.72 + r() * 0.34 + Math.sin(a * 3 + x) * 0.1, nx = Math.cos(a) * Math.cos(el), ny = Math.sin(el), nz = Math.sin(a) * Math.cos(el); c.set(x + nx * w / 2 * k, Math.max(0.05, y + ny * h * k), z + nz * d / 2 * k); kad(nx, ny, nz, y, h); } continue; }
    const faces: [number, number, number, number][] = [[w * d, 0, 1, 0], [w * h, 0, 0, 1], [w * h, 0, 0, -1], [h * d, 1, 0, 0], [h * d, -1, 0, 0]];
    for (const [area, nx, ny, nz] of faces) for (let i = 0; i < area * density; i++) {
      c.set(x + (nx ? nx * w / 2 : (r() - 0.5) * w), y + (ny ? h : r() * h), z + (nz ? nz * d / 2 : (r() - 0.5) * d)); kad(nx, ny, nz, y, h);
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3)); g.setIndex(I);
  const m = new Mesh(g, daunMat()); m.castShadow = true; m.receiveShadow = true; return m;
}
/** ferns: fans of arching fronds [x, z, size] */
export function paku(at: number[][], tint = 0x86a854): Mesh {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], base = new Color(tint); let seed = 5; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [x, z, s] of at) { const n = 7 + Math.floor(r() * 3), a0 = r() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + r() * 0.3, L = s * (0.75 + r() * 0.5), w = L * 0.24, ca = Math.cos(a), sa = Math.sin(a), lit = 0.6 + r() * 0.5, up = 0.55 + r() * 0.4; const k = P.length / 3; for (let j = 0; j < 4; j++) { const f = j / 3, d = f * L, y = 0.03 + L * (up * f - (up + 0.12) * f * f * 0.86); for (const q of [-1, 1]) { P.push(x + ca * d - sa * w * q, y, z + sa * d + ca * w * q); N.push(ca * f * 0.6, 1, sa * f * 0.6); U.push(0.25 + q * 0.24, 0.01 + f * 0.48); const c = lit * (0.55 + 0.45 * f); C.push(base.r * c, base.g * c, base.b * c); } if (j) I.push(k + j * 2 - 2, k + j * 2 - 1, k + j * 2 + 1, k + j * 2 - 2, k + j * 2 + 1, k + j * 2); } } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(U), 2)); g.setAttribute('color', new BufferAttribute(new Float32Array(C), 3)); g.setIndex(I);
  const m = new Mesh(g, daunMat()); m.receiveShadow = true; return m;
}
/** a ring of distant rainforest edge that closes the horizon */
export function ufuk(r: number, h: number, warna = 0xffffff): Mesh {
  const g = new CylinderGeometry(r, r, h, 56, 1, true), n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, -1, 0); g.translate(0, h / 2 - h * 0.03, 0); const map = tekstur('ufuk', [Math.max(3, Math.round(r * 6.283 / (h * 8))), 1]); map.wrapT = ClampToEdgeWrapping; map.needsUpdate = true;
  const m = new Mesh(g, new MeshStandardMaterial({ map, alphaTest: 0.45, side: BackSide, roughness: 1, color: warna, envMapIntensity: 0.6 })); m.name = 'ufuk'; return m;
}
export class Hutan {
  readonly root = new Group();
  private near = new Map<PokokId, InstancedMesh[]>(); private far: InstancedMesh; private last = new Vector3(1e9, 0, 0); private mats: Matrix4[]; private tint: Color[]; private lastR = 0;
  constructor(scene: Scene, readonly list: PokokAt[]) {
    const daun = daunMat(), batang = new MeshStandardMaterial({ map: tekstur('kulit'), normalMap: tekstur('kulit_n'), vertexColors: true, roughness: 0.95 });
    // rain trees in camps and towns have their lower trunk painted white
    const kapur = batang.clone(); kapur.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vKap;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKap = position.y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKap;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.77, 0.72) * (0.55 + diffuseColor.g * 1.6), smoothstep(1.78, 1.72, vKap) * smoothstep(0.0, 0.25, vKap));');
    }; kapur.customProgramCacheKey = () => 'kapur';
    const cap: Partial<Record<PokokId, number>> = {}; for (const t of list) cap[t.id] = (cap[t.id] ?? 0) + 1;
    for (const id of NAMES) {
      const n = Math.min(cap[id] ?? 0, 260); if (!n) continue; const src = mentah('pokok_' + id), out: InstancedMesh[] = [];
      for (const [k, mat] of [['batang', batang], ['daun', daun]] as const) { const s = src[k]; if (!s) continue; const g = apung(s.geometry).applyMatrix4(s.matrixWorld); const im = new InstancedMesh(g, k === 'batang' && id === 'hujan' ? kapur : mat, n); im.count = 0; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = k === 'batang'; this.root.add(im); out.push(im); }
      this.near.set(id, out);
    }
    // far away: two crossed pictures per tree, one draw call for all of them
    const quads: BufferGeometry[] = [0, Math.PI / 2].map(a => new PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(a)); const g = mergeGeometries(quads)!;
    const nrm = g.attributes.normal, pos = g.attributes.position; for (let i = 0; i < nrm.count; i++) { const v = new Vector3(pos.getX(i) * 1.2, 0.35 + pos.getY(i) * 0.7, pos.getZ(i) * 1.2).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
    const fm = new MeshStandardMaterial({ map: tekstur('jauh'), alphaTest: 0.4, side: DoubleSide, roughness: 0.9, color: 0xf0f4e4 }); leafy(fm, false, 'jauh');
    const inner = fm.onBeforeCompile; fm.onBeforeCompile = (sh, r) => { inner.call(fm, sh, r); 
      // a flat picture has no far side: seen against the sun it must go darker, and its trunk is not white
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ float kel = smoothstep(0.02, 0.10, max(diffuseColor.g - diffuseColor.b, 0.0)); diffuseColor.rgb *= mix(vec3(0.42, 0.38, 0.33), vec3(0.86, 0.9, 0.82), kel); }')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n#if NUM_DIR_LIGHTS > 0\n{ float kb = smoothstep(-0.9, 0.5, dot(normalize(vViewPosition), directionalLights[0].direction)); reflectedLight.directDiffuse *= 0.12 + 0.88 * kb; reflectedLight.indirectDiffuse *= 0.35 + 0.65 * kb; reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0; }\n#endif');
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_INSTANCING\n{ float k = floor(instanceMatrix[3].y * -1000.0 + 0.5); vMapUv = vec2((mod(k, 4.0) + uv.x) / 4.0, 1.0 - (floor(k / 4.0) + 1.0 - uv.y) / 2.0); }\n#endif'); };
    this.far = new InstancedMesh(g, fm, list.length); this.far.frustumCulled = false; this.root.add(this.far);
    const q = new Quaternion(), up = new Vector3(0, 1, 0), hash = (a: number, b: number) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return h - Math.floor(h); };
    this.mats = list.map(t => new Matrix4().compose(new Vector3(t.x, 0, t.z), q.setFromAxisAngle(up, hash(t.x, t.z) * 6.283), new Vector3(t.s, t.s * (0.92 + hash(t.z, t.x) * 0.16), t.s)));
    this.tint = list.map(t => new Color().setHSL(0.2 + hash(t.x + 3, t.z) * 0.1, 0.25, 0.72 + hash(t.x, t.z + 5) * 0.2));
    scene.add(this.root);
  }
  update(cam: Vector3): void {
    const R = grafik.p.pokok; if (!this.root.visible || (cam.distanceToSquared(this.last) < 25 && R === this.lastR)) return; this.last.copy(cam); this.lastR = R;
    const c = new Map<PokokId, number>(); let f = 0; const m = new Matrix4(), sc = new Matrix4();
    for (let i = 0; i < this.list.length; i++) {
      const t = this.list[i], d = Math.hypot(t.x - cam.x, t.z - cam.z), nr = this.near.get(t.id)!, n = c.get(t.id) ?? 0;
      if (d < R && nr[0] && n < nr[0].instanceMatrix.count) { for (const im of nr) { im.setMatrixAt(n, this.mats[i]); im.setColorAt(n, this.tint[i]); } c.set(t.id, n + 1); } else {
        const w = POKOK[t.id]; m.copy(this.mats[i]).multiply(sc.makeScale(w, w, w)); m.elements[13] = -NAMES.indexOf(t.id) / 1000; this.far.setMatrixAt(f, m); this.far.setColorAt(f, this.tint[i]); f++;
      }
    }
    for (const [id, ims] of this.near) for (const im of ims) { im.count = c.get(id) ?? 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    this.far.count = f; this.far.instanceMatrix.needsUpdate = true; if (this.far.instanceColor) this.far.instanceColor.needsUpdate = true;
  }
}
