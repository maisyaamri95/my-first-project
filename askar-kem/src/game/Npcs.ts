import type { Scene } from 'three';
import { Soldier, SKINS, World } from '../player/Soldier';

// Ambient soldiers: some walk set routes around the camp, others stand in small groups.
type Route = { pts: [number, number][]; idle?: [number, number, number] };
const ROUTES: Route[] = [
  { pts: [[-12, 40], [-12, 70], [4, 85], [20, 88], [4, 85]] },
  { pts: [[70, 30], [70, 60], [46, 84], [14, 84], [10, 60]] },
  { pts: [[-5, -4], [60, -4], [74, 15], [60, -4]] },
  { pts: [[4, 110], [4, 60], [-4, 20], [4, 60]] },
  { pts: [[-60, -5], [-30, -5], [-14, 30], [-30, -5]] },
  { pts: [[20, -30], [80, -30], [80, -90], [-20, -90], [-20, -30]] },
  { pts: [], idle: [-14.5, 44, Math.PI / 2] },
  { pts: [], idle: [-14.5, 45.4, -Math.PI / 2 - 0.4] },
  { pts: [], idle: [74, 46, Math.PI / 2] },
  { pts: [], idle: [74, 47.4, -Math.PI / 2] },
  { pts: [], idle: [33, 61, Math.PI] },             // drill instructor's spot
  { pts: [], idle: [6.5, 114, -Math.PI / 2] },      // gate sentry
  // officers and the RSM walk the main lines during working hours
  { pts: [[-3, 30], [-3, 84], [20, 86], [40, 86], [20, 86], [-3, 84]] },
  { pts: [[64, 22], [64, 74], [46, 84], [12, 84], [12, 22]] },
  { pts: [[3, 0], [3, 70], [-30, 70], [-30, 20], [3, 20]] },
  { pts: [[-12, 36], [-12, 68], [10, 88], [56, 88], [10, 88], [-12, 68]] },
];

/** who the walking officers are (index into the list). prank = officer rank index on the pegawai ladder; null = not commissioned */
export const OFFICERS: { idx: number; title: string; prank: number | null; female?: boolean }[] = [
  { idx: 12, title: 'Mejar Rahim (Ketua Kompeni)', prank: 4 },
  { idx: 13, title: 'Kapten Nurul Ain (Adjutan)', prank: 3, female: true },
  { idx: 14, title: 'Leftenan Daniel (Ketua Platun)', prank: 2 },
  { idx: 15, title: 'PW I Zulkifli (Sarjan Mejar Rejimen)', prank: null },
];

export class Npcs {
  /** freeze one NPC for a scripted activity (punishment): it stands still until released */
  freeze(i: number, on: boolean): void { this.hold[i] = on ? 1e9 : 0; }
  list: Soldier[] = [];
  private legs: number[] = [];
  private wait: number[] = [];
  /** seconds an NPC stays put (e.g. returning a salute) */
  hold: number[] = [];

  setBeret(color: number): void { this.list.forEach((s, i) => { if (i !== 10) s.setBeret(color); }); }

  constructor(scene: Scene) {
    ROUTES.forEach((r, i) => {
      const s = new Soldier(scene, SKINS[i % 3], i === 10 ? 0x1f2e18 : 0x2f4a24);
      if (r.idle) { s.place(r.idle[0], r.idle[1], r.idle[2]); s.pose = i >= 10 ? 'senang' : 'bebas'; }
      else s.place(r.pts[0][0], r.pts[0][1], 0);
      if (i === 11) s.rifle.visible = true;
      s.setTab(i >= 12 && i <= 14 ? true : i === 15 ? false : null);
      if (i === 13 || i === 4) s.setFemaleSoldier();
      this.list.push(s); this.legs.push(1); this.wait.push(Math.random() * 3); this.hold.push(0);
    });
  }

  /** put everyone back on their routes (after an activity moved them) */
  reset(): void {
    ROUTES.forEach((r, i) => {
      const s = this.list[i];
      s.marching = false; s.pose = r.idle ? (i >= 10 ? 'senang' : 'bebas') : 'bebas'; s.setDress(i >= 12 && i <= 14 ? 'kerja' : i % 4 === 3 ? 'kerja' : 'celoreng'); s.rifle.visible = i === 11; this.hold[i] = 0;
      if (r.idle) s.place(r.idle[0], r.idle[1], r.idle[2]); else { s.place(r.pts[0][0], r.pts[0][1], 0); this.legs[i] = 1; }
    });
  }

  update(dt: number, world: World, night: boolean, officersOn = true): void {
    ROUTES.forEach((r, i) => {
      const s = this.list[i];
      s.root.visible = i >= 12 ? officersOn : !night || i >= 10;
      if (this.hold[i] > 0) { this.hold[i] -= dt; s.speed = 0; s.sync(dt); if (this.hold[i] <= 0 && s.pose === 'hormat') s.pose = 'bebas'; return; }
      if (!r.pts.length) { s.speed = 0; s.turnToward(dt, 4); s.sync(dt); return; }
      if (this.wait[i] > 0) { this.wait[i] -= dt; s.move(dt, 0, 0, false, world); s.sync(dt); return; }
      const [tx, tz] = r.pts[this.legs[i]];
      const dx = tx - s.pos.x, dz = tz - s.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.8) { this.legs[i] = (this.legs[i] + 1) % r.pts.length; if (Math.random() < 0.3) this.wait[i] = 2 + Math.random() * 4; }
      s.move(dt, dx / (d || 1) * 0.9, dz / (d || 1) * 0.9, false, world);
      s.sync(dt);
    });
  }
}
