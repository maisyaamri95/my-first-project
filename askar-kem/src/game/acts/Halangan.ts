import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Scene, TorusGeometry, Vector3,
} from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';

// Latihan halangan (obstacle course): a 110 m lane south of the running track,
// eight stations, each a different input. Falling costs time; the clock is everything.

export const COURSE = { x0: 0, z: -122, len: 112 };
const PAR = 95; // seconds for a clean, decent run

type Kind = 'tayar' | 'tembok' | 'kawat' | 'titian' | 'parit' | 'tali' | 'paya' | 'tangga';
interface Station { kind: Kind; s: number; len: number; name: string }
export const STATIONS: Station[] = [
  { kind: 'tayar', s: 8, len: 6, name: 'Larian tayar' },
  { kind: 'tembok', s: 20, len: 1.5, name: 'Tembok 2.4 m' },
  { kind: 'kawat', s: 30, len: 9, name: 'Kawat berduri' },
  { kind: 'titian', s: 46, len: 10, name: 'Titian tinggi' },
  { kind: 'parit', s: 62, len: 3.5, name: 'Lompat parit' },
  { kind: 'tali', s: 72, len: 1.5, name: 'Panjat tali' },
  { kind: 'tangga', s: 82, len: 7, name: 'Tangga gantung' },
  { kind: 'paya', s: 96, len: 8, name: 'Paya lumpur' },
];

const wx = (s: number) => COURSE.x0 + s;

/** the permanent course, visible in free roam too */
export function buildCourse(scene: Scene): void {
  const g = new Group();
  const M = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
  const dirt = M({ color: 0x8a6f4c, roughness: 1 });
  const wood = M({ color: 0x7a5a36, roughness: 0.85 });
  const dark = M({ color: 0x2a2a28, roughness: 0.9 });
  const rope = M({ color: 0xb89b62, roughness: 0.95 });
  const wire = M({ color: 0x8a8a8a, metalness: 0.7, roughness: 0.4 });
  const mud = M({ color: 0x3a2e1f, roughness: 0.25, metalness: 0.15 });
  const water = M({ color: 0x2f3a2c, roughness: 0.1, metalness: 0.3 });
  const red = M({ color: 0xb8302a, roughness: 0.6 });
  const add = (m: Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const z = COURSE.z;
  const lane = new Mesh(new PlaneGeometry(COURSE.len + 10, 7), dirt); lane.rotation.x = -Math.PI / 2; lane.position.set(wx(COURSE.len / 2), 0.012, z); lane.receiveShadow = true; g.add(lane);
  // start / finish posts
  for (const s of [0, COURSE.len]) {
    for (const dz of [-3.2, 3.2]) add(new Mesh(new BoxGeometry(0.25, 3.4, 0.25), s ? red : wood), wx(s), 1.7, z + dz);
    add(new Mesh(new BoxGeometry(0.25, 0.6, 6.6), s ? red : wood), wx(s), 3.3, z);
  }
  for (const st of STATIONS) {
    const x = wx(st.s);
    if (st.kind === 'tayar') {
      const tg = new TorusGeometry(0.42, 0.14, 8, 18).rotateX(Math.PI / 2);
      for (let i = 0; i < 6; i++) for (const dz of [-0.55, 0.55]) add(new Mesh(tg, dark), x + i + (dz > 0 ? 0.5 : 0), 0.14, z + dz);
    }
    if (st.kind === 'tembok') {
      add(new Mesh(new BoxGeometry(0.35, 2.4, 4), wood), x + 0.6, 1.2, z);
      for (const dz of [-2.1, 2.1]) add(new Mesh(new BoxGeometry(0.4, 2.6, 0.2), wood), x + 0.6, 1.3, z + dz);
    }
    if (st.kind === 'kawat') {
      for (let i = 0; i <= st.len; i += 1.5) for (const dz of [-1.5, 1.5]) add(new Mesh(new CylinderGeometry(0.05, 0.05, 0.7, 6), wood), x + i, 0.35, z + dz);
      for (let k = 0; k < 6; k++) add(new Mesh(new CylinderGeometry(0.012, 0.012, 3, 4).rotateX(Math.PI / 2), wire), x + k * (st.len / 5), 0.6, z);
      for (const dz of [-1.5, 1.5]) add(new Mesh(new CylinderGeometry(0.012, 0.012, st.len, 4).rotateZ(Math.PI / 2), wire), x + st.len / 2, 0.62, z + dz);
      const mm = new Mesh(new PlaneGeometry(st.len, 3), mud); mm.rotation.x = -Math.PI / 2; mm.position.set(x + st.len / 2, 0.02, z); g.add(mm);
    }
    if (st.kind === 'titian') {
      add(new Mesh(new BoxGeometry(st.len, 0.12, 0.22), wood), x + st.len / 2, 1.5, z);
      for (let i = 0; i <= st.len; i += st.len / 3) add(new Mesh(new BoxGeometry(0.18, 1.5, 0.18), wood), x + i, 0.75, z);
      add(new Mesh(new BoxGeometry(1.2, 0.12, 0.5).rotateZ(0.45), wood), x - 0.55, 0.75, z);
    }
    if (st.kind === 'parit') {
      const w = new Mesh(new PlaneGeometry(st.len, 4.5), water); w.rotation.x = -Math.PI / 2; w.position.set(x + st.len / 2, 0.025, z); g.add(w);
      for (const dx of [0, st.len]) add(new Mesh(new BoxGeometry(0.2, 0.15, 4.6), wood), x + dx, 0.07, z);
    }
    if (st.kind === 'tali') {
      for (const dz of [-1.4, 1.4]) add(new Mesh(new BoxGeometry(0.25, 6, 0.25), wood), x + 0.6, 3, z + dz);
      add(new Mesh(new BoxGeometry(0.25, 0.25, 3.1), wood), x + 0.6, 6, z);
      add(new Mesh(new CylinderGeometry(0.035, 0.035, 5.6, 6), rope), x + 0.6, 3.1, z);
      add(new Mesh(new BoxGeometry(0.9, 0.06, 0.9), red), x + 0.6, 6.15, z).castShadow = false;
    }
    if (st.kind === 'tangga') {
      for (const dz of [-0.45, 0.45]) add(new Mesh(new BoxGeometry(st.len, 0.08, 0.08), wire), x + st.len / 2, 2.4, z + dz);
      for (let i = 0; i <= st.len; i += 0.5) add(new Mesh(new CylinderGeometry(0.025, 0.025, 0.9, 6).rotateX(Math.PI / 2), wire), x + i, 2.4, z);
      for (const dx of [0, st.len]) for (const dz of [-0.6, 0.6]) add(new Mesh(new BoxGeometry(0.15, 2.5, 0.15), wood), x + dx, 1.25, z + dz);
    }
    if (st.kind === 'paya') {
      const m = new Mesh(new PlaneGeometry(st.len, 5), mud); m.rotation.x = -Math.PI / 2; m.position.set(x + st.len / 2, 0.03, z); g.add(m);
    }
  }
  scene.add(g);
}

const HELP: Record<Kind, [string, string]> = {
  tayar: ['Tekan <b>A</b> dan <b>D</b> berselang-seli, kaki dalam tayar', 'Tekan <b>◀</b> dan <b>▶</b> berselang-seli'],
  tembok: ['Tekan <b>SPACE</b> bertubi-tubi untuk panjat', 'Ketik <b>PANJAT</b> bertubi-tubi'],
  kawat: ['Merangkak: <b>A</b> / <b>D</b> berselang-seli. Jangan angkat kepala!', 'Merangkak: <b>◀</b> / <b>▶</b> berselang-seli'],
  titian: ['Penanda putih = berat badan. Jaga dalam hijau dengan <b>A</b> / <b>D</b>. <b>W</b> = langkah laju', 'Penanda putih = berat badan. Jaga dalam hijau dengan <b>◀</b> / <b>▶</b> (tekan atau tahan). <b>LARI</b> = langkah laju'],
  parit: ['Tekan <b>SPACE</b> bila penanda dalam zon hijau', 'Ketik <b>LOMPAT</b> bila penanda dalam zon hijau'],
  tali: ['Tangan kiri, tangan kanan: <b>A</b> / <b>D</b> berselang-seli', 'Tangan kiri, kanan: <b>◀</b> / <b>▶</b> berselang-seli'],
  tangga: ['Ikut rentak: <b>A</b> / <b>D</b> bila bulatan menyala. Lambat sangat = jatuh', 'Ikut rentak: <b>◀</b> / <b>▶</b> bila bulatan menyala'],
  paya: ['Tekan <b>SPACE</b> bertubi-tubi untuk meredah lumpur', 'Ketik <b>PANJAT</b> bertubi-tubi untuk meredah'],
};

export class HalanganAct implements Activity {
  readonly id = 'halangan' as const;
  readonly name = 'Latihan halangan';
  ownsCamera = true;
  private s = -3;
  private speed = 0;
  private stamina = 100;
  private t = 0;
  private started = false;
  private countdown = 3;
  private cur: Station | null = null;
  private si = 0;           // next station index
  private prog = 0;         // 0..1 progress inside a station
  private lastSide = '';
  private bal = 0; private balV = 0;
  private holdL = false; private holdR = false; private wobbleT = 0;
  private jumpPh = 0;
  private beat = 0;
  private falls = 0;
  private penalty = 0;
  private stTimes: number[] = [];
  private stStart = 0;
  private stun = 0;
  private yell = 6;
  private stepT = 0;
  private pend: string[] = [];
  private hudEl!: HTMLElement;
  private sub!: HTMLElement;
  private camPos = new Vector3();
  private done = 0;

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.player.setDress('pt');
    c.player.place(wx(-3), COURSE.z, Math.PI / 2);
    c.npcs.forEach(n => { n.root.visible = false; });
    this.hudEl = el(`<div class="act-run">
      <div class="pill big"><small>Masa</small><b id="hlT">0.0</b></div>
      <div class="pill big"><small>Halangan</small><b id="hlN">0/${STATIONS.length}</b></div>
      <div class="pill big"><small>Jatuh</small><b id="hlF">0</b></div>
      <div class="bar-l"><small>Stamina</small><div class="bar"><i id="hlS"></i></div></div>
      <p class="hint" id="hlH">Bersedia di garisan mula…</p>
      <div id="hlSub" class="hl-sub"></div>
    </div>`);
    c.hud.appendChild(this.hudEl);
    this.sub = this.hudEl.querySelector('#hlSub') as HTMLElement;
    if (c.input.touch) {
      // the arrows also count while held (for the beam), not only on the tap
      const bl = padBtn(c, '◀', () => { this.pend.push('KeyA'); this.holdL = true; });
      const br = padBtn(c, '▶', () => { this.pend.push('KeyD'); this.holdR = true; });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
        bl.addEventListener(ev, () => { this.holdL = false; });
        br.addEventListener(ev, () => { this.holdR = false; });
      }
      padBtn(c, 'PANJAT / LOMPAT', () => this.pend.push('Space'), 'sm');
      const r = document.createElement('button'); r.textContent = 'LARI'; r.className = 'hot'; c.input.hold(r, 'run'); c.pad.appendChild(r);
    }
    c.toast('Latihan halangan! 8 halangan, masa sasaran 1:35. Jatuh = tambah masa.');
  }

  private key(code: string): boolean {
    const i = this.pend.indexOf(code);
    if (i >= 0) { this.pend.splice(i, 1); return true; }
    return this.c.input.pressed(code);
  }
  private hint(h: string): void { (this.hudEl.querySelector('#hlH') as HTMLElement).innerHTML = h; }
  private help(k: Kind): string { return HELP[k][this.c.input.touch ? 1 : 0]; }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    c.npcs.forEach(n => { n.root.visible = false; });
    if (this.done) { this.done += dt; this.place(dt); if (this.done > 2.2) return this.finish(); return null; }
    if (!this.started) {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      if (Math.ceil(this.countdown) !== before && this.countdown > 0) { c.sfx.beep(660, 0.15); this.hint(`<b style="font-size:26px">${Math.ceil(this.countdown)}</b>`); }
      if (this.countdown <= 0) { this.started = true; c.sfx.whistle(true); c.sfx.say('Gerak! Gerak! Jangan berhenti!'); this.hint(inp.touch ? 'Tahan <b>LARI</b> ke halangan pertama!' : 'Tahan <b>W</b> (atau <b>Shift</b> pecut) ke halangan pertama!'); }
      this.place(dt); this.pend.length = 0;
      return null;
    }
    this.t += dt;
    if (this.stun > 0) { this.stun -= dt; this.place(dt); this.pend.length = 0; if (this.stun <= 0) { this.hint(this.help(this.cur!.kind)); } return null; }

    if (!this.cur) {
      // running between stations
      const go = inp.down('KeyW', 'ArrowUp') || inp.joyY > 0.3 || inp.run();
      const sprint = inp.run() && this.stamina > 5;
      const want = go ? (sprint ? 6.2 : 4.2) : 0;
      this.speed += clamp(want - this.speed, -10 * dt, 5 * dt);
      this.stamina = clamp(this.stamina + (sprint && go ? -12 : go ? 2 : 10) * dt, 0, 100);
      this.s += this.speed * dt;
      const nx = STATIONS[this.si];
      if (nx && this.s >= nx.s) {
        this.s = nx.s; this.speed = 0; this.cur = nx; this.prog = 0; this.lastSide = ''; this.bal = 0; this.balV = 0; this.jumpPh = 0; this.beat = 0;
        this.stStart = this.t;
        this.hint(`<b>${nx.name.toUpperCase()}</b> · ${this.help(nx.kind)}`);
        c.sfx.beep(990, 0.08);
      }
      if (!nx && this.s >= COURSE.len) { this.done = 0.001; c.sfx.whistle(true); c.sfx.cheer(); }
      if (this.speed > 1) { this.stepT += dt * this.speed; if (this.stepT > 1.5) { this.stepT = 0; c.sfx.step(this.speed > 4.5, 'gravel'); } }
    } else this.station(dt);

    // tired = slow at stations
    this.yell -= dt;
    if (this.yell <= 0) { this.yell = 9 + Math.random() * 5; if (this.t - this.stStart > 6 || this.speed < 1) c.sfx.say(Math.random() < 0.5 ? 'Gerak! Gerak! Jangan berhenti!' : 'Lagi laju! Ayuh!'); }
    c.sfx.breath(0.35 + (1 - this.stamina / 100) * 0.6, 0.6 + this.speed * 0.06, dt);
    this.place(dt);
    this.drawHud();
    this.pend.length = 0;
    return null;
  }

  /** alternate left/right presses; returns true on a good alternate press */
  private alt(): boolean {
    for (const k of ['KeyA', 'KeyD']) if (this.key(k)) {
      if (k !== this.lastSide) { this.lastSide = k; return true; }
      this.stamina = Math.max(0, this.stamina - 2); this.c.sfx.bad(); return false;
    }
    return false;
  }

  private station(dt: number): void {
    const c = this.c, st = this.cur!, inp = c.input;
    const tiredK = 0.55 + this.stamina / 220;
    let html = '';
    switch (st.kind) {
      case 'tayar': case 'kawat': case 'tali': {
        const need = st.kind === 'tayar' ? 12 : st.kind === 'kawat' ? 16 : 14;
        if (this.alt()) { this.prog += 1 / need * tiredK * 1.2; this.stamina -= st.kind === 'tali' ? 3.2 : 1.6; c.sfx.step(false, st.kind === 'kawat' ? 'jungle' : 'gravel', 0.8); if (st.kind === 'tali') c.sfx.beep(300 + this.prog * 400, 0.03); }
        html = `<div class="bar wide"><i style="width:${Math.min(100, this.prog * 100)}%"></i></div>`;
        if (st.kind === 'tali' && this.stamina <= 0) this.fall('Tangan tak kuat lagi! Anda tergelincir dari tali. +6 s', 6);
        break;
      }
      case 'tembok': case 'paya': {
        const need = st.kind === 'tembok' ? 11 : 18;
        if (this.key('Space') || this.key('KeyW')) { this.prog += 1 / need * tiredK * 1.15; this.stamina -= st.kind === 'tembok' ? 2.4 : 1.4; st.kind === 'paya' ? c.sfx.splash(0.4) : c.sfx.step(false, 'wood'); }
        if (st.kind === 'tembok') this.prog = Math.max(0, this.prog - dt * 0.12); // slide back if you hesitate
        html = `<div class="bar wide"><i style="width:${Math.min(100, this.prog * 100)}%"></i></div>`;
        break;
      }
      case 'titian': {
        // the white marker is where your weight is: ◀/A shifts it left, ▶/D shifts it right.
        // Keep it in the green. Holding W/LARI walks faster but wobbles more; without it you
        // still edge forward slowly.
        const go = inp.down('KeyW', 'ArrowUp') || inp.run() || inp.joyY > 0.3;
        const steer = clamp((inp.down('KeyD', 'ArrowRight') || this.holdR ? 1 : 0) - (inp.down('KeyA', 'ArrowLeft') || this.holdL ? 1 : 0) + (Math.abs(inp.joyX) > 0.25 ? inp.joyX : 0), -1, 1);
        if (this.key('KeyD') || this.key('ArrowRight')) this.balV += 0.45;
        if (this.key('KeyA') || this.key('ArrowLeft')) this.balV -= 0.45;
        const drift = Math.sin(this.t * 1.3) * 0.5 + Math.sin(this.t * 3.1 + 1) * 0.35 + (Math.random() - 0.5) * 2;
        this.balV += (drift * (go ? 2.6 : 1.6) + this.bal * 1.6 + steer * 3.4) * dt;
        this.balV *= 1 - Math.min(0.9, dt * 2.6);
        this.bal += this.balV * dt;
        this.prog += dt / (go ? 4.5 : 9) * tiredK;
        if (Math.abs(this.bal) > 0.7) { this.wobbleT -= dt; if (this.wobbleT <= 0) { this.wobbleT = 0.45; c.sfx.beep(520, 0.04); } }
        const side = this.bal > 0.25 ? 'Condong ke kanan → tekan A / ◀' : this.bal < -0.25 ? 'Condong ke kiri → tekan D / ▶' : 'Stabil. Teruskan!';
        html = `<div class="balance"><i style="left:${50 + clamp(this.bal, -1, 1) * 46}%"></i></div><small class="bal-tip">${side}</small>`;
        if (Math.abs(this.bal) > 1.1) { this.fall('Hilang imbangan, jatuh dari titian! Naik semula. +6 s', 6); this.prog = Math.max(0, this.prog - 0.25); this.bal = 0; this.balV = 0; }
        break;
      }
      case 'parit': {
        this.jumpPh += dt * (1.6 + this.falls * 0.1);
        const m = (Math.sin(this.jumpPh * 2.4) + 1) / 2; // 0..1
        const zone = [0.62, 0.86];
        html = `<div class="timing"><b style="left:${zone[0] * 100}%;width:${(zone[1] - zone[0]) * 100}%"></b><i style="left:${m * 100}%"></i></div>`;
        if (this.key('Space') || this.key('KeyW')) {
          if (m >= zone[0] && m <= zone[1]) { this.prog = 1; c.sfx.land(); }
          else { c.sfx.splash(0.9); this.fall('Tak sampai! Anda jatuh ke dalam parit. Basah kuyup. +7 s', 7); }
        }
        break;
      }
      case 'tangga': {
        this.beat += dt;
        const per = 0.75 - Math.min(0.2, this.prog * 0.2);
        const ph = this.beat / per;
        const lit = ph % 1 < 0.45;
        const side = Math.floor(ph) % 2 === 0 ? 'KeyA' : 'KeyD';
        html = `<div class="beats"><span class="${lit && side === 'KeyA' ? 'on' : ''}">${inp.touch ? '◀' : 'A'}</span><span class="${lit && side === 'KeyD' ? 'on' : ''}">${inp.touch ? '▶' : 'D'}</span></div><div class="bar wide"><i style="width:${this.prog * 100}%"></i></div>`;
        for (const k of ['KeyA', 'KeyD']) if (this.key(k)) {
          if (k === side && lit) { this.prog += 1 / 12; this.stamina -= 2.5; c.sfx.beep(500, 0.04); this.lastSide = k; }
          else { this.stamina -= 6; c.sfx.bad(); }
        }
        if (this.stamina <= 0) this.fall('Genggaman terlepas dari tangga gantung! +6 s', 6);
        break;
      }
    }
    this.stamina = clamp(this.stamina + 1.5 * dt, 0, 100);
    this.sub.innerHTML = html;
    if (this.prog >= 1) {
      this.stTimes.push(this.t - this.stStart);
      this.s = st.s + st.len; this.cur = null; this.si++; this.sub.innerHTML = '';
      c.sfx.ok();
      this.hint(this.si < STATIONS.length ? `Bagus! Lari ke <b>${STATIONS[this.si].name}</b>.` : 'Halangan terakhir selesai! <b>PECUT ke garisan penamat!</b>');
    }
  }

  private fall(msg: string, sec: number): void {
    this.falls++; this.penalty += sec; this.t += sec;
    this.stun = 1.4; this.stamina = Math.max(this.stamina, 35);
    this.c.sfx.land(); this.c.sfx.say('Lagi laju! Ayuh!'); this.c.toast(msg);
    this.hint('Bangun! Cuba lagi…');
  }

  private place(dt: number): void {
    const pl = this.c.player, st = this.cur;
    let x = wx(this.s), y = 0, sp = this.speed, prone = false, dz = 0;
    if (st) {
      const p = clamp(this.prog, 0, 1);
      sp = 0;
      switch (st.kind) {
        case 'tayar': x = wx(st.s + p * st.len); sp = 2.5; dz = Math.sin(p * 40) * 0.25; break;
        case 'kawat': x = wx(st.s + p * st.len); prone = true; break;
        case 'tembok': x = wx(st.s + (p > 0.85 ? 1.2 : 0)); y = p < 0.85 ? p / 0.85 * 1.7 : 1.7 - (p - 0.85) / 0.15 * 1.7; break;
        case 'titian': x = wx(st.s + p * st.len); y = 1.56; dz = this.bal * 0.12; sp = 1.2; break;
        case 'parit': x = wx(st.s - 0.6); break;
        case 'tali': x = wx(st.s + 0.45); y = p * 5.3; break;
        case 'tangga': x = wx(st.s + p * st.len); y = 0.55; break;
        case 'paya': x = wx(st.s + p * st.len); y = -0.25; sp = 1.2; break;
      }
      if (this.stun > 0) { y = 0; prone = true; if (st.kind === 'parit') { x = wx(st.s + 1.5); y = -0.35; } }
    }
    pl.pos.set(x, 0, COURSE.z + dz); pl.heading = pl.targetHeading = Math.PI / 2; pl.speed = sp;
    pl.pose = st && (st.kind === 'tali' || st.kind === 'tangga' || (st.kind === 'tembok' && this.prog < 0.85)) && this.stun <= 0 ? 'naik' : 'bebas';
    pl.sync(dt);
    pl.root.position.y = y;
    pl.root.rotation.x = prone ? -Math.PI / 2 + 0.12 : 0;
    if (prone) pl.root.position.y = y + 0.18;
    // camera: side-behind, a bit higher on tall stations
    const cam = this.c.camera, hy = y;
    this.camPos.set(x - 4.2, 2.4 + hy * 0.7, COURSE.z + 3.6);
    cam.position.lerp(this.camPos, 1 - Math.exp(-dt * 5));
    cam.lookAt(x + 2.2, 1 + hy * 0.8, COURSE.z);
  }

  private drawHud(): void {
    const q = (id: string) => this.hudEl.querySelector(id) as HTMLElement;
    q('#hlT').textContent = `${Math.floor(this.t / 60)}:${(this.t % 60).toFixed(1).padStart(4, '0')}`;
    q('#hlN').textContent = `${this.si}/${STATIONS.length}`;
    q('#hlF').textContent = String(this.falls);
    const sb = q('#hlS'); sb.style.width = this.stamina + '%'; sb.style.background = this.stamina < 25 ? '#ff3b2f' : '#3ee07a';
  }

  private finish(): Result {
    const t = this.t;
    const score = Math.round(clamp(100 - Math.max(0, t - PAR * 0.8) * 0.9 - this.falls * 4, 10, 100));
    const slow = this.stTimes.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0])[0];
    const mm = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
    const medal = t < 80 && this.falls === 0 ? 'Lencana Halangan Emas' : undefined;
    return {
      score,
      title: t <= PAR ? `Masa ${mm}: dalam sasaran!` : `Masa ${mm}`,
      lines: [
        `Masa keseluruhan: <b>${mm}</b> (sasaran 1:35) · jatuh ${this.falls} kali (+${this.penalty} s)`,
        slow ? `Paling lambat: ${STATIONS[slow[1]].name} (${slow[0].toFixed(1)} s). Latih lagi bahagian ini.` : '',
        medal ? 'Tanpa jatuh, bawah 1:20. Jurulatih PT terangguk-angguk.' : 'Bawah 1:20 tanpa jatuh untuk lencana emas.',
      ].filter(Boolean),
      stats: { kecergasan: score >= 80 ? 3 : score >= 55 ? 2 : 1, disiplin: this.falls === 0 ? 1 : 0 },
      energy: 30,
      medal,
    };
  }

  end(): void {
    const pl = this.c.player;
    pl.root.rotation.x = 0; pl.root.position.y = 0; pl.pose = 'bebas';
    this.c.sfx.breath(0);
    this.c.npcs.forEach(n => { n.root.visible = true; });
    this.c.input.btn = {};
  }
}
