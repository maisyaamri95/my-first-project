// Backpack and field equipment: what is packed, how much it weighs, and what that does to the body.
// Item weights are round game figures, not an official packing list.
export type Saiz = 'harian' | 'sederhana' | 'besar';
export const SAIZ: Record<Saiz, { nama: string; kg: number; muat: number; ket: string }> = {
  harian: { nama: 'Beg harian 25 L', kg: 1.2, muat: 9, ket: 'Ringan. Kelas, bandar, latihan setengah hari.' }, sederhana: { nama: 'Beg tempur 45 L', kg: 2.2, muat: 16, ket: 'Rondaan satu malam.' }, besar: { nama: 'Beg galas 80 L', kg: 3.4, muat: 27, ket: 'Eksesais beberapa hari. Berat di bahu.' },
};
export type Kumpulan = 'air' | 'makan' | 'tidur' | 'hujan' | 'pandu' | 'medik' | 'bersih' | 'lain';
export interface Barang { id: string; nama: string; kg: number; k: Kumpulan; ikon: string; ket: string }
export const BARANG: Barang[] = [
  { id: 'air2', nama: 'Botol air 2 L', kg: 2.1, k: 'air', ikon: '💧', ket: 'Wajib. Dahaga cepat dalam hutan lembap.' }, { id: 'penapis', nama: 'Tablet penulen air', kg: 0.1, k: 'air', ikon: '🧪', ket: 'Isi air sungai dengan selamat.' }, { id: 'catuan', nama: 'Catuan makanan 24 jam', kg: 1.6, k: 'makan', ikon: '🍱', ket: 'Tenaga untuk sehari.' }, { id: 'snek', nama: 'Kurma & bar tenaga', kg: 0.4, k: 'makan', ikon: '🍫', ket: 'Tenaga segera di tengah pendakian.' },
  { id: 'basha', nama: 'Basha & tali', kg: 1.3, k: 'tidur', ikon: '⛺', ket: 'Tempat berteduh.' }, { id: 'hamok', nama: 'Hamok', kg: 0.8, k: 'tidur', ikon: '🛏️', ket: 'Tidur jauh dari tanah basah.' }, { id: 'ponco', nama: 'Baju hujan (ponco)', kg: 0.7, k: 'hujan', ikon: '🧥', ket: 'Badan kering, kurang sejuk.' }, { id: 'sarung', nama: 'Sarung hujan beg', kg: 0.2, k: 'hujan', ikon: '🌂', ket: 'Elak beg serap air dan jadi berat.' }, { id: 'kering', nama: 'Beg kalis air & baju ganti', kg: 1.5, k: 'hujan', ikon: '👕', ket: 'Baju kering untuk malam.' },
  { id: 'peta', nama: 'Peta & kompas', kg: 0.3, k: 'pandu', ikon: '🧭', ket: 'Wajib untuk navigasi.' }, { id: 'lampu', nama: 'Lampu suluh & bateri', kg: 0.4, k: 'pandu', ikon: '🔦', ket: 'Bergerak selepas senja.' }, { id: 'wisel', nama: 'Wisel & cermin isyarat', kg: 0.1, k: 'pandu', ikon: '📣', ket: 'Panggil bantuan kalau terpisah.' }, { id: 'medik', nama: 'Pek pertolongan cemas', kg: 0.6, k: 'medik', ikon: '⛑️', ket: 'Lecet, luka kecil, seliuh.' }, { id: 'stokin', nama: 'Stokin ganti & bedak kaki', kg: 0.4, k: 'bersih', ikon: '🧦', ket: 'Elak kaki melecet.' }, { id: 'mandian', nama: 'Kit mandi', kg: 0.5, k: 'bersih', ikon: '🧼', ket: 'Kebersihan diri.' },
  { id: 'nota', nama: 'Buku nota kalis air', kg: 0.2, k: 'lain', ikon: '📓', ket: 'Catat laporan rondaan.' }, { id: 'cangkul', nama: 'Cangkul lipat', kg: 1.2, k: 'lain', ikon: '⛏️', ket: 'Korek parit khemah.' }, { id: 'radio', nama: 'Radio seksyen', kg: 2.8, k: 'lain', ikon: '📻', ket: 'Berat, tapi pasukan boleh hubungi markas.' }, { id: 'permainan', nama: 'Konsol permainan', kg: 0.6, k: 'lain', ikon: '🎮', ket: 'Tak diperlukan dalam hutan.' }, { id: 'tilam', nama: 'Tilam angin besar', kg: 3.2, k: 'tidur', ikon: '🛌', ket: 'Selesa, tapi terlalu berat.' },
];
export interface Beg { saiz: Saiz; isi: string[]; imbang: number; sarung: boolean; basah: number; warna: number }
export const BEG_ASAL: Beg = { saiz: 'sederhana', isi: ['air2', 'peta', 'ponco', 'medik'], imbang: 0.5, sarung: false, basah: 0, warna: 0 };
export const barangOf = (id: string) => BARANG.find(b => b.id === id)!;
export const beratIsi = (b: Beg) => b.isi.reduce((a, i) => a + (barangOf(i)?.kg ?? 0), 0);
/** total weight; a pack without its rain cover soaks up water */
export const berat = (b: Beg) => +(SAIZ[b.saiz].kg + beratIsi(b) + b.basah * (b.isi.includes('sarung') ? 0.4 : 2.6)).toFixed(1);
/** effects of the load: speed and stamina factors, forward lean (radians) and how fast blisters and fatigue build up */
export function kesan(kg: number, cergas: number): { laju: number; stamina: number; condong: number; penat: number } {
  const had = 9 + cergas * 0.14, l = Math.max(0, kg / had); return { laju: Math.max(0.55, 1 - 0.13 * l - 0.16 * Math.max(0, l - 1)), stamina: Math.max(0.4, 1 - 0.28 * l), condong: Math.min(0.42, 0.05 + 0.15 * l), penat: 0.6 + 0.75 * l };
}
/** kit inspection against what an event needs */
export function periksaBeg(b: Beg, perlu: string[], hadKg: number): { nilai: number; kurang: string[]; lebih: string[]; kg: number } {
  const kg = berat(b), kurang = perlu.filter(i => !b.isi.includes(i)), lebih = b.isi.filter(i => i === 'permainan' || i === 'tilam'); return { nilai: Math.max(0, Math.round(100 - kurang.length * 14 - lebih.length * 10 - Math.max(0, kg - hadKg) * 5)), kurang, lebih, kg };
}
