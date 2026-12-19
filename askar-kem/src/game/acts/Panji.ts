import {
  CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { Soldier, SKINS } from '../../player/Soldier';
import { KOR } from '../Career';

// Istiadat Perarakan Panji-Panji (Trooping the Colour): march on, royal salute,
// inspection, the colour marched slowly along the ranks, then the march past.
// The colour, unit and names are fictional; no official crest is used.

type Key = 'kiri' | 'kanan' | 'hormat' | 'bahu' | 'pandangKanan' | 'hadapan' | 'pusingKanan' | 'pusingKiri';
const KEYS: Record<Key, { codes: string[]; label: string; chip: string }> = {
  kiri: { codes: ['KeyA', 'ArrowLeft'], label: 'Kaki kiri', chip: 'A' },
  kanan: { codes: ['KeyD', 'ArrowRight'], label: 'Kaki kanan', chip: 'D' },
  hormat: { codes: ['KeyE'], label: 'Hormat senjata', chip: 'E' },
  bahu: { codes: ['KeyW', 'ArrowUp'], label: 'Bahu senjata', chip: 'W' },
  pandangKanan: { codes: ['KeyD', 'ArrowRight'], label: 'Pandang kanan', chip: 'D' },
  hadapan: { codes: ['KeyW', 'ArrowUp'], label: 'Pandang hadapan', chip: 'W' },
  pusingKanan: { codes: ['KeyD', 'ArrowRight'], label: 'Kanan pusing', chip: 'D' },
  pusingKiri: { codes: ['KeyA', 'ArrowLeft'], label: 'Kiri pusing', chip: 'A' },
};

/** fictional regimental colour: green field, gold border and elephant, scroll with the motto */
function colourTex(): CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 512, 384); g.addColorStop(0, '#1f4d2a'); g.addColorStop(1, '#173b20');
  x.fillStyle = g; x.fillRect(0, 0, 512, 384);
  x.strokeStyle = '#d8b24a'; x.lineWidth = 14; x.strokeRect(14, 14, 484, 356);
  x.lineWidth = 3; x.strokeRect(30, 30, 452, 324);
  // laurel ring
  x.strokeStyle = '#d8b24a'; x.lineWidth = 6; x.beginPath(); x.arc(256, 170, 92, 0.6, Math.PI * 2 - 0.6 + Math.PI * 0); x.stroke();
  for (let i = 0; i < 18; i++) { const a = 0.75 + i * 0.27; x.save(); x.translate(256 + Math.cos(a) * 92, 170 + Math.sin(a) * 92); x.rotate(a + 1.2); x.fillStyle = '#d8b24a'; x.beginPath(); x.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  // elephant silhouette
  x.fillStyle = '#e4c260';
  x.beginPath(); x.ellipse(250, 168, 52, 34, 0, 0, Math.PI * 2); x.fill();         // body
  x.beginPath(); x.ellipse(300, 150, 26, 24, 0, 0, Math.PI * 2); x.fill();         // head
  x.beginPath(); x.moveTo(318, 160); x.quadraticCurveTo(338, 196, 322, 222); x.lineTo(312, 220); x.quadraticCurveTo(324, 196, 306, 168); x.fill(); // trunk
  for (const lx of [214, 236, 262, 284]) x.fillRect(lx - 7, 186, 14, 40);           // legs
  x.beginPath(); x.ellipse(292, 146, 14, 20, -0.3, 0, Math.PI * 2); x.fillStyle = '#c9a443'; x.fill(); // ear
  // scroll
  x.fillStyle = '#d8b24a'; x.fillRect(110, 282, 292, 46);
  x.fillStyle = '#173b20'; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BERKHIDMAT', 256, 306);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

function colourModel(): { g: Group; flag: Mesh; base: Float32Array } {
  const g = new Group();
  const wood = new MeshStandardMaterial({ color: 0x3a2414, roughness: 0.5 });
  const gold = new MeshStandardMaterial({ color: 0xd8b24a, metalness: 0.9, roughness: 0.25 });
  const pole = new Mesh(new CylinderGeometry(0.022, 0.026, 2.7, 10), wood); pole.position.y = 1.35; g.add(pole);
  const tip = new Mesh(new ConeGeometry(0.045, 0.2, 8), gold); tip.position.y = 2.8; g.add(tip);
  const ball = new Mesh(new SphereGeometry(0.04, 10, 8), gold); ball.position.y = 2.68; g.add(ball);
  const geo = new PlaneGeometry(1.1, 0.85, 14, 6);
  const flag = new Mesh(geo, new MeshStandardMaterial({ map: colourTex(), side: DoubleSide, roughness: 0.7 }));
  flag.position.set(0.57, 2.16, 0); flag.castShadow = true; g.add(flag);
  const fringe = new Mesh(new PlaneGeometry(1.1, 0.06), new MeshStandardMaterial({ color: 0xd8b24a, side: DoubleSide, metalness: 0.6, roughness: 0.4 }));
  fringe.position.set(0.57, 1.71, 0); g.add(fringe);
  for (const dy of [0, -0.08]) { const cord = new Mesh(new CylinderGeometry(0.008, 0.008, 0.45, 4), gold); cord.position.set(0.04, 2.45 + dy, 0.02); cord.rotation.z = 0.25; g.add(cord); }
  return { g, flag, base: Float32Array.from(geo.attributes.position.array as Float32Array) };
}

interface Step { name: string; start(): void; update(dt: number): boolean }

export class PanjiAct implements Activity {
  readonly id = 'panji' as const;
  readonly name = 'Istiadat Perarakan Panji-Panji';
  ownsCamera = true;
  private extras: Soldier[] = [];
  private guards: Soldier[] = [];       // everyone in the two guards, player included
  private slots = new Map<Soldier, Vector3>();
  private ensign!: Soldier; private escorts: Soldier[] = [];
  private commander!: Soldier; private vip!: Soldier;
  private colour!: ReturnType<typeof colourModel>;
  private steps: Step[] = [];
  private si = -1;
  private clock = 0;
  private pts = 0; private max = 0;
  private stats = { good: 0, miss: 0, moved: 0, wrong: 0 };
  private hudEl!: HTMLElement;
  private pending: Key | null = null;
  private ready = false;               // the how-to card is dismissed
  private gSig = '';                   // last guide state drawn
  private padKeys = new Map<Key, HTMLButtonElement>();
  private camPos = new Vector3(); private camLook = new Vector3();
  private camGoal = { p: new Vector3(10, 7, 40), l: new Vector3(30, 1.4, 58) };

  constructor(private c: Ctx) {}

  private mk(skin: number, beret: number): Soldier {
    const s = new Soldier(this.c.scene, skin, beret);
    s.setDress('istiadat'); s.rifle.visible = true; this.extras.push(s); return s;
  }

  begin(): void {
    const c = this.c, beret = KOR[c.save.kor].beret;
    for (const n of c.npcs) n.root.visible = false;
    c.player.setDress('istiadat'); c.player.rifle.visible = true;
    // two guards of 2 ranks x 5; the player is in Guard 1, front rank, second file
    for (let gi = 0; gi < 2; gi++) for (let r = 0; r < 2; r++) for (let f = 0; f < 5; f++) {
      const s = gi === 0 && r === 0 && f === 1 ? c.player : this.mk(SKINS[(gi + r + f) % 3], beret);
      this.guards.push(s);
      this.slots.set(s, new Vector3(17 + gi * 20 + f * 2, 0, 58 - r * 2));
    }
    this.ensign = this.mk(SKINS[0], beret); this.ensign.rifle.visible = false;
    for (let k = 0; k < 2; k++) this.escorts.push(this.mk(SKINS[k + 1], beret));
    this.commander = this.mk(SKINS[1], beret); this.commander.rifle.visible = false; this.commander.setTab(true);
    this.vip = this.mk(SKINS[2], 0x1c1c1c); this.vip.rifle.visible = false; this.vip.setTab(true);
    this.colour = colourModel();
    c.scene.add(this.colour.g);
    // start: guards off the field to the west, facing east; colour party waiting at the west end
    for (const s of this.guards) { const sl = this.slots.get(s)!; s.place(sl.x - 24, sl.z, Math.PI / 2); s.pose = 'sedia'; s.marching = false; s.root.visible = true; }
    this.ensign.place(9, 64.5, Math.PI / 2); this.escorts[0].place(8.2, 63.4, Math.PI / 2); this.escorts[1].place(8.2, 65.6, Math.PI / 2);
    this.commander.place(35, 62, Math.PI); this.commander.pose = 'sedia';
    this.vip.place(35, 73.6, Math.PI); this.vip.pose = 'sedia';
    this.vip.root.position.y = 0.8;
    this.camPos.set(20, 7, 45); this.camLook.set(28, 1.5, 58);

    this.hudEl = el(`<div class="act-drill">
      <div class="cmd"><span id="pjC">Perbarisan bersedia…</span><b id="pjE"></b></div>
      <div class="row"><div class="pill"><small>Peringkat</small><b id="pjN">1/6</b></div><div class="pill"><small>Markah</small><b id="pjS">0</b></div></div>
      <div id="pjG" class="pjg"><div class="pjg-t"></div><div class="pjg-keys"></div><div class="pjg-bar"><i></i></div></div>
      <div id="pjF" class="fb"></div>
      <div class="chips" id="pjK" hidden></div>
    </div>`);
    // how to play: three kinds of action, shown before the parade starts
    const k = (ch: string) => c.input.touch ? `<kbd>${({ A: 'KIRI', D: 'KANAN', W: 'BAHU', E: 'HORMAT' } as Record<string, string>)[ch]}</kbd>` : `<kbd>${ch}</kbd>`;
    const how = el(`<div class="act-class card pj-how"><small class="kicker">Istiadat Perarakan Panji-Panji · cara main</small>
      <h3>Ada 3 jenis arahan. Panduan besar di atas skrin akan beritahu apa nak buat.</h3>
      <div class="pj-rows">
        <div><b>🥁 Kawad ikut gendang</b><span>Bila panduan tunjuk dua tapak kaki, tekan ${k('A')} dan ${k('D')} <b>berselang-seli</b>. Tekan tapak yang <b>menyala</b> tepat bila bar penuh dan gendang berbunyi.</span></div>
        <div><b>⏳ Arahan kawad</b><span>Komander sebut arahan dalam dua bahagian. Masa <b>"Perbarisan, hormat…"</b> panduan jadi kuning: <b>TUNGGU</b>. Bila dia jerit <b>"SENJATA!"</b> panduan jadi hijau: tekan kekunci yang ditunjuk. Tekan awal = gopoh.</span></div>
        <div><b>✋ Berdiri tegak</b><span>Masa pemeriksaan dan panji lalu, panduan jadi biru: <b>jangan tekan apa-apa</b>.</span></div>
      </div>
      <p class="fine">Kekunci: ${k('A')} kaki kiri / ke kiri pusing · ${k('D')} kaki kanan / ke kanan pusing / pandang kanan · ${k('W')} bahu senjata / pandang hadapan · ${k('E')} hormat senjata</p>
      <button class="go2 wide" id="pjGo">Faham, mulakan istiadat</button></div>`);
    document.body.appendChild(how); // above the touch pad, which sits over the act HUD
    const go = () => { how.remove(); this.ready = true; };
    (how.querySelector('#pjGo') as HTMLElement).addEventListener('pointerdown', e => { e.preventDefault(); go(); });
    (how.querySelector('#pjGo') as HTMLElement).onclick = go;
    c.hud.appendChild(this.hudEl);
    if (c.input.touch) {
      for (const [k, l] of [['kiri', 'KIRI'], ['kanan', 'KANAN'], ['bahu', 'BAHU / HADAPAN'], ['hormat', 'HORMAT']] as [Key, string][]) this.padKeys.set(k, padBtn(c, l, () => { this.pending = k; }, 'sm'));
    }
    this.buildSteps();
  }

  // ---------------------------------------------------------------- helpers
  private say(caution: string, exec = ''): void {
    (this.hudEl.querySelector('#pjC') as HTMLElement).textContent = caution;
    (this.hudEl.querySelector('#pjE') as HTMLElement).textContent = exec;
  }
  private fb(text: string, cls: string): void { const f = this.hudEl.querySelector('#pjF') as HTMLElement; f.textContent = text; f.className = 'fb on ' + cls; }
  private chips(keys: Key[]): void { (this.hudEl.querySelector('#pjK') as HTMLElement).innerHTML = keys.map(k => `<span><kbd>${KEYS[k].chip}</kbd>${KEYS[k].label}</span>`).join(''); }
  /** the big guide: what to do right now */
  private guide(mode: 'wait' | 'go' | 'march' | 'still', key: Key | null, frac: number): void {
    const g = this.hudEl.querySelector('#pjG') as HTMLElement;
    const phys: Record<Key, Key> = { kiri: 'kiri', kanan: 'kanan', hormat: 'hormat', bahu: 'bahu', pandangKanan: 'kanan', hadapan: 'bahu', pusingKanan: 'kanan', pusingKiri: 'kiri' };
    const sig = mode + (key ?? '');
    if (sig !== this.gSig) {
      this.gSig = sig;
      g.className = 'pjg ' + mode;
      const chip = (k: Key, lit: boolean) => `<span class="${lit ? 'lit' : ''}"><kbd>${this.c.input.touch ? ({ kiri: 'KIRI', kanan: 'KANAN', bahu: 'BAHU', hormat: 'HORMAT' } as Record<string, string>)[phys[k]] : KEYS[k].chip}</kbd>${KEYS[k].label}</span>`;
      const t = g.querySelector('.pjg-t') as HTMLElement, ks = g.querySelector('.pjg-keys') as HTMLElement;
      if (mode === 'wait') { t.textContent = '⏳ TUNGGU kata kerja…'; ks.innerHTML = key ? chip(key, false) : ''; }
      else if (mode === 'go') { t.textContent = '👉 TEKAN SEKARANG!'; ks.innerHTML = key ? chip(key, true) : ''; }
      else if (mode === 'march') { t.textContent = '🥁 Tekan kaki yang menyala bila bar penuh'; ks.innerHTML = chip('kiri', key === 'kiri') + chip('kanan', key === 'kanan'); }
      else { t.textContent = '✋ BERDIRI TEGAK. Jangan tekan apa-apa'; ks.innerHTML = ''; }
      for (const [k, b] of this.padKeys) b.classList.toggle('hot', (mode === 'go' || mode === 'march') && key !== null && phys[key] === k);
    }
    (g.querySelector('.pjg-bar i') as HTMLElement).style.width = `${Math.round(clamp(frac, 0, 1) * 100)}%`;
  }
  private pressed(): Key | null {
    const p = this.pending; this.pending = null;
    if (p) return p;
    for (const k of ['kiri', 'kanan', 'hormat', 'bahu'] as Key[]) if (KEYS[k].codes.some(code => this.c.input.pressed(code))) return k;
    return null;
  }
  /** normalise pandang/pusing keys onto the physical key pressed */
  private same(want: Key, got: Key): boolean {
    const phys: Record<Key, Key> = { kiri: 'kiri', kanan: 'kanan', hormat: 'hormat', bahu: 'bahu', pandangKanan: 'kanan', hadapan: 'bahu', pusingKanan: 'kanan', pusingKiri: 'kiri' };
    return phys[want] === got;
  }

  /** a caution word, then the executive word; press the key in the window after it */
  private cmd(caution: string, exec: string, key: Key, after: () => void, voice = true): Step {
    let ph = 0, t = 0, done = false, execAt = 1.5;
    return {
      name: caution,
      start: () => { ph = 0; t = 0; done = false; execAt = Math.max(1.3 + Math.random() * 0.5, this.c.sfx.lineLen('p:' + caution.replace('…', '')) + 0.15 + Math.random() * 0.3); this.say(caution); this.chips([key]); if (voice) this.c.sfx.say('p:' + caution.replace('…', ''), 0.9); },
      update: dt => {
        t += dt; const p = this.pressed();
        this.guide(ph === 0 ? 'wait' : done ? 'still' : 'go', key, ph === 0 ? t / execAt : 1 - t / 1.1);
        if (ph === 0) {
          if (p && t > 0.45) { this.stats.wrong++; this.pts -= 2; this.fb('Gopoh! Tunggu kata kerja.', 'bad'); this.c.sfx.bad(); }
          if (t > execAt) { ph = 1; t = 0; this.max += 10; this.say(caution, exec); if (voice) this.c.sfx.say('p:' + exec.replace('!', ''), 1.2); }
        } else {
          if (p && !done) {
            done = true;
            if (!this.same(key, p)) { this.stats.wrong++; this.fb(`Salah! Arahan: ${KEYS[key].label}`, 'bad'); this.c.sfx.bad(); }
            else if (t < 0.5) { this.pts += 10; this.stats.good++; this.fb('Serentak!', 'good'); this.c.sfx.stamp(12); }
            else { this.pts += 6; this.fb('Lambat sedikit', 'ok'); this.c.sfx.stamp(6); }
          }
          if (t > 0.25 && t - dt <= 0.25) after();
          if (t > 1.1) { if (!done) { this.stats.miss++; this.fb('Terlepas!', 'bad'); } return true; }
        }
        return false;
      },
    };
  }

  /** marching to the drum: press A on the left foot (bass drum), D on the right */
  private march(name: string, beats: number, interval: number, move: (k: number) => void, slow = false): Step {
    let b = 0, t = 0, hit = false, early = false;
    return {
      name,
      start: () => { b = 0; t = 0; hit = false; early = false; this.say(name, slow ? 'Langkah perlahan' : 'Langkah biasa'); this.chips(['kiri', 'kanan']); for (const s of this.guards) s.marching = true; this.c.sfx.say(slow ? 'Perlahan jalan' : 'Cepat jalan'); if (slow) this.c.sfx.band(); },
      update: dt => {
        t += dt; const p = this.pressed();
        const want: Key = b % 2 === 1 ? 'kiri' : 'kanan', next: Key = want === 'kiri' ? 'kanan' : 'kiri';
        const W = 0.28;
        // light the foot for the drum that is coming (or the one that just sounded, while it can still be hit)
        this.guide('march', t < W && !hit && b > 0 ? want : next, t / interval);
        if (p && !hit && !(early && interval - t < W)) {
          const off = Math.min(t, interval - t);
          const onBeat = (t < W && b > 0) || interval - t < W;
          // a press just before the next beat counts for that beat
          const target: Key = interval - t < W ? next : want;
          if (onBeat && p === target) { this.pts += off < 0.12 ? 3 : 2; this.stats.good++; this.fb(off < 0.12 ? 'Sama langkah!' : 'Bagus', off < 0.12 ? 'good' : 'ok'); if (interval - t < W) early = true; else hit = true; }
          else if (!onBeat) { this.stats.wrong++; this.fb('Terlalu awal / lambat: tunggu bar penuh', 'bad'); }
          else { this.stats.wrong++; this.fb(`Salah kaki! Tekan ${KEYS[target].chip} (${KEYS[target].label})`, 'bad'); }
        }
        move((b + t / interval) / beats);
        if (t >= interval) {
          if (!hit && b > 0) this.stats.miss++;
          this.max += 3; t -= interval; b++; hit = early; early = false;
          this.c.sfx.drum(b % 2 === 1); this.c.sfx.march(this.guards.length, 0.8);
          (this.hudEl.querySelector('#pjE') as HTMLElement).textContent = b % 2 === 1 ? 'KIRI' : 'KANAN';
          if (b >= beats) { for (const s of this.guards) s.marching = false; return true; }
        }
        return false;
      },
    };
  }

  /** stand still; any movement key costs marks */
  private still(name: string, dur: number, tick: (k: number) => void): Step {
    let t = 0, cool = 0;
    return {
      name,
      start: () => { t = 0; this.say(name, 'Jangan bergerak'); this.chips([]); this.max += 10; this.pts += 10; },
      update: dt => {
        t += dt; cool -= dt; const p = this.pressed();
        this.guide('still', null, t / dur);
        if (p && cool <= 0) { cool = 0.6; this.pts -= 4; this.stats.moved++; this.fb('Bergerak dalam barisan! -4', 'bad'); this.c.sfx.bad(); }
        tick(Math.min(1, t / dur));
        return t >= dur;
      },
    };
  }

  private moveGuards(k: number, from: (s: Soldier) => Vector3, to: (s: Soldier) => Vector3, heading: number): void {
    for (const s of this.guards) {
      const a = from(s), b = to(s);
      s.pos.set(a.x + (b.x - a.x) * k, 0, a.z + (b.z - a.z) * k);
      s.heading = s.targetHeading = heading; s.speed = k < 1 ? 1.4 : 0;
    }
  }

  private buildSteps(): void {
    const sl = (s: Soldier) => this.slots.get(s)!;
    const west = (s: Soldier) => sl(s).clone().setX(sl(s).x - 24);
    const east = (s: Soldier) => sl(s).clone().setX(sl(s).x + 18);
    const setPose = (p: Soldier['pose']) => () => { for (const s of [...this.guards, ...this.escorts]) s.pose = p; };
    const turn = (d: number) => () => { for (const s of this.guards) s.targetHeading = s.heading + d; };
    const party = [this.ensign, ...this.escorts];
    const partyAt = (x: number, z: number, h: number) => { this.ensign.pos.set(x, 0, z); this.escorts[0].pos.set(x - 0.8, 0, z - 1.1); this.escorts[1].pos.set(x - 0.8, 0, z + 1.1); for (const s of party) { s.heading = s.targetHeading = h; } };
    const shot = (p: [number, number, number], l: [number, number, number]) => () => { this.camGoal.p.set(...p); this.camGoal.l.set(...l); };
    const S = (name: string, n: number, st: Step, cam?: () => void): Step => ({ name, start: () => { (this.hudEl.querySelector('#pjN') as HTMLElement).textContent = `${n}/6`; cam?.(); st.start(); }, update: st.update });

    this.steps = [
      S('Perbarisan masuk', 1, this.march('Perbarisan masuk ke padang', 16, 0.85, k => this.moveGuards(k, west, sl, Math.PI / 2)), shot([20, 6, 46], [26, 1.4, 58])),
      S('Kanan pusing', 1, this.cmd('Perbarisan, ke kanan…', 'PUSING!', 'pusingKanan', turn(-Math.PI / 2))),
      S('Ketibaan Tetamu Kehormat', 2, this.still('Ketibaan Tetamu Kehormat', 4, () => { /* VIP on the rostrum */ }), shot([35, 4, 48], [35, 1.6, 73])),
      S('Hormat', 2, this.cmd('Perbarisan, hormat…', 'SENJATA!', 'hormat', () => { setPose('hormat')(); this.commander.pose = 'hormat'; this.c.sfx.bugle(true); })),
      S('Bahu', 2, this.cmd('Perbarisan, bahu…', 'SENJATA!', 'bahu', () => { setPose('sedia')(); this.commander.pose = 'sedia'; })),
      S('Pemeriksaan perbarisan', 3, this.still('Tetamu Kehormat memeriksa perbarisan', 10, k => {
        const x = 15 + k * 42; this.vip.root.position.y = 0; this.vip.pos.set(x, 0, 60.2); this.vip.heading = Math.PI / 2; this.vip.speed = k < 1 ? 1.2 : 0;
        this.commander.pos.set(x - 1.2, 0, 60.6); this.commander.heading = Math.PI / 2; this.commander.speed = this.vip.speed;
        this.camGoal.p.set(x - 5, 2.2, 63); this.camGoal.l.set(x + 1, 1.5, 58);
      })),
      S('Perarakan Panji-Panji', 4, this.march('Panji-Panji diarak di hadapan barisan', 18, 1.25, k => {
        partyAt(9 + k * 46, 64.5, Math.PI / 2);
        for (const s of party) s.speed = 0.9;
        const e = this.ensign.pos; this.camGoal.p.set(e.x + 4, 2.4, e.z + 4); this.camGoal.l.set(e.x, 2.0, e.z);
      }, true), shot([12, 3, 69], [10, 2, 64.5])),
      S('Hormat panji', 4, this.cmd('Perbarisan, hormat panji-panji…', 'SENJATA!', 'hormat', () => { setPose('hormat')(); this.c.sfx.band(); })),
      S('Panji kembali', 4, this.still('Panji-Panji kembali ke tengah', 5, k => {
        partyAt(55 - k * 20, 64.5, -Math.PI / 2); for (const s of party) s.speed = k < 1 ? 1 : 0;
        const e = this.ensign.pos; this.camGoal.p.set(e.x - 4, 2.4, e.z - 5); this.camGoal.l.set(e.x, 2.0, e.z);
      })),
      S('Bahu', 4, this.cmd('Perbarisan, bahu…', 'SENJATA!', 'bahu', setPose('sedia'))),
      S('Kiri pusing', 5, this.cmd('Perbarisan, ke kiri…', 'PUSING!', 'pusingKiri', turn(Math.PI / 2)), shot([26, 3, 66], [34, 1.5, 58])),
      S('Perbarisan lalu', 5, this.march('Perbarisan lalu di hadapan rostrum', 12, 0.8, k => this.moveGuards(k * 0.55, sl, east, Math.PI / 2))),
      S('Pandang kanan', 5, this.cmd('Perbarisan, pandang ke…', 'KANAN!', 'pandangKanan', () => { /* eyes right */ })),
      S('Perbarisan lalu', 5, this.march('Lalu di hadapan Tetamu Kehormat', 8, 0.8, k => this.moveGuards(0.55 + k * 0.45, sl, east, Math.PI / 2))),
      S('Pandang hadapan', 5, this.cmd('Perbarisan, pandang ke…', 'HADAPAN!', 'hadapan', () => { /* eyes front */ })),
      S('Penutup', 6, this.still('Tetamu Kehormat beredar. Istiadat tamat.', 4, k => { if (k > 0.5) this.camGoal.p.set(40, 10, 40); }), () => { this.c.sfx.bugle(); this.c.sfx.cheer(); }),
    ];
  }

  update(dt: number): Result | null {
    const c = this.c;
    this.clock += dt;
    for (const n of c.npcs) n.root.visible = false;
    if (!this.ready) { this.pressed(); if (this.c.input.pressed('Enter') || this.c.input.pressed('Space')) { document.querySelector('.pj-how')?.remove(); this.ready = true; } }
    else if (this.si < 0 || (this.steps[this.si] && this.steps[this.si].update(dt))) {
      this.si++;
      if (this.si >= this.steps.length) return this.finish();
      this.steps[this.si].start();
    }
    (this.hudEl.querySelector('#pjS') as HTMLElement).textContent = String(Math.max(0, this.pts));
    // animate everyone; look right during the march past
    const eyesRight = this.steps[this.si]?.name === 'Perbarisan lalu' && this.si >= 12;
    for (const s of [...this.guards, ...this.escorts, this.ensign, this.commander, this.vip]) {
      s.turnToward(dt, 6);
      s.sync(dt);
      if (!s.marching && s !== this.vip && s !== this.commander && !this.escorts.includes(s) && s !== this.ensign) s.speed = 0;
    }
    void eyesRight;
    // colour follows the ensign (held upright on the right side), cloth ripples
    const e = this.ensign;
    this.colour.g.position.set(e.pos.x + Math.cos(e.heading) * -0.25, e.root.position.y + 0.55, e.pos.z - Math.sin(e.heading) * -0.25 + 0.2);
    this.colour.g.rotation.y = e.heading - Math.PI / 2;
    const pos = this.colour.flag.geometry.attributes.position, b = this.colour.base;
    for (let i = 0; i < pos.count; i++) {
      const x0 = b[i * 3] + 0.55;
      pos.setZ(i, Math.sin(x0 * 5 - this.clock * 4) * 0.06 * x0);
    }
    pos.needsUpdate = true; this.colour.flag.geometry.computeVertexNormals();
    // camera glides between shots
    const k = 1 - Math.exp(-dt * 1.6);
    this.camPos.lerp(this.camGoal.p, k); this.camLook.lerp(this.camGoal.l, k);
    c.camera.position.copy(this.camPos); c.camera.lookAt(this.camLook);
    return null;
  }

  private finish(): Result {
    const score = Math.round(clamp(this.pts / Math.max(1, this.max) * 100, 0, 100));
    const res: Result = {
      score,
      title: score >= 85 ? 'Istiadat gilang-gemilang!' : score >= 55 ? 'Istiadat berjalan lancar' : 'Banyak kesilapan di depan Tetamu Kehormat',
      lines: [`Serentak / sama langkah: ${this.stats.good}`, `Salah: ${this.stats.wrong} · Terlepas: ${this.stats.miss} · Bergerak dalam barisan: ${this.stats.moved}`, 'Panji-panji ialah lambang maruah pasukan. Ia diberi tabik hormat seperti pegawai kanan.'],
      stats: { disiplin: Math.round((score - 45) / 6), kepimpinan: score >= 80 ? 2 : 0 },
      energy: 18,
    };
    if (score >= 90) res.medal = 'Pasukan Kawalan Panji-Panji';
    return res;
  }

  end(): void {
    document.querySelector('.pj-how')?.remove();
    this.c.scene.remove(this.colour.g);
    for (const s of this.extras) s.dispose();
    this.c.player.marching = false; this.c.player.pose = 'bebas';
    this.c.npcs.forEach(n => { n.root.visible = true; });
  }
}
