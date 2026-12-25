// The scene engine. A scene is data: a place, people, and steps that the player really does. See game/babak/*.ts for the scenes.
import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3, type Fog, type Object3D, type Scene } from 'three';
import { clamp, el, type Activity, type Ctx, type Result } from './Activity';
import { addStat, honify, STATS, type Stat } from './Career';
import { H, kenal, kenang, kira, tambah, ubahHub, hubOf, watakOf } from './Hidup';
import { Pentas } from '../world/Pentas';
import { SET } from '../world/Set';
import { Kamera, MOD_KAM, modKam, tukarKam } from '../core/Kamera';
import { Aksi, KEKUNCI } from '../ui/Aksi';
import { ikon } from '../ui/Ikon';
import { hos, tanya } from '../ui/Hos';
import { Soldier, SKINS } from '../player/Soldier';
import { gaya, type GayaId } from '../player/Gaya';
import { pakai } from '../player/Baju';
import { adaBarang, pegang } from '../world/Barang';
import type { CuacaId } from '../world/Cuaca';
import { skrin } from '../world/Zarah';
import type { Langkah } from './Langkah';
import type { Suasana, Muzik } from '../audio/Sfx';

export type Kat = 'rutin' | 'kor' | 'sukan' | 'laut' | 'udara' | 'perayaan' | 'kecemasan' | 'konflik' | 'keluarga' | 'cinta' | 'kawan' | 'rejimen' | 'bersama' | 'antarabangsa' | 'awam' | 'latihan';
export const KAT: Record<Kat, string> = { rutin: 'Rutin kem', kor: 'Tugas & latihan kor', sukan: 'Sukan', laut: 'Laut', udara: 'Udara', perayaan: 'Perayaan', kecemasan: 'Kecemasan', konflik: 'Tenang & damai', keluarga: 'Keluarga', cinta: 'Hubungan', kawan: 'Kawan', rejimen: 'Rejimen', bersama: 'Eksesais bersama agensi', antarabangsa: 'Kerjasama antarabangsa', awam: 'Kehidupan awam', latihan: 'Latihan' };
/** what a choice or a finished step changes */
export interface Kesan { st?: Partial<Record<Stat, number>>; rm?: number; tenaga?: number; gembira?: number; lapar?: number; dahaga?: number; bersih?: number; imej?: number; hub?: Record<string, number>; cinta?: Record<string, number>; sijil?: string; kenang?: string; tahu?: string; kira?: string }
export interface WatakX { muka?: number; kulit?: number; j?: 'L' | 'P'; k?: number; p?: string; p2?: string; y?: number; misai?: boolean; rambut?: 'a' | 'b' | 'c'; beret?: number }
/** [name, outfit code, x, z, heading, gesture, extras] */
export type WatakDef = [string, string, number, number, number, GayaId?, WatakX?];
export interface DefBabak {
  id: string; nama: string; kat: Kat; ikon: string; ket: string; set: string; o?: Record<string, unknown>; jam?: number; cuaca?: CuacaId; suasana?: Suasana; muzik?: Muzik; baju?: string; mula: [number, number, number];
  watak?: Record<string, WatakDef> | ((b: Babak) => Record<string, WatakDef>); intro?: [number, number, number, number, number, number]; siap?: (b: Babak) => void;
  langkah: (b: Babak) => Langkah[]; hasil?: Kesan; minit?: number; nota?: string; gelaran?: [string, string, string];
}
export interface Pelakon { id: string; s: Soldier; nama: string; g: GayaId; t: number; y: number; laluan: { x: number; z: number; h?: number; lari?: boolean }[]; ikut: string | null; hadap: string | null; bebas: boolean }

const KEPALA = new Vector3(), KA = new Vector3(), KB = new Vector3(), KC = new Vector3();
export class Babak implements Activity {
  readonly id = 'babak' as const; readonly name: string; ownsCamera = true;
  p!: Pentas; kam: Kamera; aksi!: Aksi; orang = new Map<string, Pelakon>(); saya!: Pelakon; markah: number[] = []; st: Partial<Record<Stat, number>> = {}; catat: string[] = []; tenaga = 0;
  /** the walk is under the player's control */ jalan = false; auto = false; uji = false; jam: number; t = 0; laju = 1;
  /** read by the main loop */ dunia: { kabus: [number, number]; env: number; hemi: number; bayang: number; pantul: number };
  /** free values for steps to share */ d: Record<string, number> = {};
  private i = -1; private steps: Langkah[] = []; private sorok: Object3D[] = []; private balik: { x: number; z: number; h: number }; private root!: HTMLElement; private fasa: 'intro' | 'main' | 'tamat' = 'intro'; private ft = 0; private hasilT = 0; private cuacaLama: CuacaId;
  private tanda = new Group(); private tandaDi: Vector3 | null = null; private tandaTeks = ''; private shot: { from: Vector3; to: Vector3; fov: number; k: number } | null = null; private bualS: { a: string; b: string; sisi: number } | null = null; private pudarT = 0; private pudarFn: (() => void) | null = null; private langkau = false; private sisi = 1;
  constructor(readonly c: Ctx, readonly def: DefBabak) { this.name = def.nama; this.kam = new Kamera(c.camera); this.jam = def.jam ?? c.save.time / 60 % 24; this.balik = { x: c.player.pos.x, z: c.player.pos.z, h: c.player.heading }; this.cuacaLama = c.camp.cuaca.id; this.dunia = { kabus: [120, 900], env: 1, hemi: 1, bayang: 26, pantul: 0x4a5a2a }; }

  // ------------------------------------------------------------ start
  begin(): void {
    const { scene, camp, player, hud } = this.c, def = this.def, langit = camp.langit.mesh; hud.innerHTML = '';
    const simpan = new Set<Object3D>([this.c.camera, langit, camp.sun, camp.sun.target, camp.hemi, player.root, ...camp.lampu, ...camp.cuaca.objek]);
    this.p = new Pentas(scene as Scene); const bina = SET[def.set]; if (!bina) throw new Error('set ' + def.set); bina(this.p, (def.o ?? {}) as Record<string, never>);
    if (this.p.tanah) for (const n of ['tanah', 'bukit']) { const o = scene.getObjectByName(n); if (o) simpan.add(o); } for (const o of scene.children) if (o.visible && !simpan.has(o) && o !== this.p.root) { o.visible = false; this.sorok.push(o); }
    player.place(def.mula[0], def.mula[1], def.mula[2]); player.root.visible = true; player.pose = 'bebas'; player.ovr = null; player.marching = false; player.pack.visible = false; if (def.baju) pakai(player, def.baju); this.saya = { id: 'saya', s: player, nama: this.c.save.name, g: 'biasa', t: 0, y: 0, laluan: [], ikut: null, hadap: null, bebas: true };
    const w = typeof def.watak === 'function' ? def.watak(this) : def.watak ?? {}; for (const [id, q] of Object.entries(w)) this.muncul(id, q);
    this.dunia.kabus = this.p.kabus; this.dunia.env = this.p.env; this.dunia.hemi = this.p.langit; this.dunia.bayang = this.p.bayang; if (this.p.dalam) this.dunia.pantul = 0xb4ac9c; camp.cuaca.teduh = this.p.dalam; if (def.cuaca) camp.cuaca.set(def.cuaca, true); else if (this.p.dalam === false && !def.cuaca && ['ribut'].includes(camp.cuaca.id)) camp.cuaca.set('mendung', true);
    this.lampu(); this.kam.yaw = def.mula[2]; this.kam.jarak = this.p.dalam ? 3 : 3.9;
    // marker: a ring on the floor and a small arrow above the thing to use
    const mm = new MeshBasicMaterial({ color: 0xe8c547, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }), ring = new Mesh(new RingGeometry(0.42, 0.52, 36).rotateX(-Math.PI / 2), mm), kon = new Mesh(new ConeGeometry(0.09, 0.2, 4).rotateX(Math.PI), new MeshBasicMaterial({ color: 0xe8c547 })); ring.position.y = 0.05; kon.name = 'kon'; this.tanda.add(ring, kon); this.tanda.visible = false; this.p.root.add(this.tanda);
    def.siap?.(this);
    // UI
    this.root = el(`<div class="bbk"><div class="bb-tag" hidden></div><div class="bb-obj"><div class="bb-t"><small></small><b></b><div class="bb-dot"></div></div><div class="bb-b"><button data-u="kam" title="Tukar kamera (C)" aria-label="Tukar kamera">${ikon('kamera', 20)}</button><button data-u="auto" title="Jalan auto" aria-label="Jalan auto" aria-pressed="false">${ikon('auto', 20)}</button><button data-u="langkau" title="Langkau babak" aria-label="Langkau babak">${ikon('laju', 20)}</button></div></div><div class="bb-mini"></div><div class="dlg" hidden></div><div class="bb-tajuk"><small></small><b></b><span></span></div><div class="bb-gelap"></div></div>`); hud.appendChild(this.root); document.body.classList.add('babak');
    this.root.querySelectorAll<HTMLElement>('[data-u]').forEach(b => b.onclick = () => this.alat(b.dataset.u!)); this.aksi = new Aksi(this.root, this.c.input); this.aksi.onTolak = m => this.c.toast(m); this.aksi.bunyi = () => this.c.sfx.klik();
    const tj = this.root.querySelector('.bb-tajuk')!; tj.querySelector('small')!.textContent = `${KAT[def.kat]} · ${jamTeks(this.jam)}`; tj.querySelector('b')!.textContent = def.nama; tj.querySelector('span')!.textContent = honify(def.ket); this.root.addEventListener('pointerdown', this.sentuh);
    this.steps = def.langkah(this); this.c.sfx.suasana(def.suasana ?? (this.p.dalam ? 'dalam' : 'luar')); this.c.sfx.muzik(def.muzik ?? null); this.gelap(1); this.fasa = 'intro'; this.ft = 0; this.susunLampu(); this.kemasObj();
  }
  private ketik = false; private sentuh = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('button')) this.ketik = true; };
  /** tap on the picture, or E / Space / Enter */
  get teruskan(): boolean { const i = this.c.input; return this.ketik || i.klik || i.pressed(KEKUNCI.aksi) || i.pressed('Space') || i.pressed('Enter'); }
  /** the main button was pressed this frame */
  get tekan(): boolean { const i = this.c.input; return this.aksi.tekan || i.pressed(KEKUNCI.aksi) || i.pressed('Space') || (i.klik && !this.jalan); }
  get tahan(): boolean { return this.aksi.turun || this.c.input.down(KEKUNCI.aksi, 'Space'); }
  /** left / right input -1..1 from keys, on-screen arrows or the joystick */
  get arah(): number { const i = this.c.input; return clamp((i.down('KeyD', 'ArrowRight') || i.btn.bbR ? 1 : 0) - (i.down('KeyA', 'ArrowLeft') || i.btn.bbL ? 1 : 0) + i.joyX, -1, 1); }

  private alat(u: string): void {
    if (u === 'kam') { const m = tukarKam(); this.kam.potong = true; this.c.toast('Kamera: ' + MOD_KAM[m]); }
    if (u === 'auto') { this.auto = !this.auto; this.root.querySelector('[data-u=auto]')!.setAttribute('aria-pressed', String(this.auto)); this.c.toast(this.auto ? 'Jalan auto: watak anda buat sendiri (markah sederhana)' : 'Anda kawal semula'); }
    if (u === 'langkau') tanya('Langkau babak ini?', 'Babak ditamatkan sekarang. Langkah yang belum dibuat dikira 45 markah.', 'Langkau', () => { hos.tutup(); this.langkau = true; });
  }

  // ------------------------------------------------------------ people
  muncul(id: string, q: WatakDef): Pelakon {
    const [nama, baju, x, z, h, g, o = {}] = q, k = watakOf(id), j = o.j ?? k?.j ?? 'L', hash = [...(id + nama)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
    const lama = this.orang.get(id); if (lama) lama.s.dispose(); const s = new Soldier(this.p.root as unknown as Scene, SKINS[o.kulit ?? k?.kulit ?? hash % 3], o.beret ?? 0x2f4a24); if (j === 'P') s.setFemaleSoldier(); if (o.k) s.setKid(o.k); s.setLook(o.muka ?? k?.muka ?? hash % 12, undefined, o.rambut, o.misai); pakai(s, baju); s.place(x, z, h);
    const r: Pelakon = { id, s, nama: honify(nama), g: g ?? 'biasa', t: hash % 7, y: o.y ?? 0, laluan: [], ikut: null, hadap: null, bebas: true }; this.orang.set(id, r); if (o.p) pegang(s, o.p); if (o.p2) pegang(s, o.p2, 1); this.kemasOrang(r, 0.016); return r;
  }
  buangOrang(id: string): void { const q = this.orang.get(id); if (q) { q.s.dispose(); this.orang.delete(id); } }
  w(id: string): Pelakon { const q = id === 'saya' ? this.saya : this.orang.get(id); if (!q) throw new Error(`watak ${id} (${this.def.id})`); return q; }
  ada(id: string): boolean { return id === 'saya' || this.orang.has(id); }
  gayaOf(id: string, g: GayaId): void { const q = this.w(id); if (q.g !== g) { q.g = g; q.t = 0; } }
  kepala(id: string, out = KEPALA): Vector3 { const q = this.w(id); q.s.head.getWorldPosition(out); out.y += 0.07; return out; }
  /** hold something: b.beg('saya','spana') */
  beri(id: string, barang: string | null, tangan = 0): void { if (barang && !adaBarang(barang)) throw new Error('barang ' + barang); pegang(this.w(id).s, barang, tangan); }
  private kemasOrang(q: Pelakon, dt: number): void {
    const s = q.s, tuju = q.laluan[0]; q.t += dt;
    if (q.ikut && this.ada(q.ikut)) { const a = this.w(q.ikut).s.pos, d = Math.hypot(a.x - s.pos.x, a.z - s.pos.z); if (d > 1.7) s.move(dt, (a.x - s.pos.x) / d, (a.z - s.pos.z) / d, d > 4.5, null, 5.6); else { s.move(dt, 0, 0, false, null); s.turnToward(dt, 4); } }
    else if (tuju) { const dx = tuju.x - s.pos.x, dz = tuju.z - s.pos.z, d = Math.hypot(dx, dz); if (d < 0.18) { q.laluan.shift(); if (!q.laluan.length) { s.speed = 0; if (tuju.h !== undefined) s.targetHeading = tuju.h; } } else s.move(dt, dx / d * Math.min(1, d * 1.5 + 0.25), dz / d * Math.min(1, d * 1.5 + 0.25), !!tuju.lari, null, 4.4); }
    else if (q !== this.saya || !this.jalan) { if (q.hadap && this.ada(q.hadap)) { const a = this.w(q.hadap).s.pos; s.targetHeading = Math.atan2(a.x - s.pos.x, a.z - s.pos.z); } s.speed = 0; s.turnToward(dt, 5); }
    const diam = Math.abs(s.speed) < 0.1; gaya(s, diam || q.g === 'angkat' || q.g === 'dukung' ? q.g : 'biasa', q.t); if (!diam && s.ovr) { delete s.ovr.hip; delete s.ovr.knee; delete s.ovr.torso; } s.sync(dt); if (q.y) s.root.position.y += q.y;
  }

  // ------------------------------------------------------------ helpers for steps
  /** straight to the bookkeeping of a mark; null = not graded */
  nilai(m: number | null, papar = true): void { if (m === null) return; const v = clamp(Math.round(m), 0, 100); this.markah.push(v); if (!papar) return; const [t, k] = v >= 90 ? ['Cemerlang', 'a'] : v >= 70 ? ['Bagus', 'b'] : v >= 50 ? ['Boleh', 'c'] : ['Kurang', 'd']; this.tepuk(`${t} · ${v}`, k); if (v >= 70) this.c.sfx.ok(); else if (v < 50) this.c.sfx.bad(); }
  /** short floating feedback */
  tepuk(t: string, k = 'b'): void { const e = el(`<div class="bb-nilai ${k}"></div>`); e.textContent = t; this.root.appendChild(e); setTimeout(() => e.remove(), 1500); }
  kesan(k: Kesan): void {
    const s = this.c.save, h = H(s); for (const [a, v] of Object.entries(k.st ?? {}) as [Stat, number][]) this.st[a] = (this.st[a] ?? 0) + v;
    if (k.rm) { s.money = Math.max(0, s.money + k.rm); this.catat.push(k.rm > 0 ? `Terima RM${k.rm}` : `Belanja RM${-k.rm}`); this.c.sfx.cash(); } if (k.tenaga) this.tenaga -= k.tenaga; for (const n of ['gembira', 'lapar', 'dahaga', 'bersih'] as const) if (k[n]) tambah(h, n, k[n]!); if (k.imej) { s.imej = clamp(s.imej + k.imej, 0, 100); this.catat.push(`Imej pasukan ${k.imej > 0 ? '+' : ''}${k.imej}`); }
    for (const [id, v] of Object.entries(k.hub ?? {})) { const q = hubOf(s, id) ?? kenal(s, id, 0); ubahHub(s, q, v, 0); this.catat.push(`${watakOf(id)?.nama.split(' ')[0] ?? id}: persahabatan ${v > 0 ? '+' : ''}${v}`); } for (const [id, v] of Object.entries(k.cinta ?? {})) { const q = hubOf(s, id) ?? kenal(s, id, 0); ubahHub(s, q, 0, v); this.catat.push(`${watakOf(id)?.nama.split(' ')[0] ?? id}: kasih ${v > 0 ? '+' : ''}${v}`); }
    if (k.sijil && !h.sijil.includes(k.sijil)) { h.sijil.push(k.sijil); this.catat.push(`Sijil: ${k.sijil}`); } if (k.kenang) kenang(s, k.kenang); if (k.tahu && !h.tahu.includes(k.tahu)) h.tahu.push(k.tahu); if (k.kira) kira(s, k.kira);
  }
  objektif(t: string): void { this.root.querySelector('.bb-obj b')!.textContent = honify(t); }
  /** caption or speech; an empty name is narration */
  dialog(nama: string, teks: string, pilihan?: { t: string; fn: () => void }[], tunggu = true): void {
    const d = this.root.querySelector<HTMLElement>('.dlg')!; d.hidden = !teks && !pilihan; if (d.hidden) return; d.className = 'dlg' + (nama ? '' : ' cerita') + (pilihan ? ' ada' : ''); d.innerHTML = `${nama ? '<b></b>' : ''}<p></p>${pilihan ? '<div class="dl-p"></div>' : tunggu ? '<i class="dl-n"></i>' : ''}`; if (nama) d.querySelector('b')!.textContent = honify(nama); d.querySelector('p')!.textContent = honify(teks);
    if (pilihan) { const bx = d.querySelector('.dl-p')!; let sudah = false; pilihan.forEach((o, i) => { const b = document.createElement('button'); b.innerHTML = `<kbd>${i + 1}</kbd><span></span>`; b.querySelector('span')!.textContent = honify(o.t); b.onclick = () => { if (sudah) return; sudah = true; b.classList.add('pil'); this.c.sfx.klik(); setTimeout(o.fn, this.uji ? 0 : 160); }; bx.appendChild(b); }); }
  }
  tutupDialog(): void { this.root.querySelector<HTMLElement>('.dlg')!.hidden = true; }
  tutupBual(): void { this.bualS = null; } /** order the answers are shown in, for the number keys */ pilihanN: number[] = [];
  /** arrow at the edge of the aim view: -1 left, 1 right, 0 none */
  tandaArah(k: number): void { const x = this.root.querySelector<HTMLElement>('.mg-x'); if (x) { x.classList.toggle('kr', k > 0); x.classList.toggle('kn', k < 0); } }
  /** mini game area; returns the element to fill */
  mini(html: string): HTMLElement { const m = this.root.querySelector<HTMLElement>('.bb-mini')!; m.innerHTML = html; return m; }
  /** composed camera until lepasKam() */
  kamera(from: [number, number, number], to: [number, number, number], fov = 42, k = 4, potong = false): void { this.shot = { from: new Vector3(...from), to: new Vector3(...to), fov, k }; if (potong) this.kam.potong = true; }
  lepasKam(): void { this.shot = null; }
  bual(a: string, b: string): void { if (this.bualS?.a === a) return; this.sisi = -this.sisi; this.bualS = { a, b, sisi: this.sisi }; this.kam.potong = true; }
  tandakan(x: number | null, z = 0, teks = '', y = 1.5): void { if (x === null) { this.tandaDi = null; this.tanda.visible = false; this.root.querySelector<HTMLElement>('.bb-tag')!.hidden = true; return; } this.tandaDi = new Vector3(x, y, z); this.tandaTeks = teks; this.tanda.position.set(x, 0, z); this.tanda.visible = true; }
  gelap(k: number): void { this.root.querySelector<HTMLElement>('.bb-gelap')!.style.opacity = String(k); }
  /** fade out, change something, fade in */
  pudar(fn: () => void, teks = ''): void { if (this.uji) { fn(); return; } this.pudarT = 1.1; this.pudarFn = fn; this.gelap(1); if (teks) this.root.querySelector<HTMLElement>('.bb-gelap')!.textContent = honify(teks); }
  get memudar(): boolean { return this.pudarT > 0; }
  sisip(l: Langkah[]): void { this.steps.splice(this.i + 1, 0, ...l); }
  waktu(j: number): void { this.jam = j; }
  cuaca(id: CuacaId, terus = false): void { this.c.camp.cuaca.set(id, terus); }
  sabar(s: number): number { return this.uji ? 0 : s; }
  /** is the player within r of a point? */
  dekat(x: number, z: number, r: number): boolean { return Math.hypot(this.saya.s.pos.x - x, this.saya.s.pos.z - z) < r; }
  private lampu(): void { this.c.camp.kunciLampu = true; }
  /** hand the five real lights to the lamps closest to the player */
  private susunLampu(): void { const L = this.c.camp.lampu, p = this.saya.s.pos, dekat = [...this.p.lampuList].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); L.forEach((l, i) => { const q = dekat[i]; if (!q) { l.intensity = 0; return; } l.position.set(q.x, q.y, q.z); l.color.setHex(q.c); l.intensity = q.i; l.distance = q.d; }); }
  private kemasObj(): void { const n = this.steps.filter(s => s.t), siap = this.steps.slice(0, Math.max(0, this.i)).filter(s => s.t).length, o = this.root.querySelector('.bb-obj')!; o.querySelector('small')!.textContent = `${this.def.nama} · ${Math.min(n.length, siap + 1)}/${n.length}`; o.querySelector('.bb-dot')!.innerHTML = n.map((_, i) => `<i class="${i < siap ? 'ok' : i === siap ? 'kini' : ''}"></i>`).join(''); }

  // ------------------------------------------------------------ loop
  private lanjut(): void { const s = this.steps[this.i]; s?.tamat?.(this); this.mini(''); this.aksi.kosong(); this.tandakan(null); this.jalan = false; this.i++; const n = this.steps[this.i]; if (!n) { this.fasa = 'tamat'; this.tutupDialog(); this.tutupBual(); return; } if (n.t) { this.objektif(n.t); this.kemasObj(); } n.mula?.(this); }
  /** walking under player control, or straight to the target in auto mode */
  gerakSaya(dt: number, tx?: number, tz?: number): void {
    const s = this.saya.s, inp = this.c.input; let wx = 0, wz = 0, lari = false; this.kam.pusing(dt, inp); const mv = inp.move();
    if (mv.x || mv.y) { const fx = Math.sin(this.kam.yaw), fz = Math.cos(this.kam.yaw); wx = fx * mv.y - fz * mv.x; wz = fz * mv.y + fx * mv.x; lari = inp.run(); s.move(dt, wx, wz, lari, { colliders: this.p.colliders, treeHit: () => null }); }
    else if (this.auto && tx !== undefined && tz !== undefined) { const dx = tx - s.pos.x, dz = tz - s.pos.z, d = Math.hypot(dx, dz); if (this.uji) s.place(tx, tz, Math.atan2(dx, dz)); else if (d > 0.3) { s.move(dt, dx / d, dz / d, d > 6, null); let q = s.heading - this.kam.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.kam.yaw += q * Math.min(1, dt * 1.6); } }
    else s.move(dt, 0, 0, false, { colliders: this.p.colliders, treeHit: () => null });
    const [x0, x1, z0, z1] = this.p.had; s.pos.x = clamp(s.pos.x, x0, x1); s.pos.z = clamp(s.pos.z, z0, z1); if (s.stepped) this.c.sfx.step(s.speed > 3, this.p.permukaan);
  }
  update(dt0: number): Result | null {
    const dt = dt0 * this.laju, c = this.c; this.t += dt; skrin.value = innerHeight * 0.5 * Math.min(devicePixelRatio, 2); this.aksi.update(dt); if (!this.uji && c.input.pressed(KEKUNCI.kamera)) this.alat('kam'); document.body.classList.toggle('bbk-jalan', this.jalan && !this.auto);
    if (this.pudarT > 0) { this.pudarT -= dt; if (this.pudarT < 0.55 && this.pudarFn) { this.pudarFn(); this.pudarFn = null; this.kam.potong = true; } if (this.pudarT <= 0.3) { this.gelap(0); this.root.querySelector<HTMLElement>('.bb-gelap')!.textContent = ''; } }
    if (this.fasa === 'intro') this.intro(dt); else if (this.fasa === 'main' && !this.memudar) { const s = this.steps[this.i]; if (!s || s.u(this, dt)) this.lanjut(); }
    if (this.langkau && this.fasa !== 'tamat') { const sisa = this.steps.slice(Math.max(0, this.i)).filter(s => s.t).length; for (let k = 0; k < Math.max(1, sisa); k++) this.markah.push(45); this.fasa = 'tamat'; this.tutupDialog(); this.mini(''); this.aksi.kosong(); }
    this.kemasOrang(this.saya, dt); for (const q of this.orang.values()) this.kemasOrang(q, dt); this.p.update(dt, this.t, c.camera.position); this.susunT -= dt; if (this.susunT < 0) { this.susunT = 0.5; if (this.p.lampuList.length > 5 || this.t < 1) this.susunLampu(); }
    if (this.fasa !== 'intro') this.kameraKini(dt); this.kemasTanda(); this.ketik = false; this.aksi.habis();
    if (this.fasa === 'tamat') { this.hasilT += dt; if (this.hasilT > 0.05) this.gelap(1); if (this.hasilT > (this.uji ? 0 : 0.6)) return this.keputusan(); }
    return null;
  }
  private susunT = 0;
  private intro(dt: number): void {
    this.ft += dt; const [x, z] = this.def.mula, T = 3.2, k = Math.min(1, this.ft / T), i = this.def.intro, e = 1 - (1 - k) ** 2; if (this.ft > 0.12) this.gelap(0); this.root.classList.toggle('mula', true); const tj = this.root.querySelector<HTMLElement>('.bb-tajuk')!; tj.classList.toggle('on', this.ft > 0.15 && this.ft < T - 0.35);
    const h = this.def.mula[2]; if (i) { KA.set(i[0], i[1], i[2]); KB.set(i[3], i[4], i[5]); } else if (this.p.dalam) { const [x0, x1, z0, z1] = this.p.had; KA.set(x < (x0 + x1) / 2 ? x1 - 0.5 : x0 + 0.5, 2.4, z < (z0 + z1) / 2 ? z1 - 0.5 : z0 + 0.5); KB.set(x, 1.1, z); } else { KA.set(x - Math.sin(h) * 11 + Math.cos(h) * 7, 5.2, z - Math.cos(h) * 11 - Math.sin(h) * 7); KB.set(x + Math.sin(h) * 6, 1.4, z + Math.cos(h) * 6); }
    KC.set(KA.x + (x - KA.x) * 0.22 * e, KA.y * (1 - 0.22 * e), KA.z + (z - KA.z) * 0.22 * e); if (this.ft <= dt * 1.5) this.kam.potong = true; this.kam.bidik(dt, KC, KB, 50, 30);
    if (this.ft > T || this.uji || (this.ft > 0.6 && this.teruskan)) { this.fasa = 'main'; tj.classList.remove('on'); this.root.classList.remove('mula'); this.kam.potong = true; this.i = -1; this.lanjut(); }
  }
  private kameraKini(dt: number): void {
    if (this.shot) { this.saya.s.root.visible = true; this.kam.bidik(dt, this.shot.from, this.shot.to, this.shot.fov, this.shot.k); return; }
    if (this.bualS && this.ada(this.bualS.a) && this.ada(this.bualS.b)) { this.saya.s.root.visible = !(modKam() === 'pertama' && this.bualS.b === 'saya'); this.kam.bual(dt, this.kepala(this.bualS.a, KA), this.kepala(this.bualS.b, KB), this.bualS.sisi); return; }
    this.kam.ikut(dt, this.saya.s, Math.max(0.9, this.kepala('saya', KA).y), this.p.dalam ? null : this.p.colliders);
  }
  private kemasTanda(): void {
    const g = this.root.querySelector<HTMLElement>('.bb-tag')!; if (!this.tandaDi || this.memudar) { g.hidden = true; return; } const kon = this.tanda.getObjectByName('kon')!; kon.position.y = this.tandaDi.y + 0.38 + Math.sin(this.t * 4) * 0.06; kon.rotation.y = this.t * 2;
    const cam = this.c.camera, v = KA.copy(this.tandaDi); v.y += 0.62; v.project(cam); const blk = v.z > 1; let x = v.x, y = v.y; if (blk) { x = -x; y = -1; } const luar = blk || Math.abs(x) > 0.9 || Math.abs(y) > 0.8; if (luar) { const m = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.62, 1); x /= m; y /= m; if (blk && Math.abs(x) < 0.4) x = x < 0 ? -0.86 : 0.86; }
    const d = Math.hypot(this.tandaDi.x - this.saya.s.pos.x, this.tandaDi.z - this.saya.s.pos.z); g.hidden = false; g.classList.toggle('luar', luar); g.style.left = (x * 50 + 50).toFixed(1) + '%'; g.style.top = (50 - y * 50).toFixed(1) + '%'; const t = `${this.tandaTeks}${d > 1.8 ? ` · ${Math.round(d)} m` : ''}`; if (g.textContent !== t) g.textContent = t;
  }
  private keputusan(): Result {
    const d = this.def, s = this.c.save, h = H(s), n = this.markah.length, skor = n ? Math.round(this.markah.reduce((a, b) => a + b, 0) / n) : 85, k = skor >= 85 ? 1 : skor >= 60 ? 0.7 : skor >= 40 ? 0.4 : 0, has = d.hasil ?? {}; const pertama = h.babak[d.id] === undefined;
    this.kesan({ ...has, st: Object.fromEntries(Object.entries(has.st ?? {}).map(([a, v]) => [a, v > 0 ? Math.round(v * k) : v])), rm: has.rm && has.rm > 0 ? Math.round(has.rm * Math.max(0.4, k)) : has.rm, sijil: skor >= 50 ? has.sijil : undefined }); h.babak[d.id] = Math.max(h.babak[d.id] ?? 0, skor); if (pertama && !has.kenang) kenang(s, d.nama);
    const G = d.gelaran ?? ['Cemerlang', 'Selesai dengan baik', 'Selesai, boleh diperbaiki']; return { score: skor, title: skor >= 85 ? G[0] : skor >= 55 ? G[1] : G[2], lines: [...new Set(this.catat)].slice(0, 8).concat(d.nota ? [`<span class="bb-nota">${d.nota}</span>`] : []), stats: this.st, energy: Math.round(this.tenaga) };
  }
  end(): void {
    const { camp, player, sfx } = this.c; this.aksi.dispose(); this.root.removeEventListener('pointerdown', this.sentuh); this.root.remove(); document.body.classList.remove('babak', 'bbk-jalan'); for (const q of this.orang.values()) q.s.dispose(); this.orang.clear(); this.tanda.traverse(o => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as MeshBasicMaterial).dispose(); } }); this.p.dispose();
    for (const o of this.sorok) o.visible = true; camp.kunciLampu = false; camp.pulihLampu(); camp.cuaca.teduh = false; camp.cuaca.set(this.cuacaLama, true); player.ovr = null; pegang(player, null); pegang(player, null, 1); player.root.visible = true; player.root.position.y = 0; player.place(this.balik.x, this.balik.z, this.balik.h); sfx.suasana(null); sfx.muzik(null); sfx.drive(false, 0, false);
  }
  get kedudukan() { return this.balik; }
}
export const jamTeks = (j: number) => { const m = Math.floor((j % 24) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}${String(m % 60).padStart(2, '0')}`; };
export { addStat, STATS, type Fog };
