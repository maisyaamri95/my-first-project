// Private life: needs, money, people, home, family, leave, hobbies, achievements. Pure data and rules; the screens are in ui/Telefon.ts.
// Everybody here is fictional.
import type { NegeriId } from './Kalendar';
import type { Save, Stat } from './Career';
import { BEG_ASAL, type Beg } from './Beg';

export type Budaya = 'melayu' | 'cina' | 'india' | 'iban' | 'kadazan';
export const BUDAYA: Record<Budaya, string> = { melayu: 'Melayu', cina: 'Cina', india: 'India', iban: 'Iban', kadazan: 'Kadazandusun' };
export type Tahap = 'kenal' | 'kawan' | 'rapat' | 'pasangan' | 'tunang' | 'kahwin' | 'bekas';
export const TAHAP: Record<Tahap, string> = { kenal: 'Kenalan', kawan: 'Kawan', rapat: 'Sahabat rapat', pasangan: 'Pasangan', tunang: 'Tunang', kahwin: 'Suami / isteri', bekas: 'Bekas pasangan' };
export interface Watak { id: string; nama: string; j: 'L' | 'P'; muka: number; kulit: number; tudung?: number | null; budaya: Budaya; islam: boolean; umur: number; kerja: string; sifat: string; suka: string[]; benci: string; jadi?: boolean }
/** people the player can get to know; `jadi` = open to a relationship */
export const WATAK: Watak[] = [
  { id: 'aisyah', nama: 'Aisyah Humaira', j: 'P', muka: 6, kulit: 1, tudung: 0xd8b0a0, budaya: 'melayu', islam: true, umur: 25, kerja: 'Guru Matematik, SK Bukit Gajah', sifat: 'Tenang, suka merancang', suka: ['buku', 'alam', 'masakan'], benci: 'lewat', jadi: true },
  { id: 'nabila', nama: 'Nabila Sofea', j: 'P', muka: 8, kulit: 0, tudung: 0x3a4a6a, budaya: 'melayu', islam: true, umur: 27, kerja: 'Jururawat, Klinik Seri Gajah', sifat: 'Ceria, berani, cepat risau', suka: ['wayang', 'makan', 'alam'], benci: 'diam', jadi: true },
  { id: 'dayang', nama: 'Dayang Marissa', j: 'P', muka: 10, kulit: 1, tudung: null, budaya: 'melayu', islam: true, umur: 26, kerja: 'Jurugambar bebas', sifat: 'Spontan, kreatif', suka: ['motosikal', 'gambar', 'muzik'], benci: 'terkongkong', jadi: true },
  { id: 'meiling', nama: 'Tan Mei Ling', j: 'P', muka: 7, kulit: 0, tudung: null, budaya: 'cina', islam: false, umur: 26, kerja: 'Akauntan', sifat: 'Teliti, lawak kering', suka: ['kopi', 'buku', 'makan'], benci: 'boros', jadi: true },
  { id: 'kavitha', nama: 'Kavitha a/p Suresh', j: 'P', muka: 9, kulit: 2, tudung: null, budaya: 'india', islam: false, umur: 27, kerja: 'Pemandu ambulans St. John', sifat: 'Lantang, penyayang', suka: ['muzik', 'masakan', 'sukan'], benci: 'tipu', jadi: true },
  { id: 'jennifer', nama: 'Jennifer anak Jabu', j: 'P', muka: 11, kulit: 1, tudung: null, budaya: 'iban', islam: false, umur: 24, kerja: 'Jurulatih kayak', sifat: 'Aktif, setia', suka: ['alam', 'sukan', 'motosikal'], benci: 'malas', jadi: true },
  { id: 'irfan', nama: 'Irfan Zulkarnain', j: 'L', muka: 2, kulit: 1, budaya: 'melayu', islam: true, umur: 28, kerja: 'Mekanik motosikal', sifat: 'Pendiam, boleh diharap', suka: ['motosikal', 'kopi', 'alam'], benci: 'tipu', jadi: true },
  { id: 'hakim', nama: 'Luqman Hakim', j: 'L', muka: 0, kulit: 0, budaya: 'melayu', islam: true, umur: 27, kerja: 'Doktor pelatih', sifat: 'Lembut, selalu sibuk', suka: ['buku', 'kopi', 'wayang'], benci: 'lewat', jadi: true },
  { id: 'syafiq', nama: 'Syafiq Aiman', j: 'L', muka: 4, kulit: 1, budaya: 'melayu', islam: true, umur: 26, kerja: 'Tukang masak', sifat: 'Kelakar, murah hati', suka: ['masakan', 'makan', 'muzik'], benci: 'diam', jadi: true },
  { id: 'jason', nama: 'Jason Lim', j: 'L', muka: 1, kulit: 0, budaya: 'cina', islam: false, umur: 28, kerja: 'Arkitek', sifat: 'Kemas, suka mereka', suka: ['gambar', 'kopi', 'buku'], benci: 'boros', jadi: true },
  { id: 'arvind', nama: 'Arvind a/l Raj', j: 'L', muka: 3, kulit: 2, budaya: 'india', islam: false, umur: 27, kerja: 'Jurulatih bola sepak', sifat: 'Bertenaga, optimis', suka: ['sukan', 'muzik', 'makan'], benci: 'malas', jadi: true },
  { id: 'dominic', nama: 'Dominic Gimbang', j: 'L', muka: 5, kulit: 1, budaya: 'kadazan', islam: false, umur: 26, kerja: 'Renjer taman negara', sifat: 'Sabar, suka bercerita', suka: ['alam', 'gambar', 'motosikal'], benci: 'terkongkong', jadi: true },
  { id: 'ravi', nama: 'Ravi a/l Kumaran', j: 'L', muka: 3, kulit: 2, budaya: 'india', islam: false, umur: 41, kerja: 'Pemandu bas', sifat: 'Peramah', suka: ['kopi', 'makan'], benci: 'lewat' },
  { id: 'kaksiti', nama: 'Kak Siti Zaleha', j: 'P', muka: 9, kulit: 1, tudung: 0x2a5a4a, budaya: 'melayu', islam: true, umur: 38, kerja: 'Pengerusi BAKAT kem', sifat: 'Tegas, prihatin', suka: ['masakan', 'buku'], benci: 'malas' },
  { id: 'unclewong', nama: 'Uncle Wong', j: 'L', muka: 1, kulit: 0, budaya: 'cina', islam: false, umur: 60, kerja: 'Tauke bengkel', sifat: 'Suka beri nasihat', suka: ['kopi', 'motosikal'], benci: 'tipu' },
];
export const watakOf = (id: string): Watak | undefined => WATAK.find(w => w.id === id);
export const HADIAH: { id: string; nama: string; rm: number; jenis: string }[] = [
  { id: 'bunga', nama: 'Bunga ros', rm: 25, jenis: 'romantik' }, { id: 'buku', nama: 'Buku', rm: 35, jenis: 'buku' }, { id: 'coklat', nama: 'Coklat', rm: 18, jenis: 'makan' }, { id: 'kopi', nama: 'Set kopi', rm: 40, jenis: 'kopi' },
  { id: 'anak_pokok', nama: 'Pokok hiasan', rm: 30, jenis: 'alam' }, { id: 'kaset', nama: 'Tiket konsert', rm: 80, jenis: 'muzik' }, { id: 'sarung', nama: 'Sarung tangan tunggang', rm: 60, jenis: 'motosikal' }, { id: 'bingkai', nama: 'Bingkai gambar', rm: 28, jenis: 'gambar' }, { id: 'jersi', nama: 'Jersi', rm: 70, jenis: 'sukan' }, { id: 'rempah', nama: 'Set rempah', rm: 22, jenis: 'masakan' }, { id: 'tiket', nama: 'Tiket wayang', rm: 32, jenis: 'wayang' },
];
export interface Hub { id: string; h: number; c: number; tahap: Tahap; jumpa: number; mula?: number; tegang?: boolean }
export interface Anak { nama: string; j: 'L' | 'P'; lahir: number }
export interface Kenderaan { id: string; jenis: 'kapcai' | 'skuter' | 'kereta'; nama: string; warna: number; minyak: number; servis: number; baki: number; ansur: number }
export interface Bil { id: string; nama: string; rm: number }
export interface Cutian { dari: number; hingga: number; sebab: string; lulus: boolean }
export interface Hidup {
  mula: boolean; lapar: number; dahaga: number; bersih: number; gembira: number; budaya: Budaya; negeri: NegeriId; tahun: number;
  bank: number; bilHari: number; tunggak: Bil[]; hub: Hub[]; anak: Anak[]; hamil: number; rumah: 'berek' | 'rkat'; kenderaan: Kenderaan[]; guna: string;
  cuti: Cutian | null; bakiCuti: number; hobi: Record<string, number>; capai: string[]; kenangan: { d: number; t: string }[]; auto: string[]; sijil: string[]; tahu: string[]; kira: Record<string, number>; babak: Record<string, number>; beg: Beg; dapur: number; rawat: number; sudah: Record<string, number>;
}
export const hidupBaru = (): Hidup => ({
  mula: false, lapar: 80, dahaga: 80, bersih: 90, gembira: 70, budaya: 'melayu', negeri: 'kl', tahun: 2027, bank: 300, bilHari: 7, tunggak: [], hub: [], anak: [], hamil: 0, rumah: 'berek', kenderaan: [], guna: '',
  cuti: null, bakiCuti: 14, hobi: {}, capai: [], kenangan: [], auto: [], sijil: [], tahu: [], kira: {}, babak: {}, beg: { ...BEG_ASAL }, dapur: 3, rawat: 0, sudah: {},
});
export const H = (s: Save): Hidup => s.hidup ??= hidupBaru();
const jepit = (v: number) => Math.max(0, Math.min(100, v));
export const tambah = (h: Hidup, k: 'lapar' | 'dahaga' | 'bersih' | 'gembira', d: number) => { h[k] = jepit(h[k] + d); };
export const kira = (s: Save, k: string, n = 1) => { const h = H(s); h.kira[k] = (h.kira[k] ?? 0) + n; };
export const kenang = (s: Save, t: string) => { const h = H(s); h.kenangan.push({ d: s.day, t }); if (h.kenangan.length > 60) h.kenangan.shift(); };

// ---------------------------------------------------------------- people
export const hubOf = (s: Save, id: string) => H(s).hub.find(q => q.id === id);
export function kenal(s: Save, id: string, d = 8): Hub { let q = hubOf(s, id); if (!q) { q = { id, h: 0, c: 0, tahap: 'kenal', jumpa: s.day }; H(s).hub.push(q); } ubahHub(s, q, d, 0); return q; }
export function ubahHub(s: Save, q: Hub, d: number, cinta: number): void {
  q.h = jepit(q.h + d); q.c = jepit(q.c + cinta); q.jumpa = s.day;
  if (q.tahap === 'kenal' && q.h >= 20) q.tahap = 'kawan'; if (q.tahap === 'kawan' && q.h >= 55) q.tahap = 'rapat';
}
/** 0..100 from shared interests, temperament and the player's habits */
export function serasi(s: Save, w: Watak): number { const h = H(s), hobi = Object.keys(h.hobi); return Math.min(98, 52 + w.suka.filter(x => hobi.includes(x)).length * 14 + (w.benci === 'lewat' && s.late > 0 ? -12 : 6) + (w.benci === 'boros' && s.money < 50 ? -8 : 0) + (w.benci === 'malas' && s.stats.kecergasan < 40 ? -6 : 4)); }
export const bolehCinta = (s: Save, w: Watak) => !!w.jadi && w.j !== (s.gender ?? 'L') && w.islam === ((s.agama ?? 'islam') === 'islam');
export const pasanganOf = (s: Save): Hub | undefined => H(s).hub.find(q => q.tahap === 'pasangan' || q.tahap === 'tunang' || q.tahap === 'kahwin');
export const isteri = (s: Save) => H(s).hub.find(q => q.tahap === 'kahwin');
export const kahwin = (s: Save) => !!isteri(s);
export const umurAnak = (s: Save, a: Anak) => Math.floor((s.day - a.lahir) / 28); // one game month a year, so children grow up during a career
export const peringkatAnak = (u: number) => u < 1 ? 'bayi' : u < 4 ? 'anak kecil' : u < 7 ? 'tadika' : u < 13 ? 'sekolah rendah' : u < 18 ? 'sekolah menengah' : 'dewasa';
export const panggilPasangan = (s: Save) => s.gender === 'P' ? 'suami' : 'isteri';

// ---------------------------------------------------------------- needs
/** needs over dt game minutes; heavy = running or training */
export function keperluan(s: Save, min: number, berat = 1): void {
  const h = H(s); tambah(h, 'lapar', -min * 0.085 * (berat > 1 ? 1.4 : 1)); tambah(h, 'dahaga', -min * 0.12 * berat); tambah(h, 'bersih', -min * 0.05 * berat); tambah(h, 'gembira', -min * 0.018);
}
/** how tired or hungry the body is: 1 = fine; scales running speed, stamina and activity results */
export function keadaan(s: Save): { k: number; amaran: string } {
  const h = H(s), a: string[] = []; let k = 1; if (h.lapar < 25) { k -= 0.12; a.push('lapar'); } if (h.dahaga < 25) { k -= 0.14; a.push('dahaga'); } if (h.gembira < 20) { k -= 0.06; a.push('murung'); } if (h.bersih < 15) a.push('perlu mandi'); if (h.rawat > s.day) { k -= 0.12; a.push('cedera ringan'); } return { k, amaran: a.join(', ') };
}

// ---------------------------------------------------------------- food
export interface Makanan { id: string; nama: string; rm: number; lapar: number; dahaga: number; gembira: number; tenaga: number; ikon: string }
export const MENU: Record<'mamak' | 'kantin' | 'kafe' | 'bazar', Makanan[]> = {
  mamak: [
    { id: 'roti_canai', nama: 'Roti canai kuah dal', rm: 1.8, lapar: 28, dahaga: 0, gembira: 4, tenaga: 8, ikon: '🫓' }, { id: 'nasi_lemak', nama: 'Nasi lemak ayam', rm: 8, lapar: 55, dahaga: -4, gembira: 8, tenaga: 16, ikon: '🍛' }, { id: 'mi_goreng', nama: 'Mi goreng mamak', rm: 7, lapar: 48, dahaga: -4, gembira: 7, tenaga: 14, ikon: '🍜' },
    { id: 'tosai', nama: 'Tosai masala', rm: 4, lapar: 34, dahaga: 0, gembira: 5, tenaga: 10, ikon: '🥞' }, { id: 'teh_tarik', nama: 'Teh tarik', rm: 2.2, lapar: 4, dahaga: 32, gembira: 7, tenaga: 5, ikon: '🧋' }, { id: 'milo', nama: 'Milo ais', rm: 3.2, lapar: 8, dahaga: 34, gembira: 7, tenaga: 7, ikon: '🥤' }, { id: 'kopi_o', nama: 'Kopi O', rm: 1.8, lapar: 0, dahaga: 24, gembira: 4, tenaga: 9, ikon: '☕' }, { id: 'limau', nama: 'Limau ais', rm: 2.5, lapar: 0, dahaga: 42, gembira: 4, tenaga: 3, ikon: '🍋' },
  ],
  kantin: [{ id: 'roti', nama: 'Roti krim', rm: 2, lapar: 16, dahaga: 0, gembira: 2, tenaga: 6, ikon: '🍞' }, { id: 'mi_sup', nama: 'Mi sup', rm: 5, lapar: 40, dahaga: 10, gembira: 4, tenaga: 12, ikon: '🍜' }, { id: 'air', nama: 'Air mineral', rm: 1.5, lapar: 0, dahaga: 40, gembira: 0, tenaga: 2, ikon: '💧' }],
  kafe: [{ id: 'latte', nama: 'Latte', rm: 12, lapar: 6, dahaga: 26, gembira: 10, tenaga: 10, ikon: '☕' }, { id: 'kek', nama: 'Kek keju', rm: 14, lapar: 24, dahaga: 0, gembira: 12, tenaga: 6, ikon: '🍰' }, { id: 'pasta', nama: 'Pasta', rm: 22, lapar: 52, dahaga: 0, gembira: 10, tenaga: 14, ikon: '🍝' }],
  bazar: [{ id: 'ayam_percik', nama: 'Ayam percik', rm: 8, lapar: 40, dahaga: 0, gembira: 8, tenaga: 12, ikon: '🍗' }, { id: 'kuih', nama: 'Kuih-muih', rm: 5, lapar: 18, dahaga: 0, gembira: 8, tenaga: 5, ikon: '🍡' }, { id: 'air_balang', nama: 'Air balang', rm: 4, lapar: 0, dahaga: 40, gembira: 6, tenaga: 4, ikon: '🥤' }, { id: 'murtabak', nama: 'Murtabak', rm: 7, lapar: 44, dahaga: 0, gembira: 8, tenaga: 13, ikon: '🥙' }],
};
export function makan(s: Save, m: Makanan): void { const h = H(s); tambah(h, 'lapar', m.lapar); tambah(h, 'dahaga', m.dahaga); tambah(h, 'gembira', m.gembira); s.energy = Math.min(100, s.energy + m.tenaga); kira(s, 'makan'); }

// ---------------------------------------------------------------- money, bills, leave
/** weekly bills, a quarter of the monthly amount */
export function bilMinggu(s: Save): Bil[] {
  const h = H(s), b: Bil[] = [{ id: 'telefon', nama: 'Bil telefon & internet', rm: 12 }]; if (h.rumah === 'rkat') b.push({ id: 'api', nama: 'Elektrik & air rumah', rm: 22 }, { id: 'rumah', nama: 'Sewa rumah keluarga', rm: 30 }); if (h.anak.length) b.push({ id: 'anak', nama: `Perbelanjaan anak (${h.anak.length})`, rm: 28 * h.anak.length });
  for (const k of h.kenderaan) if (k.ansur > 0) b.push({ id: 'k_' + k.id, nama: `Ansuran ${k.nama}`, rm: k.ansur }); return b;
}
export function bayarBil(s: Save): { jumlah: number; ok: boolean } { const h = H(s), t = h.tunggak.reduce((a, b) => a + b.rm, 0); if (s.money < t) return { jumlah: t, ok: false }; s.money -= t; for (const b of h.tunggak) if (b.id.startsWith('k_')) { const v = h.kenderaan.find(k => 'k_' + k.id === b.id); if (v) { v.baki = Math.max(0, v.baki - b.rm); if (v.baki <= 0) v.ansur = 0; } } h.tunggak = []; kira(s, 'bil'); return { jumlah: t, ok: true }; }
/** ask for leave: the commander weighs discipline, warnings, notice and duties */
export function mohonCuti(s: Save, dari: number, hari: number, sebab: string, perayaan: boolean): { lulus: boolean; kenapa: string } {
  const h = H(s); if (h.cuti) return { lulus: false, kenapa: 'Anda sudah ada permohonan cuti.' }; if (hari > h.bakiCuti) return { lulus: false, kenapa: `Baki cuti hanya ${h.bakiCuti} hari.` }; if (s.posting) return { lulus: false, kenapa: 'Anda sedang bertugas di posting. Mohon selepas tamat.' };
  if (s.late >= 3) return { lulus: false, kenapa: 'Rekod kehadiran: 3 amaran atau lebih. Perbaiki disiplin dahulu.' }; if (dari - s.day < 1 && sebab !== 'kecemasan') return { lulus: false, kenapa: 'Permohonan mesti dibuat sekurang-kurangnya sehari awal (kecuali kecemasan).' };
  // half the company must stay on duty over a festival; everybody gets a fair turn
  if (perayaan && (s.day + s.noTentera.charCodeAt(3)) % 3 === 0 && !h.sudah.giliran) { h.sudah.giliran = s.day; return { lulus: false, kenapa: 'Giliran anda bertugas pada perayaan ini. Giliran cuti anda dijamin pada perayaan berikutnya.' }; }
  h.cuti = { dari, hingga: dari + hari - 1, sebab, lulus: true }; h.bakiCuti -= hari; s.log.push({ day: s.day, text: `Cuti diluluskan: ${hari} hari (${sebab})` }); return { lulus: true, kenapa: `Diluluskan oleh Ketua Kompeni: hari ${dari} hingga ${dari + hari - 1}.` };
}
export const sedangCuti = (s: Save) => { const c = H(s).cuti; return !!c && c.lulus && s.day >= c.dari && s.day <= c.hingga; };

// ---------------------------------------------------------------- end of day
/** night-time changes; returns lines for the evening report */
export function tamatHari(s: Save): string[] {
  const h = H(s), out: string[] = [];
  if (h.cuti && s.day >= h.cuti.hingga) { out.push('Cuti tamat. Lapor diri esok.'); h.cuti = null; }
  if (s.day >= h.bilHari) { h.bilHari = s.day + 7; if (h.tunggak.length) { s.money = Math.max(0, s.money - 15); out.push('Bil lama tertunggak: caj lewat RM15.'); } h.tunggak.push(...bilMinggu(s)); out.push(`Bil mingguan sampai: RM${h.tunggak.reduce((a, b) => a + b.rm, 0)}. Bayar melalui telefon.`); }
  for (const q of h.hub) { const lama = s.day - q.jumpa; if (lama > 4 && q.h > 10) q.h = jepit(q.h - 1); if ((q.tahap === 'pasangan' || q.tahap === 'tunang' || q.tahap === 'kahwin') && lama >= 3) { q.c = jepit(q.c - 3); if (lama === 3) out.push(`${watakOf(q.id)?.nama.split(' ')[0]} rindu. Telefon atau jumpa dia.`); } if (q.tahap === 'pasangan' && q.c < 15) { q.tahap = 'bekas'; out.push(`Hubungan dengan ${watakOf(q.id)?.nama} berakhir kerana lama tidak dihubungi.`); tambah(h, 'gembira', -20); } }
  if (h.hamil && s.day - h.hamil >= 9 && !h.sudah.bersalin_sedia) { h.sudah.bersalin_sedia = s.day; out.push('Doktor kata bila-bila masa sahaja lagi. Sediakan beg hospital!'); }
  tambah(h, 'gembira', kahwin(s) ? 6 : 3); h.bersih = Math.max(55, h.bersih); return out;
}

// ---------------------------------------------------------------- achievements
export const CAPAI: { id: string; nama: string; ket: string; ikon: string; ok: (s: Save, h: Hidup) => boolean; rahsia?: boolean }[] = [
  { id: 'mula', nama: 'Hari Pertama', ket: 'Tamatkan hari pertama', ikon: '🌅', ok: s => s.day > 1 }, { id: 'minggu', nama: 'Sebulan di Kem', ket: 'Bertugas 28 hari', ikon: '📅', ok: s => s.day > 28 }, { id: 'setahun', nama: 'Setahun Berkhidmat', ket: 'Bertugas 365 hari', ikon: '🎖️', ok: s => s.day > 365 },
  { id: 'babak10', nama: 'Hidup Penuh Cerita', ket: 'Tamatkan 10 babak berbeza', ikon: '🎬', ok: (_, h) => Object.keys(h.babak).length >= 10 }, { id: 'babak30', nama: 'Pengalaman Luas', ket: 'Tamatkan 30 babak berbeza', ikon: '📚', ok: (_, h) => Object.keys(h.babak).length >= 30 }, { id: 'babak60', nama: 'Veteran', ket: 'Tamatkan 60 babak berbeza', ikon: '🏆', ok: (_, h) => Object.keys(h.babak).length >= 60 },
  { id: 'cemerlang', nama: 'Cemerlang', ket: 'Skor 95 ke atas dalam 5 babak', ikon: '⭐', ok: (_, h) => Object.values(h.babak).filter(v => v >= 95).length >= 5 }, { id: 'kawan5', nama: 'Ramai Kawan', ket: 'Kenal 5 orang', ikon: '🤝', ok: (_, h) => h.hub.length >= 5 }, { id: 'pasangan', nama: 'Hati Berbunga', ket: 'Mulakan hubungan istimewa', ikon: '💞', ok: s => !!pasanganOf(s) },
  { id: 'nikah', nama: 'Selamat Pengantin Baru', ket: 'Berkahwin', ikon: '💍', ok: s => kahwin(s) }, { id: 'anak', nama: 'Ibu Bapa', ket: 'Terima cahaya mata pertama', ikon: '👶', ok: (_, h) => h.anak.length > 0 }, { id: 'motor', nama: 'Tunggangan Sendiri', ket: 'Miliki motosikal atau kereta', ikon: '🏍️', ok: (_, h) => h.kenderaan.length > 0 },
  { id: 'jimat', nama: 'Tabung Kuda', ket: 'Simpanan bank RM3,000', ikon: '🏦', ok: (_, h) => h.bank >= 3000 }, { id: 'muhibah', nama: 'Rumah Terbuka', ket: 'Sambut 5 perayaan berbeza', ikon: '🎉', ok: (_, h) => Object.keys(h.babak).filter(k => k.startsWith('raya_')).length >= 5 }, { id: 'wira', nama: 'Wira Rakyat', ket: 'Selesaikan 5 kecemasan', ikon: '🚨', ok: (_, h) => Object.keys(h.babak).filter(k => k.startsWith('cemas_')).length >= 5 },
  { id: 'pasak', nama: 'Pasak Bumi', ket: 'Tamatkan Eksesais Pasak Bumi', ikon: '⛰️', ok: (_, h) => h.sijil.includes('Eksesais Pasak Bumi') }, { id: 'hariatm', nama: '16 September', ket: 'Hadir sambutan Hari ATM', ikon: '🇲🇾', ok: (_, h) => (h.babak.istiadat_atm ?? 0) > 0 }, { id: 'kor', nama: 'Pakar Kor', ket: 'Tamatkan semua tugas dan latihan khusus kor anda', ikon: '🛡️', ok: (s, h) => ['1', '2', 'x'].every(k => (h.babak[`k_${s.kor}_${k}`] ?? 0) > 0) || (s.kor === 'tldm' && ['laut_geladak', 'laut_jeti', 'laut_anjungan'].every(k => h.babak[k])) || (s.kor === 'tudm' && ['udara_marshal', 'udara_senggara', 'udara_kargo'].every(k => h.babak[k])) },
  { id: 'mamak', nama: 'Geng Mamak', ket: 'Makan 20 kali di luar', ikon: '🫓', ok: (_, h) => (h.kira.makan ?? 0) >= 20 }, { id: 'jarak', nama: 'Jurutunggang', ket: 'Tunggang atau pandu 100 km', ikon: '🛣️', ok: (_, h) => (h.kira.km ?? 0) >= 100 }, { id: 'gajah', nama: 'Gajah Emas', ket: 'Jumpa arca gajah emas yang tersembunyi', ikon: '🐘', ok: (_, h) => h.tahu.includes('gajah'), rahsia: true },
];
/** newly earned achievements */
export function semakCapai(s: Save): typeof CAPAI { const h = H(s), baru = CAPAI.filter(c => !h.capai.includes(c.id) && c.ok(s, h)); for (const c of baru) { h.capai.push(c.id); s.money += 20; } return baru; }
export const statNama: Record<Stat, string> = { kecergasan: 'Kecergasan', disiplin: 'Disiplin', menembak: 'Menembak', navigasi: 'Navigasi', kepimpinan: 'Kepimpinan' };
