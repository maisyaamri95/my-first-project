// Particles: fire, smoke, spray, dust, sparks, confetti, fireworks. One Points object per source.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, NormalBlending, Points, ShaderMaterial, Vector3, type Object3D } from 'three';
export type ZarahId = 'api' | 'asap' | 'percik' | 'debu' | 'bunga_api' | 'konfeti' | 'wap' | 'bara' | 'hujan_beras' | 'kunang' | 'buih' | 'letup' | 'abu';
interface Jenis { n: number; umur: number; saiz: [number, number]; warna: [number, number]; alfa: number; tambah: boolean; naik: number; sebar: number; laju: [number, number, number]; gravity: number; sekali?: boolean; lembut: number; pelangi?: boolean; pusar?: number }
const J: Record<ZarahId, Jenis> = {
  api: { n: 90, umur: 0.95, saiz: [0.62, 0.12], warna: [0xffd27a, 0xd8330c], alfa: 0.6, tambah: true, naik: 1.9, sebar: 0.42, laju: [0.25, 0.5, 0.25], gravity: 0, lembut: 0.9, pusar: 0.7 },
  asap: { n: 60, umur: 4.6, saiz: [0.5, 2.6], warna: [0x2c2b2a, 0x6e6c69], alfa: 0.34, tambah: false, naik: 1.25, sebar: 0.4, laju: [0.3, 0.4, 0.3], gravity: 0, lembut: 1, pusar: 0.5 },
  wap: { n: 26, umur: 1.9, saiz: [0.09, 0.42], warna: [0xffffff, 0xffffff], alfa: 0.13, tambah: false, naik: 0.4, sebar: 0.1, laju: [0.08, 0.1, 0.08], gravity: 0, lembut: 1, pusar: 0.4 },
  percik: { n: 220, umur: 0.85, saiz: [0.05, 0.22], warna: [0xe8f4fa, 0xbfdcea], alfa: 0.4, tambah: false, naik: 0, sebar: 0.02, laju: [0.5, 0.5, 0.5], gravity: -5, lembut: 0.8 },
  debu: { n: 40, umur: 1.7, saiz: [0.25, 1.3], warna: [0xb39c78, 0xc9b690], alfa: 0.22, tambah: false, naik: 0.35, sebar: 0.4, laju: [0.5, 0.25, 0.5], gravity: 0, lembut: 1 },
  bara: { n: 40, umur: 1.8, saiz: [0.035, 0.012], warna: [0xffc46a, 0xff4a12], alfa: 1, tambah: true, naik: 1.5, sebar: 0.3, laju: [0.5, 0.8, 0.5], gravity: 0, lembut: 0.4, pusar: 1.6 },
  bunga_api: { n: 260, umur: 1.9, saiz: [0.3, 0.05], warna: [0xffffff, 0xffb04a], alfa: 1, tambah: true, naik: 0, sebar: 0.1, laju: [11, 11, 11], gravity: -4.2, sekali: true, lembut: 0.5, pelangi: true },
  konfeti: { n: 220, umur: 5, saiz: [0.07, 0.07], warna: [0xffffff, 0xffffff], alfa: 1, tambah: false, naik: 0, sebar: 5, laju: [0.6, 0.3, 0.6], gravity: -0.5, lembut: 0, pelangi: true, pusar: 1 },
  hujan_beras: { n: 160, umur: 1.6, saiz: [0.022, 0.022], warna: [0xfff3c8, 0xf2d98a], alfa: 1, tambah: false, naik: 2.2, sebar: 0.3, laju: [1.2, 0.6, 1.2], gravity: -5, sekali: true, lembut: 0.1 },
  kunang: { n: 46, umur: 3.4, saiz: [0.05, 0.05], warna: [0xd8ff7a, 0x9ae84a], alfa: 0.9, tambah: true, naik: 0, sebar: 9, laju: [0.25, 0.15, 0.25], gravity: 0, lembut: 0.8, pusar: 0.8 },
  buih: { n: 40, umur: 1.6, saiz: [0.05, 0.12], warna: [0xffffff, 0xe8f4fa], alfa: 0.4, tambah: false, naik: 0.1, sebar: 0.3, laju: [0.3, 0.1, 0.3], gravity: 0, lembut: 0.3 },
  letup: { n: 120, umur: 1.3, saiz: [0.5, 2.2], warna: [0xffd28a, 0x4a4642], alfa: 0.6, tambah: false, naik: 1.2, sebar: 0.3, laju: [4.5, 5, 4.5], gravity: -3, sekali: true, lembut: 1 },
  abu: { n: 60, umur: 6, saiz: [0.03, 0.03], warna: [0x9a9690, 0x9a9690], alfa: 0.7, tambah: false, naik: -0.4, sebar: 6, laju: [0.4, 0.2, 0.4], gravity: 0, lembut: 0.2, pusar: 1 },
};
const PEL = [0xff4a5a, 0xffc22a, 0x4ad86a, 0x4aa8ff, 0xd86aff, 0xffffff];
/** halfHeight in pixels of the picture, so particles keep their size in metres */
export const skrin = { value: 400 };
export class Zarah {
  readonly obj: Points; private p: Float32Array; private v: Float32Array; private u: Float32Array; private c: Float32Array; private m: ShaderMaterial; private t = 0; hidup = 1; readonly asal: Vector3; arah = new Vector3(); angin = new Vector3(); private j: Jenis;
  constructor(parent: Object3D, readonly id: ZarahId, x: number, y: number, z: number, public skala = 1, n?: number) {
    const j = this.j = J[id], N = n ?? j.n; this.asal = new Vector3(x, y, z); this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.u = new Float32Array(N); this.c = new Float32Array(N * 3); const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.p, 3)); g.setAttribute('u', new BufferAttribute(this.u, 1)); g.setAttribute('c', new BufferAttribute(this.c, 3));
    this.m = new ShaderMaterial({ transparent: true, depthWrite: false, blending: j.tambah ? AdditiveBlending : NormalBlending, uniforms: { uS: { value: [j.saiz[0] * skala, j.saiz[1] * skala] }, uA: { value: new Color(j.warna[0]) }, uB: { value: new Color(j.warna[1]) }, uO: { value: j.alfa }, uL: { value: j.lembut }, uH: skrin, uD: { value: 1 } },
      vertexShader: 'attribute float u; attribute vec3 c; uniform vec2 uS; uniform float uH; varying float vU; varying vec3 vC; void main(){ vU = u; vC = c; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = u < 0.0 ? 0.0 : mix(uS.x, uS.y, u) * uH * projectionMatrix[1][1] / max(0.2, -mv.z); }',
      fragmentShader: 'uniform vec3 uA, uB; uniform float uO, uL, uD; varying float vU; varying vec3 vC; void main(){ if (vU < 0.0) discard; vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; float a = mix(step(r, 1.0), smoothstep(1.0, 0.0, r), uL); a *= min(1.0, vU * 7.0) * pow(1.0 - vU, 0.8); gl_FragColor = vec4(mix(uA, uB, vU) * vC * uD, a * uO); if (gl_FragColor.a < 0.004) discard; }' });
    this.obj = new Points(g, this.m); this.obj.frustumCulled = false; this.obj.renderOrder = 6; parent.add(this.obj);
    for (let i = 0; i < N; i++) { this.lahir(i); this.u[i] = j.sekali ? -1 : Math.random() * -1; const w = new Color(j.pelangi ? PEL[i % PEL.length] : 0xffffff); this.c.set([w.r, w.g, w.b], i * 3); }
  }
  private lahir(i: number): void {
    const j = this.j, s = this.skala, r = () => Math.random() - 0.5, k = i * 3; this.p[k] = this.asal.x + r() * 2 * j.sebar * s; this.p[k + 1] = this.asal.y + (j.sebar > 4 ? Math.random() * 3 : r() * 0.3 * j.sebar * s); this.p[k + 2] = this.asal.z + r() * 2 * j.sebar * s;
    if (j.sekali && this.id === 'bunga_api') { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), q = j.laju[0] * s * (0.75 + Math.random() * 0.3); this.v[k] = Math.sin(b) * Math.cos(a) * q; this.v[k + 1] = Math.cos(b) * q; this.v[k + 2] = Math.sin(b) * Math.sin(a) * q; }
    else { this.v[k] = r() * 2 * j.laju[0] * s + this.arah.x; this.v[k + 1] = (j.naik + r() * 2 * j.laju[1]) * Math.sqrt(s) + this.arah.y; this.v[k + 2] = r() * 2 * j.laju[2] * s + this.arah.z; } this.u[i] = 0;
  }
  /** set off a one-shot burst at a point */
  letus(x: number, y: number, z: number, warna?: number): void { this.asal.set(x, y, z); const w = warna !== undefined ? new Color(warna) : null; for (let i = 0; i < this.u.length; i++) { this.lahir(i); if (w) this.c.set([w.r, w.g, w.b], i * 3); } this.obj.geometry.attributes.c.needsUpdate = true; }
  /** brightness, for smoke at night */
  set terang(k: number) { this.m.uniforms.uD.value = k; }
  update(dt: number): void {
    const j = this.j; this.t += dt; const n = this.u.length;
    for (let i = 0; i < n; i++) {
      if (this.u[i] < 0) { if (j.sekali) continue; this.u[i] += dt / j.umur; if (this.u[i] >= 0) { if (Math.random() < this.hidup) this.lahir(i); else this.u[i] = -Math.random() * 0.4 - 0.01; } continue; }
      this.u[i] += dt / j.umur * (0.8 + (i % 7) * 0.07); if (this.u[i] >= 1) { this.u[i] = j.sekali ? -1 : -0.001; continue; }
      const k = i * 3; this.v[k + 1] += j.gravity * dt; if (j.pusar) { this.v[k] += Math.sin(this.t * 2.1 + i * 1.7) * j.pusar * dt; this.v[k + 2] += Math.cos(this.t * 1.7 + i * 2.3) * j.pusar * dt; } if (this.id === 'bunga_api') { const q = 1 - dt * 1.5; this.v[k] *= q; this.v[k + 1] *= q; this.v[k + 2] *= q; }
      this.p[k] += (this.v[k] + this.angin.x) * dt; this.p[k + 1] += (this.v[k + 1] + this.angin.y) * dt; this.p[k + 2] += (this.v[k + 2] + this.angin.z) * dt;
    }
    const g = this.obj.geometry; g.attributes.position.needsUpdate = true; g.attributes.u.needsUpdate = true;
  }
  dispose(): void { this.obj.removeFromParent(); this.obj.geometry.dispose(); this.m.dispose(); }
}
