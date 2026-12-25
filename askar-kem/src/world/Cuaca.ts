// Tropical weather: clear, cloudy, rain and thunderstorm, with streaks, splashes, wet ground, wind and lightning.
import { AdditiveBlending, BufferAttribute, BufferGeometry, InstancedMesh, LineSegments, Matrix4, MeshBasicMaterial, RingGeometry, Scene, ShaderMaterial, type PerspectiveCamera } from 'three';
import { basah, masa } from './Bahan';
import { angin } from './Pokok';
import { grafik } from '../core/Grafik';

export type CuacaId = 'cerah' | 'mendung' | 'hujan' | 'ribut' | 'jerebu';
export const CUACA: Record<CuacaId, { nama: string; ikon: string; awan: number; hujan: number; angin: number; kabus: number }> = {
  cerah: { nama: 'Cerah', ikon: '☀️', awan: 0.42, hujan: 0, angin: 0.25, kabus: 1 },
  mendung: { nama: 'Mendung', ikon: '⛅', awan: 0.78, hujan: 0, angin: 0.45, kabus: 0.85 },
  hujan: { nama: 'Hujan', ikon: '🌧️', awan: 0.97, hujan: 0.6, angin: 0.6, kabus: 0.5 },
  ribut: { nama: 'Ribut petir', ikon: '⛈️', awan: 1, hujan: 1, angin: 1, kabus: 0.34 },
  jerebu: { nama: 'Jerebu', ikon: '🌫️', awan: 0.7, hujan: 0, angin: 0.1, kabus: 0.22 },
};
const DROP = 9000, SPLASH = 320;
export class Cuaca {
  id: CuacaId = 'cerah'; hujan = 0; awan = 0.42; kabus = 1; kilat = 0; teduh = false; private petir = 6; private guruh = -1;
  private lines: LineSegments; private rm: ShaderMaterial; private spl: InstancedMesh; private sm: MeshBasicMaterial; private life = new Float32Array(SPLASH); private m = new Matrix4();
  onGuruh: ((kuat: number) => void) | null = null;
  constructor(scene: Scene) {
    const p = new Float32Array(DROP * 6), e = new Float32Array(DROP * 2); for (let i = 0; i < DROP; i++) { const x = Math.random() * 40, y = Math.random() * 22, z = Math.random() * 40; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('e', new BufferAttribute(e, 1));
    this.rm = new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: [0, 0, 0] }, uW: { value: 0 }, uO: { value: 0 }, uL: { value: 1 } },
      vertexShader: `attribute float e; uniform float uT, uW; uniform vec3 uC; varying float vA;
        void main(){ vec3 v = vec3(uW * 5.0, -19.0 - fract(position.x * 7.31) * 5.0, uW * 2.0); vec3 p = position + v * uT; vec3 b = vec3(40.0, 22.0, 40.0); p = mod(p - uC + b * 0.5, b) - b * 0.5; p.y += 5.0; p += uC; p -= v * 0.034 * e; vec4 mv = modelViewMatrix * vec4(p, 1.0); vA = (1.0 - e * 0.8) * smoothstep(0.6, 3.0, -mv.z) * smoothstep(24.0, 12.0, -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform float uO, uL; varying float vA; void main(){ gl_FragColor = vec4(vec3(0.72, 0.78, 0.84) * uL, vA * uO); }' });
    this.lines = new LineSegments(g, this.rm); this.lines.frustumCulled = false; this.lines.visible = false; this.lines.renderOrder = 5; scene.add(this.lines);
    this.sm = new MeshBasicMaterial({ color: 0xb8c8d4, transparent: true, opacity: 0.4, blending: AdditiveBlending, depthWrite: false }); this.spl = new InstancedMesh(new RingGeometry(0.022, 0.032, 10).rotateX(-Math.PI / 2), this.sm, SPLASH); this.spl.frustumCulled = false; this.spl.visible = false; scene.add(this.spl);
  }
  /** the rain meshes, which scenes keep visible */
  get objek() { return [this.lines, this.spl]; }
  set(id: CuacaId, now = false): void { this.id = id; if (now) { const c = CUACA[id]; this.awan = c.awan; this.hujan = c.hujan; this.kabus = c.kabus; basah.value = c.hujan > 0 ? 1 : 0; } }
  update(dt: number, t: number, cam: PerspectiveCamera, day: number): void {
    const c = CUACA[this.id], k = 1 - Math.exp(-dt * 0.35); this.awan += (c.awan - this.awan) * k; this.hujan += (c.hujan - this.hujan) * k; this.kabus += (c.kabus - this.kabus) * k; angin.value += (c.angin - angin.value) * k; masa.value = t;
    basah.value += ((this.hujan > 0.08 ? 1 : 0) - basah.value) * (1 - Math.exp(-dt * (this.hujan > 0.08 ? 0.25 : 0.03)));
    const on = this.hujan > 0.03 && !this.teduh; this.lines.visible = this.spl.visible = on;
    if (on) {
      const p = cam.position; this.rm.uniforms.uT.value = t; this.rm.uniforms.uC.value = [p.x, p.y, p.z]; this.rm.uniforms.uW.value = angin.value; this.rm.uniforms.uO.value = 0.62 * Math.min(1, this.hujan * 1.4); this.rm.uniforms.uL.value = 0.35 + 0.65 * day;
      this.lines.geometry.setDrawRange(0, 2 * Math.floor(grafik.p.hujan * Math.min(1, this.hujan))); this.sm.opacity = 0.06 + 0.2 * day;
      for (let i = 0; i < SPLASH; i++) { this.life[i] -= dt * 4; if (this.life[i] <= 0) { this.life[i] = 0.4 + Math.random() * 0.8; const a = Math.random() * 6.283, r = 1 + Math.random() * 11; this.m.makeScale(1, 1, 1).setPosition(p.x + Math.cos(a) * r, 0.035, p.z + Math.sin(a) * r); this.spl.setMatrixAt(i, this.m); } else { const q = 1 + (1 - Math.min(1, this.life[i])) * 2; this.spl.getMatrixAt(i, this.m); const e = this.m.elements; e[0] = e[5] = e[10] = q; this.spl.setMatrixAt(i, this.m); } }
      this.spl.instanceMatrix.needsUpdate = true;
    }
    this.kilat = Math.max(0, this.kilat - dt * 3.2);
    if (this.id === 'ribut') { if ((this.petir -= dt) < 0) { this.petir = 7 + Math.random() * 15; this.kilat = 1; this.guruh = 0.5 + Math.random() * 2.6; } }
    if (this.guruh > 0 && (this.guruh -= dt) <= 0) this.onGuruh?.(0.5 + Math.random() * 0.5);
  }
}
/** the weather for a stretch of the day: wetter from October to January, storms mostly in the late afternoon */
export function ramalan(day: number, hour: number, month: number): CuacaId {
  const blok = Math.floor(hour / 3), h = Math.sin(day * 91.7 + blok * 37.3) * 43758.5453, r = h - Math.floor(h), basahan = [10, 11, 0, 4].includes(month) ? 1.6 : [5, 6, 7].includes(month) ? 0.6 : 1, petang = hour >= 14 && hour < 20 ? 1.5 : 0.7;
  const p = 0.16 * basahan * petang; if (r < p * 0.4) return 'ribut'; if (r < p) return 'hujan'; if (r < p + 0.25) return 'mendung'; if (month >= 7 && month <= 8 && r > 0.95) return 'jerebu'; return 'cerah';
}
