// All tuning options, prices and the engine model. Physics, the 3D model,
// the Bengkel menu and the dyno all read from here, so a part does the same
// thing everywhere.

export type TireType = 'standard' | 'semislick' | 'drift';
export type RimStyle = 'oem' | 'premium' | 'steelie' | 'spoke5' | 'spoke6' | 'mesh';
export type Finish = 'gloss' | 'metallic' | 'matte';
export type Exhaust = 'stock' | 'sport' | 'straight';
export type Susp = 'stock' | 'sport' | 'coilover';
export type Brakes = 'stock' | 'sport' | 'bbk';

export interface Tuning {
  tire: TireType;
  rim: RimStyle;
  rimColor: string;
  rimSize: number; // inch
  rideHeight: number; // metres, negative = lowered
  camberF: number; // degrees of negative camber
  camberR: number;
  spacer: number; // metres added to each side of the track
  susp: Susp;
  brakes: Brakes;
  paint: string;
  finish: Finish;
  tint: number; // 0..0.9
  wing: boolean;
  lip: boolean;
  carbonHood: boolean;
  scoop: boolean;
  skirts: boolean;
  blackRoof: boolean;
  underglow: string; // '' = off
  stage: number; // 0..3
  exhaust: Exhaust;
  finalDrive: number;
  manual: boolean;
  plate: string;
}

export interface CarSpec {
  id: string;
  name: string;
  desc: string;
  price: number;
  mass: number; // kg
  torque: number; // Nm peak, stock
  peakRpm: number;
  redline: number;
  turbo: number; // factory boost (0 = NA)
  drive: 'FWD' | 'RWD';
  gears: number[];
  fd: number; // stock final drive
  cd: number; // aero drag factor (0.5*rho*Cd*A)
  L: number;
  W: number;
  wb: number;
  track: number;
  rw: number; // tyre outer radius
  bottom: number; // sill height
  hatch: boolean;
  // side profile (x forward, y up): lower body from front-bottom over the top to rear-bottom
  upper: [number, number][];
  // greenhouse polygon: [cowl, windscreen top, roof rear, rear base]
  cabin: [number, number][];
  headY: number;
  tailY: number;
  stockRim: number;
  style?: 'saga';
}

// Shapes nod to the cars you see everywhere in Malaysia (no maker logos or badges).
export const CARS: CarSpec[] = [
  {
    id: 'saga', name: 'Saga MC2 1.3', desc: 'Sedan rakyat paling banyak atas jalan. Silver, auto 4 kelajuan, jimat minyak, senang jaga.',
    price: 0, mass: 1010, torque: 120, peakRpm: 4000, redline: 6300, turbo: 0, drive: 'FWD',
    gears: [2.88, 1.57, 1.0, 0.7], fd: 4.07, cd: 0.37,
    L: 4.33, W: 1.69, wb: 2.465, track: 1.46, rw: 0.29, bottom: 0.2, hatch: false,
    upper: [[2.16, 0.26], [2.19, 0.52], [2.1, 0.69], [1.65, 0.78], [1.02, 0.87], [-1.3, 0.94], [-1.95, 1.0], [-2.13, 0.97], [-2.15, 0.62], [-2.12, 0.3]],
    cabin: [[1.02, 0.86], [0.22, 1.45], [-0.82, 1.47], [-1.5, 0.96]],
    headY: 0.66, tailY: 0.82, stockRim: 14, style: 'saga',
  },
  {
    id: 'pelanduk', name: 'Pelanduk 660', desc: 'Hatchback kotak kecil. Ringan, murah, kereta pertama semua orang.',
    price: 0, mass: 680, torque: 62, peakRpm: 4000, redline: 7000, turbo: 0, drive: 'FWD',
    gears: [3.5, 2.0, 1.35, 1.0, 0.8], fd: 4.9, cd: 0.36,
    L: 3.35, W: 1.48, wb: 2.28, track: 1.3, rw: 0.27, bottom: 0.2, hatch: true,
    upper: [[1.67, 0.22], [1.7, 0.55], [1.62, 0.7], [0.95, 0.79], [-1.55, 0.85], [-1.66, 0.8], [-1.69, 0.24]],
    cabin: [[0.98, 0.78], [0.32, 1.33], [-1.42, 1.36], [-1.6, 0.84]],
    headY: 0.6, tailY: 0.72, stockRim: 13,
  },
  {
    id: 'merbok', name: 'Merbok 1.5', desc: 'Hatchback kompak paling laris. Tinggi, lincah, sesuai harian dan lepak.',
    price: 15000, mass: 960, torque: 136, peakRpm: 4400, redline: 6800, turbo: 0, drive: 'FWD',
    gears: [3.4, 1.95, 1.35, 1.03, 0.84], fd: 4.2, cd: 0.4,
    L: 3.7, W: 1.66, wb: 2.44, track: 1.45, rw: 0.3, bottom: 0.22, hatch: true,
    upper: [[1.85, 0.24], [1.88, 0.58], [1.76, 0.77], [1.0, 0.92], [-1.7, 0.98], [-1.83, 0.86], [-1.86, 0.27]],
    cabin: [[1.04, 0.91], [0.2, 1.5], [-1.45, 1.52], [-1.76, 0.97]],
    headY: 0.68, tailY: 0.85, stockRim: 14,
  },
  {
    id: 'rimau', name: 'Rimau 1.6', desc: 'Sedan keluarga klasik. Badan panjang, stabil di highway, raja kereta modified.',
    price: 22000, mass: 1080, torque: 150, peakRpm: 4500, redline: 6800, turbo: 0, drive: 'FWD',
    gears: [3.3, 1.9, 1.3, 1.0, 0.82], fd: 4.1, cd: 0.38,
    L: 4.35, W: 1.68, wb: 2.52, track: 1.46, rw: 0.3, bottom: 0.22, hatch: false,
    upper: [[2.17, 0.24], [2.2, 0.56], [2.05, 0.73], [1.15, 0.84], [-1.5, 0.9], [-2.12, 0.93], [-2.19, 0.6], [-2.19, 0.27]],
    cabin: [[1.15, 0.83], [0.35, 1.38], [-0.75, 1.4], [-1.52, 0.9]],
    headY: 0.62, tailY: 0.8, stockRim: 14,
  },
  {
    id: 'seladang', name: 'Seladang 2.0T', desc: 'Coupe turbo pacuan belakang. Ganas, senang drift, mahal.',
    price: 60000, mass: 1250, torque: 260, peakRpm: 3800, redline: 7200, turbo: 0.25, drive: 'RWD',
    gears: [3.6, 2.2, 1.55, 1.2, 1.0, 0.82], fd: 3.9, cd: 0.36,
    L: 4.3, W: 1.76, wb: 2.56, track: 1.52, rw: 0.31, bottom: 0.19, hatch: false,
    upper: [[2.15, 0.22], [2.18, 0.48], [2.0, 0.64], [1.0, 0.79], [-1.6, 0.86], [-2.1, 0.89], [-2.16, 0.55], [-2.16, 0.25]],
    cabin: [[1.0, 0.78], [0.0, 1.24], [-0.9, 1.26], [-1.75, 0.87]],
    headY: 0.56, tailY: 0.76, stockRim: 16,
  },
];

export function carById(id: string): CarSpec {
  return CARS.find(c => c.id === id) ?? CARS[0];
}

export function defaultTuning(spec: CarSpec): Tuning {
  return {
    tire: 'standard', rim: spec.style === 'saga' ? 'premium' : 'steelie', rimColor: '#c8c8cc', rimSize: spec.style === 'saga' ? 15 : spec.stockRim,
    rideHeight: 0, camberF: 0, camberR: 0, spacer: 0, susp: 'stock', brakes: 'stock',
    paint: spec.id === 'saga' ? '#b4b8bd' : spec.id === 'pelanduk' ? '#c81e1e' : spec.id === 'merbok' ? '#f2f2f2' : spec.id === 'rimau' ? '#1d3f8f' : '#111214',
    finish: spec.id === 'saga' ? 'metallic' : 'gloss', tint: 0.2, wing: false, lip: false, carbonHood: false, scoop: false, skirts: false, blackRoof: false,
    underglow: '', stage: 0, exhaust: 'stock', finalDrive: spec.fd, manual: false,
    plate: 'WXY 1234',
  };
}

// ---------- shop ----------
export interface Option<T extends string> { id: T; name: string; price: number; note: string }

export const TIRES: Option<TireType>[] = [
  { id: 'standard', name: 'Standard', price: 0, note: 'Tayar jalan raya biasa. Grip sederhana.' },
  { id: 'semislick', name: 'Semi-Slick', price: 1800, note: 'Grip paling tinggi. Susah drift, laju di selekoh.' },
  { id: 'drift', name: 'Tayar Drift', price: 1200, note: 'Belakang licin, senang sideways. Asap banyak.' },
];
export const RIMS: Option<RimStyle>[] = [
  { id: 'oem', name: 'Alloy Kilang', price: 0, note: 'Rim alloy 14" jejari berkembar, standard kereta rakyat.' },
  { id: 'premium', name: 'Alloy Premium 15" Dua Tona', price: 0, note: 'Muka dimesin berkilat, jejari hitam. Rim trim Premium (saiz jadi 15").' },
  { id: 'steelie', name: 'Rim Besi', price: 0, note: 'Rim besi dengan penutup.' },
  { id: 'spoke5', name: '5 Jejari', price: 800, note: 'Rim sport ringkas.' },
  { id: 'spoke6', name: '6 Jejari Racing', price: 2200, note: 'Gaya rim forged 6 jejari, ringan.' },
  { id: 'mesh', name: 'Mesh', price: 2600, note: 'Jejari bersilang gaya klasik JDM.' },
];
export const SUSPS: Option<Susp>[] = [
  { id: 'stock', name: 'Stok', price: 0, note: 'Lembut. Badan banyak senget.' },
  { id: 'sport', name: 'Spring Sport', price: 1500, note: 'Boleh rendah sikit, kurang senget.' },
  { id: 'coilover', name: 'Coilover', price: 4500, note: 'Boleh slam & camber penuh. Paling stabil.' },
];
export const BRAKES: Option<Brakes>[] = [
  { id: 'stock', name: 'Stok', price: 0, note: 'Cukup untuk harian.' },
  { id: 'sport', name: 'Pad & Disc Sport', price: 1200, note: '+30% daya brek.' },
  { id: 'bbk', name: 'Big Brake Kit', price: 3500, note: '+65% daya brek, caliper merah.' },
];
export const FINISHES: Option<Finish>[] = [
  { id: 'gloss', name: 'Gloss', price: 0, note: 'Berkilat.' },
  { id: 'metallic', name: 'Metallic', price: 800, note: 'Kilauan logam.' },
  { id: 'matte', name: 'Matte', price: 1200, note: 'Doff, tak berkilat.' },
];
export const EXHAUSTS: Option<Exhaust>[] = [
  { id: 'stock', name: 'Stok', price: 0, note: 'Senyap.' },
  { id: 'sport', name: 'Ekzos Sport', price: 900, note: '+4% kuasa, bunyi lebih dalam.' },
  { id: 'straight', name: 'Straight Pipe', price: 1600, note: '+7% kuasa atas, pop & bang berapi.' },
];
export const STAGES: Option<string>[] = [
  { id: '0', name: 'Stok', price: 0, note: 'Enjin kilang.' },
  { id: '1', name: 'Stage 1', price: 2500, note: 'Intake, header, remap ECU. +12% tork, redline +300.' },
  { id: '2', name: 'Stage 2', price: 8000, note: 'Turbo kecil + intercooler. Boost dari 2,500 rpm.' },
  { id: '3', name: 'Stage 3', price: 18000, note: 'Turbo besar, internal forged. Boost lambat masuk tapi ganas.' },
];
export const KITS: { id: 'wing' | 'lip' | 'carbonHood' | 'scoop' | 'skirts' | 'blackRoof'; name: string; price: number; note: string }[] = [
  { id: 'wing', name: 'GT Wing', price: 1500, note: 'Downforce: +grip pada kelajuan tinggi, +sikit drag.' },
  { id: 'lip', name: 'Front Lip', price: 600, note: 'Splitter karbon depan.' },
  { id: 'carbonHood', name: 'Bonet Karbon', price: 2000, note: '-12 kg.' },
  { id: 'scoop', name: 'Roof Scoop', price: 700, note: 'Gaya rally.' },
  { id: 'skirts', name: 'Side Skirt', price: 800, note: 'Skirt sisi karbon.' },
  { id: 'blackRoof', name: 'Bumbung Hitam', price: 450, note: 'Bumbung & cermin sisi hitam berkilat, gaya dua tona.' },
];
export const UNDERGLOW_PRICE = 500;
export const PAINTS: [string, string][] = [
  ['#c81e1e', 'Merah Cili'], ['#f2f2f2', 'Putih Susu'], ['#111214', 'Hitam Malam'], ['#1d3f8f', 'Biru Laut'],
  ['#f4c20d', 'Kuning Kunyit'], ['#2c7a3f', 'Hijau Pandan'], ['#e86a1a', 'Oren Durian'], ['#7d8590', 'Kelabu Simen'],
  ['#b4b8bd', 'Perak Armour'], ['#3b3e43', 'Kelabu Jet'], ['#9e1b24', 'Merah Ruby'], ['#5b1c24', 'Maroon Rosewood'],
  ['#f4f4f1', 'Putih Salji'], ['#ebe6da', 'Putih Mutiara'],
  ['#6b2fa0', 'Ungu Terung'], ['#ff6fa8', 'Pink Bunga Raya'], ['#57c7e3', 'Biru Langit'], ['#8a5a2b', 'Coklat Kopi'],
];
export const RIM_COLORS: [string, string][] = [
  ['#c8c8cc', 'Perak'], ['#1a1a1c', 'Hitam'], ['#c9a227', 'Emas'], ['#d6d6d6', 'Krom'], ['#b4371f', 'Bronze'], ['#e8e8e8', 'Putih'],
];
export const GLOWS: [string, string][] = [['', 'Tiada'], ['#29a8ff', 'Biru'], ['#2bff88', 'Hijau'], ['#ff2b6a', 'Merah'], ['#b84bff', 'Ungu']];

export function partKey(group: string, id: string): string { return group + ':' + id; }

// ---------- limits that depend on the suspension ----------
export function rideHeightMin(t: Tuning): number { return t.susp === 'coilover' ? -0.14 : t.susp === 'sport' ? -0.06 : -0.02; }
export function camberMax(t: Tuning): number { return t.susp === 'coilover' ? 15 : t.susp === 'sport' ? 5 : 2; }

// ---------- engine ----------
function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function redlineOf(spec: CarSpec, t: Tuning): number {
  return spec.redline + [0, 300, 400, 700][t.stage];
}

export interface EngineOut { torque: number; boost: number }

// Torque in Nm at a given rpm, for this car with these parts.
export function torqueAt(spec: CarSpec, t: Tuning, rpm: number): EngineOut {
  const rl = redlineOf(spec, t);
  const peak = spec.peakRpm + (t.stage >= 1 ? 250 : 0);
  const x = (rpm - peak) / (peak * 1.1);
  let shape = 1 - x * x * 0.55;
  if (rpm > rl - 600) shape *= 1 - smooth(rl - 600, rl + 200, rpm) * 0.35;
  shape = Math.max(0.3, shape);
  let boost = spec.turbo * smooth(1800, 3200, rpm);
  if (t.stage === 2) boost += 0.42 * smooth(2300, 3600, rpm);
  if (t.stage === 3) boost += 0.95 * smooth(3200, 5000, rpm);
  let mult = 1;
  if (t.stage >= 1) mult *= 1.12;
  if (t.exhaust === 'sport') mult *= 1.04;
  if (t.exhaust === 'straight') mult *= 1 + 0.07 * smooth(2500, 5500, rpm);
  return { torque: spec.torque * shape * mult * (1 + boost), boost };
}

export function hpFrom(torque: number, rpm: number): number { return torque * rpm / 7120; }

export function peakPower(spec: CarSpec, t: Tuning): { hp: number; hpRpm: number; nm: number; nmRpm: number } {
  let hp = 0, hpRpm = 0, nm = 0, nmRpm = 0;
  for (let r = 1000; r <= redlineOf(spec, t); r += 50) {
    const q = torqueAt(spec, t, r).torque, p = hpFrom(q, r);
    if (p > hp) { hp = p; hpRpm = r; }
    if (q > nm) { nm = q; nmRpm = r; }
  }
  return { hp, hpRpm, nm, nmRpm };
}

// ---------- chassis ----------
export function massOf(spec: CarSpec, t: Tuning): number {
  return spec.mass + (t.wing ? 8 : 0) - (t.carbonHood ? 12 : 0) + (t.stage >= 2 ? 15 : 0) + (t.rim === 'spoke6' ? -6 : t.rim === 'mesh' ? -3 : 0);
}

export interface Grip { front: number; rear: number }
export function gripOf(t: Tuning): Grip {
  let f = 1, r = 1;
  if (t.tire === 'semislick') { f = 1.28; r = 1.28; }
  if (t.tire === 'drift') { f = 1.02; r = 0.8; }
  const s = t.susp === 'coilover' ? 0.07 : t.susp === 'sport' ? 0.035 : 0;
  f += s; r += s;
  // a little negative camber helps, stance-level camber hurts
  const cam = (c: number) => (c <= 3 ? c * 0.012 : 0.036 - (c - 3) * 0.012);
  f += cam(t.camberF); r += cam(t.camberR);
  f += -t.rideHeight * 0.15; r += -t.rideHeight * 0.15;
  return { front: f, rear: r };
}
export function rollFactor(t: Tuning): number { return t.susp === 'coilover' ? 0.35 : t.susp === 'sport' ? 0.6 : 1; }
export function brakeForce(t: Tuning, mass: number): number {
  return mass * 9.2 * (t.brakes === 'bbk' ? 1.65 : t.brakes === 'sport' ? 1.3 : 1);
}

// Top speed estimate: where the best gear's drive force meets drag.
export function topSpeed(spec: CarSpec, t: Tuning): number {
  const rl = redlineOf(spec, t), m = massOf(spec, t);
  let best = 0;
  for (let v = 5; v < 120; v += 0.5) {
    let f = 0;
    for (const g of spec.gears) {
      const rpm = v / spec.rw * g * t.finalDrive * 60 / (2 * Math.PI);
      if (rpm > rl) continue;
      f = Math.max(f, torqueAt(spec, t, Math.max(rpm, 1000)).torque * g * t.finalDrive * 0.85 / spec.rw);
    }
    const drag = (spec.cd + (t.wing ? 0.04 : 0)) * v * v + m * 9.81 * 0.015;
    if (f > drag) best = v; else break;
  }
  return best * 3.6;
}
