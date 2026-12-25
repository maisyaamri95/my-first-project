// The living crowd: a small pool of people who take up whatever jobs and habits suit the place, the hour and the weather around the player.
import type { Scene } from 'three';
import { Soldier, SKINS } from '../player/Soldier';
import { gaya, type GayaId } from '../player/Gaya';
import { grafik } from '../core/Grafik';

export type Baju = 'awam' | 'wanita' | 'melayu' | 'budak' | 'pt' | 'celoreng' | 'kerja' | 'askarW' | 'polis' | 'sekolah';
/** one place in the world where somebody may be doing something */
export interface Tempat { x: number; z: number; h: number; g?: GayaId; y?: number; baju?: Baju; dari: number; hingga: number; hari?: (wd: number) => boolean; laluan?: [number, number][]; lari?: boolean; teduh?: boolean; raya?: string }
interface Orang_ { s: Soldier; at: Tempat | null; t: number; leg: number; baju: Baju | '' }
const SHIRT = [0x3a7ab8, 0xf0c020, 0x7a3a2a, 0x5aa85a, 0xd8d4c8, 0x9a2a3a, 0x2a4a6a, 0xc86a2a], PANTS = [0x2a2a2a, 0x1a2a4a, 0x3a3a3a, 0x4a3a2a], TUD = [0xe8d8c8, 0x3a4a6a, 0x8a5a6a, 0xd8b0a0, 0x2a5a4a];
export class Warga {
  tempat: Tempat[] = []; private pool: Orang_[] = []; private used = new Set<Tempat>(); private wait = 0;
  constructor(private scene: Scene) {}
  private make(o: Orang_, b: Baju, seed: number): void {
    const s = o.s, r = (n: number) => Math.floor(Math.abs(Math.sin(seed * 12.9 + n * 7.7)) * 1e4); s.setLook(r(1) % 12, SKINS[r(2) % SKINS.length]);
    if (b === 'awam' || b === 'polis') s.setCivvies(SHIRT[r(3) % 8], PANTS[r(4) % 4], b === 'polis'); else if (b === 'wanita') { const t = r(5) % 4 ? TUD[r(6) % 5] : null; if (r(7) % 2) s.setWoman(SHIRT[r(3) % 8], PANTS[r(4) % 4], t); else s.setWanitaKasual(SHIRT[r(3) % 8], PANTS[r(4) % 4], t); }
    else if (b === 'melayu') s.setMelayu([0x2a6a5a, 0x2a3a6a, 0x6a2a3a, 0x8a7a4a, 0x3a3a3a][r(3) % 5]); else if (b === 'budak' || b === 'sekolah') { s.setCivvies(b === 'sekolah' ? 0xf4f4f0 : SHIRT[r(3) % 8], b === 'sekolah' ? 0x1a2a5a : PANTS[r(4) % 4], false, 'baju'); s.setKid(0.58 + (r(5) % 4) * 0.05); }
    else if (b === 'askarW') { s.setDress('celoreng'); s.setFemaleSoldier(); } else s.setDress(b); o.baju = b;
  }
  private ok(p: Tempat, min: number, wd: number, hujan: number, raya: string): boolean { return min >= p.dari && min < p.hingga && (!p.hari || p.hari(wd)) && (!p.raya || p.raya === raya) && !(hujan > 0.25 && !p.teduh); }
  update(dt: number, t: number, x: number, z: number, min: number, wd: number, hujan: number, raya: string, on: boolean): void {
    const N = on ? Math.round(5 + grafik.p.npc / 11) : 0;
    if ((this.wait -= dt) < 0) {
      this.wait = 0.7;
      for (const o of this.pool) if (o.at && (Math.hypot(o.s.pos.x - x, o.s.pos.z - z) > 85 || !this.ok(o.at, min, wd, hujan, raya) || !on)) { this.used.delete(o.at); o.at = null; o.s.root.visible = false; }
      const busy = this.pool.filter(o => o.at).length;
      if (busy < N) { // fill the nearest free places, never right in front of the player
        const free = this.tempat.filter(p => !this.used.has(p) && this.ok(p, min, wd, hujan, raya)).map(p => ({ p, d: Math.hypot(p.x - x, p.z - z) })).filter(q => q.d < 72 && (q.d > 14 || this.pool.length < 3)).sort((a, b) => a.d - b.d).slice(0, Math.min(3, N - busy));
        for (const { p } of free) {
          let o = this.pool.find(q => !q.at && (!p.baju || q.baju === p.baju)) ?? this.pool.find(q => !q.at); if (!o) { if (this.pool.length >= N) break; o = { s: new Soldier(this.scene, SKINS[1]), at: null, t: 0, leg: 0, baju: '' }; this.pool.push(o); }
          const b = p.baju ?? (['awam', 'wanita', 'awam', 'wanita', 'budak'] as const)[Math.floor(Math.abs(p.x * 7 + p.z * 3)) % 5]; if (o.baju !== b) this.make(o, b, p.x * 3.1 + p.z);
          o.at = p; o.t = Math.random() * 20; o.leg = 0; this.used.add(p); o.s.place(p.x, p.z, p.h); o.s.root.visible = true;
        }
      }
    }
    for (const o of this.pool) {
      const p = o.at; if (!p) continue; o.t += dt;
      if (p.laluan) { const [tx, tz] = p.laluan[o.leg], dx = tx - o.s.pos.x, dz = tz - o.s.pos.z, d = Math.hypot(dx, dz) || 1; if (d < 0.7) o.leg = (o.leg + 1) % p.laluan.length; o.s.ovr = null; o.s.move(dt, dx / d * (p.lari ? 1 : 0.75), dz / d * (p.lari ? 1 : 0.75), !!p.lari, null, 3.4); }
      else { const near = Math.hypot(x - o.s.pos.x, z - o.s.pos.z); if (near < 2.6 && (!p.g || p.g === 'cakap' || p.g === 'taip')) { o.s.targetHeading = Math.atan2(x - o.s.pos.x, z - o.s.pos.z); o.s.turnToward(dt, 5); } else { o.s.targetHeading = p.h; o.s.turnToward(dt, 3); } gaya(o.s, p.g ?? 'biasa', o.t); if (p.g === 'cakap' && Math.sin(o.t * 0.8) > 0.3) o.s.body.talk(0.3); }
      o.s.sync(dt); if (p.y) o.s.root.position.y += p.y;
    }
  }
  /** the nearest person within r, for a quick hello */
  dekat(x: number, z: number, r: number): { s: Soldier; at: Tempat; baju: Baju } | null { let b: Orang_ | null = null, m = r; for (const o of this.pool) if (o.at && !o.at.laluan) { const d = Math.hypot(o.s.pos.x - x, o.s.pos.z - z); if (d < m) { m = d; b = o; } } return b ? { s: b.s, at: b.at!, baju: b.baju as Baju } : null; }
}
