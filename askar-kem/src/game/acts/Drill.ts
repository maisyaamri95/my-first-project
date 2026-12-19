import { ConeGeometry, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import type { Soldier } from '../../player/Soldier';

// Foot drill on the parade ground: the instructor calls a caution word, then the
// executive word; press the matching key right after the executive word.
type Cmd = 'sedia' | 'senang' | 'kanan' | 'kiri' | 'belakang' | 'hormat';
const CMDS: Record<Cmd, { caution: string; exec: string; keys: string[]; label: string; chip: string }> = {
  sedia: { caution: 'Platun…', exec: 'SEDIA!', keys: ['KeyW', 'ArrowUp'], label: 'Sedia', chip: 'W / ↑' },
  senang: { caution: 'Senang…', exec: 'DIRI!', keys: ['KeyS', 'ArrowDown'], label: 'Senang diri', chip: 'S / ↓' },
  kanan: { caution: 'Ke kanan…', exec: 'PUSING!', keys: ['KeyD', 'ArrowRight'], label: 'Kanan pusing', chip: 'D / →' },
  kiri: { caution: 'Ke kiri…', exec: 'PUSING!', keys: ['KeyA', 'ArrowLeft'], label: 'Kiri pusing', chip: 'A / ←' },
  belakang: { caution: 'Ke belakang…', exec: 'PUSING!', keys: ['Space'], label: 'Belakang pusing', chip: 'Space' },
  hormat: { caution: 'Hadapan, beri…', exec: 'HORMAT!', keys: ['KeyE'], label: 'Tabik hormat', chip: 'E' },
};
const TOTAL = 14;

export class DrillAct implements Activity {
  readonly id = 'kawad' as const;
  readonly name = 'Kawad kaki';
  ownsCamera = true;
  private seq: Cmd[] = [];
  private i = -1;
  private phase: 'intro' | 'caution' | 'exec' | 'gap' = 'intro';
  private t = 0;
  private gapT = 2.5;
  private execAt = 0;
  private answered = false;
  private points = 0;
  private perfect = 0;
  private early = 0;
  private wrong = 0;
  private hudEl!: HTMLElement;
  private squad: Soldier[] = [];
  private instructor!: Soldier;
  private npcDue: { s: Soldier; at: number; cmd: Cmd }[] = [];
  private saluteT = new Map<Soldier, number>();
  private arrow: Mesh;
  private pending: Cmd | null = null;

  constructor(private c: Ctx) {
    this.arrow = new Mesh(new ConeGeometry(0.16, 0.34, 4).rotateX(Math.PI), new MeshBasicMaterial({ color: 0xffd21f }));
  }

  begin(): void {
    const c = this.c;
    // spots: 3 ranks of 4, facing the rostrum (+z); the player stands in the front rank
    const spots: [number, number][] = [];
    for (let r = 2; r >= 0; r--) for (let k = 0; k < 4; k++) spots.push([29 + k * 2, 52 + r * 2]);
    const mine = 1;
    this.squad = [];
    let n = 0;
    spots.forEach(([x, z], idx) => {
      const s = idx === mine ? c.player : c.npcs[n++];
      s.root.visible = true;
      s.place(x, z, 0); s.pose = 'senang'; s.marching = false;
      this.squad.push(s);
    });
    this.instructor = c.npcs[n];
    this.instructor.root.visible = true;
    this.instructor.place(32, 61, Math.PI); this.instructor.pose = 'sedia'; this.instructor.rifle.visible = false;
    for (let k = n + 1; k < c.npcs.length; k++) c.npcs[k].root.visible = false;
    c.scene.add(this.arrow);
    // command sequence: always start at attention; turns only from attention
    let pose: 'sedia' | 'senang' = 'senang';
    for (let k = 0; k < TOTAL; k++) {
      let cmd: Cmd;
      if (k === 0 || pose === 'senang') cmd = 'sedia';
      else {
        const opts: Cmd[] = ['kanan', 'kiri', 'belakang', 'hormat', 'senang', 'kanan', 'kiri'];
        do { cmd = opts[Math.floor(Math.random() * opts.length)]; } while (cmd === this.seq[k - 1]);
      }
      if (cmd === 'sedia') pose = 'sedia';
      if (cmd === 'senang') pose = 'senang';
      this.seq.push(cmd);
    }
    this.hudEl = el(`<div class="act-drill">
      <div class="cmd"><span id="dkC">Jurulatih bersedia…</span><b id="dkE"></b></div>
      <div class="row"><div class="pill"><small>Arahan</small><b id="dkN">0/${TOTAL}</b></div><div class="pill"><small>Markah</small><b id="dkS">0</b></div></div>
      <div id="dkF" class="fb"></div>
      <div class="chips">${(Object.keys(CMDS) as Cmd[]).map(k => `<span><kbd>${CMDS[k].chip}</kbd>${CMDS[k].label}</span>`).join('')}</div>
    </div>`);
    if (c.input.touch) (this.hudEl.querySelector('.chips') as HTMLElement).hidden = true;
    c.hud.appendChild(this.hudEl);
    if (c.input.touch) {
      for (const k of ['kiri', 'sedia', 'kanan', 'senang', 'belakang', 'hormat'] as Cmd[]) padBtn(c, CMDS[k].label, () => { this.pending = k; }, 'sm');
    }
    c.sfx.say('Platun, bersedia untuk kawad');
    c.toast('Tunggu perkataan arahan (yang kuning), baru tekan. Jangan gopoh!');
  }

  private act(s: Soldier, cmd: Cmd): void {
    if (cmd === 'sedia') s.pose = 'sedia';
    if (cmd === 'senang') s.pose = 'senang';
    if (cmd === 'kanan') s.targetHeading -= Math.PI / 2;
    if (cmd === 'kiri') s.targetHeading += Math.PI / 2;
    if (cmd === 'belakang') s.targetHeading -= Math.PI;
    if (cmd === 'hormat') { s.pose = 'hormat'; this.saluteT.set(s, 1.6); }
  }

  private feedback(text: string, cls: string): void {
    const f = this.hudEl.querySelector('#dkF') as HTMLElement;
    f.textContent = text; f.className = 'fb on ' + cls;
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    this.t += dt;
    // read the player's key
    let press: Cmd | null = this.pending; this.pending = null;
    if (!press) for (const k of Object.keys(CMDS) as Cmd[]) if (CMDS[k].keys.some(code => inp.pressed(code))) press = k;

    const cmd = this.seq[this.i];
    if (this.phase === 'intro' || this.phase === 'gap') {
      if (press && this.phase === 'gap') { this.early++; this.feedback('Gopoh! Tunggu arahan.', 'bad'); c.sfx.bad(); }
      if (this.t > this.gapT) {
        this.i++;
        if (this.i >= TOTAL) return this.finish();
        const nc = this.seq[this.i];
        this.phase = 'caution'; this.t = 0; this.answered = false;
        this.execAt = Math.max(clamp(1.6 - this.i * 0.05, 0.9, 1.6), c.sfx.lineLen(CMDS[nc].caution.replace('…', '')) + 0.1) + Math.random() * 0.4;
        (this.hudEl.querySelector('#dkC') as HTMLElement).textContent = CMDS[nc].caution;
        (this.hudEl.querySelector('#dkE') as HTMLElement).textContent = '';
        (this.hudEl.querySelector('#dkN') as HTMLElement).textContent = `${this.i + 1}/${TOTAL}`;
        c.sfx.say(CMDS[nc].caution.replace('…', ''), 0.9);
      }
    } else if (this.phase === 'caution') {
      if (press) { this.early++; this.answered = true; this.feedback('Gopoh! Belum ada arahan.', 'bad'); c.sfx.bad(); this.act(c.player, press); }
      if (this.t >= this.execAt) {
        this.phase = 'exec'; this.t = 0;
        (this.hudEl.querySelector('#dkE') as HTMLElement).textContent = CMDS[cmd].exec;
        c.sfx.say(CMDS[cmd].exec.replace('!', ''), 1.2);
        // the rest of the platoon reacts a moment later
        for (const s of this.squad) if (s !== c.player) this.npcDue.push({ s, at: 0.18 + Math.random() * 0.3, cmd });
      }
    } else if (this.phase === 'exec') {
      if (press && !this.answered) {
        this.answered = true;
        this.act(c.player, press);
        c.sfx.stamp();
        if (press !== cmd) { this.wrong++; this.feedback(`Salah! Arahan tadi: ${CMDS[cmd].label}`, 'bad'); c.sfx.bad(); }
        else if (this.t < 0.45) { this.points += 10; this.perfect++; this.feedback('Kemas!', 'good'); }
        else { this.points += 6; this.feedback('Bagus', 'ok'); }
      }
      if (this.t > 0.95) {
        if (!this.answered) { this.feedback('Lambat!', 'bad'); c.sfx.bad(); this.act(c.player, cmd); }
        this.phase = 'gap'; this.t = 0; this.gapT = clamp(1.3 - this.i * 0.03, 0.8, 1.3);
      }
    }
    (this.hudEl.querySelector('#dkS') as HTMLElement).textContent = String(this.points);

    // npc reactions & animation
    for (let k = this.npcDue.length - 1; k >= 0; k--) {
      const d = this.npcDue[k]; d.at -= dt;
      if (d.at <= 0) { this.act(d.s, d.cmd); this.npcDue.splice(k, 1); if (k === 0) c.sfx.stamp(10); }
    }
    for (const s of [...this.squad, this.instructor]) {
      const st = this.saluteT.get(s);
      if (st !== undefined) { const v = st - dt; if (v <= 0) { this.saluteT.delete(s); if (s.pose === 'hormat') s.pose = 'sedia'; } else this.saluteT.set(s, v); }
      s.speed = 0; s.turnToward(dt, 9); s.sync(dt);
    }
    const p = c.player.pos;
    this.arrow.position.set(p.x, 2.35 + Math.sin(this.t * 4) * 0.05, p.z);
    this.arrow.rotation.y += dt * 2;
    // camera: front-left of the platoon, slightly above
    c.camera.position.lerp(new Vector3(24.5, 4.2, 64), 1 - Math.exp(-dt * 3));
    c.camera.lookAt(31.5, 1.1, 54);
    return null;
  }

  private finish(): Result {
    const max = TOTAL * 10;
    const score = Math.round(clamp((this.points - this.early * 3) / max * 100, 0, 100));
    const res: Result = {
      score,
      title: score >= 80 ? 'Kawad kemas!' : score >= 50 ? 'Kawad boleh tahan' : 'Kawad lintang-pukang',
      lines: [`Tepat dan kemas: ${this.perfect}/${TOTAL}`, `Salah arahan: ${this.wrong} · Gopoh: ${this.early}`],
      stats: { disiplin: Math.round((score - 50) / 5), kepimpinan: score >= 90 ? 1 : 0 },
      energy: 15,
    };
    if (score >= 95) res.medal = 'Kawad Terbaik';
    return res;
  }

  end(): void {
    this.c.scene.remove(this.arrow);
    for (const s of this.squad) s.pose = 'bebas';
    this.instructor.pose = 'bebas'; this.instructor.rifle.visible = this.instructor === this.c.npcs[11];
    this.c.npcs.forEach(n => { n.root.visible = true; });
  }
}
