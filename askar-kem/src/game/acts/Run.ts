import { Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el } from '../Activity';
import { trackPoint, TRACK_LEN } from '../../world/Camp';

// 2.4 km fitness run: one lap of the camp track stands for the full distance
// (distance and time on the HUD are scaled by the same factor).
const SCALE = 2400 / TRACK_LEN;
const PASS = 12 * 60;      // 12:00 to pass
const GOLD = 9 * 60 + 30;  // 9:30 gold

export class RunAct implements Activity {
  readonly id = 'larian' as const;
  readonly name = 'Larian 2.4 km';
  ownsCamera = true;
  private s = 0;
  private lane = 0;
  private stamina = 100;
  private maxSt = 100;
  private speed = 0;
  private shoutT = 12;
  private t = 0;
  private count = 3.5;
  private gassed = false;
  private rivals: { s: number; lane: number; pace: number; done: number }[] = [];
  private hudEl!: HTMLElement;
  private camPos = new Vector3();
  private finished = 0;

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    this.maxSt = (c.save.owned.includes('kasut') ? 125 : 100) * (c.save.energy < 25 ? 0.7 : 1);
    this.stamina = this.maxSt;
    this.lane = 0;
    c.npcs.forEach((n, i) => {
      if (i >= 5) { n.root.visible = false; return; }
      n.root.visible = true;
      const r = { s: -1.5 - (i % 2) * 1.2, lane: -2 + i, pace: 3.3 + ((i * 37) % 10) / 10 * 0.85, done: 0 };
      this.rivals.push(r);
    });
    this.hudEl = el(`<div class="act-run">
      <div class="pill big"><small>Masa</small><b id="rnT">0:00</b></div>
      <div class="pill big"><small>Jarak</small><b id="rnD">0.00 km</b></div>
      <div class="pill big"><small>Kedudukan</small><b id="rnP">-</b></div>
      <div class="bar-l"><small>Nafas</small><div class="bar"><i id="rnS"></i></div></div>
      <p class="hint">${c.input.touch ? 'Tahan <b>LARI</b> untuk jog, <b>PECUT</b> untuk laju, <b>◀ ▶</b> tukar lorong. Pelari di depan dipotong sendiri. Jaga nafas!' : 'Tahan <b>W</b> untuk jog, <b>Shift</b> untuk pecut, <b>A D</b> tukar lorong. Pelari di depan dipotong sendiri. Jaga nafas!'}</p>
    </div>`);
    c.hud.appendChild(this.hudEl);
    if (c.input.touch) {
      const pad = c.pad;
      const l = document.createElement('button'); l.textContent = '◀'; l.className = 'sm'; c.input.hold(l, 'laneL'); pad.appendChild(l);
      const r = document.createElement('button'); r.textContent = '▶'; r.className = 'sm'; c.input.hold(r, 'laneR'); pad.appendChild(r);
      const a = document.createElement('button'); a.textContent = 'LARI'; c.input.hold(a, 'jog'); pad.appendChild(a);
      const b = document.createElement('button'); b.textContent = 'PECUT'; c.input.hold(b, 'run'); b.className = 'hot'; pad.appendChild(b);
    }
    this.place();
    c.sfx.whistle();
    c.toast('Ke garisan mula. Tunggu wisel!');
  }

  private place(): void {
    const p = trackPoint(this.s);
    const pl = this.c.player;
    pl.pos.set(p.x + p.nx * this.lane, 0, p.z + p.nz * this.lane);
    pl.heading = pl.targetHeading = p.h;
    this.c.npcs.slice(0, 5).forEach((n, i) => {
      const r = this.rivals[i];
      const q = trackPoint(r.s);
      n.pos.set(q.x + q.nx * r.lane, 0, q.z + q.nz * r.lane); n.heading = n.targetHeading = q.h;
    });
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    if (this.count > 0) {
      this.count -= dt;
      const n = Math.ceil(this.count);
      const h = this.hudEl.querySelector('.hint') as HTMLElement;
      if (this.count > 0 && n <= 3) h.innerHTML = `<b class="huge">${n}</b>`;
      if (this.count <= 0) { c.sfx.whistle(true); h.textContent = 'LARI!'; }
      this.place(); this.cam(dt, true);
      c.player.speed = 0; c.player.sync(dt); c.npcs.slice(0, 5).forEach(n => { n.speed = 0; n.sync(dt); });
      return null;
    }
    this.t += dt;
    // player pace
    const jog = inp.down('KeyW', 'ArrowUp') || !!inp.btn.jog || (inp.joyY > 0.3);
    const sprint = inp.run() && !this.gassed;
    let want = 1.6;
    if (jog || sprint) want = sprint ? 6.0 : 4.0;
    if (this.gassed) want = Math.min(want, 1.8);
    if (this.finished) want = 1.2;
    this.speed += clamp(want - this.speed, -3 * dt, 2.5 * dt);
    if (this.speed > 4.6) this.stamina -= 7 * dt;
    else if (this.speed > 2.5) this.stamina -= 0.8 * dt * (c.save.energy < 25 ? 1.5 : 1);
    else this.stamina += 9 * dt;
    this.stamina = clamp(this.stamina, 0, this.maxSt);
    if (this.stamina <= 0 && !this.gassed) { this.gassed = true; c.toast('Pancit! Jalan dulu, ambil nafas.'); }
    if (this.gassed && this.stamina > this.maxSt * 0.3) this.gassed = false;
    const steer = (inp.down('KeyA', 'ArrowLeft') || inp.btn.laneL ? 1 : 0) - (inp.down('KeyD', 'ArrowRight') || inp.btn.laneR ? 1 : 0) + (inp.joyX ? -inp.joyX : 0);
    this.lane = clamp(this.lane - steer * 2.6 * dt, -2.6, 2.6);
    // a runner just ahead in the same lane: step round them when pushing on (auto overtake), else sit behind
    const blocker = this.rivals.find(r => { const gap = r.s - this.s; return gap > 0 && gap < 2 && Math.abs(r.lane - this.lane) < 0.8; });
    if (blocker && (jog || sprint) && !steer) {
      const free = (L: number) => L >= -2.6 && L <= 2.6 && !this.rivals.some(o => o !== blocker && Math.abs(o.s - this.s) < 2.5 && Math.abs(o.lane - L) < 0.8);
      const opts = [blocker.lane + 1.3, blocker.lane - 1.3, blocker.lane + 2.2, blocker.lane - 2.2].filter(free).sort((x, y) => Math.abs(x - this.lane) - Math.abs(y - this.lane));
      if (opts.length) this.lane += clamp(opts[0] - this.lane, -3.2 * dt, 3.2 * dt);
    }
    for (const r of this.rivals) {
      const gap = r.s - this.s;
      if (gap > 0 && gap < 0.9 && Math.abs(r.lane - this.lane) < 0.5) this.speed = Math.min(this.speed, r.pace);
    }
    this.s += this.speed * dt;
    for (const r of this.rivals) {
      if (r.done) { r.s += 1.2 * dt; continue; }
      const fade = r.s > TRACK_LEN * 0.6 ? 0.92 : 1;
      r.s += r.pace * fade * dt;
      if (r.s >= TRACK_LEN) r.done = this.t;
    }
    this.place();
    // animate
    const pl = c.player;
    pl.speed = this.speed; pl.sync(dt);
    c.npcs.slice(0, 5).forEach((n, i) => { n.speed = this.rivals[i].done ? 1.2 : this.rivals[i].pace; n.sync(dt); });
    if (pl.stepped) c.sfx.step(this.speed > 3, 'gravel');
    c.npcs.slice(0, 5).forEach(n => { if (n.stepped && Math.hypot(n.pos.x - pl.pos.x, n.pos.z - pl.pos.z) < 12) c.sfx.step(true, 'gravel', 0.35); });
    c.sfx.breath(this.speed > 2 ? Math.min(1, 0.35 + (1 - this.stamina / this.maxSt) * 0.9) : 0.2, 0.55 + this.speed * 0.08, dt);
    this.shoutT -= dt;
    if (this.shoutT <= 0 && this.speed < 3 && this.t > 8) { this.shoutT = 25; c.sfx.say('Lagi laju! Ayuh!'); }
    this.cam(dt, false);
    // HUD
    const shownT = this.t * SCALE;
    const pos = 1 + this.rivals.filter(r => r.s > this.s).length;
    (this.hudEl.querySelector('#rnT') as HTMLElement).textContent = fmtRun(shownT);
    (this.hudEl.querySelector('#rnD') as HTMLElement).textContent = (Math.min(this.s, TRACK_LEN) * SCALE / 1000).toFixed(2) + ' km';
    (this.hudEl.querySelector('#rnP') as HTMLElement).textContent = `${pos}/6`;
    const sb = this.hudEl.querySelector('#rnS') as HTMLElement;
    sb.style.width = (this.stamina / this.maxSt * 100) + '%';
    sb.style.background = this.gassed ? '#ff3b2f' : this.stamina < this.maxSt * 0.3 ? '#ff9a2a' : '#3ee07a';
    if (this.s >= TRACK_LEN && !this.finished) {
      this.finished = this.t;
      c.sfx.whistle();
    }
    if (this.finished && this.t - this.finished > 1.6) {
      const time = this.finished * SCALE;
      const score = Math.round(clamp(100 - (time - 8 * 60) / (6 * 60) * 70, 15, 100));
      const pass = time <= PASS;
      const res: Result = {
        score,
        title: pass ? 'Lulus ujian larian!' : 'Gagal masa larian',
        lines: [`Masa 2.4 km: <b>${fmtRun(time)}</b> (lulus bawah 12:00)`, `Kedudukan: ${pos} daripada 6`],
        stats: { kecergasan: Math.round((score - 40) / 6), disiplin: pass ? 1 : 0 },
        energy: 25,
      };
      if (time <= GOLD) res.medal = 'Lencana Kecergasan Emas';
      return res;
    }
    return null;
  }

  private cam(dt: number, snap: boolean): void {
    const pl = this.c.player, cam = this.c.camera;
    const h = pl.heading;
    this.camPos.set(pl.pos.x - Math.sin(h) * 4.4 + Math.cos(h) * 1.2, 2.2, pl.pos.z - Math.cos(h) * 4.4 - Math.sin(h) * 1.2);
    if (snap) cam.position.copy(this.camPos); else cam.position.lerp(this.camPos, 1 - Math.exp(-dt * 6));
    cam.lookAt(pl.pos.x + Math.sin(h) * 3, 1.2, pl.pos.z + Math.cos(h) * 3);
  }

  end(): void {
    this.c.sfx.breath(0);
    this.c.npcs.forEach(n => { n.root.visible = true; });
    this.c.input.btn = {};
  }
}

export function fmtRun(sec: number): string {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
