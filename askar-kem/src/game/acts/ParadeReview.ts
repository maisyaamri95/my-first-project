import { Group, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { Soldier, SKINS } from '../../player/Soldier';

// Pemeriksaan perbarisan: the general stands on the saluting dais and does not march.
// He gives the salute word, takes the salute as the company passes three times, then speaks.
// The company and the speech are fictional.

type Stage = 'brief' | 'arah' | 'lalu' | 'amanat' | 'tamat';
const AMANAT = [
  { t: '"Kekal berdisiplin, jaga keselamatan anak buah, dan pastikan latihan dijalankan ikut jadual."', ok: true },
  { t: '"Lakukan apa yang saya arahkan tanpa soal."', ok: false },
  { t: '"Jangan risau, semua ini mudah sahaja."', ok: false },
];
const LALU = 3;

export class ParadeReviewAct implements Activity {
  readonly id = 'paradeReview' as const;
  readonly name = 'Pemeriksaan perbarisan';
  ownsCamera = true;
  private stage: Stage = 'brief';
  private t = 0;
  private line: Soldier[] = [];
  private extra = new Group();
  private saluteOk = false;
  private hits = 0;
  private pass = 0;
  private passHit = false;
  private pick = -1;
  private box!: HTMLElement;
  private hintEl!: HTMLElement;
  private pend: string[] = [];
  private camPos = new Vector3();
  private camLook = new Vector3();
  private readonly LZ = 56;      // company stands on this z, facing the dais
  private readonly PX = 34;      // the general's place on the dais

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.scene.add(this.extra);
    c.npcs.forEach(n => { n.root.visible = false; });
    c.player.setDress('istiadat'); c.player.rifle.visible = false;
    c.player.place(this.PX, 66, Math.PI); c.player.pose = 'sedia';
    for (let i = 0; i < 11; i++) {
      const s = new Soldier(this.extra as unknown as import('three').Scene, SKINS[i % 3]);
      s.setDress('istiadat'); s.place(23 + i * 2.2, this.LZ, 0); s.pose = 'sedia'; this.line.push(s);
    }
    this.box = el(`<div class="act-class card" hidden></div>`); c.hud.appendChild(this.box);
    this.hintEl = el(`<p class="hint big-hint">Anda di pentas kehormat. Berdiri tegak, jangan berbaris.</p>`); c.hud.appendChild(this.hintEl);
    if (c.input.touch) padBtn(c, 'HORMAT', () => this.pend.push('KeyH'), 'hot');
    c.toast('Pemeriksaan perbarisan kompeni. Anda jeneral: beri arahan, terima tabik, dan sampaikan amanat.');
    this.camPos.set(this.PX, 2.4, 71); this.camLook.set(this.PX, 1.4, this.LZ);
  }

  private key(code: string): boolean {
    const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; }
    return this.c.input.pressed(code);
  }

  private hint(h: string): void { this.hintEl.innerHTML = h; }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    this.t += dt;
    const salute = this.key('KeyH') || this.key('KeyE');

    switch (this.stage) {
      case 'brief':
        if (this.t > 3) { this.stage = 'arah'; this.t = 0; c.sfx.say('Perbarisan, hormat!'); this.hint('<b>Perbarisan, hormat!</b> Tekan <b>H</b> atau <b>E</b> untuk memberi arahan tabik.'); }
        break;
      case 'arah':
        if (salute && this.t > 0.2 && !this.saluteOk) { this.saluteOk = true; c.sfx.ok(); this.hint('Arahan tepat pada masanya. Kompeni menabik serentak.'); }
        if (this.saluteOk) c.player.pose = 'hormat';
        if (this.t > 0.5) this.line.forEach(s => { s.pose = 'hormat'; });
        if (this.t > 4) {
          this.line.forEach(s => { s.pose = 'sedia'; }); c.player.pose = 'sedia';
          if (!this.saluteOk) { c.sfx.bad(); this.hint('Arahan lewat. Kompeni tidak serentak.'); }
          this.stage = 'lalu'; this.t = 0; this.pass = 0; this.passHit = false;
          c.sfx.say('Kompeni, lalu!');
        }
        break;
      case 'lalu': {
        // three passes: each one lasts 4 s, and a salute inside its window scores a hit
        const inWin = this.t > 0.6 && this.t < 3.0;
        if (salute && inWin && !this.passHit) { this.passHit = true; this.hits++; c.sfx.ok(); c.player.pose = 'hormat'; this.hint(`Tabik diterima (${this.hits}/${LALU}).`); }
        if (!inWin && this.t <= 0.6) c.player.pose = 'sedia';
        this.line.forEach(s => { s.pose = inWin ? 'hormat' : 'sedia'; });
        if (this.t > 4) {
          this.pass++; this.t = 0; this.passHit = false;
          if (this.pass >= LALU) { this.line.forEach(s => { s.pose = 'sedia'; }); this.stage = 'amanat'; this.t = 0; this.hint('Pemeriksaan selesai. Sampaikan amanat: tekan <b>1</b>, <b>2</b> atau <b>3</b>.'); }
          else this.hint(`Kompeni lalu, pasukan ${this.pass + 1}. Tekan <b>H</b> atau <b>E</b> untuk membalas tabik.`);
        }
        break;
      }
      case 'amanat': {
        if (this.box.hidden) this.showAmanat();
        for (const [code, k] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2]] as [string, number][]) if (inp.pressed(code)) this.choose(k);
        if (this.pick < 0 && this.t > 25) this.choose(-1);
        if (this.pick >= 0 && this.t > 5) { this.box.hidden = true; this.stage = 'tamat'; this.t = 0; }
        break;
      }
      case 'tamat': {
        const amanatOk = this.pick >= 0 && AMANAT[this.pick].ok;
        const score = clamp(30 + (this.saluteOk ? 25 : 0) + this.hits * 10 + (amanatOk ? 10 : 0), 0, 100);
        return {
          score,
          title: score >= 85 ? 'Pemeriksaan cemerlang' : score >= 60 ? 'Pemeriksaan sempurna' : 'Perlu lebih tegas',
          lines: [`Arahan tabik: ${this.saluteOk ? 'tepat pada masanya' : 'lambat / tiada'}`, `Tabik dibalas: ${this.hits}/${LALU}`, `Amanat: ${amanatOk ? 'tepat dan tegas' : 'kurang sesuai'}`],
          stats: { kepimpinan: (amanatOk ? 2 : 0) + (this.saluteOk ? 1 : 0), disiplin: this.hits },
          energy: 4,
        };
      }
    }

    // camera: wide shot of the company from the dais, the general in the foreground
    this.camPos.lerp(new Vector3(this.PX, 2.4, 71), Math.min(1, dt * 1.5));
    this.camLook.lerp(new Vector3(this.PX, 1.4, this.LZ), Math.min(1, dt * 2));
    c.camera.position.copy(this.camPos); c.camera.lookAt(this.camLook);
    c.player.move(dt, 0, 0, false, null); c.player.sync(dt);
    for (const s of this.line) { s.move(dt, 0, 0, false, null); s.sync(dt); }
    this.pend.length = 0;
    return null;
  }

  private showAmanat(): void {
    this.box.hidden = false;
    this.box.innerHTML = `<small class="kicker">Amanat jeneral</small><h3>Pilih amanat yang disampaikan kepada kompeni</h3>
      <div class="opts">${AMANAT.map((a, k) => `<button data-k="${k}"><b>${'ABC'[k]}</b> ${a.t}</button>`).join('')}</div>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => this.choose(Number(b.dataset.k)));
  }

  private choose(k: number): void {
    if (this.pick >= 0) return;
    this.pick = k;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b, j) => { b.disabled = true; if (k >= 0 && AMANAT[j].ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    if (k >= 0 && AMANAT[k].ok) this.c.sfx.ok(); else this.c.sfx.bad();
    this.t = 0;
  }

  end(): void {
    this.extra.traverse(o => { const m = o as import('three').Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.extra.removeFromParent();
    this.box.remove(); this.hintEl.remove();
    this.c.npcs.forEach(n => { n.root.visible = true; });
    this.c.player.pose = 'bebas';
  }
}
