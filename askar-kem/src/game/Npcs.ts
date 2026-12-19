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
];

export class Npcs {
  list: Soldier[] = [];
  private legs: number[] = [];
  private wait: number[] = [];

  constructor(scene: Scene) {
    ROUTES.forEach((r, i) => {
      const s = new Soldier(scene, SKINS[i % 3], i === 10 ? 0x1f2e18 : 0x2f4a24);
      if (r.idle) { s.place(r.idle[0], r.idle[1], r.idle[2]); s.pose = i >= 10 ? 'senang' : 'bebas'; }
      else s.place(r.pts[0][0], r.pts[0][1], 0);
      if (i === 11) s.rifle.visible = true;
      this.list.push(s); this.legs.push(1); this.wait.push(Math.random() * 3);
    });
  }

  /** put everyone back on their routes (after an activity moved them) */
  reset(): void {
    ROUTES.forEach((r, i) => {
      const s = this.list[i];
      s.marching = false; s.pose = r.idle ? (i >= 10 ? 'senang' : 'bebas') : 'bebas';
      if (r.idle) s.place(r.idle[0], r.idle[1], r.idle[2]); else { s.place(r.pts[0][0], r.pts[0][1], 0); this.legs[i] = 1; }
    });
  }

  update(dt: number, world: World, night: boolean): void {
    ROUTES.forEach((r, i) => {
      const s = this.list[i];
      s.root.visible = !night || i >= 10;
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
