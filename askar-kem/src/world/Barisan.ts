// Large groups of people at the cost of a few draw calls: one Soldier is posed frame by frame, the moving surface is
// stored in a texture, and every copy plays it back on the graphics card (marching contingents, crowds, congregations).
import { Color, DataTexture, FloatType, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Matrix3, Mesh, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, RGBADepthPacking, RGBAFormat, Vector3, type Object3D, type Scene, type SkinnedMesh, type WebGLProgramParametersWithUniforms, type Bone } from 'three';
import { Soldier } from '../player/Soldier';
import { gaya, type GayaId } from '../player/Gaya';

export interface Klip { nama: string; saat: number; bingkai: number; pose: (s: Soldier, t: number) => void }
/** a pose that does not move */
export const diam = (nama: string, f: (s: Soldier) => void): Klip => ({ nama, saat: 1, bingkai: 1, pose: f });
/** a looping gesture from Gaya */
export const gerak = (id: GayaId, saat: number, bingkai = 16): Klip => ({ nama: id, saat, bingkai, pose: (s, t) => gaya(s, id, t) });
/** the marching step: one loop is two paces. `ketat` = stiff arms, as on parade; slow = ceremonial slow march */
export const kawad = (nama = 'kawad', slow = false, pandang = 0, senjata = false): Klip => ({ nama, saat: slow ? 1.72 : 1.04, bingkai: 20, pose: (s, t) => {
  const p = t / (slow ? 1.72 : 1.04) * Math.PI * 2, sn = Math.sin(p), cs = Math.cos(p), A = slow ? 0.34 : 0.5; s.ovr = { a: 0, f: senjata ? -0.05 : 0, torso: 0 };
  const j = (s as unknown as { legs: Object3D[]; shins: Object3D[]; feet: Object3D[]; arms: Object3D[]; fore: Object3D[]; head: Object3D; root: Object3D }); s.sync(0);
  for (let i = 0; i < 2; i++) { const g = i ? -1 : 1, fw = sn * g, sw = Math.max(0, cs * g); j.legs[i].rotation.x = -fw * A; j.shins[i].rotation.x = sw * (slow ? 0.12 : 0.42) + 0.02; j.feet[i].rotation.x = -Math.max(0, fw) * 0.25 + Math.max(0, -fw) * 0.42 * (1 - sw); j.arms[i].rotation.set(slow ? 0 : i === 0 && senjata ? -0.05 : fw * 0.78, 0, i ? 0.05 : -0.05); }
  if (senjata) { j.arms[0].rotation.set(-0.2, 0, -0.12); j.fore[0].rotation.x = -1.5; }
  j.head.rotation.y = -pandang * 1.05; j.root.position.y = -0.012 - Math.abs(sn) * 0.028;
} });

const V = `#define VAT
uniform sampler2D tPos, tNor; uniform vec4 uK; uniform vec4 uL; uniform float uCam; uniform float uLeb; uniform float uJal; attribute float aFasa; attribute float aLaju;
vec4 vAmbil(sampler2D t, float f){ float i = float(gl_VertexID); float y = floor(i / uLeb); return texelFetch(t, ivec2(int(i - y * uLeb), int(y + f * uJal)), 0); }
vec3 vKlip(sampler2D t, vec4 k){ float x = fract(k.z * aLaju + aFasa) * k.y; float a = floor(x), b = mod(a + 1.0, k.y); return mix(vAmbil(t, k.x + a).xyz, vAmbil(t, k.x + b).xyz, x - a); }`;
export interface PilihanBarisan { warna?: number; dekat?: boolean; bayang?: boolean }
export class Barisan {
  readonly root = new Group(); private im: { m: InstancedMesh; tint: boolean }[] = []; private fasa: Float32Array; private laju: Float32Array; private klipU = new Map<string, [number, number, number]>();
  private uK = { value: [0, 1, 0, 0] }; private uL = { value: [0, 1, 0, 0] }; private uCam = { value: 0 }; private T = 0; private kini = ''; private sasar = 1; private tex: DataTexture[] = []; private m4 = new Matrix4(); n: number;
  /** `bina` dresses the model person; every instance looks the same apart from the tinted garment (`warna` = the placeholder colour) */
  constructor(parent: Object3D, bina: (s: Soldier) => void, klip: Klip[], n: number, o: PilihanBarisan = {}) {
    this.n = n; const s = new Soldier(new Group() as unknown as Scene, undefined, 0x2f4a24); bina(s); s.place(0, 0, 0); s.root.updateMatrixWorld(true);
    // the far body has one mesh per material; the near one keeps folds, eyes and brows
    const org = s.body as unknown as { nearG: Group; farG: Group }; org.nearG.visible = !!o.dekat; org.farG.visible = !o.dekat;
    const src: Mesh[] = []; const jalan = (x: Object3D) => { if (!x.visible) return; if ((x as Mesh).isMesh) src.push(x as Mesh); x.children.forEach(jalan); }; jalan(s.root);
    const F = klip.reduce((a, k) => a + k.bingkai, 0), attrF = new Float32Array(n), attrL = new Float32Array(n).fill(1); this.fasa = attrF; this.laju = attrL; const aF = new InstancedBufferAttribute(attrF, 1), aL = new InstancedBufferAttribute(attrL, 1);
    const W = 1024, data = src.map(m => { const c = m.geometry.attributes.position.count, rows = Math.ceil(c / W); return { m, c, rows, p: new Float32Array(W * rows * F * 4), q: new Float32Array(W * rows * F * 4) }; });
    let f0 = 0; const v = new Vector3(), nn = new Vector3(), mm = new Matrix4(), n3 = new Matrix3(), A = new Matrix4();
    for (const k of klip) {
      this.klipU.set(k.nama, [f0, k.bingkai, k.saat]);
      for (let f = 0; f < k.bingkai; f++, f0++) {
        s.ovr = null; s.pose = 'sedia'; k.pose(s, f / k.bingkai * k.saat); if (k.nama !== 'kawad' && !k.nama.startsWith('kawad')) { for (let i = 0; i < 40; i++) { if (s.ovr) (s.ovr as { halus?: boolean }).halus = false; s.sync(0.04); } } s.root.updateMatrixWorld(true);
        for (const d of data) {
          const g = d.m.geometry, P = g.attributes.position, N = g.attributes.normal, o0 = f0 * d.rows * W * 4;
          const sk = d.m as SkinnedMesh; let bone: Matrix4[] | null = null, SI = null, SW = null;
          if (sk.isSkinnedMesh) { bone = sk.skeleton.bones.map((b: Bone, i: number) => new Matrix4().multiplyMatrices(b.matrixWorld, sk.skeleton.boneInverses[i])); SI = g.attributes.skinIndex; SW = g.attributes.skinWeight; } else { mm.copy(d.m.matrixWorld); n3.getNormalMatrix(mm); }
          for (let i = 0; i < d.c; i++) {
            v.set(P.getX(i), P.getY(i), P.getZ(i)); nn.set(N.getX(i), N.getY(i), N.getZ(i));
            if (bone && SI && SW) { const e = A.elements; e.fill(0); for (let b = 0; b < 4; b++) { const w = SW.getComponent(i, b); if (!w) continue; const be = bone[SI.getComponent(i, b)].elements; for (let q = 0; q < 16; q++) e[q] += be[q] * w; } v.applyMatrix4(A); nn.transformDirection(A); } else { v.applyMatrix4(mm); nn.applyMatrix3(n3).normalize(); }
            const j = o0 + i * 4; d.p[j] = v.x; d.p[j + 1] = v.y; d.p[j + 2] = v.z; d.q[j] = nn.x; d.q[j + 1] = nn.y; d.q[j + 2] = nn.z;
          }
        }
      }
    }
    for (const d of data) {
      const mk = (a: Float32Array) => { const t = new DataTexture(a, W, d.rows * F, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; this.tex.push(t); return t; }, tp = mk(d.p), tn = mk(d.q);
      const g = d.m.geometry.clone(); g.morphAttributes = {}; g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.setAttribute('aFasa', aF); g.setAttribute('aLaju', aL);
      const src0 = d.m.material as MeshStandardMaterial, mat = src0.clone(), tint = o.warna !== undefined && src0.color.getHex() === o.warna;
      const pasang = (sh: WebGLProgramParametersWithUniforms, nor: boolean) => {
        Object.assign(sh.uniforms, { tPos: { value: tp }, tNor: { value: tn }, uK: this.uK, uL: this.uL, uCam: this.uCam, uLeb: { value: W }, uJal: { value: d.rows } });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + V).replace('#include <begin_vertex>', 'vec3 transformed = mix(vKlip(tPos, uL), vKlip(tPos, uK), uCam);');
        if (nor) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(mix(vKlip(tNor, uL), vKlip(tNor, uK), uCam));\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif');
      };
      if (tint) mat.color.setHex(0xffffff); mat.onBeforeCompile = sh => pasang(sh, true); mat.customProgramCacheKey = () => 'vat'; mat.userData.sendiri = true;
      const im = new InstancedMesh(g, mat, n); im.frustumCulled = false; im.castShadow = o.bayang !== false && d.m.castShadow; im.receiveShadow = true; im.count = n;
      const dm = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: mat.alphaTest ? mat.map : null, alphaTest: mat.alphaTest }); dm.onBeforeCompile = sh => pasang(sh, false); dm.customProgramCacheKey = () => 'vatd'; im.customDepthMaterial = dm;
      if (tint) for (let i = 0; i < n; i++) im.setColorAt(i, new Color(0xffffff)); this.im.push({ m: im, tint }); this.root.add(im);
    }
    for (let i = 0; i < n; i++) this.letak(i, 0, -50, 0); s.dispose(); parent.add(this.root); this.main(klip[0].nama, true);
  }
  letak(i: number, x: number, z: number, h: number, y = 0, s = 1): void { const c = Math.cos(h) * s, k = Math.sin(h) * s; this.m4.set(c, 0, k, x, 0, s, 0, y, -k, 0, c, z, 0, 0, 0, 1); for (const q of this.im) { q.m.setMatrixAt(i, this.m4); q.m.instanceMatrix.needsUpdate = true; } }
  /** phase offset 0..1 and playback speed of one person, so a crowd does not move as one */
  rentak(i: number, fasa: number, laju = 1): void { this.fasa[i] = fasa; this.laju[i] = laju; for (const q of this.im) { q.m.geometry.attributes.aFasa.needsUpdate = true; q.m.geometry.attributes.aLaju.needsUpdate = true; } }
  warna(i: number, c: number): void { for (const q of this.im) if (q.tint) { q.m.setColorAt(i, new Color(c)); if (q.m.instanceColor) q.m.instanceColor.needsUpdate = true; } }
  /** switch everyone to another clip with a short blend; t0 sets where it starts (0..1) */
  main(nama: string, terus = false, t0 = 0): void { const k = this.klipU.get(nama); if (!k || nama === this.kini) return; this.kini = nama; this.uL.value = [...this.uK.value]; this.uK.value = [k[0], k[1], t0, 0]; this.T = t0; this.sasar = k[2]; this.uCam.value = terus ? 1 : 0; }
  get klip(): string { return this.kini; }
  /** where the marching loop is, 0..1 */
  get putaran(): number { const t = this.T; return t - Math.floor(t); }
  set putaran(v: number) { this.T = v; this.uK.value[2] = v; }
  update(dt: number, laju = 1): void { this.T += dt / this.sasar * laju; this.uK.value[2] = this.T; this.uL.value[2] += dt; this.uCam.value = Math.min(1, this.uCam.value + dt * 4); }
  dispose(): void { this.root.removeFromParent(); for (const q of this.im) { q.m.geometry.dispose(); (q.m.material as MeshStandardMaterial).dispose(); q.m.customDepthMaterial?.dispose(); q.m.dispose(); } for (const t of this.tex) t.dispose(); }
}
