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

// Religious knowledge (Islam) and the moral class for non-Muslim soldiers: values that matter in service life.
const ISLAM: Q[] = [
  { q: 'Seorang anggota bertugas kawalan ketika masuk waktu solat. Apa yang terbaik?', a: ['Tinggalkan pos terus untuk solat', 'Selesaikan tugas atau minta ganti dahulu, kemudian solat dalam waktu', 'Tidak perlu solat semasa bertugas'], ok: 1, why: 'Amanah tugas dijaga, dan solat ditunaikan dalam waktu selepas ada pengganti. Islam memberi kelonggaran seperti jamak dalam keadaan tertentu.' },
  { q: 'Apakah maksud amanah dalam kerjaya seorang tentera?', a: ['Menjaga senjata, rahsia dan tugas yang diserahkan dengan jujur', 'Hanya rajin bila ketua melihat', 'Ikut arahan yang mudah sahaja'], ok: 0, why: 'Amanah ialah menunaikan tanggungjawab dengan jujur sama ada dilihat atau tidak.' },
  { q: 'Semasa latihan di hutan tiada air untuk berwuduk. Apa yang boleh dilakukan?', a: ['Tinggalkan solat', 'Bertayammum dengan debu tanah yang bersih', 'Tunggu balik ke kem'], ok: 1, why: 'Tayammum ialah ganti wuduk apabila tiada air atau tidak boleh menggunakannya.' },
  { q: 'Rakan sepasukan berbeza agama. Bagaimana sikap yang betul?', a: ['Menghormati dan bekerjasama sebagai satu pasukan', 'Mengelak bergaul dengannya', 'Mempersendakan kepercayaannya'], ok: 0, why: 'Islam mengajar berbuat baik dan berlaku adil kepada semua. Perpaduan menguatkan pasukan.' },
  { q: 'Apa yang dimaksudkan dengan "kebersihan sebahagian daripada iman" di berek?', a: ['Hanya untuk hari pemeriksaan', 'Menjaga kebersihan diri, pakaian dan tempat tinggal setiap hari', 'Tugas tukang cuci sahaja'], ok: 1, why: 'Kebersihan diri dan persekitaran ialah amalan harian seorang Muslim, bukan hanya bila diperiksa.' },
  { q: 'Seorang anggota mendapat berita ibunya sakit tenat. Apa sokongan terbaik?', a: ['Biarkan dia uruskan sendiri', 'Doakan, bantu urusan cuti dan beri sokongan', 'Suruh dia lupakan dan terus berlatih'], ok: 1, why: 'Menjaga kebajikan rakan dan mendoakan sesama ialah tuntutan ukhuwah.' },
  { q: 'Bagaimana Islam memandang sikap sabar dalam latihan yang berat?', a: ['Sabar ialah tanda lemah', 'Sabar dan terus berusaha mendapat ganjaran dan membina kekuatan diri', 'Merungut boleh melegakan semua'], ok: 1, why: 'Sabar disertai usaha ialah sifat terpuji yang membina ketahanan.' },
  { q: 'Apakah adab ketika menerima arahan daripada ketua?', a: ['Taat pada arahan yang baik dan tidak bercanggah dengan syarak serta undang-undang', 'Ikut semua arahan walaupun salah', 'Bantah setiap arahan'], ok: 0, why: 'Ketaatan kepada pemimpin ialah dalam perkara makruf. Arahan yang salah dirujuk melalui saluran yang betul.' },
];
const MORAL: Q[] = [
  { q: 'Apakah nilai integriti dalam tugas seorang anggota?', a: ['Jujur dan konsisten walaupun tiada siapa melihat', 'Rajin hanya ketika diperiksa', 'Ikut kawan walaupun salah'], ok: 0, why: 'Integriti bermaksud sama perbuatan sama ada diperhatikan atau tidak.' },
  { q: 'Rakan anda berpuasa pada bulan Ramadan. Apa sikap yang menghormati?', a: ['Makan di depannya untuk mengusik', 'Elak makan di hadapannya dan sertai dia berbuka jika dijemput', 'Tidak perlu peduli'], ok: 1, why: 'Hormat-menghormati amalan agama rakan menguatkan perpaduan pasukan.' },
  { q: 'Anda terjumpa dompet rakan di padang. Apa tindakan anda?', a: ['Pulangkan kepada tuannya atau serah kepada ketua', 'Ambil wangnya sahaja', 'Biarkan di situ'], ok: 0, why: 'Jujur dan amanah ialah asas kepercayaan dalam pasukan.' },
  { q: 'Apakah maksud tanggungjawab kolektif dalam seksyen?', a: ['Kejayaan dan kesilapan ditanggung bersama', 'Hanya ketua yang bertanggungjawab', 'Setiap orang jaga diri sendiri'], ok: 0, why: 'Seksyen berjaya bila semua anggota memikul tanggungjawab bersama.' },
  { q: 'Seorang anggota baru dibuli di berek. Apa yang patut dibuat?', a: ['Ikut sekali supaya diterima', 'Hentikan dengan berani dan laporkan kepada ketua', 'Pura-pura tidak nampak'], ok: 1, why: 'Buli bercanggah dengan disiplin dan nilai kemanusiaan. Berani menegur ialah tanggungjawab moral.' },
  { q: 'Bagaimana menunjukkan sikap patriotik dalam kehidupan harian?', a: ['Menjalankan tugas dengan dedikasi dan menghormati rakyat', 'Bercakap besar di media sosial', 'Hanya semasa hari kebangsaan'], ok: 0, why: 'Patriotisme dilihat pada dedikasi dan sikap setiap hari.' },
];

export class ClassAct implements Activity {
  readonly id: 'kelas' | 'agama';
  readonly name: string;
  ownsCamera = true;
  private qs: Q[] = [];
  private i = 0;
  private right = 0;
  private box!: HTMLElement;
  private finished = false;
  private waitT = 0;

  private choosing = false;

  constructor(private c: Ctx, private kind: 'kelas' | 'agama' = 'kelas') {
    this.id = kind;
    this.name = kind === 'agama' ? 'Kuliah agama / Pendidikan Moral' : 'Kelas kepimpinan';
  }

  begin(): void {
    const c = this.c;
    this.box = el(`<div class="act-class card"></div>`);
    c.hud.appendChild(this.box);
    c.player.root.visible = false;
    if (this.kind === 'agama') {
      // weekday kuliah at the surau beside the barracks, Friday at the camp mosque
      if (c.player.pos.x < 40) { c.camera.position.set(-24, 3.2, 33); c.camera.lookAt(-33, 3, 18); }
      else { c.camera.position.set(113, 3.4, 106); c.camera.lookAt(86, 7, 98); }
      if (!c.save.agama) { this.choosing = true; this.chooseFaith(); return; }
    } else { c.camera.position.set(22, 3, 84); c.camera.lookAt(30, 2.2, 94); }
    this.prepare();
  }

  private chooseFaith(): void {
    this.box.innerHTML = `<small class="kicker">Masjid Kem · kali pertama</small><h3>Kuliah agama atau Pendidikan Moral?</h3>
      <p class="fine">Anggota Islam mengikuti kuliah agama dan solat Jumaat. Anggota bukan Islam mengikuti kelas Pendidikan Moral pada masa yang sama. Pilihan disimpan dalam Fail Peribadi.</p>
      <div class="opts"><button data-f="islam"><b>A</b> Islam: kuliah agama</button><button data-f="moral"><b>B</b> Bukan Islam: Pendidikan Moral</button></div>`;
    this.box.querySelectorAll<HTMLButtonElement>('[data-f]').forEach(b => b.onclick = () => this.setFaith(b.dataset.f as 'islam' | 'moral'));
  }
  private setFaith(f: 'islam' | 'moral'): void {
    this.c.save.agama = f; this.choosing = false; this.prepare();
  }

  private prepare(): void {
    const c = this.c;
    const pool = this.kind === 'agama' ? [...(c.save.agama === 'moral' ? MORAL : ISLAM)] : [...SHARED, ...(c.save.path === 'pegawai' ? PEGAWAI : LLP)];
    for (let k = pool.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    this.qs = pool.slice(0, 5);
    this.show();
  }

  private show(): void {
    const q = this.qs[this.i];
    this.box.innerHTML = `<small class="kicker">${this.kind === 'agama' ? (this.c.save.agama === 'moral' ? 'Kelas Pendidikan Moral' : (this.c.player.pos.x < 40 ? 'Kuliah Agama · Surau' : 'Solat Jumaat & Tazkirah · Masjid')) : 'Bilik Kuliah'} · Soalan ${this.i + 1}/5</small><h3>${q.q}</h3>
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
    if (this.choosing) { if (inp.pressed('KeyA') || inp.pressed('Digit1')) this.setFaith('islam'); else if (inp.pressed('KeyB') || inp.pressed('Digit2')) this.setFaith('moral'); return null; }
    for (const [code, k] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['KeyA', 0], ['KeyB', 1], ['KeyC', 2]] as [string, number][]) if (inp.pressed(code)) this.pick(k);
    if (this.waitT > 0) {
      this.waitT -= dt;
      if (this.waitT <= 0) { this.i++; if (this.i >= 5) this.finished = true; else this.show(); }
    }
    if (this.finished) {
      const score = this.right * 20;
      if (this.kind === 'agama') {
        const moral = this.c.save.agama === 'moral';
        return {
          score,
          title: score >= 80 ? (moral ? 'Cemerlang dalam Pendidikan Moral' : 'Kuliah agama: faham dan amal') : score >= 60 ? 'Lulus' : 'Perlu ulang kaji',
          lines: [`Jawapan betul: ${this.right}/5`, moral ? 'Nilai murni membina anggota yang berintegriti.' : 'Ilmu agama membina jiwa anggota yang amanah dan tabah.'],
          stats: { disiplin: Math.max(0, Math.round((score - 40) / 15)) + 1, kepimpinan: score >= 80 ? 1 : 0 },
          energy: -8,
        };
      }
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
