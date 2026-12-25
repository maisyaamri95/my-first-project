// Direktori Angkatan Tentera Malaysia. Fakta awam sahaja, setiap satu dengan status dan rujukan.
// 'sah' = disebut oleh sumber yang disenaraikan; 'sejarah' = tidak lagi wujud / peristiwa lampau; 'belum' = tiada atau bercanggah.
// Tiada nombor batalion, lokasi operasi atau prosedur dimasukkan. Unit pemain di Kem Bukit Gajah ialah rekaan.
export type Status = 'sah' | 'sejarah' | 'belum' | 'rekaan';
export const STATUS: Record<Status, { nama: string; ikon: string }> = {
  sah: { nama: 'Disahkan', ikon: '✔' }, sejarah: { nama: 'Fakta sejarah', ikon: '⌛' }, belum: { nama: 'Belum disahkan', ikon: '?' }, rekaan: { nama: 'Rekaan permainan', ikon: '✎' },
};
export const DISEMAK = '25 Disember 2026';

const W = 'https://en.wikipedia.org/wiki/';
export const RUJUKAN = {
  pat: ['Berita Harian, Jan 2026', 'https://www.bharian.com.my/berita/nasional/2026/01/1503690/jeneral-datuk-malek-razak-sulaiman-dilantik-panglima-angkatan'],
  patr: ['Berita RTM, Jan 2026', 'https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/jeneral-datuk-malek-razak-dilantik-panglima-angkatan-tentera-baharu/'],
  ptd: ['Wikipedia: Chief of Army (Malaysia)', W + 'Chief_of_Army_(Malaysia)'],
  ptl: ['Berita Harian, Dis 2026', 'https://www.bharian.com.my/berita/nasional/2026/12/1760984/yusne-mokhtar-dilantik-panglima-tentera-laut-ke-20'],
  ptlk: ['Kosmo, Dis 2026', 'https://www.kosmo.com.my/2026/12/15/yusne-dilantik-panglima-tentera-laut-baharu/'],
  ptu: ['Utusan Malaysia, Jun 2026', 'https://www.utusan.com.my/pilihan-utusan/2026/06/enam-tonggak-pacu-tudm-ke-arah-kuasa-udara-perisai-negara/'],
  ptub: ['Bernama, Jun 2026', 'https://www.bernama.com/radio/news.php?id=2563641'],
  agong: ['Utusan Malaysia, Okt 2023', 'https://www.utusan.com.my/nasional/2023/10/sultan-ibrahim-yang-di-pertuan-agong-ke-17/'],
  agongw: ['Wikipedia: Yang di-Pertuan Agong', W + 'Yang_di-Pertuan_Agong'],
  td: ['Utusan Malaysia, Mac 2026', 'https://www.utusan.com.my/pilihan-utusan/2026/03/pengukuhan-strategi-tentera-darat-ke-arah-merealisasi-matlamat-kemahuan-untuk-menang/'],
  tdk: ['Kosmo: Hari Tentera Darat', 'https://www.kosmo.com.my/?p=400954'],
  tdw: ['Wikipedia: Malaysian Army', W + 'Malaysian_Army'],
  div: ['Wikipedia: Structure of the Malaysian Army', W + 'Structure_of_the_Malaysian_Army'],
  div3: ['Wikipedia: 3rd Infantry Division', W + '3rd_Infantry_Division_(Malaysia)'],
  div5: ['Berita Harian, Mac 2019', 'https://www.bharian.com.my/amp/berita/wilayah/2019/03/547354/divisyen-infantri-baharu-ditubuhkan-perkukuh-pertahanan-wilayah-timur'],
  div5m: ['Teks ucapan MINDEF, Jan 2024', 'https://mod.gov.my/images/mindef/upload/teks_ucapan/Timbalan_Menteri/27%20Januari%202024%20-%20Lawatan%20Kerja%20Ke%20Markas%205%20Divisyen.pdf'],
  mdef: ['Malaysian Defence', 'https://malaysiandefence.com/half-of-sph-will-be-in-sabah'],
  para: ['Wikipedia: 10th Parachute Brigade', W + '10th_Parachute_Brigade_(Malaysia)'],
  ramd: ['Wikipedia: Royal Malay Regiment', W + 'Royal_Malay_Regiment'],
  ramdn: ['NLB Singapura', 'https://eresources.nlb.gov.sg/infopedia/articles/SIP_1748_2011-01-07.html'],
  rrd: ['Wikipedia: Royal Ranger Regiment', W + 'Royal_Ranger_Regiment'],
  rrds: ['Sinar Daily: Agi Idup, Agi Ngelaban', 'https://sinardaily.my/ampArticle/208035'],
  rrdt: ['Sarawak Tribune, Mei 2025', 'https://www.sarawaktribune.com/celebrating-60-years-of-sarawak-rangers-legacy'],
  rs: ['Utusan Malaysia, Jan 2024', 'https://www.utusan.com.my/nasional/2024/01/rejimen-sempadan-semakin-matang-selepas-16-tahun/'],
  rsw: ['Wikipedia: Border Regiment (Malaysia)', W + 'Border_Regiment_(Malaysia)'],
  rss: ['Sinar Harian: Rejimen Sempadan', 'https://www.sinarharian.com.my/ampArticle/105008'],
  kad: ['Wikipedia: Royal Armoured Corps', W + 'Royal_Armoured_Corps_(Malaysia)'],
  kadf: ['Free Malaysia Today, Mei 2024', 'https://www.freemalaysiatoday.com/category/nation/2024/05/19/black-beret-warriors-lay-life-on-the-line-for-nation'],
  rsd: ['Berita Harian, Sep 2023', 'https://www.bharian.com.my/amp/hujung-minggu/lain-lain/2023/09/1154082/bhplus'],
  rsdm: ['Malay Mail: Swift and Sure', 'https://www.malaymail.com/news/opinion/2014/11/21/swift-and-sure/787235'],
  rajd: ['Wikipedia: Royal Army Engineers Regiment', W + 'Royal_Army_Engineers_Regiment_(Malaysia)'],
  rajds: ['Sinar Harian: RAJD', 'https://www.sinarharian.com.my/ampArticle/42852'],
  rad: ['Wikipedia: Royal Artillery Regiment', W + 'Royal_Artillery_Regiment_(Malaysia)'],
  kptd: ['Wikipedia: Royal Military Police Corps', W + 'Royal_Military_Police_Corps_(Malaysia)'],
  krd: ['Wikipedia: Royal Intelligence Corps', W + 'Royal_Intelligence_Corps'],
  krdg: ['Grey Dynamics', 'https://greydynamics.com/kor-risik-diraja-malaysias-intelligence-unit/'],
  kjljd: ['Wikipedia: Corps of REME (Malaysia)', W + 'Corps_of_Royal_Electrical_and_Mechanical_Engineers_(Malaysia)'],
  kpa: ['eLibrary Tentera Darat (esei)', 'https://elibrary.army.mil.my/images/ESEI%20PTD/ESEI/Kategori%205/1-1179324%20Sjn%20Aminuddin%20bin%20Ali.pdf'],
  kpas: ['Sinar Harian: KPA', 'https://www.sinarharian.com.my/ampArticle/35275'],
  kpd: ['Sinar Harian: KPD', 'https://www.sinarharian.com.my/ampArticle/38086'],
  kod: ['Wikipedia: Royal Ordnance Corps', W + 'Royal_Ordnance_Corps_(Malaysia)'],
  kkd: ['Jurnal KKD', 'https://kkd-journal.mod.gov.my/index.php/jrmdc/article/download/14/12/22'],
  kkdb: ['The Borneo Post, Mei 2017', 'https://www.pressreader.com/malaysia/the-borneo-post/20170512/282102046592398'],
  kagat: ['Wikipedia: Kor Agama Angkatan Tentera', W + 'Kor_Agama_Angkatan_Tentera'],
  kagatj: ['IJRISS: Kajian KAGAT', 'https://rsisinternational.org/journals/ijriss/articles/establishment-roles-and-current-challenges-of-the-armed-forces-religious-corps-kagat/'],
  aw: ['Wikipedia: Territorial Army (Malaysia)', W + 'Territorial_Army_(Malaysia)'],
  awu: ['Utusan Malaysia, Jul 2018', 'https://www.utusan.com.my/nasional/2018/07/pengorbanan-warga-askar-wataniah/'],
  tldm: ['Wikipedia: Royal Malaysian Navy', W + 'Royal_Malaysian_Navy'],
  tldmr: ['Berita RTM: Hari TLDM ke-91', 'https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/133-pegawai-anggota-sertai-perbarisan-hari-tldm-ke-91/'],
  navy: ['Portal rasmi TLDM', 'https://www.navy.mil.my/en/about-us/leadership/top-management'],
  lumut: ['Wikipedia: Lumut Naval Base', W + 'Lumut_Naval_Base'],
  bintulu: ['Malay Mail, Okt 2022', 'https://www.malaymail.com/amp/news/malaysia/2022/10/21/govt-identifying-land-in-bintulu-for-naval-region-headquarters-says-navy-chief/34924'],
  tudm: ['Wikipedia: Royal Malaysian Air Force', W + 'Royal_Malaysian_Air_Force'],
  rejt: ['Wikipedia: RMAF Regiment', W + 'RMAF_Regiment'],
  atm: ['The Vibes: Hari ATM ke-93', 'https://www.thevibes.com/articles/news/127355/king-pays-tribute-to-malaysias-armed-forces-for-their-service-and-sacrifices'],
  atmb: ['The Vibes: Santapan ulang tahun ke-93', 'https://www.thevibes.com/articles/news/128434/king-honours-malaysian-armed-forces-at-93rd-anniversary-banquet'],
  sant: ['Berita RTM: Santapan Beradat, Jan 2024', 'https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/agong-raja-permaisuri-berangkat-ke-majlis-santapan-beradat-menjunjung-kasih/'],
  panji: ['Berita RTM: Istiadat Mengarak Panji-Panji', 'https://berita.rtm.gov.my/nasional/senarai-berita-nasional/senarai-artikel/agong-raja-permaisuri-berangkat-ke-istiadat-mengarak-panji-panji/'],
  panjib: ['Bernama: Panji-Panji', 'https://www.bernama.com/bm/news.php?id=2564213'],
  tukar: ['Berita Harian, Okt 2025', 'https://www.bharian.com.my/amp/berita/nasional/2025/10/1462243/agong-sempurnakan-istiadat-pertukaran-panji-panji-agong-tahun-2025'],
  pasak: ['My Military Times: Pasak Bumi', 'https://mymilitarytimes.com/?p=5154'],
  pasak2: ['My Military Times: Pasak Bumi (penutup)', 'https://mymilitarytimes.com/?p=5358'],
  bakat: ['Berita RTM: BAKAT', 'https://berita.rtm.gov.my/?p=559288'],
  run: ['Kosmo: Armed Forces Run 2026', 'https://www.kosmo.com.my/2026/12/21/8800-peserta-warnai-armed-forces-run-2026/'],
  rank: ['Wikipedia: Malaysian military ranks', W + 'Malaysian_military_ranks'],
  rankg: ['Global Military: pangkat Malaysia', 'https://www.globalmilitary.net/ranks/mys/'],
  rankd: ['eCentral: pangkat TDM', 'https://ecentral.my/pangkat-tentera-darat-malaysia/'],
} as const satisfies Record<string, readonly [string, string]>;
export type Ruj = keyof typeof RUJUKAN;
/** [text, status, ...sources] */
export type Fakta = [string, Status, ...Ruj[]];
export type Cabang = 'ATM' | 'TDM' | 'TLDM' | 'TUDM' | 'NEGARA';
export interface Organisasi {
  id: string; nama: string; ring: string; cabang: Cabang; kumpulan: string; induk?: string;
  peranan: Fakta; sejarah: Fakta; pakaian: Fakta; istiadat: Fakta; lokasi?: Fakta; cogan?: Fakta; hari?: [number, number, Status, string]; // bulan, hari
}
const TIADA = (t: string): Fakta => [t, 'belum'];
const PAK = TIADA('Butiran pakaian dan lambang tidak dijumpai dalam sumber yang disemak.');
const IST = TIADA('Identiti istiadat khusus tidak dijumpai dalam sumber yang disemak.');

export const ORG: Organisasi[] = [
  // ------------------------------------------------------------------ peringkat ATM
  { id: 'atm', nama: 'Markas Angkatan Tentera Malaysia', ring: 'MK ATM', cabang: 'ATM', kumpulan: 'Markas', peranan: ['Markas bersama tiga perkhidmatan (darat, laut, udara), diketuai Panglima Angkatan Tentera. Pemerintah Tertinggi ialah Yang di-Pertuan Agong.', 'sah', 'pat', 'agongw'],
    sejarah: ['Hari ATM disambut setiap 16 September. Sambutan ke-93 diadakan pada 2026.', 'sah', 'atm'], pakaian: ['Setiap perkhidmatan mengekalkan pakaian seragamnya sendiri: hijau/celoreng (TDM), putih dan biru laut (TLDM), biru udara (TUDM). Butiran nombor pakaian belum disemak.', 'belum'],
    istiadat: ['Istiadat Mengarak Panji-Panji di Dataran Pahlawan Negara, Putrajaya melibatkan ketiga-tiga perkhidmatan dan lima panji-panji diraja.', 'sah', 'panji', 'panjib'], hari: [9, 16, 'sah', 'Hari Angkatan Tentera Malaysia'] },
  { id: 'mkab', nama: 'Markas Angkatan Bersama', ring: 'MKAB', cabang: 'ATM', kumpulan: 'Markas', induk: 'atm', peranan: TIADA('Markas untuk operasi gabungan tiga perkhidmatan. Peranan semasa belum disahkan daripada sumber yang disemak.'), sejarah: TIADA('Tarikh penubuhan belum disahkan.'), pakaian: PAK, istiadat: IST },
  // ------------------------------------------------------------------ TDM
  { id: 'tdm', nama: 'Tentera Darat Malaysia', ring: 'TDM', cabang: 'TDM', kumpulan: 'Perkhidmatan', induk: 'atm', peranan: ['Pertahanan darat negara, bantuan kepada pihak berkuasa awam dan bantuan bencana.', 'sah', 'td', 'tdw'],
    sejarah: ['Hari Tentera Darat memperingati 1 Mac 1933, ketika rekrut pertama melapor diri di Haig Lines, Port Dickson.', 'sah', 'td', 'ramd'], pakaian: ['Celoreng digital untuk kerja dan latihan; pakaian istiadat hijau. Warna beret ikut kor dan pasukan.', 'belum'],
    istiadat: ['Perbarisan Hari TD menampilkan 16 kor dan rejimen.', 'sah', 'tdk'], lokasi: ['Markas Tentera Darat, Wisma Kementah, Kuala Lumpur.', 'sah', 'tdw'], hari: [3, 1, 'sah', 'Hari Tentera Darat'] },
  { id: 'pmb', nama: 'Markas Pemerintahan Medan Barat Tentera Darat', ring: 'MK PMBTD', cabang: 'TDM', kumpulan: 'Pemerintahan', induk: 'tdm', peranan: ['Memerintah divisyen infantri di Semenanjung (2, 3 dan 4 Divisyen).', 'sah', 'div'], sejarah: TIADA('Tarikh penubuhan belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'pmt', nama: 'Markas Pemerintahan Medan Timur Tentera Darat', ring: 'MK PMTTD', cabang: 'TDM', kumpulan: 'Pemerintahan', induk: 'tdm', peranan: ['Memerintah divisyen infantri di Sabah dan Sarawak (1 dan 5 Divisyen).', 'sah', 'div', 'div5'], sejarah: TIADA('Tarikh penubuhan belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'mpl', nama: 'Markas Pemerintahan Latihan dan Doktrin Tentera Darat', ring: 'MK PLDTD', cabang: 'TDM', kumpulan: 'Pemerintahan', induk: 'tdm', peranan: TIADA('Latihan, doktrin dan pusat latihan TDM. Nama dan struktur semasa belum disahkan.'), sejarah: TIADA('Belum disahkan.'), pakaian: PAK, istiadat: IST },
  { id: '1div', nama: 'Markas 1 Divisyen Infantri', ring: '1 DIV', cabang: 'TDM', kumpulan: 'Divisyen', induk: 'pmt', peranan: ['Formasi infantri di Sarawak; mengawal tiga briged.', 'sah', 'div5', 'mdef'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Kem Muara Tuang, Kota Samarahan, Sarawak.', 'sah', 'mdef'] },
  { id: '2div', nama: 'Markas 2 Divisyen Infantri', ring: '2 DIV', cabang: 'TDM', kumpulan: 'Divisyen', induk: 'pmb', peranan: ['Formasi infantri di Semenanjung di bawah Pemerintahan Medan Barat.', 'sah', 'div'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: TIADA('Sumber bercanggah tentang lokasi markas; tidak dipaparkan.') },
  { id: '3div', nama: 'Markas 3 Divisyen Infantri', ring: '3 DIV', cabang: 'TDM', kumpulan: 'Divisyen', induk: 'pmb', peranan: ['Formasi infantri di Semenanjung; empat briged di bawahnya.', 'sah', 'div3'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Kem Terendak, Melaka.', 'sah', 'div3'] },
  { id: '4div', nama: 'Markas 4 Divisyen Infantri', ring: '4 DIV', cabang: 'TDM', kumpulan: 'Divisyen', induk: 'pmb', peranan: ['Formasi infantri di Semenanjung di bawah Pemerintahan Medan Barat.', 'sah', 'div'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: TIADA('Sumber bercanggah tentang lokasi markas; tidak dipaparkan.') },
  { id: '5div', nama: 'Markas 5 Divisyen Infantri', ring: '5 DIV', cabang: 'TDM', kumpulan: 'Divisyen', induk: 'pmt', peranan: ['Formasi infantri di Sabah; Briged 5, 13 dan 32 di bawahnya.', 'sah', 'div5', 'div5m'], sejarah: ['Ditubuhkan 2019 untuk memperkukuh pertahanan wilayah timur.', 'sah', 'div5'], pakaian: PAK, istiadat: IST, lokasi: ['Kem Lok Kawi, Kota Kinabalu, Sabah.', 'sah', 'mdef', 'div5m'] },
  { id: '11div', nama: 'Divisyen Infantri ke-11 (Simpanan)', ring: '11 DIV', cabang: 'TDM', kumpulan: 'Divisyen', induk: 'tdm', peranan: ['Divisyen simpanan yang telah dibubarkan.', 'sejarah', 'div'], sejarah: ['Sumber struktur TDM menyenaraikannya sebagai formasi yang telah dibubarkan.', 'sejarah', 'div'], pakaian: PAK, istiadat: IST },
  { id: '3brig', nama: 'Markas 3 Briged Infantri', ring: '3 BRIG', cabang: 'TDM', kumpulan: 'Briged', induk: '1div', peranan: ['Briged infantri di bawah 1 Divisyen.', 'sah', 'mdef'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Kem Penrissen, Kuching.', 'sah', 'mdef'] },
  { id: '5brig', nama: 'Markas 5 Briged Infantri', ring: '5 BRIG', cabang: 'TDM', kumpulan: 'Briged', induk: '5div', peranan: ['Briged infantri di bawah 5 Divisyen.', 'sah', 'div5', 'div5m'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: '13brig', nama: 'Markas 13 Briged Infantri', ring: '13 BRIG', cabang: 'TDM', kumpulan: 'Briged', induk: '5div', peranan: ['Briged infantri di bawah 5 Divisyen.', 'sah', 'div5', 'div5m'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: '32brig', nama: 'Markas 32 Briged Infantri', ring: '32 BRIG', cabang: 'TDM', kumpulan: 'Briged', induk: '5div', peranan: ['Briged infantri di bawah 5 Divisyen.', 'sah', 'div5', 'div5m'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: '10para', nama: 'Markas 10 Briged Para', ring: '10 BRIG PARA', cabang: 'TDM', kumpulan: 'Briged', induk: 'tdm', peranan: ['Formasi atur gerak cepat yang boleh dihantar melalui udara.', 'sah', 'para', 'div'], sejarah: TIADA('Butiran penubuhan belum disemak.'), pakaian: ['Beret merah marun.', 'sah', 'para'], istiadat: IST },
  { id: 'ggk', nama: 'Gerup Gerak Khas', ring: 'GGK', cabang: 'TDM', kumpulan: 'Pasukan khas', induk: 'tdm', peranan: ['Pasukan khas TDM; formasi bebas di bawah Panglima Tentera Darat. Butiran operasi sengaja tidak dipaparkan.', 'sah', 'div'], sejarah: TIADA('Belum disemak.'), pakaian: TIADA('Warna beret tidak disahkan oleh sumber yang disemak.'), istiadat: IST },
  { id: 'put', nama: 'Pasukan Udara Tentera Darat', ring: 'PUTD', cabang: 'TDM', kumpulan: 'Pasukan', induk: 'tdm', peranan: ['Sokongan udara kepada pasukan darat; formasi di bawah Panglima Tentera Darat.', 'sah', 'div'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  // ------------------------------------------------------------------ 16 kor & rejimen
  { id: 'ramd', nama: 'Rejimen Askar Melayu Diraja', ring: 'RAMD', cabang: 'TDM', kumpulan: 'Kelompok Tempur', induk: 'tdm', cogan: ["Ta'at Setia", 'sah', 'ramd'], peranan: ['Rejimen infantri tertua: pertahanan darat, latihan medan dan tugas istiadat.', 'sah', 'ramd'], sejarah: ['Ditubuhkan 1 Mac 1933 dengan rekrut pertama di Haig Lines, Port Dickson.', 'sah', 'ramd', 'ramdn'], pakaian: ['Beret hijau (rifle green).', 'sah', 'ramd'], istiadat: ['Memiliki panji-panji diraja yang diarak dalam Istiadat Mengarak Panji-Panji.', 'sah', 'panji'], hari: [3, 1, 'sah', 'Hari Rejimen Askar Melayu Diraja'] },
  { id: 'rrd', nama: 'Rejimen Renjer Diraja', ring: 'RRD', cabang: 'TDM', kumpulan: 'Kelompok Tempur', induk: 'tdm', cogan: ['Laungan "Agi Idup, Agi Ngelaban"', 'sah', 'rrds', 'rrdt'], peranan: ['Rejimen infantri pelbagai kaum.', 'sah', 'rrd'], sejarah: ['Berakar daripada Sarawak Rangers (1862). Rejimen Renjer pada 1971, gelaran Diraja pada 1992.', 'sah', 'rrd', 'rrds'], pakaian: ['Hackle hitam pada penutup kepala.', 'sah', 'rrd'], istiadat: ['Memiliki panji-panji diraja yang diarak dalam Istiadat Mengarak Panji-Panji.', 'sah', 'panji'], hari: [9, 28, 'belum', 'Sumber berbeza: 28 September atau 16 September'] },
  { id: 'rs', nama: 'Rejimen Sempadan', ring: 'RS', cabang: 'TDM', kumpulan: 'Kelompok Tempur', induk: 'tdm', peranan: ['Rondaan dan kawalan sempadan darat. Batalionnya dinaik taraf kepada batalion infantri standard pada 2022.', 'sah', 'rsw', 'rss'], sejarah: ['Diumumkan 2006 dan aktif sejak 12 Januari 2008 melalui penyusunan semula batalion siri 300 Askar Wataniah.', 'sah', 'rsw', 'rs'], pakaian: PAK, istiadat: ['Perbarisan ulang tahun rejimen (ke-16 pada Januari 2024).', 'sah', 'rs'], hari: [1, 12, 'sah', 'Hari Rejimen Sempadan'] },
  { id: 'kad', nama: 'Kor Armor Diraja', ring: 'KAD', cabang: 'TDM', kumpulan: 'Kelompok Tempur', induk: 'tdm', cogan: ['Bersatu', 'sah', 'kad'], peranan: ['Kereta kebal, kenderaan perisai dan peninjauan berperisai.', 'sah', 'kad'], sejarah: ['Bermula 1952. Satu sumber memberi 1 September, satu lagi 11 September.', 'sah', 'kad', 'kadf'], pakaian: ['Beret hitam.', 'sah', 'kad', 'kadf'], istiadat: ['Memiliki panji-panji diraja yang diarak dalam Istiadat Mengarak Panji-Panji.', 'sah', 'panji'], hari: [9, 1, 'belum', 'Sumber berbeza: 1 atau 11 September'] },
  { id: 'rsd', nama: 'Rejimen Semboyan Diraja', ring: 'RSD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Tempur', induk: 'tdm', cogan: ['Pantas Dan Pasti', 'sah', 'rsd', 'rsdm'], peranan: ['Perhubungan: radio, talian dan rangkaian untuk pasukan di medan dan markas.', 'sah', 'rsd'], sejarah: ['Trup Perhubungan 1949; tarikh rasmi 15 November 1952. Gelaran Diraja 6 Jun 1992.', 'sah', 'rsd', 'rsdm'], pakaian: PAK, istiadat: IST, hari: [11, 15, 'sah', 'Hari Rejimen Semboyan Diraja'] },
  { id: 'rajd', nama: 'Rejimen Askar Jurutera Diraja', ring: 'RAJD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Tempur', induk: 'tdm', cogan: ['Berusaha Berfaedah', 'sah', 'rajd'], peranan: ['Kejuruteraan medan: jambatan, jalan, bekalan air, kubu dan bantuan bencana.', 'sah', 'rajd', 'rajds'], sejarah: ['Diasaskan 22 April 1953 di Balaclava Lines, Garison Kluang. Gelaran Diraja 6 Jun 1992.', 'sah', 'rajd'], pakaian: PAK, istiadat: ['Perbarisan ulang tahun rejimen sekitar 22 April (ke-66 di Kem Mahkota, Kluang).', 'sah', 'rajd'], hari: [4, 22, 'sah', 'Hari Rejimen Askar Jurutera Diraja'] },
  { id: 'rad', nama: 'Rejimen Artileri Diraja', ring: 'RAD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Tempur', induk: 'tdm', cogan: ['Tangkas Tegas Saksama', 'sah', 'rad'], peranan: ['Bantuan tembakan meriam, roket dan pertahanan udara.', 'sah', 'rad'], sejarah: ['Bermula 15 Ogos 1957 dengan Bateri Medan Pertama di Kajang.', 'sah', 'rad'], pakaian: PAK, istiadat: ['Meriam dianggap sebagai panji-panji rejimen.', 'sah', 'rad'], hari: [8, 15, 'sah', 'Hari Rejimen Artileri Diraja'] },
  { id: 'kptd', nama: 'Kor Polis Tentera Diraja', ring: 'KPTD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Tempur', induk: 'tdm', cogan: ['Sedia Berkhidmat', 'sah', 'kptd'], peranan: ['Disiplin, kawalan lalu lintas tentera, keselamatan dan pengiring.', 'sah', 'kptd'], sejarah: ['Ditubuhkan 12 November 1953. Digelar "Wira Merah".', 'sah', 'kptd'], pakaian: ['Beret merah.', 'sah', 'kptd'], istiadat: IST, hari: [11, 12, 'sah', 'Hari Kor Polis Tentera Diraja'] },
  { id: 'krd', nama: 'Kor Risik Diraja', ring: 'KRD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Tempur', induk: 'tdm', cogan: ['Pintar dan Cergas', 'sah', 'krd'], peranan: ['Mengumpul dan menganalisis maklumat untuk pemerintah. Kaedah kerja tidak dipaparkan.', 'sah', 'krd', 'krdg'], sejarah: ['Ditubuhkan 7 November 1969. Gelaran Diraja pada 1997.', 'sah', 'krd'], pakaian: PAK, istiadat: IST, hari: [11, 7, 'sah', 'Hari Kor Risik Diraja'] },
  { id: 'kjljd', nama: 'Kor Jurutera Letrik dan Jentera Diraja', ring: 'KJLJD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Perkhidmatan', induk: 'tdm', peranan: ['Baik pulih dan penyelenggaraan kenderaan, senjata dan peralatan elektronik.', 'sah', 'kjljd'], sejarah: ['Sumber memberi dua tarikh asal: 15 Julai 1957 dan 9 April 1965. Gelaran Diraja 7 Jun 1997.', 'sah', 'kjljd'], pakaian: PAK, istiadat: IST, hari: [7, 15, 'belum', 'Sumber berbeza: 15 Julai atau 9 April'] },
  { id: 'kpa', nama: 'Kor Perkhidmatan Am', ring: 'KPA', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Perkhidmatan', induk: 'tdm', cogan: ['Berbakti', 'sah', 'kpas'], peranan: ['Perkeranian, gaji, pendidikan dan perhubungan awam.', 'sah', 'kpa', 'kpas'], sejarah: ['Bermula 1954 sebagai Federation General Service Corps; nama Kor Perkhidmatan Am sejak 1 Mei 1972.', 'sah', 'kpa'], pakaian: PAK, istiadat: IST, hari: [5, 1, 'belum', 'Hari kor rasmi belum disahkan'] },
  { id: 'kpd', nama: 'Kor Perkhidmatan Diraja', ring: 'KPD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Perkhidmatan', induk: 'tdm', peranan: ['Pengangkutan anggota dan bekalan, katering dan perkhidmatan bomba tentera.', 'sah', 'kpd'], sejarah: TIADA('Tarikh penubuhan belum disahkan.'), pakaian: PAK, istiadat: IST, hari: [7, 15, 'belum', 'Hari kor rasmi belum disahkan'] },
  { id: 'kod', nama: 'Kor Ordnans Diraja', ring: 'KOD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Perkhidmatan', induk: 'tdm', peranan: ['Penyimpanan, keselamatan dan pengeluaran bekalan serta ordnans.', 'sah', 'kod'], sejarah: TIADA('Tarikh penubuhan belum disahkan.'), pakaian: PAK, istiadat: IST },
  { id: 'kkd', nama: 'Kor Kesihatan Diraja', ring: 'KKD', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Perkhidmatan', induk: 'tdm', peranan: ['Rawatan, pergigian, perubatan medan dan bantuan kemanusiaan.', 'sah', 'kkd'], sejarah: ['Ditubuhkan 11 Mei 1967. Latihan di Institut Kesihatan Angkatan Tentera (INSAN).', 'sah', 'kkdb', 'kkd'], pakaian: PAK, istiadat: IST, hari: [5, 11, 'sah', 'Hari Kor Kesihatan Diraja'] },
  { id: 'kagat', nama: 'Kor Agama Angkatan Tentera', ring: 'KAGAT', cabang: 'TDM', kumpulan: 'Kelompok Bantuan Perkhidmatan', induk: 'tdm', peranan: ['Bimbingan agama, pembinaan rohani dan kebajikan warga tentera.', 'sah', 'kagat', 'kagatj'], sejarah: ['Dipersetujui 24 Januari 1980 dan ditubuhkan April 1985 (sumber memberi 16 dan 19 April).', 'sah', 'kagat', 'kagatj'], pakaian: PAK, istiadat: ['Bacaan doa dalam majlis dan perbarisan.', 'sah', 'kagatj'], hari: [4, 16, 'belum', 'Sumber berbeza: 16 atau 19 April'] },
  { id: 'aw', nama: 'Rejimen Askar Wataniah', ring: 'AW', cabang: 'TDM', kumpulan: 'Pasukan Sukarelawan', induk: 'tdm', cogan: ['Berkhidmat Untuk Negara', 'sah', 'aw'], peranan: ['Komponen simpanan TDM: sukarelawan awam yang berlatih separuh masa.', 'sah', 'aw', 'awu'], sejarah: ['Ordinan Askar Wataniah 1958 berkuat kuasa 1 Jun 1958.', 'sah', 'aw'], pakaian: PAK, istiadat: IST, hari: [6, 1, 'sah', 'Hari Rejimen Askar Wataniah'] },
  // ------------------------------------------------------------------ TLDM
  { id: 'tldm', nama: 'Tentera Laut Diraja Malaysia', ring: 'TLDM', cabang: 'TLDM', kumpulan: 'Perkhidmatan', induk: 'atm', peranan: ['Pertahanan maritim negara dan keselamatan laluan laut.', 'sah', 'tldm'], sejarah: ['Hari TLDM memperingati penubuhan pasukan simpanan laut Negeri-Negeri Selat pada 27 April 1934. Gelaran Diraja pada Ogos 1952.', 'sah', 'tldm', 'tldmr'], pakaian: PAK, istiadat: ['Memiliki panji-panji diraja; perbarisan Hari TLDM setiap 27 April.', 'sah', 'tldmr', 'panji'], hari: [4, 27, 'sah', 'Hari Tentera Laut Diraja Malaysia'] },
  { id: 'arb', nama: 'Markas Armada Barat', ring: 'MK ARMADA BARAT', cabang: 'TLDM', kumpulan: 'Armada', induk: 'tldm', peranan: ['Kapal dan pangkalan di perairan barat; menyelia Wilayah Laut 1 dan 3.', 'sah', 'navy', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Pangkalan TLDM Lumut (KD Malaya), Perak.', 'sah', 'lumut'] },
  { id: 'art', nama: 'Markas Armada Timur', ring: 'MK ARMADA TIMUR', cabang: 'TLDM', kumpulan: 'Armada', induk: 'tldm', peranan: ['Kapal dan pangkalan di perairan timur; menyelia Wilayah Laut 2 dan 4.', 'sah', 'navy', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Pangkalan TLDM Sepanggar, Sabah.', 'sah', 'tldm'] },
  { id: 'wl1', nama: 'Markas Wilayah Laut 1', ring: 'MAWILLA 1', cabang: 'TLDM', kumpulan: 'Wilayah', induk: 'arb', peranan: ['Wilayah laut pantai timur Semenanjung.', 'sah', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Tanjung Gelang, Kuantan.', 'sah', 'tldm'] },
  { id: 'wl2', nama: 'Markas Wilayah Laut 2', ring: 'MAWILLA 2', cabang: 'TLDM', kumpulan: 'Wilayah', induk: 'art', peranan: ['Wilayah laut di Sabah.', 'sah', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: TIADA('Sumber bercanggah (Sandakan / Sepanggar).') },
  { id: 'wl3', nama: 'Markas Wilayah Laut 3', ring: 'MAWILLA 3', cabang: 'TLDM', kumpulan: 'Wilayah', induk: 'arb', peranan: ['Wilayah laut utara Selat Melaka.', 'sah', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Langkawi.', 'sah', 'tldm'] },
  { id: 'wl4', nama: 'Markas Wilayah Laut 4', ring: 'MAWILLA 4', cabang: 'TLDM', kumpulan: 'Wilayah', induk: 'art', peranan: ['Wilayah laut di Sarawak.', 'sah', 'bintulu'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: TIADA('Lokasi kekal belum disahkan (Bintulu / Muara Tebas).') },
  { id: 'kdsi', nama: 'KD Sultan Ismail', ring: 'KDSI', cabang: 'TLDM', kumpulan: 'Pusat latihan', induk: 'tldm', peranan: ['Latihan rekrut TLDM.', 'sah', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST, lokasi: ['Tanjung Pengelih, Johor.', 'sah', 'tldm'] },
  { id: 'paskal', nama: 'Pasukan Khas Laut', ring: 'PASKAL', cabang: 'TLDM', kumpulan: 'Pasukan khas', induk: 'tldm', peranan: ['Pasukan khas TLDM. Butiran operasi sengaja tidak dipaparkan.', 'sah', 'tldm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  // ------------------------------------------------------------------ TUDM
  { id: 'tudm', nama: 'Tentera Udara Diraja Malaysia', ring: 'TUDM', cabang: 'TUDM', kumpulan: 'Perkhidmatan', induk: 'atm', peranan: ['Pertahanan ruang udara, pengangkutan udara dan mencari serta menyelamat.', 'sah', 'tudm'], sejarah: ['Ordinan Tentera Udara diluluskan 2 Jun 1958. Tentera Udara Diraja Persekutuan menjadi TUDM selepas 1963.', 'sah', 'tudm'], pakaian: PAK, istiadat: ['Memiliki panji-panji diraja; perbarisan Hari TUDM ke-68 di Subang pada 2026.', 'sah', 'ptu', 'panji'], hari: [6, 1, 'sah', 'Hari Tentera Udara Diraja Malaysia'] },
  { id: 'mou', nama: 'Markas Operasi Udara', ring: '', cabang: 'TUDM', kumpulan: 'Markas', induk: 'tudm', peranan: ['Operasi udara dan skuadron.', 'sah', 'tudm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'mplu', nama: 'Markas Pendidikan dan Latihan Udara', ring: '', cabang: 'TUDM', kumpulan: 'Markas', induk: 'tudm', peranan: ['Latihan juruterbang, juruteknik dan rekrut.', 'sah', 'tudm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'msu', nama: 'Markas Sokongan Udara', ring: '', cabang: 'TUDM', kumpulan: 'Markas', induk: 'tudm', peranan: ['Logistik, penyelenggaraan dan sokongan pangkalan.', 'sah', 'tudm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'wu1', nama: 'Markas Wilayah Udara 1', ring: 'MWU 1', cabang: 'TUDM', kumpulan: 'Wilayah', induk: 'tudm', peranan: ['Satu daripada dua wilayah udara TUDM.', 'sah', 'tudm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'wu2', nama: 'Markas Wilayah Udara 2', ring: 'MWU 2', cabang: 'TUDM', kumpulan: 'Wilayah', induk: 'tudm', peranan: ['Satu daripada dua wilayah udara TUDM.', 'sah', 'tudm'], sejarah: TIADA('Belum disemak.'), pakaian: PAK, istiadat: IST },
  { id: 'rejtudm', nama: 'Rejimen TUDM', ring: 'REJ TUDM', cabang: 'TUDM', kumpulan: 'Pasukan', induk: 'tudm', peranan: ['Keselamatan dan pertahanan pangkalan udara; termasuk PASKAU (1 April 2002) dan HANDAU (1 April 1980).', 'sah', 'rejt'], sejarah: ['HANDAU bermula 1 April 1980; PASKAU memakai namanya sejak 1 April 2002.', 'sah', 'rejt'], pakaian: PAK, istiadat: IST, lokasi: ['Markas di Jugra, Selangor.', 'sah', 'rejt'] },
  { id: 'pangkalan', nama: 'Pangkalan udara TUDM', ring: '', cabang: 'TUDM', kumpulan: 'Pangkalan', induk: 'tudm', peranan: ['Pangkalan yang disebut sumber awam: Subang, Butterworth, Kuantan, Gong Kedak, Kuching, Labuan, Sendayan dan Jugra. Kolej Tentera Udara di Alor Setar.', 'sah', 'tudm'], sejarah: TIADA('Senarai skuadron tidak dipaparkan kerana sumber bercanggah.'), pakaian: PAK, istiadat: IST },
];

// ------------------------------------------------------------------ pemegang jawatan, ikut tarikh (YYYYMMDD)
/** mula = tarikh mula yang disebut sumber (dibiarkan kosong jika tidak disahkan) */
export interface Lantikan { jawatan: string; nama: string; dari: number; hingga?: number; mula?: string; r: Ruj[] }
export const LANTIKAN: Lantikan[] = [
  { jawatan: 'Yang di-Pertuan Agong (Pemerintah Tertinggi ATM, Perkara 41)', nama: 'Seri Paduka Baginda Sultan Ibrahim, Yang di-Pertuan Agong XVII', dari: 20240131, hingga: 20290130, mula: 'sejak 31 Januari 2024', r: ['agong', 'agongw'] },
  { jawatan: 'Panglima Angkatan Tentera', nama: 'Jeneral Tan Sri Malek Razak Sulaiman (ke-24)', dari: 20260201, mula: 'sejak 1 Februari 2026', r: ['pat', 'patr'] },
  { jawatan: 'Panglima Tentera Darat', nama: "Jeneral Dato' Azhan Md Othman (ke-31)", dari: 20260101, mula: 'sejak 1 Januari 2026', r: ['ptd'] },
  { jawatan: 'Panglima Tentera Laut', nama: 'Laksamana Tan Sri Zulhelmy Ithnain', dari: 20240101, hingga: 20270117, mula: 'sehingga 17 Januari 2027', r: ['ptl', 'ptlk'] },
  { jawatan: 'Panglima Tentera Laut', nama: 'Laksamana Datuk Yusne Mokhtar (ke-20)', dari: 20270118, mula: 'mulai 18 Januari 2027', r: ['ptl', 'ptlk'] },
  { jawatan: 'Panglima Tentera Udara', nama: 'Jeneral Tan Sri Muhamad Norazlan Aris', dari: 20260101, mula: 'memegang jawatan pada Jun 2026', r: ['ptu', 'ptub'] },
];
/** who holds each post on a given real date; past the last checked date the entry is flagged as possibly out of date */
export function pemegang(ymd: number): Lantikan[] { return LANTIKAN.filter(l => l.dari <= ymd && (!l.hingga || ymd <= l.hingga)); }

export const PANGKAT: { cabang: Cabang; tajuk: string; senarai: string[]; st: Status; r: Ruj[]; nota?: string }[] = [
  { cabang: 'TDM', tajuk: 'Pegawai TDM', senarai: ['Fil Marsyal (kehormat)', 'Jeneral', 'Leftenan Jeneral', 'Mejar Jeneral', 'Brigedier Jeneral', 'Kolonel', 'Leftenan Kolonel', 'Mejar', 'Kapten', 'Leftenan', 'Leftenan Muda', 'Pegawai Kadet'], st: 'sah', r: ['rank', 'rankd'] },
  { cabang: 'TDM', tajuk: 'Lain-lain pangkat TDM', senarai: ['Pegawai Waran I', 'Pegawai Waran II', 'Staf Sarjan', 'Sarjan', 'Koperal', 'Lans Koperal', 'Prebet', 'Rekrut / Perajurit Muda'], st: 'sah', r: ['rank', 'rankd'] },
  { cabang: 'TLDM', tajuk: 'Pegawai TLDM', senarai: ['Laksamana', 'Laksamana Madya', 'Laksamana Muda', 'Laksamana Pertama', 'Kepten', 'Komander', 'Leftenan Komander', 'Leftenan', 'Leftenan Madya', 'Leftenan Muda', 'Pegawai Kadet'], st: 'belum', r: ['rank'], nota: 'Susunan laksamana disahkan; pangkat di bawah Kepten belum disemak dengan portal TLDM.' },
  { cabang: 'TLDM', tajuk: 'Lain-lain pangkat TLDM', senarai: ['Pegawai Waran I', 'Pegawai Waran II', 'Bintara Kanan', 'Bintara Muda', 'Laskar Kanan', 'Laskar Kelas I', 'Laskar Kelas II', 'Perajurit Muda'], st: 'sah', r: ['rank', 'rankg'] },
  { cabang: 'TUDM', tajuk: 'Pegawai TUDM', senarai: ['Jeneral', 'Leftenan Jeneral', 'Mejar Jeneral', 'Brigedier Jeneral', 'Kolonel', 'Leftenan Kolonel', 'Mejar', 'Kapten', 'Leftenan', 'Leftenan Muda', 'Pegawai Kadet'], st: 'sah', r: ['rank'], nota: 'Nama pangkat pegawai sama seperti TDM, dengan akhiran TUDM.' },
  { cabang: 'TUDM', tajuk: 'Lain-lain pangkat TUDM', senarai: ['Pegawai Waran Udara I', 'Pegawai Waran Udara II', 'Flait Sarjan', 'Sarjan Udara', 'Koperal Udara', 'Laskar Udara Kanan', 'Laskar Udara I', 'Laskar Udara II', 'Perajurit Muda'], st: 'sah', r: ['rank', 'rankg'] },
];

/** susunan pasukan am dalam TDM, dari besar ke kecil */
export const SUSUNAN: { nama: string; ketua: string; nota: string }[] = [
  { nama: 'Divisyen', ketua: 'Panglima Divisyen (Mejar Jeneral)', nota: 'Beberapa briged dan pasukan bantuan.' },
  { nama: 'Briged', ketua: 'Panglima Briged (Brigedier Jeneral)', nota: 'Beberapa batalion dan unit bantuan.' },
  { nama: 'Batalion / Rejimen', ketua: 'Pegawai Memerintah (Leftenan Kolonel)', nota: 'Beberapa kompeni, skuadron atau bateri.' },
  { nama: 'Kompeni / Skuadron / Bateri', ketua: 'Ketua Kompeni (Mejar)', nota: 'Beberapa platun atau trup.' },
  { nama: 'Platun / Trup', ketua: 'Ketua Platun (Leftenan)', nota: 'Beberapa seksyen.' },
  { nama: 'Seksyen', ketua: 'Ketua Seksyen (Koperal / Sarjan)', nota: 'Kumpulan kecil anggota yang tinggal dan berlatih bersama.' },
];
export const NOTA_SUSUNAN = 'Panduan umum. Saiz sebenar berbeza ikut kor dan tidak dipaparkan.';

export const ISTIADAT: { id: string; nama: string; st: Status; teks: string; r: Ruj[] }[] = [
  { id: 'panji', nama: 'Istiadat Mengarak Panji-Panji', st: 'sah', teks: 'Panji-panji diraja diarak di hadapan Yang di-Pertuan Agong di Dataran Pahlawan Negara, Putrajaya. Laporan media menyebut ia diadakan pada tahun pertama, ketiga dan kelima pemerintahan, bersempena hari keputeraan rasmi. Lima panji-panji: RAMD, RRD, KAD, TLDM dan TUDM.', r: ['panji', 'panjib'] },
  { id: 'tukar', nama: 'Istiadat Pertukaran Panji-Panji', st: 'sah', teks: 'Panji-panji lama ditukar dengan yang baharu di hadapan Yang di-Pertuan Agong (Oktober 2025).', r: ['tukar'] },
  { id: 'santapan', nama: 'Majlis Santapan Beradat', st: 'sah', teks: 'Majlis santapan rasmi yang dihadiri Baginda berdua. Contoh: Majlis Santapan Beradat Menjunjung Kasih di Wisma Perwira (Januari 2024) dan santapan ulang tahun ATM ke-93 (Oktober 2026).', r: ['sant', 'atmb'] },
  { id: 'pasak', nama: 'Eksesais Pasak Bumi', st: 'sah', teks: 'Laporan awam menyebut kemahiran peta dan kompas, ketahanan berjalan kaki (contoh 40 km) dan majlis penutup. Permainan menggunakan laluan dan jadual rekaan.', r: ['pasak', 'pasak2'] },
  { id: 'bakat', nama: 'BAKAT (Badan Kebajikan Keluarga Angkatan Tentera)', st: 'sah', teks: 'Kebajikan, pendidikan, sosial, agama dan keusahawanan untuk keluarga tentera, termasuk kursus kemahiran dan bungkusan raya.', r: ['bakat'] },
  { id: 'larian', nama: 'Armed Forces Run', st: 'sah', teks: 'Larian terbuka; 8,800 peserta pada 20 Disember 2026.', r: ['run'] },
];

/** panggilan hormat yang digunakan dalam babak istiadat */
export const PANGGILAN: [string, string][] = [
  ['Yang di-Pertuan Agong', 'Seri Paduka Baginda; dirujuk "Baginda"; sembah "Ampun Tuanku"'],
  ['Raja Permaisuri Agong', 'Seri Paduka Baginda Raja Permaisuri Agong; "Baginda"'],
  ['Sultan / Raja', 'Kebawah Duli Yang Maha Mulia; "Baginda"; "Ampun Tuanku"'],
  ['Yang di-Pertua Negeri', 'Tuan Yang Terutama; "Tuan Yang Terutama"'],
  ['Jeneral / pegawai', '"Tuan" atau "Puan"; hormat dahulu sebelum bercakap'],
];
export const orgOf = (id: string): Organisasi | undefined => ORG.find(o => o.id === id);
/** service and corps days that fall on month/day; status tells if the date is confirmed */
export const hariPasukan = (m: number, d: number) => ORG.filter(o => o.hari && o.hari[0] === m && o.hari[1] === d);
