// Career state: path (officer / other ranks), rank, stats, money, day and time, schedule.
export type Path = 'pegawai' | 'llp';
export type Stat = 'kecergasan' | 'disiplin' | 'menembak' | 'navigasi' | 'kepimpinan';
export const STATS: [Stat, string][] = [
  ['kecergasan', 'Kecergasan'], ['disiplin', 'Disiplin'], ['menembak', 'Menembak'], ['navigasi', 'Navigasi'], ['kepimpinan', 'Kepimpinan'],
];
export type ActId = 'larian' | 'kawad' | 'menembak' | 'navigasi' | 'kelas' | 'kawalan';
export type Place = 'trek' | 'padang' | 'sasar' | 'hutan' | 'pejabat' | 'pintu' | 'dewan' | 'berek' | 'kantin';

export const RANKS: Record<Path, { name: string; short: string; pay: number; need: number }[]> = {
  pegawai: [
    { name: 'Kadet Pegawai', short: 'Kdt', pay: 60, need: 0 },
    { name: 'Leftenan Muda', short: 'Lt M', pay: 110, need: 48 },
    { name: 'Leftenan', short: 'Lt', pay: 135, need: 56 },
    { name: 'Kapten', short: 'Kapt', pay: 165, need: 64 },
    { name: 'Mejar', short: 'Mej', pay: 205, need: 72 },
    { name: 'Leftenan Kolonel', short: 'Lt Kol', pay: 250, need: 80 },
  ],
  llp: [
    { name: 'Rekrut', short: 'Rkt', pay: 40, need: 0 },
    { name: 'Prebet', short: 'Pbt', pay: 60, need: 42 },
    { name: 'Lans Koperal', short: 'L/Kpl', pay: 70, need: 50 },
    { name: 'Koperal', short: 'Kpl', pay: 82, need: 58 },
    { name: 'Sarjan', short: 'Sjn', pay: 98, need: 66 },
    { name: 'Staf Sarjan', short: 'S/Sjn', pay: 115, need: 73 },
    { name: 'Pegawai Waran II', short: 'PW II', pay: 135, need: 80 },
  ],
};

/** how much each stat counts toward promotion on each path */
export const WEIGHTS: Record<Path, Record<Stat, number>> = {
  pegawai: { kecergasan: 1, disiplin: 1, menembak: 0.8, navigasi: 1.2, kepimpinan: 2 },
  llp: { kecergasan: 1.5, disiplin: 1.5, menembak: 1.3, navigasi: 0.9, kepimpinan: 0.8 },
};

export interface SchedItem { id: string; act?: ActId; meal?: boolean; place: Place; at: number; dur: number; label: string }

/** daily timetable (minutes from midnight). Range and jungle alternate; guard duty on odd days. */
export function scheduleFor(day: number): SchedItem[] {
  const odd = day % 2 === 1;
  const list: SchedItem[] = [
    { id: 'larian', act: 'larian', place: 'trek', at: 6 * 60, dur: 30, label: 'Latihan fizikal: larian 2.4 km' },
    { id: 'sarapan', meal: true, place: 'dewan', at: 7 * 60, dur: 30, label: 'Sarapan' },
    { id: 'kawad', act: 'kawad', place: 'padang', at: 8 * 60, dur: 60, label: 'Kawad kaki' },
    odd
      ? { id: 'menembak', act: 'menembak', place: 'sasar', at: 10 * 60, dur: 60, label: 'Latihan menembak' }
      : { id: 'navigasi', act: 'navigasi', place: 'hutan', at: 10 * 60, dur: 90, label: 'Navigasi hutan' },
    { id: 'tghari', meal: true, place: 'dewan', at: 12 * 60 + 30, dur: 30, label: 'Makan tengah hari' },
    { id: 'kelas', act: 'kelas', place: 'pejabat', at: 14 * 60, dur: 60, label: 'Kelas kepimpinan' },
    { id: 'malam', meal: true, place: 'dewan', at: 19 * 60, dur: 30, label: 'Makan malam' },
  ];
  if (odd) list.push({ id: 'kawalan', act: 'kawalan', place: 'pintu', at: 20 * 60 + 30, dur: 90, label: 'Tugas kawalan pintu' });
  list.push({ id: 'tidur', place: 'berek', at: 22 * 60 + 30, dur: 0, label: 'Lampu padam: tidur di berek' });
  return list;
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
  dayStats: Partial<Record<Stat, number>>;
  dayPay: number;
}

const KEY = 'askar_kem_v1';

export function newSave(name: string, path: Path, skin: number): Save {
  const base = path === 'pegawai' ? 32 : 30;
  return {
    v: 1, name, path, skin, rank: 0,
    stats: { kecergasan: base, disiplin: base, menembak: base - 5, navigasi: base - 5, kepimpinan: path === 'pegawai' ? 40 : 25 },
    money: 200, day: 1, time: 5 * 60 + 30, energy: 100, done: [], late: 0, owned: [], medals: [], lastEval: 1,
    log: [], best: {}, dayStats: {}, dayPay: 0,
  };
}

export function loadSave(): Save | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.v === 1) return s as Save;
  } catch { /* ignore */ }
  return null;
}
export function writeSave(s: Save): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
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
