// Real Malaysian calendar: day 1 of the career is the first Monday of the chosen year. Fixed holidays come from a table;
// moon-based ones are computed: the Islamic months from the MABIMS visibility rule (moon at least 3 degrees up and 6.4 degrees
// from the sun at sunset on the 29th), Chinese New Year and Deepavali from the new moon, Good Friday from Easter.
// Official dates announced by the authorities can still differ by a day.
export type NegeriId = 'johor' | 'kedah' | 'kelantan' | 'melaka' | 'n9' | 'pahang' | 'perak' | 'perlis' | 'pinang' | 'sabah' | 'sarawak' | 'selangor' | 'terengganu' | 'kl' | 'labuan' | 'putrajaya';
export const NEGERI: Record<NegeriId, string> = { johor: 'Johor', kedah: 'Kedah', kelantan: 'Kelantan', melaka: 'Melaka', n9: 'Negeri Sembilan', pahang: 'Pahang', perak: 'Perak', perlis: 'Perlis', pinang: 'Pulau Pinang', sabah: 'Sabah', sarawak: 'Sarawak', selangor: 'Selangor', terengganu: 'Terengganu', kl: 'W.P. Kuala Lumpur', labuan: 'W.P. Labuan', putrajaya: 'W.P. Putrajaya' };
export interface Cuti { nama: string; id: string; negeri?: NegeriId[]; am: boolean }
const RAD = Math.PI / 180, DAY = 864e5, sin = (d: number) => Math.sin(d * RAD), cos = (d: number) => Math.cos(d * RAD);
const jd = (ms: number) => ms / DAY + 2440587.5, ms = (j: number) => (j - 2440587.5) * DAY;
/** date key at Malaysian time (UTC+8) */
const key = (y: number, m: number, d: number) => Math.round(Date.UTC(y, m - 1, d) / DAY);
const keyMY = (t: number) => Math.floor((t + 8 * 36e5) / DAY);
/** new moon (f = 0) or full moon (f = 0.5) number k after January 2000, in ms UTC (Meeus, main terms) */
export function fasaBulan(k: number, f: 0 | 0.5): number {
  k += f; const T = k / 1236.85, M = 2.5534 + 29.1053567 * k, N = 201.5643 + 385.81693528 * k + 0.0107582 * T * T, F = 160.7108 + 390.67050284 * k, O = 124.7746 - 1.56375588 * k, E = 1 - 0.002516 * T;
  let j = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T; const n = f === 0;
  j += (n ? -0.4072 : -0.40614) * sin(N) + (n ? 0.17241 : 0.17302) * E * sin(M) + 0.0161 * sin(2 * N) + 0.0104 * sin(2 * F) + 0.0073 * E * sin(N - M) - 0.00515 * E * sin(N + M) + 0.00208 * E * E * sin(2 * M) - 0.00111 * sin(N - 2 * F) - 0.00057 * sin(N + 2 * F) + 0.00056 * E * sin(2 * N + M) - 0.00042 * sin(3 * N) + 0.00042 * E * sin(M + 2 * F) - 0.00017 * sin(O);
  return ms(j - 69 / 86400);
}
const kNear = (t: number) => Math.round((jd(t) - 2451550.1) / 29.530588861);
/** sun and moon seen from Kuala Lumpur: altitude of the moon at sunset and its distance from the sun, degrees */
function hilal(k: number): { alt: number; el: number } {
  // sunset near Kuala Lumpur on day key k (local), found by iteration on the sun's altitude
  const LAT = 3.1, LON = 101.7, pos = (t: number) => {
    const d = jd(t) - 2451545, T = d / 36525, g = 357.529 + 0.98560028 * d, L = 280.459 + 0.98564736 * d, sl = L + 1.915 * sin(g) + 0.02 * sin(2 * g), e = 23.439 - 0.00000036 * d;
    const Lp = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, Mp = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
    const ml = Lp + 6.289 * sin(Mp) + 1.274 * sin(2 * D - Mp) + 0.658 * sin(2 * D) + 0.214 * sin(2 * Mp) - 0.185 * sin(M) - 0.114 * sin(2 * F) + 0.059 * sin(2 * D - 2 * Mp) + 0.057 * sin(2 * D - M - Mp) + 0.053 * sin(2 * D + Mp) + 0.046 * sin(2 * D - M) - 0.041 * sin(M - Mp) - 0.035 * sin(D) - 0.03 * sin(M + Mp);
    const mb = 5.128 * sin(F) + 0.281 * sin(Mp + F) + 0.278 * sin(Mp - F) + 0.173 * sin(2 * D - F) + 0.055 * sin(2 * D - Mp + F) + 0.046 * sin(2 * D - Mp - F) + 0.033 * sin(2 * D + F);
    const alt = (l: number, b: number) => { const x = cos(b) * cos(l), y = cos(e) * cos(b) * sin(l) - sin(e) * sin(b), z = sin(e) * cos(b) * sin(l) + cos(e) * sin(b), ra = Math.atan2(y, x) / RAD, dec = Math.asin(z) / RAD, H = 280.46061837 + 360.98564736629 * d + LON - ra; return Math.asin(sin(LAT) * sin(dec) + cos(LAT) * cos(dec) * cos(H)) / RAD; };
    return { s: alt(sl, 0), m: alt(ml, mb), el: Math.acos(cos(mb) * cos(ml - sl)) / RAD };
  };
  let a = k * DAY + 10 * 36e5, b = k * DAY + 12.5 * 36e5; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; if (pos(c).s > -0.83) a = c; else b = c; }
  const p = pos(a); return { alt: p.m - 0.95 * cos(p.m), el: p.el }; // minus the moon's parallax
}
/** first day (key) of every Islamic month between two dates */
const awal = new Map<number, number>();
function bulanIslam(n: number): number { // n = months since 1 Muharram 1 H
  const c = awal.get(n); if (c !== undefined) return c; const nm = fasaBulan(n - 17037, 0); // 1 Syawal 1420 followed the new moon of January 2000
  let k = keyMY(nm); for (let i = 0; i < 3; i++, k++) { if (k * DAY + 11.4 * 36e5 < nm) continue; const h = hilal(k); if (h.alt >= 3 && h.el >= 6.4) break; } awal.set(n, k + 1); return k + 1;
}
export const BULAN_H = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jamadilawal', 'Jamadilakhir', 'Rejab', 'Syaaban', 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijah'];
export const BULAN_M = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
export function hijrah(k: number): { h: number; b: number; t: number } { let n = kNear(k * DAY) + 17037 + 1; while (bulanIslam(n) > k) n--; return { h: k - bulanIslam(n) + 1, b: n % 12, t: Math.floor(n / 12) + 1 }; }
const easter = (y: number) => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114; return key(y, Math.floor(q / 31), q % 31 + 1); };
const nth = (y: number, m: number, wd: number, n: number) => { const f = key(y, m, 1), w = (f + 4) % 7; return f + (wd - w + 7) % 7 + (n - 1) * 7; };
const THAIPUSAM: Record<number, [number, number]> = { 2024: [1, 25], 2025: [2, 11], 2026: [2, 1], 2027: [1, 22] }, WESAK: Record<number, [number, number]> = { 2024: [5, 22], 2025: [5, 12], 2026: [5, 31], 2027: [5, 20] };
const bulanAntara = (y: number, a: [number, number], b: [number, number], f: 0 | 0.5) => { const lo = key(y, ...a), hi = key(y, ...b); for (let k = kNear(lo * DAY) - 1; ; k++) { const t = fasaBulan(k, f); if (keyMY(t) >= lo) return keyMY(t) <= hi ? t : lo * DAY; } };
const SEM: NegeriId[] = ['johor', 'melaka', 'n9', 'pahang', 'perak', 'pinang', 'sabah', 'sarawak', 'selangor', 'kl', 'labuan', 'putrajaya'];
const cache = new Map<number, Map<number, Cuti[]>>();
/** every holiday of a year by date key */
export function cutiTahun(y: number): Map<number, Cuti[]> {
  const c = cache.get(y); if (c) return c; const r = new Map<number, Cuti[]>(), add = (k: number, id: string, nama: string, negeri?: NegeriId[], am = true) => { const l = r.get(k) ?? []; l.push({ id, nama, negeri, am }); r.set(k, l); };
  add(key(y, 1, 1), 'tahunbaru', 'Tahun Baharu', SEM); add(key(y, 2, 1), 'wilayah', 'Hari Wilayah Persekutuan', ['kl', 'labuan', 'putrajaya']); add(key(y, 5, 1), 'pekerja', 'Hari Pekerja'); add(nth(y, 6, 1, 1), 'agong', 'Hari Keputeraan YDP Agong');
  add(key(y, 8, 31), 'merdeka', 'Hari Kebangsaan'); add(key(y, 9, 16), 'malaysia', 'Hari Malaysia'); add(nth(y, 10, 6, 2), 'sukan', 'Hari Sukan Negara', undefined, false); add(key(y, 12, 25), 'krismas', 'Hari Krismas'); add(key(y, 12, 24), 'krismas0', 'Malam Krismas', ['sabah']);
  add(key(y, 5, 30), 'kaamatan', 'Pesta Kaamatan', ['sabah', 'labuan']); add(key(y, 5, 31), 'kaamatan', 'Pesta Kaamatan (hari kedua)', ['sabah', 'labuan']); add(key(y, 6, 1), 'gawai', 'Hari Gawai Dayak', ['sarawak']); add(key(y, 6, 2), 'gawai', 'Hari Gawai (hari kedua)', ['sarawak']); add(easter(y) - 2, 'goodfriday', 'Good Friday', ['sabah', 'sarawak']);
  add(key(y, 1, 14), 'raja', 'Hari Keputeraan Yang di-Pertuan Besar', ['n9']); add(key(y, 3, 23), 'raja', 'Hari Keputeraan Sultan Johor', ['johor']); add(key(y, 4, 26), 'raja', 'Hari Keputeraan Sultan Terengganu', ['terengganu']); add(key(y, 7, 17), 'raja', 'Hari Keputeraan Raja Perlis', ['perlis']); add(nth(y, 6, 0, 3), 'raja', 'Hari Keputeraan Sultan Kedah', ['kedah']); add(key(y, 9, 29), 'raja', 'Hari Keputeraan Sultan Kelantan', ['kelantan']); add(key(y, 9, 30), 'raja', 'Hari Keputeraan Sultan Kelantan (hari kedua)', ['kelantan']); add(key(y, 7, 30), 'raja', 'Hari Keputeraan Sultan Pahang', ['pahang']); add(nth(y, 11, 5, 1), 'raja', 'Hari Keputeraan Sultan Perak', ['perak']); add(key(y, 12, 11), 'raja', 'Hari Keputeraan Sultan Selangor', ['selangor']);
  add(key(y, 8, 24), 'raja', 'Hari Jadi TYT Melaka', ['melaka']); add(nth(y, 7, 6, 2), 'raja', 'Hari Jadi TYT Pulau Pinang', ['pinang']); add(nth(y, 10, 6, 1), 'raja', 'Hari Jadi TYT Sabah', ['sabah']); add(nth(y, 10, 6, 2), 'raja', 'Hari Jadi TYT Sarawak', ['sarawak']); add(key(y, 7, 22), 'negeri', 'Hari Sarawak', ['sarawak']); add(key(y, 7, 7), 'negeri', 'Hari Warisan Dunia George Town', ['pinang']); add(key(y, 2, 20), 'negeri', 'Hari Pengisytiharan Tarikh Kemerdekaan', ['melaka']);
  const cny = keyMY(bulanAntara(y, [1, 21], [2, 20], 0)); add(cny - 1, 'tbc0', 'Malam Tahun Baharu Cina', undefined, false); add(cny, 'tbc', 'Tahun Baharu Cina'); add(cny + 1, 'tbc', 'Tahun Baharu Cina (hari kedua)'); add(cny + 14, 'chapgoh', 'Chap Goh Meh', undefined, false);
  const tp = THAIPUSAM[y], ws = WESAK[y], jt = SEM.filter(n => !['melaka', 'pahang', 'sabah', 'sarawak', 'labuan'].includes(n)); add(tp ? key(y, ...tp) : Math.floor(bulanAntara(y, [1, 15], [2, 14], 0.5) / DAY), 'thaipusam', 'Thaipusam', [...jt, 'kedah']); add(ws ? key(y, ...ws) : keyMY(bulanAntara(y, [5, 1], [5, 31], 0.5)), 'wesak', 'Hari Wesak');
  const nm = bulanAntara(y, [10, 17], [11, 16], 0); let dv = keyMY(nm); while (nm - (dv * DAY - 2 * 36e5) < 22 * 36e5) dv--; add(dv, 'deepavali', 'Deepavali', (Object.keys(NEGERI) as NegeriId[]).filter(n => n !== 'sarawak')); add(dv - 1, 'deepavali0', 'Persiapan Deepavali', undefined, false);
  const m0 = kNear(key(y, 1, 1) * DAY) + 17036; for (let n = m0; n < m0 + 17; n++) {
    const k = bulanIslam(n), b = n % 12, p = (d: number, id: string, nama: string, negeri?: NegeriId[], am = true) => { const q = k + d - 1; if (q >= key(y, 1, 1) && q <= key(y, 12, 31)) add(q, id, nama, negeri, am); };
    if (b === 0) p(1, 'muharam', 'Awal Muharam (Maal Hijrah)'); if (b === 2) p(12, 'maulid', 'Maulidur Rasul'); if (b === 6) p(27, 'israk', 'Israk dan Mikraj', ['kedah', 'n9', 'perlis', 'terengganu']);
    if (b === 8) { p(1, 'ramadan1', 'Awal Ramadan', ['johor', 'kedah', 'melaka']); p(17, 'nuzul', 'Nuzul Al-Quran', ['kelantan', 'pahang', 'perak', 'perlis', 'pinang', 'selangor', 'terengganu', 'kl', 'labuan', 'putrajaya']); }
    if (b === 9) { p(0, 'raya0', 'Malam Raya', undefined, false); p(1, 'raya', 'Hari Raya Aidilfitri'); p(2, 'raya', 'Hari Raya Aidilfitri (hari kedua)'); } if (b === 11) { p(9, 'arafah', 'Hari Arafah', ['kelantan', 'terengganu']); p(10, 'haji', 'Hari Raya Aidiladha'); p(11, 'haji', 'Hari Raya Aidiladha (hari kedua)', ['kedah', 'kelantan', 'perlis', 'terengganu']); }
  }
  cache.set(y, r); return r;
}
export interface Tarikh { k: number; y: number; m: number; d: number; wd: number }
export const tarikhKey = (k: number): Tarikh => { const t = new Date(k * DAY); return { k, y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), wd: t.getUTCDay() }; };
/** career day 1 = the first Monday of the start year */
export const mulaKey = (tahun: number) => nth(tahun, 1, 1, 1);
export const tarikh = (day: number, tahun: number): Tarikh => tarikhKey(mulaKey(tahun) + day - 1);
export const teksTarikh = (t: Tarikh) => `${HARI[t.wd]}, ${t.d} ${BULAN_M[t.m - 1]} ${t.y}`;
export const teksHijrah = (k: number) => { const h = hijrah(k); return `${h.h} ${BULAN_H[h.b]} ${h.t}H`; };
export const cutiPada = (k: number, n: NegeriId): Cuti[] => (cutiTahun(tarikhKey(k).y).get(k) ?? []).filter(c => !c.negeri || c.negeri.includes(n));
export const hujungMinggu = (k: number, n: NegeriId) => { const w = (k + 4) % 7; return n === 'kedah' || n === 'kelantan' || n === 'terengganu' ? w === 5 || w === 6 : w === 0 || w === 6; };
/** a school holiday (approximate blocks used by the game) */
export const cutiSekolah = (k: number): string | null => { const t = tarikhKey(k), q = t.m * 100 + t.d; return q >= 1219 || q <= 11 ? 'Cuti akhir persekolahan' : q >= 320 && q <= 328 ? 'Cuti penggal 1' : q >= 522 && q <= 606 ? 'Cuti pertengahan tahun' : q >= 828 && q <= 905 ? 'Cuti penggal 2' : null; };
export type Musim = '' | 'ramadan' | 'raya' | 'tbc' | 'deepavali' | 'krismas' | 'merdeka' | 'gawai' | 'kaamatan';
/** the season that dresses the town: decorations, clothes, music and special scenes */
export function musim(k: number, n: NegeriId): Musim {
  const h = hijrah(k); if (h.b === 8) return 'ramadan'; if (h.b === 9 && h.h <= 21) return 'raya';
  const near = (id: string, a: number, b: number) => { for (let i = -b; i <= a; i++) if ((cutiTahun(tarikhKey(k + i).y).get(k + i) ?? []).some(c => c.id === id)) return true; return false; };
  if (near('tbc', 12, 14)) return 'tbc'; if (near('deepavali', 10, 2)) return 'deepavali'; const t = tarikhKey(k); if (t.m === 12 && t.d >= 12 && t.d <= 27) return 'krismas'; if ((t.m === 8 && t.d >= 14) || (t.m === 9 && t.d <= 16)) return 'merdeka'; if (n === 'sarawak' && ((t.m === 5 && t.d >= 25) || (t.m === 6 && t.d <= 6))) return 'gawai'; if ((n === 'sabah' || n === 'labuan') && t.m === 5 && t.d >= 15) return 'kaamatan'; return '';
}
/** the next days with something on, for the calendar page */
export function akanDatang(k: number, n: NegeriId, len = 70): { k: number; c: Cuti }[] { const r: { k: number; c: Cuti }[] = []; for (let i = 0; i < len; i++) for (const c of cutiPada(k + i, n)) r.push({ k: k + i, c }); return r; }
