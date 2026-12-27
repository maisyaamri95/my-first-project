import { CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { type Activity, type Ctx, type Result } from '../Activity';
import type { Soldier, World } from '../../player/Soldier';

// Denda kawad di padang kawad: askar yang lalai (NPC) dibekukan dari rutin dan, di depan pemain, dia
// 1) menolak tubi, 2) mengangkat kayu balak dan berjalan, 3) berlari keliling padang kawad.
// Hukuman berjalan sendiri; pemain boleh berdiri dan memerhati.

const PADANG = { x: 35, z: 50, r: 14 };   // centre and radius of the padang kawad lap
const REPS = 10;                           // push-ups
const REP_SEC = 2.4;                       // seconds per push-up (down and up)
const LAPS = 2;                            // laps round the padang
const RUN = 1;                             // unit speed fraction for running

type Tahap = 'tubi' | 'balak' | 'lari' | 'selesai';

export class DendaAct implements Activity {
  readonly id = 'denda' as const;
  readonly name = 'Denda kawad';
  ownsCamera = false;
  private tahap: Tahap = 'tubi';
  private t = 0;
  private reps = 0;
  private balakOk = false;
  private laps = 0;
  private ang0 = 0;
  private ang = 0;
  private log?: Group;
  private start = { x: 0, z: 0, h: 0 };
  private far = { x: 0, z: 0 };
  private balakKe: 'jauh' | 'pulang' = 'jauh';

  constructor(private c: Ctx, private world: World, private freeze: (i: number, on: boolean) => void, private idx: number) {}

  private get off(): Soldier { return this.c.npcs[this.idx]; }

  begin(): void {
    const p = this.c.player, o = this.off;
    // the offender stands 2.5 m in front of the player, facing him
    const x = p.pos.x + Math.sin(p.heading) * 2.5, z = p.pos.z + Math.cos(p.heading) * 2.5;
    const h = Math.atan2(p.pos.x - x, p.pos.z - z);
    o.place(x, z, h); o.speed = 0; o.pose = 'bebas';
    this.start = { x, z, h };
    // the way out for the carry: 5 m directly away from the player
    this.far = { x: x - Math.sin(h) * 5, z: z - Math.cos(h) * 5 };
    this.freeze(this.idx, true);
    this.caption('Tubi: 0 / ' + REPS, 'Askar ditahan di hadapan anda untuk tolak tubi.');
  }

  update(dt: number): Result | null {
    this.t += dt;
    const o = this.off;
    if (this.tahap === 'tubi') {
      const ph = (this.t % REP_SEC) / REP_SEC;
      const k = ph < 0.5 ? ph * 2 : (1 - ph) * 2;       // 0 top → 1 bottom → 0 top
      this.pushUp(o, dt, k);
      const n = Math.min(REPS, Math.floor(this.t / REP_SEC));
      if (n !== this.reps) { this.reps = n; this.caption(`Tubi: ${n} / ${REPS}`, ''); }
      if (this.t >= REPS * REP_SEC) { this.stand(o); this.tahap = 'balak'; this.t = 0; this.caption('Angkat kayu balak', 'Askar mengangkat kayu balak dan bergerak ke hadapan.'); this.holdLog(o); }
      return null;
    }
    if (this.tahap === 'balak') {
      if (this.t < 2) { o.speed = 0; o.sync(dt); return null; }     // lift the log first
      const tgt = this.balakKe === 'jauh' ? this.far : this.start;
      const dx = tgt.x - o.pos.x, dz = tgt.z - o.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.6) {
        if (this.balakKe === 'jauh') { this.balakKe = 'pulang'; } else { this.balakOk = true; this.dropLog(o); this.tahap = 'lari'; this.t = 0; this.ang0 = this.ang = Math.atan2(o.pos.z - PADANG.z, o.pos.x - PADANG.x); this.caption('Lari keliling padang', `Lari ${LAPS} pusingan.`); }
        o.sync(dt); return null;
      }
      o.move(dt, dx / d * 0.9, dz / d * 0.9, false, this.world); o.sync(dt);
      if (this.t > 30) { this.balakOk = false; this.dropLog(o); this.tahap = 'lari'; this.t = 0; this.ang0 = this.ang = Math.atan2(o.pos.z - PADANG.z, o.pos.x - PADANG.x); this.caption('Lari keliling padang', `Lari ${LAPS} pusingan.`); }
      return null;
    }
    if (this.tahap === 'lari') {
      // run along a circle round the padang
      this.ang += dt * (5 / PADANG.r);           // about 5 m/s
      const n = Math.floor((this.ang - this.ang0) / (Math.PI * 2));
      if (n !== this.laps) { this.laps = n; this.caption(`Pusingan: ${Math.min(n, LAPS)} / ${LAPS}`, ''); }
      const tx = PADANG.x + Math.cos(this.ang) * PADANG.r, tz = PADANG.z + Math.sin(this.ang) * PADANG.r;
      const dx = tx - o.pos.x, dz = tz - o.pos.z, d = Math.hypot(dx, dz) || 1;
      o.move(dt, dx / d * RUN, dz / d * RUN, true, this.world); o.sync(dt);
      if (this.laps >= LAPS || this.t > 70) { this.tahap = 'selesai'; return this.result(); }
      return null;
    }
    return this.result();
  }

  end(): void {
    this.freeze(this.idx, false);
    const o = this.off;
    this.dropLog(o);
    o.ovr = null; o.root.rotation.x = 0; o.root.position.y = 0; o.pose = 'bebas';
  }

  /** one push-up pose, the same as the fitness test's */
  private pushUp(o: Soldier, dt: number, k: number): void {
    o.speed = 0; o.pose = 'bebas'; o.sync(dt);
    const tilt = 0.42 - k * 0.27;
    o.root.rotation.x = Math.PI / 2 - tilt; o.root.position.y = 0.1;
    o.ovr = { a: -(Math.PI / 2 - tilt) - k * 0.55, f: -k * 1.5, za: 0.3, hip: 0, knee: 0, torso: 0 };
  }

  private stand(o: Soldier): void {
    o.ovr = null; o.root.rotation.x = 0; o.root.position.y = 0; o.pose = 'bebas';
  }

  /** a rough log across the shoulders, arms forward (the carry pose is not yet checked by eye) */
  private holdLog(o: Soldier): void {
    const log = new Group();
    const body = new Mesh(new CylinderGeometry(0.11, 0.11, 1.5, 10), new MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.9 }));
    body.rotation.z = Math.PI / 2; log.add(body);
    log.position.set(0, 0.3, 0.2);
    o.torso.add(log); this.log = log;
    o.ovr = { a: -1.4, f: -0.3, za: 0.3, hip: 0, knee: 0, torso: 0 };
  }

  private dropLog(o: Soldier): void {
    if (!this.log) return;
    o.torso.remove(this.log);
    this.log.traverse(x => { if (x instanceof Mesh) { x.geometry.dispose(); (x.material as MeshStandardMaterial).dispose(); } });
    this.log = undefined;
    o.ovr = null;
  }

  private caption(title: string, sub: string): void {
    this.c.hud.innerHTML = `<div class="denda"><b>Denda kawad</b><span>${title}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  }

  private result(): Result {
    const tubi = this.reps / REPS, lari = Math.min(this.laps, LAPS) / LAPS;
    const score = Math.round(tubi * 40 + (this.balakOk ? 30 : 0) + lari * 30);
    return {
      score, title: score >= 70 ? 'Denda kawad selesai' : 'Denda kawad tamat dengan kurang',
      lines: [`Tubi ${this.reps} / ${REPS}`, `Kayu balak: ${this.balakOk ? 'diangkat dan dibawa' : 'tidak selesai'}`, `Lari ${Math.min(this.laps, LAPS)} / ${LAPS} pusingan`],
      stats: { disiplin: score >= 70 ? 2 : 1, kepimpinan: 1 },
      energy: 8,
    };
  }
}
