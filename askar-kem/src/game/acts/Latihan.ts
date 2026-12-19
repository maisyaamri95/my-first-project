import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { clamp, el, padBtn, type Activity, type Ctx, type Result } from '../Activity';
import { LATIHAN_NAME, latihanKind, type LatihanKind, type Stat } from '../Career';

// Daily skill session at 1500. Three ways to play, picked by the kind of lesson:
//  order: put the steps in the right sequence (weapon assembly, first aid, field craft)
//  react: press the instructor's command in time (bayonet)
//  pick : quick-fire questions against a timer (radio procedure)

const ORDER: Partial<Record<LatihanKind, { intro: string; steps: string[] }>> = {
  senjata: {
    intro: 'Jurulatih senjata: "Pasang semula senapang mengikut turutan. Masa bermula sekarang!"',
    steps: ['Pastikan senapang selamat: keluarkan magazin, semak kebuk kosong', 'Masukkan kumpulan bolt ke dalam badan senapang', 'Pasang pemegang cas', 'Pasang laras dan kunci', 'Pasang penutup hadapan & pemegang depan', 'Pasang teropong optik', 'Uji fungsi: tarik picu dalam keadaan selamat'],
  },
  medik: {
    intro: 'Senario: rakan terkena serpihan di paha dan berdarah teruk. Rawat ikut turutan yang betul!',
    steps: ['Pastikan kawasan selamat (bahaya)', 'Semak respons: panggil dan tepuk bahu', 'Hentikan pendarahan teruk: pasang torniket di atas luka', 'Buka saluran pernafasan (dongak kepala, angkat dagu)', 'Semak pernafasan: lihat, dengar, rasa 10 saat', 'Rawat kejutan, catat masa torniket, minta CASEVAC'],
  },
  medan: {
    intro: 'Malam ini seksyen bermalam di hutan. Dirikan basha dan kubu ikut turutan.',
    steps: ['Pilih tanah tinggi, jauh dari pokok mati dan alur air', 'Ikat tali utama antara dua pokok', 'Bentang kanvas basha di atas tali', 'Pasak keempat-empat sudut dan tegangkan', 'Gantung buaian di bawah basha', 'Gali parit air keliling dan samarkan dengan daun'],
  },
};
const RADIO: { q: string; a: string[]; ok: number }[] = [
  { q: 'Huruf "B" dalam abjad fonetik?', a: ['Bravo', 'Beta', 'Bob'], ok: 0 },
  { q: 'Selesai bercakap dan menunggu jawapan, sebut:', a: ['Out', 'Over', 'Roger'], ok: 1 },
  { q: 'Mesej diterima dan difahami:', a: ['Roger', 'Negatif', 'Ulang'], ok: 0 },
  { q: 'Huruf "K" dalam abjad fonetik?', a: ['Kappa', 'King', 'Kilo'], ok: 2 },
  { q: 'Tamatkan perbualan, tiada jawapan diperlukan:', a: ['Over', 'Out', 'Wilco'], ok: 1 },
  { q: 'Huruf "M" dalam abjad fonetik?', a: ['Mike', 'Mary', 'Metro'], ok: 0 },
  { q: 'Akan laksanakan arahan:', a: ['Wilco', 'Over', 'Salah'], ok: 0 },
  { q: 'Mahu mesej dihantar semula:', a: ['Roger', 'Ulang (Say again)', 'Out'], ok: 1 },
  { q: 'Huruf "S" dalam abjad fonetik?', a: ['Sugar', 'Sierra', 'Sam'], ok: 1 },
];
const CMDS: { key: string; word: string; btn: string }[] = [
  { key: 'KeyA', word: 'TIKAM!', btn: 'TIKAM' },
  { key: 'KeyS', word: 'PUKUL PUNTUNG!', btn: 'PUNTUNG' },
  { key: 'KeyD', word: 'CABUT & UNDUR!', btn: 'CABUT' },
];
const STAT: Record<LatihanKind, Partial<Record<Stat, number>>> = {
  senjata: { menembak: 2, disiplin: 1 }, bayonet: { kecergasan: 2, disiplin: 1 }, medik: { kepimpinan: 2, disiplin: 1 },
  radio: { navigasi: 2, kepimpinan: 1 }, medan: { navigasi: 2, kecergasan: 1 },
};

export class LatihanAct implements Activity {
  readonly id = 'latihan' as const;
  readonly name: string;
  ownsCamera = true;
  private kind: LatihanKind;
  private box!: HTMLElement;
  private extra = new Group();
  private t = 0;
  private done = false;
  // order mode
  private next = 0;
  private miss = 0;
  // react / pick mode
  private n = 0;
  private hits = 0;
  private cmd = -1;
  private cmdT = 0;
  private gap = 1;
  private qs: typeof RADIO = [];
  private lunge = 0;
  private pend: string[] = [];

  constructor(private c: Ctx) {
    this.kind = latihanKind(c.save.day);
    this.name = LATIHAN_NAME[this.kind];
  }

  begin(): void {
    const c = this.c, k = this.kind;
    c.scene.add(this.extra);
    this.box = el(`<div class="act-class card"></div>`); c.hud.appendChild(this.box);
    if (k === 'bayonet' || k === 'medan') {
      c.player.place(20, 40, 0);
      c.camera.position.set(23.5, 2.3, 36.5); c.camera.lookAt(20, 1.2, 42);
      if (k === 'bayonet') this.dummy(20, 41.6);
    } else {
      c.player.place(62, 90.6, 0);
      c.camera.position.set(65.5, 2.5, 86.5); c.camera.lookAt(62, 1.3, 92.5);
      this.table(62, 91.9);
    }
    c.player.pose = 'sedia';
    if (k === 'bayonet') { c.player.rifle.visible = true; this.gap = 1.6; this.box.innerHTML = `<small class="kicker">Latihan bayonet · 12 arahan</small><h3>Dengar arahan jurulatih dan tekan kekunci yang betul sebelum masa tamat.</h3><p class="fine"><b>A</b> Tikam · <b>S</b> Pukul puntung · <b>D</b> Cabut & undur</p><div class="big-hint" id="lcmd">Sedia...</div>`;
      CMDS.forEach(cm => padBtn(c, cm.btn, () => this.pend.push(cm.key)));
    } else if (k === 'radio') {
      const pool = [...RADIO]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      this.qs = pool.slice(0, 6); this.showQ();
    } else this.showOrder();
    c.toast(ORDER[k]?.intro ?? (k === 'radio' ? 'Kelas semboyan: jawab pantas, setiap soalan 8 saat.' : 'Jurulatih: "Bayonet, SEDIA!"'));
  }

  private dummy(x: number, z: number): void {
    const sack = new Mesh(new CylinderGeometry(0.28, 0.32, 1.0, 12), new MeshStandardMaterial({ color: 0x8a7a55, roughness: 1 }));
    sack.position.set(x, 1.15, z); sack.castShadow = true; this.extra.add(sack);
    const post = new Mesh(new BoxGeometry(0.1, 2.2, 0.1), new MeshStandardMaterial({ color: 0x5a4028, roughness: 0.9 }));
    post.position.set(x, 1.1, z + 0.4); this.extra.add(post);
    const head = new Mesh(new CylinderGeometry(0.16, 0.16, 0.3, 10), sack.material); head.position.set(x, 1.85, z); this.extra.add(head);
  }
  private table(x: number, z: number): void {
    const top = new Mesh(new BoxGeometry(1.8, 0.06, 0.8), new MeshStandardMaterial({ color: 0x3b4a2c, roughness: 0.9 }));
    top.position.set(x, 0.85, z); top.castShadow = true; this.extra.add(top);
    for (const sx of [-0.8, 0.8]) for (const sz of [-0.32, 0.32]) { const l = new Mesh(new BoxGeometry(0.05, 0.85, 0.05), top.material); l.position.set(x + sx, 0.42, z + sz); this.extra.add(l); }
    const mat = new Mesh(new BoxGeometry(1.4, 0.01, 0.5), new MeshStandardMaterial({ color: 0x1d1d1d, roughness: 1 })); mat.position.set(x, 0.885, z); this.extra.add(mat);
  }

  private showOrder(): void {
    const steps = ORDER[this.kind]!.steps;
    const order = steps.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    this.box.innerHTML = `<small class="kicker">${this.name}</small><h3>Tekan langkah mengikut turutan yang betul.</h3>
      <ol class="fine" id="lDone"></ol><div class="opts">${order.map(i => `<button data-i="${i}">${steps[i]}</button>`).join('')}</div><p class="fine" id="lTime"></p>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => this.pickStep(Number(b.dataset.i), b));
  }
  private pickStep(i: number, b: HTMLButtonElement): void {
    if (this.done) return;
    if (i === this.next) {
      b.disabled = true; b.classList.add('ok'); this.next++; this.c.sfx.ok();
      (this.box.querySelector('#lDone') as HTMLElement).insertAdjacentHTML('beforeend', `<li>${ORDER[this.kind]!.steps[i]}</li>`);
      if (this.next >= ORDER[this.kind]!.steps.length) this.done = true;
    } else { this.miss++; this.c.sfx.bad(); b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 400); this.c.toast('Jurulatih: "Salah turutan! Fikir dulu."'); }
  }

  private showQ(): void {
    const q = this.qs[this.n];
    this.cmdT = 8;
    this.c.sfx.talk((['rd_1', 'rd_2', 'rd_3', 'rd_4'] as const)[this.n % 4], 0.8);
    this.box.innerHTML = `<small class="kicker">Kelas semboyan · ${this.n + 1}/${this.qs.length}</small><h3>${q.q}</h3>
      <div class="opts">${q.a.map((t, k) => `<button data-k="${k}"><b>${'ABC'[k]}</b> ${t}</button>`).join('')}</div><p class="fine" id="lTime"></p>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => this.answer(Number(b.dataset.k)));
  }
  private answer(k: number): void {
    if (this.done || this.cmdT <= -1) return;
    const q = this.qs[this.n];
    if (k === q.ok) { this.hits++; this.c.sfx.ok(); } else this.c.sfx.bad();
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    this.cmdT = -1; this.gap = 1.1;
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input, k = this.kind;
    this.t += dt;
    const key = (code: string) => { const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; } return inp.pressed(code); };
    if (k === 'bayonet') {
      if (this.cmd < 0) {
        this.gap -= dt;
        if (this.gap <= 0 && this.n < 12) { this.cmd = Math.floor(Math.random() * 3); this.cmdT = Math.max(0.75, 1.4 - this.n * 0.05); this.n++; const w = CMDS[this.cmd].word; (this.box.querySelector('#lcmd') as HTMLElement).textContent = w; c.sfx.say(w.replace('!', '').toLowerCase()); }
        else if (this.gap <= 0 && this.n >= 12) this.done = true;
      } else {
        this.cmdT -= dt;
        const pressed = CMDS.findIndex(cm => key(cm.key));
        if (pressed >= 0 || this.cmdT <= 0) {
          const ok = pressed === this.cmd;
          if (ok) { this.hits++; c.sfx.ok(); this.lunge = 1; } else c.sfx.bad();
          (this.box.querySelector('#lcmd') as HTMLElement).textContent = ok ? 'BAGUS!' : this.cmdT <= 0 ? 'LAMBAT!' : 'SALAH!';
          this.cmd = -1; this.gap = 0.7 + Math.random() * 0.6;
        }
      }
      // lunge forward and recover
      this.lunge = Math.max(0, this.lunge - dt * 3);
      c.player.root.position.z = 40 + Math.sin(this.lunge * Math.PI) * 0.45;
    } else if (k === 'radio') {
      for (const [code, kk] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['KeyA', 0], ['KeyB', 1], ['KeyC', 2]] as [string, number][]) if (inp.pressed(code)) this.answer(kk);
      if (this.cmdT > 0) { this.cmdT -= dt; const tl = this.box.querySelector('#lTime'); if (tl) tl.textContent = `Masa: ${Math.ceil(this.cmdT)} s`; if (this.cmdT <= 0) { this.answer(-1); } }
      else { this.gap -= dt; if (this.gap <= 0) { this.n++; if (this.n >= this.qs.length) this.done = true; else this.showQ(); } }
    } else {
      const tl = this.box.querySelector('#lTime'); if (tl) tl.textContent = `Masa: ${this.t.toFixed(0)} s · Salah: ${this.miss}`;
    }
    c.player.move(dt, 0, 0, false, null); c.player.sync(dt);
    this.pend.length = 0;
    if (!this.done) return null;
    let score: number, lines: string[];
    if (k === 'bayonet') { score = Math.round(this.hits / 12 * 100); lines = [`Arahan tepat: ${this.hits}/12`, 'Tikam dengan berat badan ke hadapan, cabut dan undur pantas.']; }
    else if (k === 'radio') { score = Math.round(this.hits / this.qs.length * 100); lines = [`Jawapan betul: ${this.hits}/${this.qs.length}`, 'Prosedur radio yang betul memendekkan masa di udara dan mengelak dikesan musuh.']; }
    else {
      const par = ORDER[k]!.steps.length * 4;
      score = Math.round(clamp(100 - this.miss * 12 - Math.max(0, this.t - par) * 1.5, 10, 100));
      lines = [`Masa: ${this.t.toFixed(0)} s (sasaran ${par} s)`, `Salah turutan: ${this.miss}`];
    }
    const g = STAT[k], stats: Partial<Record<Stat, number>> = {};
    for (const [s, v] of Object.entries(g)) stats[s as Stat] = score >= 60 ? v! : score >= 40 ? Math.max(0, v! - 1) : -1;
    return { score, title: score >= 85 ? 'Cemerlang!' : score >= 60 ? 'Lulus' : 'Perlu latihan tambahan', lines, stats, energy: k === 'bayonet' || k === 'medan' ? 10 : 4 };
  }

  end(): void {
    this.extra.traverse(o => { const m = o as Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.extra.removeFromParent();
    this.c.player.rifle.visible = false;
  }
}
