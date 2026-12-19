import { Activity, Ctx, Result, el } from '../Activity';

// Leadership class: five scenario questions, one best answer each.
type Q = { q: string; a: string[]; ok: number; why: string };

const SHARED: Q[] = [
  { q: 'Rakan sebilik anda selalu lambat bangun dan platun kena denda. Apa langkah terbaik?', a: ['Biarkan, itu masalah dia', 'Tolong kejutkan dia dan cadangkan dia tidur awal', 'Laporkan terus kepada Pegawai Memerintah'], ok: 1, why: 'Semangat setia kawan: bantu dulu sebelum perkara jadi besar.' },
  { q: 'Masa latihan hutan, seorang rakan cedera kaki. Apa tindakan pertama?', a: ['Teruskan, nanti orang lain tolong', 'Beri rawatan asas dan maklumkan ketua seksyen', 'Angkat dia lari balik ke kem seorang diri'], ok: 1, why: 'Rawat, lapor, dan jangan tinggalkan rakan. Ketua perlu tahu untuk rancang pemindahan.' },
  { q: 'Anda nampak senapang rakan diletak tanpa jagaan di tepi berek. Apa patut dibuat?', a: ['Jaga senapang itu dan beritahu tuannya serta ketua', 'Sorok senapang itu supaya dia kelam-kabut', 'Buat tak nampak'], ok: 0, why: 'Keselamatan senjata tanggungjawab semua. Jaga dan lapor.' },
  { q: 'Arahan diterima tapi anda kurang faham. Apa yang betul?', a: ['Buat ikut agak-agak', 'Minta penjelasan dengan hormat sebelum bertindak', 'Tunggu orang lain buat dulu'], ok: 1, why: 'Faham arahan sebelum bertindak elak kesilapan yang bahaya.' },
  { q: 'Selepas kawad yang teruk, semangat platun jatuh. Apa yang membantu?', a: ['Salahkan anggota paling lemah', 'Kenal pasti kesilapan bersama dan berlatih lagi', 'Mengeluh kepada semua orang'], ok: 1, why: 'Fokus pada penambahbaikan bersama, bukan mencari salah.' },
];
const PEGAWAI: Q[] = [
  { q: 'Anda ketua platun. Sebelum latihan menembak, apa paling penting?', a: ['Taklimat keselamatan dan semak semua senjata', 'Terus mula supaya cepat habis', 'Biar sarjan yang uruskan semua'], ok: 0, why: 'Pegawai bertanggungjawab penuh atas keselamatan dan taklimat.' },
  { q: 'Dua anggota bergaduh dalam berek. Tindakan anda sebagai pegawai?', a: ['Dengar kedua-dua pihak secara berasingan, kemudian ambil tindakan adil', 'Denda seorang yang anda kurang suka', 'Abaikan kerana hal peribadi'], ok: 0, why: 'Adil dan dengar dulu. Disiplin mesti telus.' },
  { q: 'Rancangan latihan esok terganggu sebab hujan lebat. Apa langkah terbaik?', a: ['Batalkan terus tanpa ganti', 'Sediakan pelan alternatif seperti kelas teori dan maklumkan awal', 'Paksa juga latihan luar walaupun bahaya'], ok: 1, why: 'Pegawai yang baik ada pelan kontingensi dan berkomunikasi awal.' },
  { q: 'Sarjan anda memberi cadangan yang lebih baik daripada rancangan anda. Apa patut dibuat?', a: ['Tolak kerana anda pegawai', 'Terima, beri kredit kepadanya, dan laksanakan', 'Guna idea itu tapi kata itu idea anda'], ok: 1, why: 'Ketua yang baik hargai kepakaran anggota dan beri kredit.' },
  { q: 'Bagaimana memberi taklimat yang berkesan kepada platun?', a: ['Panjang dan berbelit supaya nampak pandai', 'Ringkas: situasi, misi, pelaksanaan, logistik, komunikasi', 'Hanya beritahu ketua seksyen'], ok: 1, why: 'Taklimat berstruktur dan ringkas memudahkan semua faham.' },
];
const LLP: Q[] = [
  { q: 'Ketua seksyen beri tugas mencuci kawasan berek, tapi anda penat. Apa patut dibuat?', a: ['Buat tugas dengan baik, rehat selepas itu', 'Pura-pura sakit', 'Suruh rekrut baru buat'], ok: 0, why: 'Disiplin dan amanah dalam tugas kecil membina kepercayaan.' },
  { q: 'Anda jaga pintu kem dan seorang kenalan minta masuk tanpa pas. Apa tindakan anda?', a: ['Benarkan sebab kenal', 'Tahan dengan sopan dan ikut prosedur pas pelawat', 'Suruh dia lompat pagar'], ok: 1, why: 'Prosedur keselamatan sama untuk semua orang.' },
  { q: 'Sebagai lans koperal, anggota baru tak tahu cara lipat katil. Apa terbaik?', a: ['Tunjuk ajar dia langkah demi langkah', 'Ketawakan dia depan orang lain', 'Lipatkan untuk dia setiap hari'], ok: 0, why: 'Ajar supaya dia boleh berdikari. Itu kepimpinan di peringkat seksyen.' },
  { q: 'Masa kawad, anda tersilap pusing ke arah salah. Apa patut dibuat?', a: ['Betulkan dengan tenang dan fokus arahan seterusnya', 'Berhenti dan ketawa', 'Salahkan jurulatih'], ok: 0, why: 'Akui kesilapan, betulkan, dan teruskan dengan fokus.' },
  { q: 'Kelengkapan anda hilang semasa latihan. Apa langkah betul?', a: ['Ambil kelengkapan orang lain', 'Laporkan segera kepada ketua dan cari di kawasan terakhir', 'Diam dan harap tiada siapa perasan'], ok: 1, why: 'Lapor segera. Kelengkapan tentera mesti diakaun.' },
];

export class ClassAct implements Activity {
  readonly id = 'kelas' as const;
  readonly name = 'Kelas kepimpinan';
  ownsCamera = true;
  private qs: Q[] = [];
  private i = 0;
  private right = 0;
  private box!: HTMLElement;
  private finished = false;
  private waitT = 0;

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    const pool = [...SHARED, ...(c.save.path === 'pegawai' ? PEGAWAI : LLP)];
    for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    this.qs = pool.slice(0, 5);
    this.box = el(`<div class="act-class card"></div>`);
    c.hud.appendChild(this.box);
    c.camera.position.set(22, 3, 84); c.camera.lookAt(30, 2.2, 94);
    c.player.root.visible = false;
    this.show();
  }

  private show(): void {
    const q = this.qs[this.i];
    this.box.innerHTML = `<small class="kicker">Bilik Kuliah · Soalan ${this.i + 1}/5</small><h3>${q.q}</h3>
      <div class="opts">${q.a.map((t, k) => `<button data-k="${k}"><b>${'ABC'[k]}</b> ${t}</button>`).join('')}</div><p class="why" hidden></p>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => this.pick(Number(b.dataset.k)));
  }

  private pick(k: number): void {
    const q = this.qs[this.i];
    if (this.waitT > 0) return;
    const btns = this.box.querySelectorAll<HTMLButtonElement>('[data-k]');
    btns.forEach((b, j) => { b.disabled = true; if (j === q.ok) b.classList.add('ok'); else if (j === k) b.classList.add('no'); });
    const why = this.box.querySelector('.why') as HTMLElement;
    why.hidden = false; why.textContent = (k === q.ok ? 'Betul. ' : 'Kurang tepat. ') + q.why;
    if (k === q.ok) { this.right++; this.c.sfx.ok(); } else this.c.sfx.bad();
    this.waitT = 2.6;
  }

  update(dt: number): Result | null {
    const inp = this.c.input;
    for (const [code, k] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['KeyA', 0], ['KeyB', 1], ['KeyC', 2]] as [string, number][]) if (inp.pressed(code)) this.pick(k);
    if (this.waitT > 0) {
      this.waitT -= dt;
      if (this.waitT <= 0) { this.i++; if (this.i >= 5) this.finished = true; else this.show(); }
    }
    if (this.finished) {
      const score = this.right * 20;
      return {
        score,
        title: score >= 80 ? 'Cemerlang dalam kelas!' : score >= 60 ? 'Lulus kelas' : 'Perlu ulang kaji',
        lines: [`Jawapan betul: ${this.right}/5`],
        stats: { kepimpinan: Math.round((score - 40) / 6) + (this.c.save.path === 'pegawai' ? 1 : 0), disiplin: 1 },
        energy: 5,
      };
    }
    return null;
  }

  end(): void { this.c.player.root.visible = true; }
}
