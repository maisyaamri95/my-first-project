// Random daily happenings so no two days run the same (all characters and situations fictional).
import type { Place, Stat } from './Career';

export type EvKind = 'kumpul' | 'hantar' | 'cedera' | 'ular' | 'surat' | 'sukan' | 'lawatan' | 'kebakaran' | 'derma' | 'gotong' | 'banjir' | 'audit';
export interface DayEvent { kind: EvKind; at: number; done?: boolean; arg?: number }

export const EV_INFO: Record<EvKind, { title: string; icon: string }> = {
  kumpul: { title: 'Siren kecemasan: Stand-to!', icon: '🚨' },
  hantar: { title: 'Hantar fail segera', icon: '📁' },
  cedera: { title: 'Rakan cedera', icon: '🩹' },
  ular: { title: 'Ular dalam berek', icon: '🐍' },
  surat: { title: 'Surat dari kampung', icon: '✉️' },
  sukan: { title: 'Sukan petang: Tarik tali antara kompeni', icon: '🪢' },
  lawatan: { title: 'Lawatan sambil belajar: murid sekolah ke kem', icon: '🏫' },
  kebakaran: { title: 'Kebakaran di dapur dewan makan!', icon: '🔥' },
  derma: { title: 'Kempen derma darah', icon: '🩸' },
  gotong: { title: 'Gotong-royong perdana', icon: '🧹' },
  banjir: { title: 'Operasi bantuan banjir', icon: '🌊' },
  audit: { title: 'Audit mengejut stor kote', icon: '📋' },
};

/** where the injured soldier lies (index in arg) */
export const CEDERA_SPOTS: { x: number; z: number; where: string }[] = [
  { x: 60, z: -60, where: 'trek larian (selekoh timur)' },
  { x: 14, z: -60, where: 'trek larian (selekoh barat)' },
  { x: -60, z: -22, where: 'lapang sasar' },
  { x: 50, z: 18, where: 'jalan ke kantin' },
];
export const HANTAR_TO: { place: Place; name: string }[] = [
  { place: 'pintu', name: 'Pos kawalan (pintu utama)' },
  { place: 'kantin', name: 'Kedai kantin' },
  { place: 'dewan', name: 'Dewan makan' },
  { place: 'trek', name: 'Trek larian (jurulatih PT)' },
];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** roll the happenings for a day (day 1 = Monday) */
export function rollEvents(day: number): DayEvent[] {
  const wd = day % 7, odd = day % 2 === 1;
  const ev: DayEvent[] = [];
  if (wd === 0) { // Sunday
    ev.push({ kind: 'surat', at: 10 * 60 + Math.floor(Math.random() * 60) });
    if (Math.random() < 0.5) ev.push({ kind: 'lawatan', at: 15 * 60 });
    return ev;
  }
  const slots = wd === 6 ? [13 * 60 + 20, 15 * 60 + 10, 17 * 60 + 15]
    : [wd === 4 ? 9 * 60 + 45 : 9 * 60 + 15, odd ? 11 * 60 + 15 : 11 * 60 + 45, 13 * 60 + 25, 18 * 60 + 20, 21 * 60 + 50];
  if (wd === 3) ev.push({ kind: 'sukan', at: 17 * 60 }); // Wednesday afternoon games
  const pool: EvKind[] = ['kumpul', 'hantar', 'cedera', 'ular', 'surat', 'lawatan', 'kebakaran', 'derma', 'gotong', 'banjir', 'kebakaran', 'banjir', 'audit', 'audit'];
  const n = wd === 3 ? 2 : 3;
  const used = new Set<EvKind>();
  for (let i = 0; i < n && slots.length; i++) {
    const si = Math.floor(Math.random() * slots.length);
    let k = pick(pool); let tries = 0;
    while ((used.has(k) || (wd === 3 && slots[si] > 16 * 60 + 30 && slots[si] < 18 * 60 + 30)) && tries++ < 10) k = pick(pool);
    used.add(k);
    ev.push({ kind: k, at: slots[si] + Math.floor(Math.random() * 10), arg: Math.floor(Math.random() * 4) });
    slots.splice(si, 1);
  }
  return ev.sort((a, b) => a.at - b.at);
}

export interface QuizQ { q: string; opts: string[]; right: number; why: string }
export const FIRST_AID: QuizQ[] = [
  { q: 'Rakan anda rebah di bawah panas terik, kulit panas dan kering, keliru. Tindakan pertama?', opts: ['Beri air sejuk sebanyak mungkin walaupun dia tak sedar', 'Bawa ke tempat teduh, longgarkan pakaian, sejukkan badan dan panggil medik', 'Suruh dia terus berlari supaya badan biasa'], right: 1, why: 'Tanda strok haba: sejukkan dan dapatkan bantuan perubatan segera.' },
  { q: 'Dia sedar tetapi buku lali bengkak selepas terseliuh. Apa yang betul?', opts: ['Rehat, tuam ais, balut dan tinggikan kaki', 'Urut kuat-kuat supaya urat kembali', 'Paksa dia berjalan supaya tak kejang'], right: 0, why: 'Kaedah RICE: rehat, ais, balut, tinggikan.' },
  { q: 'Luka di lengan berdarah banyak. Langkah pertama?', opts: ['Basuh dengan air sabun dahulu', 'Tekan terus pada luka dengan kain bersih dan tinggikan lengan', 'Biarkan berdarah supaya kuman keluar'], right: 1, why: 'Tekanan terus menghentikan pendarahan.' },
  { q: 'Selepas memberi bantuan, apa yang perlu dilaporkan kepada Bintara Bertugas?', opts: ['Tak perlu lapor kalau dia dah okey', 'Nama, masa, apa berlaku, tindakan yang diambil', 'Hanya lapor kalau dia masuk hospital'], right: 1, why: 'Setiap kecederaan latihan mesti direkod.' },
];
export const API_Q: QuizQ[] = [
  { q: 'Api kecil dari kuali minyak. Apa yang TIDAK boleh dibuat?', opts: ['Tutup dengan kain basah / penutup', 'Simbah dengan air', 'Matikan gas'], right: 1, why: 'Air pada minyak panas memercik dan api marak.' },
  { q: 'Cara guna alat pemadam api (PASS)?', opts: ['Tarik pin, halakan ke pangkal api, picit, sapu kiri-kanan', 'Halakan ke hujung api di atas', 'Sembur ke siling'], right: 0, why: 'Pull, Aim, Squeeze, Sweep pada pangkal api.' },
  { q: 'Asap tebal memenuhi koridor. Bagaimana bergerak keluar?', opts: ['Berdiri tegak dan lari', 'Merangkak rendah, tutup hidung, ikut tanda keluar', 'Sembunyi dalam stor'], right: 1, why: 'Udara bersih berada dekat lantai.' },
];
export const BANJIR_Q: QuizQ[] = [
  { q: 'Mangsa warga emas enggan tinggalkan rumah. Tindakan?', opts: ['Tinggalkan sahaja', 'Pujuk dengan hormat, terangkan bahaya, bantu angkat barang penting', 'Paksa dengan kasar'], right: 1, why: 'Hormat dan sabar, keselamatan nyawa diutamakan.' },
  { q: 'Bot penuh, masih ada mangsa. Siapa dibawa dahulu?', opts: ['Kanak-kanak, warga emas, OKU dan yang sakit', 'Yang paling kuat', 'Yang bawa paling banyak barang'], right: 0, why: 'Golongan rentan diselamatkan dahulu.' },
  { q: 'Arus deras di jalan. Boleh redah dengan trak 3 tan?', opts: ['Redah saja, trak besar', 'Nilai kedalaman dan arus, ikut arahan, guna laluan selamat', 'Matikan enjin di tengah air'], right: 1, why: 'Jangan ambil risiko yang tidak perlu.' },
];
export const ULAR_OPTS: { t: string; stats: Partial<Record<Stat, number>>; money?: number; msg: string }[] = [
  { t: 'Kosongkan bilik, tutup pintu dan panggil pasukan bomba / Unit Haiwan melalui Bintara Bertugas', stats: { disiplin: 2, kepimpinan: 2 }, msg: 'Tindakan selamat. Ular ditangkap oleh pihak berkuasa dan dilepaskan jauh ke hutan. Pegawai memuji anda.' },
  { t: 'Tangkap sendiri dengan tangan supaya cepat selesai', stats: { disiplin: -2 }, msg: 'Berbahaya! Mujur ular itu lari ke longkang. Bintara Bertugas menegur anda: jangan ambil risiko.' },
  { t: 'Pukul ular itu dengan penyapu', stats: { disiplin: -1 }, msg: 'Ular itu marah dan menyusup ke bawah katil. Bilik huru-hara. Akhirnya bomba dipanggil juga.' },
];
