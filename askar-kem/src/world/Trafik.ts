// Civilian traffic: cars and motorcycles that follow lanes, obey the lights at the junction and queue behind each other.
import { Group, MeshStandardMaterial, Vector2, type Mesh, type Object3D } from 'three';
import { model, part, wheelsOf } from './Models';
import { Soldier } from '../player/Soldier';
import { gaya } from '../player/Gaya';
import type { Scene } from 'three';

type P = [number, number];
/** rounds the corners of a closed lane and measures it */
class Lorong {
  pts: Vector2[] = []; at: number[] = []; len = 0;
  constructor(corners: P[], r = 4) {
    const n = corners.length;
    for (let i = 0; i < n; i++) { const a = new Vector2(...corners[(i + n - 1) % n]), b = new Vector2(...corners[i]), c = new Vector2(...corners[(i + 1) % n]), u = a.clone().sub(b), v = c.clone().sub(b), q = Math.min(r, u.length() / 2, v.length() / 2); u.setLength(q).add(b); v.setLength(q).add(b); for (let k = 0; k <= 6; k++) { const t = k / 6; this.pts.push(new Vector2((1 - t) ** 2 * u.x + 2 * t * (1 - t) * b.x + t * t * v.x, (1 - t) ** 2 * u.y + 2 * t * (1 - t) * b.y + t * t * v.y)); } }
    this.pts.push(this.pts[0].clone()); this.at = [0]; for (let i = 1; i < this.pts.length; i++) this.at.push(this.len += this.pts[i].distanceTo(this.pts[i - 1]));
  }
  pos(s: number): { x: number; z: number; h: number } { s = ((s % this.len) + this.len) % this.len; let i = 1; while (i < this.at.length - 1 && this.at[i] < s) i++; const a = this.pts[i - 1], b = this.pts[i], t = (s - this.at[i - 1]) / Math.max(1e-6, this.at[i] - this.at[i - 1]); return { x: a.x + (b.x - a.x) * t, z: a.y + (b.y - a.y) * t, h: Math.atan2(b.x - a.x, b.y - a.y) }; }
}
export type Fasa = 'hijau' | 'kuning' | 'merah';
export interface Kend { g: Group; jenis: 'kereta' | 'kapcai' | 'skuter'; x: number; z: number; h: number; v: number; max: number; s: number; l: Lorong; roda: Object3D[]; rider?: Soldier; stang?: Object3D; hon: number }
const WARNA = [0xb8bcc2, 0x8e1b1b, 0x1d2a44, 0xeeeeee, 0x2a2a2a, 0x2f6a8a, 0xc7a13a, 0x5a6a4a];
export class Trafik {
  readonly root = new Group(); kend: Kend[] = []; private t = 0; fasaNS: Fasa = 'hijau'; fasaEW: Fasa = 'merah'; private lampu: { g: Group; ns: boolean }[] = []; private on: Record<Fasa, MeshStandardMaterial>; private off: Record<Fasa, MeshStandardMaterial>; onHon: ((x: number, z: number) => void) | null = null;
  constructor(scene: Scene, private J: number) {
    scene.add(this.root); const c: Record<Fasa, number> = { hijau: 0x1cff6a, kuning: 0xffc21a, merah: 0xff2a1a }, mk = (h: number, e: number) => new MeshStandardMaterial({ color: h, emissive: h, emissiveIntensity: e, roughness: 0.4 });
    this.on = { hijau: mk(c.hijau, 3), kuning: mk(c.kuning, 3), merah: mk(c.merah, 3) }; const d = (h: number) => new MeshStandardMaterial({ color: h, roughness: 0.6 }); this.off = { hijau: d(0x0c2a16), kuning: d(0x2e2408), merah: d(0x300b08) };
    for (const [x, z, ry, ns] of [[-6.2, J - 6.2, Math.PI, true], [6.2, J + 6.2, 0, true], [6.2, J - 6.2, Math.PI / 2, false], [-6.2, J + 6.2, -Math.PI / 2, false]] as const) { const g = model('lampu_isyarat'); g.position.set(x, 0, z); g.rotation.y = ry; this.root.add(g); this.lampu.push({ g, ns }); }
    const A = new Lorong([[2.4, 132], [2.4, 512], [-2.4, 512], [-2.4, 132]], 2.4), B = new Lorong([[-184, J - 2.2], [184, J - 2.2], [184, J + 2.2], [-184, J + 2.2]], 2.2), C = new Lorong([[2.4, 132], [2.4, J - 2.2], [184, J - 2.2], [184, J + 2.2], [-2.4, J + 2.2], [-2.4, 132]], 3.4), D = new Lorong([[-184, J - 2.2], [2.4, J - 2.2], [2.4, 512], [-2.4, 512], [-2.4, J + 2.2], [-184, J + 2.2]], 3.2);
    const L = [A, B, C, D], rider: [number, number][] = [[0x2a4a8a, 0x22262e], [0xb03a2a, 0x2a2a3a], [0x2f7a4a, 0x1c2230], [0xd0d0c8, 0x333a48]];
    for (let i = 0; i < 14; i++) {
      const l = L[i % 4], moto = i % 3 === 2, jenis = moto ? (i % 2 ? 'skuter' : 'kapcai') : 'kereta', g = model(jenis, WARNA[i % WARNA.length]); this.root.add(g);
      const k: Kend = { g, jenis, x: 0, z: 0, h: 0, v: 0, max: moto ? 15 + i % 3 : 11.5 + (i % 4), s: (i * 0.618 % 1) * l.len, l, roda: wheelsOf(g), stang: part(g, 'stang'), hon: 0 };
      if (moto) { const r = new Soldier(this.root as unknown as Scene, [0xc99a72, 0xa8714a, 0x8a5a38][i % 3]); r.setLook(i % 12); r.setCivvies(...rider[i % 4]); r.helmet(true); k.rider = r; }
      this.kend.push(k);
    }
  }
  private red(k: Kend): boolean { // a stop line within braking distance ahead
    const n = { x: Math.sin(k.h), z: Math.cos(k.h) }, J = this.J, need = 4 + k.v * k.v / 9;
    const chk = (d: number, f: Fasa) => d > 0.5 && d < need && (f === 'merah' || (f === 'kuning' && d > k.v * 1.2));
    if (n.z > 0.9) return chk(J - 7 - k.z, this.fasaNS); if (n.z < -0.9) return chk(k.z - J - 7, this.fasaNS); if (n.x > 0.9) return chk(-8.5 - k.x, this.fasaEW); if (n.x < -0.9) return chk(k.x - 8.5, this.fasaEW); return false;
  }
  update(dt: number, cam: { x: number; z: number }, others: { x: number; z: number; r: number }[], sekatan: number | null, wet: number, far: number): void {
    this.t = (this.t + dt) % 36; const T = this.t; this.fasaNS = T < 15 ? 'hijau' : T < 18 ? 'kuning' : 'merah'; this.fasaEW = T < 19 ? 'merah' : T < 32 ? 'hijau' : T < 35 ? 'kuning' : 'merah';
    for (const l of this.lampu) { const f = l.ns ? this.fasaNS : this.fasaEW; for (const w of ['merah', 'kuning', 'hijau'] as const) for (const i of [0, 1]) part(l.g, `${w}_${i}`)?.traverse(o => { if ((o as Mesh).isMesh) (o as Mesh).material = f === w ? this.on[w] : this.off[w]; }); }
    for (const k of this.kend) {
      let want = k.max * (1 - 0.25 * wet); const p = k.l.pos(k.s), q = k.l.pos(k.s + 7 + k.v * 0.6), bend = Math.abs(Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h))); if (bend > 0.3) want = Math.min(want, 5.5); if (sekatan !== null && Math.abs(p.z - sekatan) < 26 && Math.abs(p.x) < 6) want = Math.min(want, 5);
      if (this.red(k)) want = 0; const sx = Math.sin(k.h), cz = Math.cos(k.h), look = 5.5 + k.v * 1.1; let block = false;
      const test = (x: number, z: number, r: number, human: boolean) => { const dx = x - k.x, dz = z - k.z, f = dx * sx + dz * cz, side = Math.abs(dx * cz - dz * sx); if (f > 0.5 && f < look + r && side < 1.1 + r) { want = Math.min(want, Math.max(0, (f - r - 3.6) * 0.8)); if (human) block = true; } };
      for (const o of this.kend) if (o !== k && Math.abs(o.x - k.x) < 26 && Math.abs(o.z - k.z) < 26 && Math.cos(o.h - k.h) > 0.2) test(o.x, o.z, o.jenis === 'kereta' ? 1.9 : 0.9, false); for (const o of others) test(o.x, o.z, o.r, true);
      k.v += Math.max(-9 * dt, Math.min(3 * dt, want - k.v)); k.v = Math.max(0, k.v); k.s += k.v * dt; const n = k.l.pos(k.s); let dh = n.h - k.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); k.h += dh * Math.min(1, dt * 7); k.x = n.x; k.z = n.z;
      k.hon -= dt; if (block && k.v < 0.4 && k.hon < 0) { k.hon = 6 + Math.random() * 5; this.onHon?.(k.x, k.z); }
      const d = Math.hypot(cam.x - k.x, cam.z - k.z); k.g.visible = d < far; const lean = k.jenis === 'kereta' ? 0 : Math.max(-0.4, Math.min(0.4, -dh * k.v * 0.5)); k.g.position.set(k.x, 0, k.z); k.g.rotation.set(0, k.h, lean); const w = k.v * dt / (k.jenis === 'kereta' ? 0.3 : k.jenis === 'skuter' ? 0.235 : 0.285); if (k.g.visible) for (const r of k.roda) r.rotation.x += w; if (k.stang) k.stang.rotation.y = Math.max(-0.4, Math.min(0.4, dh * 2));
      if (k.rider) { k.rider.root.visible = d < Math.min(far, 90); if (k.rider.root.visible) { const b = k.jenis === 'skuter' ? -0.05 : -0.08; k.rider.pos.set(k.x + sx * b * 5, 0, k.z + cz * b * 5); k.rider.heading = k.rider.targetHeading = k.h; k.rider.speed = 0; gaya(k.rider, 'tunggang', 0); k.rider.sync(dt); k.rider.root.rotation.z = lean; } }
    }
  }
}
