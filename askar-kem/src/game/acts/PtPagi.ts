import { Group, Quaternion, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { Soldier, SKINS } from '../../player/Soldier';

// PT pagi: the squad does exercises to the PT instructor's count. Each count needs the right
// key at the right moment. Three mistakes (or being late) earn a denda: extra push-ups on the spot.

type Ex = { id: 'bintang' | 'tekan' | 'bangkit' | 'guling'; name: string; n: number; beat: number; tip: string };
const EXS: Ex[] = [
  { id: 'bintang', name: 'Lompat bintang', n: 10, beat: 0.85, tip: 'Tekan <b>Space</b> setiap kali jurulatih kira.' },
  { id: 'tekan', name: 'Tekan tubi', n: 10, beat: 1.0, tip: 'Kiraan ganjil <b>S</b> (turun), kiraan genap <b>W</b> (naik).' },
  { id: 'bangkit', name: 'Bangkit tubi', n: 10, beat: 1.0, tip: 'Kiraan ganjil <b>W</b> (bangkit), kiraan genap <b>S</b> (baring).' },
  { id: 'guling', name: 'Guling sisi', n: 8, beat: 1.25, tip: 'Dengar arahan: "Guling kiri!" <b>A</b>, "Guling kanan!" <b>D</b>.' },
];
const NUM = ['Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Lapan', 'Sembilan', 'Sepuluh'];
const WIN = 0.38;
const X0 = 35, Z0 = -46; // the squad faces the instructor at -z

type Stage = 'brief' | 'ready' | 'count' | 'denda' | 'rehat' | 'tamat';

export class PtPagiAct implements Activity {
  readonly id = 'larian' as const;
  readonly name = 'PT pagi';
  ownsCamera = true;
  private stage: Stage = 'brief';
  private t = 0;
  private ei = 0;
  private beatI = 0;
  private nextAt = 0;
  private want = '';
  private got = false;
  private k = 0;          // pose phase 0..1
  private rollSide = 0;   // lateral offset while rolling
  private rollAng = 0;
  private mist = 0;       // mistakes in this exercise
  private hits = 0;
  private total = 0;
  private dendaN = 0;     // push-ups owed in the current denda
  private dendaDone = 0;
  private dendaWant: 'KeyS' | 'KeyW' = 'KeyS';
  private dendaCount = 0; // how many dendas so far
  private dendaT = 0;
  private extra = new Group();
  private squad: Soldier[] = [];
  private pjk!: Soldier;
  private box!: HTMLElement;
  private big!: HTMLElement;
  private pend: string[] = [];
  private q = new Quaternion();

  constructor(private c: Ctx, private late = false) {}

  private get ex(): Ex { return EXS[this.ei]; }

  begin(): void {
    const c = this.c;
    c.scene.add(this.extra);
    c.npcs.forEach(n => { n.root.visible = false; });
    const S = this.extra as unknown as import('three').Scene;
    c.player.setDress('pt'); c.player.rifle.visible = false;
    c.player.place(X0, Z0, Math.PI); c.player.pose = 'bebas';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
      const x = X0 - 5 + i * 2.5; if (r === 0 && Math.abs(x - X0) < 0.5) continue;
      const s = new Soldier(S, SKINS[(i + r) % 3]); s.setDress('pt'); s.place(x, Z0 + r * 3, Math.PI); this.squad.push(s);
    }
    this.pjk = new Soldier(S, SKINS[2]); this.pjk.setDress('pt'); this.pjk.place(X0, Z0 - 6, 0);
    this.box = el(`<div class="act-class card ukf"></div>`); c.hud.appendChild(this.box);
    this.big = el(`<div class="pjg" style="position:fixed;left:50%;bottom:15%;transform:translateX(-50%);z-index:5"></div>`); c.hud.appendChild(this.big);
    if (c.input.touch) {
      padBtn(c, 'A ◀', () => this.pend.push('KeyA'), 'sm'); padBtn(c, 'S TURUN', () => this.pend.push('KeyS'), 'sm');
      padBtn(c, 'W NAIK', () => this.pend.push('KeyW'), 'sm'); padBtn(c, 'D ▶', () => this.pend.push('KeyD'), 'sm');
      padBtn(c, 'LOMPAT', () => this.pend.push('Space'), 'hot');
    }
    this.card(`<small class="kicker">PT pagi · Jurulatih Kecergasan</small><h3>Senaman ikut kiraan</h3>
      <p class="fine">${EXS.map(e => `<b>${e.name}</b>: ${e.tip}`).join('<br>')}</p>
      <p class="fine">Tersilap 3 kali = <b>DENDA tekan tubi</b>. ${this.late ? '<b style="color:#ff8a7a">Anda lewat! Mula dengan denda 10 tekan tubi.</b>' : ''}</p>`);
    this.guide('wait', '…', 'Bersedia');
    c.sfx.say('PT pagi! Semua berbaris!');
  }

  private card(h: string): void { this.box.innerHTML = h; }
  private guide(kind: 'go' | 'wait' | 'still', key: string, text: string, top = ''): void {
    this.big.className = `pjg ${kind}`;
    this.big.innerHTML = `<div class="pjg-t">${top || ({ go: 'SEKARANG', wait: 'TUNGGU', still: 'JANGAN BERGERAK' } as const)[kind]}</div><div class="pjg-keys"><span class="lit"><kbd>${key}</kbd>${text}</span></div>`;
  }
  private key(code: string): boolean {
    const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; }
    return this.c.input.pressed(code);
  }
  private anyPress(): string | null {
    for (const k of ['Space', 'KeyA', 'KeyD', 'KeyW', 'KeyS']) if (this.key(k)) return k;
    if (this.key('ArrowUp')) return 'KeyW'; if (this.key('ArrowDown')) return 'KeyS';
    if (this.key('ArrowLeft')) return 'KeyA'; if (this.key('ArrowRight')) return 'KeyD';
    return null;
  }
  private label(k: string): string { return ({ Space: 'SPACE', KeyA: 'A', KeyD: 'D', KeyW: 'W', KeyS: 'S' } as Record<string, string>)[k] ?? k; }

  private startEx(): void {
    this.stage = 'ready'; this.t = 0; this.beatI = 0; this.mist = 0; this.k = 0; this.rollSide = 0; this.rollAng = 0;
    const e = this.ex;
    this.card(`<small class="kicker">PT pagi · ${this.ei + 1}/${EXS.length}</small><h3>${e.name} · ${e.n} kiraan</h3><p class="fine">${e.tip}</p>`);
    this.guide('wait', '…', `${e.name}: sedia…`);
    this.c.sfx.say(`${e.name}, sedia!`);
  }

  private wantFor(i: number): string {
    switch (this.ex.id) {
      case 'bintang': return 'Space';
      case 'tekan': return i % 2 === 0 ? 'KeyS' : 'KeyW';
      case 'bangkit': return i % 2 === 0 ? 'KeyW' : 'KeyS';
      case 'guling': return Math.random() < 0.5 ? 'KeyA' : 'KeyD';
    }
  }

  private startDenda(n: number, why: string): void {
    this.stage = 'denda'; this.t = 0; this.dendaN = n; this.dendaDone = 0; this.dendaWant = 'KeyS'; this.dendaCount++; this.dendaT = 0; this.k = 0;
    this.c.sfx.bad(); this.c.sfx.talk('r_gerak', 1, true);
    this.card(`<small class="kicker" style="color:#ff8a7a">DENDA</small><h3>${why}</h3><p class="fine">"Turun! ${n} tekan tubi, sekarang!" Tekan <b>S</b> dan <b>W</b> berselang-seli secepat mungkin.</p><div class="big-hint" id="dCnt">0 / ${n}</div>`);
    this.guide('go', 'S', 'TURUN', 'DENDA!');
  }

  update(dt: number): Result | null {
    const c = this.c;
    this.t += dt;
    const press = this.anyPress();

    switch (this.stage) {
      case 'brief':
        if (this.t > 4.5) { if (this.late) { this.late = false; this.startDenda(10, 'Lewat ke PT pagi!'); } else this.startEx(); }
        break;
      case 'ready':
        if (press) { this.mist++; c.sfx.bad(); }
        if (this.t > 2.2) { this.stage = 'count'; this.t = 0; this.beatI = 0; this.nextAt = 0.6; this.want = this.wantFor(0); this.got = false; }
        break;
      case 'count': {
        const e = this.ex, dtB = this.nextAt - this.t;
        // show what the next count needs and how close it is
        const say = e.id === 'guling' ? (this.want === 'KeyA' ? 'Guling KIRI' : 'Guling KANAN') : `${NUM[this.beatI % 10]}`;
        this.guide(dtB < WIN ? 'go' : 'wait', this.label(this.want), `${say}${e.id === 'tekan' || e.id === 'bangkit' ? (this.want === 'KeyS' ? ' · turun' : ' · naik') : ''}`, `${e.name} · ${this.beatI + 1}/${e.n}`);
        if (e.id === 'guling' && Math.abs(dtB - 0.55) < dt / 2 + 0.001) c.sfx.say(this.want === 'KeyA' ? 'Guling kiri' : 'Guling kanan');
        if (press) {
          if (!this.got && Math.abs(dtB) < WIN && press === this.want) { this.got = true; this.hits++; c.sfx.ok(); this.k = 1; if (e.id === 'guling') { this.rollSide += this.want === 'KeyA' ? -0.9 : 0.9; this.rollAng += this.want === 'KeyA' ? -Math.PI * 2 : Math.PI * 2; } }
          else { this.mist++; c.sfx.bad(); c.toast(press !== this.want ? `Salah! Arahan: ${this.label(this.want)}` : 'Ikut kiraan!'); }
        }
        if (this.t > this.nextAt + WIN) {
          if (!this.got) { this.mist++; c.sfx.bad(); }
          if (e.id !== 'guling') c.sfx.say(NUM[this.beatI % 10]);
          this.total++; this.beatI++;
          if (this.mist >= 3) { this.mist = 0; this.startDenda(10, 'Tersilap 3 kali. Seluruh barisan menunggu anda!'); break; }
          if (this.beatI >= e.n) { this.stage = 'rehat'; this.t = 0; this.guide('still', '—', 'Rehat sekejap'); c.sfx.talk('u_bagus', 1, true); break; }
          this.nextAt += e.beat; this.want = this.wantFor(this.beatI); this.got = false;
        }
        break;
      }
      case 'denda': {
        this.dendaT += dt;
        if (press === this.dendaWant) {
          if (this.dendaWant === 'KeyW') { this.dendaDone++; c.sfx.stamp(1); }
          this.dendaWant = this.dendaWant === 'KeyS' ? 'KeyW' : 'KeyS'; this.k = this.dendaWant === 'KeyW' ? 1 : 0;
          const n = this.box.querySelector('#dCnt'); if (n) n.textContent = `${this.dendaDone} / ${this.dendaN}`;
          this.guide('go', this.label(this.dendaWant), this.dendaWant === 'KeyS' ? 'TURUN' : 'NAIK', `DENDA · ${this.dendaDone}/${this.dendaN}`);
        }
        if (this.dendaDone >= this.dendaN) {
          c.toast('Denda selesai. Kembali ke barisan!');
          if (this.total === 0) this.startEx();
          else if (this.beatI >= this.ex.n) { this.stage = 'rehat'; this.t = 0; }
          else { this.stage = 'count'; this.t = 0; this.nextAt = 1.4; this.want = this.wantFor(this.beatI); this.got = false; }
        }
        break;
      }
      case 'rehat':
        if (this.t > 2) { this.ei++; if (this.ei >= EXS.length) { this.stage = 'tamat'; c.sfx.say('Tamat! Bersurai!'); } else this.startEx(); }
        break;
      case 'tamat': {
        const acc = this.total ? this.hits / this.total : 0;
        const score = Math.round(clamp(acc * 100 - this.dendaCount * 8, 0, 100));
        return {
          score,
          title: this.dendaCount === 0 && acc > 0.9 ? 'PT pagi cemerlang!' : this.dendaCount >= 2 ? 'Banyak denda hari ini' : 'PT pagi selesai',
          lines: [
            `Kiraan tepat: <b>${this.hits}/${this.total}</b> (${Math.round(acc * 100)}%)`,
            `Denda: <b>${this.dendaCount}</b> kali${this.dendaCount ? ` (${this.dendaCount * 10} tekan tubi tambahan)` : ''}`,
            EXS.map(e => e.name).join(' · '),
          ],
          stats: { kecergasan: 2 + (acc > 0.8 ? 2 : 0) + this.dendaCount, disiplin: this.dendaCount ? -this.dendaCount : 2 },
          energy: 10 + this.dendaCount * 4,
        };
      }
    }

    this.pose(dt);
    this.pend.length = 0;
    return null;
  }

  /** poses for the player and the squad (the squad is always on the count) */
  private pose(dt: number): void {
    const c = this.c, p = c.player;
    const id = this.stage === 'denda' ? 'tekan' : this.stage === 'count' || this.stage === 'ready' ? this.ex.id : 'rehat';
    this.k += ((this.stage === 'denda' ? (this.dendaWant === 'KeyW' ? 1 : 0) : 0) - this.k) * Math.min(1, dt * (this.stage === 'denda' ? 14 : 6));
    const bt = this.stage === 'count' ? this.ex.beat : 1;
    const ph = this.stage === 'count' ? clamp(1 - (this.nextAt - this.t) / bt, 0, 1) : 0;
    const apply = (s: Soldier, k: number, x: number, z: number, side: number, ang: number, h = Math.PI) => {
      const sg = h === 0 ? 1 : -1;
      s.pos.set(x + side, 0, z); s.heading = s.targetHeading = h; s.speed = 0; s.pose = 'bebas';
      s.sync(dt);
      s.root.rotation.order = 'XYZ';
      if (id === 'bintang') {
        s.root.position.y = Math.sin(k * Math.PI) * 0.35;
        s.ovr = { a: 0, za: 0.2 + k * 2.6, f: 0, hip: 0, knee: k * 0.3, torso: 0 };
      } else if (id === 'tekan') {
        const tilt = 0.42 - k * 0.27;
        s.root.rotation.set(sg * (Math.PI / 2 - tilt), h, 0); s.root.position.y = 0.1;
        s.ovr = { a: -(Math.PI / 2 - tilt) - k * 0.55, f: -k * 1.5, za: 0.3, hip: 0, knee: 0, torso: 0 };
      } else if (id === 'bangkit') {
        s.root.rotation.set(-sg * Math.PI / 2, h, 0); s.root.position.y = 0.16;
        s.ovr = { a: -2.7, f: -2.3, za: 0.6, hip: -1.05, knee: 1.9, torso: k * 1.25 };
      } else if (id === 'guling') {
        // lying face down across the line of the squad, spinning about the body's long axis
        this.q.setFromAxisAngle(new Vector3(0, 1, 0), h);
        const tip = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
        const spin = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ang);
        s.root.quaternion.copy(this.q).multiply(tip).multiply(spin); s.root.position.y = 0.16;
        s.ovr = { a: -3.0, f: 0, za: 0.1, hip: 0, knee: 0, torso: 0 };
      } else { s.ovr = null; s.root.rotation.set(0, h, 0); s.root.position.y = 0; }
    };
    // squad: perfect timing (k follows the beat phase)
    const sk = id === 'bintang' ? Math.sin(ph * Math.PI) : id === 'tekan' ? (this.beatI % 2 === 0 ? ph : 1 - ph) : id === 'bangkit' ? (this.beatI % 2 === 0 ? ph : 1 - ph) : 0;
    this.squad.forEach((s, i) => apply(s, clamp(sk, 0, 1), s.pos.x - (id === 'guling' ? 0 : 0), Z0 + (i >= 4 ? 3 : 0), 0, id === 'guling' ? this.rollAng : 0));
    // player: their own timing
    let pk = this.k;
    if (this.stage === 'count' && this.ex.id !== 'guling') pk = this.got ? (this.ex.id === 'bintang' ? Math.sin(ph * Math.PI) : this.want === 'KeyS' ? ph : 1 - ph) : pk * 0.9;
    this.rollAngCur += (this.rollAng - this.rollAngCur) * Math.min(1, dt * 6);
    this.sideCur += (this.rollSide - this.sideCur) * Math.min(1, dt * 6);
    apply(p, clamp(pk, 0, 1), X0, Z0, this.sideCur, this.rollAngCur);
    // instructor faces the squad and demonstrates
    apply(this.pjk, clamp(sk, 0, 1), X0, Z0 - 6, 0, id === 'guling' ? this.rollAng : 0, 0);
    // camera: low and in front, so the faces and the count are visible
    c.camera.position.set(X0 + 4.5, id === 'tekan' || id === 'guling' || id === 'bangkit' ? 2.2 : 2.6, Z0 - 4.2);
    c.camera.lookAt(X0, 0.6, Z0 + 1);
  }
  private rollAngCur = 0;
  private sideCur = 0;

  end(): void {
    const c = this.c;
    for (const s of [c.player, ...this.squad, this.pjk]) { s.ovr = null; s.root.rotation.set(0, s.heading, 0); s.root.position.y = 0; }
    this.extra.traverse(o => { const m = o as import('three').Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.extra.removeFromParent();
    c.npcs.forEach(n => { n.root.visible = true; });
  }
}
