// 16 kor dan rejimen TDM (identiti am sebenar, lihat Atm.ts) serta laluan TLDM dan TUDM.
// Unit, kompeni dan nombor di Kem Bukit Gajah ialah rekaan. Warna beret yang tidak disahkan ditanda (beretSah = false).
import type { Stat } from './Career';

export type Kor = 'ramd' | 'rrd' | 'rs' | 'kad' | 'rsd' | 'rajd' | 'rad' | 'kptd' | 'krd' | 'kjljd' | 'kpa' | 'kpd' | 'kod' | 'kkd' | 'kagat' | 'aw' | 'tldm' | 'tudm';
export type Cabang = 'darat' | 'laut' | 'udara';
export interface KorInfo {
  name: string; ring: string; kelompok: string; unit: string; beret: number; beretName: string; beretSah: boolean; bonus: Partial<Record<Stat, number>>; desc: string;
  /** babak tugas harian dan latihan khusus (id dalam game/babak) */
  tugas: string[]; khas: string[];
  /** Isnin hingga Jumaat, lima slot: 0800 1000 1400 1500 1600.
   *  K kawad, P panji-panji, T tugas kor, X latihan khusus kor, S menembak, N navigasi, C kelas, L latihan am, H halangan, U sukan, G PT petang */
  minggu: [string, string, string, string, string];
  tempat: string; alat: string; sosial: string; istiadat: string; kerjaya: [string, string, string];
}
const T = 'Kelompok Tempur', B = 'Kelompok Bantuan Tempur', K = 'Kelompok Bantuan Perkhidmatan', V = 'Pasukan Sukarelawan';
const biru = 0x1c2740;
export const KOR: Record<Kor, KorInfo> = {
  ramd: { name: 'Rejimen Askar Melayu Diraja', ring: 'RAMD', kelompok: T, unit: 'Kompeni A (RAMD), Kem Bukit Gajah', beret: 0x23381c, beretName: 'hijau', beretSah: true, bonus: { kecergasan: 4, navigasi: 3 }, desc: 'Infantri. Bergerak dan bertahan berjalan kaki di hutan dan bandar.',
    tugas: ['k_ramd_1', 'k_ramd_2'], khas: ['k_ramd_x', 'k_ramd_y'], minggu: ['KSTLH', 'TNCXU', 'KSTLH', 'PNCXU', 'TSXLH'], tempat: 'Padang latihan dan stor kompeni', alat: 'Senapang, beg galas, radio seksyen', sosial: 'Bola sepak antara platun, malam mess kompeni', istiadat: 'Kawalan kehormatan dan barisan panji-panji', kerjaya: ['Penembak mahir seksyen', 'Ketua seksyen infantri', 'Jurulatih infantri'] },
  rrd: { name: 'Rejimen Renjer Diraja', ring: 'RRD', kelompok: T, unit: 'Kompeni Renjer B, Kem Bukit Gajah', beret: 0x23381c, beretName: 'hijau gelap', beretSah: false, bonus: { navigasi: 5, kecergasan: 2 }, desc: 'Infantri pelbagai kaum. Kuat dalam jejak dan hidup di hutan.',
    tugas: ['k_rrd_1', 'k_rrd_2'], khas: ['k_rrd_x', 'k_ramd_y'], minggu: ['KNTLH', 'TNCXU', 'KSTXH', 'PNCLU', 'TNXLH'], tempat: 'Tepi hutan dan sungai', alat: 'Parang, kompas, rakit', sosial: 'Malam budaya: ngajat, sumazau dan zapin', istiadat: 'Laungan rejimen "Agi Idup, Agi Ngelaban"', kerjaya: ['Penjejak hutan', 'Ketua rondaan renjer', 'Jurulatih jejak'] },
  rs: { name: 'Rejimen Sempadan', ring: 'RS', kelompok: T, unit: 'Kompeni Sempadan C, Kem Bukit Gajah', beret: 0x23381c, beretName: 'hijau gelap', beretSah: false, bonus: { navigasi: 3, disiplin: 3 }, desc: 'Ronda dan kawal sempadan darat bersama agensi lain.',
    tugas: ['k_rs_1', 'k_rs_2'], khas: ['k_rs_x', 'k_rrd_x'], minggu: ['KSTLH', 'TNCXU', 'KNTLH', 'PSCXU', 'TNXLH'], tempat: 'Pos pemerhatian dan pagar sempadan', alat: 'Binokular, radio, 4x4', sosial: 'Gotong-royong bersama penduduk kampung', istiadat: 'Perbarisan ulang tahun 12 Januari', kerjaya: ['Pemerhati sempadan', 'Ketua pos', 'Penyelaras agensi sempadan'] },
  kad: { name: 'Kor Armor Diraja', ring: 'KAD', kelompok: T, unit: 'Skuadron Latihan Armor, Kem Bukit Gajah', beret: 0x121212, beretName: 'hitam', beretSah: true, bonus: { kepimpinan: 3, navigasi: 3 }, desc: 'Kru kereta kebal dan kenderaan perisai.',
    tugas: ['k_kad_1', 'k_kad_2'], khas: ['k_kad_x', 'k_kad_y'], minggu: ['KXTLH', 'TSCXU', 'KXTLH', 'PTCXU', 'TXCLH'], tempat: 'Hangar kenderaan dan trek pemanduan', alat: 'Kereta kebal, 8x8, alat trek', sosial: 'Malam skuadron dan hari keluarga di hangar', istiadat: 'Lintas hormat berkenderaan', kerjaya: ['Pemandu kenderaan perisai', 'Penembak kereta kebal', 'Komander kereta kebal'] },
  rsd: { name: 'Rejimen Semboyan Diraja', ring: 'RSD', kelompok: B, unit: 'Trup Semboyan, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { kepimpinan: 2, disiplin: 3 }, desc: 'Radio, talian dan rangkaian. Tanpa semboyan, pasukan buta.',
    tugas: ['k_rsd_1', 'k_rsd_2'], khas: ['k_rsd_x', 'k_rsd_1'], minggu: ['KTCXH', 'TSCLU', 'KTXLG', 'PTCXU', 'TNCXH'], tempat: 'Pusat semboyan dan bukit antena', alat: 'Set radio, antena, gegelung wayar', sosial: 'Kelab radio amatur dan pertandingan kod', istiadat: 'Ulang tahun 15 November', kerjaya: ['Operator radio', 'Juruteknik rangkaian', 'Penyelia pusat semboyan'] },
  rajd: { name: 'Rejimen Askar Jurutera Diraja', ring: 'RAJD', kelompok: B, unit: 'Skuadron Medan Jurutera, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { kecergasan: 3, disiplin: 3 }, desc: 'Bina jambatan, jalan dan bekalan air; bantu mangsa bencana.',
    tugas: ['k_rajd_1', 'k_rajd_2'], khas: ['k_rajd_x', 'k_rajd_1'], minggu: ['KTCLH', 'TSCXU', 'KTXLH', 'PTCXU', 'TNXLH'], tempat: 'Tapak jambatan dan loji air', alat: 'Panel jambatan, pengesan logam, pam air', sosial: 'Projek komuniti di kampung', istiadat: 'Ulang tahun 22 April', kerjaya: ['Jurutera medan', 'Penyelia jambatan', 'Pegawai projek bantuan'] },
  rad: { name: 'Rejimen Artileri Diraja', ring: 'RAD', kelompok: B, unit: 'Bateri Latihan P, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { menembak: 5, kepimpinan: 1 }, desc: 'Kru meriam dan pemerhati. Kerja berpasukan dengan tepat.',
    tugas: ['k_rad_1', 'k_rad_2'], khas: ['k_rad_x', 'k_rad_1'], minggu: ['KTCLH', 'TXCLU', 'KTXLG', 'PTCXU', 'TSCXH'], tempat: 'Medan meriam', alat: 'Meriam 105 mm, teropong, papan kiraan', sosial: 'Majlis bateri dan bola tampar', istiadat: 'Meriam ialah panji-panji rejimen; tembakan hormat', kerjaya: ['Kru meriam', 'Pembidik', 'Komander meriam'] },
  kptd: { name: 'Kor Polis Tentera Diraja', ring: 'KPTD', kelompok: B, unit: 'Kompeni Polis Tentera, Kem Bukit Gajah', beret: 0x8a1c1c, beretName: 'merah', beretSah: true, bonus: { disiplin: 6 }, desc: 'Disiplin, lalu lintas, pengiring dan keselamatan kem.',
    tugas: ['k_kptd_1', 'k_kptd_2'], khas: ['k_kptd_x', 'k_kptd_1'], minggu: ['KTCLH', 'TSCXU', 'KTXLG', 'PTCXU', 'KTCLH'], tempat: 'Balai pengawal, simpang dan pintu utama', alat: 'Motosikal pengiring, wisel, kon', sosial: 'Larian bikers dan khidmat komuniti', istiadat: 'Pengiring tetamu kehormat', kerjaya: ['Penguat kuasa trafik', 'Pengiring motosikal', 'Penyiasat disiplin'] },
  krd: { name: 'Kor Risik Diraja', ring: 'KRD', kelompok: B, unit: 'Seksyen Maklumat, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { kepimpinan: 3, navigasi: 3 }, desc: 'Kumpul, semak dan terangkan maklumat kepada pemerintah.',
    tugas: ['k_krd_1', 'k_krd_2'], khas: ['k_krd_x', 'k_krd_1'], minggu: ['KTCLG', 'TNCXU', 'KTXLG', 'PTCXU', 'TNCXH'], tempat: 'Bilik gerakan', alat: 'Peta, papan maklumat, komputer', sosial: 'Kelab catur dan bahasa', istiadat: 'Ulang tahun 7 November', kerjaya: ['Penganalisis muda', 'Pentafsir imej', 'Ketua taklimat'] },
  kjljd: { name: 'Kor Jurutera Letrik dan Jentera Diraja', ring: 'KJLJD', kelompok: K, unit: 'Bengkel Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { disiplin: 3, kepimpinan: 2 }, desc: 'Baiki kenderaan, senjata dan elektronik supaya sentiasa siap.',
    tugas: ['k_kjljd_1', 'k_kjljd_2'], khas: ['k_kjljd_x', 'k_kjljd_1'], minggu: ['KTCLG', 'TTCXU', 'KTXLG', 'PTCXU', 'TTCLH'], tempat: 'Bengkel kenderaan', alat: 'Enjin, set perkakas, lori penarik', sosial: 'Kelab motosikal klasik', istiadat: 'Pameran kenderaan hari terbuka', kerjaya: ['Mekanik kenderaan', 'Juruteknik kanan', 'Penyelia bengkel'] },
  kpa: { name: 'Kor Perkhidmatan Am', ring: 'KPA', kelompok: K, unit: 'Seksyen Pentadbiran, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { kepimpinan: 3, disiplin: 3 }, desc: 'Gaji, rekod, pendidikan dan perhubungan awam.',
    tugas: ['k_kpa_1', 'k_kpa_2'], khas: ['k_kpa_x', 'k_kpa_1'], minggu: ['KTCLG', 'TTCXU', 'KTXLG', 'PTCXU', 'TTCLG'], tempat: 'Pejabat rekod dan studio media', alat: 'Komputer, kamera, fail', sosial: 'Kelab kebajikan dan pertandingan boling', istiadat: 'Juruacara dan jurugambar majlis', kerjaya: ['Kerani rekod', 'Pegawai media', 'Ketua kerani'] },
  kpd: { name: 'Kor Perkhidmatan Diraja', ring: 'KPD', kelompok: K, unit: 'Trup Pengangkutan dan Katering, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { disiplin: 3, kecergasan: 2 }, desc: 'Pemandu konvoi, tukang masak medan dan bomba tentera.',
    tugas: ['k_kpd_1', 'k_kpd_2'], khas: ['k_kpd_x', 'k_kpd_1'], minggu: ['KTCLG', 'TSCXU', 'KTXLG', 'PTCXU', 'TXCLH'], tempat: 'Dapur medan dan garaj lori', alat: 'Lori 3 tan, dapur medan, hos bomba', sosial: 'Pertandingan memasak antara unit', istiadat: 'Jamuan rasmi rejimen', kerjaya: ['Pemandu kenderaan tentera', 'Tukang masak medan', 'Ketua konvoi'] },
  kod: { name: 'Kor Ordnans Diraja', ring: 'KOD', kelompok: K, unit: 'Depoh Bekalan, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { disiplin: 5 }, desc: 'Simpan, kira dan keluarkan bekalan dengan tepat dan selamat.',
    tugas: ['k_kod_1', 'k_kod_2'], khas: ['k_kod_x', 'k_kod_1'], minggu: ['KTCLG', 'TTCXU', 'KTXLG', 'PTCXU', 'TTCLH'], tempat: 'Stor bekalan dan magazin latihan', alat: 'Troli, senarai stok, kunci berkembar', sosial: 'Hari sukan depoh', istiadat: 'Penyediaan kelengkapan perbarisan', kerjaya: ['Penjaga stor', 'Pemeriksa stok', 'Penyelia depoh'] },
  kkd: { name: 'Kor Kesihatan Diraja', ring: 'KKD', kelompok: K, unit: 'Rumah Sakit Medan, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { kepimpinan: 3, disiplin: 3 }, desc: 'Klinik kem, pertolongan cemas medan dan bantuan kemanusiaan.',
    tugas: ['k_kkd_1', 'k_kkd_2'], khas: ['k_kkd_x', 'k_kkd_1'], minggu: ['KTCLG', 'TSCXU', 'KTXLG', 'PTCXU', 'TTCLH'], tempat: 'Klinik dan khemah rawatan', alat: 'Beg rawatan, pengusung, ambulans', sosial: 'Derma darah dan klinik komuniti', istiadat: 'Ulang tahun 11 Mei', kerjaya: ['Pembantu perubatan', 'Paramedik medan', 'Penyelia wad'] },
  kagat: { name: 'Kor Agama Angkatan Tentera', ring: 'KAGAT', kelompok: K, unit: 'Pejabat Agama, Kem Bukit Gajah', beret: biru, beretName: 'biru tua', beretSah: false, bonus: { kepimpinan: 4, disiplin: 2 }, desc: 'Bimbingan rohani, kaunseling dan kebajikan warga kem.',
    tugas: ['k_kagat_1', 'k_kagat_2'], khas: ['k_kagat_x', 'k_kagat_1'], minggu: ['KTCLG', 'TTCXU', 'KTXLG', 'PTCXU', 'TTCLG'], tempat: 'Surau, masjid dan bilik kaunseling', alat: 'Kitab, sistem siar raya, pek bantuan', sosial: 'Kelas keluarga dan qasidah', istiadat: 'Bacaan doa perbarisan', kerjaya: ['Pembimbing agama', 'Kaunselor pasukan', 'Penyelaras kebajikan'] },
  aw: { name: 'Rejimen Askar Wataniah', ring: 'AW', kelompok: V, unit: 'Kompeni Wataniah Bukit Gajah', beret: 0x23381c, beretName: 'hijau gelap', beretSah: false, bonus: { kecergasan: 2, kepimpinan: 3 }, desc: 'Sukarelawan: kerja awam waktu siang, latihan petang dan hujung minggu.',
    tugas: ['k_aw_1', 'k_aw_2'], khas: ['k_aw_x', 'k_ramd_2'], minggu: ['TTTLU', 'TTTXU', 'TTTLU', 'TTTXU', 'TTTLU'], tempat: 'Tempat kerja awam dan padang latihan', alat: 'Pakaian kerja, beg latihan', sosial: 'Kelab bola kampung', istiadat: 'Ulang tahun 1 Jun', kerjaya: ['Anggota sukarelawan', 'Ketua seksyen Wataniah', 'Jurulatih Wataniah'] },
  tldm: { name: 'Tentera Laut Diraja Malaysia', ring: 'TLDM', kelompok: 'Perkhidmatan', unit: 'Detasmen Laut, Pangkalan Bukit Gajah', beret: 0x0f1626, beretName: 'biru laut', beretSah: false, bonus: { navigasi: 4, disiplin: 3 }, desc: 'Kelasi atau pegawai laut: geladak, anjungan dan menyelamat di laut.',
    tugas: ['laut_geladak', 'laut_jeti'], khas: ['laut_anjungan', 'laut_bakar', 'laut_selamat'], minggu: ['KTCLH', 'TXCLU', 'KTXLG', 'PTCXU', 'TXCLH'], tempat: 'Kapal latihan dan jeti', alat: 'Tali tambat, bot penyelamat, radar', sosial: 'Memancing dan bola jaring geladak', istiadat: 'Ulang tahun 27 April', kerjaya: ['Laskar geladak', 'Juruhaluan', 'Penyelia keselamatan kapal'] },
  tudm: { name: 'Tentera Udara Diraja Malaysia', ring: 'TUDM', kelompok: 'Perkhidmatan', unit: 'Detasmen Udara, Pangkalan Bukit Gajah', beret: 0x2a3a5a, beretName: 'biru udara', beretSah: false, bonus: { disiplin: 3, kepimpinan: 3 }, desc: 'Kru darat: marshaller, penyelenggaraan, kargo dan keselamatan landasan.',
    tugas: ['udara_marshal', 'udara_senggara'], khas: ['udara_kargo', 'udara_landasan'], minggu: ['KTCLG', 'TXCLU', 'KTXLG', 'PTCXU', 'TXCLH'], tempat: 'Hangar dan apron', alat: 'Tongkat marshaller, set perkakas, kargo', sosial: 'Kelab aeromodelling', istiadat: 'Ulang tahun 1 Jun', kerjaya: ['Marshaller', 'Juruteknik pesawat', 'Penyelia talian penerbangan'] },
};
export const KOR_TDM = (Object.keys(KOR) as Kor[]).filter(k => k !== 'tldm' && k !== 'tudm');
export const cabangOf = (k: Kor): Cabang => k === 'tldm' ? 'laut' : k === 'tudm' ? 'udara' : 'darat';

/** sub-units of the fictional camp for each corps; index 0 is the default */
const dua = (a: string, ad: string, b: string, bd: string) => [{ name: a, desc: ad }, { name: b, desc: bd }];
export const REJIMEN: Record<Kor, { name: string; desc: string }[]> = {
  ramd: dua('Kompeni A (RAMD), Kem Bukit Gajah', 'Kompeni senapang: hutan, bandar dan istiadat.', 'Kompeni Bantuan (RAMD), Kem Bukit Gajah', 'Mortar latihan, peninjau dan pengangkutan.'),
  rrd: dua('Kompeni Renjer B, Kem Bukit Gajah', 'Jejak dan rondaan hutan.', 'Platun Peninjau Renjer, Kem Bukit Gajah', 'Pemerhatian jauh dan panduan laluan.'),
  rs: dua('Kompeni Sempadan C, Kem Bukit Gajah', 'Rondaan pagar dan batu sempadan.', 'Pos Pemerhatian Bukit Lanjan', 'Menara dan pemeriksaan laluan (rekaan).'),
  kad: dua('Skuadron Latihan Armor, Kem Bukit Gajah', 'Kereta kebal latihan.', 'Trup Peninjau Beroda, Kem Bukit Gajah', 'Kenderaan perisai beroda 8x8.'),
  rsd: dua('Trup Semboyan, Kem Bukit Gajah', 'Radio dan talian markas.', 'Trup Rangkaian Medan, Kem Bukit Gajah', 'Stesen geganti di bukit.'),
  rajd: dua('Skuadron Medan Jurutera, Kem Bukit Gajah', 'Jambatan dan halangan.', 'Trup Bekalan Air, Kem Bukit Gajah', 'Loji air dan bantuan bencana.'),
  rad: dua('Bateri Latihan P, Kem Bukit Gajah', 'Meriam medan 105 mm.', 'Trup Pemerhati, Kem Bukit Gajah', 'Pemerhatian dan pembetulan latihan.'),
  kptd: dua('Kompeni Polis Tentera, Kem Bukit Gajah', 'Trafik dan disiplin.', 'Seksyen Siasatan, Kem Bukit Gajah', 'Siasatan kes dalam kem.'),
  krd: dua('Seksyen Maklumat, Kem Bukit Gajah', 'Bilik gerakan dan taklimat.', 'Seksyen Imej, Kem Bukit Gajah', 'Tafsiran gambar udara latihan.'),
  kjljd: dua('Bengkel Kem Bukit Gajah', 'Kenderaan beroda.', 'Trup Pemulihan, Kem Bukit Gajah', 'Menarik kenderaan tersadai.'),
  kpa: dua('Seksyen Pentadbiran, Kem Bukit Gajah', 'Gaji dan rekod.', 'Seksyen Media, Kem Bukit Gajah', 'Gambar, berita dan lawatan.'),
  kpd: dua('Trup Pengangkutan dan Katering, Kem Bukit Gajah', 'Konvoi dan dapur medan.', 'Seksyen Bomba Tentera, Kem Bukit Gajah', 'Kebakaran dan keselamatan.'),
  kod: dua('Depoh Bekalan, Kem Bukit Gajah', 'Pakaian dan kelengkapan.', 'Magazin Latihan, Kem Bukit Gajah', 'Simpanan selamat peluru latihan.'),
  kkd: dua('Rumah Sakit Medan, Kem Bukit Gajah', 'Klinik dan wad.', 'Trup Ambulans, Kem Bukit Gajah', 'Rawatan dan pemindahan mangsa.'),
  kagat: dua('Pejabat Agama, Kem Bukit Gajah', 'Surau, masjid dan kelas.', 'Unit Kaunseling, Kem Bukit Gajah', 'Kebajikan dan keluarga.'),
  aw: dua('Kompeni Wataniah Bukit Gajah', 'Latihan petang dan hujung minggu.', 'Platun Bencana Wataniah', 'Bantuan banjir komuniti.'),
  tldm: dua('Detasmen Laut, Pangkalan Bukit Gajah', 'Kapal latihan (rekaan).', 'Seksyen Bot, Pangkalan Bukit Gajah', 'Bot pantas dan menyelamat.'),
  tudm: dua('Detasmen Udara, Pangkalan Bukit Gajah', 'Talian penerbangan (rekaan).', 'Seksyen Kargo Udara, Pangkalan Bukit Gajah', 'Muatan dan bantuan udara.'),
};

/** pasukan bertugas yang perlukan kelayakan: menukar beret dan nama unit, bukan kor */
export type Pasukan = '' | 'para' | 'khas';
export const PASUKAN: Record<Exclude<Pasukan, ''>, { name: string; unit: string; beret: number; beretName: string; need: string; desc: string; sah: boolean }> = {
  para: { name: 'Pasukan Para', unit: 'Kompeni Para, Kem Bukit Gajah', beret: 0x6b1426, beretName: 'merah marun', need: 'para', desc: 'Atur gerak cepat melalui udara. Perlu Sayap Payung Terjun.', sah: true },
  khas: { name: 'Pasukan Khas', unit: 'Kompeni Khas, Kem Bukit Gajah', beret: 0x2c6b2c, beretName: 'hijau terang', need: 'komando', desc: 'Peninjauan dan menyelamat tebusan (latihan rekaan). Perlu lulus Pemilihan Pasukan Khas.', sah: false },
};
/** old corps names in saved games */
export function pindahKor(k: string): { kor: Kor; pasukan: Pasukan } {
  const m: Record<string, [Kor, Pasukan]> = { infantri: ['ramd', ''], armor: ['kad', ''], artileri: ['rad', ''], polis: ['kptd', ''], para: ['ramd', 'para'], khas: ['ramd', 'khas'] };
  if (k in KOR) return { kor: k as Kor, pasukan: '' }; const r = m[k] ?? ['ramd', '']; return { kor: r[0], pasukan: r[1] };
}
export const unitOf = (s: { kor: Kor; rejimen?: number; pasukan?: Pasukan }) => s.pasukan ? PASUKAN[s.pasukan].unit : (REJIMEN[s.kor][s.rejimen ?? 0] ?? REJIMEN[s.kor][0]).name;
export const beretOf = (s: { kor: Kor; pasukan?: Pasukan }) => s.pasukan ? PASUKAN[s.pasukan].beret : KOR[s.kor].beret;
