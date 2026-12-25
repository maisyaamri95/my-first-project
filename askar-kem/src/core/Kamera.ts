// The scene camera: third person, first person or cinematic while walking, plus composed shots for talking and working.
import { PerspectiveCamera, Vector3 } from 'three';
import type { Input } from '../game/Input';
import type { Box } from '../world/Camp';
import type { Soldier } from '../player/Soldier';

export type ModKam = 'ketiga' | 'pertama' | 'sinema';
export const MOD_KAM: Record<ModKam, string> = { ketiga: 'Orang ketiga', pertama: 'Orang pertama', sinema: 'Sinematik' };
let mod: ModKam = 'ketiga'; try { const v = localStorage.getItem('askar_kam'); if (v && v in MOD_KAM) mod = v as ModKam; } catch { /* storage blocked */ }
export const modKam = () => mod;
export function tukarKam(m?: ModKam): ModKam { const all = Object.keys(MOD_KAM) as ModKam[]; mod = m ?? all[(all.indexOf(mod) + 1) % all.length]; try { localStorage.setItem('askar_kam', mod); } catch { /* storage blocked */ } return mod; }
/** look sensitivity, set from the settings panel */
export const peka = { v: 1 };

const T = new Vector3(), P = new Vector3();
export class Kamera {
  yaw = 0; pitch = 0.22; jarak = 3.7; fov = 55; gegar = 0; /** cut instead of gliding on the next frame */ potong = true;
  private look = new Vector3(); private pos = new Vector3(); private t = 0; private f = 55;
  constructor(readonly cam: PerspectiveCamera) {}
  private set(dt: number, pos: Vector3, look: Vector3, fov: number, k: number): void {
    this.t += dt; const a = this.potong ? 1 : 1 - Math.exp(-dt * k); this.potong = false; this.pos.lerp(pos, a); this.look.lerp(look, a); this.f += (fov - this.f) * a;
    // hand-held breathing, plus shake after a bang
    this.gegar = Math.max(0, this.gegar - dt * 1.6); const g = 0.004 + this.gegar * 0.09, t = this.t;
    this.cam.position.set(this.pos.x + Math.sin(t * (this.gegar ? 37 : 0.9)) * g, this.pos.y + Math.sin(t * (this.gegar ? 43 : 1.3) + 1) * g, this.pos.z + Math.cos(t * (this.gegar ? 31 : 0.7)) * g); this.cam.lookAt(this.look);
    const fv = this.cam.aspect < 0.8 ? Math.min(78, this.f * 1.32) : this.f; if (Math.abs(this.cam.fov - fv) > 0.05) { this.cam.fov = fv; this.cam.updateProjectionMatrix(); }
  }
  /** drag or arrow keys turn the view */
  pusing(dt: number, input: Input): void {
    this.yaw -= ((input.down('ArrowRight') ? 1 : 0) - (input.down('ArrowLeft') ? 1 : 0)) * dt * 2.1 * peka.v + input.dragX * 0.0055 * peka.v;
    this.pitch = Math.max(mod === 'pertama' ? -0.9 : -0.12, Math.min(1.15, this.pitch + input.dragY * 0.004 * peka.v * (mod === 'pertama' ? 1 : 1) + ((input.down('ArrowDown') ? 1 : 0) - (input.down('ArrowUp') ? 1 : 0)) * dt * 0.8));
  }
  /** behind (or inside) a walking person */
  ikut(dt: number, s: Soldier, kepala: number, halang: Box[] | null): void {
    const p = s.pos, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch); s.root.visible = mod !== 'pertama';
    if (mod === 'pertama') { P.set(p.x + sy * 0.12, kepala, p.z + cy * 0.12); T.set(P.x + sy * cp * 4, P.y - sp * 4, P.z + cy * cp * 4); this.set(dt, P, T, 66, 22); return; }
    const sinema = mod === 'sinema', d0 = sinema ? this.jarak * 1.25 : this.jarak, ty = kepala - (sinema ? 0.32 : 0.16), sx = sinema ? 0.75 : 0.32; let d = d0;
    if (halang) for (let k = 1; k <= 16; k++) { const f = k / 16 * d0, x = p.x - sy * cp * f, z = p.z - cy * cp * f, y = ty + sp * f; if (y < 4 && halang.some(b => (b.maxX - b.minX) > 1.2 && (b.maxZ - b.minZ) > 1.2 && x > b.minX - 0.2 && x < b.maxX + 0.2 && z > b.minZ - 0.2 && z < b.maxZ + 0.2)) { d = Math.max(1.1, f - d0 / 16); break; } }
    P.set(p.x - sy * cp * d - cy * sx * 0.6, Math.max(0.35, ty + sp * d), p.z - cy * cp * d + sy * sx * 0.6); T.set(p.x + sy * 0.6 - cy * sx, ty + (sinema ? 0.05 : 0), p.z + cy * 0.6 + sy * sx); this.set(dt, P, T, sinema ? 44 : 55, sinema ? 3.2 : 11);
  }
  /** glide to a composed shot */
  bidik(dt: number, from: Vector3, to: Vector3, fov = 42, k = 5): void { this.set(dt, from, to, fov, k); }
  /** over the listener's shoulder onto the speaker; a = speaker's head, b = listener's head */
  bual(dt: number, a: Vector3, b: Vector3, sisi: number): void {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    if (mod === 'pertama' && L < 5) { P.copy(b); T.copy(a); this.set(dt, P, T, 48, 6); return; }
    if (L < 0.7 || L > 4.2) { const q = sisi * 0.5, c = Math.cos(q), s = Math.sin(q), vx = ux * c - uz * s, vz = ux * s + uz * c; P.set(a.x + vx * 1.7, a.y + 0.06, a.z + vz * 1.7); } else P.set(b.x + ux * 0.62 - uz * 0.5 * sisi, Math.max(a.y, b.y) + 0.14, b.z + uz * 0.62 + ux * 0.5 * sisi);
    T.set(a.x - uz * 0.12 * sisi, a.y - 0.07, a.z + ux * 0.12 * sisi); this.set(dt, P, T, L > 4.2 || L < 0.7 ? 38 : 36, 5);
  }
}
