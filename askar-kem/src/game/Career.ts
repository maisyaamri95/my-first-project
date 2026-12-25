import { rollEvents, type DayEvent } from './Events';
// Career state: path (officer / other ranks), rank, stats, money, day and time, schedule.
export type Path = 'pegawai' | 'llp';
export type Stat = 'kecergasan' | 'disiplin' | 'menembak' | 'navigasi' | 'kepimpinan';
export const STATS: [Stat, string][] = [
  ['kecergasan', 'Kecergasan'], ['disiplin', 'Disiplin'], ['menembak', 'Menembak'], ['navigasi', 'Navigasi'], ['kepimpinan', 'Kepimpinan'],
];
export type ActId = 'larian' | 'kawad' | 'menembak' | 'navigasi' | 'kelas' | 'kawalan' | 'periksa' | 'panji' | 'para' | 'komando' | 'halangan' | 'rondaan' | 'agama' | 'panglima' | 'latihan' | 'pangkat' | 'kor';
export type Kor = 'infantri' | 'armor' | 'artileri' | 'polis' | 'para' | 'khas';

/** corps (kor) the player joins: beret colour and a small starting bonus. Unit names are fictional. */
export const KOR: Record<Kor, { name: string; unit: string; beret: number; beretName: string; bonus: Partial<Record<Stat, number>>; desc: string }> = {
  infantri: { name: 'Infantri', unit: 'Batalion ke-27 Rejimen Infantri', beret: 0x23381c, beretName: 'hijau gelap', bonus: { kecergasan: 4, navigasi: 3 }, desc: 'Tulang belakang tentera darat. Bertempur berjalan kaki di hutan dan bandar.' },
  armor: { name: 'Armor', unit: 'Rejimen ke-14 Armor', beret: 0x121212, beretName: 'hitam', bonus: { kepimpinan: 3, navigasi: 3 }, desc: 'Kru kereta kebal dan kenderaan perisai. Pantas dan berperisai.' },
  artileri: { name: 'Artileri', unit: 'Rejimen ke-9 Artileri', beret: 0x1a2340, beretName: 'biru tua', bonus: { menembak: 5, kepimpinan: 1 }, desc: 'Meriam dan roket. Bantuan tembakan dari jarak jauh.' },
  polis: { name: 'Polis Tentera', unit: 'Kompeni ke-3 Polis Tentera', beret: 0x8a1c1c, beretName: 'merah', bonus: { disiplin: 6 }, desc: 'Jaga disiplin, keselamatan kem dan kawalan pintu.' },
  para: { name: 'Briged Para', unit: 'Batalion ke-8 Para (Pasukan Atur Gerak Cepat)', beret: 0x6b1426, beretName: 'merah marun', bonus: { kecergasan: 5 }, desc: 'Pasukan payung terjun. Dihantar pantas melalui udara. Perlu Sayap Payung Terjun.' },
  khas: { name: 'Pasukan Khas', unit: 'Kompeni ke-5 Pasukan Khas', beret: 0x2c6b2c, beretName: 'hijau', bonus: { kecergasan: 4, navigasi: 4 }, desc: 'Operasi khas: peninjauan, serbuan dan anti-pengganas. Perlu lulus Pemilihan Pasukan Khas.' },
};
/** extra requirement before joining a corps (course id) */
/** regiments / battalions inside each corps (fictional numbering); index 0 is the default */
export const REJIMEN: Record<Kor, { name: string; desc: string }[]> = {
  infantri: [
    { name: 'Batalion ke-27 Rejimen Infantri', desc: 'Batalion infantri standard: hutan, bandar dan kawalan keselamatan.' },
    { name: 'Batalion ke-12 Renjer Hutan', desc: 'Pakar peninjauan dan jejak di hutan tebal.' },
    { name: 'Batalion ke-4 Infantri Mekanis', desc: 'Infantri yang bergerak dengan kenderaan perisai 8x8.' },
  ],
  armor: [
    { name: 'Rejimen ke-14 Armor', desc: 'Kereta kebal tempur utama.' },
    { name: 'Rejimen ke-11 Kavalri Ringan', desc: 'Peninjauan berperisai dengan kenderaan beroda.' },
  ],
  artileri: [
    { name: 'Rejimen ke-9 Artileri', desc: 'Meriam medan 105 mm.' },
    { name: 'Rejimen ke-21 Artileri Pertahanan Udara', desc: 'Peluru berpandu dan meriam anti-pesawat.' },
    { name: 'Rejimen ke-5 Roket', desc: 'Pelancar roket berganda.' },
  ],
  polis: [
    { name: 'Kompeni ke-3 Polis Tentera', desc: 'Kawalan disiplin dan keselamatan kem.' },
    { name: 'Unit Siasatan Polis Tentera', desc: 'Siasat kes disiplin dan jenayah dalam tentera.' },
  ],
  para: [
    { name: 'Batalion ke-8 Para', desc: 'Pasukan atur gerak cepat melalui udara.' },
    { name: 'Batalion ke-10 Para', desc: 'Batalion para kedua dalam briged.' },
  ],
  khas: [
    { name: 'Kompeni ke-5 Pasukan Khas', desc: 'Peninjauan jarak jauh dan serbuan.' },
    { name: 'Skuadron ke-2 Pasukan Khas', desc: 'Anti-pengganas dan menyelamat tebusan.' },
  ],
};
export const unitOf = (s: { kor: Kor; rejimen?: number }) => (REJIMEN[s.kor][s.rejimen ?? 0] ?? REJIMEN[s.kor][0]).name;

/** further study: away for some days (paid), then stat gains and a qualification in the file */
export const STUDIES: { id: string; name: string; desc: string; days: number; minRank: Record<Path, number>; need: Partial<Record<Stat, number>>; gain: Partial<Record<Stat, number>>; imej?: number }[] = [
  { id: 'bahasa', name: 'Kursus Bahasa Asing (Bahasa Arab / Perancis)', desc: 'Untuk tugas pengaman PBB dan atase.', days: 1, minRank: { llp: 1, pegawai: 1 }, need: {}, gain: { kepimpinan: 2 }, imej: 6 },
  { id: 'diploma', name: 'Diploma Pengajian Ketenteraan', desc: 'Pengajian separuh masa di kolej tentera.', days: 1, minRank: { llp: 1, pegawai: 0 }, need: { disiplin: 40 }, gain: { kepimpinan: 4, navigasi: 2, disiplin: 2 } },
  { id: 'ijazah', name: 'Ijazah Sarjana Muda (Pengajian Strategik)', desc: 'Di universiti pertahanan. Gaji dibayar sepanjang belajar.', days: 2, minRank: { llp: 2, pegawai: 1 }, need: { kepimpinan: 45 }, gain: { kepimpinan: 8, disiplin: 3 } },
  { id: 'sarjana', name: 'Sarjana (Kolej Staf & Pertahanan)', desc: 'Untuk pegawai kanan: strategi, dasar dan perancangan.', days: 2, minRank: { llp: 99, pegawai: 3 }, need: { kepimpinan: 62 }, gain: { kepimpinan: 10, navigasi: 3 } },
];

export const KOR_NEED: Partial<Record<Kor, string>> = { para: 'para', khas: 'komando' };

export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
/** day 1 is a Monday */
export const dayName = (day: number) => HARI[day % 7];
export const isFriday = (day: number) => day % 7 === 5;

/** fictional chain of command for the player's company */
export const CHAIN = [
  { role: 'Pegawai Memerintah', rank: 'Lt Kol', name: 'Haris bin Mansor' },
  { role: 'Ketua Kompeni', rank: 'Mejar', name: 'Rahim bin Ismail' },
  { role: 'Adjutan', rank: 'Kapten', name: 'Nurul Ain binti Zakaria' },
  { role: 'Ketua Platun', rank: 'Leftenan', name: 'Daniel Raj a/l Muthu' },
  { role: 'Sarjan Mejar Rejimen', rank: 'PW I', name: 'Zulkifli bin Omar' },
  { role: 'Sarjan Platun', rank: 'Sarjan', name: 'Wong Kah Meng' },
];
export type Place = 'trek' | 'padang' | 'sasar' | 'hutan' | 'pejabat' | 'pintu' | 'dewan' | 'berek' | 'kantin' | 'halangan' | 'masjid' | 'surau' | 'kompeni' | 'aset';

export const RANKS: Record<Path, { name: string; short: string; pay: number; need: number }[]> = {
  pegawai: [
    { name: 'Kadet Pegawai', short: 'Kdt', pay: 60, need: 0 },
    { name: 'Leftenan Muda', short: 'Lt M', pay: 110, need: 22 },
    { name: 'Leftenan', short: 'Lt', pay: 135, need: 25 },
    { name: 'Kapten', short: 'Kapt', pay: 165, need: 28 },
    { name: 'Mejar', short: 'Mej', pay: 205, need: 31 },
    { name: 'Leftenan Kolonel', short: 'Lt Kol', pay: 250, need: 34 },
    { name: 'Kolonel', short: 'Kol', pay: 300, need: 37 },
    { name: 'Brigedier Jeneral', short: 'Brig Jen', pay: 360, need: 40 },
    { name: 'Mejar Jeneral', short: 'Mej Jen', pay: 430, need: 44 },
    { name: 'Leftenan Jeneral', short: 'Lt Jen', pay: 510, need: 48 },
    { name: 'Jeneral', short: 'Jen', pay: 600, need: 52 },
  ],
  llp: [
    { name: 'Rekrut', short: 'Rkt', pay: 40, need: 0 },
    { name: 'Prebet', short: 'Pbt', pay: 60, need: 20 },
    { name: 'Lans Koperal', short: 'L/Kpl', pay: 70, need: 23 },
    { name: 'Koperal', short: 'Kpl', pay: 82, need: 26 },
    { name: 'Sarjan', short: 'Sjn', pay: 98, need: 29 },
    { name: 'Staf Sarjan', short: 'S/Sjn', pay: 115, need: 32 },
    { name: 'Pegawai Waran II', short: 'PW II', pay: 135, need: 35 },
    { name: 'Pegawai Waran I', short: 'PW I', pay: 160, need: 38 },
  ],
};

/** how much each stat counts toward promotion on each path */
export const WEIGHTS: Record<Path, Record<Stat, number>> = {
  pegawai: { kecergasan: 1, disiplin: 1, menembak: 0.8, navigasi: 1.2, kepimpinan: 2 },
  llp: { kecergasan: 1.5, disiplin: 1.5, menembak: 1.3, navigasi: 0.9, kepimpinan: 0.8 },
};

export interface SchedItem { id: string; act?: ActId; meal?: boolean; chore?: boolean; place: Place; at: number; dur: number; label: string; dress?: string }

/** daily timetable (minutes from midnight). Range and jungle alternate; guard duty on odd days. */
export function scheduleFor(day: number): SchedItem[] {
  const wd = day % 7;
  const odd = day % 2 === 1;
  const tidur: SchedItem = { id: 'tidur', place: 'berek', at: 22 * 60 + 30, dur: 0, label: 'Lampu padam: tidur di berek' };
  if (wd === 0) { // Sunday: rest day, outing allowed
    return [
      { id: 'sarapan', meal: true, place: 'dewan', at: 7 * 60 + 30, dur: 30, label: 'Sarapan' },
      { id: 'tghari', meal: true, place: 'dewan', at: 12 * 60 + 30, dur: 30, label: 'Makan tengah hari' },
      { id: 'malam', meal: true, place: 'dewan', at: 19 * 60, dur: 30, label: 'Makan malam' },
      tidur,
    ];
  }
  if (wd === 6) { // Saturday: inspection and fatigues
    return [
      { id: 'larian', act: 'larian', place: 'trek', at: 6 * 60, dur: 30, label: 'Latihan fizikal: larian 2.4 km', dress: 'Baju PT' },
      { id: 'sarapan', meal: true, place: 'dewan', at: 7 * 60, dur: 30, label: 'Sarapan' },
      { id: 'periksa', act: 'periksa', place: 'berek', at: 8 * 60 + 30, dur: 60, label: 'Pemeriksaan berek oleh SMR', dress: 'Celoreng No. 5' },
      { id: 'kerjaam', chore: true, place: 'padang', at: 10 * 60 + 30, dur: 120, label: 'Kerja am: gotong-royong kawasan kem', dress: 'Baju kerja (No. 4)' },
      { id: 'tghari', meal: true, place: 'dewan', at: 12 * 60 + 30, dur: 30, label: 'Makan tengah hari' },
      { id: 'malam', meal: true, place: 'dewan', at: 19 * 60, dur: 30, label: 'Makan malam' },
      tidur,
    ];
  }
  const list: SchedItem[] = [
    wd === 1
      ? { id: 'larian', act: 'larian', place: 'trek', at: 6 * 60, dur: 45, label: 'Ujian Kecergasan Fizikal: tekan tubi, bangkit tubi, tarik tubi & larian 2.4 km', dress: 'Baju PT' }
      : wd === 2 || wd === 4
      ? { id: 'larian', act: 'larian', place: 'trek', at: 6 * 60, dur: 30, label: 'PT pagi: lompat bintang, tekan tubi, bangkit tubi, guling sisi (salah = denda)', dress: 'Baju PT' }
      : { id: 'larian', act: 'larian', place: 'trek', at: 6 * 60, dur: 30, label: 'Latihan fizikal: larian 2.4 km', dress: 'Baju PT' },
    { id: 'sarapan', meal: true, place: 'dewan', at: 7 * 60, dur: 30, label: 'Sarapan' },
    wd === 4
      ? { id: 'panji', act: 'panji', place: 'padang', at: 8 * 60, dur: 90, label: 'Istiadat Perarakan Panji-Panji', dress: 'Pakaian Istiadat No. 3, beret & senapang' }
      : { id: 'kawad', act: 'kawad', place: 'padang', at: 8 * 60, dur: 60, label: 'Kawad kaki', dress: 'Celoreng No. 5, beret' },
    wd === 2 && Math.floor(day / 7) % 2 === 0
      ? { id: 'panglima', act: 'panglima', place: 'padang', at: 10 * 60, dur: 60, label: 'Lawatan Panglima Medan: kawalan kehormatan', dress: 'Pakaian Istiadat No. 3' }
      : odd
      ? { id: 'menembak', act: 'menembak', place: 'sasar', at: 10 * 60, dur: 60, label: 'Latihan menembak', dress: 'Celoreng, topi keledar & vest' }
      : { id: 'navigasi', act: 'navigasi', place: 'hutan', at: 10 * 60, dur: 90, label: 'Navigasi hutan', dress: 'Celoreng, topi hutan & webbing' },
    ...(wd >= 1 && wd <= 4 ? [{ id: 'kor', act: 'kor', place: 'aset', at: 11 * 60 + 45, dur: 40, label: 'Latihan kor (ikut kor anda)', dress: 'Celoreng, topi keledar & vest' } as SchedItem] : []),
    isFriday(day)
      ? { id: 'tghari', meal: true, place: 'dewan', at: 12 * 60, dur: 30, label: 'Makan tengah hari (awal, hari Jumaat)' }
      : { id: 'tghari', meal: true, place: 'dewan', at: 12 * 60 + 30, dur: 30, label: 'Makan tengah hari' },
    ...(isFriday(day) ? [{ id: 'agama', act: 'agama', place: 'masjid', at: 13 * 60, dur: 60, label: 'Solat Jumaat & tazkirah (bukan Islam: Kelas Moral)', dress: 'Pakaian kemas (baju kerja)' } as SchedItem] : []),
    { id: 'kelas', act: 'kelas', place: 'pejabat', at: 14 * 60, dur: 60, label: 'Kelas kepimpinan', dress: 'Baju kerja (No. 4), beret' },
    LATIHAN_ITEM(day),
    { id: 'halangan', act: 'halangan', place: 'halangan', at: 16 * 60, dur: 45, label: 'Latihan halangan (obstacle course)', dress: 'Baju PT' },
    ...(wd === 1 || wd === 2 || wd === 4 ? [{ id: 'agama', act: 'agama', place: 'surau', at: 17 * 60 + 30, dur: 45, label: 'Kuliah agama di Surau Al-Ikhlas, sebelah berek (bukan Islam: Pendidikan Moral)', dress: 'Baju kerja (No. 4)' } as SchedItem] : []),
    { id: 'malam', meal: true, place: 'dewan', at: 19 * 60, dur: 30, label: isFriday(day) ? 'Malam Mess Rejimen (makan malam rasmi)' : 'Makan malam', dress: isFriday(day) ? 'Pakaian Mess' : undefined },
  ];
  if (!odd) list.push({ id: 'rondaan', act: 'rondaan', place: 'hutan', at: 20 * 60 + 30, dur: 60, label: 'Rondaan malam di hutan (NVG)', dress: 'Celoreng, topi hutan & webbing' });
  if (odd) list.push({ id: 'kawalan', act: 'kawalan', place: 'pintu', at: 20 * 60 + 30, dur: 90, label: 'Tugas kawalan pintu', dress: 'Celoreng, beret & senapang' });
  list.push(tidur);
  return list;
}

/** daily skill session at 1500, rotating by day */
export const LATIHAN_KINDS = ['senjata', 'bayonet', 'medik', 'radio', 'medan'] as const;
export type LatihanKind = typeof LATIHAN_KINDS[number];
export const LATIHAN_NAME: Record<LatihanKind, string> = {
  senjata: 'Kelas senjata: bongkar & pasang senapang', bayonet: 'Latihan bayonet', medik: 'Pertolongan cemas tempur',
  radio: 'Kelas semboyan: prosedur radio', medan: 'Kraf medan: dirikan basha & kubu',
};
export const latihanKind = (day: number): LatihanKind => LATIHAN_KINDS[day % LATIHAN_KINDS.length];
function LATIHAN_ITEM(day: number): SchedItem {
  const k = latihanKind(day);
  return { id: 'latihan', act: 'latihan', place: k === 'bayonet' || k === 'medan' ? 'padang' : 'kompeni', at: 15 * 60, dur: 40, label: LATIHAN_NAME[k], dress: 'Celoreng No. 5, beret' };
}
export const WINDOW_BEFORE = 30, WINDOW_AFTER = 30, LATE_AFTER = 5;

export const SHOP: { id: string; name: string; desc: string; price: number; once: boolean }[] = [
  { id: 'kasut', name: 'Kasut larian', desc: 'Stamina +25% masa lari', price: 150, once: true },
  { id: 'cermin', name: 'Cermin mata menembak', desc: 'Senapang kurang bergoyang', price: 120, once: true },
  { id: 'kompas', name: 'Kompas digital', desc: 'Tunjuk arah & jarak ke CP masa navigasi', price: 220, once: true },
  { id: 'jam', name: 'Jam tangan G', desc: 'Papar masa ke aktiviti seterusnya', price: 90, once: true },
  { id: 'isotonik', name: 'Air isotonik', desc: 'Tenaga +15', price: 3, once: false },
  { id: 'roti', name: 'Roti krim', desc: 'Tenaga +10', price: 2, once: false },
];

export interface Save {
  v: 1;
  name: string;
  gender?: 'L' | 'P';     // lelaki / perempuan: addressed as tuan / puan
  path: Path;
  skin: number;
  rank: number;
  stats: Record<Stat, number>;
  money: number;
  day: number;
  time: number;           // minutes from midnight
  energy: number;
  done: string[];         // schedule ids done (or missed) today
  late: number;           // warnings this rank
  owned: string[];
  medals: string[];
  lastEval: number;       // day of last promotion board
  log: { day: number; text: string }[];
  best: Partial<Record<ActId, number>>;
  agama?: 'islam' | 'moral';
  rejimen?: number;
  rejDay?: number;
  studies?: string[];
  solat?: string[];
  /** last day each once-a-day RKAT / office action was done, by key */
  daily?: Record<string, number>;
  dayStats: Partial<Record<Stat, number>>;
  dayPay: number;
  kor: Kor;
  noTentera: string;
  hormat: number;         // salutes rewarded today (capped)
  courses: string[];      // finished courses / licences
  posting: { id: string; until: number } | null;
  korDay: number;         // day of the last corps change
  imej: number;           // public image of the unit, 0..100
  missionDay: number;     // last day a mission was taken
  paraJumps: number;      // successful jumps on the basic parachute course
  courseDay: number;      // last day a practical course session was done
  squad: SquadMember[];   // anak buah under the player's command
  squadDay: number;       // last day squad issues were rolled
  squadIssue: { who: number; id: string } | null;
  squadCare: number[];    // members checked on today
  events: DayEvent[];     // today's random happenings
  savedAt?: number;       // ms timestamp of the last write (newest copy wins)
  pos?: { x: number; z: number; h: number }; // where the player stood in free roam
}

export interface SquadMember { name: string; rank: string; moral: number; cergas: number; note: string }

/** fictional unit vision, mission and core values shown in the HQ */
export const VISI = 'Pasukan darat yang profesional, berdisiplin dan sentiasa siap siaga mempertahankan kedaulatan negara.';
export const MISI = 'Melatih dan menyediakan anggota yang cergas, berkemahiran dan berintegriti untuk mempertahankan negara serta membantu rakyat ketika bencana dan keperluan.';
export const NILAI = ['Taat setia kepada Raja dan Negara', 'Berani dan sanggup berkorban', 'Amanah dan berintegriti', 'Disiplin dan profesional', 'Setia kawan'];

/** courses on the career ladder. needRank applies to the player's current path */
export const COURSES: { id: string; name: string; desc: string; path: Path | 'semua'; minRank: number; need: Partial<Record<Stat, number>>; days: number; unlock: string }[] = [
  { id: 'lesen', name: 'Lesen Memandu Tentera', desc: 'Ujian memandu dalam kem. Wajib untuk memandu lori 3 tan dan kenderaan perisai.', path: 'semua', minRank: 0, need: {}, days: 0, unlock: 'Pandu lori & kenderaan perisai, misi konvoi' },
  { id: 'kkb', name: 'Kursus Kepimpinan Bintara', desc: 'Kursus untuk Koperal yang mahu jadi Sarjan.', path: 'llp', minRank: 3, need: { kepimpinan: 34, disiplin: 36 }, days: 1, unlock: 'Syarat naik pangkat Sarjan' },
  { id: 'tauliah', name: 'Kursus Pegawai Kadet (dari LLP)', desc: 'Anggota LLP yang cemerlang (Lans Koperal ke atas) boleh ditauliahkan sebagai pegawai.', path: 'llp', minRank: 1, need: { kepimpinan: 34, disiplin: 36 }, days: 1, unlock: 'Ditauliahkan sebagai Leftenan Muda' },
  { id: 'kapm', name: 'Kursus Asas Pegawai Muda', desc: 'Taktik platun dan pentadbiran untuk pegawai muda.', path: 'pegawai', minRank: 1, need: { kepimpinan: 36 }, days: 1, unlock: 'Syarat naik pangkat Kapten' },
  { id: 'para', name: 'Kursus Asas Payung Terjun', desc: 'Satu terjunan dari pesawat pengangkut ke zon terjun. Lulus dapat Sayap Payung Terjun.', path: 'semua', minRank: 1, need: { kecergasan: 38, disiplin: 34 }, days: 0, unlock: 'Sayap Payung Terjun, boleh tukar ke Briged Para' },
  { id: 'komando', name: 'Pemilihan Pasukan Khas', desc: 'Kawad bebanan, halangan, ujian mental dan "loceng berhenti". Ramai gugur.', path: 'semua', minRank: 2, need: { kecergasan: 48, disiplin: 44, navigasi: 38 }, days: 0, unlock: 'Beret hijau, boleh tukar ke Pasukan Khas' },
  { id: 'kpk', name: 'Kursus Pertahanan Kebangsaan', desc: 'Strategi pertahanan negara untuk Kolonel yang dicalonkan ke pangkat Jeneral.', path: 'pegawai', minRank: 6, need: { kepimpinan: 42 }, days: 1, unlock: 'Syarat naik pangkat Brigedier Jeneral' },
  { id: 'staf', name: 'Kursus Staf', desc: 'Perancangan operasi peringkat briged.', path: 'pegawai', minRank: 3, need: { kepimpinan: 46, navigasi: 38 }, days: 1, unlock: 'Syarat naik pangkat Mejar' },
];
/** course required to be promoted INTO a rank (path, rank index) */
export const RANK_COURSE: Record<Path, Record<number, string>> = { llp: { 4: 'kkb' }, pegawai: { 3: 'kapm', 4: 'staf', 7: 'kpk' } };

export const POSTINGS: { id: string; name: string; desc: string; days: number; elaun: number; minRank: Record<Path, number>; need: Partial<Record<Stat, number>> }[] = [
  { id: 'briged', name: 'Markas Briged, Kuala Lumpur', desc: 'Tugas staf dan pentadbiran di markas. Kelas memberi lebih markah kepimpinan.', days: 3, elaun: 10, minRank: { llp: 2, pegawai: 1 }, need: { kepimpinan: 40 } },
  { id: 'pantai', name: 'Op Pantai Timur, Sabah', desc: 'Operasi keselamatan pesisir. Rondaan setiap hari, elaun operasi.', days: 3, elaun: 30, minRank: { llp: 1, pegawai: 1 }, need: { kecergasan: 45, navigasi: 40 } },
  { id: 'pbb', name: 'Misi Pengaman Antarabangsa', desc: 'Pasukan pengaman di luar negara. Elaun tinggi, perlukan disiplin dan imej baik.', days: 3, elaun: 60, minRank: { llp: 3, pegawai: 2 }, need: { disiplin: 60, kepimpinan: 50 } },
];

const KEY = 'askar_kem_v1';

/** fictional section members */
export function makeSquad(): SquadMember[] {
  return [
    { name: 'Amirul bin Hakim', rank: 'Prebet', moral: 62, cergas: 55, note: 'Baru kahwin, rumah di Kuantan' },
    { name: 'Raveen a/l Kumar', rank: 'Prebet', moral: 58, cergas: 64, note: 'Penembak terbaik seksyen' },
    { name: 'Lee Chun Wai', rank: 'Lans Koperal', moral: 66, cergas: 50, note: 'Mahir radio, suka bergurau' },
    { name: 'Juanis anak Ugak', rank: 'Prebet', moral: 54, cergas: 70, note: 'Dari Sarawak, jarang balik kampung' },
  ];
}

/** how others address the player: tuan (man) or puan (woman). Strings use {tuan} / {Tuan}. */
export let HON: 'tuan' | 'puan' = 'tuan';
export function setGender(g: 'L' | 'P' | undefined): void { HON = g === 'P' ? 'puan' : 'tuan'; }
export const honify = (t: string): string => t.replace(/\{tuan\}/g, HON).replace(/\{Tuan\}/g, HON === 'puan' ? 'Puan' : 'Tuan');

export function newSave(name: string, path: Path, skin: number, kor: Kor = 'infantri'): Save {
  const base = path === 'pegawai' ? 32 : 30;
  const s: Save = {
    v: 1, name, path, skin, rank: 0,
    stats: { kecergasan: base, disiplin: base, menembak: base - 5, navigasi: base - 5, kepimpinan: path === 'pegawai' ? 40 : 25 },
    money: 200, day: 1, time: 5 * 60 + 30, energy: 100, done: [], late: 0, owned: [], medals: [], lastEval: 1,
    log: [], best: {}, dayStats: {}, dayPay: 0,
    kor, noTentera: (path === 'pegawai' ? '30' : '11') + String(Math.floor(10000 + Math.random() * 89999)), hormat: 0,
    courses: [], posting: null, korDay: 1, imej: 50, missionDay: 0,
    paraJumps: 0, courseDay: 0, squad: makeSquad(), squadDay: 0, squadIssue: null, squadCare: [], events: rollEvents(1),
  };
  for (const [k, v] of Object.entries(KOR[kor].bonus)) s.stats[k as Stat] += v!;
  return s;
}

export function loadSave(): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.v === 1) { s.kor ??= 'infantri'; s.noTentera ??= '11' + String(Math.floor(10000 + Math.random() * 89999)); s.hormat ??= 0; s.courses ??= []; s.posting ??= null; s.korDay ??= 1; s.imej ??= 50; s.missionDay ??= 0; s.paraJumps ??= 0; s.courseDay ??= 0; s.squad ??= makeSquad(); s.squadDay ??= 0; s.squadIssue ??= null; s.squadCare ??= []; s.events ??= rollEvents(s.day as number); return s as Save; }
  } catch { /* ignore */ }
  return null;
}
let onWrite: ((s: Save, now: boolean) => void) | null = null;
/** hook for the cloud mirror */
export function onSaveWrite(fn: (s: Save, now: boolean) => void): void { onWrite = fn; }
export function writeSave(s: Save, now = false): void {
  s.savedAt = Date.now();
  if (s.log.length > 80) s.log = s.log.slice(-80);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
  onWrite?.(s, now);
}
export function clearSave(): void { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

export const rankOf = (s: Save) => RANKS[s.path][s.rank];
export const nextRank = (s: Save) => RANKS[s.path][s.rank + 1];

export function addStat(s: Save, k: Stat, d: number): number {
  const before = s.stats[k];
  s.stats[k] = Math.max(0, Math.min(100, Math.round(before + d)));
  const real = s.stats[k] - before;
  s.dayStats[k] = (s.dayStats[k] ?? 0) + real;
  return real;
}

export function promoScore(s: Save): number {
  const w = WEIGHTS[s.path];
  let sum = 0, tw = 0;
  for (const [k] of STATS) { sum += s.stats[k] * w[k]; tw += w[k]; }
  return Math.round(sum / tw);
}

export const fmtTime = (m: number) => {
  const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  return `${String(h).padStart(2, '0')}${String(mm).padStart(2, '0')}`;
};
export const fmtClock = (m: number) => {
  const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
};
