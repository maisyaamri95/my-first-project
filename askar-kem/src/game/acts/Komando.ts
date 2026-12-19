import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { trackPoint, TRACK_LEN } from '../../world/Camp';

// Pemilihan Pasukan Khas (special forces selection), compressed:
// 1) load march with a cut-off pacer and obstacles on the track,
// 2) memory test under pressure, 3) the "bell": ring it and you quit.

const LAPS = 1.5;
const DIST = LAPS * TRACK_LEN;
const SHOWN_KM = 16;

interface Obstacle { s: number; kind: 'tembok' | 'kawat' | 'paya'; mesh: Group; done: boolean; ok: boolean }
const OB_INFO = {
  tembok: { text: 'TEMBOK! Tekan <b>SPACE</b> untuk panjat', key: 'Space', need: 1 },
  kawat: { text: 'KAWAT BERDURI! Tahan <b>S</b> untuk merangkak', key: 'KeyS', need: 1 },
  paya: { text: 'PAYA! Tekan <b>W</b> berulang kali untuk meredah', key: 'KeyW', need: 7 },
} as const;

type Stage = 'march' | 'memory' | 'bell' | 'end';

export class KomandoAct implements Activity {
  readonly id = 'komando' as const;
  readonly name = 'Pemilihan Pasukan Khas';
  ownsCamera = true;
  private stage: Stage = 'march';
  private s = 0;
  private pacer = -8;
  private speed = 0;
  private shoutT = 10;
  private stamina = 100;
  private water = 3;
  private t = 0; private st = 0;
  private obs: Obstacle[] = [];
  private cur: Obstacle | null = null;
  private obPress = 0; private obT = 0;
  private cut = false;
  private code = '';
  private memOk = false;
  private rang = false;
  private bellHold = 0;
  private hudEl!: HTMLElement;
  private grp = new Group();
  private camPos = new Vector3();
  private pending: string | null = null;
  private lastStep = 0;
  private obOk = 0;

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.npcs.forEach((n, i) => { n.root.visible = i === 0; });
    c.player.setDress('tempur'); c.player.pack.visible = true;
    // instructor pacer: NPC 0 marches at the cut-off pace
    const p0 = c.npcs[0]; p0.setDress('pt'); p0.pose = 'bebas';
    const wood = new MeshStandardMaterial({ color: 0x7a5a36, roughness: 0.9 });
    const wire = new MeshStandardMaterial({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
    const mud = new MeshStandardMaterial({ color: 0x3f3424, roughness: 0.3, metalness: 0.1 });
    const kinds: Obstacle['kind'][] = ['tembok', 'kawat', 'paya', 'tembok', 'kawat', 'paya'];
    kinds.forEach((kind, i) => {
      const s = 60 + i * (DIST - 120) / (kinds.length - 1);
      const g = new Group();
      if (kind === 'tembok') { const w = new Mesh(new BoxGeometry(5.5, 1.8, 0.4), wood); w.position.y = 0.9; w.castShadow = true; g.add(w); }
      if (kind === 'kawat') {
        for (const x of [-2.6, 2.6]) for (const z of [-1.5, 1.5]) { const p = new Mesh(new CylinderGeometry(0.05, 0.05, 0.7, 6), wood); p.position.set(x, 0.35, z); g.add(p); }
        for (let k = 0; k < 5; k++) { const w = new Mesh(new CylinderGeometry(0.01, 0.01, 5.4, 4).rotateZ(Math.PI / 2), wire); w.position.set(0, 0.6, -1.5 + k * 0.75); g.add(w); }
      }
      if (kind === 'paya') { const m = new Mesh(new PlaneGeometry(5.6, 6), mud); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; g.add(m); }
      const q = trackPoint(s % TRACK_LEN);
      g.position.set(q.x, 0, q.z); g.rotation.y = q.h;
      this.grp.add(g);
      this.obs.push({ s, kind, mesh: g, done: false, ok: false });
    });
    c.scene.add(this.grp);
    this.hudEl = el(`<div class="act-run">
      <div class="pill big"><small>Masa</small><b id="kmT">0:00</b></div>
      <div class="pill big"><small>Jarak</small><b id="kmD">0.0 / ${SHOWN_KM} km</b></div>
      <div class="pill big"><small>Air</small><b id="kmW">💧💧💧</b></div>
      <div class="pill big"><small>Jurulatih</small><b id="kmP">-</b></div>
      <div class="bar-l"><small>Stamina</small><div class="bar"><i id="kmS"></i></div></div>
      <p class="hint" id="kmH">${c.input.touch ? 'Tahan <b>JALAN</b> / <b>JOG</b>. Jangan biar jurulatih (pacer) potong anda.' : 'Tahan <b>W</b> jalan laju, <b>Shift</b> jog, <b>Q</b> minum air. Jangan biar jurulatih potong anda.'}</p>
    </div>`);
    c.hud.appendChild(this.hudEl);
    if (c.input.touch) {
      const a = document.createElement('button'); a.textContent = 'JALAN'; c.input.hold(a, 'jog'); c.pad.appendChild(a);
      const b = document.createElement('button'); b.textContent = 'JOG'; c.input.hold(b, 'run'); b.className = 'hot'; c.pad.appendChild(b);
      padBtn(c, 'AIR', () => { this.pending = 'Q'; }, 'sm');
      padBtn(c, 'HALANGAN', () => { this.pending = 'OB'; }, 'sm');
    }
    c.sfx.whistle(true);
    c.toast(`Kawad bebanan ${SHOWN_KM} km dengan beg 25 kg. Ikut atau potong jurulatih!`);
  }

  private hint(h: string): void { (this.hudEl.querySelector('#kmH') as HTMLElement).innerHTML = h; }

  update(dt: number): Result | null {
    const c = this.c;
    this.t += dt; this.st += dt;
    c.npcs.forEach((n, i) => { n.root.visible = i === 0 && this.stage === 'march'; });
    if (this.stage === 'march') this.march(dt);
    else if (this.stage === 'memory') this.memoryStage();
    else if (this.stage === 'bell') this.bellStage(dt);
    else if (this.stage === 'end' && this.st > 0.3) return this.finish();
    if (this.stage !== 'march') { c.player.speed = 0; c.player.sync(dt); this.cam(dt); }
    return null;
  }

  private march(dt: number): void {
    const c = this.c, inp = c.input;
    const pend = this.pending; this.pending = null;
    if ((inp.pressed('KeyQ') || pend === 'Q') && this.water > 0) { this.water--; this.stamina = Math.min(100, this.stamina + 30); c.sfx.ok(); }
    // obstacle in front?
    if (!this.cur) this.cur = this.obs.find(o => !o.done && o.s - this.s < 3 && o.s - this.s > -1) ?? null;
    let want = 1.5;
    if (this.cur) {
      const info = OB_INFO[this.cur.kind];
      this.hint(info.text);
      this.obT += dt;
      const hit = inp.pressed(info.key) || pend === 'OB' || (this.cur.kind === 'kawat' && (inp.down('KeyS') || !!inp.btn.jog));
      if (hit) { this.obPress++; c.sfx.step(true); }
      want = this.cur.kind === 'paya' ? 0.4 + this.obPress * 0.05 : 0;
      if (this.obPress >= info.need) {
        this.cur.done = true; this.cur.ok = this.obT < 3.5; if (this.cur.ok) this.obOk++;
        this.s = Math.max(this.s, this.cur.s + 1.2); this.stamina -= 8;
        c.sfx.stamp(); this.cur = null; this.obPress = 0; this.obT = 0;
        this.hint('Teruskan! Jaga stamina.');
      } else if (this.obT > 7) { this.cur.done = true; this.s = this.cur.s + 1.2; this.cur = null; this.obPress = 0; this.obT = 0; this.stamina -= 20; c.toast('Terkial-kial di halangan! Stamina jatuh.'); }
    } else {
      const walk = inp.down('KeyW', 'ArrowUp') || !!inp.btn.jog || inp.joyY > 0.3;
      const jog = inp.run() && this.stamina > 5;
      want = jog ? 3.6 : walk ? 2.4 : 1.2;
    }
    const tired = this.t / 120;
    this.speed += clamp(want - this.speed, -4 * dt, 2 * dt);
    if (this.speed > 3) this.stamina -= (9 + tired * 4) * dt; else if (this.speed > 2) this.stamina -= (1.2 + tired) * dt; else this.stamina += 6 * dt;
    this.stamina = clamp(this.stamina, 0, 100);
    if (this.stamina <= 0) this.speed = Math.min(this.speed, 1.3);
    this.s += this.speed * dt;
    // pacer: steady cut-off pace
    this.pacer += 2.35 * dt;
    if (this.pacer > this.s + 0.5 && !this.cut) { this.cut = true; c.sfx.bad(); c.toast('Jurulatih memotong anda. GAGAL had masa kawad bebanan!'); }
    // place soldiers
    const pl = c.player, p = trackPoint(this.s % TRACK_LEN);
    pl.pos.set(p.x + p.nx * -1, 0, p.z + p.nz * -1); pl.heading = pl.targetHeading = p.h; pl.speed = this.speed; pl.sync(dt);
    if (this.cur?.kind === 'kawat') pl.root.position.y = -0.55;
    const q = trackPoint(((this.pacer % TRACK_LEN) + TRACK_LEN) % TRACK_LEN), n0 = c.npcs[0];
    n0.pos.set(q.x + q.nx * 1.2, 0, q.z + q.nz * 1.2); n0.heading = n0.targetHeading = q.h; n0.speed = 2.35; n0.sync(dt);
    if (this.speed > 1.8) { this.lastStep += dt * this.speed; if (this.lastStep > 1.4) { this.lastStep = 0; c.sfx.step(this.speed > 3, 'gravel', 1.2); } }
    c.sfx.breath(this.speed > 1 ? Math.min(1, 0.45 + (1 - this.stamina / 100) * 0.8) : 0.25, 0.5 + this.speed * 0.1, dt);
    this.shoutT -= dt;
    if (this.shoutT <= 0 && this.s - this.pacer < 25 && !this.cut) { this.shoutT = 18; c.sfx.say('Gerak! Gerak! Jangan berhenti!'); }
    this.cam(dt);
    // HUD
    const shown = this.t * 6;
    (this.hudEl.querySelector('#kmT') as HTMLElement).textContent = `${Math.floor(shown / 3600)}:${String(Math.floor(shown / 60) % 60).padStart(2, '0')}`;
    (this.hudEl.querySelector('#kmD') as HTMLElement).textContent = `${(Math.min(this.s, DIST) / DIST * SHOWN_KM).toFixed(1)} / ${SHOWN_KM} km`;
    (this.hudEl.querySelector('#kmW') as HTMLElement).textContent = '💧'.repeat(this.water) || 'habis';
    const gap = this.s - this.pacer;
    (this.hudEl.querySelector('#kmP') as HTMLElement).innerHTML = gap > 0 ? `<span style="color:#3ee07a">+${Math.round(gap)} m</span>` : '<span style="color:#ff3b2f">POTONG</span>';
    const sb = this.hudEl.querySelector('#kmS') as HTMLElement; sb.style.width = this.stamina + '%'; sb.style.background = this.stamina < 25 ? '#ff3b2f' : '#3ee07a';
    if (this.s >= DIST) {
      c.sfx.whistle(); c.sfx.breath(0);
      this.stage = 'memory'; this.st = 0;
      this.code = Array.from({ length: 5 }, () => Math.floor(Math.random() * 10)).join(' ');
      this.showMemory();
    }
  }

  private showMemory(): void {
    const c = this.c;
    c.pad.innerHTML = '';
    this.hudEl.removeAttribute('class');
    this.hudEl.innerHTML = `<div class="card act-class"><small class="kicker">Ujian ingatan dalam keletihan</small>
      <h3>Jurulatih menjerit: "Hafal nombor ni! Kalau lupa, balik unit!"</h3>
      <p style="font:700 44px 'Chakra Petch';letter-spacing:8px;text-align:center;color:var(--yel)" id="kmCode">${this.code}</p>
      <p class="why" id="kmMsg">Nombor hilang dalam 4 saat…</p></div>`;
    c.sfx.say('Hafal nombor ini', 1);
  }

  private memoryStage(): void {
    if (this.st > 4 && this.hudEl.querySelector('#kmCode')) {
      const right = this.code.replace(/ /g, '');
      const wrong = () => { const a = right.split(''); const i = Math.floor(Math.random() * a.length); a[i] = String((+a[i] + 1 + Math.floor(Math.random() * 8)) % 10); return a.join(''); };
      const opts = [right, wrong(), wrong()].sort(() => Math.random() - 0.5);
      this.hudEl.innerHTML = `<div class="card act-class"><small class="kicker">Ujian ingatan</small>
        <h3>Sambil tekan tubi 20 kali, jurulatih tanya: "Apa nombor tadi?!"</h3>
        <div class="opts">${opts.map((o, i) => `<button data-o="${o}"><b>${'ABC'[i]}</b>${o.split('').join(' ')}</button>`).join('')}</div></div>`;
      this.hudEl.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => {
        this.memOk = b.dataset.o === right;
        b.classList.add(this.memOk ? 'ok' : 'no');
        this.c.sfx[this.memOk ? 'ok' : 'bad']();
        setTimeout(() => this.startBell(), 700);
      });
    }
  }

  private startBell(): void {
    this.stage = 'bell'; this.st = 0;
    this.hudEl.innerHTML = `<div class="card act-class"><small class="kicker">Malam ketiga · tidak tidur · hujan</small>
      <h3 id="kmB">Anda basah, lapar dan menggigil. Di tepi padang ada <b>loceng</b>. Tekan loceng dan semua ini tamat: teh panas, selimut dan tidur.</h3>
      <div class="bar-l" style="margin:12px auto"><small>Bertahan</small><div class="bar"><i id="kmBar" style="width:0%"></i></div></div>
      <div class="opts"><button id="kmRing" class="red">🔔 Tekan loceng (berhenti)</button></div>
      <p class="why">Jangan tekan apa-apa. Bertahan sampai pagi.</p></div>`;
    (this.hudEl.querySelector('#kmRing') as HTMLButtonElement).onclick = () => { this.rang = true; this.c.sfx.beep(1400, 0.6); this.stage = 'end'; this.st = 0; };
    this.c.sfx.say('Tekan loceng kalau mahu berhenti', 0.9);
  }

  private bellStage(dt: number): void {
    this.bellHold += dt;
    const lines = ['"Kawan-kawan kamu dah balik tidur. Kenapa kamu masih di sini?"', '"Teh panas tu dah sejuk menunggu kamu…"', '"Tak ada siapa akan salahkan kamu kalau berhenti."', '"Fikir keluarga di rumah. Berbaloi ke semua ini?"'];
    const h = this.hudEl.querySelector('#kmB') as HTMLElement | null;
    if (h && Math.floor(this.bellHold / 3.5) !== Math.floor((this.bellHold - dt) / 3.5)) h.innerHTML = `Jurulatih berbisik: ${lines[Math.floor(this.bellHold / 3.5) % lines.length]}`;
    const bar = this.hudEl.querySelector('#kmBar') as HTMLElement | null;
    if (bar) bar.style.width = Math.min(100, this.bellHold / 15 * 100) + '%';
    if (this.bellHold >= 15) { this.c.sfx.bugle(); this.stage = 'end'; this.st = 0; }
  }

  private cam(dt: number): void {
    const pl = this.c.player, cam = this.c.camera, h = pl.heading;
    this.camPos.set(pl.pos.x - Math.sin(h) * 4.6 + Math.cos(h) * 1.4, 2.3, pl.pos.z - Math.cos(h) * 4.6 - Math.sin(h) * 1.4);
    cam.position.lerp(this.camPos, 1 - Math.exp(-dt * 6));
    cam.lookAt(pl.pos.x + Math.sin(h) * 3, 1.1, pl.pos.z + Math.cos(h) * 3);
  }

  private finish(): Result {
    const pass = !this.cut && this.memOk && !this.rang;
    let score = (this.cut ? 15 : 45) + this.obOk * 4 + (this.memOk ? 15 : 0) + (this.rang ? 0 : 16);
    score = Math.round(clamp(score, 0, 100));
    const lines = [
      `Kawad bebanan: ${this.cut ? '<b style="color:#ff6b5a">gagal had masa</b>' : 'lulus had masa'} · halangan kemas ${this.obOk}/${this.obs.length}`,
      `Ujian ingatan: ${this.memOk ? 'betul' : 'salah'}`,
      this.rang ? 'Anda menekan loceng. Pemilihan tamat. Tiada malu: kebanyakan calon berhenti di sini.' : 'Anda bertahan sampai pagi tanpa menekan loceng.',
      pass ? '<b>LULUS PEMILIHAN!</b> Anda layak memakai beret hijau Pasukan Khas.' : 'Boleh cuba lagi esok di Pejabat Kerjaya.',
    ];
    return { score, title: pass ? 'Lulus Pemilihan Pasukan Khas' : 'Gagal pemilihan', lines, stats: { kecergasan: pass ? 4 : 1, disiplin: this.rang ? 0 : 2, kepimpinan: pass ? 2 : 0 }, energy: 45, medal: pass ? 'Beret Hijau Pasukan Khas' : undefined };
  }

  end(): void {
    this.c.sfx.breath(0);
    this.c.scene.remove(this.grp);
    this.c.player.pack.visible = false; this.c.player.root.position.y = 0;
    this.c.npcs.forEach(n => { n.root.visible = true; });
    this.c.input.btn = {};
  }
}
