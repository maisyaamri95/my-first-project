// Direktori Angkatan Tentera Malaysia: every entry shows its status and where the fact comes from.
import { DISEMAK, ISTIADAT, LANTIKAN, NOTA_SUSUNAN, ORG, PANGGILAN, PANGKAT, RUJUKAN, STATUS, SUSUNAN, orgOf, pemegang, type Fakta, type Organisasi, type Ruj, type Status } from '../game/Atm';
import { KOR, KOR_TDM, REJIMEN, type Kor } from '../game/Kor';
import { H } from '../game/Hidup';
import { BULAN_M, tarikh } from '../game/Kalendar';
import { formationCanvas, imgOf } from './Emblems';
import { hos, klik, esc } from './Hos';
import { ikon } from './Ikon';

type Tab = 'atm' | 'tdm' | 'kor' | 'tldm' | 'tudm' | 'pangkat' | 'istiadat' | 'protokol';
const TAB: [Tab, string][] = [['atm', 'Markas & Pimpinan'], ['tdm', 'Formasi TDM'], ['kor', '16 Kor & Rejimen'], ['tldm', 'TLDM'], ['tudm', 'TUDM'], ['pangkat', 'Pangkat & Susunan'], ['istiadat', 'Istiadat & Hari Penting'], ['protokol', 'Protokol']];
let tab: Tab = 'atm', cari = '';
const cip = (s: Status) => `<i class="cip ${s}">${STATUS[s].ikon} ${STATUS[s].nama}</i>`;
const pautan = (r: Ruj[]) => r.length ? `<span class="ruj">${r.map(k => `<a href="${RUJUKAN[k][1]}" target="_blank" rel="noopener noreferrer">${RUJUKAN[k][0]}</a>`).join(' · ')}</span>` : '';
const fakta = (nama: string, f: Fakta) => `<div class="fk"><b>${nama}</b><p>${f[0]} ${cip(f[1])}</p>${pautan(f.slice(2) as Ruj[])}</div>`;
const CAB: Record<string, string> = { ATM: 'Angkatan Tentera Malaysia', TDM: 'Tentera Darat Malaysia', TLDM: 'Tentera Laut Diraja Malaysia', TUDM: 'Tentera Udara Diraja Malaysia', NEGARA: 'Negara' };
function kad(o: Organisasi, buka = false): string {
  const kor = (KOR_TDM as string[]).includes(o.id) ? o.id as Kor : null, h = o.hari;
  return `<details class="org" ${buka ? 'open' : ''} id="org_${o.id}"><summary>${kor ? imgOf(formationCanvas(kor, 64), 'kpatch', 'f:' + kor) : `<span class="orgi">${ikon(o.cabang === 'TLDM' ? 'kapal' : o.cabang === 'TUDM' ? 'pesawat' : 'perisai', 22)}</span>`}<span><b>${o.nama}</b><small>${o.ring || 'Singkatan: belum disahkan'} · ${o.kumpulan}</small></span></summary>
    <div class="kv"><span>Singkatan</span><b>${o.ring || 'Belum disahkan'}</b><span>Cabang</span><b>${CAB[o.cabang]}</b><span>Formasi / kelompok</span><b>${o.kumpulan}</b><span>Organisasi induk</span><b>${o.induk ? orgOf(o.induk)?.nama ?? o.induk : '-'}</b>${o.cogan ? `<span>Cogan kata</span><b>${o.cogan[0]} ${cip(o.cogan[1])}</b>` : ''}${h ? `<span>Hari penting</span><b>${h[0] ? `${h[1]} ${BULAN_M[h[0] - 1]}: ` : ''}${h[3]} ${cip(h[2])}</b>` : '<span>Hari penting</span><b>Belum disahkan</b>'}</div>
    ${fakta('Peranan', o.peranan)}${fakta('Sejarah', o.sejarah)}${o.lokasi ? fakta('Lokasi umum', o.lokasi) : ''}${fakta('Pakaian & lambang', o.pakaian)}${fakta('Identiti istiadat', o.istiadat)}
    ${kor ? `<div class="fk rk"><b>Dalam permainan ini</b><p>${KOR[kor].desc} Unit pemain: ${REJIMEN[kor].map(r => r.name).join(' atau ')}. ${cip('rekaan')}</p><p class="fine">Lencana di atas ilustrasi permainan, bukan lencana rasmi. Beret: ${KOR[kor].beretName}${KOR[kor].beretSah ? '' : ' (ilustrasi, warna belum disahkan)'}.</p></div>` : ''}</details>`;
}
const kumpul = (list: Organisasi[]) => { const g = new Map<string, Organisasi[]>(); for (const o of list) (g.get(o.kumpulan) ?? g.set(o.kumpulan, []).get(o.kumpulan)!).push(o); return [...g].map(([k, v]) => `<h3>${k}</h3>${v.map(o => kad(o)).join('')}`).join(''); };
function isi(): string {
  if (cari) { const q = cari.toLowerCase(), r = ORG.filter(o => [o.nama, o.ring, o.kumpulan, o.peranan[0], o.sejarah[0], o.cogan?.[0] ?? ''].join(' ').toLowerCase().includes(q)); return r.length ? `<h3>${r.length} hasil</h3>${r.map((o, i) => kad(o, i === 0 && r.length < 4)).join('')}` : '<p>Tiada organisasi sepadan.</p>'; }
  switch (tab) {
    case 'atm': {
      const s = hos.save, t = tarikh(s.day, H(s).tahun), sah = pemegang(Math.min(t.y * 10000 + t.m * 100 + t.d, 20261225));
      return `<div class="nota">${ikon('bintang', 18)} Penyandang jawatan sebenar berubah. Senarai ini tepat setakat <b>${DISEMAK}</b> dan ditapis mengikut tarikh. Watak dalam babak permainan tidak menggunakan rupa atau kata-kata tokoh sebenar.</div>
        <table class="tb">${sah.map(l => `<tr><td>${l.jawatan}</td><td><b>${l.nama}</b>${l.mula ? `<small>${l.mula}</small>` : ''}${pautan(l.r)}</td></tr>`).join('')}</table>${LANTIKAN.length > sah.length ? '<p class="fine">Penyandang terdahulu tidak dipaparkan di sini.</p>' : ''}${kumpul(ORG.filter(o => o.cabang === 'ATM'))}`;
    }
    case 'tdm': return kumpul(ORG.filter(o => o.cabang === 'TDM' && !(KOR_TDM as string[]).includes(o.id)));
    case 'kor': return kumpul(ORG.filter(o => (KOR_TDM as string[]).includes(o.id)));
    case 'tldm': return kumpul(ORG.filter(o => o.cabang === 'TLDM'));
    case 'tudm': return kumpul(ORG.filter(o => o.cabang === 'TUDM'));
    case 'pangkat': return PANGKAT.map(p => `<h3>${CAB[p.cabang]}: ${p.tajuk} ${cip(p.st)}</h3><ol class="pkt">${p.senarai.map(x => `<li>${x}</li>`).join('')}</ol>${p.nota ? `<p class="fine">${p.nota}</p>` : ''}${pautan(p.r)}`).join('')
      + `<h3>Susunan pasukan</h3><table class="tb">${SUSUNAN.map(x => `<tr><td><b>${x.nama}</b></td><td>${x.ketua}<small>${x.nota}</small></td></tr>`).join('')}</table><p class="fine">${NOTA_SUSUNAN}</p>`;
    case 'istiadat': {
      const hari = ORG.filter(o => o.hari && o.hari[0]).sort((a, b) => a.hari![0] * 100 + a.hari![1] - b.hari![0] * 100 - b.hari![1]);
      return `<h3>Hari ulang tahun pasukan</h3><table class="tb">${hari.map(o => `<tr><td><b>${o.hari![1]} ${BULAN_M[o.hari![0] - 1]}</b></td><td>${o.hari![3]} ${cip(o.hari![2])}<small>${o.nama}</small></td></tr>`).join('')}</table><h3>Adat dan istiadat</h3>${ISTIADAT.map(i => `<div class="fk"><b>${i.nama}</b><p>${i.teks} ${cip(i.st)}</p>${pautan(i.r)}</div>`).join('')}`;
    }
    default: return `<p>Bentuk panggilan umum yang digunakan dalam permainan:</p><table class="tb">${PANGGILAN.map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</table>
      <div class="fk"><b>Adab di majlis rasmi</b><p>Berdiri ketika Lagu Kebangsaan dan ketibaan tetamu kehormat. Jangan mendahului tetamu utama. Bercakap apabila disapa. Jangan ambil gambar tanpa izin. ${cip('rekaan')}</p><span class="ruj">Panduan ringkas permainan, bukan perintah istiadat rasmi.</span></div>`;
  }
}
/** the ATM directory; `id` opens one organisation directly */
export function bukaDirektori(t?: Tab, id?: string): void {
  if (t) tab = t; if (id) { cari = ''; const o = orgOf(id); if (o) tab = o.cabang === 'ATM' ? 'atm' : o.cabang === 'TLDM' ? 'tldm' : o.cabang === 'TUDM' ? 'tudm' : (KOR_TDM as string[]).includes(id) ? 'kor' : 'tdm'; }
  hos.modal(`<div class="phead"><h2>DIREKTORI ATM</h2><button class="x" data-close aria-label="Tutup">${ikon('silang', 20)}</button></div>
    <div class="cips"><span>${cip('sah')} disebut sumber</span><span>${cip('sejarah')} masa lampau</span><span>${cip('belum')} tiada / bercanggah</span><span>${cip('rekaan')} hanya dalam permainan</span></div>
    <label class="cari">${ikon('cari', 18)}<input id="dirQ" type="search" placeholder="Cari kor, briged, cogan kata…" value="${esc(cari)}" aria-label="Cari organisasi"></label>
    <div class="tabs" role="tablist">${TAB.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab && !cari}">${n}</button>`).join('')}</div>
    <div id="dirB" class="dirb">${isi()}</div>
    <p class="fine">Disusun daripada maklumat awam, disemak ${DISEMAK}. Tiada nombor batalion, lokasi operasi atau maklumat terhad.</p>`, r => {
    const b = r.querySelector('#dirB') as HTMLElement, q = r.querySelector('#dirQ') as HTMLInputElement;
    const lukis = () => { b.innerHTML = isi(); b.scrollTop = 0; r.querySelectorAll<HTMLElement>('[data-t]').forEach(x => x.setAttribute('aria-selected', String(x.dataset.t === tab && !cari))); };
    klik(r, 't', v => { tab = v as Tab; cari = ''; q.value = ''; lukis(); });
    q.oninput = () => { cari = q.value.trim(); lukis(); };
    if (id) { const d = r.querySelector('#org_' + id) as HTMLDetailsElement | null; if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }
  }, true);
}
