// Jaga anak buah: welfare issues for the player's section. All names are fictional.
import type { Save, SquadMember } from './Career';

export interface IssueChoice { t: string; moral: number; lead: number; disiplin?: number; money?: number; why: string }
export interface Issue { id: string; title: string; text: (m: SquadMember) => string; choices: IssueChoice[] }

export const ISSUES: Issue[] = [
  {
    id: 'ibu', title: 'Ibu sakit di kampung', text: m => `${m.name} datang ke bilik anda dengan mata merah. "{Tuan}, mak saya masuk wad di kampung. Doktor kata kena bedah."`,
    choices: [
      { t: 'Bantu dia mohon cuti ihsan melalui Ketua Platun hari ini juga', moral: 18, lead: 3, why: 'Kebajikan keluarga anggota ialah tanggungjawab pemimpin. Cuti ihsan wujud untuk keadaan begini.' },
      { t: '"Latihan minggu ni penting. Tunggu cuti hujung bulan."', moral: -20, lead: -3, why: 'Anggota yang risau tentang keluarga tidak fokus dan boleh hilang kepercayaan pada pemimpin.' },
      { t: 'Suruh dia ponteng sahaja, nanti anda tutup', moral: 4, lead: -4, disiplin: -6, why: 'Menutup kesalahan ialah salah laku. Guna saluran yang betul.' },
    ],
  },
  {
    id: 'hutang', title: 'Terjerat hutang along', text: m => `Anda dengar ${m.name} selalu terima panggilan telefon yang mengugut. Dia akhirnya mengaku meminjam daripada along.`,
    choices: [
      { t: 'Bawa dia jumpa Pegawai Kebajikan untuk kaunseling kewangan dan bantuan', moral: 14, lead: 3, why: 'Masalah hutang boleh menjejaskan keselamatan dan disiplin. Rujuk saluran kebajikan yang ada.' },
      { t: 'Pinjamkan duit anda sendiri RM300', moral: 8, lead: 0, money: -300, why: 'Niat baik, tetapi tidak menyelesaikan punca dan boleh mencipta masalah baru antara anda dan anak buah.' },
      { t: 'Marah dia depan seksyen supaya jadi pengajaran', moral: -18, lead: -4, why: 'Memalukan anggota di depan orang lain merosakkan maruah dan kepercayaan. Tegur secara peribadi.' },
    ],
  },
  {
    id: 'lewat', title: 'Lewat ke perbarisan 3 kali', text: m => `${m.name} lewat ke perbarisan pagi buat kali ketiga minggu ini. SMR sudah perasan.`,
    choices: [
      { t: 'Panggil dia secara peribadi, tanya punca dan beri amaran bertulis jika perlu', moral: 4, lead: 3, disiplin: 1, why: 'Tegas tetapi adil. Cari punca dahulu (masalah tidur? keluarga?) dan rekod tindakan.' },
      { t: 'Abaikan, dia budak baik', moral: 2, lead: -2, disiplin: -3, why: 'Disiplin yang tidak dikuatkuasakan akan merebak ke seluruh seksyen.' },
      { t: 'Hukum seluruh seksyen tekan tubi sampai malam', moral: -14, lead: -2, why: 'Hukuman kolektif yang berlebihan menimbulkan dendam, bukan disiplin.' },
    ],
  },
  {
    id: 'gaduh', title: 'Bergaduh di berek', text: m => `Malam tadi ${m.name} bertengkar dengan anggota seksyen lain kerana bunyi bising. Hampir bertumbuk.`,
    choices: [
      { t: 'Dengar kedua-dua pihak, damaikan, dan laporkan kepada Sarjan Platun', moral: 8, lead: 3, why: 'Pemimpin menyelesaikan konflik secara adil dan telus, bukan memihak.' },
      { t: 'Sokong anak buah sendiri, salahkan seksyen lain', moral: 6, lead: -3, why: 'Berat sebelah merosakkan semangat setia kawan dalam platun.' },
      { t: 'Biarkan mereka selesaikan sendiri', moral: -6, lead: -2, why: 'Konflik yang dibiarkan boleh menjadi pergaduhan sebenar.' },
    ],
  },
  {
    id: 'cedera', title: 'Sembunyi kecederaan', text: m => `Anda nampak ${m.name} berjalan tempang selepas larian. Dia kata "tak apa, {tuan}, sikit saja". Dia takut nampak lemah.`,
    choices: [
      { t: 'Arahkan dia ke Rumah Sakit Kem untuk pemeriksaan hari ini', moral: 10, lead: 3, why: 'Kecederaan kecil yang dibiarkan boleh jadi serius. Keselamatan anggota diutamakan.' },
      { t: '"Bagus, askar tak mengeluh." Teruskan latihan', moral: -8, lead: -3, why: 'Menggalakkan anggota menyembunyikan kecederaan membahayakan nyawa.' },
    ],
  },
  {
    id: 'tekanan', title: 'Tertekan dan menyendiri', text: m => `${m.name} sudah seminggu tidak makan bersama, jarang bercakap dan nampak murung.`,
    choices: [
      { t: 'Ajak berbual santai, dengar, dan tawarkan sesi dengan kaunselor atau pegawai agama', moral: 16, lead: 4, why: 'Kesihatan mental sama penting dengan kecergasan fizikal. Mendengar ialah langkah pertama.' },
      { t: '"Lelaki mana boleh lemah." Suruh dia bersemangat', moral: -14, lead: -4, why: 'Meremehkan masalah emosi membuat anggota lebih menyendiri.' },
    ],
  },
  {
    id: 'cemerlang', title: 'Prestasi cemerlang', text: m => `${m.name} mendapat markah tertinggi kompeni dalam ujian menembak minggu ini.`,
    choices: [
      { t: 'Puji di depan seksyen dan cadangkan surat penghargaan kepada Ketua Kompeni', moral: 14, lead: 3, why: 'Pengiktirafan yang ikhlas memotivasikan seluruh seksyen.' },
      { t: 'Diam sahaja, memang itu tugas dia', moral: -4, lead: -1, why: 'Pemimpin yang tidak menghargai usaha anak buah kehilangan semangat pasukan.' },
    ],
  },
  {
    id: 'kampung', title: 'Lama tak balik kampung', text: m => `${m.name} sudah 8 bulan tak balik kampung kerana tiket mahal.`,
    choices: [
      { t: 'Semak kelayakan waran perjalanan dan rancang cuti bergilir untuk seksyen', moral: 14, lead: 3, why: 'Gunakan kemudahan yang ada dan rancang cuti secara adil untuk semua.' },
      { t: '"Saya pun lama tak balik." Tamat perbualan', moral: -8, lead: -2, why: 'Tidak membantu dan tidak mendengar.' },
    ],
  },
];

/** roll a new welfare issue for the day (most days) */
export function rollIssue(s: Save): void {
  if (s.squadDay === s.day) return;
  s.squadDay = s.day; s.squadCare = [];
  if (!hasSquad(s)) { s.squadIssue = null; return; }
  // moral drifts toward 55 overnight, harsher if an issue was ignored
  if (s.squadIssue) for (const m of s.squad) if (m === s.squad[s.squadIssue.who]) m.moral = Math.max(0, m.moral - 12);
  for (const m of s.squad) m.moral = Math.round(m.moral + (55 - m.moral) * 0.08);
  s.squadIssue = Math.random() < 0.75 ? { who: Math.floor(Math.random() * s.squad.length), id: ISSUES[Math.floor(Math.random() * ISSUES.length)].id } : null;
}

export const hasSquad = (s: Save) => (s.path === 'llp' && s.rank >= 2) || (s.path === 'pegawai' && s.rank >= 1);
export const squadMoral = (s: Save) => Math.round(s.squad.reduce((a, m) => a + m.moral, 0) / s.squad.length);
export const squadTitle = (s: Save) => s.path === 'pegawai' ? 'Platun anda (Ketua Seksyen)' : s.rank >= 4 ? 'Platun anda' : 'Seksyen anda';
