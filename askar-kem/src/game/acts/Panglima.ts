import { Group, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { Soldier, SKINS } from '../../player/Soldier';
import { honify } from '../Career';
import { sedan } from '../../world/Town';

// Lawatan Panglima: a guard of honour for the visiting commander. Stand still, salute on
// the word of command, answer him when he stops in front of you, then listen to his address.
// The commander, his aide and the unit are fictional.

type Q = { q: string; a: string[]; ok: number; why: string };
const QS: Q[] = [
  { q: 'Panglima berhenti di depan anda: "Sudah berapa lama kamu berkhidmat? Apa yang paling kamu belajar?"', a: ['"Tuan! Baru tamat latihan, tuan. Paling banyak belajar disiplin dan kerja berpasukan, tuan!"', '(Bercakap perlahan sambil memandang ke bawah) "Err… tak lama sangat…"', '"Lama dah, tuan. Semua dah tahu, tuan!" (sambil tersengih)'], ok: 0, why: 'Jawab dengan suara jelas, ringkas, mata ke hadapan, dan akhiri dengan "tuan".' },
  { q: '"Apa yang kamu perlukan untuk menjalankan tugas dengan lebih baik?"', a: ['"Makanan dewan tak sedap, tuan."', '"Latihan menembak lebih kerap dan kelengkapan diselenggara baik, tuan!"', '"Tak ada apa-apa, tuan."'], ok: 1, why: 'Beri maklum balas yang membina dan berkaitan dengan tugas.' },
  { q: '"Kenapa kamu pilih kerjaya tentera?"', a: ['"Sebab tak ada kerja lain, tuan."', '"Untuk berkhidmat kepada Raja dan Negara, dan menjaga keluarga, tuan!"', '"Sebab nak pakai uniform, tuan."'], ok: 1, why: 'Jawapan jujur yang menunjukkan semangat berkhidmat.' },
  { q: '"Bagaimana keadaan keluarga kamu di RKAT?"', a: ['"Baik, tuan. Terima kasih atas kemudahan sekolah dan surau di RKAT, tuan!"', '"Rumah bocor, tuan! Tiada siapa peduli!" (dengan nada marah)', '(Diam tidak menjawab)'], ok: 0, why: 'Hormat dan positif. Aduan dibawa melalui saluran yang betul, bukan semasa istiadat.' },
  { q: '"Apa tindakan kamu jika melihat rakan melanggar peraturan keselamatan senjata?"', a: ['"Tegur segera dan laporkan kepada ketua, tuan!"', '"Biarkan, bukan urusan saya, tuan."', '"Ambil gambar dan sebar di media sosial, tuan."'], ok: 0, why: 'Keselamatan senjata tanggungjawab semua anggota.' },
];

type Stage = 'brief' | 'tiba' | 'hormat' | 'periksa' | 'soal' | 'amanat' | 'tamat';

export class PanglimaAct implements Activity {
  readonly id = 'panglima' as const;
  readonly name = 'Lawatan Panglima';
  ownsCamera = true;
  private stage: Stage = 'brief';
  private t = 0;
  private line: Soldier[] = [];
  private vip!: Soldier;
  private aide!: Soldier;
  private car!: Group;
  private extra = new Group();
  private fidget = 0;
  private saluteOk = false;
  private qs: Q[] = [];
  private qi = 0;
  private right = 0;
  private box!: HTMLElement;
  private hintEl!: HTMLElement;
  private waitT = 0;
  private walkX = 20;
  private asked = false;
  private said = false;
  private pend: string[] = [];
  private camPos = new Vector3();
  private camLook = new Vector3();
  private readonly LZ = 56;      // the rank stands on this z, facing +z (the rostrum)
  private readonly PX = 34;      // the player's place in the rank

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.scene.add(this.extra);
    c.npcs.forEach(n => { n.root.visible = false; });
    c.player.setDress('istiadat'); c.player.rifle.visible = false;
    c.player.place(this.PX, this.LZ, 0); c.player.pose = 'sedia';
    for (let i = 0; i < 11; i++) {
      const x = 23 + i * 2.2; if (Math.abs(x - this.PX) < 0.5) continue;
      const s = new Soldier(this.extra as unknown as import('three').Scene, SKINS[i % 3]);
      s.setDress('istiadat'); s.place(x, this.LZ, 0); s.pose = 'sedia'; this.line.push(s);
    }
    this.vip = new Soldier(this.extra as unknown as import('three').Scene, SKINS[1], 0x6a1a2a);
    this.vip.setDress('istiadat'); this.vip.place(44, 66, -Math.PI / 2); this.vip.pose = 'bebas';
    this.aide = new Soldier(this.extra as unknown as import('three').Scene, SKINS[0]);
    this.aide.setDress('istiadat'); this.aide.place(45.5, 67.2, -Math.PI / 2);
    this.car = sedan(0x111111); this.car.position.set(46, 0, 62); this.car.rotation.y = Math.PI / 2; this.extra.add(this.car);
    this.box = el(`<div class="act-class card" hidden></div>`); c.hud.appendChild(this.box);
    this.hintEl = el(`<p class="hint big-hint">Kawalan kehormatan untuk <b>Panglima Medan</b>. Berdiri tegak. Jangan bergerak.</p>`); c.hud.appendChild(this.hintEl);
    if (c.input.touch) padBtn(c, 'HORMAT', () => this.pend.push('KeyH'), 'hot');
    const pool = [...QS]; for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    this.qs = pool.slice(0, 2);
    c.toast('Lawatan Panglima! Berdiri tegak, beri hormat bila diarah (H / HORMAT), dan jawab soalan Panglima dengan tegas.');
    this.camPos.set(this.PX + 9, 2.6, this.LZ - 7); this.camLook.set(this.PX, 1.4, this.LZ + 8);
  }

  private key(code: string): boolean {
    const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; }
    return this.c.input.pressed(code);
  }

  private hint(h: string): void { this.hintEl.innerHTML = h; }

  private walk(s: Soldier, x: number, z: number, dt: number, speed = 0.9): boolean {
    const dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.25) { s.move(dt, 0, 0, false, null); return true; }
    s.move(dt, dx / d * speed, dz / d * speed, false, null);
    return false;
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    this.t += dt;
    // moving in the rank is noticed by the RSM
    const fidgeting = this.stage !== 'brief' && this.stage !== 'soal' && this.stage !== 'tamat' && (inp.pressed('KeyW') || inp.pressed('KeyA') || inp.pressed('KeyS') || inp.pressed('KeyD') || Math.hypot(inp.joyX, inp.joyY) > 0.5 && this.t % 1 < dt);
    if (fidgeting) { this.fidget++; c.sfx.bad(); c.toast('SMR: "Jangan bergerak dalam barisan!"'); }
    const hPressed = this.key('KeyH') || this.key('KeyE');

    switch (this.stage) {
      case 'brief':
        if (this.t > 3) { this.stage = 'tiba'; this.t = 0; c.sfx.say('Kawalan kehormatan, sedia!'); this.hint('Kereta Panglima tiba. <b>Berdiri tegak</b>, mata ke hadapan.'); }
        break;
      case 'tiba': {
        const at = this.walk(this.vip, 35, 67.5, dt); this.walk(this.aide, 37, 68.5, dt);
        if (at && this.t > 4) { this.vip.targetHeading = Math.PI; this.vip.turnToward(dt, 6); }
        if (at && this.t > 6) {
          this.stage = 'hormat'; this.t = 0;
          c.sfx.say('p:Kawalan kehormatan, hormat!');
          this.hint('<b>HORMAT!</b> Tekan <b>H</b> (atau butang HORMAT) sekarang!');
        }
        break;
      }
      case 'hormat':
        this.vip.turnToward(dt, 6);
        if (hPressed && !this.saluteOk) {
          if (this.t > 0.15 && this.t < 2.6) { this.saluteOk = true; c.sfx.ok(); this.hint('Tabik hormat serentak dengan barisan. Bagus.'); }
          else c.sfx.bad();
        }
        if (this.t > 0.5) this.line.forEach(s => { s.pose = 'hormat'; });
        if (this.saluteOk) c.player.pose = 'hormat';
        if (this.t > 4) {
          this.line.forEach(s => { s.pose = 'sedia'; }); c.player.pose = 'sedia';
          if (!this.saluteOk) { c.sfx.bad(); this.hint('Anda lambat memberi hormat! Panglima perasan.'); }
          this.stage = 'periksa'; this.t = 0; this.walkX = 27;
          c.sfx.say('p:Turun!');
        }
        break;
      case 'periksa': {
        // the commander walks the front of the rank, the aide one pace behind
        const fz = this.LZ + 1.5;
        if (this.vip.pos.z > fz + 0.4 && this.walkX === 27) { this.walk(this.vip, 27, fz, dt, 1.1); this.walk(this.aide, 27, fz + 1.4, dt, 1.1); break; }
        if (!this.asked && Math.abs(this.vip.pos.x - this.PX) < 0.3) {
          this.asked = true; this.stage = 'soal'; this.vip.targetHeading = Math.PI; this.showQ(); c.sfx.talk('v_nama'); break;
        }
        const tx = this.asked ? 42 : this.PX;
        const done = this.walk(this.vip, tx, fz, dt, 0.8); this.walk(this.aide, tx - 1.2, fz + 1.2, dt, 0.8);
        if (this.asked && done) { this.stage = 'amanat'; this.t = 0; this.hint('Panglima kembali ke rostrum untuk memberi amanat.'); }
        break;
      }
      case 'soal':
        this.vip.turnToward(dt, 6);
        for (const [code, k] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['KeyA', 0], ['KeyB', 1], ['KeyC', 2]] as [string, number][]) if (inp.pressed(code)) this.pick(k);
        if (this.waitT > 0) {
          this.waitT -= dt;
          if (this.waitT <= 0) { this.qi++; if (this.qi >= this.qs.length) { this.box.hidden = true; this.stage = 'periksa'; this.hint('Panglima mengangguk dan meneruskan pemeriksaan.'); } else this.showQ(); }
        }
        break;
      case 'amanat': {
        const at = this.walk(this.vip, 35, 67.5, dt); this.walk(this.aide, 37.5, 68.5, dt);
        if (at) { this.vip.targetHeading = Math.PI; this.vip.turnToward(dt, 6); }
        if (this.t > 0.5 && !this.said) { this.said = true; c.sfx.talk('v_salam', 1.1, true); setTimeout(() => c.sfx.talk('v_bangga', 1.1, true), 3300); setTimeout(() => c.sfx.talk('v_teruskan', 1.1, true), 6800); setTimeout(() => c.sfx.talk('v_surai', 1.1, true), 10000); }
        if (this.t > 2 && this.t < 3) this.hint('<b>Panglima:</b> "Saya bangga melihat semangat kamu. Jaga disiplin, jaga keluarga, dan jaga nama baik pasukan. Negara bergantung kepada kamu."');
        if (this.t > 11) { this.stage = 'tamat'; c.sfx.cheer(); }
        break;
      }
      case 'tamat': {
        const score = clamp(30 + (this.saluteOk ? 25 : 0) + this.right * 22 - this.fidget * 8, 0, 100);
        return {
          score,
          title: score >= 85 ? 'Panglima berpuas hati!' : score >= 60 ? 'Kawalan kehormatan sempurna' : 'Perlu lebih berdisiplin',
          lines: [`Tabik hormat: ${this.saluteOk ? 'tepat pada masanya' : 'lambat / tiada'}`, `Jawapan kepada Panglima: ${this.right}/${this.qs.length}`, `Bergerak dalam barisan: ${this.fidget} kali`],
          stats: { disiplin: (this.saluteOk ? 2 : 0) + (this.fidget ? -this.fidget : 1), kepimpinan: this.right },
          energy: 6,
          medal: score >= 95 ? 'Kawad Terbaik' : undefined,
        };
      }
    }

    // camera: wide shot of the rank and rostrum, close over the shoulder while he questions you
    const p = c.player.pos;
    if (this.stage === 'soal' || (this.stage === 'periksa' && Math.abs(this.vip.pos.x - this.PX) < 6)) { this.camPos.lerp(new Vector3(p.x - 1.2, 1.75, p.z - 1.6), Math.min(1, dt * 2)); this.camLook.lerp(new Vector3(this.vip.pos.x, 1.6, this.vip.pos.z), Math.min(1, dt * 3)); }
    else { this.camPos.lerp(new Vector3(this.PX + 10, 3, this.LZ - 8), Math.min(1, dt * 1.5)); this.camLook.lerp(new Vector3(this.vip.pos.x * 0.5 + this.PX * 0.5, 1.3, (this.vip.pos.z + this.LZ) / 2), Math.min(1, dt * 2)); }
    c.camera.position.copy(this.camPos); c.camera.lookAt(this.camLook);
    c.player.move(dt, 0, 0, false, null); c.player.sync(dt);
    for (const s of this.line) { s.move(dt, 0, 0, false, null); s.sync(dt); }
    this.vip.sync(dt); this.aide.sync(dt);
    this.pend.length = 0;
    return null;
  }

  private showQ(): void {
    const q = this.qs[this.qi];
    this.box.hidden = false;
    this.box.innerHTML = `<small class="kicker">Panglima bertanya · ${this.qi + 1}/${this.qs.length}</small><h3>${q.q}</h3>
      <div class="opts">${q.a.map((t, k) => `<button data-k="${k}"><b>${'ABC'[k]}</b> ${t}</button>`).join('')}</div><p class="why" hidden></p>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => this.pick(Number(b.dataset.k)));
  }

  private pick(k: number): void {
    if (this.waitT > 0 || this.stage !== 'soal') return;
    const q = this.qs[this.qi];
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const why = this.box.querySelector('.why') as HTMLElement; why.hidden = false;
    why.textContent = honify((k === q.ok ? 'Panglima tersenyum. ' : 'Panglima mengerutkan dahi. ') + q.why);
    if (k === q.ok) { this.right++; this.c.sfx.ok(); } else this.c.sfx.bad();
    this.waitT = 2.8;
  }

  end(): void {
    this.extra.traverse(o => { const m = o as import('three').Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.extra.removeFromParent();
    this.c.npcs.forEach(n => { n.root.visible = true; });
    this.c.player.pose = 'bebas';
  }
}
