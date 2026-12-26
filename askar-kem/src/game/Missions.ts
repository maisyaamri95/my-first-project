import type { Path, Save, Stat } from './Career';
import { TOWN } from '../world/Town';

// Missions (tugasan) from the operations room, plus dialogue scripts with civilians, police and the depot.
export type Step =
  | { k: 'board'; want: string[]; text: string }
  | { k: 'goto'; x: number; z: number; r: number; text: string; drive: boolean }
  | { k: 'talk'; script: string; text: string }
  | { k: 'park'; text: string }
  | { k: 'gate'; text: string };

export interface Mission {
  id: string; name: string; brief: string; kind: string;
  steps: Step[];
  reward: { stats: Partial<Record<Stat, number>>; money: number; imej: number; course?: string };
  maxKmh?: number;      // fail above this speed (driving test)
  maxHits?: number;     // fail after this many collisions
  ok(s: Save): string | null; // null = available, else reason
}

const POOL = { x: -82, z: 104 };
const hasLesen = (s: Save) => s.courses.includes('lesen');

export const MISSIONS: Mission[] = [
  {
    id: 'ujian', name: 'Ujian Lesen Memandu Tentera', kind: 'Kursus',
    brief: 'Pandu Kenderaan Utiliti 4x4 ikut laluan ujian dalam kem. Had laju 30 km/j. Jangan langgar apa-apa. Pulangkan ke Kawasan Aset.',
    steps: [
      { k: 'board', want: ['4x4'], text: 'Naik Kenderaan Utiliti 4x4 di Kawasan Aset' },
      { k: 'goto', x: -60, z: -10, r: 6, text: 'Ujian: pandu ke simpang barat (jalan melintang)', drive: true },
      { k: 'goto', x: 60, z: -10, r: 6, text: 'Ujian: pandu ke hujung timur jalan melintang', drive: true },
      { k: 'goto', x: 0, z: 100, r: 6, text: 'Ujian: pandu ke depan pintu utama', drive: true },
      { k: 'park', text: 'Pulangkan 4x4 ke Kawasan Aset dan turun' },
    ],
    reward: { stats: { disiplin: 2 }, money: 0, imej: 0, course: 'lesen' }, maxKmh: 45, maxHits: 2,
    ok: s => hasLesen(s) ? 'Sudah ada lesen' : null,
  },
  {
    id: 'konvoi', name: 'Konvoi Bekalan ke Depot Daerah', kind: 'Logistik',
    brief: 'Bawa Lori 3 Tan berisi catuan ke Depot Bekalan Daerah di Pekan Seri Gajah, serahkan dokumen, dan pulang. Ikut had laju, pandu di lorong kiri.',
    steps: [
      { k: 'board', want: ['lori'], text: 'Naik Lori 3 Tan di Kawasan Aset' },
      { k: 'goto', x: TOWN.depot.x, z: TOWN.depot.z - 18, r: 8, text: 'Pandu ke Depot Bekalan Daerah (pekan, selepas simpang)', drive: true },
      { k: 'talk', script: 'depot', text: 'Serah bekalan kepada kerani depot' },
      { k: 'park', text: 'Pulang dan letak lori di Kawasan Aset' },
    ],
    reward: { stats: { kepimpinan: 2, disiplin: 2 }, money: 60, imej: 3 }, maxHits: 5,
    ok: s => hasLesen(s) ? null : 'Perlu Lesen Memandu Tentera',
  },
  {
    id: 'banjir', name: 'Bantuan Bencana: Banjir Kampung Seri Gajah', kind: 'Bantuan kemanusiaan',
    brief: 'Sungai melimpah. Bawa kenderaan ke Pusat Pemindahan Sementara di Dewan Orang Ramai, bantu mangsa dan berurusan dengan penduduk.',
    steps: [
      { k: 'board', want: ['4x4', 'lori'], text: 'Naik 4x4 atau Lori 3 Tan di Kawasan Aset' },
      { k: 'goto', x: TOWN.dewan.x, z: TOWN.dewan.z - 18, r: 9, text: 'Pandu ke Dewan Orang Ramai (PPS) di pekan', drive: true },
      { k: 'talk', script: 'banjir', text: 'Bantu di Pusat Pemindahan' },
      { k: 'park', text: 'Pulang dan letak kenderaan di Kawasan Aset' },
    ],
    reward: { stats: { kepimpinan: 2, kecergasan: 1 }, money: 40, imej: 8 }, maxHits: 6,
    ok: () => null,
  },
  {
    id: 'sekatan', name: 'Op Bersepadu: Bantu Polis di Sekatan Jalan Raya', kind: 'Bantuan kepada pihak berkuasa awam',
    brief: 'Polis membuat sekatan jalan raya. Tentera membantu kawalan dan pemerhatian. Kuasa menahan dan memeriksa ada pada polis.',
    steps: [
      { k: 'board', want: ['4x4'], text: 'Naik Kenderaan Utiliti 4x4 di Kawasan Aset' },
      { k: 'goto', x: 4, z: TOWN.roadblock.z - 20, r: 7, text: 'Pandu ke sekatan jalan raya polis (selatan pintu kem)', drive: true },
      { k: 'talk', script: 'sekatan', text: 'Bertugas bersama polis di sekatan' },
      { k: 'park', text: 'Pulang dan letak 4x4 di Kawasan Aset' },
    ],
    reward: { stats: { disiplin: 3, kepimpinan: 1 }, money: 40, imej: 4 }, maxHits: 5,
    ok: () => null,
  },
  {
    id: 'balai', name: 'Lawatan Hormat ke Balai Polis Pekan', kind: 'Kerjasama agensi (belum disahkan)',
    brief: 'Pandu 4x4 ke Balai Polis di pekan. Sampaikan kunjungan hormat dan bincang kerjasama keselamatan kampung. Pulang selepas selesai.',
    steps: [
      { k: 'board', want: ['4x4'], text: 'Naik Kenderaan Utiliti 4x4 di Kawasan Aset' },
      { k: 'goto', x: TOWN.balai.x, z: TOWN.balai.z - 18, r: 8, text: 'Pandu ke Balai Polis pekan', drive: true },
      { k: 'talk', script: 'balai', text: 'Kunjungan hormat kepada ketua balai' },
      { k: 'park', text: 'Pulang dan letak 4x4 di Kawasan Aset' },
    ],
    reward: { stats: { kepimpinan: 2, disiplin: 1 }, money: 20, imej: 5 }, maxHits: 4,
    ok: () => null,
  },
  {
    id: 'kerjaya', name: 'Hari Kerjaya: Jom Sertai Pasukan', kind: 'Perhubungan awam',
    brief: 'Jaga reruai kerjaya di Dewan Orang Ramai. Jawab soalan orang awam dengan jujur dan sopan. Boleh berjalan kaki atau memandu.',
    steps: [
      { k: 'goto', x: TOWN.dewan.x, z: TOWN.dewan.z - 18, r: 9, text: 'Pergi ke Dewan Orang Ramai di pekan', drive: false },
      { k: 'talk', script: 'rekrut', text: 'Jaga reruai kerjaya' },
      { k: 'gate', text: 'Pulang ke kem melalui pintu utama' },
    ],
    reward: { stats: { kepimpinan: 2 }, money: 20, imej: 6 },
    ok: () => null,
  },
  {
    id: 'rondaan', name: 'Rondaan Kawasan Operasi', kind: 'Operasi (posting)',
    brief: 'Ronda laluan yang ditetapkan dengan 4x4, perhati dan lapor. Tugasan harian untuk anggota yang dipos ke operasi.',
    steps: [
      { k: 'board', want: ['4x4'], text: 'Naik Kenderaan Utiliti 4x4' },
      { k: 'goto', x: 2.4, z: 330, r: 8, text: 'Ronda: titik semak 1 (jalan utama)', drive: true },
      { k: 'goto', x: 75, z: TOWN.junction, r: 8, text: 'Ronda: titik semak 2 (hujung timur pekan)', drive: true },
      { k: 'goto', x: -80, z: TOWN.junction, r: 8, text: 'Ronda: titik semak 3 (hujung barat pekan)', drive: true },
      { k: 'park', text: 'Pulang dan buat laporan rondaan' },
    ],
    reward: { stats: { navigasi: 2, disiplin: 1 }, money: 50, imej: 2 }, maxHits: 5,
    ok: s => s.posting && (s.posting.id === 'pantai' || s.posting.id === 'pbb') ? null : 'Hanya untuk posting operasi',
  },
];
export const POOL_SPOT = POOL;

export type Line = { who: string; q: string; a: string[]; ok: number; why: string; imej?: number };
export const SCRIPTS: Record<string, { title: string; intro: string; lines: Line[]; pick?: number }> = {
  depot: {
    title: 'Depot Bekalan Daerah', intro: 'Kerani depot menyambut anda di pintu stor.',
    lines: [
      { who: 'Kerani depot', q: '"{Tuan}, mana Nota Penghantaran (DO)?"', a: ['Serahkan DO dan minta dia semak jumlah bersama', 'Kata "tak payah semak, percaya saja"', 'Lupa, balik ambil esok'], ok: 0, why: 'Semak bersama dan tandatangan DO. Rekod logistik mesti tepat.' },
      { who: 'Kerani depot', q: '"Satu kotak catuan basah dan rosak. Macam mana?"', a: ['Sorok bawah kotak lain', 'Catat kerosakan pada DO dan laporkan kepada Kuartermaster', 'Buang dalam longkang'], ok: 1, why: 'Kerosakan dicatat secara jujur supaya boleh diganti dan disiasat.' },
    ],
  },
  banjir: {
    title: 'Pusat Pemindahan Sementara', intro: 'Dewan penuh dengan mangsa banjir. Ketua kampung datang berjumpa anda.',
    lines: [
      { who: 'Pak Long Hamid (Ketua Kampung)', q: '"Encik, ada warga emas terkandas di rumah hujung kampung!"', a: ['Kata itu kerja bomba, bukan tentera', 'Ambil maklumat lokasi, lapor kepada pegawai dan bergerak bersama pasukan penyelamat', 'Pergi seorang diri meredah air deras'], ok: 1, why: 'Bertindak pantas tapi selamat dan terselaras dengan agensi lain (bomba, APM, polis).', imej: 4 },
      { who: 'Mak Cik Rosnah', q: '"Anak saya demam, ubat habis..."', a: ['Bawa ke kaunter perubatan dan maklumkan petugas KKM', 'Suruh tunggu esok', 'Beri ubat sendiri tanpa tahu dos'], ok: 0, why: 'Rujuk petugas perubatan. Jangan beri ubat tanpa kepakaran.', imej: 3 },
      { who: 'Penduduk', q: '"Kenapa bantuan lambat?! Tentera buat apa?!" (penduduk marah)', a: ['Marah balik', 'Dengar dengan tenang, terangkan apa yang sedang dibuat dan bawa ke ketua kampung', 'Abaikan dan pergi'], ok: 1, why: 'Kekal tenang dan hormat. Imej pasukan bergantung pada cara kita berurusan dengan rakyat.', imej: 3 },
      { who: 'Petugas APM', q: '"Bantu agih bekalan makanan. Bagaimana caranya?"', a: ['Utamakan warga emas, OKU, ibu dan kanak-kanak, ikut senarai pendaftaran', 'Baling dari atas lori', 'Beri kepada yang paling kuat beratur'], ok: 0, why: 'Agihan teratur ikut senarai dan keutamaan golongan rentan.', imej: 3 },
    ],
  },
  sekatan: {
    title: 'Sekatan Jalan Raya Bersama Polis', intro: 'Sarjan Polis Faizal memberi taklimat: "Tentera bantu kawalan dan pemerhatian. Pemeriksaan dan tangkapan buat polis."',
    lines: [
      { who: 'Sarjan Polis Faizal', q: 'Siapa yang ada kuasa menahan dan menggeledah orang awam di sekatan ini?', a: ['Anggota tentera', 'Pegawai polis', 'Sesiapa yang berpangkat paling tinggi'], ok: 1, why: 'Dalam bantuan kepada pihak berkuasa awam, kuasa undang-undang kekal pada polis. Tentera menyokong.' },
      { who: 'Kenderaan 1', q: 'Kereta keluarga, cermin diturunkan, pemandu tunjuk lesen dan IC tanpa masalah.', a: ['Isyarat lalu selepas polis sahkan', 'Arah semua turun dan geledah sendiri'], ok: 0, why: 'Tiada sebab syak. Jangan menyusahkan rakyat tanpa sebab.', imej: 2 },
      { who: 'Kenderaan 2', q: 'Van tingkap gelap. Pemandu gelisah, enggan buka pintu belakang.', a: ['Biar lalu, malas nak susah', 'Maklumkan polis dan kawal kawasan sementara polis memeriksa'], ok: 1, why: 'Laporkan kepada polis. Tentera kawal keselamatan sementara polis bertindak.' },
      { who: 'Kenderaan 3', q: 'Lori sayur. Pemandu tawarkan "duit kopi" supaya cepat lepas.', a: ['Tolak dengan tegas dan maklumkan polis', 'Ambil, kecil saja'], ok: 0, why: 'Rasuah ialah kesalahan. Tolak dan laporkan. Integriti tidak boleh dijual.', imej: 3 },
      { who: 'Kenderaan 4', q: 'Motosikal cuba berpatah balik laju bila nampak sekatan.', a: ['Kejar dan halang dengan kenderaan tentera', 'Laporkan nombor plat dan arah kepada polis melalui radio'], ok: 1, why: 'Jangan buat kejaran berbahaya. Beri maklumat kepada polis yang mempunyai unit peronda.' },
    ],
  },
  balai: {
    title: 'Balai Polis Pekan', intro: 'Ketua balai berdiri di pintu hadapan dan tabik hormat kepada anggota ATM.',
    lines: [
      { who: 'Ketua Balai', q: '"Selamat datang, tuan. Pihak polis berbesar hati menerima kunjungan ATM."', a: ['Balas tabik hormat dan terangkan hajat kunjungan', 'Biarkan dia tabik tanpa balas', 'Jawab sambil berpeluk tubuh'], ok: 0, why: 'Polis dan tentera saling menghormati. Balas tabik ialah tanda hormat kepada pihak berkuasa awam.', imej: 2 },
      { who: 'Ketua Balai', q: '"Selamat datang, tuan. Apa hajat kunjungan ini?"', a: ['Terangkan kunjungan hormat dan cadang kerjasama latihan serta sekatan jalan', 'Terus minta bantuan tanpa perbincangan', 'Diam dan tunggu dia bercakap dulu'], ok: 0, why: 'Kunjungan hormat dengan tujuan jelas mengukuhkan kerjasama antara agensi.', imej: 2 },
      { who: 'Ketua Balai', q: '"Kami perlukan kawalan tambahan di jalan utama waktu malam. Boleh bantu?"', a: ['Setuju dengan had jelas: tentera bantu kawalan, polis yang menahan dan memeriksa', 'Setuju tanpa had, biar polis faham sendiri', 'Tolak terus'], ok: 0, why: 'Peranan tentera dan polis mesti jelas dalam sebarang kerjasama.', imej: 2 },
      { who: 'Ketua Balai', q: '"Konvoi ATM akan melalui jalan utama malam ini. Polis boleh beri eskot. Tuan mahu eskot?"', a: ['Terima eskot dan sahkan jadual laluan dengan balai', 'Tolak eskot, ATM akan kawal sendiri mengikut kedudukan keutamaan', 'Arah polis ikut konvoi ATM tanpa berunding'], ok: 0, why: 'Eskot polis dan kawalan tentera mesti diselaraskan. Keputusan dibuat bersama, bukan dengan arahan sepihak.', imej: 2 },
      { who: 'Ketua Balai', q: '"Kami ada kekangan anggota. Polis sedia bekerjasama tapi jangan bebankan balai dengan permintaan mendadak."', a: ['Akur dan beri notis awal sekurang-kurangnya sehari', 'Tekan balai supaya beri anggota segera', 'Tiada komen, teruskan'], ok: 0, why: 'ATM lebih tinggi dari segi kedudukan dalam operasi, tetapi tekanan yang tidak wajar ke atas polis merosakkan kerjasama agensi.', imej: 2 },
      { who: 'Konstabel', q: '"Boleh bagi kami nombor talian untuk pegawai bertugas?"', a: ['Beri nombor pegawai bertugas dan minta mereka hubungi kem jika perlu', 'Kata tak tahu', 'Beri nombor peribadi'], ok: 0, why: 'Laluan komunikasi rasmi lebih selamat dan teratur.' },
    ],
  },
  rekrut: {
    title: 'Reruai Hari Kerjaya', intro: 'Ramai lepasan sekolah dan ibu bapa datang ke reruai anda.',
    lines: [
      { who: 'Adik Aiman (17 tahun)', q: '"Abang, masuk tentera kena ada SPM ke?"', a: ['Terangkan syarat asas ikut laman rasmi dan galakkan dia semak iklan pengambilan terkini', 'Kata tak perlu apa-apa, datang saja', 'Kata tentera hanya untuk orang yang gagal sekolah'], ok: 0, why: 'Beri maklumat tepat dan rujuk sumber rasmi. Jangan reka syarat.', imej: 3 },
      { who: 'Ibu bapa', q: '"Anak saya perempuan. Boleh ke dia jadi tentera?"', a: ['Tidak boleh langsung', 'Boleh, wanita berkhidmat dalam pelbagai kor dan pangkat. Terangkan laluan yang ada', 'Hanya boleh jadi kerani'], ok: 1, why: 'Wanita berkhidmat sebagai anggota dan pegawai dalam banyak cabang.', imej: 3 },
      { who: 'Cik Farah', q: '"Betul ke orang tentera tak boleh balik kampung langsung?"', a: ['Terangkan ada cuti tahunan dan hujung minggu ikut jadual tugas', 'Ya, langsung tak boleh', 'Tak tahu'], ok: 0, why: 'Jawab jujur: ada cuti, tapi tugas dan operasi diutamakan.', imej: 2 },
      { who: 'Encik Muthu', q: '"Saya bukan Melayu. Ada peluang naik pangkat ke?"', a: ['Ya, kenaikan pangkat berdasarkan merit, kelayakan dan prestasi', 'Susah, jangan cuba', 'Ikut kenalan'], ok: 0, why: 'Pasukan berbilang kaum. Kenaikan berdasarkan merit dan prestasi.', imej: 3 },
    ],
  },
};

/** one-off chats with townsfolk and police when walking */
export const CIV_TALK: Record<string, Line[]> = {
  awam: [
    { who: '', q: '"Assalamualaikum. Encik tahu jalan ke Klinik Kesihatan?"', a: ['Tunjuk arah dengan sopan', 'Abaikan', '"Cari sendiri"'], ok: 0, why: 'Sopan dengan orang awam menjaga imej pasukan.', imej: 2 },
    { who: '', q: '"Bunyi tembakan dari kem tu kuat sangat malam-malam. Anak saya takut."', a: ['Minta maaf, terangkan ada latihan berjadual dan janji sampaikan aduan kepada pejabat kem', 'Kata "itulah kerja kami, tahan sajalah"', 'Ketawa'], ok: 0, why: 'Dengar aduan, terangkan dengan hormat dan salurkan ke pihak berkenaan.', imej: 3 },
    { who: '', q: '"Boleh tak saya ambil gambar dengan senapang encik?"', a: ['Tolak dengan sopan: senjata tidak boleh dipegang orang awam, tapi boleh bergambar biasa', 'Boleh, ambil lah', 'Marah dia'], ok: 0, why: 'Keselamatan senjata dahulu. Tolak dengan sopan.', imej: 2 },
    { who: '', q: '"Terima kasih tolong kampung masa banjir tahun lepas!"', a: ['Terima kasih kembali, itu tanggungjawab kami', 'Diam saja', '"Bayar lah kalau nak terima kasih"'], ok: 0, why: 'Rendah diri dan mesra rakyat.', imej: 2 },
  ],
  polis: [
    { who: '', q: '"Selamat petang. Anggota kem ya? Ada urusan di pekan?"', a: ['Beri salam hormat, terangkan urusan dan tunjuk kad pengenalan tentera jika diminta', 'Kata "bukan urusan awak"', 'Lari'], ok: 0, why: 'Hormati polis. Kerjasama ATM dan polis penting untuk keselamatan negara.', imej: 2 },
    { who: '', q: '"Kami ada operasi cegah jenayah minggu ni. Kalau nampak apa-apa mencurigakan, buat apa?"', a: ['Laporkan kepada balai polis atau talian kecemasan 999 dengan maklumat jelas', 'Tangkap sendiri', 'Viralkan di media sosial dulu'], ok: 0, why: 'Laporkan kepada pihak berkuasa. Jangan bertindak sendiri.', imej: 2 },
  ],
};

export const missionFor = (id: string) => MISSIONS.find(m => m.id === id)!;
export const pathName = (p: Path) => p === 'pegawai' ? 'Pegawai' : 'Lain-lain Pangkat';
