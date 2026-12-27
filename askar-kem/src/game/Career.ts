import { rollEvents, type DayEvent } from './Events';
import { KOR, pindahKor, type Kor, type Pasukan } from './Kor';
import { hidupBaru, type Hidup } from './Hidup';
// Career state: path (officer / other ranks), rank, stats, money, day and time, schedule.
export type Path = 'pegawai' | 'llp';
export type Stat = 'kecergasan' | 'disiplin' | 'menembak' | 'navigasi' | 'kepimpinan';
export const STATS: [Stat, string][] = [
  ['kecergasan', 'Kecergasan'], ['disiplin', 'Disiplin'], ['menembak', 'Menembak'], ['navigasi', 'Navigasi'], ['kepimpinan', 'Kepimpinan'],
];
export type ActId = 'denda' | 'larian' | 'kawad' | 'menembak' | 'navigasi' | 'kelas' | 'kawalan' | 'periksa' | 'panji' | 'para' | 'komando' | 'halangan' | 'rondaan' | 'agama' | 'panglima' | 'latihan' | 'pangkat' | 'babak' | 'istiadat' | 'pasak';
export { KOR, KOR_TDM, REJIMEN, PASUKAN, unitOf, beretOf, cabangOf, type Kor, type Pasukan, type Cabang } from './Kor';

/** further study: away for some days (paid), then stat gains and a qualification in the file */
export const STUDIES: { id: string; name: string; desc: string; days: number; minRank: Record<Path, number>; need: Partial<Record<Stat, number>>; gain: Partial<Record<Stat, number>>; imej?: number }[] = [
  { id: 'bahasa', name: 'Kursus Bahasa Asing (Bahasa Arab / Perancis)', desc: 'Untuk tugas pengaman PBB dan atase.', days: 1, minRank: { llp: 1, pegawai: 1 }, need: {}, gain: { kepimpinan: 2 }, imej: 6 },
  { id: 'diploma', name: 'Diploma Pengajian Ketenteraan', desc: 'Pengajian separuh masa di kolej tentera.', days: 1, minRank: { llp: 1, pegawai: 0 }, need: { disiplin: 40 }, gain: { kepimpinan: 4, navigasi: 2, disiplin: 2 } },
  { id: 'ijazah', name: 'Ijazah Sarjana Muda (Pengajian Strategik)', desc: 'Di universiti pertahanan. Gaji dibayar sepanjang belajar.', days: 2, minRank: { llp: 2, pegawai: 1 }, need: { kepimpinan: 45 }, gain: { kepimpinan: 8, disiplin: 3 } },
  { id: 'sarjana', name: 'Sarjana (Kolej Staf & Pertahanan)', desc: 'Untuk pegawai kanan: strategi, dasar dan perancangan.', days: 2, minRank: { llp: 99, pegawai: 3 }, need: { kepimpinan: 62 }, gain: { kepimpinan: 10, navigasi: 3 } },
];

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
export type Place = 'trek' | 'padang' | 'sasar' | 'hutan' | 'pejabat' | 'pintu' | 'dewan' | 'berek' | 'kantin' | 'halangan' | 'masjid' | 'surau' | 'kompeni' | 'aset' | 'rumah';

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

export interface SchedItem { id: string; act?: ActId; meal?: boolean; chore?: boolean; place: Place; at: number; dur: number; label: string; dress?: string; /** practice run chosen: no score, no time, no stats */ latihan?: boolean; /** choice already made before start */ dicuba?: boolean; /** scene id for act 'babak' */ babak?: string; /** missing it costs nothing */ pilihan?: boolean }

/** where each corps reports for its own work */
const TEMPAT_KOR: Record<Kor, Place> = { ramd: 'padang', rrd: 'hutan', rs: 'hutan', kad: 'aset', rsd: 'kompeni', rajd: 'aset', rad: 'aset', kptd: 'pintu', krd: 'pejabat', kjljd: 'aset', kpa: 'kompeni', kpd: 'aset', kod: 'kompeni', kkd: 'kompeni', kagat: 'surau', aw: 'pintu', tldm: 'aset', tudm: 'aset' };
export const SUKAN = ['sukan_bola', 'sukan_badminton', 'sukan_voli', 'sukan_takraw', 'sukan_keranjang'] as const;
const H = (h: number, m = 0) => h * 60 + m;
const CEL = 'Celoreng No. 5, beret';
export interface PilihanJadual { /** public holiday today (name) */ cuti?: string; /** the player is on approved leave */ balik?: boolean; /** duty tier from tierOf() */ tier?: string; /** the player's path: officers sleep in their quarters, not the barracks */ path?: Path; /** the non-combat posting in force (kerani, guru, jurulatih) */ jawatan?: string }

/** courses for ranks the player has already passed are done: a senior is not sent back to junior classes.
 *  Practical courses (parachute, commando) stay optional, since they are chosen for the body and the skill. */
export function lepasiKursus(s: Save): void {
  for (const c of COURSES) {
    if ((c.path === 'semua' || c.path === s.path) && c.minRank < s.rank && c.id !== 'para' && c.id !== 'komando' && !s.courses.includes(c.id)) s.courses.push(c.id);
  }
}

/** named posts for the senior officers. The titles are the game's own structure, following the command chain
 *  (Panglima Briged, Panglima Divisyen, Panglima Angkatan Tentera), not a list of holders. */
export const JAWATAN: Record<string, { nama: string; mesy: string; tugas: string[] }> = {
  'Brigedier Jeneral': { nama: 'Panglima Briged', mesy: 'Mesyuarat Markas Briged', tugas: ['Pimpin beberapa batalion dan unit bantuan dalam briged.', 'Tetapkan keutamaan latihan dan kesiapsiagaan.', 'Sahkan laporan dan cadangan daripada batalion.'] },
  'Mejar Jeneral': { nama: 'Panglima Divisyen', mesy: 'Mesyuarat Markas Divisyen', tugas: ['Pimpin beberapa briged dalam divisyen.', 'Seimbangkan peruntukan dan keutamaan latihan antara briged.', 'Wakili divisyen dalam mesyuarat dengan markas.'] },
  'Leftenan Jeneral': { nama: 'Timbalan Panglima Angkatan Tentera', mesy: 'Mesyuarat Perancangan Strategik', tugas: ['Bantu Panglima Angkatan Tentera dalam perancangan strategik.', 'Selaras antara tiga perkhidmatan: darat, laut dan udara.', 'Gantikan Panglima Angkatan Tentera ketika ketiadaan.'] },
  'Kolonel': { nama: 'Ketua Staf Briged', mesy: 'Mesyuarat Staf Briged', tugas: ['Selaras kerja antara bahagian staf briged: operasi, logistik dan latihan.', 'Sedia laporan dan cadangan untuk Panglima Briged.', 'Pantau pelaksanaan keputusan briged di peringkat batalion.'] },
  'Leftenan Kolonel': { nama: 'Komander Batalion', mesy: 'Mesyuarat Batalion', tugas: ['Pimpin batalion dan kompeni-kompeninya dalam latihan dan operasi.', 'Tanggung jawab kebajikan dan disiplin seluruh batalion.', 'Hantar laporan kesiapsiagaan kepada briged.'] },
  'Mejar': { nama: 'Komander Kompeni', mesy: 'Mesyuarat Kompeni', tugas: ['Pimpin beberapa platun dalam kompeni.', 'Pantau jadual latihan dan tugas harian platun.', 'Laporkan keadaan kompeni kepada komander batalion.'] },
  'Kapten': { nama: 'Ketua Platun', mesy: 'Mesyuarat Ketua Platun', tugas: ['Pimpin satu platun secara langsung di lapangan dan di berek.', 'Bertanggungjawab ke atas kebajikan dan disiplin anggota platun.', 'Tulis laporan harian kepada komander kompeni.'] },
  'Leftenan': { nama: 'Timbalan Ketua Platun', mesy: 'Mesyuarat Platun', tugas: ['Bantu Ketua Platun dalam latihan dan tugas harian.', 'Ketuai seksyen apabila diarahkan.', 'Latih anggota baharu dalam kemahiran asas.'] },
  'Jeneral': { nama: 'Panglima Angkatan Tentera (PAT)', mesy: 'Mesyuarat Majlis Tertinggi ATM', tugas: ['Ketua tertinggi Angkatan Tentera Malaysia.', 'Tetapkan dasar, doktrin dan keutamaan keselamatan negara bersama Kementerian Pertahanan.', 'Terima laporan dari TDM, TLDM dan TUDM, dan buat keputusan tertinggi.'] },
};

/** duty tiers: the regular slot of the day becomes a role that fits the rank (fictional duties, real chain of command) */
export const PERANAN: Record<string, { label: string; teks: string; stat: 'disiplin' | 'kepimpinan'; tenaga: number; tempat: Place; scene?: boolean }[]> = {
  'pegawai-muda': [
    { label: 'Pantau platun', teks: 'Semak kedudukan setiap anggota platun, pakaian dan peralatan. Tegur yang lalai dan catat dalam buku platun.', stat: 'disiplin', tenaga: 6, tempat: 'kompeni' },
    { label: 'Ketuai latihan platun', teks: 'Ketuai platun dalam latihan kemahiran harian. Beri taklimat ringkas dan pastikan setiap anggota faham arahan.', stat: 'kepimpinan', tenaga: 8, tempat: 'kompeni' },
    { label: 'Tugas jaga pintu', teks: 'Kawal pintu masuk berek. Periksa pas dan rekod kedatangan setiap orang.', stat: 'disiplin', tenaga: 5, tempat: 'pintu' },
    { label: 'Laporan platun', teks: 'Tulis laporan harian platun dan hantar kepada ketua kompeni sebelum tengah hari.', stat: 'kepimpinan', tenaga: 4, tempat: 'pejabat' },
  ],
  'pegawai-kanan': [
    { label: 'Lawat platun di padang', teks: 'Lihat sendiri latihan platun di padang. Tegur yang lalai dan puji yang bagus.', stat: 'kepimpinan', tenaga: 6, tempat: 'padang' },
    { label: 'Semak pakaian dan kebersihan', teks: 'Periksa pakaian, kebersihan dan kelengkapan anggota di kompeni sebelum mereka keluar.', stat: 'disiplin', tenaga: 5, tempat: 'kompeni' },
    { label: 'Mesyuarat ketua platun', teks: 'Pengerusikan mesyuarat ketua platun. Bincang jadual latihan minggu ini dan kekurangan peralatan.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Pemeriksaan kompeni', teks: 'Periksa seluruh kompeni: kebersihan berek, peralatan dan kesihatan anggota.', stat: 'disiplin', tenaga: 7, tempat: 'kompeni' },
    { label: 'Urusan logistik kompeni', teks: 'Sahkan keperluan makanan, peralatan dan kenderaan kompeni untuk minggu ini.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat' },
    { label: 'Taklimat pegawai muda', teks: 'Beri taklimat kepada pegawai muda tentang tugas dan arahan terkini batalion.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat' },
    { label: 'Di pejabat: lihat anak buah', teks: 'Anggota datang melapor kepada anda di pejabat. Anda boleh menegur, memberi arahan atau menjatuhkan denda.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat', scene: true },
    { label: 'Tandatangan dokumen kompeni', teks: 'Semak dan tandatangani permohonan cuti, pembelian dan laporan kompeni sebelum dihantar ke batalion.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Arahan ketua platun', teks: 'Keluarkan arahan bertulis untuk latihan dan tugas minggu hadapan. Pastikan setiap ketua platun faham tanggungjawabnya.', stat: 'kepimpinan', tenaga: 7, tempat: 'pejabat' },
  ],
  'pegawai-markas': [
    { label: 'Terima tetamu rasmi', teks: 'Sambut tetamu dari luar yang datang ke markas. Beri taklimat ringkas tentang keadaan briged.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat' },
    { label: 'Semak surat dan aduan', teks: 'Baca aduan anggota yang sampai ke markas. Tetapkan siapa yang perlu menyelesaikannya.', stat: 'disiplin', tenaga: 5, tempat: 'pejabat' },
    { label: 'Urusan markas', teks: 'Semak fail, surat dan laporan yang masuk dari batalion. Buat keputusan untuk tindakan segera.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat' },
    { label: 'Mesyuarat perancangan', teks: 'Bincang perancangan latihan dan peruntukan bersama pegawai kanan.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Lawatan kompeni', teks: 'Lawat satu kompeni, tinjau keadaan dan dengar masalah anggota secara langsung.', stat: 'disiplin', tenaga: 6, tempat: 'kompeni' },
    { label: 'Di pejabat: lihat anak buah', teks: 'Anggota datang melapor kepada anda di pejabat. Anda dapat melihat kelakuan dan kesediaan mereka dengan mata sendiri.', stat: 'disiplin', tenaga: 5, tempat: 'pejabat', scene: true },
    { label: 'Belanjawan dan tandatangan', teks: 'Semak anggaran belanjawan, peruntukan dan pesanan tugas. Tandatangan dokumen yang memerlukan kuasa markas.', stat: 'kepimpinan', tenaga: 7, tempat: 'pejabat' },
    { label: 'Arahan kepada batalion', teks: 'Keluarkan arahan kepada komander batalion. Tetapkan keutamaan latihan dan semak balasan mereka.', stat: 'kepimpinan', tenaga: 8, tempat: 'pejabat' },
  ],
  'jen-pat': [
    { label: 'Di pejabat: terima laporan tiga perkhidmatan', teks: 'Laporan kesiapsiagaan dari TDM, TLDM dan TUDM sampai ke meja anda. Pilih sama ada anda bertindak segera atau minta penjelasan.', stat: 'kepimpinan', tenaga: 7, tempat: 'pejabat', scene: true },
    { label: 'Taklimat kepada Kementerian Pertahanan', teks: 'Terangkan keutamaan ATM dan keperluan belanjawan kepada pegawai kementerian. Jawab soalan dengan tepat.', stat: 'kepimpinan', tenaga: 8, tempat: 'pejabat' },
    { label: 'Semak kesiapsiagaan sempadan', teks: 'Dengar laporan komander sempadan. Tetapkan keutamaan rondaan dan sokongan udara serta laut.', stat: 'disiplin', tenaga: 7, tempat: 'pejabat' },
    { label: 'Tandatangan arahan operasi', teks: 'Semak dan tandatangani arahan operasi sebelum dihantar kepada komander. Pastikan butirannya betul.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Taklimat kepada panglima perkhidmatan', teks: 'Bincang strategi bersama Panglima TDM, TLDM dan TUDM. Tetapkan pembahagian sumber.', stat: 'kepimpinan', tenaga: 8, tempat: 'pejabat' },
  ],
  'jen-panglima': [
    { label: 'Di pejabat: terima komander', teks: 'Komander batalion atau kompeni datang melapor. Dengar laporan mereka dan beri keputusan.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat', scene: true },
    { label: 'Semak perancangan latihan briged', teks: 'Lihat jadual latihan minggu hadapan dan pastikan tiada unit bertindih.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Lawatan latihan lapangan', teks: 'Pergi ke padang atau hutan latihan. Lihat sendiri kesediaan anggota dan tegur bila perlu.', stat: 'disiplin', tenaga: 8, tempat: 'padang' },
    { label: 'Mesyuarat dengan komander unit', teks: 'Bincang masalah bekalan, kebajikan dan disiplin bersama komander batalion.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
  ],
  'komander-kompeni': [
    { label: 'Mesyuarat ketua platun', teks: 'Dengar laporan setiap ketua platun. Tetapkan keutamaan latihan dan tugas jaga minggu ini.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Pemeriksaan kompeni', teks: 'Berjalan di hadapan barisan kompeni. Periksa pakaian, senjata dan kesediaan anggota.', stat: 'disiplin', tenaga: 7, tempat: 'kompeni' },
    { label: 'Di pejabat: terima anggota', teks: 'Anggota datang melapor kepada anda. Dengar masalah dan beri keputusan.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat', scene: true },
    { label: 'Hantar laporan kepada batalion', teks: 'Susun laporan harian kompeni: kehadiran, kecederaan, peralatan rosak dan latihan yang dibuat.', stat: 'kepimpinan', tenaga: 4, tempat: 'pejabat' },
  ],
  'komander-batalion': [
    { label: 'Mesyuarat komander kompeni', teks: 'Pengerusikan mesyuarat komander kompeni. Selaraskan latihan dan tugas antara kompeni.', stat: 'kepimpinan', tenaga: 7, tempat: 'pejabat' },
    { label: 'Di pejabat: terima komander kompeni', teks: 'Komander kompeni melapor kepada anda. Dengar masalah dan beri arahan.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat', scene: true },
    { label: 'Lawatan latihan batalion', teks: 'Pergi ke lapangan latihan batalion. Lihat sendiri latihan setiap kompeni.', stat: 'disiplin', tenaga: 8, tempat: 'padang' },
    { label: 'Laporan batalion kepada briged', teks: 'Sediakan laporan kesiapsiagaan batalion untuk Panglima Briged.', stat: 'kepimpinan', tenaga: 5, tempat: 'pejabat' },
  ],
  kerani: [
    { label: 'Daftar kehadiran anggota', teks: 'Rekod kehadiran setiap anggota kompeni ke dalam daftar. Semak yang tiada rekod.', stat: 'disiplin', tenaga: 4, tempat: 'pejabat' },
    { label: 'Rekod inventori', teks: 'Kemas kini senarai peralatan dan pakaian yang dikeluarkan dan dipulangkan.', stat: 'disiplin', tenaga: 4, tempat: 'pejabat' },
    { label: 'Susun fail surat', teks: 'Susun dan fail surat masuk dan keluar mengikut tarikh serta unit.', stat: 'kepimpinan', tenaga: 3, tempat: 'pejabat' },
    { label: 'Laporan harian kompeni', teks: 'Sediakan laporan harian ringkas untuk pegawai kanan.', stat: 'disiplin', tenaga: 4, tempat: 'pejabat' },
  ],
  guru: [
    { label: 'Kelas literasi anggota', teks: 'Ajar anggota membaca, menulis dan mengira di dewan kelas kompeni.', stat: 'kepimpinan', tenaga: 5, tempat: 'kompeni' },
    { label: 'Kelas pendidikan moral', teks: 'Beri kelas tentang nilai, disiplin dan tanggungjawab kepada anggota.', stat: 'kepimpinan', tenaga: 4, tempat: 'pejabat' },
    { label: 'Bimbing anak-anak RKAT', teks: 'Bantu anak-anak anggota dengan kerja sekolah petang di kawasan kuarters.', stat: 'kepimpinan', tenaga: 4, tempat: 'kompeni' },
    { label: 'Semak latihan bertulis', teks: 'Semak dan beri markah latihan bertulis yang diserahkan anggota.', stat: 'disiplin', tenaga: 3, tempat: 'pejabat' },
  ],
  jurulatih: [
    { label: 'Latihan jasmani pagi', teks: 'Ketuai sesi latihan jasmani pasukan. Pastikan setiap anggota mengikut teknik yang betul.', stat: 'disiplin', tenaga: 9, tempat: 'padang' },
    { label: 'Pemanasan dan regangan', teks: 'Ketuai pemanasan dan regangan sebelum latihan berat. Betulkan postur yang salah.', stat: 'disiplin', tenaga: 5, tempat: 'padang' },
    { label: 'Pantau kecederaan anggota', teks: 'Periksa anggota yang cedera atau letih. Rujuk kepada klinik jika perlu.', stat: 'kepimpinan', tenaga: 3, tempat: 'kompeni' },
    { label: 'Rekod kecergasan pasukan', teks: 'Rekod keputusan ujian kecergasan dan kemas kini rekod prestasi setiap anggota.', stat: 'disiplin', tenaga: 3, tempat: 'pejabat' },
  ],
  'lp-kanan': [
    { label: 'Ketua kumpulan', teks: 'Ketuai kumpulan dalam latihan. Betulkan teknik anggota yang lemah dan beri contoh yang betul.', stat: 'kepimpinan', tenaga: 7, tempat: 'kompeni' },
    { label: 'Periksa peralatan', teks: 'Periksa senjata, pakaian dan kelengkapan kumpulan. Laporkan yang rosak kepada sarjan.', stat: 'disiplin', tenaga: 5, tempat: 'kompeni' },
    { label: 'Bantu latihan rakan', teks: 'Bantu rakan baru menguasai kemahiran asas seperti membaca peta dan membersih senjata.', stat: 'kepimpinan', tenaga: 5, tempat: 'kompeni' },
  ],
  'lp-staf': [
    { label: 'Bimbing anggota baharu', teks: 'Ajar anggota baharu cara melapor diri, memakai pakaian dan menjaga barang peribadi.', stat: 'kepimpinan', tenaga: 5, tempat: 'kompeni' },
    { label: 'Periksa stor peralatan', teks: 'Pastikan stor peralatan tersusun, kiraan betul dan rekod dikemas kini.', stat: 'disiplin', tenaga: 5, tempat: 'pejabat' },
    { label: 'Urus kompeni', teks: 'Uruskan jadual kerja dan jaga kebajikan anggota kompeni dengan adil.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Latih pegawai muda', teks: 'Bimbing pegawai muda dalam prosedur harian dan tatacara tentera.', stat: 'kepimpinan', tenaga: 6, tempat: 'pejabat' },
    { label: 'Laporan disiplin', teks: 'Siasat aduan disiplin dan sediakan laporan untuk pegawai kanan.', stat: 'disiplin', tenaga: 5, tempat: 'pejabat' },
    { label: 'Di pejabat: lapor diri', teks: 'Anggota datang melapor diri di pejabat. Periksa kehadiran dan kelakuan mereka.', stat: 'disiplin', tenaga: 4, tempat: 'pejabat', scene: true },
    { label: 'Tugas pentadbiran harian', teks: 'Isi daftar kehadiran, rekod senjata dan buku keluar masuk berek. Serahkan kepada pegawai sebelum pukul empat.', stat: 'disiplin', tenaga: 6, tempat: 'pejabat' },
  ],
};

/** the duty tier of a post where it has its own duties (komander kompeni, komander batalion), else the rank's tier */
/** appointments the player can apply for: each has a trade (tred), a unit and its own scope of duties.
 *  The tier decides the afternoon duty scope (PERANAN). Trades and unit names are fictional and not verified. */
export interface JawatanPilih { id: string; nama: string; tred: string; unit: string; desc: string; tier: string; skop: string[]; minRank: Record<Path, number>; need: Partial<Record<Stat, number>>; gain: Partial<Record<Stat, number>> }
export const JAWATAN_PILIH: JawatanPilih[] = [
  { id: 'platun', nama: 'Ketua Platun Latihan', tred: 'Infantri', unit: 'Platun latihan kompeni', desc: 'Ketuai platun dalam latihan harian dan kemahiran tempur asas.', tier: 'lp-kanan', minRank: { llp: 3, pegawai: 99 }, need: { kecergasan: 40 }, gain: { kecergasan: 2 },
    skop: ['Ketuai latihan kemahiran tempur harian.', 'Pantau kecergasan dan kebajikan anggota platun.', 'Laporkan keadaan platun kepada pegawai kompeni.'] },
  { id: 'stor', nama: 'Kuartermaster Stor', tred: 'Logistik', unit: 'Stor kompeni', desc: 'Urus stor, kelengkapan dan audit kelengkapan anggota.', tier: 'lp-staf', minRank: { llp: 2, pegawai: 99 }, need: { disiplin: 35 }, gain: { disiplin: 2 },
    skop: ['Urus stor dan agihan kelengkapan kompeni.', 'Pantau rekod kelengkapan dan kehilangan.', 'Bantu audit stor setiap bulan.'] },
  { id: 'perisik', nama: 'Pegawai Operasi Perisikan', tred: 'Perisikan', unit: 'Seksyen perisikan kompeni', desc: 'Kumpul dan sahkan maklumat untuk perancangan operasi.', tier: 'pegawai-kanan', minRank: { llp: 99, pegawai: 3 }, need: { navigasi: 40, kepimpinan: 35 }, gain: { navigasi: 2 },
    skop: ['Sahkan laporan dan maklumat daripada lapangan.', 'Sedia ringkasan keadaan untuk komander.', 'Selaras dengan agensi lain bila diarah (belum disahkan).'] },
  { id: 'markas', nama: 'Pegawai Staf Markas', tred: 'Pentadbiran', unit: 'Markas batalion', desc: 'Urus fail, jadual dan dokumen rasmi markas.', tier: 'pegawai-markas', minRank: { llp: 99, pegawai: 3 }, need: { disiplin: 40, kepimpinan: 40 }, gain: { kepimpinan: 2 },
    skop: ['Urus fail, jadual dan dokumen rasmi markas.', 'Sedia laporan harian untuk komander.', 'Pantau arahan dan notis kepada kompeni.'] },
  { id: 'kompeni', nama: 'Komander Kompeni', tred: 'Infantri', unit: 'Kompeni', desc: 'Pimpin beberapa platun dan laporkan kepada batalion.', tier: 'komander-kompeni', minRank: { llp: 99, pegawai: 4 }, need: { kepimpinan: 45, disiplin: 40 }, gain: { kepimpinan: 3 },
    skop: ['Pimpin beberapa platun dalam kompeni.', 'Pantau jadual latihan dan tugas harian platun.', 'Laporkan keadaan kompeni kepada komander batalion.'] },
  { id: 'batalion', nama: 'Komander Batalion', tred: 'Infantri', unit: 'Batalion', desc: 'Pimpin batalion dan kompeni-kompeninya dalam latihan dan operasi.', tier: 'komander-batalion', minRank: { llp: 99, pegawai: 5 }, need: { kepimpinan: 50, disiplin: 45 }, gain: { kepimpinan: 3 },
    skop: ['Pimpin batalion dan kompeni-kompeninya.', 'Tanggungjawab kebajikan dan disiplin seluruh batalion.', 'Hantar laporan kesiapsiagaan kepada briged.'] },
];
export const jawatanPilihan = (s: Save): JawatanPilih | undefined => JAWATAN_PILIH.find(j => j.id === s.jawatanPilih);
/** the duty tier in force: the chosen appointment, else the one that follows from the rank */
export function tierUntuk(s: Save): string | null {
  return jawatanPilihan(s)?.tier ?? tierJawatan(s.path, s.rank);
}

export function tierJawatan(path: Path, rank: number): string | null {
  if (path === 'pegawai' && rank === 4) return 'komander-kompeni';
  if (path === 'pegawai' && rank === 5) return 'komander-batalion';
  return tierOf(path, rank);
}

/** the duty tier of a rank: null for the rank and file who train as usual, and for generals who have their own day */
export function tierOf(path: Path, rank: number): string | null {
  if (path === 'pegawai') return rank >= 2 && rank <= 3 ? 'pegawai-muda' : rank >= 4 && rank <= 5 ? 'pegawai-kanan' : rank === 6 ? 'pegawai-markas' : null;
  return rank >= 3 && rank <= 4 ? 'lp-kanan' : rank >= 5 ? 'lp-staf' : null;
}

/** daily timetable (minutes from midnight). Every corps has its own weekly pattern (Kor.minggu); weekends and holidays are shared. */
export function scheduleFor(day: number, kor: Kor = 'ramd', o: PilihanJadual = {}): SchedItem[] {
  const wd = day % 7, minggu = Math.floor(day / 7), odd = day % 2 === 1, K = KOR[kor], tk = TEMPAT_KOR[kor];
  const pegawai = o.path === 'pegawai';
  const tidur: SchedItem = pegawai ? { id: 'tidur', place: 'rumah', at: H(22, 30), dur: 0, label: 'Lampu padam: tidur di kuarters pegawai' } : { id: 'tidur', place: 'berek', at: H(22, 30), dur: 0, label: 'Lampu padam: tidur di berek' };
  const makan = (id: string, at: number, label: string, dress?: string): SchedItem => ({ id, meal: true, place: 'dewan', at, dur: 30, label, dress });
  if (o.balik) return [{ ...tidur, place: 'rumah', label: 'Tidur (bercuti)' }];
  if (wd === 0 || o.cuti) { // rest day or public holiday: outing allowed
    return [makan('sarapan', H(7, 30), 'Sarapan'), makan('tghari', H(12, 30), 'Makan tengah hari'), makan('malam', H(19), 'Makan malam'), tidur];
  }
  if (wd === 6) { // Saturday: inspection and fatigues (volunteers train on Saturdays)
    return [
      { id: 'larian', act: 'larian', place: 'trek', at: H(6), dur: 30, label: 'Latihan fizikal: larian 2.4 km', dress: 'Baju PT' },
      makan('sarapan', H(7), 'Sarapan'),
      { id: 'periksa', act: 'periksa', place: pegawai ? 'kompeni' : 'berek', at: H(8, 30), dur: 60, label: pegawai ? 'Pemeriksaan kompeni oleh pegawai kanan' : 'Pemeriksaan berek oleh SMR', dress: 'Celoreng No. 5' },
      kor === 'aw' ? { id: 'menembak', act: 'menembak', place: 'sasar', at: H(10, 30), dur: 60, label: 'Latihan hujung minggu Wataniah: menembak', dress: 'Celoreng, topi keledar & vest' }
        : { id: 'kerjaam', chore: true, place: 'padang', at: H(10, 30), dur: 120, label: 'Kerja am: gotong-royong kawasan kem', dress: 'Baju kerja (No. 4)' },
      makan('tghari', H(12, 30), 'Makan tengah hari'),
      ...(kor === 'aw' ? [{ id: 'khas0', act: 'babak', babak: K.khas[minggu % K.khas.length], place: 'padang', at: H(14), dur: 60, label: 'Latihan khusus', dress: CEL } as SchedItem] : []),
      makan('malam', H(19), 'Makan malam'), tidur,
    ];
  }
  const slot = [H(8), H(10), H(14), H(15), H(16)];
  const isi = (c: string, i: number): SchedItem => {
    const at = slot[i];
    const tier = o.jawatan ?? o.tier, duti = tier ? PERANAN[tier] : undefined;
    if (duti && !'KPSNCLHGUX'.includes(c)) { const d = duti[(wd + i) % duti.length]; return { id: `peranan-${tier}-${(wd + i) % duti.length}#${day}`, chore: true, place: d.tempat, at, dur: 50, label: d.label }; }
    switch (c) {
      case 'K': return { id: 'kawad', act: 'kawad', place: 'padang', at, dur: 60, label: 'Kawad kaki', dress: CEL };
      case 'P': return { id: 'panji', act: 'panji', place: 'padang', at, dur: 90, label: 'Istiadat Perarakan Panji-Panji', dress: 'Pakaian Istiadat No. 3, beret & senapang' };
      case 'S': return { id: 'menembak', act: 'menembak', place: 'sasar', at, dur: 60, label: 'Latihan menembak', dress: 'Celoreng, topi keledar & vest' };
      case 'N': return { id: 'navigasi', act: 'navigasi', place: 'hutan', at, dur: 80, label: 'Navigasi hutan', dress: 'Celoreng, topi hutan & webbing' };
      case 'C': return { id: 'kelas', act: 'kelas', place: 'pejabat', at, dur: 50, label: 'Kelas kepimpinan', dress: 'Baju kerja (No. 4), beret' };
      case 'L': return { ...LATIHAN_ITEM(day), at };
      case 'H': return { id: 'halangan', act: 'halangan', place: 'halangan', at, dur: 45, label: 'Latihan halangan (obstacle course)', dress: 'Baju PT' };
      case 'G': return { id: 'gim', act: 'babak', babak: 'pt_gim', place: 'trek', at, dur: 45, label: 'Latihan gim petang', dress: 'Baju PT' };
      case 'U': return { id: 'sukan', act: 'babak', babak: SUKAN[(day + minggu) % SUKAN.length], place: 'padang', at, dur: 60, label: 'Sukan petang rejimen', dress: 'Baju sukan' };
      case 'X': return { id: 'khas' + i, act: 'babak', babak: K.khas[(day + i) % K.khas.length], place: tk, at, dur: 50, label: 'Latihan khusus kor', dress: CEL };
      default: return { id: 'tugas' + i, act: 'babak', babak: K.tugas[(wd + i + minggu) % K.tugas.length], place: tk, at, dur: 50, label: 'Tugas harian kor', dress: kor === 'aw' ? 'Pakaian kerja awam' : 'Baju kerja (No. 4), beret' };
    }
  };
  const mg = K.minggu[wd - 1], sl = [...mg].map(isi), jumaat = isFriday(day);
  if (wd === 2 && minggu % 2 === 0) sl[1] = { id: 'panglima', act: 'panglima', place: 'padang', at: slot[1], dur: 60, label: 'Lawatan Panglima Medan: kawalan kehormatan', dress: 'Pakaian Istiadat No. 3' };
  if (jumaat) { sl[2].at = H(14, 15); }
  const list: SchedItem[] = [
    wd === 1
      ? { id: 'larian', act: 'larian', place: 'trek', at: H(6), dur: 45, label: 'Ujian Kecergasan Fizikal: tekan tubi, bangkit tubi, tarik tubi & larian 2.4 km', dress: 'Baju PT' }
      : wd === 2 || wd === 4
      ? { id: 'larian', act: 'larian', place: 'trek', at: H(6), dur: 30, label: 'PT pagi: lompat bintang, tekan tubi, bangkit tubi, guling sisi (salah = denda)', dress: 'Baju PT' }
      : { id: 'larian', act: 'larian', place: 'trek', at: H(6), dur: 30, label: 'Latihan fizikal: larian 2.4 km', dress: 'Baju PT' },
    makan('sarapan', H(7), 'Sarapan'),
    { id: 'baris', act: 'babak', babak: 'baris_pagi', place: 'padang', at: H(7, 40), dur: 15, label: 'Baris pagi: lapor diri, periksa pakaian, naik bendera', dress: CEL },
    sl[0], sl[1],
    makan('tghari', jumaat ? H(12) : H(12, 30), jumaat ? 'Makan tengah hari (awal, hari Jumaat)' : 'Makan tengah hari'),
    ...(jumaat ? [{ id: 'agama', act: 'agama', place: 'masjid', at: H(13), dur: 60, label: 'Solat Jumaat & tazkirah (bukan Islam: Kelas Moral)', dress: 'Pakaian kemas (baju kerja)', pilihan: true } as SchedItem] : []),
    sl[2], sl[3], sl[4],
    ...(wd === 1 || wd === 4 ? [{ id: 'agama', act: 'agama', place: 'surau', at: H(17, 30), dur: 45, label: 'Kuliah agama di Surau Al-Ikhlas, sebelah berek (bukan Islam: Pendidikan Moral)', dress: 'Baju kerja (No. 4)', pilihan: true } as SchedItem] : []),
    makan('malam', H(19), jumaat ? 'Malam Mess Rejimen (makan malam rasmi)' : 'Makan malam', jumaat ? 'Pakaian Mess' : undefined),
  ];
  if (!odd) list.push({ id: 'rondaan', act: 'rondaan', place: 'hutan', at: H(20, 30), dur: 60, label: 'Rondaan malam di hutan (NVG)', dress: 'Celoreng, topi hutan & webbing' });
  if (odd) list.push({ id: 'kawalan', act: 'kawalan', place: 'pintu', at: H(20, 30), dur: 90, label: 'Tugas kawalan pintu', dress: 'Celoreng, beret & senapang' });
  list.push(tidur);
  // Thursday's afternoon is class (and the duty can't fit between them): the scope of the appointment goes at 13:00, after lunch
  const tierK = o.jawatan ?? o.tier, dutiK = tierK ? PERANAN[tierK] : undefined;
  if (wd === 4 && dutiK && !list.some(i => i.id.startsWith('peranan-'))) {
    const d = dutiK[wd % dutiK.length];
    list.push({ id: `peranan-${tierK}-${wd % dutiK.length}#${day}`, chore: true, place: d.tempat, at: H(13), dur: 50, label: d.label });
  }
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
  janji?: string[];      // permintaan dan janji yang perlu disusuli (contoh: 'polis-sekatan')
  jawatanPilih?: string; // jawatan, tred dan unit yang dipilih sendiri (id dalam JAWATAN_PILIH)
  lastEval: number;       // day of last promotion board
  log: { day: number; text: string }[];
  best: Partial<Record<ActId, number>>;
  agama?: 'islam' | 'moral';
  rejimen?: number;
  rejDay?: number;
  /** an assignment that needs a qualification (Para, Pasukan Khas); the corps stays the same */
  pasukan?: Pasukan;
  /** timetable version: 2 = the 16 real corps */
  jad?: number;
  /** private life: needs, money matters, people, home, calendar settings */
  hidup?: Hidup;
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
/** each rank has its own daily duty and tempat, from the lowest rank to the highest (simulation, not verified) */
export const TUGAS_PANGKAT: Record<string, { tugas: string; tempat: Place; masa: number; teks: string }> = {
  'pegawai:Kadet Pegawai': { tugas: 'Kelas teori kepimpinan asas', tempat: 'pejabat', masa: 7 * 60 + 30, teks: 'Kadet belajar asas kepimpinan dan prosedur pentadbiran di bilik kelas.' },
  'pegawai:Leftenan Muda': { tugas: 'Belajar prosedur platun dari sarjan', tempat: 'padang', masa: 8 * 60, teks: 'Leftenan Muda mengikut sarjan memeriksa latihan platun di padang.' },
  'pegawai:Leftenan': { tugas: 'Pegang rekod kehadiran seksyen', tempat: 'pejabat', masa: 10 * 60, teks: 'Leftenan menyemak kehadiran dan rekod peralatan seksyen.' },
  'pegawai:Kapten': { tugas: 'Pimpin latihan platun di lapangan', tempat: 'trek', masa: 9 * 60, teks: 'Kapten memimpin platun di trek dan memantau kedudukan setiap anggota.' },
  'pegawai:Mejar': { tugas: 'Selaras jadual kompeni', tempat: 'pejabat', masa: 10 * 60, teks: 'Mejar menyusun jadual latihan dan tugas jaga kompeni untuk minggu ini.' },
  'pegawai:Leftenan Kolonel': { tugas: 'Pantau latihan batalion', tempat: 'padang', masa: 8 * 60 + 30, teks: 'Leftenan Kolonel memantau latihan semua kompeni dari padang batalion.' },
  'pegawai:Kolonel': { tugas: 'Sedia laporan staf briged', tempat: 'pejabat', masa: 9 * 60 + 30, teks: 'Kolonel menyediakan laporan staf briged untuk dibentang kepada Panglima Briged.' },
  'pegawai:Brigedier Jeneral': { tugas: 'Pengerusi mesyuarat briged', tempat: 'pejabat', masa: 9 * 60, teks: 'Brigedier Jeneral mempengerusikan mesyuarat briged dan menetapkan keutamaan.' },
  'pegawai:Mejar Jeneral': { tugas: 'Semak perancangan divisyen', tempat: 'pejabat', masa: 9 * 60, teks: 'Mejar Jeneral menyemak perancangan latihan dan operasi divisyen.' },
  'pegawai:Leftenan Jeneral': { tugas: 'Selaras tiga perkhidmatan', tempat: 'pejabat', masa: 9 * 60, teks: 'Leftenan Jeneral menyelaras keperluan tentera darat, laut dan udara.' },
  'llp:Rekrut': { tugas: 'Kawad asas dan latihan fizikal', tempat: 'padang', masa: 6 * 60 + 30, teks: 'Rekrut berlatih kawad asas dan larian pagi di padang kawad.' },
  'llp:Prebet': { tugas: 'Kemas barak dan beg peribadi', tempat: 'berek', masa: 8 * 60, teks: 'Prebet mengemas barak dan memeriksa beg peribadi mengikut arahan.' },
  'llp:Lans Koperal': { tugas: 'Ketua kumpulan kecil semasa kawad', tempat: 'padang', masa: 8 * 60 + 30, teks: 'Lans Koperal memimpin kumpulan kecil semasa kawad di padang.' },
  'llp:Koperal': { tugas: 'Ajar anggota baharu kemahiran asas', tempat: 'padang', masa: 9 * 60, teks: 'Koperal mengajar anggota baharu kemahiran asas senjata dan pergerakan.' },
  'llp:Sarjan': { tugas: 'Pantau tugas harian seksyen', tempat: 'berek', masa: 8 * 60, teks: 'Sarjan memantau tugas harian seksyen dan kebersihan berek.' },
  'llp:Staf Sarjan': { tugas: 'Urus stor dan kebajikan platun', tempat: 'pejabat', masa: 9 * 60, teks: 'Staf Sarjan menguruskan stor peralatan dan kebajikan anggota platun.' },
  'llp:Pegawai Waran II': { tugas: 'Penasihat disiplin kompeni', tempat: 'pejabat', masa: 9 * 60, teks: 'Pegawai Waran II memberi nasihat disiplin kepada komander kompeni.' },
  'llp:Pegawai Waran I': { tugas: 'Penasihat utama kompeni dan bahagian', tempat: 'pejabat', masa: 9 * 60, teks: 'Pegawai Waran I memberi nasihat utama tentang kebajikan dan disiplin seluruh kompeni.' },
};
export const COURSES: { id: string; name: string; desc: string; path: Path | 'semua'; minRank: number; need: Partial<Record<Stat, number>>; days: number; unlock: string }[] = [
  { id: 'lesen', name: 'Lesen Memandu Tentera', desc: 'Ujian memandu dalam kem. Wajib untuk memandu lori 3 tan dan kenderaan perisai.', path: 'semua', minRank: 0, need: {}, days: 0, unlock: 'Pandu lori & kenderaan perisai, misi konvoi' },
  { id: 'kkb', name: 'Kursus Kepimpinan Bintara', desc: 'Kursus untuk Koperal yang mahu jadi Sarjan.', path: 'llp', minRank: 3, need: { kepimpinan: 34, disiplin: 36 }, days: 1, unlock: 'Syarat naik pangkat Sarjan' },
  { id: 'tauliah', name: 'Kursus Pegawai Kadet (dari LLP)', desc: 'Anggota LLP yang cemerlang (Lans Koperal ke atas) boleh ditauliahkan sebagai pegawai.', path: 'llp', minRank: 1, need: { kepimpinan: 34, disiplin: 36 }, days: 1, unlock: 'Ditauliahkan sebagai Leftenan Muda' },
  { id: 'kapm', name: 'Kursus Asas Pegawai Muda', desc: 'Taktik platun dan pentadbiran untuk pegawai muda.', path: 'pegawai', minRank: 1, need: { kepimpinan: 36 }, days: 1, unlock: 'Syarat naik pangkat Kapten' },
  { id: 'klog', name: 'Kursus Logistik dan Perolehan', desc: 'Pengurusan stor, belanjawan dan perolehan untuk unit.', path: 'semua', minRank: 2, need: { disiplin: 40 }, days: 1, unlock: 'Layak tugas logistik dan belanjawan kompeni' },
  { id: 'kjas', name: 'Kursus Jurulatih Jasmani', desc: 'Teknik latihan, pemanasan, dan pencegahan kecederaan untuk pasukan.', path: 'semua', minRank: 1, need: { kecergasan: 50 }, days: 1, unlock: 'Layak jawatan jurulatih pasukan' },
  { id: 'kpm', name: 'Kursus Pentadbiran Markas', desc: 'Pengurusan fail, dokumen rasmi dan keputusan markas untuk pegawai kanan.', path: 'pegawai', minRank: 3, need: { kepimpinan: 42 }, days: 1, unlock: 'Layak jawatan Komander Kompeni' },
  { id: 'kbat', name: 'Kursus Taktikal Batalion', desc: 'Perancangan latihan dan operasi peringkat batalion.', path: 'pegawai', minRank: 4, need: { kepimpinan: 48 }, days: 2, unlock: 'Layak jawatan Komander Batalion' },
  { id: 'para', name: 'Kursus Asas Payung Terjun', desc: 'Satu terjunan dari pesawat pengangkut ke zon terjun. Lulus dapat Sayap Payung Terjun.', path: 'semua', minRank: 1, need: { kecergasan: 38, disiplin: 34 }, days: 0, unlock: 'Sayap Payung Terjun, boleh tukar ke Briged Para' },
  { id: 'komando', name: 'Pemilihan Pasukan Khas', desc: 'Kawad bebanan, halangan, ujian mental dan "loceng berhenti". Ramai gugur.', path: 'semua', minRank: 2, need: { kecergasan: 48, disiplin: 44, navigasi: 38 }, days: 0, unlock: 'Beret hijau, boleh tukar ke Pasukan Khas' },
  { id: 'kpk', name: 'Kursus Pertahanan Kebangsaan', desc: 'Strategi pertahanan negara untuk Kolonel yang dicalonkan ke pangkat Jeneral.', path: 'pegawai', minRank: 6, need: { kepimpinan: 42 }, days: 1, unlock: 'Syarat naik pangkat Brigedier Jeneral' },
  { id: 'staf', name: 'Kursus Staf', desc: 'Perancangan operasi peringkat briged.', path: 'pegawai', minRank: 3, need: { kepimpinan: 46, navigasi: 38 }, days: 1, unlock: 'Syarat naik pangkat Mejar' },
];
/** course required to be promoted INTO a rank (path, rank index) */
/** honorific for the top officers, from the game's own honours (fictional, not a real award) */
export function gelaran(s: Save): string {
  if (s.path !== 'pegawai') return '';
  const nama = RANKS.pegawai[s.rank]?.name ?? '', puan = s.gender === 'P';
  if (nama === 'Jeneral') return puan ? 'Puan Sri' : 'Tan Sri';
  if (nama === 'Leftenan Jeneral' || nama === 'Mejar Jeneral') return puan ? 'Datin Sri' : "Dato' Sri";
  if (nama === 'Brigedier Jeneral') return puan ? 'Datin' : "Dato'";
  return '';
}
/** decorations for the brigade and divisional command, granted on reaching the rank (fictional names) */
export function anugerahPangkat(s: Save): void {
  if (s.path !== 'pegawai') return;
  const L = RANKS.pegawai, brig = L.findIndex(r => r.name === 'Brigedier Jeneral'), jen = L.findIndex(r => r.name === 'Jeneral');
  const beri = (nama: string) => { if (!s.medals.includes(nama)) s.medals.push(nama); };
  if (s.rank >= brig) { beri('Lencana Ketua Markas (rekaan)'); beri('Pingat Perkhidmatan Pegawai Kanan (rekaan)'); }
  if (s.rank >= jen) beri('Bintang Kehormat Negara (rekaan)');
}
/** allowances paid on top of the daily pay, by rank: staff officers and headquarters generals get more */
export function elaunPangkat(s: Save): { nama: string; jumlah: number }[] {
  if (s.path !== 'pegawai') return [];
  const L = RANKS.pegawai, mejar = L.findIndex(r => r.name === 'Mejar'), brig = L.findIndex(r => r.name === 'Brigedier Jeneral');
  const out: { nama: string; jumlah: number }[] = [];
  if (s.rank >= mejar) out.push({ nama: 'elaun pegawai kanan', jumlah: 20 });
  if (s.rank >= brig) out.push({ nama: 'elaun markas', jumlah: 60 });
  return out;
}
/** start at a chosen rank: the stats are raised to that rank's level, and the courses it needs count as done */
export function pangkatPermulaan(s: Save, idx: number): void {
  const list = RANKS[s.path];
  if (idx <= 0 || idx >= list.length) return;
  s.rank = idx;
  for (const k of Object.keys(s.stats) as Stat[]) s.stats[k] = Math.max(s.stats[k], list[idx].need);
  for (const [r, c] of Object.entries(RANK_COURSE[s.path])) if (idx >= Number(r) && !s.courses.includes(c)) s.courses.push(c);
  // a officer who starts this high has already been through every course and study open to that rank
  for (const c of COURSES) if (c.path === s.path && (c.minRank ?? 0) <= idx && !s.courses.includes(c.id)) s.courses.push(c.id);
  s.studies = s.studies ?? [];
  for (const st of STUDIES) if ((st.minRank[s.path] ?? 0) <= idx && !s.studies.includes(st.id)) s.studies.push(st.id);
  s.money = 200 + list[idx].pay * 5;
  s.squad = makeSquad(s.path, idx);
  anugerahPangkat(s);
}
export const RANK_COURSE: Record<Path, Record<number, string>> = { llp: { 4: 'kkb' }, pegawai: { 3: 'kapm', 4: 'staf', 7: 'kpk' } };

export const POSTINGS: { id: string; name: string; desc: string; days: number; elaun: number; minRank: Record<Path, number>; need: Partial<Record<Stat, number>> }[] = [
  { id: 'briged', name: 'Markas Briged, Kuala Lumpur', desc: 'Tugas staf dan pentadbiran di markas. Kelas memberi lebih markah kepimpinan.', days: 3, elaun: 10, minRank: { llp: 2, pegawai: 1 }, need: { kepimpinan: 40 } },
  { id: 'pantai', name: 'Op Pantai Timur, Sabah', desc: 'Operasi keselamatan pesisir. Rondaan setiap hari, elaun operasi.', days: 3, elaun: 30, minRank: { llp: 1, pegawai: 1 }, need: { kecergasan: 45, navigasi: 40 } },
  { id: 'kerani', name: 'Kerani Markas (belum disahkan)', desc: 'Kerja fail, daftar dan rekod kewangan di pejabat. Teks dan jadual belum disahkan dengan senarai jawatan rasmi.', days: 3, elaun: 8, minRank: { llp: 0, pegawai: 0 }, need: { disiplin: 35 } },
  { id: 'guru', name: 'Guru Kelas Pendidikan (belum disahkan)', desc: 'Mengajar anggota dan anak-anak di kem. Perkhidmatan pendidikan dilantik oleh SPP, belum disahkan untuk ATM.', days: 3, elaun: 12, minRank: { llp: 1, pegawai: 0 }, need: { kepimpinan: 35 } },
  { id: 'jurulatih', name: 'Jurulatih Jasmani Pasukan (belum disahkan)', desc: 'Ketuai latihan jasmani pasukan. Jawatan formal belum disahkan; amalan biasa diketuai jurulatih pasukan.', days: 3, elaun: 15, minRank: { llp: 1, pegawai: 0 }, need: { kecergasan: 55 } },
  { id: 'pbb', name: 'Misi Pengaman Antarabangsa', desc: 'Pasukan pengaman di luar negara. Elaun tinggi, perlukan disiplin dan imej baik.', days: 3, elaun: 60, minRank: { llp: 3, pegawai: 2 }, need: { disiplin: 60, kepimpinan: 50 } },
];

const KEY = 'askar_kem_v1';

/** fictional section members */
/** anak buah follow the rank: a platoon for junior ranks, staff officers from Mejar to Kolonel, and headquarters staff for generals */
export function makeSquad(path: Path = 'llp', rank = 0): SquadMember[] {
  const tier = path === 'pegawai'
    ? (rank <= 3 ? 'pl' : rank <= 6 ? 'coy' : 'staf')
    : (rank <= 2 ? 'pl' : 'pl_sjn');
  const names = ['Amirul bin Hakim', 'Raveen a/l Kumar', 'Lee Chun Wai', 'Juanis anak Ugak'];
  const pangkat: Record<string, string[]> = {
    pl: ['Prebet', 'Prebet', 'Lans Koperal', 'Prebet'],
    pl_sjn: ['Lans Koperal', 'Koperal', 'Koperal', 'Lans Koperal'],
    coy: ['Leftenan', 'Kapten', 'Sarjan', 'Leftenan Muda'],
    staf: ['Kolonel', 'Leftenan Kolonel', 'Mejar', 'Kapten'],
  };
  const nota: Record<string, string[]> = {
    pl: ['Baru kahwin, rumah di Kuantan', 'Penembak terbaik seksyen', 'Mahir radio, suka bergurau', 'Dari Sarawak, jarang balik kampung'],
    pl_sjn: ['Anggota paling berpengalaman', 'Ketua seksyen, tegas', 'Pakar senjata berat', 'Sentiasa sedia membantu'],
    coy: ['Pegawai muda, bersemangat', 'Ketua platun, bertanggungjawab', 'Sarjan Major kompeni', 'Pegawai baharu, belajar cepat'],
    staf: ['Ketua staf operasi', 'Pegawai perancangan markas', 'Pegawai logistik briged', 'Pegawai perhubungan'],
  };
  return names.map((name, k) => ({ name, rank: pangkat[tier][k], moral: 62 - k * 4, cergas: 55 + (k % 2) * 10, note: nota[tier][k] }));
}

/** how others address the player: tuan (man) or puan (woman). Strings use {tuan} / {Tuan}. */
export let HON: 'tuan' | 'puan' = 'tuan';
/** the form of address subordinates use, by rank: officers "Tuan/Puan", a general "Tuan Jeneral", NCOs "Sarjan" etc. */
let SAPAAN = 'Tuan';
export function setGender(g: 'L' | 'P' | undefined): void { HON = g === 'P' ? 'puan' : 'tuan'; }
export function setSapaan(path: Path, rank: number, g: 'L' | 'P' | undefined): void {
  const tt = g === 'P' ? 'Puan' : 'Tuan', nama = RANKS[path][rank]?.name ?? '';
  if (path === 'pegawai' && nama === 'Jeneral') SAPAAN = `${g === 'P' ? 'Puan Sri' : 'Tan Sri'} Panglima`;
  else if (path === 'pegawai' && JAWATAN[nama]?.nama.startsWith('Panglima')) SAPAAN = `${tt} Panglima`;
  else if (path === 'pegawai') SAPAAN = rank >= 7 ? `${tt} ${nama}` : tt;
  else SAPAAN = rank >= 3 ? nama : tt;
}
/** every address to the player: the {tuan} placeholder, and the bare word tuan in older dialogue (not the title Tuan Yang di-Pertuan) */
export const honify = (t: string): string => t.replace(/\{tuan\}|\{Tuan\}|\btuan\b(?!\s+Yang)/gi, SAPAAN);

export function newSave(name: string, path: Path, skin: number, kor: Kor = 'ramd'): Save {
  const base = path === 'pegawai' ? 32 : 30;
  const s: Save = {
    v: 1, name, path, skin, rank: 0,
    stats: { kecergasan: base, disiplin: base, menembak: base - 5, navigasi: base - 5, kepimpinan: path === 'pegawai' ? 40 : 25 },
    money: 200, day: 1, time: 5 * 60 + 30, energy: 100, done: [], late: 0, owned: [], medals: [], lastEval: 1,
    log: [], best: {}, dayStats: {}, dayPay: 0,
    kor, noTentera: (path === 'pegawai' ? '30' : '11') + String(Math.floor(10000 + Math.random() * 89999)), hormat: 0,
    courses: [], posting: null, korDay: 1, imej: 50, missionDay: 0,
    paraJumps: 0, courseDay: 0, squad: makeSquad(), squadDay: 0, squadIssue: null, squadCare: [], events: rollEvents(1), jad: 2, pasukan: '', hidup: hidupBaru(),
  };
  for (const [k, v] of Object.entries(KOR[kor].bonus)) s.stats[k as Stat] += v!;
  return s;
}

/** bring an older save up to the present format: real corps names, new timetable, private life */
function naikTaraf(s: Save): void {
  if (!(s.kor in KOR)) { const m = pindahKor(s.kor); s.kor = m.kor; s.pasukan = m.pasukan; s.rejimen = 0; } s.pasukan ??= ''; s.hidup = { ...hidupBaru(), ...(s.hidup ?? {}) };
  if (s.jad !== 2) { s.jad = 2; s.done = scheduleFor(s.day, s.kor).filter(i => i.at + WINDOW_AFTER < s.time || (s.done ?? []).includes(i.id)).map(i => i.id); }
}
export function loadSave(): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.v === 1) { s.kor ??= 'infantri'; naikTaraf(s); s.noTentera ??= '11' + String(Math.floor(10000 + Math.random() * 89999)); s.hormat ??= 0; s.courses ??= []; s.posting ??= null; s.korDay ??= 1; s.imej ??= 50; s.missionDay ??= 0; s.paraJumps ??= 0; s.courseDay ??= 0; s.squad ??= makeSquad(); s.squadDay ??= 0; s.squadIssue ??= null; s.squadCare ??= []; s.events ??= rollEvents(s.day as number); return s as Save; }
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
