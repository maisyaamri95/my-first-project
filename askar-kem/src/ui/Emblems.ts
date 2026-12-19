import { CanvasTexture, SRGBColorSpace, Texture } from 'three';
import type { Kor } from '../game/Career';

// Fictional formation patches, camp crest and training badges, all drawn on canvas.
// None of these copy a real unit's insignia: motifs are generic (elephant for the
// camp, wings, compass, crosshair...).

type G = CanvasRenderingContext2D;
const GOLD = '#e8c547', DARK = '#16190f', WHITE = '#f3efe2';

function cv(w: number, h: number, draw: (g: G) => void): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g); return c;
}

// ---------------------------------------------------------------- motifs (drawn in a 100x100 box centred at 0,0)
const M: Record<string, (g: G, col: string) => void> = {
  gajah(g, col) { // elephant head, front view
    g.fillStyle = col;
    g.beginPath(); g.ellipse(-26, -6, 20, 26, -0.25, 0, 7); g.fill();
    g.beginPath(); g.ellipse(26, -6, 20, 26, 0.25, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, -10, 18, 22, 0, 0, 7); g.fill();
    g.lineWidth = 11; g.strokeStyle = col;
    g.beginPath(); g.moveTo(0, 4); g.bezierCurveTo(0, 24, -4, 34, 6, 42); g.stroke();
    g.lineWidth = 4; g.strokeStyle = WHITE;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 9, 6); g.quadraticCurveTo(s * 14, 20, s * 6, 26); g.stroke(); }
    g.fillStyle = DARK; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 8, -14, 2.6, 0, 7); g.fill(); }
  },
  senapang(g, col) { // two crossed rifles with bayonets
    g.strokeStyle = col; g.lineWidth = 7;
    for (const s of [-1, 1]) {
      g.save(); g.rotate(s * 0.62);
      g.beginPath(); g.moveTo(0, 40); g.lineTo(0, -32); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(0, -32); g.lineTo(0, -46); g.stroke(); g.lineWidth = 7;
      g.fillStyle = col; g.fillRect(-6, 26, 12, 16);
      g.restore();
    }
  },
  rantai(g, col) { // tank track wheel
    g.strokeStyle = col; g.lineWidth = 7;
    g.beginPath(); g.roundRect(-42, -18, 84, 36, 18); g.stroke();
    g.fillStyle = col; for (const x of [-24, 0, 24]) { g.beginPath(); g.arc(x, 0, 9, 0, 7); g.fill(); }
    g.beginPath(); g.moveTo(-30, -32); g.lineTo(30, -32); g.lineTo(18, -22); g.lineTo(-18, -22); g.closePath(); g.fill();
    g.fillRect(-4, -46, 34, 6);
  },
  meriam(g, col) { // gun barrel over a wheel
    g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 6;
    g.save(); g.rotate(-0.55); g.fillRect(-6, -48, 12, 62); g.restore();
    g.beginPath(); g.arc(0, 22, 18, 0, 7); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(0, 22); g.lineTo(Math.cos(a) * 18, 22 + Math.sin(a) * 18); g.stroke(); }
  },
  perisai(g, col) { // shield with "PT"
    g.fillStyle = col; g.beginPath(); g.moveTo(-30, -36); g.lineTo(30, -36); g.lineTo(30, 4); g.quadraticCurveTo(30, 30, 0, 42); g.quadraticCurveTo(-30, 30, -30, 4); g.closePath(); g.fill();
    g.fillStyle = DARK; g.font = '800 30px "Chakra Petch", Arial'; g.textAlign = 'center'; g.fillText('PT', 0, 10);
  },
  sayap(g, col) { // parachute canopy above spread wings
    g.fillStyle = col;
    g.beginPath(); g.arc(0, -8, 20, Math.PI, 0); g.closePath(); g.fill();
    g.strokeStyle = col; g.lineWidth = 2.5; for (const x of [-18, -6, 6, 18]) { g.beginPath(); g.moveTo(x, -8); g.lineTo(0, 14); g.stroke(); }
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 6, 16);
      for (let k = 0; k < 4; k++) { g.lineTo(s * (22 + k * 8), 6 - k * 5); g.lineTo(s * (18 + k * 8), 14 - k * 3); }
      g.lineTo(s * 8, 24); g.closePath(); g.fill();
    }
  },
  belati(g, col) { // dagger with a lightning flash behind
    g.fillStyle = WHITE; g.beginPath(); g.moveTo(-26, -20); g.lineTo(6, -4); g.lineTo(-6, 2); g.lineTo(26, 22); g.lineTo(-4, 8); g.lineTo(6, 2); g.closePath(); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(0, -46); g.lineTo(8, 14); g.lineTo(-8, 14); g.closePath(); g.fill();
    g.fillRect(-18, 14, 36, 6); g.fillRect(-4, 20, 8, 18); g.beginPath(); g.arc(0, 42, 6, 0, 7); g.fill();
  },
  kasut(g, col) { // winged running shoe
    g.fillStyle = col;
    g.beginPath(); g.moveTo(-34, 10); g.lineTo(-30, -10); g.lineTo(-10, -12); g.quadraticCurveTo(4, 4, 34, 6); g.quadraticCurveTo(38, 18, 30, 20); g.lineTo(-34, 20); g.closePath(); g.fill();
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-30, -8 - k * 9); g.lineTo(-6 - k * 4, -22 - k * 9); g.lineTo(-30, -14 - k * 9); g.closePath(); g.fill(); }
  },
  sasaran(g, col) { // crosshair over a target
    g.strokeStyle = col; g.lineWidth = 5;
    for (const r of [34, 22, 10]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.lineWidth = 4; g.beginPath(); g.moveTo(-46, 0); g.lineTo(46, 0); g.moveTo(0, -46); g.lineTo(0, 46); g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill();
  },
  kompas(g, col) { // compass rose
    g.fillStyle = col;
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, -46); g.lineTo(9, -9); g.lineTo(-9, -9); g.closePath(); g.fill(); g.restore(); }
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(Math.PI / 4 + i * Math.PI / 2); g.beginPath(); g.moveTo(0, -28); g.lineTo(6, -6); g.lineTo(-6, -6); g.closePath(); g.fill(); g.restore(); }
    g.fillStyle = DARK; g.font = '800 16px "Chakra Petch", Arial'; g.textAlign = 'center'; g.fillText('U', 0, -30);
  },
  tembok(g, col) { // brick wall with a figure going over
    g.fillStyle = col;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) g.fillRect(-40 + c * 20 + (r % 2 ? 10 : 0), 4 + r * 10, 17, 8);
    g.beginPath(); g.arc(-4, -32, 7, 0, 7); g.fill();
    g.lineWidth = 7; g.strokeStyle = col; g.beginPath(); g.moveTo(-4, -24); g.lineTo(4, -6); g.lineTo(22, -4); g.moveTo(-2, -18); g.lineTo(-22, -10); g.moveTo(4, -6); g.lineTo(-12, 2); g.stroke();
  },
  malam(g, col) { // night-vision goggles under stars
    g.fillStyle = col;
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * 20 - 12, -12, 24, 30, 6); g.fill(); }
    g.fillRect(-10, -4, 20, 10); g.fillRect(-4, -26, 8, 16);
    g.fillStyle = DARK; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 20, 10, 7, 0, 7); g.fill(); }
    g.fillStyle = col; for (const [x, y] of [[-34, -34], [30, -38], [38, -18]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  },
  panji(g, col) { // colour on a staff
    g.fillStyle = col; g.fillRect(-26, -44, 5, 90);
    g.beginPath(); g.moveTo(-21, -40); g.quadraticCurveTo(6, -48, 30, -36); g.lineTo(30, 0); g.quadraticCurveTo(6, -12, -21, -4); g.closePath(); g.fill();
    g.beginPath(); g.arc(-23.5, -46, 5, 0, 7); g.fill();
  },
  bintang(g, col) { // laurel wreath with a star (generic)
    g.strokeStyle = col; g.lineWidth = 4;
    for (const s of [-1, 1]) { g.beginPath(); g.arc(0, 4, 36, s > 0 ? -0.9 : Math.PI + 0.9, s > 0 ? 1.9 : Math.PI - 1.9, s < 0); g.stroke();
      for (let k = 0; k < 6; k++) { const a = (s > 0 ? -0.7 : Math.PI + 0.7) + s * k * 0.42; g.fillStyle = col; g.beginPath(); g.ellipse(Math.cos(a) * 36, 4 + Math.sin(a) * 36, 7, 3.5, a + Math.PI / 2 * s, 0, 7); g.fill(); } }
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 22; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill();
  },
  katil(g, col) { // folded blanket square
    g.fillStyle = col; g.fillRect(-36, -10, 72, 34);
    g.fillStyle = DARK; g.fillRect(-36, 2, 72, 3); g.fillRect(-36, 12, 72, 3);
    g.fillStyle = col; g.beginPath(); g.roundRect(-24, -30, 48, 16, 6); g.fill();
  },
  piala(g, col) { // mess goblet
    g.fillStyle = col; g.beginPath(); g.moveTo(-22, -36); g.lineTo(22, -36); g.quadraticCurveTo(22, 0, 4, 6); g.lineTo(4, 26); g.lineTo(18, 34); g.lineTo(-18, 34); g.lineTo(-4, 26); g.lineTo(-4, 6); g.quadraticCurveTo(-22, 0, -22, -36); g.closePath(); g.fill();
  },
};

// ---------------------------------------------------------------- formation patches (one per kor, fictional)
export const FORMATION: Record<Kor, { bg: string; fg: string; motif: string; short: string }> = {
  infantri: { bg: '#23381c', fg: GOLD, motif: 'senapang', short: '27 RI' },
  armor: { bg: '#141414', fg: '#d9d9d9', motif: 'rantai', short: '14 AR' },
  artileri: { bg: '#1a2340', fg: '#e04a3a', motif: 'meriam', short: '9 ART' },
  polis: { bg: '#8a1c1c', fg: WHITE, motif: 'perisai', short: '3 PT' },
  para: { bg: '#6b1426', fg: '#9fc4e8', motif: 'sayap', short: '8 PARA' },
  khas: { bg: '#2c6b2c', fg: GOLD, motif: 'belati', short: '5 PK' },
};

function shield(g: G, w: number, h: number): void {
  g.beginPath(); g.moveTo(w * 0.06, h * 0.06); g.lineTo(w * 0.94, h * 0.06); g.lineTo(w * 0.94, h * 0.55);
  g.quadraticCurveTo(w * 0.94, h * 0.85, w * 0.5, h * 0.96); g.quadraticCurveTo(w * 0.06, h * 0.85, w * 0.06, h * 0.55); g.closePath();
}

export function formationCanvas(kor: Kor, size = 256): HTMLCanvasElement {
  const f = FORMATION[kor];
  const own = custom['f:' + kor];
  if (own) return cv(size, Math.round(size * 1.2), g => fitImg(g, own, size, size * 1.2));
  return cv(size, Math.round(size * 1.2), g => {
    const w = size, h = size * 1.2;
    shield(g, w, h); g.fillStyle = f.bg; g.fill();
    g.lineWidth = w * 0.045; g.strokeStyle = f.fg; g.stroke();
    g.save(); g.translate(w / 2, h * 0.42); g.scale(w / 140, w / 140); M[f.motif](g, f.fg); g.restore();
    g.fillStyle = f.fg; g.font = `800 ${Math.round(w * 0.13)}px "Chakra Petch", Arial`; g.textAlign = 'center';
    g.fillText(f.short, w / 2, h * 0.8);
  });
}

/** round camp crest: elephant head inside a ring with the camp's name */
export function campCanvas(size = 512): HTMLCanvasElement {
  if (custom.kem) return cv(size, size, g => fitImg(g, custom.kem, size, size));
  return cv(size, size, g => {
    const c = size / 2, R = size * 0.47;
    g.fillStyle = '#1d4d2a'; g.beginPath(); g.arc(c, c, R, 0, 7); g.fill();
    g.lineWidth = size * 0.025; g.strokeStyle = GOLD; g.stroke();
    g.beginPath(); g.arc(c, c, R * 0.68, 0, 7); g.lineWidth = size * 0.012; g.stroke();
    g.save(); g.translate(c, c); g.scale(size / 190, size / 190); M.gajah(g, GOLD); g.restore();
    const ring = (text: string, mid: number, inv: boolean) => {
      g.save(); g.translate(c, c); g.fillStyle = WHITE; g.font = `700 ${Math.round(size * 0.07)}px "Chakra Petch", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const step = 0.115 * (inv ? -1 : 1), r = R * 0.84;
      [...text].forEach((ch, i) => { const a = mid + (i - (text.length - 1) / 2) * step; g.save(); g.rotate(a); g.translate(0, inv ? r : -r); g.fillText(ch, 0, 0); g.restore(); });
      g.restore();
    };
    ring('KEM LATIHAN BUKIT GAJAH', 0, false);
    ring('SEDIA BERKHIDMAT', 0, true);
  });
}

// ---------------------------------------------------------------- training badges
export const BADGES: { name: string; motif: string; bg: string; fg: string; how: string }[] = [
  { name: 'Lencana Kecergasan Emas', motif: 'kasut', bg: '#3a2a08', fg: GOLD, how: 'Larian 2.4 km bawah 10:00' },
  { name: 'Lencana Penembak Tepat', motif: 'sasaran', bg: '#2a1010', fg: '#f07a5a', how: 'Markah tinggi di lapang sasar' },
  { name: 'Lencana Navigator', motif: 'kompas', bg: '#0f2236', fg: '#8fc4f0', how: '3 CP dan balik dalam masa' },
  { name: 'Lencana Halangan Emas', motif: 'tembok', bg: '#33240c', fg: GOLD, how: 'Halangan bawah 1:20 tanpa jatuh' },
  { name: 'Lencana Rondaan Malam', motif: 'malam', bg: '#0c1f12', fg: '#6cf08a', how: 'Rondaan sempurna dengan NVG' },
  { name: 'Kawad Terbaik', motif: 'bintang', bg: '#1d2a16', fg: WHITE, how: 'Kawad tanpa silap' },
  { name: 'Pasukan Kawalan Panji-Panji', motif: 'panji', bg: '#123a1c', fg: GOLD, how: 'Istiadat panji-panji cemerlang' },
  { name: 'Sayap Payung Terjun', motif: 'sayap', bg: '#3a1020', fg: '#9fc4e8', how: '3 terjunan berjaya' },
  { name: 'Beret Hijau Pasukan Khas', motif: 'belati', bg: '#1f4a1f', fg: GOLD, how: 'Lulus Pemilihan Pasukan Khas' },
  { name: 'Berek Terkemas', motif: 'katil', bg: '#2a2a20', fg: WHITE, how: 'Pemeriksaan berek 100%' },
  { name: 'Adab Mess', motif: 'piala', bg: '#3a1418', fg: GOLD, how: 'Malam Mess tanpa silap' },
];

export function badgeCanvas(name: string, size = 160, earned = true): HTMLCanvasElement {
  const b = BADGES.find(x => x.name === name) ?? { motif: 'bintang', bg: '#2a2a20', fg: GOLD };
  return cv(size, size, g => {
    const c = size / 2;
    g.fillStyle = earned ? b.bg : '#222'; g.beginPath(); g.arc(c, c, size * 0.46, 0, 7); g.fill();
    g.lineWidth = size * 0.05; g.strokeStyle = earned ? b.fg : '#555'; g.stroke();
    g.beginPath(); g.arc(c, c, size * 0.38, 0, 7); g.lineWidth = size * 0.015; g.stroke();
    g.save(); g.translate(c, c); g.scale(size / 150, size / 150); M[b.motif](g, earned ? b.fg : '#666'); g.restore();
  });
}

// ---------------------------------------------------------------- helpers
const texCache = new Map<string, Texture>();
const makers = new Map<string, () => HTMLCanvasElement>();
export function emblemTex(key: string, make: () => HTMLCanvasElement): Texture {
  let t = texCache.get(key);
  if (!t) { t = new CanvasTexture(make()); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; texCache.set(key, t); makers.set(key, make); }
  return t;
}
/** HTML <img> of an emblem; `key` ('kem' or 'f:<kor>') lets it be redrawn when the player's own image loads */
export const imgOf = (c: HTMLCanvasElement, cls = '', key = '') => `<img class="emb ${cls}" src="${c.toDataURL()}" alt=""${key ? ` data-emb="${key}"` : ''}>`;

// ---------------------------------------------------------------- the player's own emblem images
// Images the player picks on their own device. They are kept in this browser's localStorage only
// and are never part of the game files.
const OWN_KEY = 'askar_lambang';
const custom: Record<string, HTMLImageElement> = {};
function fitImg(g: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number): void {
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
}
function readOwn(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(OWN_KEY) ?? '{}') as Record<string, string>; } catch { return {}; }
}
export function ownSlots(): string[] { return Object.keys(readOwn()); }
/** load the stored images, then redraw every emblem texture and <img data-emb> already on screen */
export async function loadOwn(): Promise<void> {
  const all = readOwn();
  for (const k of Object.keys(custom)) if (!all[k]) delete custom[k];
  await Promise.all(Object.entries(all).map(async ([k, url]) => {
    const im = new Image(); im.src = url;
    try { await im.decode(); custom[k] = im; } catch { delete custom[k]; }
  }));
  for (const [key, t] of texCache) { const mk = makers.get(key); if (mk && (key === 'camp' || key.startsWith('f:'))) { t.image = mk(); t.needsUpdate = true; } }
  document.querySelectorAll<HTMLImageElement>('img[data-emb]').forEach(el => {
    const k = el.dataset.emb!, big = el.naturalWidth || 160;
    el.src = (k === 'kem' ? campCanvas(big) : formationCanvas(k.slice(2) as Kor, Math.round(big))).toDataURL();
  });
}
/** store a picked file (scaled down to 512 px, PNG keeps transparency) under a slot; null clears it */
export async function setOwn(slot: string, file: File | null): Promise<void> {
  const all = readOwn();
  if (!file) delete all[slot];
  else {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    await im.decode(); URL.revokeObjectURL(url);
    const k = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
    const c = cv(w, h, g => { g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); });
    all[slot] = c.toDataURL('image/png');
  }
  localStorage.setItem(OWN_KEY, JSON.stringify(all));
  await loadOwn();
}
