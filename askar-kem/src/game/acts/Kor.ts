import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { KOR, unitOf, type Kor } from '../Career';

// Latihan Kor: a short drill that is different for each corps. All units and procedures are
// simplified and fictional; numbers are made up for the game.

type Q = { q: string; opts: string[]; ok: number; why: string };

const POLIS: Q[] = [
  { q: 'Kereta awam di sekatan jalan kem. Pemandu tunjuk kad pelawat yang sah, nama ada dalam senarai.', opts: ['Benarkan masuk', 'Tahan & periksa', 'Keluarkan saman'], ok: 0, why: 'Dokumen lengkap dan sah: benarkan, catat dalam buku log.' },
  { q: 'Motosikal anggota laju 55 km/j dalam kem (had 30), tanpa topi keledar.', opts: ['Benarkan, dia anggota', 'Tahan & periksa', 'Keluarkan saman'], ok: 2, why: 'Kesalahan jelas: saman disiplin, tegur dengan sopan.' },
  { q: 'Lori kontraktor tiada nombor pesanan, pemandu gelisah dan enggan buka bonet.', opts: ['Benarkan masuk', 'Tahan & periksa', 'Keluarkan saman'], ok: 1, why: 'Tiada dokumen + tingkah laku mencurigakan: tahan, periksa, maklum Pegawai Bertugas.' },
  { q: 'Anggota pulang lewat malam, bau arak, berjalan terhuyung-hayang ke pintu.', opts: ['Benarkan masuk ke berek', 'Tahan & periksa', 'Keluarkan saman'], ok: 1, why: 'Tahan di pos, panggil Bintara Bertugas dan medik. Keselamatan dahulu.' },
  { q: 'Ambulans tentera dengan siren, membawa pesakit kecemasan.', opts: ['Benarkan segera', 'Tahan & periksa', 'Keluarkan saman'], ok: 0, why: 'Kecemasan: buka laluan segera, catat masa keluar.' },
  { q: 'Kereta awam berhenti di tepi pagar, penumpang mengambil gambar kawasan kem.', opts: ['Biarkan', 'Tahan & periksa', 'Keluarkan saman'], ok: 1, why: 'Kawasan larangan: tegur, periksa pengenalan dan lapor.' },
];
const INFANTRI_Q: Q[] = [
  { q: 'Seksyen ditembak dari hadapan semasa bergerak. Tindakan pertama?', opts: ['Lari ke belakang', 'Tiarap, cari perlindungan, balas tembakan', 'Berdiri dan cari musuh'], ok: 1, why: 'Latih tubi tindakan bila ditembak: perlindungan dan balas.' },
  { q: 'Ketua seksyen mahu menyerang dari rusuk. Siapa beri tembakan perlindungan?', opts: ['Kumpulan senjata (LMG) dari depan', 'Tiada siapa, semua serang', 'Pemandu kenderaan'], ok: 0, why: 'Satu kumpulan menembak, satu lagi bergerak: tembak dan gerak.' },
];
const PARA_STEPS = ['Berdiri, hadap pintu', 'Kait tali statik', 'Periksa peralatan rakan di depan', 'Lapor "Sedia!"', 'Lompat bila lampu hijau', 'Kira "seribu satu… seribu empat"', 'Periksa payung di atas', 'Rapatkan kaki, mendarat bergolek (PLF)'];

type Stage = 'brief' | 'play' | 'quiz' | 'tamat';

export class KorAct implements Activity {
  readonly id = 'kor' as const;
  readonly name = 'Latihan Kor';
  ownsCamera = true;
  private kor: Kor;
  private stage: Stage = 'brief';
  private t = 0;
  private box!: HTMLElement;
  private cv: HTMLCanvasElement | null = null;
  private pend: string[] = [];
  private good = 0;
  private bad = 0;
  private total = 0;
  private n = 0;
  // armour gunnery
  private ret = 0; private tx = 0; private tSpeed = 0; private tType: 'kebal' | 'kubu' = 'kebal'; private ammo: 1 | 2 = 1; private tLeft = 0; private flash = 0;
  // CQB
  private door = -1; private foe = true; private popT = 0; private gap = 1;
  // drills
  private cmd = ''; private cmdT = 0;
  // quiz
  private qs: Q[] = []; private qi = 0; private wait = 0;
  // para ordering
  private order: string[] = []; private nextStep = 0;

  constructor(private c: Ctx) { this.kor = c.save.kor; }

  begin(): void {
    const c = this.c;
    c.player.setDress(this.kor === 'polis' ? 'celoreng' : 'tempur');
    c.player.place(-68, 100, -Math.PI / 2); c.player.pose = 'senang';
    this.box = el(`<div class="act-class card kor-card"></div>`); c.hud.appendChild(this.box);
    const k = KOR[this.kor];
    const how: Record<Kor, string> = {
      armor: 'Penembak kereta kebal. Pilih peluru (<b>1</b> APFSDS untuk kereta kebal, <b>2</b> HE untuk kubu), bidik dengan <b>A/D</b>, tembak <b>Space</b>. 6 sasaran.',
      khas: 'Latihan bilik tembak (CQB). Musuh merah bersenjata muncul di pintu <b>1/2/3</b> (atau A/W/D): tembak segera. <b>Jangan tembak tebusan biru!</b>',
      infantri: 'Tembak dan gerak bersama seksyen. Ikut arahan: <b>W</b> Gerak, <b>S</b> Lindung, <b>Space</b> Tembak. Kemudian 2 soalan latih tubi seksyen.',
      artileri: 'Misi tembakan meriam 105 mm. Kira elevasi dari jadual jarak dan pusingan arah dari arahan pemerhati. Pilih jawapan 1/2/3.',
      polis: 'Sekatan jalan Polis Tentera. Untuk setiap kenderaan pilih: Benarkan, Tahan & periksa, atau Saman.',
      para: 'Latihan darat payung terjun. Susun langkah dari pintu pesawat hingga mendarat, ikut urutan yang betul.',
    };
    this.box.innerHTML = `<small class="kicker">Latihan Kor · ${k.name} · ${unitOf(c.save)}</small><h3>${({ armor: 'Meriam kereta kebal', khas: 'Pertempuran jarak dekat (CQB)', infantri: 'Tembak dan gerak', artileri: 'Misi tembakan artileri', polis: 'Sekatan jalan & kawalan trafik', para: 'Latihan darat payung terjun' } as Record<Kor, string>)[this.kor]}</h3><p class="fine">${how[this.kor]}</p><p class="big-hint" style="position:static;transform:none">Bersedia…</p>`;
    if (c.input.touch) {
      if (this.kor === 'armor') { padBtn(c, '1 APFSDS', () => this.pend.push('Digit1'), 'sm'); padBtn(c, '2 HE', () => this.pend.push('Digit2'), 'sm'); padBtn(c, '◀', () => this.pend.push('HoldA'), 'sm'); padBtn(c, '▶', () => this.pend.push('HoldD'), 'sm'); padBtn(c, 'TEMBAK', () => this.pend.push('Space'), 'hot'); }
      if (this.kor === 'khas') { padBtn(c, 'PINTU 1', () => this.pend.push('Digit1')); padBtn(c, 'PINTU 2', () => this.pend.push('Digit2')); padBtn(c, 'PINTU 3', () => this.pend.push('Digit3')); }
      if (this.kor === 'infantri') { padBtn(c, 'W GERAK', () => this.pend.push('KeyW'), 'sm'); padBtn(c, 'S LINDUNG', () => this.pend.push('KeyS'), 'sm'); padBtn(c, 'TEMBAK', () => this.pend.push('Space'), 'hot'); }
    }
    c.sfx.say(this.kor === 'polis' ? 'Sekatan jalan, sedia!' : 'Latihan kor, mula!');
  }

  private key(code: string): boolean {
    const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; }
    return this.c.input.pressed(code);
  }

  private startPlay(): void {
    this.stage = 'play'; this.t = 0;
    const k = this.kor;
    if (k === 'armor' || k === 'khas') {
      this.box.innerHTML = `<small class="kicker">${KOR[k].name}</small><canvas width="520" height="240" style="width:100%;border-radius:10px;background:#0b0f0a"></canvas><p class="fine" id="kInfo"></p>`;
      this.cv = this.box.querySelector('canvas');
      if (k === 'armor') this.newTarget(); else { this.gap = 1.2; this.popT = 0; this.door = -1; }
    } else if (k === 'infantri') { this.newCmd(); }
    else if (k === 'artileri') { this.qs = artyQs(); this.stage = 'quiz'; this.qi = 0; this.showQ(); }
    else if (k === 'polis') { this.qs = [...POLIS].sort(() => Math.random() - 0.5); this.stage = 'quiz'; this.qi = 0; this.showQ(); }
    else { this.order = [...PARA_STEPS].sort(() => Math.random() - 0.5); this.nextStep = 0; this.showOrder(); }
  }

  // ---------- armour
  private newTarget(): void {
    this.n++; this.tType = Math.random() < 0.55 ? 'kebal' : 'kubu';
    this.tx = 60 + Math.random() * 400; this.tSpeed = (this.tType === 'kebal' ? 40 + Math.random() * 50 : 0) * (Math.random() < 0.5 ? -1 : 1);
    this.ret = 260; this.tLeft = 9;
  }
  private armor(dt: number): void {
    const inp = this.c.input;
    if (this.key('Digit1')) this.ammo = 1; if (this.key('Digit2')) this.ammo = 2;
    const l = inp.down('KeyA', 'ArrowLeft') || inp.joyX < -0.4, r = inp.down('KeyD', 'ArrowRight') || inp.joyX > 0.4;
    if (this.key('HoldA')) this.ret -= 24; if (this.key('HoldD')) this.ret += 24;
    this.ret = clamp(this.ret + ((r ? 1 : 0) - (l ? 1 : 0)) * 150 * dt, 10, 510);
    this.tx += this.tSpeed * dt; if (this.tx < 30 || this.tx > 490) this.tSpeed *= -1;
    this.tLeft -= dt; this.flash = Math.max(0, this.flash - dt);
    if (this.key('Space')) {
      this.flash = 0.25; this.c.sfx.shot();
      const on = Math.abs(this.ret - this.tx) < 16, right = (this.tType === 'kebal') === (this.ammo === 1);
      this.total++;
      if (on && right) { this.good++; this.c.sfx.ok(); this.c.toast('Kena! Sasaran musnah.'); }
      else { this.bad++; this.c.sfx.bad(); this.c.toast(!on ? 'Tersasar!' : `Peluru salah! ${this.tType === 'kebal' ? 'Kereta kebal perlu APFSDS (1).' : 'Kubu perlu HE (2).'}`); }
      if (this.n >= 6) { this.finishPlay(); return; } this.newTarget();
    } else if (this.tLeft <= 0) { this.total++; this.bad++; this.c.sfx.bad(); this.c.toast('Terlalu lambat! Sasaran hilang.'); if (this.n >= 6) { this.finishPlay(); return; } this.newTarget(); }
    // draw the sight
    const g = this.cv!.getContext('2d')!; const W = 520, H = 240;
    g.fillStyle = '#1d2a18'; g.fillRect(0, 0, W, H); g.fillStyle = '#2e3d22'; g.fillRect(0, 150, W, 90);
    g.fillStyle = '#556b3a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(30 + i * 70, 150, 26 + (i % 3) * 8, Math.PI, 0); g.fill(); }
    g.fillStyle = '#111';
    if (this.tType === 'kebal') { g.fillRect(this.tx - 22, 136, 44, 14); g.fillRect(this.tx - 12, 128, 22, 9); g.fillRect(this.tx + (this.tSpeed > 0 ? 8 : -28), 130, 20, 3); }
    else { g.beginPath(); g.moveTo(this.tx - 24, 150); g.lineTo(this.tx - 16, 132); g.lineTo(this.tx + 16, 132); g.lineTo(this.tx + 24, 150); g.fill(); g.fillStyle = '#000'; g.fillRect(this.tx - 8, 138, 16, 4); }
    if (this.flash > 0) { g.fillStyle = `rgba(255,220,140,${this.flash * 2})`; g.fillRect(0, 0, W, H); }
    g.strokeStyle = '#ff5544'; g.lineWidth = 2; g.beginPath(); g.moveTo(this.ret, 60); g.lineTo(this.ret, 132); g.moveTo(this.ret - 40, 142); g.lineTo(this.ret - 10, 142); g.moveTo(this.ret + 10, 142); g.lineTo(this.ret + 40, 142); g.stroke();
    g.strokeRect(this.ret - 3, 139, 6, 6);
    g.fillStyle = '#e8c547'; g.font = '600 15px Chakra Petch, sans-serif';
    g.fillText(`Sasaran ${this.n}/6 · ${this.tType === 'kebal' ? 'KERETA KEBAL' : 'KUBU'} · ${this.tLeft.toFixed(1)} s`, 12, 22);
    g.fillText(`Peluru: ${this.ammo === 1 ? '1 APFSDS' : '2 HE'}`, 380, 22);
  }

  // ---------- CQB
  private khas(dt: number): void {
    this.popT += dt;
    if (this.door < 0 && this.popT > this.gap) { this.door = Math.floor(Math.random() * 3); this.foe = Math.random() < 0.65; this.popT = 0; this.n++; }
    const keys: [string, number][] = [['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['KeyA', 0], ['KeyW', 1], ['KeyD', 2]];
    for (const [k, d] of keys) if (this.key(k)) {
      this.c.sfx.shot();
      if (d === this.door && this.foe) { this.good++; this.c.sfx.ok(); this.door = -1; this.popT = 0; this.gap = 0.6 + Math.random() * 0.9; this.total++; }
      else if (d === this.door && !this.foe) { this.bad += 3; this.c.sfx.bad(); this.c.toast('TEBUSAN ditembak! Kesalahan besar.'); this.door = -1; this.popT = 0; this.total++; }
      else { this.bad++; this.c.sfx.bad(); }
    }
    if (this.door >= 0 && this.popT > (this.foe ? 1.05 : 1.3)) {
      if (this.foe) { this.bad++; this.total++; this.c.toast('Musuh terlepas!'); } else { this.good++; this.total++; }
      this.door = -1; this.popT = 0; this.gap = 0.6 + Math.random() * 0.9;
    }
    if (this.n >= 14 && this.door < 0) { this.finishPlay(); return; }
    const g = this.cv!.getContext('2d')!; const W = 520, H = 240;
    g.fillStyle = '#5a5248'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a342d'; g.fillRect(0, 200, W, 40);
    for (let d = 0; d < 3; d++) {
      const x = 50 + d * 160;
      g.fillStyle = '#1a1714'; g.fillRect(x, 60, 100, 140);
      g.fillStyle = '#e8c547'; g.font = '700 18px Chakra Petch, sans-serif'; g.fillText(String(d + 1), x + 44, 50);
      if (this.door === d) {
        g.fillStyle = this.foe ? '#b3261e' : '#2f6fb3';
        g.beginPath(); g.arc(x + 50, 95, 15, 0, Math.PI * 2); g.fill(); g.fillRect(x + 34, 112, 32, 60); g.fillRect(x + 36, 172, 10, 28); g.fillRect(x + 54, 172, 10, 28);
        if (this.foe) { g.fillStyle = '#111'; g.fillRect(x + 56, 124, 40, 6); }
        else { g.fillRect(x + 24, 92, 8, 26); g.fillRect(x + 68, 92, 8, 26); }
      }
    }
    g.fillStyle = '#fff'; g.font = '600 14px Chakra Petch, sans-serif'; g.fillText(`Sasaran ${Math.min(this.n, 14)}/14 · kena ${this.good} · salah ${this.bad}`, 12, 22);
  }

  // ---------- infantry fire and move
  private newCmd(): void {
    this.n++; const all = ['KeyW', 'KeyS', 'Space']; let k = all[Math.floor(Math.random() * 3)]; if (k === this.cmd) k = all[(all.indexOf(k) + 1) % 3];
    this.cmd = k; this.cmdT = 0;
    const word = ({ KeyW: 'GERAK!', KeyS: 'LINDUNG!', Space: 'TEMBAK!' } as Record<string, string>)[k];
    this.c.sfx.say(word.replace('!', '').toLowerCase());
    this.box.innerHTML = `<small class="kicker">Tembak dan gerak · ${this.n}/12</small><h3 style="font-size:34px;text-align:center;color:var(--yel)">${word}</h3><p class="fine" style="text-align:center"><b>W</b> Gerak · <b>S</b> Lindung · <b>Space</b> Tembak</p>`;
    this.c.player.pose = k === 'KeyS' ? 'sedia' : 'bebas';
  }
  private infantri(dt: number): void {
    this.cmdT += dt;
    for (const k of ['KeyW', 'KeyS', 'Space']) if (this.key(k)) {
      if (this.cmdT < 0) continue;
      this.total++;
      if (k === this.cmd && this.cmdT < 1.2) { this.good++; this.c.sfx.ok(); if (k === 'Space') this.c.sfx.shot(); }
      else { this.bad++; this.c.sfx.bad(); }
      this.cmdT = -0.4; // wait for the next command
    }
    if (this.cmdT > 1.5) { this.total++; this.bad++; this.c.sfx.bad(); this.cmdT = -0.2; }
    if (this.cmdT < 0 && this.cmdT + dt >= 0) { if (this.n >= 12) { this.qs = [...INFANTRI_Q]; this.stage = 'quiz'; this.qi = 0; this.showQ(); return; } this.newCmd(); }
  }

  // ---------- quizzes (artillery, police, infantry drill)
  private showQ(): void {
    const q = this.qs[this.qi];
    this.box.innerHTML = `<small class="kicker">${KOR[this.kor].name} · ${this.qi + 1}/${this.qs.length}</small><h3>${q.q}</h3>
      <div class="opts">${q.opts.map((o, i) => `<button data-k="${i}"><b>${i + 1}</b> ${o}</button>`).join('')}</div><p class="why fine" hidden></p>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => this.pick(Number(b.dataset.k)));
    this.wait = 0; this.t = 0;
  }
  private pick(k: number): void {
    if (this.wait > 0 || this.stage !== 'quiz') return;
    const q = this.qs[this.qi]; this.total++;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const w = this.box.querySelector('.why') as HTMLElement; w.hidden = false; w.textContent = (k === q.ok ? '✔ ' : '✘ ') + q.why;
    if (k === q.ok) { this.good++; this.c.sfx.ok(); } else { this.bad++; this.c.sfx.bad(); }
    this.wait = 2.2;
  }

  // ---------- para ordering
  private showOrder(): void {
    this.box.innerHTML = `<small class="kicker">Latihan darat payung terjun · langkah ${this.nextStep + 1}/${PARA_STEPS.length}</small><h3>Apa langkah seterusnya?</h3>
      <div class="opts">${this.order.map((s, i) => `<button data-s="${i}">${s}</button>`).join('')}</div>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => {
      const s = this.order[Number(b.dataset.s)]; this.total++;
      if (s === PARA_STEPS[this.nextStep]) { this.good++; this.c.sfx.ok(); this.order = this.order.filter(x => x !== s); this.nextStep++; if (this.nextStep >= PARA_STEPS.length) this.finishPlay(); else this.showOrder(); }
      else { this.bad++; this.c.sfx.bad(); b.classList.add('no'); this.c.toast(`Bukan. Langkah ${this.nextStep + 1}: fikir semula.`); }
    });
  }

  private finishPlay(): void { this.stage = 'tamat'; }

  update(dt: number): Result | null {
    this.t += dt;
    switch (this.stage) {
      case 'brief': if (this.t > 3.5 || this.key('Space') || this.key('Enter')) this.startPlay(); break;
      case 'play':
        if (this.kor === 'armor') this.armor(dt);
        else if (this.kor === 'khas') this.khas(dt);
        else if (this.kor === 'infantri') this.infantri(dt);
        break;
      case 'quiz':
        for (const [code, k] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2]] as [string, number][]) if (this.key(code)) this.pick(k);
        if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { this.qi++; if (this.qi >= this.qs.length) this.finishPlay(); else this.showQ(); } }
        break;
      case 'tamat': {
        const acc = this.total ? clamp(this.good / (this.good + this.bad), 0, 1) : 0;
        const score = Math.round(acc * 100);
        const st: Record<Kor, Partial<Record<'kecergasan' | 'disiplin' | 'menembak' | 'navigasi' | 'kepimpinan', number>>> = {
          armor: { menembak: 3, kepimpinan: 1 }, khas: { menembak: 3, kecergasan: 1 }, infantri: { kecergasan: 2, kepimpinan: 1 },
          artileri: { navigasi: 2, menembak: 2 }, polis: { disiplin: 3, kepimpinan: 1 }, para: { kecergasan: 2, disiplin: 1 },
        };
        const gain = Object.fromEntries(Object.entries(st[this.kor]).map(([k, v]) => [k, score >= 60 ? v! : Math.floor(v! / 2)]));
        return {
          score,
          title: score >= 85 ? `Cemerlang, anggota ${KOR[this.kor].name}!` : score >= 60 ? 'Latihan kor selesai' : 'Perlu latihan semula',
          lines: [`${unitOf(this.c.save)}`, `Betul: <b>${this.good}</b> · Salah: <b>${this.bad}</b>`],
          stats: gain,
          energy: 8,
        };
      }
    }
    // camera over the asset park
    const p = this.c.player;
    this.c.camera.position.set(p.pos.x + 3, 2.4, p.pos.z + 4); this.c.camera.lookAt(-82, 1.5, 92);
    p.move(dt, 0, 0, false, null); p.sync(dt);
    this.pend.length = 0;
    return null;
  }

  end(): void { this.c.player.pose = 'bebas'; }
}

/** artillery: elevation from a simple range table and a bearing switch, numbers made up */
function artyQs(): Q[] {
  const table: [number, number][] = [[2000, 180], [3000, 270], [4000, 370], [5000, 480], [6000, 600]];
  const pickRow = () => table[Math.floor(Math.random() * table.length)];
  const qs: Q[] = [];
  const tbl = table.map(([r, e]) => `${r} m = ${e} mil`).join(' · ');
  for (let i = 0; i < 3; i++) {
    const [r, e] = pickRow();
    const wrong = [e + 90, e - 70].map(x => Math.max(100, x));
    const opts = [e, ...wrong].sort(() => Math.random() - 0.5);
    qs.push({ q: `Jadual jarak: ${tbl}.<br>Pemerhati: "Sasaran jarak <b>${r} m</b>." Elevasi meriam?`, opts: opts.map(o => `${o} mil`), ok: opts.indexOf(e), why: `Dari jadual, ${r} m = ${e} mil.` });
  }
  const now = 1200 + Math.floor(Math.random() * 6) * 100, tgt = now + (Math.random() < 0.5 ? -1 : 1) * (200 + Math.floor(Math.random() * 4) * 100);
  const diff = tgt - now, right = `${diff > 0 ? 'Kanan' : 'Kiri'} ${Math.abs(diff)} mil`;
  const opts2 = [right, `${diff > 0 ? 'Kiri' : 'Kanan'} ${Math.abs(diff)} mil`, `${diff > 0 ? 'Kanan' : 'Kiri'} ${Math.abs(diff) + 200} mil`].sort(() => Math.random() - 0.5);
  qs.push({ q: `Meriam menghala <b>${now} mil</b>. Arah sasaran <b>${tgt} mil</b>. Pusingkan meriam?`, opts: opts2, ok: opts2.indexOf(right), why: `${tgt} − ${now} = ${diff}: ${right}.` });
  const [r0] = table[1 + Math.floor(Math.random() * 3)];
  const add = Math.random() < 0.5 ? 1000 : -1000, r1 = r0 + add, e1 = table.find(x => x[0] === r1)![1];
  const opts3 = [e1, table.find(x => x[0] === r0)![1], e1 + 120].sort(() => Math.random() - 0.5);
  qs.push({ q: `Peluru pertama jatuh. Pemerhati: "<b>${add > 0 ? 'Tambah' : 'Kurang'} 1000</b>" dari ${r0} m. Elevasi baharu? (${tbl})`, opts: opts3.map(o => `${o} mil`), ok: opts3.indexOf(e1), why: `${r0} ${add > 0 ? '+' : '−'} 1000 = ${r1} m = ${e1} mil.` });
  return qs;
}
