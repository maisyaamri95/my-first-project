// Everyday gestures and poses, as joint angles for Soldier.ovr. a/f = right arm, a2/f2 = left arm (negative = forward).
import type { Soldier } from './Soldier';
export type GayaId = 'biasa' | 'duduk' | 'makan' | 'minum' | 'sila' | 'silaMakan' | 'cakap' | 'telefon' | 'taip' | 'sapu' | 'baiki' | 'jongkok' | 'senam' | 'lambai' | 'tepuk' | 'sumazau' | 'ngajat' | 'zapin' | 'salam' | 'cium' | 'angkat' | 'kompang' | 'dram' | 'baring' | 'qiam' | 'tunggang' | 'pandu' | 'dukung' | 'mandi' | 'masak' | 'tunjuk' | 'marah' | 'tahan' | 'cpr' | 'tarik' | 'sorak' | 'tulis' | 'regang' | 'plank' | 'cangkung' | 'tidur' | 'gambar' | 'tumbuk' | 'kayuh' | 'peluk' | 'doa' | 'singa' | 'pam';
type O = NonNullable<Soldier['ovr']>;
const S = Math.sin, up = (x: number) => 0.5 - 0.5 * Math.cos(x), SIT: O = { hip: -1.5, knee: 1.5, foot: 0, y: -0.5, torso: 0.06 }, SILA: O = { hip: -1.82, knee: 2.35, splay: 0.8, foot: 0.4, y: -0.86, torso: 0.1 };
const bite = (t: number) => { const k = Math.max(0, S(t * 1.5)); return k * k; };
const G: Record<Exclude<GayaId, 'biasa'>, (t: number) => O> = {
  duduk: t => ({ ...SIT, a: -0.42, f: -0.85, za: 0.1, a2: -0.42 + S(t * 0.7) * 0.02, f2: -0.85 }),
  makan: t => { const k = bite(t); return { ...SIT, torso: 0.12 + k * 0.05, a: -0.62 - k * 0.5, f: -1.05 - k * 1.05, za: 0.12 - k * 0.2, a2: -0.62, f2: -1.0, za2: 0.1, head: 0.12 - k * 0.1 }; },
  minum: t => { const k = bite(t * 0.7); return { ...SIT, a: -0.7 - k * 0.55, f: -1.1 - k * 1.15, za: 0.1 - k * 0.2, a2: -0.5, f2: -0.9, za2: 0.1, head: -k * 0.22 }; },
  sila: t => ({ ...SILA, a: -0.45, f: -0.7, za: 0.3 + S(t * 0.8) * 0.01 }),
  silaMakan: t => { const k = bite(t); return { ...SILA, torso: 0.2 + k * 0.05, a: -0.75 - k * 0.45, f: -0.9 - k * 1.2, za: 0.15 - k * 0.2, a2: -0.5, f2: -0.7, za2: 0.3, head: 0.1 }; },
  cakap: t => ({ a: -0.35 - up(t * 2.1) * 0.4, f: -1.05 - S(t * 2.7) * 0.35, za: 0.16 + S(t * 1.3) * 0.1, a2: -0.15 - up(t * 1.3 + 2) * 0.25, f2: -0.5 - up(t * 1.7) * 0.5, za2: 0.12, head: S(t * 1.9) * 0.05 }),
  telefon: t => ({ a: -0.95, f: -2.35, za: 0.42, a2: 0.05, f2: -0.2, za2: 0.1, head: 0.04 + S(t) * 0.03 }),
  taip: t => ({ a: -0.62, f: -1.45 + S(t * 9) * 0.02, za: -0.06, a2: -0.62, f2: -1.45, za2: -0.06, head: 0.38 }),
  sapu: t => ({ torso: 0.22, a: -0.75 + S(t * 2.4) * 0.22, f: -0.7, za: -0.1 + S(t * 2.4) * 0.25, a2: -0.95 + S(t * 2.4) * 0.22, f2: -0.6, za2: -0.1 - S(t * 2.4) * 0.25, hip: -0.1, knee: 0.18 }),
  baiki: t => ({ hip: -1.95, knee: 2.3, foot: 0.05, splay: 0.25, y: -0.56, torso: 0.5, a: -1.2 + S(t * 3.1) * 0.12, f: -0.65 + S(t * 3.1) * 0.25, za: 0.05, a2: -1.1, f2: -0.7, za2: 0.12, head: 0.15 }),
  jongkok: () => ({ hip: -2.0, knee: 2.4, foot: 0.1, splay: 0.25, y: -0.6, torso: 0.35, a: -0.9, f: -0.6, za: 0.1 }),
  senam: t => { const k = up(t * 6); return { a: 0, za: 0.2 + k * 2.6, f: 0, hip: 0, knee: k * 0.12, splay: k * 0.35, torso: 0, y: k * 0.05 }; },
  lambai: t => ({ a: -2.5, f: -0.6 + S(t * 7) * 0.35, za: 0.35, a2: 0.05, f2: -0.2, za2: 0.1 }),
  tepuk: t => { const k = up(t * 9); return { a: -1.0, f: -1.15, za: -0.22 + k * 0.3, a2: -1.0, f2: -1.15, za2: -0.22 + k * 0.3 }; },
  sumazau: t => { const w = S(t * 2.2); return { a: 0, za: 1.32 + w * 0.24, f: 0, a2: 0, za2: 1.32 + w * 0.24, f2: 0, hip: -up(t * 4.4) * 0.12, knee: up(t * 4.4) * 0.28, torso: 0, bend: S(t * 1.1) * 0.05, y: -up(t * 4.4) * 0.03 }; },
  ngajat: t => { const w = S(t * 1.5); return { a: -0.9 + w * 0.5, za: 0.9 + S(t * 1.5 + 1) * 0.3, f: -0.7 - w * 0.4, a2: -0.9 - w * 0.5, za2: 0.9 - S(t * 1.5 + 1) * 0.3, f2: -0.7 + w * 0.4, hip: -0.32 - up(t * 3) * 0.12, knee: 0.62 + up(t * 3) * 0.2, y: -0.09 - up(t * 3) * 0.04, torso: 0.1, bend: w * 0.14 }; },
  zapin: t => ({ a: -0.55 + S(t * 4) * 0.5, f: -1.2, za: 0.1, a2: -0.55 - S(t * 4) * 0.5, f2: -1.2, za2: 0.1, hip: -up(t * 8) * 0.25, knee: up(t * 8) * 0.5, torso: 0.05, y: -0.02 }),
  salam: t => ({ a: -0.95 + S(t * 6) * 0.05, f: -0.55, za: -0.05, a2: 0.05, f2: -0.15, za2: 0.08, torso: 0.1 }),
  cium: () => ({ a: -1.15, f: -0.9, za: -0.1, a2: -1.1, f2: -0.9, za2: -0.1, torso: 0.75, head: 0.3, hip: -0.1, knee: 0.15 }),
  angkat: () => ({ a: -0.72, f: -0.95, za: 0.05, a2: -0.72, f2: -0.95, za2: 0.05, torso: -0.04 }),
  kompang: t => { const k = Math.max(0, S(t * 9)) ** 3; return { a: -0.95, f: -1.5 + k * 0.5, za: 0.25 - k * 0.3, a2: -1.05, f2: -1.6, za2: 0.05 }; },
  dram: t => ({ a: -1.0 + Math.max(0, S(t * 10)) * 0.55, f: -0.9, za: 0.1, a2: -1.0 + Math.max(0, S(t * 10 + Math.PI)) * 0.55, f2: -0.9, za2: 0.1, torso: 0.12, hip: -0.15, knee: 0.3, y: -0.03 }),
  baring: t => ({ pitch: -Math.PI / 2, y: 0.16, a: 0.05, f: -0.12, za: 0.2, hip: 0, knee: 0.04 + up(t) * 0.01, torso: 0, foot: 0.3 }),
  tidur: t => ({ pitch: -Math.PI / 2, y: 0.74, a: -0.3, f: -1.5, za: 0.05, hip: -0.05, knee: 0.1, torso: S(t * 1.2) * 0.008, foot: 0.3 }),
  qiam: () => ({ a: -0.38, f: -1.72, za: -0.25, a2: -0.38, f2: -1.72, za2: -0.25, head: 0.3 }),
  doa: () => ({ a: -0.72, f: -1.7, za: -0.08, a2: -0.72, f2: -1.7, za2: -0.08, head: 0.18 }),
  tunggang: () => ({ hip: -1.28, knee: 1.5, foot: -0.1, splay: 0.3, y: -0.17, torso: 0.14, a: -1.12, f: -0.3, za: 0.2, a2: -1.12, f2: -0.3, za2: 0.2 }),
  pandu: () => ({ ...SIT, y: -0.62, a: -1.05, f: -0.55, za: 0.05 }),
  dukung: t => ({ a: -0.55, f: -1.65, za: -0.05 + S(t * 1.5) * 0.02, a2: -0.6, f2: -1.6, za2: -0.05, torso: S(t * 1.5) * 0.02 }),
  mandi: t => ({ a: -2.6 + S(t * 5) * 0.15, f: -1.7, za: -0.05, a2: -2.6 - S(t * 5) * 0.15, f2: -1.7, za2: -0.05, head: 0.15 }),
  masak: t => ({ a: -0.82 + S(t * 4) * 0.1, f: -0.95 + Math.cos(t * 4) * 0.12, za: 0.02, a2: -0.6, f2: -1.0, za2: 0.1, head: 0.25 }),
  tunjuk: () => ({ a: -1.42, f: -0.08, za: 0.12, a2: 0.05, f2: -0.2, za2: 0.1 }),
  marah: t => ({ a: -1.15 + S(t * 6) * 0.2, f: -0.6 + S(t * 6 + 1) * 0.3, za: 0.15, a2: -0.55 + S(t * 4) * 0.2, f2: -0.9, za2: 0.3, torso: 0.12, head: -0.05 }),
  tahan: t => ({ a: -1.3, f: -0.35, za: 0.12 + S(t * 2) * 0.03, a2: -1.3, f2: -0.35, za2: 0.12, torso: 0.02 }),
  cpr: t => ({ hip: -1.75, knee: 2.5, foot: 0.5, y: -0.6, torso: 0.72 + up(t * 11) * 0.1, a: -1.55 + up(t * 11) * 0.08, f: 0, za: -0.2 }),
  tarik: t => ({ a: -1.3, f: -0.35 - up(t * 3) * 0.6, za: 0, torso: -0.22 - up(t * 3) * 0.12, hip: -0.45, knee: 0.55, y: -0.09 }),
  sorak: t => ({ a: -2.7 + S(t * 8) * 0.15, f: -0.3, za: 0.25, y: up(t * 8) * 0.06, knee: up(t * 8) * 0.12, hip: 0 }),
  tulis: t => ({ ...SIT, a: -0.7, f: -1.0 + S(t * 7) * 0.05, za: 0.02, a2: -0.6, f2: -1.1, head: 0.3, torso: 0.18 }),
  regang: t => { const p = Math.floor(t / 4) % 3, k = up(t * Math.PI / 2); return p === 0 ? { a: -3.0, za: 0.1, f: 0, torso: 0, bend: S(t * 1.57) * 0.35 } : p === 1 ? { torso: 0.3 + k * 0.85, a: -1.2 - k * 0.4, f: 0, hip: 0, knee: 0.05 } : { a: -1.4, f: -1.5, za: -0.5, a2: -1.4, f2: 0, za2: -0.6, torso: 0 }; },
  plank: () => ({ pitch: 1.36, y: 0.16, a: -1.55, f: -1.5, za: 0.05, hip: 0, knee: 0, foot: -1.1, torso: 0, head: -0.3 }),
  cangkung: t => { const k = up(t * 3); return { hip: -1.7 * k, knee: 2.0 * k, foot: -0.3 * k, y: -0.42 * k, torso: 0.4 * k, a: -1.4 * k, f: -0.1, splay: 0.15 }; },
  gambar: () => ({ a: -1.35, f: -0.55, za: 0, a2: -1.2, f2: -0.75, za2: 0 }),
  tumbuk: t => { const k = Math.max(0, S(t * 7)) ** 4, j = Math.max(0, S(t * 7 + Math.PI)) ** 4; return { a: -0.95 - k * 0.55, f: -2.1 + k * 2.0, za: 0.05, a2: -0.95 - j * 0.55, f2: -2.1 + j * 2.0, za2: 0.05, hip: -0.2, knee: 0.35, y: -0.05, torso: 0.12 }; },
  kayuh: t => ({ ...SIT, y: -0.6, torso: 0.15 + S(t * 3) * 0.25, a: -1.1 + S(t * 3) * 0.35, f: -0.5 + S(t * 3 + 1) * 0.35, za: 0.1 }),
  peluk: () => ({ a: -1.25, f: -1.0, za: -0.15, a2: -1.15, f2: -1.1, za2: -0.15, torso: 0.1, head: 0.12 }),
  singa: t => ({ a: -1.9 + S(t * 5) * 0.12, f: -0.9, za: 0.1, hip: -0.45, knee: 0.8, y: -0.13 + up(t * 5) * 0.06, torso: 0.1 }),
  pam: t => ({ a: -1.0 - up(t * 5) * 0.4, f: -0.6, za: 0, torso: 0.25 + up(t * 5) * 0.2, hip: -0.15, knee: 0.3 }),
};
export const GAYA = Object.keys(G) as GayaId[];
export function gaya(s: Soldier, id: GayaId, t: number): void { s.ovr = id === 'biasa' ? null : { ...G[id](t), halus: true }; }
export const dudukLantai = (id: GayaId) => id === 'sila' || id === 'silaMakan';
