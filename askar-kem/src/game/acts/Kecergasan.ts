import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three';
import { clamp, el, padBtn, type Activity, type Ctx, type Result } from '../Activity';
import { RunAct } from './Run';

// Ujian Kecergasan Fizikal (UKF): three timed stations beside the track, then the 2.4 km run.
// Each station is 60 s on the clock (20 s real). One repetition = go DOWN fully (A / TURUN) then UP fully
// (D / NAIK). A half movement (pressing before the body reaches the end) is not counted, as a real tester would.
// Fatigue slows every repetition as the minute goes on.

type StId = 'tekan' | 'bangkit' | 'tarik';
const ST: { id: StId; name: string; pass: number; gold: number; tip: string }[] = [
  { id: 'tekan', name: 'Tekan tubi (1 minit)', pass: 18, gold: 34, tip: 'Badan lurus seperti papan, dada turun hingga 10 cm dari tanah, siku 90°.' },
  { id: 'bangkit', name: 'Bangkit tubi (1 minit)', pass: 20, gold: 36, tip: 'Lutut bengkok, tangan di belakang kepala, siku sentuh lutut setiap kali naik.' },
  { id: 'tarik', name: 'Tarik tubi (1 minit)', pass: 5, gold: 11, tip: 'Genggaman ke hadapan, dagu melepasi palang, turun hingga lengan lurus.' },
];
const REAL = 20;          // seconds of play per station
const SHOWN = 60;         // seconds shown on the clock
const X0 = 20, Z0 = -27;  // station row south of the track's north straight

export class KecergasanAct implements Activity {
  readonly id = 'larian' as const;
  readonly name = 'Ujian Kecergasan Fizikal';
  ownsCamera = true;
  private si = 0;
  private stage: 'brief' | 'station' | 'rest' | 'run' = 'brief';
  private t = 0;
  private k = 0;            // 0 = top / start of the movement, 1 = bottom / end
  private want: 0 | 1 = 0;
  private reached = true;
  private reps = 0;
  private bad = 0;
  private fatigue = 0;
  private results: number[] = [];
  private box!: HTMLElement;
  private extra = new Group();
  private run: RunAct | null = null;
  private pend: string[] = [];
  private camPos = new Vector3();

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.scene.add(this.extra);
    this.build();
    this.box = el(`<div class="act-class card ukf"></div>`); c.hud.appendChild(this.box);
    padBtn(c, 'TURUN', () => this.pend.push('KeyA'));
    padBtn(c, 'NAIK', () => this.pend.push('KeyD'), 'hot');
    c.npcs.forEach(n => { n.root.visible = false; });
    this.brief();
    c.sfx.whistle();
  }

  private build(): void {
    const mat = new MeshStandardMaterial({ color: 0x2f5a2a, roughness: 0.95 });
    const steel = new MeshStandardMaterial({ color: 0x7a7f80, roughness: 0.4, metalness: 0.7 });
    for (let i = 0; i < 3; i++) {
      const m = new Mesh(new PlaneGeometry(2.2, 3), mat); m.rotation.x = -Math.PI / 2; m.position.set(X0 + i * 4, 0.02, Z0); m.receiveShadow = true; this.extra.add(m);
    }
    // chin-up bar at the third station
    const bx = X0 + 8;
    for (const sx of [-0.8, 0.8]) { const p = new Mesh(new CylinderGeometry(0.05, 0.05, 2.6, 10), steel); p.position.set(bx + sx, 1.3, Z0); p.castShadow = true; this.extra.add(p); }
    const bar = new Mesh(new CylinderGeometry(0.025, 0.025, 1.7, 10).rotateZ(Math.PI / 2), steel); bar.position.set(bx, 2.5, Z0); this.extra.add(bar);
    // tester's table and score board
    const tb = new Mesh(new BoxGeometry(1.4, 0.75, 0.6), new MeshStandardMaterial({ color: 0x6b5030, roughness: 0.9 })); tb.position.set(X0 + 4, 0.38, Z0 + 3.4); tb.castShadow = true; this.extra.add(tb);
  }

  private get st() { return ST[this.si]; }

  private brief(): void {
    const s = this.st;
    this.stage = 'brief'; this.t = 0; this.reps = 0; this.bad = 0; this.fatigue = 0; this.k = this.si === 2 ? 0 : 0; this.want = 0; this.reached = true;
    this.box.innerHTML = `<small class="kicker">Ujian Kecergasan Fizikal · Stesen ${this.si + 1}/4</small><h3>${s.name}</h3>
      <p class="fine">${s.tip}</p><p class="fine">Lulus <b>${s.pass}</b> ulangan · Emas <b>${s.gold}</b>. ${s.id === 'tarik' ? 'Tekan <b>D</b> (NAIK) untuk tarik, <b>A</b> (TURUN) untuk turun hingga lengan lurus.' : 'Tekan <b>A</b> (TURUN) bila badan di atas, <b>D</b> (NAIK) bila di bawah.'} Ulangan separuh tidak dikira.</p>
      <div class="big-hint" id="uCnt">Sedia...</div>`;
  }

  private pose(dt: number): void {
    const pl = this.c.player, s = this.st.id;
    // movement speed falls as the minute goes on (and when energy is low)
    const tired = clamp(this.fatigue, 0, 1) * (s === 'tarik' ? 0.75 : 0.55) + (this.c.save.energy < 30 ? 0.2 : 0);
    const rate = (s === 'tarik' ? 2.4 : 4.6) * (1 - tired);
    this.k += clamp(this.want - this.k, -rate * dt, rate * dt);
    if (Math.abs(this.k - this.want) < 0.04) this.reached = true;
    const k = this.k, x = X0 + this.si * 4;
    pl.pos.set(x, 0, Z0 - 1.2); pl.heading = pl.targetHeading = 0; pl.speed = 0; pl.pose = 'bebas';
    pl.sync(dt);
    if (s === 'tekan') {
      // face down, pivot on the toes; shoulders 0.55 m up with straight arms, 0.22 m at the bottom
      const tilt = 0.42 - k * 0.27;
      pl.root.rotation.x = Math.PI / 2 - tilt; pl.root.position.y = 0.1;
      pl.ovr = { a: -(Math.PI / 2 - tilt) - k * 0.55, f: -k * 1.5, za: 0.3, hip: 0, knee: 0, torso: 0 };
    } else if (s === 'bangkit') {
      // on the back, knees up; the trunk curls up to the knees
      pl.root.rotation.x = -Math.PI / 2; pl.root.position.y = 0.16; pl.root.position.z = Z0 - 0.4;
      pl.ovr = { a: -2.7, f: -2.3, za: 0.6, hip: -1.05, knee: 1.9, torso: k * 1.25 };
    } else {
      // hanging from the bar; elbows bend and the body rises 0.5 m
      pl.pos.set(x, 0, Z0); pl.root.position.set(x, 0.45 + k * 0.5, Z0); pl.root.rotation.x = 0;
      pl.ovr = { a: -2.95, f: -k * 1.9, za: 0.18, hip: 0.05, knee: 0.5, torso: 0 };
    }
  }

  private press(dir: 0 | 1): void {
    if (this.stage !== 'station') return;
    // the rep counts on the way back to the start (UP for push-ups and sit-ups... the bottom→top half)
    if (dir === this.want) return;
    this.flushRep();
    if (!this.reached) {
      this.bad++; this.c.sfx.bad(); this.c.sfx.talk('u_turun', 1, true);
      (this.box.querySelector('#uCnt') as HTMLElement).textContent = 'Tak kira! Penuh!';
      this.c.toast('Penguji: "Tak kira! Turun dan naik penuh!"');
      this.want = dir; this.reached = false;
      return;
    }
    this.want = dir; this.reached = false;
    if (dir === 0) this.pendingRep = true;
  }
  private pendingRep = false;
  /** count a finished repetition the moment the body is back at the start */
  private flushRep(): void {
    if (!(this.pendingRep && this.reached && this.want === 0)) return;
    this.pendingRep = false; this.reps++; this.c.sfx.ok();
    const cnt = this.box.querySelector('#uCnt') as HTMLElement | null; if (cnt) cnt.textContent = String(this.reps);
    if (this.reps % 5 === 0) this.c.sfx.talk(this.reps % 10 === 0 ? 'u_bagus' : 'u_lagi', 1, true);
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    if (this.stage === 'run') {
      const r = this.run!.update(dt);
      if (!r) return null;
      return this.finish(r);
    }
    this.t += dt;
    const key = (code: string, alt: string) => { const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; } return inp.pressed(code) || inp.pressed(alt); };
    // push-ups / sit-ups: A goes down (1), D comes up (0). Chin-ups: D pulls up (1), A lowers (0)
    const chin = this.st.id === 'tarik';
    if (key('KeyA', 'ArrowDown')) this.press(chin ? 0 : 1);
    if (key('KeyD', 'ArrowUp')) this.press(chin ? 1 : 0);
    this.pend.length = 0;
    const cnt = this.box.querySelector('#uCnt') as HTMLElement | null;
    if (this.stage === 'brief') {
      if (cnt) cnt.textContent = this.t < 3 ? `${3 - Math.floor(this.t)}` : 'MULA!';
      if (this.t >= 3) { this.stage = 'station'; this.t = 0; c.sfx.whistle(true); c.sfx.talk('u_mula', 1, true); this.box.innerHTML = `<small class="kicker">${this.st.name}</small><div class="big-hint" id="uCnt">0</div>`; }
    } else if (this.stage === 'station') {
      this.fatigue = this.t / REAL;
      // a full rep: reached the end (1) then came back to the start (0)
      this.flushRep();
      const left = Math.max(0, SHOWN - this.t / REAL * SHOWN);
      const kick = this.box.querySelector('.kicker') as HTMLElement;
      kick.textContent = `${this.st.name} · ${Math.ceil(left)} s · ${this.reps} ulangan${this.bad ? ` · ${this.bad} tak dikira` : ''}`;
      if (this.t >= REAL) {
        c.sfx.whistle(); c.sfx.talk('u_tamat', 1, true);
        this.results.push(this.reps);
        this.stage = 'rest'; this.t = 0;
        const s = this.st, ok = this.reps >= s.pass;
        this.box.innerHTML = `<small class="kicker">Penguji mencatat</small><h3>${s.name}: <b>${this.reps}</b> ulangan</h3><p class="fine">${this.reps >= s.gold ? 'Tahap emas!' : ok ? 'Lulus.' : `Belum capai tahap lulus (${s.pass}).`}${this.bad ? ` ${this.bad} ulangan tidak dikira kerana tidak penuh.` : ''}</p><p class="fine">Rehat 2 minit sebelum stesen seterusnya…</p>`;
      }
    } else if (this.stage === 'rest') {
      this.want = 0;
      if (this.t > 3.2) {
        this.si++;
        if (this.si >= ST.length) { this.startRun(); return null; }
        this.brief();
      }
    }
    this.pose(dt);
    if (this.stage === 'station') this.flushRep();
    const x = X0 + this.si * 4;
    if (this.st.id === 'tarik') this.camPos.set(x + 3.0, 1.5, Z0 - 4.4); else this.camPos.set(x + 3.0, 1.5, Z0 + 0.6);
    c.camera.position.lerp(this.camPos, 1 - Math.exp(-dt * 4));
    c.camera.lookAt(x, this.st.id === 'tarik' ? 1.85 : 0.45, Z0 - 0.5);
    return null;
  }

  private startRun(): void {
    const c = this.c, pl = c.player;
    pl.ovr = null; pl.root.rotation.x = 0; pl.root.position.y = 0;
    this.box.remove();
    c.pad.innerHTML = '';
    c.npcs.forEach(n => { n.root.visible = true; });
    this.stage = 'run';
    this.run = new RunAct(c);
    this.run.begin();
    c.toast('Stesen terakhir: larian 2.4 km. Ke garisan mula!');
  }

  private finish(r: Result): Result {
    const pts = ST.map((s, i) => Math.round(clamp((this.results[i] ?? 0) / s.gold, 0, 1) * 25));
    const runPts = Math.round(r.score / 4);
    const score = clamp(pts.reduce((a, b) => a + b, 0) + runPts, 0, 100);
    const passAll = ST.every((s, i) => (this.results[i] ?? 0) >= s.pass) && /Lulus/.test(r.title);
    return {
      score,
      title: passAll ? 'Lulus Ujian Kecergasan Fizikal!' : 'UKF: ada stesen yang gagal',
      lines: [
        ...ST.map((s, i) => `${s.name}: <b>${this.results[i] ?? 0}</b> (lulus ${s.pass}, emas ${s.gold}) · ${pts[i]}/25`),
        `${r.lines[0]} · ${runPts}/25`,
        r.lines[1] ?? '',
      ],
      stats: { kecergasan: Math.round((score - 40) / 6), disiplin: passAll ? 1 : 0 },
      energy: 32,
      medal: r.medal && passAll ? r.medal : undefined,
    };
  }

  end(): void {
    const pl = this.c.player;
    pl.ovr = null; pl.root.rotation.x = 0; pl.root.position.y = 0;
    this.run?.end();
    this.extra.traverse(o => { const m = o as Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.extra.removeFromParent();
    this.c.npcs.forEach(n => { n.root.visible = true; });
  }
}
