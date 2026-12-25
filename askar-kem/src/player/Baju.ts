// Wardrobe: one short code per outfit. 'awam#3a5a7a#22262c#kemeja' etc. Colours and cuts are illustrations, not official patterns.
import type { Soldier, Dress } from './Soldier';
const TENTERA: Record<string, Dress> = { cel: 'celoreng', pt: 'pt', hutan: 'hutan', tempur: 'tempur', ist: 'istiadat', kerja: 'kerja' };
const hx = (v: string | undefined, d: number) => v ? parseInt(v, 16) : d;
const KHAS: Record<string, (s: Soldier, a: string[]) => void> = {
  awam: (s, a) => { if (s.female) s.setWanitaKasual(hx(a[0], 0x7a4a5a), hx(a[1], 0x2a2e38), a[2] ? hx(a[2], 0) : null); else s.setCivvies(hx(a[0], 0x3a5a7a), hx(a[1], 0x2a2e38), false, (a[2] as 'baju' | 'kemeja' | 'batik') || 'baju'); },
  kasual: (s, a) => s.setWanitaKasual(hx(a[0], 0xb0788a), hx(a[1], 0x2a3140), a[2] ? hx(a[2], 0xd8c0b0) : null),
  kurung: (s, a) => s.setWoman(hx(a[0], 0x4a7a8a), hx(a[1], hx(a[0], 0x4a7a8a)), a[2] === '-' ? null : hx(a[2], 0xe0d0c0)),
  melayu: (s, a) => s.setMelayu(hx(a[0], 0x2f6a5a), a[1] !== '-'),
  polis: s => s.setCivvies(0x1d2a4a, 0x1a1c22, true),
  bomba: s => s.setSeragam({ jaket: 0xc8a43a, seluar: 0x3a3a30, topi: ['keras', 0xb8231c] }),
  bomba_kerja: s => s.setSeragam({ jaket: 0x1f2a44, topi: ['cap', 0xb8231c] }),
  apm: s => s.setSeragam({ jaket: 0x24407a, topi: ['cap', 0xe8841c], atas: [['rompi', 0xe8741c]] }),
  apmm: s => s.setSeragam({ jaket: 0x2a3a52, topi: ['cap', 0x14202e], atas: [['pelampung']] }),
  imi: s => s.setSeragam({ jaket: 0x2a3a5a, seluar: 0x1a1f2a, topi: ['beret', 0], beret: 0x16161a }),
  medik: s => s.setSeragam({ jaket: 0xf0f2f2, seluar: 0x24303c, potong: 'kemeja', topi: ['', 0], atas: [['rompi', 0xb8231c]] }),
  doktor: s => s.setSeragam({ jaket: 0xf4f5f5, seluar: 0x2a3140, potong: 'kemeja', tudung: s.female ? 0xb8c8d0 : null }),
  misi: s => s.setSeragam({ jaket: 0xdfeaf0, seluar: 0xdfeaf0, potong: 'kemeja', tudung: s.female ? 0xf4f6f6 : null }),
  laut: s => s.setSeragam({ jaket: 0xffffff, corak: 'laut', topi: ['cap', 0x1c2838] }),
  laut_kerja: s => s.setSeragam({ jaket: 0x35506e, seluar: 0x24344a, potong: 'kemeja', topi: ['cap', 0x1c2838] }),
  laut_ist: s => s.setSeragam({ jaket: 0xf3f3ee, seluar: 0xf3f3ee, topi: ['peak', 0xf3f3ee], sarung: 0xf4f4f0, tudung: 0xf3f3ee, atas: [['belt']] }),
  udara: s => s.setSeragam({ jaket: 0xffffff, corak: 'udara', topi: ['cap', 0x3a4650] }),
  udara_kerja: s => s.setSeragam({ jaket: 0x3e5648, seluar: 0x3e5648, topi: ['', 0], atas: [['rompi', 0xd8e02a]] }),
  udara_ist: s => s.setSeragam({ jaket: 0x4a6484, seluar: 0x26364c, topi: ['peak', 0x3a5474], sarung: 0xf4f4f0, atas: [['belt']] }),
  tudm_terbang: s => s.setSeragam({ jaket: 0x4a5a3a, seluar: 0x4a5a3a, topi: ['', 0] }),
  mess: s => s.setSeragam({ jaket: 0xf2eee4, seluar: 0x14161a, potong: 'kemeja', atas: [['selempang', 0x1a1c20]] }),
  kot: (s, a) => s.setSeragam({ jaket: hx(a[0], 0x23262e), seluar: hx(a[1], 0x1a1c22), potong: 'kemeja', topi: ['', 0], tudung: s.female ? hx(a[2], 0xc8b8a8) : null }),
  jubah: (s, a) => s.setSeragam({ jaket: hx(a[0], 0xf0ece0), seluar: 0xf0ece0, potong: 'jubah', topi: ['serban', 0xf6f4ea] }),
  kurta: (s, a) => s.setSeragam({ jaket: hx(a[0], 0x8a2a4a), seluar: hx(a[1], 0xf0e6d0), potong: 'jubah', topi: ['', 0] }),
  sari: (s, a) => { s.setWoman(hx(a[0], 0xb02a5a), hx(a[1], hx(a[0], 0xb02a5a)), null); s.tambahAtas('selempang', hx(a[2], 0xe0a03a)); },
  tang: (s, a) => s.setSeragam({ jaket: hx(a[0], 0xb01e28), seluar: 0x1c1c22, potong: s.female ? 'kurung' : 'kemeja', topi: ['', 0], tudung: null }),
  iban: s => { if (s.female) { s.setSeragam({ jaket: 0x6a2418, seluar: 0xffffff, corak: 'pua', potong: 'kurung', topi: ['sugu', 0], tudung: null, atas: [['marik']] }); } else s.setSeragam({ jaket: 0xffffff, seluar: 0x20140f, corak: 'pua', potong: 'kemeja', topi: ['ketapu', 0x6a2418] }); },
  kadazan: s => { if (s.female) s.setSeragam({ jaket: 0x15151a, seluar: 0x15151a, potong: 'kurung', topi: ['bunga', 0xd8a93a], tudung: null, atas: [['selempang', 0xd8a93a]] }); else s.setSeragam({ jaket: 0x15151a, seluar: 0x15151a, potong: 'kemeja', topi: ['siga', 0xa83a2a], atas: [['selempang', 0xd8a93a]] }); },
  chef: s => s.setSeragam({ jaket: 0xf4f3ee, seluar: 0x3a4030, potong: 'kemeja', topi: ['cap', 0xf4f3ee] }),
  apron: (s, a) => { if (s.female) s.setWanitaKasual(hx(a[0], 0x8a5a4a), 0x2a2e38, 0xc8a890); else s.setCivvies(hx(a[0], 0x8a5a4a), 0x2a2e38, false, 'baju'); },
  mekanik: s => s.setSeragam({ jaket: 0x2f4a6a, seluar: 0x2f4a6a, topi: ['cap', 0x9a2a24] }),
  pekerja: s => s.setSeragam({ jaket: 0x5a6a7a, seluar: 0x2a3038, potong: 'kemeja', topi: ['keras', 0xe8b41c], atas: [['rompi', 0xe8741c]] }),
  asing: (s, a) => s.setSeragam({ jaket: hx(a[0], 0x5a6248), seluar: hx(a[1], hx(a[0], 0x5a6248)), topi: ['cap', hx(a[0], 0x5a6248)], tudung: null }),
  sekolah: s => { if (s.female) s.setWoman(0xf4f4f2, 0x24407a, 0xf6f6f4); else s.setCivvies(0xf4f4f2, 0x2a3a6a, false, 'kemeja'); },
  renang: s => s.setSeragam({ jaket: 0x1a3a6a, seluar: 0x14202e, potong: 'kemeja', atas: [['pelampung']], topi: ['', 0] }),
};
/** dress a person; a trailing '+p' adds a life jacket, '+r' a reflective vest, '+b' the big pack */
export function pakai(s: Soldier, kod: string): void {
  const [utama, ...tambah] = kod.split('+'), [n, ...a] = utama.split('#');
  if (n in TENTERA) s.setDress(TENTERA[n]); else { const f = KHAS[n]; if (!f) throw new Error('baju ' + n); f(s, a); }
  for (const t of tambah) { if (t === 'p') s.tambahRompi('pelampung'); if (t === 'r') s.tambahRompi('rompi'); if (t === 'b') s.pack.visible = true; if (t === 's') s.rifle.visible = true; }
}
export const BAJU = [...Object.keys(TENTERA), ...Object.keys(KHAS)];
