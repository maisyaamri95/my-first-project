// Named sound effects, built from tones, noise hits and thumps. Each call varies a little so repeats never sound identical.
import type { Sfx } from './Sfx';
const R = (a: number, b: number) => a + Math.random() * (b - a);
type F = (s: Sfx, v: number) => void;
const cincang = (s: Sfx, n: number, gap: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) f(i * gap); };
export const KESAN: Record<string, F> = {
  // ui
  klik: (s, v) => { s.hit(0.02, 2600, 1.4, 0.16 * v); s.tone(620, 0.04, 'sine', 0.07 * v); },
  buka: (s, v) => { s.tone(520, 0.07, 'sine', 0.08 * v); s.tone(780, 0.1, 'sine', 0.07 * v, 0.05); },
  jumpa: (s, v) => { s.tone(988, 0.1, 'triangle', 0.13 * v); s.tone(1319, 0.2, 'triangle', 0.12 * v, 0.08); },
  pencapaian: (s, v) => { [784, 988, 1175, 1568].forEach((f, i) => s.tone(f, 0.32, 'triangle', 0.13 * v, i * 0.09)); s.hit(0.7, 7000, 0.5, 0.05 * v, 0.27, 'highpass'); },
  // handling
  ambil: (s, v) => { s.hit(0.07, R(800, 1100), 0.9, 0.22 * v); s.hit(0.04, 2600, 1.2, 0.08 * v, 0.03); },
  letak: (s, v) => { s.thump(R(100, 130), 0.12, 0.35 * v); s.hit(0.06, 900, 1, 0.2 * v); },
  kotak: (s, v) => { s.thump(82, 0.18, 0.5 * v); s.hit(0.11, 480, 0.9, 0.35 * v); s.hit(0.05, 1900, 1, 0.1 * v, 0.02); },
  kertas: (s, v) => cincang(s, 4, 0.045, a => s.hit(R(0.03, 0.08), R(2600, 5200), 0.8, 0.11 * v, a)),
  tulis: (s, v) => cincang(s, 5, 0.085, a => s.hit(0.05, R(3600, 5000), 2.4, 0.07 * v, a + R(0, 0.02))),
  taip: (s, v) => cincang(s, 6, 0.1, a => { s.hit(0.012, R(2400, 3600), 2, 0.2 * v, a + R(0, 0.05)); s.thump(R(170, 230), 0.03, 0.08 * v, a); }),
  kain: (s, v) => { s.hit(0.22, 1500, 0.4, 0.13 * v, 0, 'bandpass', false, 0.06); s.hit(0.18, 2600, 0.5, 0.08 * v, 0.16, 'bandpass', false, 0.05); },
  zip: (s, v) => cincang(s, 16, 0.018, a => s.hit(0.012, 2200 + a * 5200, 5, 0.12 * v, a)),
  gesper: (s, v) => { s.hit(0.018, 3900, 4, 0.3 * v); s.hit(0.022, 2700, 5, 0.22 * v, 0.06); },
  sapu: (s, v) => { s.hit(0.24, 3300, 0.6, 0.13 * v, 0, 'bandpass', false, 0.08); s.hit(0.2, 2500, 0.6, 0.09 * v, 0.3, 'bandpass', false, 0.06); },
  cuci: (s, v) => { s.hit(0.24, 1500, 0.7, 0.16 * v, 0, 'bandpass', false, 0.05); s.hit(0.09, 700, 1, 0.12 * v, 0.17); },
  geseran: (s, v) => s.hit(0.3, 2100, 0.8, 0.14 * v, 0, 'bandpass', false, 0.09),
  // metal and workshop
  besi: (s, v) => { for (const f of [811, 1377, 2210, 3390]) s.tone(f * R(0.97, 1.03), R(0.2, 0.5), 'sine', 0.06 * v); s.hit(0.02, 3300, 1, 0.3 * v); },
  spana: (s, v) => cincang(s, 5, 0.052, a => { s.hit(0.014, R(2800, 3400), 5, 0.27 * v, a); s.tone(R(1700, 1900), 0.03, 'square', 0.018 * v, a); }),
  tukul: (s, v) => { s.thump(190, 0.09, 0.4 * v); s.hit(0.03, 2900, 1, 0.45 * v); s.tone(1480, 0.18, 'sine', 0.06 * v); },
  bip: (s, v) => s.tone(1240, 0.08, 'square', 0.06 * v),
  rantai: (s, v) => cincang(s, 9, 0.05, a => s.hit(0.03, R(2300, 5200), 6, 0.15 * v, a + R(0, 0.02))),
  pemampat: (s, v) => { s.hit(0.9, 1900, 0.5, 0.13 * v, 0, 'bandpass', false, 0.02); s.thump(60, 0.5, 0.15 * v); },
  gris: (s, v) => { s.hit(0.13, 500, 2, 0.22 * v, 0, 'bandpass', false, 0.04); s.tone(180, 0.1, 'sine', 0.05 * v, 0.02, 90); },
  bunga_api_kimpal: (s, v) => cincang(s, 14, 0.035, a => s.hit(0.03, R(3000, 7500), 1.2, R(0.05, 0.22) * v, a)),
  kunci: (s, v) => { cincang(s, 3, 0.07, a => s.hit(0.02, R(4200, 6200), 7, 0.14 * v, a)); s.hit(0.03, 1500, 2, 0.24 * v, 0.24); },
  pam: (s, v) => { s.tone(120, 0.5, 'triangle', 0.09 * v); s.hit(0.5, 620, 0.8, 0.08 * v, 0, 'bandpass', false, 0.06); s.tone(880, 0.04, 'square', 0.03 * v, 0.45); },
  // water, kitchen
  pancut: (s, v) => { s.hit(0.5, 1500, 0.35, 0.3 * v, 0, 'bandpass', false, 0.06); s.hit(0.5, 4200, 0.4, 0.12 * v, 0, 'highpass', false, 0.06); },
  siram: (s, v) => { s.hit(0.5, 1300, 0.5, 0.2 * v, 0, 'bandpass', false, 0.08); cincang(s, 6, 0.09, a => s.tone(R(500, 900), 0.05, 'sine', 0.03 * v, a, 300)); },
  tuang: (s, v) => cincang(s, 9, 0.07, a => { s.tone(R(480, 760) + a * 420, 0.07, 'sine', 0.05 * v, a, 220); s.hit(0.05, 1700, 1, 0.05 * v, a); }),
  minum: (s, v) => cincang(s, 3, 0.36, a => { s.hit(0.09, 640, 3, 0.16 * v, a, 'bandpass', false, 0.03); s.tone(230, 0.08, 'sine', 0.07 * v, a + 0.08, -70); }),
  makan: (s, v) => cincang(s, 3, 0.3, a => { s.hit(0.05, R(900, 1500), 1.4, 0.12 * v, a); s.hit(0.04, R(2100, 3000), 1.6, 0.05 * v, a + 0.09); }),
  goreng: (s, v) => { s.hit(0.9, 4700, 0.4, 0.17 * v, 0, 'highpass', false, 0.04); cincang(s, 8, 0.1, a => s.hit(0.015, R(2600, 7000), 3, R(0.08, 0.2) * v, a)); },
  kacau: (s, v) => { s.hit(0.07, 1250, 3, 0.12 * v); s.tone(R(1050, 1250), 0.12, 'sine', 0.05 * v); s.hit(0.13, 800, 1, 0.08 * v, 0.09); },
  potong: (s, v) => { s.hit(0.03, 1700, 1.2, 0.3 * v); s.thump(210, 0.05, 0.22 * v); },
  pinggan: (s, v) => { for (const f of [2350, 3480, 5100]) s.tone(f * R(0.94, 1.06), R(0.06, 0.16), 'sine', 0.05 * v, R(0, 0.03)); s.hit(0.014, 4300, 2, 0.16 * v); },
  tarik: (s, v) => { s.hit(0.5, 1000, 0.7, 0.14 * v, 0, 'bandpass', false, 0.1); s.tone(420, 0.45, 'sine', 0.03 * v, 0, 260); },
  percik: (s, v) => { s.hit(0.3, 950, 0.7, 0.4 * v, 0, 'lowpass'); s.hit(0.24, 2900, 0.8, 0.16 * v, 0.04); cincang(s, 4, 0.07, a => s.tone(R(700, 1300), 0.04, 'sine', 0.035 * v, a + 0.1, 380)); },
  dayung: (s, v) => { s.hit(0.42, 760, 0.7, 0.28 * v, 0, 'bandpass', false, 0.1); cincang(s, 3, 0.09, a => s.tone(R(600, 1000), 0.05, 'sine', 0.03 * v, a + 0.3, 260)); },
  titis: (s, v) => s.tone(R(900, 1500), 0.07, 'sine', 0.12 * v, 0, 500),
  // sport and body
  tepuk: (s, v) => cincang(s, 22, 0.055, a => s.hit(0.022, R(1000, 2300), 1, R(0.05, 0.16) * v, a + R(0, 0.05))),
  tepuk1: (s, v) => s.hit(0.03, R(1200, 1700), 1, 0.4 * v),
  bola: (s, v) => { s.thump(R(120, 145), 0.13, 0.7 * v); s.hit(0.045, 1300, 0.8, 0.35 * v); },
  lantun: (s, v) => { s.thump(R(95, 110), 0.16, 0.6 * v); s.tone(330, 0.09, 'sine', 0.05 * v); },
  jaring: (s, v) => s.hit(0.2, 2300, 0.8, 0.22 * v, 0, 'bandpass', false, 0.02),
  raket: (s, v) => { s.hit(0.028, 2700, 2.2, 0.5 * v); s.tone(910, 0.05, 'triangle', 0.09 * v); s.hit(0.12, 1500, 0.5, 0.07 * v, 0, 'bandpass', false, 0.05); },
  takraw: (s, v) => { s.thump(230, 0.07, 0.45 * v); s.hit(0.035, 1900, 1.4, 0.32 * v); },
  gim: (s, v) => { s.hit(0.05, 2300, 4, 0.26 * v); s.tone(690, 0.22, 'sine', 0.045 * v); s.thump(78, 0.14, 0.4 * v); },
  tumbuk: (s, v) => { s.thump(88, 0.18, 0.8 * v); s.hit(0.06, 760, 0.8, 0.42 * v); s.hit(0.13, 1900, 0.5, 0.05 * v, 0, 'bandpass', false, 0.03); },
  nafas: (s, v) => { s.hit(0.35, 1500, 0.8, 0.07 * v, 0, 'bandpass', false, 0.12); s.hit(0.45, 850, 0.8, 0.09 * v, 0.5, 'bandpass', false, 0.12); },
  gelak: (s, v) => cincang(s, 4, 0.13, a => { const f = R(190, 260); s.tone(f, 0.1, 'sawtooth', 0.022 * v, a, -40); s.hit(0.08, 900, 2.5, 0.06 * v, a); }),
  sorak: s => s.cheer(),
  orang_batuk: (s, v) => { s.hit(0.13, 560, 1.3, 0.3 * v); s.hit(0.17, 480, 1.2, 0.26 * v, 0.26); },
  jatuh: (s, v) => { s.thump(62, 0.3, 0.7 * v); s.hit(0.26, 480, 0.8, 0.45 * v); s.hit(0.35, 2400, 0.6, 0.12 * v, 0.06); },
  // military and festive
  tembak: s => s.shot(),
  meriam: (s, v) => { s.thump(46, 0.9, 1.1 * v, 0, true); s.hit(0.08, 2700, 0.4, 1.0 * v, 0, 'highpass'); s.hit(1.7, 210, 0.5, 1.0 * v, 0.01, 'lowpass', true); s.hit(2.4, 420, 0.4, 0.3 * v, 0.32, 'lowpass', true, 0.1); },
  letupan: (s, v) => { s.thump(40, 1.1, 1 * v, 0, true); s.hit(1.4, 320, 0.4, 0.9 * v, 0, 'lowpass', true); s.hit(0.9, 1500, 0.4, 0.26 * v, 0.05, 'bandpass', true); },
  grenad_jauh: (s, v) => { s.thump(58, 0.6, 0.7 * v, 0, true); s.hit(1, 380, 0.5, 0.5 * v, 0, 'lowpass', true); },
  selak: (s, v) => { s.hit(0.028, 2900, 2, 0.45 * v); s.hit(0.04, 1500, 2.2, 0.34 * v, 0.11); s.thump(180, 0.05, 0.2 * v, 0.11); },
  peluit: s => s.whistle(),
  peluit_panjang: s => s.whistle(true),
  siren: s => s.siren(),
  hon: s => s.horn(),
  hon_motor: (s, v) => { s.tone(470, 0.24, 'square', 0.07 * v); s.tone(590, 0.24, 'square', 0.05 * v); },
  kompang: (s, v) => cincang(s, 1, 0, () => { s.tone(235, 0.2, 'sine', 0.42 * v, 0, -85); s.hit(0.05, 720, 1.2, 0.24 * v); }),
  kompang2: (s, v) => { s.hit(0.06, 2700, 1.1, 0.42 * v); s.tone(410, 0.07, 'triangle', 0.13 * v); },
  gong: (s, v) => { for (const [f, d, k] of [[98, 3, 0.4], [197, 2.2, 0.2], [271, 1.5, 0.11], [402, 0.9, 0.06]]) s.tone(f, d, 'sine', k * v); s.hit(0.09, 320, 1, 0.22 * v); },
  gong_kecil: (s, v) => { const f = [523, 587, 659, 784, 880][Math.floor(Math.random() * 5)]; s.tone(f, 0.75, 'sine', 0.2 * v); s.tone(f * 2.74, 0.35, 'sine', 0.06 * v); s.hit(0.02, 2300, 2, 0.13 * v); },
  dram: (s, v) => { s.tone(96, 0.45, 'sine', 0.6 * v, 0, -46); s.hit(0.1, 240, 0.7, 0.32 * v, 0, 'lowpass'); },
  tabla: (s, v) => { s.tone(R(300, 350), 0.18, 'sine', 0.26 * v, 0, -30); s.hit(0.03, 1500, 2, 0.13 * v); },
  loceng: (s, v) => { for (const [f, k] of [[1046, 0.18], [2630, 0.07], [4180, 0.03]]) s.tone(f, 1.5, 'sine', k * v); },
  loceng_sekolah: (s, v) => cincang(s, 14, 0.07, a => { s.tone(1860, 0.08, 'sine', 0.09 * v, a); s.tone(2790, 0.06, 'sine', 0.05 * v, a); }),
  mercun: (s, v) => cincang(s, 13, 0.07, a => { s.hit(0.035, R(1900, 4300), 0.6, R(0.2, 0.5) * v, a + R(0, 0.05), 'bandpass', true); s.thump(R(120, 190), 0.05, 0.2 * v, a); }),
  bunga_api: (s, v) => { s.tone(500, 0.7, 'sine', 0.05 * v, 0, 900); s.thump(66, 0.5, 0.6 * v, 0.7, true); s.hit(0.8, 900, 0.4, 0.34 * v, 0.7, 'bandpass', true); cincang(s, 16, 0.045, a => s.hit(0.025, R(3500, 8000), 1.5, R(0.02, 0.1) * v, 1 + a)); },
  api: (s, v) => cincang(s, 6, 0.09, a => s.hit(0.03, R(900, 3800), 1.6, R(0.05, 0.2) * v, a)),
  // machines, phones
  kamera: (s, v) => { s.hit(0.018, 3400, 2, 0.4 * v); s.hit(0.026, 2100, 2, 0.28 * v, 0.07); },
  telefon: (s, v) => cincang(s, 2, 0.5, a => { for (let i = 0; i < 6; i++) s.tone(i % 2 ? 1175 : 1397, 0.05, 'triangle', 0.12 * v, a + i * 0.055); }),
  mesej: (s, v) => { s.tone(1175, 0.1, 'sine', 0.14 * v); s.tone(1568, 0.16, 'sine', 0.12 * v, 0.1); },
  monitor: (s, v) => s.tone(988, 0.09, 'sine', 0.1 * v),
  defib: (s, v) => { s.tone(300, 1, 'sine', 0.07 * v, 0, 1500); s.thump(74, 0.24, 0.8 * v, 1.15); s.hit(0.05, 1900, 1, 0.4 * v, 1.15); },
  radio: s => s.radio(),
  pintu: s => s.door(),
  ketuk_pintu: (s, v) => cincang(s, 3, 0.2, a => { s.thump(200, 0.07, 0.42 * v, a); s.hit(0.03, 1000, 1.6, 0.24 * v, a); }),
  lif: (s, v) => { s.tone(880, 0.35, 'sine', 0.12 * v); s.tone(698, 0.5, 'sine', 0.12 * v, 0.28); },
  lampu: (s, v) => { s.hit(0.012, 3200, 2, 0.4 * v); s.tone(120, 0.18, 'square', 0.012 * v, 0.02); },
  duit: s => s.cash(),
  roda: (s, v) => { s.hit(0.7, 700, 1, 0.1 * v, 0, 'bandpass', false, 0.2); cincang(s, 6, 0.1, a => s.hit(0.02, 2900, 5, 0.07 * v, a)); },
  tali: (s, v) => { s.hit(0.24, 1000, 1.4, 0.15 * v, 0, 'bandpass', false, 0.07); s.tone(150, 0.17, 'sawtooth', 0.02 * v, 0.03, 40); },
  gergaji: (s, v) => cincang(s, 2, 0.24, a => s.hit(0.18, a ? 2600 : 1900, 1.2, 0.2 * v, a, 'bandpass', false, 0.05)),
  cangkul: (s, v) => { s.thump(105, 0.12, 0.42 * v); s.hit(0.14, 1600, 0.7, 0.23 * v, 0.01); s.hit(0.22, 3300, 0.8, 0.06 * v, 0.12); },
  runtuh: (s, v) => { s.hit(1.3, 260, 0.5, 0.6 * v, 0, 'lowpass', false, 0.1); cincang(s, 9, 0.1, a => s.hit(0.07, R(700, 2300), 1, R(0.08, 0.24) * v, a)); },
  jet: (s, v) => { s.hit(2.6, 820, 0.4, 0.3 * v, 0, 'bandpass', true, 1.1); s.hit(2.8, 190, 0.5, 0.32 * v, 0.2, 'lowpass', true, 1.2); },
  // nature
  burung: (s, v) => { const f = R(2100, 4200), j = Math.floor(R(0, 4)); if (j === 0) cincang(s, 4, 0.11, a => s.tone(f, 0.08, 'sine', 0.045 * v, a, R(-600, 800))); else if (j === 1) { s.tone(f, 0.2, 'sine', 0.045 * v, 0, 500); s.tone(f * 0.8, 0.26, 'sine', 0.04 * v, 0.24, -300); } else if (j === 2) cincang(s, 7, 0.06, a => s.tone(f * (1 + (a * 10 % 2) * 0.12), 0.045, 'sine', 0.035 * v, a)); else { s.tone(f * 0.7, 0.13, 'sine', 0.045 * v, 0, 700); s.tone(f, 0.1, 'sine', 0.045 * v, 0.17, -400); s.tone(f * 0.85, 0.2, 'sine', 0.045 * v, 0.3, 300); } },
  tekukur: (s, v) => { s.tone(640, 0.2, 'sine', 0.05 * v, 0, -60); s.tone(700, 0.14, 'sine', 0.05 * v, 0.28); s.tone(610, 0.34, 'sine', 0.06 * v, 0.46, -80); },
  koel: (s, v) => cincang(s, 5, 0.75, a => { const f = 820 + a * 60; s.tone(f, 0.16, 'sine', (0.03 + a * 0.01) * v, a, 120); s.tone(f * 1.32, 0.3, 'sine', (0.035 + a * 0.012) * v, a + 0.18, 260); }),
  enggang: (s, v) => cincang(s, 7, 0.42, a => { s.tone(520, 0.2, 'sawtooth', 0.02 * v, a, -120); s.hit(0.16, 900, 3, 0.05 * v, a); }),
  siamang: (s, v) => cincang(s, 6, 0.36, a => s.tone(560 + a * 90, 0.3, 'sine', 0.045 * v, a, 420)),
  ranting: (s, v) => { s.hit(0.03, 1700, 1.2, 0.2 * v); s.hit(0.2, 3600, 0.7, 0.06 * v, 0.04); },
  katak: (s, v) => cincang(s, 3, 0.3, a => { for (let i = 0; i < 5; i++) s.tone(R(330, 360), 0.025, 'sawtooth', 0.04 * v, a + i * 0.032); }),
  cengkerik: (s, v) => cincang(s, 3, 0.17, a => { for (let i = 0; i < 4; i++) s.tone(4350, 0.018, 'sine', 0.05 * v, a + i * 0.026); }),
  cicak: (s, v) => cincang(s, 5, 0.13, a => { s.hit(0.02, 2500, 5, 0.2 * v, a); s.tone(1900, 0.03, 'sine', 0.05 * v, a, -500); }),
  ayam: (s, v) => { s.tone(620, 0.15, 'sawtooth', 0.03 * v, 0, 260); s.tone(900, 0.13, 'sawtooth', 0.035 * v, 0.18); s.tone(980, 0.55, 'sawtooth', 0.04 * v, 0.33, -420); },
  camar: (s, v) => cincang(s, 3, 0.3, a => s.tone(1500, 0.22, 'sawtooth', 0.022 * v, a, -560)),
  gajah: (s, v) => { s.tone(310, 1, 'sawtooth', 0.09 * v, 0, 420); s.tone(470, 0.9, 'square', 0.03 * v, 0.05, 300); s.hit(1, 1300, 1.2, 0.13 * v, 0, 'bandpass', true, 0.1); },
  retak: (s, v) => cincang(s, 4, 0.05, a => s.hit(0.025, R(1300, 4300), 1.5, R(0.12, 0.4) * v, a)),
  // far away
  jauh_motor: (s, v) => { s.tone(95, 2.2, 'sawtooth', 0.022 * v, 0, 46); s.hit(2.2, 420, 0.7, 0.07 * v, 0, 'bandpass', false, 0.9); },
  jauh_trak: (s, v) => { s.tone(52, 2.8, 'sawtooth', 0.03 * v, 0, 16); s.hit(2.6, 210, 0.7, 0.13 * v, 0, 'lowpass', false, 1); },
  lalu: (s, v) => { s.hit(1.3, 680, 0.5, 0.2 * v, 0, 'bandpass', false, 0.6); s.hit(1.2, 210, 0.6, 0.24 * v, 0.1, 'lowpass', false, 0.6); },
  jauh_hon: (s, v) => { s.tone(415, 0.32, 'square', 0.018 * v); s.tone(523, 0.32, 'square', 0.014 * v); },
  jauh_kawad: (s, v) => cincang(s, 6, 0.52, a => { for (let i = 0; i < 4; i++) s.hit(0.05, R(700, 1300), 1, 0.035 * v, a + R(0, 0.05), 'bandpass', true); }),
  jauh_pintu: (s, v) => { s.thump(88, 0.2, 0.3 * v, 0, true); s.hit(0.1, 380, 1, 0.18 * v, 0, 'lowpass', true); },
  jauh_siren: (s, v) => cincang(s, 3, 0.9, a => s.tone(620, 0.85, 'sine', 0.026 * v, a, 240)),
  jauh_jet: (s, v) => s.hit(4, 310, 0.5, 0.2 * v, 0, 'lowpass', true, 1.6),
  telefon_jauh: (s, v) => cincang(s, 2, 0.6, a => s.tone(1250, 0.35, 'triangle', 0.05 * v, a)),
};
/** repeating engine sound per vehicle, made once: each cylinder firing is a short dull bang */
export type JenisEnjin = 'kapcai' | 'skuter' | 'kereta' | 'trak' | 'kebal' | 'bot' | 'heli' | 'kapal';
const EN: Record<JenisEnjin, { api: number; res: number; pendek: number; bising: number; kasar: number; v: number; potong: number }> = {
  kapcai: { api: 26, res: 210, pendek: 0.011, bising: 0.55, kasar: 0.2, v: 0.4, potong: 3400 }, skuter: { api: 30, res: 165, pendek: 0.013, bising: 0.42, kasar: 0.12, v: 0.36, potong: 2400 }, kereta: { api: 58, res: 95, pendek: 0.012, bising: 0.22, kasar: 0.06, v: 0.34, potong: 1300 },
  trak: { api: 40, res: 62, pendek: 0.02, bising: 0.5, kasar: 0.22, v: 0.55, potong: 1100 }, kebal: { api: 46, res: 44, pendek: 0.024, bising: 0.65, kasar: 0.26, v: 0.7, potong: 1000 }, bot: { api: 44, res: 130, pendek: 0.013, bising: 0.5, kasar: 0.15, v: 0.45, potong: 1900 }, heli: { api: 11, res: 38, pendek: 0.05, bising: 0.8, kasar: 0.03, v: 0.9, potong: 900 }, kapal: { api: 16, res: 40, pendek: 0.04, bising: 0.4, kasar: 0.1, v: 0.5, potong: 500 },
};
export class Enjin {
  private n: AudioBufferSourceNode; private f: BiquadFilterNode; readonly g: GainNode; readonly def: typeof EN[JenisEnjin]; private simpan = false;
  constructor(private c: AudioContext, readonly jenis: JenisEnjin, out: AudioNode) {
    const d = this.def = EN[jenis], sr = c.sampleRate, N = Math.max(12, Math.round(d.api)), len = Math.floor(sr * N / d.api), b = c.createBuffer(1, len, sr), a = b.getChannelData(0); let lp = 0;
    for (let k = 0; k < N; k++) { const s = Math.floor((k + (Math.random() - 0.5) * d.kasar * 0.5) / N * len), am = 1 - Math.random() * d.kasar, L = Math.floor(sr * d.pendek * 6); for (let i = 0; i < L; i++) { const t = i / sr, e = Math.exp(-t / d.pendek); lp += ((Math.random() * 2 - 1) - lp) * 0.3; a[(s + i + len) % len] += am * e * (Math.sin(6.283 * d.res * t) * 0.8 + Math.sin(6.283 * d.res * 2.3 * t) * 0.25 + lp * d.bising * 2); } } let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(a[i])); for (let i = 0; i < len; i++) a[i] /= m || 1;
    this.n = c.createBufferSource(); this.n.buffer = b; this.n.loop = true; this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = d.potong; this.g = c.createGain(); this.g.gain.value = 0; this.n.connect(this.f); this.f.connect(this.g); this.g.connect(out); this.n.start();
  }
  /** rev 0..1 of the usable range, load 0..1 how hard it is pulling */
  set(rev: number, beban: number, vol = 1): void { const t = this.c.currentTime, d = this.def; this.n.playbackRate.setTargetAtTime(this.jenis === 'heli' ? 0.95 + rev * 0.25 : 0.62 + rev * 2.7, t, 0.06); this.f.frequency.setTargetAtTime(d.potong * (0.55 + beban * 0.9 + rev * 0.8), t, 0.08); this.g.gain.setTargetAtTime(d.v * vol * (0.34 + rev * 0.3 + beban * 0.36), t, 0.09); }
  mati(): void { if (this.simpan) return; this.simpan = true; this.g.gain.setTargetAtTime(0, this.c.currentTime, 0.18); setTimeout(() => { try { this.n.stop(); } catch { /* already stopped */ } this.g.disconnect(); }, 1200); }
}
