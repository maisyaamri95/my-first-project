import './ui/ui.css';
import { pasangHaptik } from './ui/Haptik';
import './ui/babak.css';
import {
  ACESFilmicToneMapping, HalfFloatType, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { loadModels, muatSet, setSiapKah } from './world/Models';
import { PRESET, bilaMutu, grafik, setMutu, type Mutu } from './core/Grafik';
import { basah } from './world/Bahan';
import { buildCamp, PLACES, RANGE, TRACK, surfaceAt } from './world/Camp';
import { Soldier, SKINS, type Dress } from './player/Soldier';
import { Npcs, OFFICERS } from './game/Npcs';
import { Input } from './game/Input';
import { Sfx } from './audio/Sfx';
import {
  ActId, Path, Place, RANKS, SHOP, STATS, Save, SchedItem, Stat, WINDOW_AFTER, WINDOW_BEFORE, LATE_AFTER, KOR, Kor, CHAIN,
  KOR_TDM, REJIMEN, PASUKAN, beretOf, cabangOf, STUDIES, unitOf, dayName, isFriday, addStat, onSaveWrite, VISI, MISI, NILAI, COURSES, RANK_COURSE, POSTINGS, clearSave, fmtClock, fmtTime, loadSave, newSave, nextRank, promoScore, rankOf, scheduleFor, writeSave,
  setGender, honify,
} from './game/Career';
import { pangkatPermulaan, makeSquad, elaunPangkat, gelaran, anugerahPangkat, PERANAN, TUGAS_PANGKAT, tierUntuk, jawatanPilihan, JAWATAN_PILIH, setSapaan, lepasiKursus, JAWATAN } from './game/Career';
import type { Activity, Ctx, Result } from './game/Activity';
import { hos, tanya } from './ui/Hos';
import { bukaDirektori } from './ui/Direktori';
import { Babak } from './game/Babak';
import { BABAK } from './game/babak';
import { H, sedangCuti } from './game/Hidup';
import { cutiPada, tarikh } from './game/Kalendar';
import type { Pasukan } from './game/Kor';
import { RunAct } from './game/acts/Run';
import { slideTex } from './game/acts/Pangkat';
import { lorengTex } from './world/Textures';
import { DrillAct } from './game/acts/Drill';
import { RangeAct } from './game/acts/Range';
import { NavAct } from './game/acts/Nav';
import { ClassAct } from './game/acts/Class';
import { PanglimaAct } from './game/acts/Panglima';
import { PangkatAct } from './game/acts/Pangkat';
import { PtPagiAct } from './game/acts/PtPagi';
import { LatihanAct } from './game/acts/Latihan';
import { KecergasanAct } from './game/acts/Kecergasan';
import { GuardAct } from './game/acts/Guard';
import { PeriksaAct } from './game/acts/Periksa';
import { PanjiAct } from './game/acts/Panji';
import { ParaAct } from './game/acts/Para';
import { KomandoAct } from './game/acts/Komando';
import { HalanganAct, buildCourse } from './game/acts/Halangan';
import { RondaanAct } from './game/acts/Rondaan';
import { buildBoards } from './world/Boards';
import { cloudInit, cloudPush } from './game/Cloud';
import { BADGES, badgeCanvas, campCanvas, emblemTex, formationCanvas, imgOf, loadOwn, ownSlots, setOwn } from './ui/Emblems';
import { ISSUES, rollIssue, hasSquad, squadMoral, squadTitle } from './game/Squad';
import { EV_INFO, CEDERA_SPOTS, HANTAR_TO, FIRST_AID, ULAR_OPTS, API_Q, BANJIR_Q, rollEvents, type DayEvent } from './game/Events';
import { drawInsignia } from './ui/Insignia';
import { buildTown, TOWN, outsideCamp, speedLimit } from './world/Town';
import { buildRkat, RKAT, type Person } from './world/Rkat';
import { Vehicle, SPECS } from './game/Drive';
import { MISSIONS, SCRIPTS, CIV_TALK, type Mission, type Line } from './game/Missions';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const rm = (n: number) => 'RM' + Math.round(n).toLocaleString('en-MY');

// ---------------------------------------------------------------- renderer
const canvas = $<HTMLCanvasElement>('gl');
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const input = new Input(canvas);
const touch = input.touch;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = SRGBColorSpace;

const scene = new Scene();
const camera = new PerspectiveCamera(58, 1, 0.1, 5000);
scene.add(camera);

const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: grafik.p.msaa }));
composer.addPass(new RenderPass(scene, camera));
const gtao = new GTAOPass(scene, camera, 1, 1); gtao.blendIntensity = 0.85; gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.6, thickness: 1, scale: 1 }); composer.addPass(gtao);
{ // leaves, grass, glows and rain are cut-out pictures: keep them out of the shading pass or their whole card shows
  const g = gtao as unknown as { _overrideVisibility(): void; _visibilityCache: import('three').Object3D[] }, old = g._overrideVisibility.bind(gtao);
  g._overrideVisibility = () => { old(); scene.traverseVisible(o => { const m = (o as import('three').Mesh).material as import('three').Material | undefined; if (m && !Array.isArray(m) && (m.alphaTest > 0 || m.transparent || !m.depthWrite)) { g._visibilityCache.push(o); } }); for (const o of g._visibilityCache) o.visible = false; };
}
const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.2, 0.5, 1.25);
composer.addPass(bloom);
composer.addPass(new OutputPass());
/** final grade: a gentle filmic curve, warm light and cool shade, a light vignette, and a warning tint */
const gred = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 }, uFade: { value: 0 }, uTepu: { value: 1.12 }, uMalam: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uHurt, uFade, uTepu, uMalam; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126,0.7152,0.0722)); col = mix(vec3(l), col, uTepu);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.22); col += mix(vec3(-0.004, 0.0, 0.006), vec3(0.016, 0.008, -0.012), smoothstep(0.1, 0.75, l)) * (1.0 - uMalam);
      vec2 d = vUv - 0.5; float v = dot(d, d); col *= 1.0 - v * 0.42; col = mix(col, vec3(0.55, 0.05, 0.03), uHurt * smoothstep(0.08, 0.5, v)); col *= 1.0 - uFade;
      gl_FragColor = vec4(col, c.a); }`,
});
composer.addPass(gred);
/** screen scale; drops by itself when the device cannot keep up, and comes back when it can */
let skala = 1, lajuT = 0, lajuN = 0;
const pasangMutu = () => { const p = grafik.p; renderer.setPixelRatio(Math.min(devicePixelRatio, p.px) * skala); gtao.enabled = p.ao; bloom.enabled = p.bloom; for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== p.msaa) { t.samples = p.msaa; t.dispose(); } resize(); };
bilaMutu(() => { skala = 1; pasangMutu(); });
function lajuAuto(dt: number): void {
  lajuT += dt; lajuN++; if (lajuT < 3) return; const fps = lajuN / lajuT; lajuT = lajuN = 0; if (navigator.webdriver || document.hidden) return;
  const k = fps < 27 ? Math.max(0.55, skala - 0.12) : fps > 55 && skala < 1 ? Math.min(1, skala + 0.06) : skala; if (Math.abs(k - skala) > 0.01) { skala = k; pasangMutu(); }
}

// ---------------------------------------------------------------- world
await loadModels(() => { /* progress is shown by the loading screen */ });
const camp = buildCamp(scene);
const sfx = new Sfx();
const npcs = new Npcs(scene);
let save: Save | null = loadSave();
let player = new Soldier(scene, SKINS[save?.skin ?? 1]);
player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2);
const world = { colliders: camp.colliders, treeHit: camp.treeHit };
const town = buildTown(scene, camp.colliders);
const rkat = buildRkat(scene, camp.colliders);
buildCourse(scene);
const boards = buildBoards(scene);
void loadOwn(); // the player's own emblem images, if any (redraws emblems once loaded)
const vehicles = camp.assets.filter(a => SPECS[a.id]).map(a => new Vehicle(a.id, a.name, a.mesh, a.box, SPECS[a.id]));
let driving: Vehicle | null = null;
let lastVehicle: Vehicle | null = null;
let mission: { m: Mission; i: number; right: number; total: number; imej: number; talking: boolean } | null = null;
const talked = new Set<string>();

// ---------------------------------------------------------------- UI helpers
const toastEl = $('toast');
let toastT = 0;
/** messages sit at the top, just under whatever HUD is showing, so they never cover the buttons at the bottom */
const placeToast = () => {
  const vh = innerHeight; let y = 0;
  const boxes: Element[] = document.body.classList.contains('in-act') ? [...hudAct.querySelectorAll(':scope > * > *, :scope > *')] : [...$('hud').querySelectorAll(':scope > *, :scope > * > *')];
  for (const b of boxes) { const r = b.getBoundingClientRect(); if (r.height > 0 && r.height < vh * 0.45 && r.top < vh * 0.35 && r.width < innerWidth * 0.98 + 1) y = Math.max(y, r.bottom); }
  toastEl.style.top = `${Math.min(vh * 0.45, Math.max(70, y + 10))}px`;
  // keep clear of a tall side card (e.g. the gate-duty rules panel in landscape)
  let lo = 0, hi = innerWidth;
  if (document.body.classList.contains('in-act')) for (const b of hudAct.querySelectorAll('.side')) {
    const r = b.getBoundingClientRect(); if (r.width === 0 || r.width > innerWidth * 0.6) continue;
    if (r.left < innerWidth / 2) lo = Math.max(lo, r.right); else hi = Math.min(hi, r.left);
  }
  toastEl.style.left = `${(lo + hi) / 2}px`;
  toastEl.style.maxWidth = `${Math.max(200, hi - lo - 20)}px`;
};
const toast = (m: string) => { toastEl.innerHTML = honify(m); placeToast(); toastEl.classList.add('on'); toastT = 3; };
const modal = $('modal'), modalBody = $('modalBody');
let modalOpen = false;
const openModal = (html: string, wire?: (root: HTMLElement) => void, besar = false) => {
  modalBody.classList.toggle('besar', besar); modalBody.scrollTop = 0; modalBody.innerHTML = honify(html); modal.hidden = false; modalOpen = true;
  wire?.(modalBody);
  modalBody.querySelectorAll<HTMLElement>('[data-close]').forEach(b => b.onclick = () => closeModal());
};
const closeModal = () => { modal.hidden = true; modalOpen = false; };

const hudAct = $('actHud'), pad = $('pad');

// ---------------------------------------------------------------- state
type Mode = 'menu' | 'free' | 'act';
let mode: Mode = 'menu';
let act: Activity | null = null;
let actItem: SchedItem | null = null;
let actStartTime = 0;
let stamina = 100;
let camYaw = Math.PI / 2, camPitch = 0.32, camDist = 4.6;
let dayInfo = { night: 0, day: 1 };
const camPos = new Vector3();
let energyT = 0;

const ctx = (): Ctx => ({
  scene, camera, player, camp, sfx, input, save: save!, hud: hudAct, pad, toast, npcs: npcs.list,
});

let jadK = '', jadV: SchedItem[] = [];
/** today's timetable: depends on the corps, the calendar of the chosen state and approved leave */
function today(): SchedItem[] {
  const s = save!, h = H(s), t = tarikh(s.day, h.tahun), c = cutiPada(t.k, h.negeri).find(x => x.am), balik = sedangCuti(s), k = [s.day, s.kor, h.tahun, h.negeri, balik, s.done.length > 40, s.path, s.rank, (s.janji ?? []).join('+'), s.jawatanPilih ?? ''].join();
  if (k !== jadK) { jadK = k; // scenes not written yet are left out of the timetable, so no day can stop on a missing scene
    jadV = scheduleFor(s.day, s.kor, { cuti: c?.nama, balik, tier: tierUntuk(s) ?? undefined, path: s.path, jawatan: ['kerani', 'guru', 'jurulatih'].includes(s.posting?.id ?? '') ? s.posting!.id : undefined }).filter(i => i.act !== 'babak' || !!BABAK[i.babak ?? '']);
    // generals no longer drill: only the classes, ceremonies and chaplaincy stay on their timetable
    if (s.path === 'pegawai' && s.rank >= RANKS.pegawai.findIndex(r => r.name === 'Brigedier Jeneral'))
      jadV = jadV.filter(i => i.act ? JENERAL_ACT.has(i.act) : i.id !== 'kerjaam');
    // pegawai kanan and above do not join the leadership class: that slot is their time to give orders
    if (s.path === 'pegawai' && s.rank >= 4) jadV = jadV.map(i => i.act === 'kelas' ? { id: `arahan-kelas-${s.day}`, chore: true, place: 'pejabat' as Place, at: i.at, dur: i.dur, label: 'Beri arahan kepada anak buah' } : i);
    jadV.push(...pemanduItems(s));
    // scenes of the day: a flood or emergency call for officers on weekdays, and a national celebration on a public holiday
    const wd = s.day % 7;
    if (s.path === 'pegawai' && s.rank >= 2 && wd !== 0 && wd !== 6 && s.day % 5 === 0) jadV.push({ id: `kecemasan-${s.day}`, chore: true, place: 'kompeni', at: 11 * 60, dur: 30, label: 'Panggilan kecemasan dari bilik gerakan' });
    if (s.path === 'pegawai' && s.rank >= 2 && wd !== 0 && wd !== 6 && s.rank < 7) {
      // Mejar and above travel to the office with a driver; pegawai kanan also visit the police and agencies
      if (s.rank >= 4) jadV.push({ id: `kereta-${s.day}`, chore: true, place: 'pintu', at: 12 * 60 + 15, dur: 25, label: 'Dalam kereta bersama pemandu: bincang tugas' });
      if (s.rank >= 4 && s.day % 2 === 0) jadV.push({ id: `hormat-${s.day}`, chore: true, place: 'pintu', at: 15 * 60, dur: 40, label: 'Kunjungan hormat ke Balai Polis berdekatan' });
    }
    if (s.path === 'llp' || (s.path === 'pegawai' && s.rank >= 2)) {
      // a sloppy turnout on the drill square is punished with drill
      if (wd !== 0 && wd !== 6 && s.day % 4 === 1) jadV.push({ id: `denda-kawad-${s.day}`, chore: true, place: 'padang', at: 16 * 60 + 30, dur: 30, label: 'Denda kawad di padang kawad' });
    }
    // agency scenes: visits and calls that are not part of the unit's own training (procedures not yet verified)
    if (s.path === 'pegawai' && s.rank >= 4 && wd !== 0 && wd !== 6) {
      if (s.day % 3 === 0) jadV.push({ id: `bomba-${s.day}`, chore: true, place: 'pintu', at: 10 * 60 + 30, dur: 35, label: 'Lawatan bersama Balai Bomba (belum disahkan)' });
      if (s.day % 5 === 2) jadV.push({ id: `jpj-${s.day}`, chore: true, place: 'pintu', at: 14 * 60, dur: 30, label: 'Pemeriksaan bersama JPJ di pintu kem (belum disahkan)' });
      if (s.day % 3 === 1) jadV.push({ id: `pdrm-${s.day}`, chore: true, place: 'pintu', at: 10 * 60 + 15, dur: 35, label: 'Pemeriksaan keselamatan bersama PDRM (belum disahkan)' });
      if (s.day % 4 === 1) jadV.push({ id: `imigresen-${s.day}`, chore: true, place: 'pintu', at: 13 * 60 + 30, dur: 30, label: 'Pemeriksaan dokumen bersama Imigresen (belum disahkan)' });
      if (s.day % 6 === 3) jadV.push({ id: `perhutanan-${s.day}`, chore: true, place: 'trek', at: 15 * 60, dur: 40, label: 'Lawatan kawasan hutan simpan (belum disahkan)' });
      if (s.day % 6 === 4) jadV.push({ id: `apm-${s.day}`, chore: true, place: 'padang', at: 15 * 60 + 30, dur: 40, label: 'Latihan bersama APM kawasan kem (belum disahkan)' });
    }
    if (s.path === 'pegawai' && s.rank >= 2 && wd !== 0 && wd !== 6 && s.day % 7 === 5) jadV.push({ id: `hospital-${s.day}`, chore: true, place: 'dewan', at: 11 * 60, dur: 40, label: 'Lawatan ke Hospital Tentera berdekatan (belum disahkan)' });
    // rank-specific drill and meetings: each post gets its own scene
    if (s.path === 'llp' || (s.path === 'pegawai' && s.rank <= 3)) {
      if (wd !== 0 && wd !== 6 && s.day % 2 === 1) jadV.push({ id: `kawadp-${s.day}`, chore: true, place: 'padang', at: 7 * 60 + 30, dur: 40, label: 'Latihan kawad platun di padang kawad' });
    }
    if (s.path === 'pegawai' && s.rank >= 3 && s.rank <= 5 && wd !== 0 && wd !== 6 && s.day % 3 === 0) jadV.push({ id: `mesyk-${s.day}`, chore: true, place: 'pejabat', at: 14 * 60, dur: 35, label: 'Mesyuarat bersama komander kompeni dan platun' });
    if (s.path === 'pegawai' && s.rank >= 7 && wd !== 0 && wd !== 6 && s.day % 4 === 1) jadV.push({ id: `taklimat-${s.day}`, chore: true, place: 'pejabat', at: 9 * 60 + 30, dur: 40, label: 'Taklimat kepada pegawai markas briged' });
    if (s.path === 'pegawai' && (s.rank === 3 || s.rank === 2) && wd !== 0 && wd !== 6 && s.day % 4 === 2) jadV.push({ id: `lapangan-${s.day}`, chore: true, place: 'trek', at: 13 * 60, dur: 40, label: 'Pemeriksaan latihan lapangan di trek' });
    if (s.path === 'pegawai' && s.rank >= 9 && wd === 3 && s.day % 7 === 3) jadV.push({ id: `sidang-${s.day}`, chore: true, place: 'pejabat', at: 10 * 60, dur: 50, label: 'Sidang Majlis Tertinggi ATM' });
    // Panglima ATM weekday programme from the simulation brief; weekend is free
    if (s.path === 'pegawai' && s.rank === RANKS.pegawai.findIndex(r => r.name === 'Jeneral') && wd >= 1 && wd <= 5) {
      const tajuk = ['', 'Mesyuarat kepimpinan tertinggi ATM', 'Pengurusan dan kesiapsiagaan', 'Lawatan kerja ke kem', 'Hubungan diplomatik', 'Kebajikan dan sumber manusia'][wd];
      jadV.push({ id: `patj-${wd}-${s.day}`, chore: true, place: wd === 3 ? 'padang' : 'pejabat', at: 10 * 60, dur: 50, label: `${tajuk} (simulasi)` });
    }
    // Sunday morning: camp clean-up (gotong-royong) for everyone before the outing hours
    if (wd === 0) jadV.push({ id: `ahad-gotong-${s.day}`, chore: true, place: 'padang', at: 8 * 60 + 30, dur: 60, label: 'Gotong-royong kem (hari Ahad)' });
    // Kadet Pegawai and Leftenan Muda learn from a mentor every weekday afternoon
    if (wd >= 1 && wd <= 5 && s.path === 'pegawai' && s.rank <= 1) jadV.push({ id: `ajar-${s.day}`, chore: true, place: 'pejabat', at: 14 * 60, dur: 40, label: 'Belajar dengan pegawai pembimbing' });
    // field training in the forest on Tuesdays and Thursdays
    if (wd === 2 || wd === 4) jadV.push({ id: `hutan-${s.day}`, chore: true, place: 'hutan', at: 13 * 60, dur: 60, label: 'Latihan hutan: navigasi dan pergerakan' });
    // combat ration on Wednesday lunch for everyone
    if (wd === 3) jadV.push({ id: `rangsum-${s.day}`, chore: true, place: 'kantin', at: 12 * 60, dur: 30, label: 'Rangsum tempur: makan bersama platun' });
    // asset receipt on Thursdays for pegawai Kapten and above
    if (wd === 4 && s.path === 'pegawai' && s.rank >= 3) jadV.push({ id: `aset-${s.day}`, chore: true, place: 'aset', at: 10 * 60, dur: 40, label: 'Penerimaan aset dan kenderaan' });
    // visit by the Menteri Pertahanan every two weeks, on a weekday
    if (wd >= 1 && wd <= 5 && s.day % 14 === 4) jadV.push({ id: `menteri-${s.day}`, chore: true, place: 'padang', at: 10 * 60 + 30, dur: 45, label: 'Lawatan Menteri Pertahanan ke kem' });
    // every Monday the camp receives new recruits: llp players, and Leftenan Muda for pegawai
    if (wd === 1 && (s.path === 'llp' || (s.path === 'pegawai' && s.rank === 1))) jadV.push({ id: `terima-${s.day}`, chore: true, place: s.path === 'llp' ? 'padang' : 'pejabat', at: 8 * 60, dur: 40, label: 'Penerimaan anggota baru' });
    // an interruption every hour in working time, so the day is never empty
    if (((s.path === 'pegawai' && s.rank >= 2) || s.path === 'llp') && wd >= 1 && wd <= 5) {
      for (let h = 8; h <= 16; h++) jadV.push({ id: `gangguan-${s.day}-${h}`, chore: true, place: 'pejabat', at: h * 60 + 30, dur: 20, label: 'Gangguan: anggota datang melapor' });
    }
    // every rank has its own duty on weekdays
    const tg = TUGAS_PANGKAT[`${s.path}:${RANKS[s.path][s.rank]?.name}`];
    if (tg && wd >= 1 && wd <= 6) jadV.push({ id: `tugas-${s.day}`, chore: true, place: tg.tempat, at: tg.masa, dur: 45, label: tg.tugas });
    // follow-up items for promises made in earlier scenes
    if (wd !== 0 && wd !== 6) for (const j of s.janji ?? []) jadV.push({ id: `susulan-${j}`, chore: true, place: 'pejabat', at: 9 * 60, dur: 30, label: j === 'polis-sekatan' ? 'Tindakan susulan: permintaan balai polis' : j === 'pdrm-latihan' ? 'Tindakan susulan: latihan bersama PDRM' : 'Tindakan susulan: jambatan kampung' });
    if (c?.nama) jadV.push({ id: `perayaan-${s.day}`, chore: true, place: 'padang', at: 19 * 60, dur: 60, label: `Sambutan ${c.nama}` }); }
  return jadV;
}
// generals keep command briefings and chaplaincy, not classes. No marching ceremony: they review parades from the saluting dais instead.
const JENERAL_ACT = new Set<string>(['panglima', 'agama']);
/** field officers of Mejar and above have an official driver on weekdays: pick-up in the morning, drop-off in the evening */
function pemanduItems(s: Save): SchedItem[] {
  if (s.path !== 'pegawai' || s.day % 7 === 0 || s.day % 7 === 6 || sedangCuti(s)) return [];
  const L = RANKS.pegawai, mejar = L.findIndex(r => r.name === 'Mejar'), brig = L.findIndex(r => r.name === 'Brigedier Jeneral');
  const out: SchedItem[] = [];
  if (s.rank >= mejar) out.push(
    { id: `pandu-pagi-${s.day}`, chore: true, place: 'rumah', at: 7 * 60, dur: 25, label: 'Pemandu ambil pegawai di kuarters' },
    { id: `pandu-petang-${s.day}`, chore: true, place: 'rumah', at: 17 * 60 + 30, dur: 25, label: 'Pemandu hantar pegawai pulang ke kuarters' });
  // generals chair the brigade's morning meeting at headquarters
  if (s.rank >= brig) {
    // the general's week rotates: three different orders of the same duties, so no two days run alike
    const d = s.day, k = d % 3, tugas = (id: string, at: number, place: Place, dur: number, label: string): SchedItem => ({ id: `${id}-${d}`, chore: true, place, at, dur, label });
    const mesy = (at: number) => tugas('mesy', at, 'pejabat', 60, JAWATAN[RANKS.pegawai[s.rank]?.name ?? '']?.mesy ?? 'Mesyuarat Markas Briged');
    const arah = (at: number) => tugas('arahan', at, 'pejabat', 30, 'Arahan kepada anak buah');
    const cadang = (at: number) => tugas('cadangan', at, 'pejabat', 40, 'Terima cadangan anak buah');
    const lawat = (at: number) => tugas('lawat', at, 'padang', 60, 'Lawatan pemeriksaan unit');
    const pantau = (at: number) => tugas('pantau', at, 'kompeni', 30, 'Pantau anak buah dan tugas mereka');
    const agensi = (at: number) => tugas('agensi', at, 'pintu', 60, 'Lawatan PDRM dan agensi lain');
    const rasmi = (at: number) => tugas('rasmi', at, 'padang', 40, 'Hadir perasmian');
    const jk = RANKS.pegawai[s.rank]?.name === 'Jeneral' ? 'jen-pat' : 'jen-panglima', jl = PERANAN[jk], pr = (at: number, n: number): SchedItem => ({ id: `peranan-${jk}-${(d + n) % jl.length}#${d}`, chore: true, place: jl[(d + n) % jl.length].tempat, at, dur: 45, label: jl[(d + n) % jl.length].label });
    out.push(pr(15 * 60 + 30, 0));
    out.push(...(k === 0 ? [pantau(8 * 60), cadang(10 * 60), arah(11 * 60), agensi(14 * 60 + 30)]
      : k === 1 ? [pantau(8 * 60), arah(9 * 60 + 30), lawat(11 * 60), rasmi(16 * 60)]
      : [mesy(10 * 60), cadang(13 * 60), agensi(15 * 60), pantau(16 * 60 + 30)]));
  }
  return out;
}
/** a general gives orders to the staff: praise, a firm order, or a reprimand. Each member can be dealt with once. */
function jeneralArahan(it: SchedItem): void {
  const s = save!;
  const done = new Set<number>();
  const rows = () => s.squad.map((m, i) => `<div class="card" style="padding:10px;margin:6px 0;border-top-color:#4fb6ff"><b>${m.rank} ${esc(m.name)}</b> <small class="fine">Semangat ${m.moral}</small>
    <div class="opts" style="flex-direction:row;flex-wrap:wrap;gap:6px;margin-top:6px">
      <button data-a="${i}:arah" ${done.has(i) ? 'disabled' : ''}>Beri arahan tegas</button>
      <button data-a="${i}:puji" ${done.has(i) ? 'disabled' : ''}>Puji</button>
      <button data-a="${i}:marah" ${done.has(i) ? 'disabled' : ''} class="no">Marah</button>
    </div></div>`).join('');
  openModal(`<small class="kicker">${it.label}</small><h2>Arahan jeneral</h2>
    <p>Anda memanggil ketua staf dan anak buah ke pejabat. Setiap anggota boleh diberi satu tindakan hari ini.</p>
    <div id="arahanRows">${rows()}</div>
    <button class="go2 wide" id="arahanTutup">Selesai</button>`, root => {
    const wire = () => root.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => b.onclick = () => {
      const [idx, aksi] = b.dataset.a!.split(':'), i = Number(idx), m = s.squad[i];
      if (done.has(i)) return;
      done.add(i);
      if (aksi === 'arah') { m.moral = Math.min(100, m.moral + 2); addStat(s, 'kepimpinan', 1); toast(`${m.name}: arahan diterima, akur.`); }
      if (aksi === 'puji') { m.moral = Math.min(100, m.moral + 8); addStat(s, 'kepimpinan', 1); toast(`${m.name}: semangat naik.`); }
      if (aksi === 'marah') { m.moral = Math.max(0, m.moral - 10); addStat(s, 'disiplin', 1); toast(`${m.name}: teguran diberi. Semangat turun.`); }
      s.energy = Math.max(0, s.energy - 2);
      writeSave(s); renderHud();
      root.querySelector('#arahanRows')!.innerHTML = rows(); wire();
    });
    wire();
    root.querySelector('#arahanTutup')!.addEventListener('click', () => closeModal());
  });
  s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
  writeSave(s);
}

/** a general's office hour: subordinates bring proposals, he decides on each one */
const CADANGAN = [
  { who: 'Ketua staf', teks: 'Mohon kelulusan untuk tambah sesi kawad malam bagi kompeni baharu.', lulus: 'Kawad malam diluluskan dua kali seminggu.', tolak: 'Kawad malam ditolak. Anggota perlu rehat.' },
  { who: 'Pegawai logistik', teks: 'Cadangkan tukar pembekal makanan dewan kerana aduan kualiti.', lulus: 'Pembekal baharu diluluskan dengan tempoh percubaan.', tolak: 'Tukar pembekal ditangguh. Kaji semula dahulu.' },
  { who: 'Pegawai kebajikan', teks: 'Mohon peruntukan untuk memperbaiki bilik solat dan surau di berek.', lulus: 'Peruntukan surau diluluskan dan kerja dijadualkan.', tolak: 'Peruntukan surau ditolak buat masa ini.' },
  { who: 'Pegawai latihan', teks: 'Cadangkan pengubahsuaian jadual latihan supaya tidak bertindih dengan kursus.', lulus: 'Jadual latihan diubah suai mengikut cadangan.', tolak: 'Jadual kekal. Kursus diutamakan.' },
];

function jeneralCadangan(it: SchedItem): void {
  const s = save!;
  const pilih = CADANGAN[s.day % CADANGAN.length], pemohon = s.squad[0];
  const keputusan = (lulus: boolean) => {
    if (lulus) { addStat(s, 'kepimpinan', 1); if (pemohon) pemohon.moral = Math.min(100, pemohon.moral + 4); }
    else { addStat(s, 'disiplin', 1); if (pemohon) pemohon.moral = Math.max(0, pemohon.moral - 2); }
    s.energy = Math.max(0, s.energy - 3);
    s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
    writeSave(s); renderHud(); sfx.ok();
    closeModal();
    toast(lulus ? pilih.lulus : pilih.tolak);
  };
  openModal(`<small class="kicker">${it.label}</small><h2>Cadangan dari ${pilih.who}</h2>
    <p>${pilih.teks}</p>
    <div class="opts">
      <button id="cadangLulus"><b>Luluskan</b> Sokong cadangan ini.</button>
      <button id="cadangTolak" class="no"><b>Tolak</b> Tidak dibenarkan buat masa ini.</button>
    </div>`, root => {
    root.querySelector('#cadangLulus')!.addEventListener('click', () => keputusan(true));
    root.querySelector('#cadangTolak')!.addEventListener('click', () => keputusan(false));
  });
}

/** a general's day: chair the morning meeting, then inspect a unit. No drill, no range. */
/** monitor the company: check each member's duties and fine any lapse (the fine is recorded, not cash) */
function jeneralPantau(it: SchedItem): void {
  const s = save!;
  const done = new Set<number>();
  const rows = () => s.squad.map((m, i) => `<div class="card" style="padding:10px;margin:6px 0"><b>${m.rank} ${esc(m.name)}</b> <small class="fine">Semangat ${m.moral} · Tugas: ${done.has(i) ? 'disemak' : 'belum disemak'}</small>
    <div class="opts" style="flex-direction:row;gap:6px;margin-top:6px">
      <button data-f="${i}" ${done.has(i) ? 'disabled' : ''} class="no">Denda kerana lalai tugas</button>
    </div></div>`).join('');
  openModal(`<small class="kicker">${it.label}</small><h2>Pantau anak buah</h2>
    <p>Semak tugas setiap anggota. Denda bagi anggota yang lalai. Anggota yang betul-betul bertugas tidak perlu didenda.</p>
    <div id="pantauRows">${rows()}</div>
    <button class="go2 wide" id="pantauTutup">Selesai</button>`, root => {
    const wire = () => root.querySelectorAll<HTMLButtonElement>('[data-f]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.f), m = s.squad[i];
      done.add(i);
      m.moral = Math.max(0, m.moral - 6); addStat(s, 'disiplin', 1); s.energy = Math.max(0, s.energy - 1);
      toast(`${m.name}: denda dikenakan. Semangat turun.`);
      writeSave(s); renderHud();
      root.querySelector('#pantauRows')!.innerHTML = rows(); wire();
    });
    wire();
    root.querySelector('#pantauTutup')!.addEventListener('click', () => closeModal());
  });
  s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
  writeSave(s);
}

/** a duty for the rank: the role of the day, with its effect on discipline or leadership */
function perananChore(it: SchedItem): void {
  const s = save!;
  const base = it.id.split('#')[0], cut = base.lastIndexOf('-'), tier = base.slice('peranan-'.length, cut), idx = Number(base.slice(cut + 1));
  const d = PERANAN[tier][idx];
  if (d.scene) { pejabatScene(it, d.label, d.teks, d.stat, d.tenaga); return; }
  s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
  s.energy = Math.max(0, s.energy - d.tenaga);
  addStat(s, d.stat, 1);
  writeSave(s); renderHud(); sfx.ok();
  openModal(`<small class="kicker">${it.label}</small><h2>${d.label}</h2>
    <p>${d.teks}</p>
    <p class="chg"><span class="up">${d.stat === 'kepimpinan' ? 'Kepimpinan' : 'Disiplin'} +1</span> <span class="fine">Tenaga -${d.tenaga}</span></p>
    <button class="go2 wide" data-close>Teruskan</button>`);
}

/** a scene with a choice: every option has its effect and a line for the result */
type Pilihan = [string, string, (s: Save) => void, string];
function sceneTerpilih(it: SchedItem, tajuk: string, kicker: string, teks: string, pilihan: Pilihan[]): void {
  openModal(`<small class="kicker">${kicker}</small><h2>${tajuk}</h2>
    <p>${teks}</p>
    <div class="opts">${pilihan.map((p, k) => `<button data-k="${k}"><b>${p[0]}</b><small>${p[1]}</small></button>`).join('')}</div>`, root => {
    root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => {
      const p = pilihan[Number(b.dataset.k)];
      const s = save!; p[2](s);
      s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
      writeSave(s); renderHud(); closeModal(); sfx.ok(); toast(p[3]);
    });
  });
}

/** a promise made in a scene: it comes back as a follow-up item on the timetable */
function janjiTambah(st: Save, id: string): void { st.janji = [...(st.janji ?? []).filter(x => x !== id), id]; }

type Langkah = { kicker: string; tajuk: string; teks: string; pilihan: [string, string, (st: Save) => void, string, number?][] };
/** a scene with several steps: a choice can lead to the next step; the last step ends the activity */
function sceneLangkah(it: SchedItem, langkah: Langkah[], mula: number, selesai?: (st: Save) => void): void {
  const tunjuk = (i: number): void => {
    const L = langkah[i];
    openModal(`<small class="kicker">${L.kicker}</small><h2>${L.tajuk}</h2>
      <p>${L.teks}</p>
      <div class="opts">${L.pilihan.map((p, k) => `<button data-k="${k}"><b>${p[0]}</b><small>${p[1]}</small></button>`).join('')}</div>`, root => {
      root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => {
        const p = L.pilihan[Number(b.dataset.k)], st = save!;
        p[2](st); toast(p[3]);
        if (p[4] !== undefined) { writeSave(st); renderHud(); tunjuk(p[4]); return; }
        selesai?.(st); st.done.push(it.id); st.time = Math.max(st.time, it.at) + it.dur;
        writeSave(st); renderHud(); closeModal(); sfx.ok();
      });
    });
  };
  tunjuk(mula);
}

/** follow-up scenes for promises: each one ends by removing its promise */
const SUSULAN: Record<string, Langkah[]> = {
  'polis-sekatan': [{ kicker: 'Susulan · balai polis', tajuk: 'Permintaan sekatan jalan', teks: 'Ketua balai polis menghantar surat meminta anggota membantu sekatan jalan malam ini.', pilihan: [
    ['Hantar 10 anggota', 'Bantuan penuh.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 8); }, 'Sekatan berjalan lancar. Disiplin +1, tenaga -8.'],
    ['Hantar 4 anggota', 'Bantuan separa.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Ketua balai kurang berpuas hati. Imej -1.'],
    ['Tangguhkan', 'Tidak dapat membantu minggu ini.', st => { st.imej = Math.max(0, st.imej - 2); }, 'Permintaan ditangguh. Imej -2.'],
  ] }],
  'pdrm-latihan': [{ kicker: 'Susulan · PDRM', tajuk: 'Latihan kawalan rusuhan bersama', teks: 'Pegawai PDRM datang merancang latihan dan mahu tahu tarikh serta bilangan anggota.', pilihan: [
    ['Sahkan 20 anggota', 'Latihan penuh.', st => { addStat(st, 'disiplin', 2); st.energy = Math.max(0, st.energy - 10); }, 'Latihan bersama disahkan. Disiplin +2.'],
    ['Sahkan 8 anggota', 'Latihan kecil.', st => { st.imej = Math.max(0, st.imej - 1); }, 'PDRM kurang berpuas hati. Imej -1.'],
    ['Tangguhkan', 'Belum sesuai.', st => { st.imej = Math.max(0, st.imej - 2); }, 'Latihan ditangguh. Imej -2.'],
  ] }],
  'kampung-bantuan': [{ kicker: 'Susulan · kampung', tajuk: 'Jambatan kayu di kampung', teks: 'Penduduk yang melambai minggu lepas datang semula. Jambatan kayu makin rosak dan kanak-kanak sudah mula melintas.', pilihan: [
    ['Arah pasukan kejuruteraan', 'Hantar sapper membaiki jambatan.', st => { addStat(st, 'kepimpinan', 2); st.imej = Math.min(100, st.imej + 3); }, 'Jambatan dibaiki. Kepimpinan +2, imej +3.'],
    ['Beri bahan binaan sahaja', 'Serah papan dan paku, biar penduduk buat sendiri.', st => { st.imej = Math.min(100, st.imej + 1); st.money = Math.max(0, st.money - 40); }, 'Penduduk berterima kasih. Imej +1, RM40.'],
    ['Tangguhkan', 'Belum ada peruntukan.', st => { st.imej = Math.max(0, st.imej - 2); }, 'Penduduk kecewa. Imej -2.'],
  ] }],
};
function sceneSusulan(it: SchedItem): void {
  const j = it.id.slice('susulan-'.length), L = SUSULAN[j];
  if (!L) return;
  sceneLangkah(it, L, 0, st => { st.janji = (st.janji ?? []).filter(x => x !== j); });
}

/** a ride to the office with a driver: time to read the file, talk with the driver, or rest */
function sceneKereta(it: SchedItem): void {
  sceneLangkah(it, [
    { kicker: 'Perjalanan', tajuk: 'Dalam kereta bersama pemandu', teks: 'Pemandu bertanya jalan mana patut diambil. Jalan utama sesak, jalan kampung lebih lama tapi lengang.', pilihan: [
      ['Ikut jalan utama', 'Lebih cepat tetapi sesak.', () => {}, 'Kereta bergerak perlahan di jalan utama.', 1],
      ['Ikut jalan kampung', 'Lebih lama tetapi boleh bertemu penduduk.', st => { st.energy = Math.max(0, st.energy - 2); }, 'Anda melalui kampung kecil. Tenaga -2.', 2],
    ] },
    { kicker: 'Perjalanan', tajuk: 'Kesesakan di simpang', teks: 'Sebuah kereta cuba mencelah. Pemandu menekan hon dan kelihatan geram.', pilihan: [
      ['Tenangkan pemandu', 'Minta pemandu bertenang.', st => { st.imej = Math.min(100, st.imej + 2); }, 'Pemandu mengangguk. Imej +2.'],
      ['Biarkan', 'Teruskan membaca fail.', st => { addStat(st, 'kepimpinan', 1); }, 'Kepimpinan +1.'],
    ] },
    { kicker: 'Perjalanan', tajuk: 'Penduduk kampung melambai', teks: 'Seorang penduduk melambai dari tepi jalan. Dia seperti mahu bercakap dengan anda.', pilihan: [
      ['Berhenti dan dengar', 'Minta pemandu berhenti sebentar.', st => { st.imej = Math.min(100, st.imej + 4); janjiTambah(st, 'kampung-bantuan'); }, 'Penduduk minta bantuan membaiki jambatan kayu. Imej +4. Permintaan direkod.'],
      ['Teruskan perjalanan', 'Tidak sempat berhenti.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Penduduk itu kecewa. Imej -1.'],
    ] },
  ], 0);
}

/** a courtesy visit to the police post near camp: the officer greets the OC and sets out the cooperation */
function sceneHormat(it: SchedItem): void {
  const k = 'Kerjasama agensi · belum disahkan';
  sceneLangkah(it, [
    { kicker: k, tajuk: 'Kunjungan hormat ke Balai Polis', teks: 'Ketua balai menyambut anda di pintu. Apa yang anda bawa ke perbincangan?', pilihan: [
      ['Terangkan kerjasama latihan dan keselamatan', 'Tawarkan latihan bersama dan bantuan sekatan.', st => { addStat(st, 'kepimpinan', 1); }, 'Ketua balai tertarik dengan cadangan ini. Kepimpinan +1.', 1],
      ['Serah cenderamata ringkas', 'Sekadar tanda hormat.', st => { st.imej = Math.min(100, st.imej + 1); st.money = Math.max(0, st.money - 20); }, 'Cenderamata diterima dengan senyuman. Imej +1, RM20.', 2],
      ['Ucap salam dan beredar', 'Kunjungan singkat.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Kunjungan singkat. Imej +1.'],
    ] },
    { kicker: k, tajuk: 'Permintaan bantuan', teks: 'Ketua balai bertanya sama ada kem boleh membantu sekatan jalan malam ini. Jawapan anda akan direkod sebagai janji.', pilihan: [
      ['Setuju hantar bantuan', 'Ia menjadi tugas susulan.', st => { addStat(st, 'kepimpinan', 2); janjiTambah(st, 'polis-sekatan'); }, 'Janji direkod. Kepimpinan +2.'],
      ['Tawar latihan bersama dahulu', 'Bantuan selepas latihan.', st => { addStat(st, 'disiplin', 1); }, 'Ketua balai bersetuju dengan syarat. Disiplin +1.'],
    ] },
    { kicker: k, tajuk: 'Penutup', teks: 'Sebelum beredar, ketua balai mengucapkan terima kasih.', pilihan: [
      ['Beredar dengan hormat', 'Tamat kunjungan.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Imej +1.'],
    ] },
  ], 0);
}

/** punishment drill: a sloppy turnout on the square is answered with drill */
function sceneDendaKawad(it: SchedItem): void {
  sceneTerpilih(it, 'Denda kawad di padang kawad', 'Disiplin', 'Beberapa anggota datang berbaris tidak kemas dan kasut tak digilap. Pegawai kanan di padang meminta anda memutuskan denda.', [
    ['Suruh berlari keliling padang kawad', 'Sepuluh pusingan padang sambil membawa beg. Cergas tapi keletihan.', st => { st.energy = Math.max(0, st.energy - 10); addStat(st, 'kecergasan', 1); st.imej = Math.min(100, st.imej + 1); }, 'Anggota berlari dengan penuh disiplin. Kecergasan +1, imej +1.'],
    ['Denda kawad di tempat', 'Kawad berulang di bawah panas sehingga barisan kemas.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 6); }, 'Barisan kemas semula. Disiplin +1.'],
    ['Maafkan kali ini', 'Beri amaran dan tidak memberi denda.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Anggota berterima kasih. Imej -1, anggota lain mula meremehkan peraturan.'],
  ]);
}

/** a visit or joint activity with another agency: fire, traffic, civil defence, hospital (procedures not yet verified) */
function sceneAgensi(it: SchedItem): void {
  const k = it.id.split('-')[0], K = 'Kerjasama agensi · belum disahkan';
  const cerita: Record<string, Langkah[]> = {
    bomba: [
      { kicker: K, tajuk: 'Lawatan Balai Bomba', teks: 'Pegawai bomba menunjukkan peralatan dan menerangkan prosedur kecemasan kebakaran di kawasan kem.', pilihan: [
        ['Sertai latihan pemadaman api', 'Anggota turut serta dalam latihan.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 8); }, 'Latihan lancar. Kepimpinan +1.', 1],
        ['Tanya tentang prosedur kecemasan', 'Minta penerangan lengkap untuk kem.', st => { addStat(st, 'disiplin', 1); }, 'Prosedur diterangkan dengan terperinci. Disiplin +1.', 1],
        ['Ucap terima kasih dan beredar', 'Kunjungan ringkas.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Imej +1.'],
      ] },
      { kicker: K, tajuk: 'Cadangan latihan kecemasan', teks: 'Pegawai bomba menawarkan latihan kecemasan bersama di kem. Keputusan anda akan dicatat.', pilihan: [
        ['Setuju adakan latihan bersama', 'Latihan kecemasan di kem.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 4); }, 'Latihan dirancang. Kepimpinan +1.'],
        ['Tidak perlu buat masa ini', 'Simpan cadangan untuk kemudian.', st => { addStat(st, 'disiplin', 1); }, 'Disiplin +1.'],
      ] },
    ],
    jpj: [
      { kicker: K, tajuk: 'Pemeriksaan JPJ di pintu kem', teks: 'Pegawai JPJ memeriksa kenderaan dan dokumen anggota yang keluar masuk kem.', pilihan: [
        ['Bantu pemeriksaan dengan teratur', 'Arah anggota berbaris dan sediakan dokumen.', st => { addStat(st, 'disiplin', 1); st.imej = Math.min(100, st.imej + 2); }, 'Pemeriksaan selesai tanpa masalah. Disiplin +1, imej +2.'],
        ['Serah tugas kepada pegawai bawahan', 'Biar pegawai muda uruskan.', st => { addStat(st, 'kepimpinan', 1); }, 'Pegawai muda menguruskannya dengan baik. Kepimpinan +1.'],
        ['Tegur kenderaan tidak ikut peraturan', 'Pemandu yang melanggar peraturan dipanggil ke pejabat.', st => { addStat(st, 'disiplin', 1); st.imej = Math.max(0, st.imej - 1); }, 'Pemandu itu merungut. Disiplin +1, imej -1.'],
      ] },
    ],
    apm: [
      { kicker: K, tajuk: 'Latihan bersama APM', teks: 'Pasukan APM mengadakan latihan bantuan bencana di kawasan kem.', pilihan: [
        ['Sertai latihan bersama', 'Anggota dan sukarelawan APM berlatih bersama.', st => { addStat(st, 'kepimpinan', 2); st.energy = Math.max(0, st.energy - 10); }, 'Kerjasama erat terjalin. Kepimpinan +2.'],
        ['Sediakan kemudahan untuk latihan', 'Serah stor dan bilik mesyuarat kepada APM.', st => { st.imej = Math.min(100, st.imej + 2); }, 'APM berterima kasih. Imej +2.'],
        ['Hantar pegawai pemerhati', 'Hantar seorang pegawai untuk memerhati sahaja.', st => { addStat(st, 'disiplin', 1); }, 'Pemerhati menyediakan laporan ringkas. Disiplin +1.'],
      ] },
    ],
    hospital: [
      { kicker: K, tajuk: 'Lawatan ke Hospital Tentera', teks: 'Anda melawat anggota yang sedang dirawat dan berbincang dengan pegawai perubatan tentang kebajikan anggota.', pilihan: [
        ['Melawat anggota yang dirawat', 'Bertanya khabar dan memberi semangat.', st => { st.imej = Math.min(100, st.imej + 3); addStat(st, 'kepimpinan', 1); }, 'Anggota itu tersenyum. Imej +3, kepimpinan +1.', 1],
        ['Berbincang dengan pegawai perubatan', 'Tanya tentang kesihatan dan keperluan unit.', st => { addStat(st, 'disiplin', 1); }, 'Keperluan unit dicatat. Disiplin +1.', 1],
        ['Lawat sepintas lalu', 'Singgah sebentar dan terus pergi.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Anggota itu kecewa. Imej -1.'],
      ] },
      { kicker: K, tajuk: 'Keperluan unit', teks: 'Pegawai perubatan menyenaraikan keperluan: ubat asas dan kemudahan rawatan segera.', pilihan: [
        ['Minta kem sediakan kit rawatan', 'Hubungi stor untuk kit tambahan.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 2); }, 'Kit disediakan. Kepimpinan +1.'],
        ['Catat dan lapor kemudian', 'Simpan untuk laporan mingguan.', st => { addStat(st, 'disiplin', 1); }, 'Dicatat. Disiplin +1.'],
      ] },
    ],
    pdrm: [
      { kicker: K, tajuk: 'Pemeriksaan keselamatan kem', teks: 'Pegawai PDRM mahu memeriksa pintu dan stor kem bersama pegawai kem.', pilihan: [
        ['Benarkan pemeriksaan pintu dan stor', 'Terbuka dan telus.', st => { addStat(st, 'disiplin', 1); }, 'Pemeriksaan dibuat. Disiplin +1.', 1],
        ['Minta pemeriksaan dibuat bersama komander', 'Pastikan prosedur kem dihormati.', st => { addStat(st, 'kepimpinan', 1); }, 'Pemeriksaan selesai dengan teratur. Kepimpinan +1.'],
        ['Tolak dengan sopan', 'Tidak benarkan pada masa ini.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Pegawai PDRM beredar. Imej -1.'],
      ] },
      { kicker: K, tajuk: 'Cadangan latihan bersama', teks: 'Pegawai PDRM mencadangkan latihan kawalan rusuhan. Jawapan anda akan dicatat sebagai janji.', pilihan: [
        ['Setuju latihan kawalan rusuhan', 'Ia menjadi tugas susulan.', st => { addStat(st, 'kepimpinan', 2); janjiTambah(st, 'pdrm-latihan'); }, 'Janji direkod. Kepimpinan +2.'],
        ['Cadang latihan kawalan trafik', 'Lebih sesuai untuk kampung berdekatan.', st => { st.imej = Math.min(100, st.imej + 2); }, 'Pegawai PDRM bersetuju. Imej +2.'],
        ['Tangguh cadangan', 'Belum ada masa.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Cadangan ditangguh. Imej -1.'],
      ] },
    ],
    imigresen: [
      { kicker: K, tajuk: 'Pemeriksaan dokumen di pintu kem', teks: 'Pegawai Imigresen memeriksa dokumen dan kad pengenalan anggota yang masuk kem.', pilihan: [
        ['Bantu pemeriksaan dengan teratur', 'Arah anggota berbaris.', st => { addStat(st, 'disiplin', 1); st.imej = Math.min(100, st.imej + 1); }, 'Pemeriksaan lancar. Disiplin +1, imej +1.'],
        ['Serah kepada pegawai bawahan', 'Biar pegawai muda uruskan.', st => { addStat(st, 'kepimpinan', 1); }, 'Diuruskan dengan baik. Kepimpinan +1.'],
        ['Tegur anggota yang tidak bawa kad', 'Tahan sebentar dan minta bawa kad.', st => { addStat(st, 'disiplin', 1); st.imej = Math.max(0, st.imej - 1); }, 'Anggota itu merungut. Disiplin +1, imej -1.'],
      ] },
    ],
    perhutanan: [
      { kicker: K, tajuk: 'Kawasan hutan simpan berdekatan', teks: 'Pegawai Perhutanan menawarkan kawasan hutan simpan untuk latihan navigasi, dengan syarat keselamatan.', pilihan: [
        ['Benarkan latihan navigasi di kawasan itu', 'Dengan pemerhati dan peta yang dikemas kini.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 4); }, 'Kawasan dibenarkan. Kepimpinan +1.', 1],
        ['Minta kawasan dikecualikan', 'Terlalu jauh untuk latihan.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Pegawai Perhutanan memahami. Imej +1.'],
      ] },
      { kicker: K, tajuk: 'Keselamatan di hutan', teks: 'Pegawai Perhutanan bertanya sama ada anggota akan diiringi pemerhati semasa latihan.', pilihan: [
        ['Tambah pemerhati', 'Seorang pegawai di setiap kumpulan.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 2); }, 'Keselamatan terjamin. Disiplin +1.'],
        ['Teruskan tanpa pemerhati', 'Anggota berpengalaman sudah ada.', st => { st.imej = Math.max(0, st.imej - 2); }, 'Pegawai Perhutanan tidak puas hati. Imej -2.'],
      ] },
    ],
  };
  const L = cerita[k];
  if (!L) return;
  sceneLangkah(it, L, 0);
}

/** platoon drill: the officer or senior NCO takes the squad through the drill square */
function sceneKawadPlatun(it: SchedItem): void {
  sceneTerpilih(it, 'Latihan kawad platun', 'Latihan', 'Platun berkumpul di padang kawad. Pergerakan kawad belum rapi dan sebahagian anggota masih keliru dengan arahan.', [
    ['Ulang arahan satu persatu', 'Perlahan dan jelas, sehingga semua faham.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 6); }, 'Platun mula bergerak dengan betul. Kepimpinan +1.'],
    ['Teruskan dengan kadar biasa', 'Pergerakan dipercepatkan supaya cepat siap.', st => { addStat(st, 'disiplin', 1); st.imej = Math.max(0, st.imej - 1); }, 'Beberapa anggota ketinggalan. Disiplin +1, imej -1.'],
    ['Minta sarjan latih pergerakan', 'Serahkan latihan kepada sarjan dan pantau dari jauh.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.min(100, st.energy + 3); }, 'Sarjan memimpin dengan baik. Kepimpinan +1.'],
  ]);
}

/** a meeting with the company commander and platoon leaders on the day's problems */
function sceneMesyuarat(it: SchedItem): void {
  sceneTerpilih(it, 'Mesyuarat komander dan ketua platun', 'Pentadbiran', 'Ketua platun membawa tiga isu: peralatan rosak, cuti yang bertindih dan kehadiran rendah untuk latihan malam.', [
    ['Lulus cuti dengan syarat', 'Benarkan cuti asalkan ada pengganti tugas jaga.', st => { addStat(st, 'kepimpinan', 1); st.imej = Math.min(100, st.imej + 1); }, 'Keputusan diterima baik. Kepimpinan +1, imej +1.'],
    ['Tangguh semua keputusan', 'Minta laporan lengkap dahulu.', st => { addStat(st, 'disiplin', 1); }, 'Laporan lengkap dijanjikan minggu depan. Disiplin +1.'],
    ['Beri tanggungjawab kepada ketua platun', 'Setiap ketua platun uruskan isunya sendiri.', st => { addStat(st, 'kepimpinan', 2); st.energy = Math.max(0, st.energy - 4); }, 'Isu diselesaikan dengan cepat. Kepimpinan +2.'],
  ]);
}

/** a briefing for the brigade staff: the commander sets the week's priority */
function sceneTaklimat(it: SchedItem): void {
  sceneTerpilih(it, 'Taklimat pegawai markas briged', 'Pentadbiran', 'Pegawai markas menunggu arahan minggu ini. Latihan lapangan, belanjawan dan kebajikan anggota semuanya perlu diputuskan.', [
    ['Utamakan latihan lapangan', 'Tambah dua sesi latihan di hutan latihan minggu ini.', st => { addStat(st, 'disiplin', 2); st.energy = Math.max(0, st.energy - 8); }, 'Jadual latihan diubah. Disiplin +2.'],
    ['Utamakan kebajikan anggota', 'Peruntukkan masa untuk cuti dan kemudahan asrama.', st => { st.imej = Math.min(100, st.imej + 3); }, 'Anggota berterima kasih. Imej +3.'],
    ['Teruskan jadual sedia ada', 'Tiada perubahan kepada jadual.', st => { addStat(st, 'kepimpinan', 1); }, 'Jadual kekal. Kepimpinan +1.'],
  ]);
}

/** a field exercise inspection on the training track: the officer checks the squad's endurance and safety */
function sceneLapangan(it: SchedItem): void {
  sceneTerpilih(it, 'Pemeriksaan latihan lapangan', 'Latihan lapangan', 'Anggota sedang berlari di trek dengan beg galas. Seorang anggota kelihatan letih dan tidak minum air.', [
    ['Hentikan sebentar dan beri air', 'Pastikan anggota itu selamat sebelum sambung latihan.', st => { addStat(st, 'kepimpinan', 1); st.imej = Math.min(100, st.imej + 2); }, 'Anggota itu pulih. Kepimpinan +1, imej +2.'],
    ['Teruskan latihan mengikut jadual', 'Latihan tidak boleh tertangguh.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 5); }, 'Latihan selesai tepat pada masa. Disiplin +1.'],
    ['Lapor kepada sarjan dan rehat', 'Serah kepada sarjan dan pastikan rekod kesihatan dikemas kini.', st => { addStat(st, 'kepimpinan', 1); }, 'Rekod dikemas kini. Kepimpinan +1.'],
  ]);
}

/** the Armed Forces Council meets on the first Wednesday of the cycle: the Panglima presents the priorities */
function sceneSidang(it: SchedItem): void {
  sceneTerpilih(it, 'Sidang Majlis Tertinggi ATM', 'Keputusan strategik', 'Ahli majlis menunggu keputusan Panglima Angkatan Tentera tentang keutamaan belanjawan, latihan dan kerjasama dengan agensi.', [
    ['Utamakan latihan dan kesiapsiagaan', 'Peruntukkan lebih banyak untuk latihan lapangan dan peralatan.', st => { addStat(st, 'kepimpinan', 2); st.energy = Math.max(0, st.energy - 8); }, 'Majlis bersetuju. Kepimpinan +2.'],
    ['Utamakan kebajikan anggota', 'Peruntukkan untuk kemudahan kediaman dan kesihatan.', st => { st.imej = Math.min(100, st.imej + 3); }, 'Keputusan diterima baik. Imej +3.'],
    ['Tangguh untuk kajian semula', 'Minta kajian lanjut sebelum memutuskan.', st => { addStat(st, 'disiplin', 1); }, 'Kajian lanjut ditetapkan. Disiplin +1.'],
  ]);
}

/** the Panglima ATM's weekday programme (simulation): each day has a two-step scene */
function scenePAT(it: SchedItem): void {
  const hari = Number(it.id.split('-')[1]), K = 'Simulasi · Panglima ATM';
  const cerita: Record<number, Langkah[]> = {
    1: [
      { kicker: K, tajuk: 'Mesyuarat kepimpinan tertinggi ATM', teks: 'Panglima-panglima perkhidmatan membentangkan laporan minggu lepas. Ada isu disiplin yang perlu diberi perhatian.', pilihan: [
        ['Dengar laporan tiga perkhidmatan', 'Minta setiap panglima bentang laporan ringkas.', st => { addStat(st, 'kepimpinan', 1); }, 'Laporan diterima. Kepimpinan +1.', 1],
        ['Tekan soal disiplin', 'Minta penjelasan tentang kes disiplin.', st => { addStat(st, 'disiplin', 1); }, 'Kes disiplin dibincang. Disiplin +1.', 1],
        ['Minta laporan bertulis dahulu', 'Tangguh perbincangan ke minggu depan.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Mesyuarat ditangguh. Imej -1.'],
      ] },
      { kicker: K, tajuk: 'Keputusan mesyuarat', teks: 'Mesyuarat menunggu keputusan akhir tentang keutamaan latihan minggu depan.', pilihan: [
        ['Luluskan keutamaan latihan', 'Latihan lapangan diberi keutamaan.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 4); }, 'Keputusan diluluskan. Kepimpinan +1.'],
        ['Tangguh keputusan', 'Minta kajian lanjut.', () => {}, 'Keputusan ditangguh.'],
      ] },
    ],
    2: [
      { kicker: K, tajuk: 'Pengurusan dan kesiapsiagaan', teks: 'Laporan peruntukan dan pembangunan aset tiba di meja anda. Ada dua perkara yang perlu diputuskan.', pilihan: [
        ['Semak peruntukan aset', 'Teliti perbelanjaan setiap unit.', st => { addStat(st, 'kepimpinan', 1); }, 'Peruntukan diteliti. Kepimpinan +1.', 1],
        ['Semak kesiapsiagaan unit', 'Minta laporan kesiapsiagaan setiap unit.', st => { addStat(st, 'disiplin', 1); }, 'Kesiapsiagaan disemak. Disiplin +1.', 1],
      ] },
      { kicker: K, tajuk: 'Keputusan pengurusan', teks: 'Keputusan anda akan disampaikan kepada pegawai kanan.', pilihan: [
        ['Sahkan keputusan segera', 'Keputusan dihantar hari ini.', st => { addStat(st, 'kepimpinan', 1); }, 'Keputusan dihantar. Kepimpinan +1.'],
        ['Tunggu laporan lengkap', 'Keputusan ditangguh.', () => {}, 'Keputusan ditangguh.'],
      ] },
    ],
    3: [
      { kicker: K, tajuk: 'Lawatan kerja ke kem', teks: 'Anda tiba di kem dan disambut pegawai pemerintah. Anda ada masa sejam sebelum kembali ke pejabat.', pilihan: [
        ['Lawat markas briged', 'Semak markas dan bilik gerakan.', st => { st.imej = Math.min(100, st.imej + 2); st.energy = Math.max(0, st.energy - 8); }, 'Markas dilawat. Imej +2.', 1],
        ['Lawat kem latihan', 'Lihat latihan lapangan dari dekat.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 10); }, 'Latihan dilihat sendiri. Kepimpinan +1.', 1],
      ] },
      { kicker: K, tajuk: 'Di barisan anggota', teks: 'Anggota berbaris menunggu anda. Ada yang kelihatan letih selepas latihan.', pilihan: [
        ['Berbual dengan anggota', 'Tanya khabar dan dengar masalah mereka.', st => { st.imej = Math.min(100, st.imej + 3); }, 'Anggota terharu. Imej +3.'],
        ['Bergerak pantas', 'Tiada masa untuk berhenti.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Anggota kecewa sedikit. Imej -1.'],
      ] },
    ],
    4: [
      { kicker: K, tajuk: 'Hubungan diplomatik', teks: 'Delegasi tentera dari negara sahabat menunggu sesi pertemuan. Ada juga jemputan mesyuarat kerjasama pertahanan.', pilihan: [
        ['Terima delegasi tentera asing', 'Pertemuan dua hala.', st => { addStat(st, 'kepimpinan', 2); }, 'Pertemuan berjalan baik. Kepimpinan +2.', 1],
        ['Hadir mesyuarat kerjasama ASEAN', 'Mesyuarat pertahanan serantau.', st => { addStat(st, 'kepimpinan', 1); st.imej = Math.min(100, st.imej + 1); }, 'Kerjasama diperkukuh. Kepimpinan +1, imej +1.', 1],
      ] },
      { kicker: K, tajuk: 'Tindak lanjut', teks: 'Pegawai diplomatik bertanya sama ada perjanjian kerjasama perlu dikaji semula.', pilihan: [
        ['Kaji semula perjanjian', 'Minta kajian dibuat.', st => { addStat(st, 'disiplin', 1); }, 'Kajian dimulakan. Disiplin +1.'],
        ['Teruskan seperti sedia ada', 'Tiada perubahan.', () => {}, 'Perjanjian kekal.'],
      ] },
    ],
    5: [
      { kicker: K, tajuk: 'Kebajikan dan sumber manusia', teks: 'Laporan kebajikan anggota dan keluarga tiba. Ada permohonan kenaikan pangkat pegawai kanan yang perlu diteliti.', pilihan: [
        ['Semak kebajikan keluarga anggota', 'Teliti kemudahan kediaman dan kesihatan.', st => { st.imej = Math.min(100, st.imej + 3); }, 'Kebajikan diteliti. Imej +3.', 1],
        ['Semak kenaikan pangkat pegawai kanan', 'Teliti rekod setiap pegawai.', st => { addStat(st, 'disiplin', 1); }, 'Permohonan diteliti. Disiplin +1.', 1],
      ] },
      { kicker: K, tajuk: 'Rumusan mingguan', teks: 'Sebelum hujung minggu, anda perlu menyampaikan rumusan kepada anggota.', pilihan: [
        ['Sampaikan amanat ringkas', 'Amanat kepada warga ATM.', st => { st.imej = Math.min(100, st.imej + 2); addStat(st, 'kepimpinan', 1); }, 'Amanat disampaikan. Imej +2, kepimpinan +1.'],
        ['Serah kepada timbalan', 'Biar timbalan menyampaikan.', () => {}, 'Timbalan menyampaikan rumusan.'],
      ] },
    ],
  };
  const L = cerita[hari];
  if (!L) return;
  sceneLangkah(it, L, 0);
}

/** an interruption in working hours: a member comes to report something small */
const GANGGUAN = [
  ['Anggota minta kebenaran pulang lewat', 'disiplin', 2, 'Kebenaran diberi dengan syarat. Disiplin +1.'],
  ['Anggota melapor peralatan rosak', 'kepimpinan', 2, 'Peralatan dibaik pulih. Kepimpinan +1.'],
  ['Anggota bertanya tentang kenaikan pangkat', 'kepimpinan', 1, 'Penjelasan diberi. Kepimpinan +1.'],
  ['Anggota mengadu tentang makanan kantin', 'disiplin', 1, 'Aduan dicatat untuk siasatan. Disiplin +1.'],
  ['Surat dari rumah tiba untuk anggota dan dibawa ke pejabat', 'imej', 1, 'Anggota itu berterima kasih. Imej +1.'],
  ['Pegawai dari pejabat unit lain datang meminta data latihan', 'kepimpinan', 1, 'Data diserahkan dengan tepat. Kepimpinan +1.'],
  ['Anggota bertanya pendapat tentang cuti hujung tahun', 'imej', 1, 'Jawapan diberikan dengan jelas. Imej +1.'],
  ['Anggota baru minta dibimbing membaca peta', 'kepimpinan', 1, 'Bimbingan diberikan. Kepimpinan +1.'],
  ['Seorang anggota melaporkan kecederaan kecil di padang', 'disiplin', 1, 'Kecederaan dirawat dan dicatat. Disiplin +1.'],
  ['Kabel radio di pejabat bermasalah', 'disiplin', 2, 'Kabel diperbaiki semula. Disiplin +1.'],
];
function sceneGangguan(it: SchedItem): void {
  const h = Number(it.id.split('-')[2]), g = GANGGUAN[h % GANGGUAN.length];
  pejabatScene(it, 'Gangguan harian', `${g[0]}.`, g[1] as Stat, 2);
}

/** new recruits arrive at the camp: the player welcomes them and decides how they join the unit */
const ANGGOTA_BARU = ['Hakimi bin Razak', 'Nabil a/l Suresh', 'Farhan bin Yusof', 'Chong Wei Jie'];
function sceneTerima(it: SchedItem): void {
  const s = save!, nm = RANKS[s.path][s.rank]?.name ?? '', baru = ANGGOTA_BARU[Math.floor(s.day / 7) % ANGGOTA_BARU.length];
  const tambah = (st: Save) => {
    if (st.squad.length >= 8) return;
    st.squad.push({ name: baru, rank: 'Rekrut', moral: 60, cergas: 50, note: 'Anggota baru, baru tiba di kem' } as Save['squad'][number]);
  };
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Penerimaan anggota baru', teks: `Anggota baru tiba di kem pagi ini. ${baru} dan rakan-rakannya berbaris di hadapan anda.`, pilihan: [
      ['Ucap alu-aluan', 'Sambut mereka dengan ucapan ringkas.', st => { st.imej = Math.min(100, st.imej + 2); addStat(st, 'kepimpinan', 1); }, 'Anggota baru tersenyum. Imej +2, kepimpinan +1.', 1],
      ['Terus beri taklimat ringkas', 'Terangkan peraturan kem dengan segera.', st => { addStat(st, 'disiplin', 1); }, 'Peraturan difahami. Disiplin +1.', 1],
      ['Serah kepada sarjan', 'Biar sarjan uruskan penerimaan.', st => { addStat(st, 'kepimpinan', 1); }, 'Sarjan mengambil alih. Kepimpinan +1.'],
    ] },
    { kicker: nm, tajuk: 'Pembahagian anggota baru', teks: 'Anggota baru perlu dibahagikan ke dalam kumpulan. Keputusan ini akan menentukan siapa yang menjadi ahli pasukan anda.', pilihan: [
      ['Tempatkan dalam pasukan anda', 'Anggota baru menyertai pasukan dan dipantau.', st => { tambah(st); addStat(st, 'kepimpinan', 1); }, `${baru} menyertai pasukan anda. Kepimpinan +1.`],
      ['Kumpulkan mengikut kemahiran', 'Setiap orang diletak ikut kelebihan masing-masing.', st => { tambah(st); addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 3); }, `${baru} disusun mengikut kemahiran. Disiplin +1.`],
      ['Tangguh pembahagian', 'Biar mereka tinggal di berek buat masa ini.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Anggota baru menunggu di berek. Imej -1.'],
    ] },
  ], 0);
}

/** Sunday clean-up: everyone works on the camp grounds, and the choice shows how the soldier leads or joins in */
function sceneGotong(it: SchedItem): void {
  const nm = RANKS[save!.path][save!.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Gotong-royong kem', teks: 'Hari Ahad, kem bergotong-royong membersihkan longkang, laluan dan kawasan berek. Peralatan sudah disediakan.', pilihan: [
      ['Ketuai bahagian sendiri', 'Bahagikan tugas dan periksa hasil kerja.', st => { addStat(st, 'kepimpinan', 2); st.energy = Math.max(0, st.energy - 6); }, 'Kawasan siap lebih awal. Kepimpinan +2.', 1],
      ['Bekerja bersama anggota', 'Turun padang dan berpeluh bersama.', st => { st.imej = Math.min(100, st.imej + 3); st.energy = Math.max(0, st.energy - 8); }, 'Anggota menghormati anda. Imej +3.', 1],
      ['Pantau dari tepi', 'Minta orang lain buat kerja.', st => { st.imej = Math.max(0, st.imej - 2); }, 'Ada yang menegur. Imej -2.'],
    ] },
    { kicker: nm, tajuk: 'Penutup pagi', teks: 'Gotong-royong selesai. Ada yang bertanya sama ada boleh keluar kem petang nanti.', pilihan: [
      ['Benarkan keluar ikut jadual', 'Ingatkan balik sebelum 1800.', st => { addStat(st, 'disiplin', 1); }, 'Disiplin +1.'],
      ['Tangguh sehingga Isnin', 'Biar mereka berehat sepenuhnya.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Anggota berterima kasih. Imej +1.'],
    ] },
  ], 0);
}

/** a mentor teaches the junior officer one practical lesson each afternoon */
function sceneAjar(it: SchedItem): void {
  const nm = RANKS[save!.path][save!.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Belajar dengan pegawai pembimbing', teks: 'Pegawai pembimbing menunjukkan cara menulis laporan harian dan mengurus rekod anggota. Dia bertanya soalan untuk menguji anda.', pilihan: [
      ['Jawab soalan dengan yakin', 'Cuba jawab walaupun belum pasti.', st => { addStat(st, 'kepimpinan', 1); }, 'Pembimbing mengangguk. Kepimpinan +1.', 1],
      ['Minta penjelasan semula', 'Pastikan benar-benar faham.', st => { addStat(st, 'disiplin', 1); }, 'Penjelasan diberi dengan sabar. Disiplin +1.', 1],
    ] },
    { kicker: nm, tajuk: 'Tugasan kecil', teks: 'Pembimbing memberi tugasan untuk disiapkan sebelum esok.', pilihan: [
      ['Siapkan segera', 'Selesaikan hari ini juga.', st => { addStat(st, 'kepimpinan', 1); st.energy = Math.max(0, st.energy - 4); }, 'Tugasan siap. Kepimpinan +1.'],
      ['Siapkan esok pagi', 'Tangguh ke esok.', () => {}, 'Tugasan ditangguh.'],
    ] },
  ], 0);
}

/** field training in the forest: navigation and movement under the canopy */
function sceneHutan(it: SchedItem): void {
  const nm = RANKS[save!.path][save!.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Latihan hutan', teks: 'Platun masuk ke hutan. Kompas dan peta perlu dibaca sebelum bergerak. Hujan renyai mula turun.', pilihan: [
      ['Ketuai dari depan', 'Anda berjalan di hadapan dan memberi isyarat tangan.', st => { addStat(st, 'navigasi', 2); st.energy = Math.max(0, st.energy - 8); }, 'Platun bergerak teratur. Navigasi +2.', 1],
      ['Biar sarjan ketuai', 'Anda memerhati dari belakang.', st => { addStat(st, 'kepimpinan', 1); }, 'Sarjan memimpin dengan baik. Kepimpinan +1.', 1],
      ['Berhenti dan semak peta', 'Pastikan kedudukan sebelum meneruskan.', st => { addStat(st, 'navigasi', 1); }, 'Kedudukan betul. Navigasi +1.', 1],
    ] },
    { kicker: nm, tajuk: 'Kedudukan platun', teks: 'Seorang anggota tercicir dari barisan. Anda perlu memutuskan apa yang dilakukan.', pilihan: [
      ['Patah balik dan cari', 'Kumpulkan semula platun.', st => { st.energy = Math.max(0, st.energy - 6); st.imej = Math.min(100, st.imej + 2); }, 'Anggota itu ditemui. Imej +2.'],
      ['Teruskan dan laporkan', 'Laporkan kepada pegawai di hujung laluan.', st => { addStat(st, 'disiplin', 1); }, 'Laporan dibuat. Disiplin +1.'],
    ] },
  ], 0);
}

/** combat ration: the platoon eats together and the officer checks the rations */
function sceneRangsum(it: SchedItem): void {
  const nm = RANKS[save!.path][save!.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Rangsum tempur', teks: 'Platun makan rangsum tempur di kantin. Sebahagian anggota mengadu rasa bosan dengan menu yang sama.', pilihan: [
      ['Makan bersama anggota', 'Duduk dan makan bersama platun.', st => { st.imej = Math.min(100, st.imej + 2); st.energy = Math.min(100, st.energy + 8); }, 'Anggota berasa dihargai. Imej +2, tenaga +8.'],
      ['Periksa kandungan rangsum', 'Pastikan semua pakej lengkap dan tarikh belum luput.', st => { addStat(st, 'disiplin', 1); }, 'Semua pakej lengkap. Disiplin +1.'],
    ] },
  ], 0);
}

/** asset receipt: vehicles and equipment are signed for at the asset park */
function sceneAset(it: SchedItem): void {
  const nm = RANKS[save!.path][save!.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Penerimaan aset', teks: 'Kenderaan dan peralatan baharu tiba di Kawasan Aset. Dokumen penerimaan perlu ditandatangani sebelum diagihkan.', pilihan: [
      ['Periksa setiap item', 'Teliti nombor siri dan keadaan.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 4); }, 'Semua item diperiksa. Disiplin +1.', 1],
      ['Tandatangan terus', 'Percaya dokumen yang diberikan.', st => { st.money = Math.max(0, st.money - 0); }, 'Dokumen ditandatangani.', 1],
    ] },
    { kicker: nm, tajuk: 'Agihan aset', teks: 'Anda perlu memutuskan siapa yang menerima setiap kenderaan.', pilihan: [
      ['Agih kepada unit paling memerlukan', 'Utamakan unit yang kekurangan.', st => { addStat(st, 'kepimpinan', 2); }, 'Agihan dibuat. Kepimpinan +2.'],
      ['Simpan untuk latihan sendiri', 'Gunakan untuk unit anda dahulu.', st => { st.imej = Math.max(0, st.imej - 1); }, 'Unit lain kecewa. Imej -1.'],
    ] },
  ], 0);
}

/** visit by the Menteri Pertahanan: the camp is inspected and the commander is introduced */
function sceneMenteri(it: SchedItem): void {
  const nm = RANKS[save!.path][save!.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: 'Lawatan Menteri Pertahanan', teks: 'Menteri Pertahanan tiba di kem untuk melihat latihan dan kebajikan anggota. Anda diminta menerangkan keadaan unit.', pilihan: [
      ['Terangkan keadaan latihan', 'Tunjuk jadual dan kemajuan latihan.', st => { addStat(st, 'kepimpinan', 2); }, 'Menteri berpuas hati. Kepimpinan +2.', 1],
      ['Terangkan kebajikan anggota', 'Tunjuk keadaan berek dan kemudahan.', st => { st.imej = Math.min(100, st.imej + 3); }, 'Menteri mengambil nota. Imej +3.', 1],
      ['Diam dan biar pegawai atasan bercakap', 'Tunggu arahan.', st => { addStat(st, 'disiplin', 1); }, 'Disiplin +1.'],
    ] },
    { kicker: nm, tajuk: 'Pertanyaan menteri', teks: 'Menteri bertanya sama ada unit anda memerlukan sokongan tambahan.', pilihan: [
      ['Minta peruntukan tambahan', 'Nyatakan keperluan dengan jelas.', st => { st.money = st.money + 40; addStat(st, 'kepimpinan', 1); }, 'Peruntukan RM40 diluluskan. Kepimpinan +1.'],
      ['Tiada keperluan mendesak', 'Unit sudah mencukupi.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Menteri mengucapkan terima kasih. Imej +1.'],
    ] },
  ], 0);
}

/** the rank's own duty: the rank gives its instructions to the people under it */
function sceneTugasPangkat(it: SchedItem): void {
  const s = save!, tg = TUGAS_PANGKAT[`${s.path}:${RANKS[s.path][s.rank]?.name}`];
  if (!tg) return;
  const nm = RANKS[s.path][s.rank]?.name ?? '';
  sceneLangkah(it, [
    { kicker: nm, tajuk: tg.tugas, teks: `${tg.teks} Anda perlu memberi arahan kepada anggota di bawah anda.`, pilihan: [
      ['Beri arahan jelas', 'Terangkan tugas, tempoh dan hasil yang dikehendaki.', st => { addStat(st, 'kepimpinan', 1); }, 'Arahan jelas diterima anggota. Kepimpinan +1.', 1],
      ['Biar anggota berdikari', 'Serah tugas dan beri ruang untuk mereka menyelesaikannya.', st => { st.imej = Math.min(100, st.imej + 1); }, 'Anggota berasa dipercayai. Imej +1.', 1],
      ['Periksa hasil kerja sendiri', 'Semak setiap perkara sebelum dilaporkan.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 4); }, 'Hasil kerja diperiksa dengan teliti. Disiplin +1.'],
    ] },
    { kicker: nm, tajuk: 'Laporan tugas', teks: 'Tugas hari ini hampir selesai. Anda perlu memutuskan apa yang dilaporkan kepada atasan.', pilihan: [
      ['Laporkan dengan lengkap', 'Sertakan masalah dan cadangan.', st => { addStat(st, 'kepimpinan', 1); }, 'Laporan lengkap dihantar. Kepimpinan +1.'],
      ['Laporkan ringkas sahaja', 'Hanya perkara utama.', () => {}, 'Laporan ringkas dihantar.'],
    ] },
  ], 0);
}

/** a call from the operations room: a flood at a village near the camp, and what the officer does with the unit */
function sceneKecemasan(it: SchedItem): void {
  sceneTerpilih(it, 'Banjir kilat di kampung berdekatan', 'Kecemasan', 'Bilik gerakan melaporkan sungai melimpah dan beberapa rumah dinaiki air. Penduduk memerlukan bantuan segera. Keputusan ada di tangan anda.', [
    ['Hantar pasukan bantuan', 'Bawa anggota ke kampung dengan trak dan peralatan menyelamat.', st => { addStat(st, 'kepimpinan', 2); st.energy = Math.max(0, st.energy - 12); st.imej = Math.min(100, st.imej + 2); }, 'Pasukan tiba di kampung. Penduduk berterima kasih. Kepimpinan +2, imej +2.'],
    ['Hubungi bilik gerakan dahulu', 'Dapatkan arahan dan kedudukan sebelum bertindak.', st => { addStat(st, 'disiplin', 1); st.energy = Math.max(0, st.energy - 4); }, 'Arahan diterima. Pasukan bergerak mengikut prosedur. Disiplin +1.'],
    ['Tunggu arahan rasmi', 'Anggota kekal di berek sehingga arahan turun.', st => { st.imej = Math.max(0, st.imej - 2); }, 'Arahan lewat. Penduduk kecewa dan imej anda terjejas.'],
  ]);
}

/** a national celebration in the evening: a speech, a parade or a unit gathering */
function scenePerayaan(it: SchedItem): void {
  const nama = it.label.replace('Sambutan ', '');
  sceneTerpilih(it, nama, 'Perayaan', 'Majlis rasmi diadakan di padang. Anggota, keluarga dan penduduk RKAT hadir. Anda dijemput memberi kata-kata atau menyertai sambutan.', [
    ['Beri ucapan ringkas', 'Sampaikan ucapan kepada anggota dan keluarga di padang.', st => { addStat(st, 'kepimpinan', 1); st.imej = Math.min(100, st.imej + 3); }, 'Ucapan anda disambut tepuk tangan. Imej +3.'],
    ['Sertai acara sukan', 'Turut serta dalam perlumbaan dan permainan bersama anggota.', st => { st.energy = Math.max(0, st.energy - 10); st.imej = Math.min(100, st.imej + 2); addStat(st, 'kecergasan', 1); }, 'Anda bermain dengan anggota. Kecergasan +1, imej +2.'],
    ['Hadir dan berbual dengan keluarga', 'Berbual dengan keluarga anggota dan penduduk. Tidak ada ucapan.', st => { st.energy = Math.min(100, st.energy + 8); st.imej = Math.min(100, st.imej + 1); }, 'Anda berbual lama dengan keluarga. Tenaga +8, imej +1.'],
  ]);
}

/** an office scene: a member comes in and the officer decides how to handle it. The member is the one with the lowest morale. */
function pejabatScene(it: SchedItem, tajuk: string, teks: string, stat: Stat, tenaga: number): void {
  const s = save!;
  const m = [...s.squad].sort((x, y) => x.moral - y.moral)[0], nm = m?.name ?? 'Anggota';
  sceneLangkah(it, [
    { kicker: tajuk, tajuk: 'Di pejabat', teks: `${teks} ${m ? m.rank + ' ' + m.name : 'Anggota'} datang melapor diri. Semangat: ${m ? m.moral : '-'}.`, pilihan: [
      ['Tegur dengan baik', 'Nasihat dan beri peluang memperbaiki diri.', () => { if (m) m.moral = Math.min(100, m.moral + 2); addStat(s, 'kepimpinan', 1); }, `${nm}: "Baik, tuan. Saya akan perbaiki."`, 1],
      ['Beri arahan tegas', 'Nyatakan apa yang perlu dibuat dan bila mesti siap.', () => { if (m) m.moral = Math.min(100, m.moral + 1); addStat(s, 'kepimpinan', 1); addStat(s, 'disiplin', 1); }, `${nm}: "Faham, tuan. Dilaksanakan."`, 1],
      ['Denda', 'Denda kerana lalai. Semangat turun, disiplin naik.', () => { if (m) m.moral = Math.max(0, m.moral - 6); addStat(s, 'disiplin', 1); }, `${nm}: denda dikenakan.`, 1],
      ['Marah di depan anggota lain', 'Teguran keras. Disiplin naik, semangat jatuh teruk.', () => { if (m) m.moral = Math.max(0, m.moral - 12); addStat(s, 'disiplin', 1); }, `${nm}: semangat jatuh teruk.`, 1],
    ] },
    { kicker: tajuk, tajuk: 'Susulan', teks: `Selepas perbincangan, ${nm} menunggu tindakan anda seterusnya.`, pilihan: [
      ['Pantau prestasinya', 'Semak dia dalam seminggu.', () => { addStat(s, 'kepimpinan', 1); }, 'Anda akan memantau prestasinya. Kepimpinan +1.'],
      ['Serah kepada sarjan', 'Biar sarjan uruskan.', () => { addStat(s, 'disiplin', 1); }, 'Sarjan mengambil alih. Disiplin +1.'],
      ['Tutup fail', 'Tiada tindakan lanjut.', () => {}, 'Fail ditutup.'],
    ] },
  ], 0, st => { st.energy = Math.max(0, st.energy - tenaga); });
}

/** an official engagement: a police or agency visit, or an opening ceremony */
function jeneralAcara(it: SchedItem): void {
  const s = save!;
  const agensi = it.id.startsWith('agensi-');
  const tajuk = agensi ? 'Lawatan PDRM dan agensi lain' : 'Perasmian';
  const teks = agensi
    ? 'Anda melawat balai dan pejabat rakan kerjasama. Anda bertemu ketua agensi, meninjau kerjasama keselamatan dan latihan bersama, dan menyerahkan cenderamata rasmi.'
    : 'Anda hadir sebagai tetamu kehormat. Anda merasmikan kemudahan baharu, menyampaikan ucapan ringkas dan menerima penghormatan daripada pihak penganjur.';
  s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
  s.energy = Math.max(0, s.energy - 6);
  addStat(s, 'kepimpinan', 1);
  writeSave(s); renderHud(); sfx.ok();
  openModal(`<small class="kicker">${it.label}</small><h2>${tajuk}</h2>
    <p>${teks}</p>
    <p class="chg"><span class="up">Kepimpinan +1</span> <span class="fine">Tenaga -6</span></p>
    <button class="go2 wide" data-close>Teruskan</button>`);
}

function jeneralChore(it: SchedItem): void {
  const s = save!, id = it.id;
  const mesy = id.startsWith('mesy-');
  const stat: Stat = mesy ? 'kepimpinan' : 'disiplin', tenaga = mesy ? 6 : 10;
  const tajuk = mesy ? (JAWATAN[RANKS.pegawai[save!.rank]?.name ?? '']?.mesy ?? 'Mesyuarat Markas') : 'Lawatan pemeriksaan unit';
  const teks = mesy
    ? 'Anda mempengerusikan mesyuarat. Agenda: laporan kesiapsiagaan setiap batalion, peruntukan latihan minggu ini, dan kedudukan anak buah yang ditugaskan ke luar kem. Keputusan direkod dan diedarkan kepada ketua kompeni.'
    : 'Anda meninjau kompeni dan memeriksa kesiapsiagaan peralatan. Anda bercakap dengan pegawai dan anggota, dan menyemak laporan kebajikan sebelum pulang.';
  s.done.push(id); s.time = Math.max(s.time, it.at) + it.dur;
  s.energy = Math.max(0, s.energy - tenaga);
  addStat(s, stat, 1);
  writeSave(s); renderHud(); sfx.ok();
  openModal(`<small class="kicker">${it.label}</small><h2>${tajuk}</h2>
    <p>${teks}</p>
    <p class="chg"><span class="up">${stat === 'kepimpinan' ? 'Kepimpinan' : 'Disiplin'} +1</span> <span class="fine">Tenaga -${tenaga}</span></p>
    <button class="go2 wide" data-close>Teruskan</button>`);
}
function pemanduChore(it: SchedItem): void {
  const s = save!, pagi = it.id.startsWith('pandu-pagi'), tenaga = pagi ? 5 : 8;
  s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
  s.energy = Math.min(100, s.energy + tenaga);
  addStat(s, 'disiplin', 1);
  writeSave(s); renderHud(); sfx.ok();
  openModal(`<small class="kicker">${it.label}</small><h2>${pagi ? 'Kereta rasmi tiba' : 'Perjalanan pulang'}</h2>
    <p>${pagi ? 'Pemandu rasmi menyambut anda di pintu berek dan melapor jadual pejabat hari ini. Laluan pagi dipilih mengelak kesesakan.' : 'Dalam perjalanan pulang, pemandu melapor keadaan lalu lintas. Anda sempat menyemak fail di tempat duduk belakang.'}</p>
    <p class="chg"><span class="up">Disiplin +1</span> <span class="up">Tenaga +${tenaga}</span></p>
    <button class="go2 wide" data-close>Teruskan</button>`);
}
const placePos = (p: Place) => PLACES[p];
const PLACE_NAME: Record<Place, string> = {
  trek: 'Trek larian', padang: 'Padang kawad', sasar: 'Lapang sasar', hutan: 'Pintu hutan', pejabat: 'Ibu pejabat',
  pintu: 'Pos kawalan', dewan: 'Dewan makan', berek: 'Berek A', kantin: 'Kedai kantin', halangan: 'Kawasan halangan',
  masjid: 'Masjid Al-Hidayah', surau: 'Surau Al-Ikhlas', kompeni: 'Pejabat Kompeni A', aset: 'Kawasan Aset', rumah: 'Rumah keluarga (RKAT)',
};

/** next thing on today's timetable that isn't done yet */
function nextItem(): SchedItem | null {
  const s = save!;
  for (const it of today()) {
    if (s.done.includes(it.id)) continue;
    if (it.meal && s.time > it.at + 60) continue;
    return it;
  }
  return null;
}

// ---------------------------------------------------------------- HUD
const insCv = $<HTMLCanvasElement>('ins');
function renderHud(): void {
  const s = save!;
  drawInsignia(insCv, s.path, s.rank);
  $('hName').textContent = s.name;
  $('hRank').textContent = `${gelaran(s) ? gelaran(s) + ' ' : ''}${rankOf(s).name} · ${s.path === 'pegawai' ? (JAWATAN[rankOf(s).name]?.nama ?? 'Pegawai') : 'Lain-lain Pangkat'}`;
  $('hMoney').textContent = rm(s.money);
  $('hStats').innerHTML = STATS.map(([k, n]) => `<div><small>${n}</small><i><b style="width:${s.stats[k]}%"></b></i><em>${s.stats[k]}</em></div>`).join('');
}
function renderBars(): void {
  const s = save!;
  const eb = $('hEnergy'); eb.style.width = s.energy + '%'; eb.style.background = s.energy < 20 ? '#ff3b2f' : s.energy < 45 ? '#ff9a2a' : '#3ee07a';
  const max = s.owned.includes('kasut') ? 125 : 100;
  const sb = $('hStam'); sb.style.width = (stamina / max * 100) + '%';
}

// minimap: buildings from colliders, roads, track, marker and player
const mini = $<HTMLCanvasElement>('mini'), mg = mini.getContext('2d')!;
function drawMini(markerAt: Vector3 | null): void {
  const W = mini.width, H = mini.height, sc = W / 260;
  const p = mode === 'free' || act && !act.ownsCamera ? player.pos : player.pos;
  const ox = p.x, oz = p.z;
  const X = (x: number) => W / 2 + (x - ox) * sc, Z = (z: number) => H / 2 + (z - oz) * sc;
  mg.clearRect(0, 0, W, H);
  mg.save(); mg.beginPath(); mg.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2); mg.clip();
  mg.fillStyle = '#304026'; mg.fillRect(0, 0, W, H);
  mg.fillStyle = '#1f2c18'; mg.fillRect(0, 0, X(-110), H);
  mg.fillStyle = '#5b5d60'; mg.fillRect(X(-4), Z(-27), 8 * sc, 152 * sc); mg.fillRect(X(-105), Z(-14), 200 * sc, 8 * sc);
  mg.fillStyle = '#76787a'; mg.fillRect(X(8), Z(28), 54 * sc, 44 * sc);
  mg.strokeStyle = '#9c3b2a'; mg.lineWidth = 6 * sc;
  mg.beginPath(); mg.roundRect(X(-25 + 35 - 40 - 25 + 25), Z(-85), 130 * sc, 50 * sc, 25 * sc); mg.stroke();
  mg.fillStyle = '#c9c1a8';
  for (const b of camp.colliders) if ((b.maxX - b.minX) > 2 && (b.maxZ - b.minZ) > 2 && (b.maxX - b.minX) < 60) mg.fillRect(X(b.minX), Z(b.minZ), (b.maxX - b.minX) * sc, (b.maxZ - b.minZ) * sc);
  mg.strokeStyle = 'rgba(255,255,255,.35)'; mg.lineWidth = 1;
  mg.strokeRect(X(-110), Z(-150), 220 * sc, 274 * sc);
  mg.strokeRect(X(110), Z(-20), 120 * sc, 144 * sc);
  mg.fillStyle = '#5b5d60'; mg.fillRect(X(4), Z(20.5), 106 * sc, 5 * sc); mg.fillRect(X(110), Z(19.5), 116 * sc, 7 * sc); mg.fillRect(X(167), Z(-16), 6 * sc, 136 * sc);
  mg.fillStyle = 'rgba(255,255,255,.7)'; mg.font = `700 ${Math.max(9, 11)}px Chakra Petch`; mg.textAlign = 'center'; mg.fillText('RKAT', X(170), Z(-24));
  if (markerAt) { mg.fillStyle = '#ffd21f'; mg.beginPath(); mg.arc(X(markerAt.x), Z(markerAt.z), 6, 0, 7); mg.fill(); }
  mg.restore();
  if (markerAt) {
    const dx = markerAt.x - ox, dz = markerAt.z - oz, d = Math.hypot(dx, dz);
    if (d * sc > W / 2 - 8) { const a = Math.atan2(dz, dx); mg.fillStyle = '#ffd21f'; mg.beginPath(); mg.arc(W / 2 + Math.cos(a) * (W / 2 - 9), H / 2 + Math.sin(a) * (H / 2 - 9), 5, 0, 7); mg.fill(); }
  }
  mg.save(); mg.translate(W / 2, H / 2); mg.rotate(-player.heading + Math.PI);
  mg.fillStyle = '#fff'; mg.beginPath(); mg.moveTo(0, -9); mg.lineTo(6, 7); mg.lineTo(-6, 7); mg.closePath(); mg.fill();
  mg.restore();
  mg.fillStyle = '#fff'; mg.font = '700 13px Chakra Petch'; mg.textAlign = 'center'; mg.fillText('U', W / 2, 14);
}

// ---------------------------------------------------------------- menu
/** the corps in their official groups; the two other services last */
function korPilih(kini: Kor, tutup: (k: Kor) => string | null = () => null, teks = ''): string {
  const g = new Map<string, Kor[]>(); for (const k of [...KOR_TDM, 'tldm', 'tudm'] as Kor[]) (g.get(KOR[k].kelompok) ?? g.set(KOR[k].kelompok, []).get(KOR[k].kelompok)!).push(k);
  return [...g].map(([n, ks]) => `<h4 class="klmp">${n}</h4><div class="kors">${ks.map(k => { const w = tutup(k); return `<button data-k="${k}" aria-pressed="${k === kini}" ${w ? 'disabled' : ''}><b>${imgOf(formationCanvas(k, 64), 'kpatch', 'f:' + k)}${KOR[k].name}</b><small>${KOR[k].desc}</small><small class="brt"><i style="background:#${KOR[k].beret.toString(16).padStart(6, '0')}"></i>Beret ${KOR[k].beretName}${KOR[k].beretSah ? '' : ' (ilustrasi)'}</small>${w || teks ? `<em>${w ?? teks}</em>` : ''}</button>`; }).join('')}</div>`).join('');
}
function showMenu(): void {
  mode = 'menu';
  $('hud').hidden = true;
  const cont = loadSave();
  openModal(`
    <div class="title-crest">${imgOf(campCanvas(256), 'crest', 'kem')}<h1>ASKAR <em>HIDUP DI KEM</em></h1></div>
    <p>Kem Latihan Bukit Gajah. Pilih laluan kerjaya dan kor, ikut jadual harian dari subuh sampai lampu padam, dan naik pangkat ikut prestasi.</p>
    ${cont ? `<button class="go2 wide" id="mCont">Sambung: ${esc(cont.name)} · ${RANKS[cont.path][cont.rank].name} · Hari ${cont.day}</button>` : ''}
    <h3>Rekrut baru</h3>
    <label class="fld">Nama<input id="mName" maxlength="24" placeholder="contoh: Hafiz" value=""></label>
    <div class="paths">
      <button data-p="llp" aria-pressed="true"><b>Lain-lain Pangkat</b><small>Mula sebagai Rekrut. Kecergasan, disiplin dan menembak paling penting. Naik sampai Pegawai Waran II.</small></button>
      <button data-p="pegawai"><b>Pegawai</b><small>Mula sebagai Kadet Pegawai. Kepimpinan dan navigasi paling penting. Naik sampai Leftenan Kolonel.</small></button>
    </div>
    <h3>Kor</h3>
    ${korPilih('ramd')}
    <label class="fld">Pangkat permulaan (pilihan)<select id="mRank" style="font:inherit;padding:10px;border-radius:10px;background:#1f241a;color:#f1efe6;border:1px solid #323a29"></select></label>
    <p class="fine">Kalau pilih pangkat tinggi, kursus untuk pangkat itu dianggap sudah lulus. Kursus lain boleh diambil kemudian di Pejabat Kerjaya.</p>
    <div class="paths gender"><button data-g="L" aria-pressed="true"><b>Lelaki</b><small>Dipanggil "tuan".</small></button><button data-g="P"><b>Perempuan</b><small>Dipanggil "puan". Bertudung di bawah beret.</small></button></div>
    <div class="skins">Warna kulit ${SKINS.map((c, i) => `<button data-s="${i}" style="background:#${c.toString(16).padStart(6, '0')}" aria-pressed="${i === 1}" aria-label="Warna kulit ${i + 1}"></button>`).join('')}</div>
    <button class="go2 wide" id="mNew">Daftar masuk kem</button>
    <p class="fine">Kem, unit dan nama dalam game ini rekaan. Bukan simulasi rasmi mana-mana pasukan tentera.</p>
  `, root => {
    let path: Path = 'llp', skin = 1, kor: Kor = 'ramd', gender: 'L' | 'P' = 'L';
    const rankSel = root.querySelector<HTMLSelectElement>('#mRank')!;
    const fillRank = () => { rankSel.innerHTML = `<option value="">Mula dari bawah (${path === 'pegawai' ? 'Kadet Pegawai' : 'Rekrut'})</option>` + RANKS[path].map((r, i) => i > 0 ? `<option value="${i}">${r.name}</option>` : '').join(''); };
    fillRank();
    root.querySelectorAll<HTMLButtonElement>('[data-g]').forEach(b => b.onclick = () => { gender = b.dataset.g as 'L' | 'P'; root.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => { kor = b.dataset.k as Kor; root.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    root.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.onclick = () => { path = b.dataset.p as Path; fillRank(); root.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    root.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => { skin = Number(b.dataset.s); root.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    $('mNew').onclick = () => {
      const name = ($<HTMLInputElement>('mName').value.trim() || 'Ali').slice(0, 24);
      const mula = () => { clearSave(); save = newSave(name, path, skin, kor); save.gender = gender; if (rankSel.value) pangkatPermulaan(save, Number(rankSel.value)); startGame(true); };
      if (cont) tanya('Mula hidup baharu?', `Simpanan lama ${esc(cont.name)} (Hari ${cont.day}) akan dipadam dan tidak boleh dikembalikan.`, 'Padam & mula baharu', mula, showMenu, true); else mula();
    };
    if (cont) $('mCont').onclick = () => { save = cont; startGame(false); };
  });
}

/** formation patch on every soldier's sleeve and on the board outside the berek */
/** daily dress: generals wear the formal office uniform, others the field camouflage */
function bajuHarian(s: Save): 'istiadat' | 'celoreng' {
  return s.path === 'pegawai' && s.rank >= RANKS.pegawai.findIndex(r => r.name === 'Brigedier Jeneral') ? 'istiadat' : 'celoreng';
}
function applyFormation(): void {
  player.setSlides(slideTex(save!.path, save!.rank));
  // navy personnel wear the navy operational camouflage, not the army woodland pattern
  if (cabangOf(save!.kor) === 'laut') player.setCamoMap(lorengTex('celoreng_laut', ['#3b4a5c', '#9fb8cc', '#1a1c22', '#7b8793']));
  const k = save!.pasukan || save!.kor, t = emblemTex('f:' + k, () => formationCanvas(k, 256));
  player.setPatch(t);
  npcs.list.forEach((n, i) => { if (i !== 10) n.setPatch(t); });
  boards.setKor(save!.kor);
}

function startGame(fresh: boolean): void {
  sfx.start();
  closeModal();
  scene.remove(player.root);
  setGender(save!.gender); setSapaan(save!.path, save!.rank, save!.gender);
  player = new Soldier(scene, SKINS[save!.skin], beretOf(save!));
  if (save!.gender === 'P') player.setFemaleSoldier();
  const sp = !fresh && save!.pos && Number.isFinite(save!.pos.x) && Number.isFinite(save!.pos.z) ? save!.pos : null;
  if (sp) player.place(sp.x, sp.z, sp.h); else player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2);
  npcs.setBeret(beretOf(save!));
  applyFormation();
  updateTab();
  camYaw = sp ? sp.h : Math.PI / 2;
  mode = 'free';
  $('hud').hidden = false;
  renderHud();
  writeSave(save!);
  if (fresh) {
    sfx.bugle(true);
    openModal(`<h2>Selamat datang, ${esc(rankOf(save!).name)} ${esc(save!.name)}!</h2>
      <p>No. tentera <b>${save!.noTentera}</b> · ${unitOf(save!)}. Hari pertama di kem. Ikut <b>jadual</b>: pergi ke tempat yang ditanda <b style="color:var(--yel)">tiang cahaya kuning</b> dan tekan <b>E</b> untuk mula aktiviti. Datang lewat atau ponteng = disiplin jatuh.</p>
      <ul class="tips"><li>Makan di Dewan Makan untuk tenaga. Tidur di Berek A selepas 2100.</li><li>Gaji harian masuk bila tidur. Beli kelengkapan di Kedai Kantin.</li><li>Hadap Lembaga Kenaikan Pangkat di Ibu Pejabat bila markah cukup.</li><li><b>Beri hormat (H)</b> kepada pegawai bila berselisih. Pegawai Waran tidak diberi tabik hormat.</li><li>Masa upacara bendera (0750 & 1830), <b>berhenti dan berdiri tegak</b>.</li><li>Baca <b>Perintah Harian</b> untuk jadual dan pakaian hari ini.</li></ul>
      <button class="go2 wide" data-close>Mula</button>`);
  } else toast(`Selamat kembali. Hari ${save!.day}, ${fmtClock(save!.time)}.`);
}

// ---------------------------------------------------------------- activities
function makeAct(it: SchedItem, late = false): Activity {
  const c = ctx(), id = it.act!;
  switch (id) {
    case 'larian': { const wd = c.save.day % 7; return wd === 1 ? new KecergasanAct(c) : wd === 2 || wd === 4 ? new PtPagiAct(c, late) : new RunAct(c); }
    case 'kawad': return new DrillAct(c);
    case 'menembak': return new RangeAct(c);
    case 'navigasi': return new NavAct(c);
    case 'kelas': return new ClassAct(c);
    case 'agama': return new ClassAct(c, 'agama');
    case 'panglima': return new PanglimaAct(c);
    case 'latihan': return new LatihanAct(c);
    case 'pangkat': return new PangkatAct(c);
    case 'kawalan': return new GuardAct(c);
    case 'periksa': return new PeriksaAct(c);
    case 'panji': return new PanjiAct(c);
    case 'para': return new ParaAct(c);
    case 'komando': return new KomandoAct(c);
    case 'halangan': return new HalanganAct(c);
    case 'rondaan': return new RondaanAct(c);
    case 'babak': { const d = BABAK[it.babak ?? '']; if (!d) throw new Error('babak ' + it.babak); return new Babak(c, d); }
    default: throw new Error('aktiviti ' + id);
  }
}

let selepasBabak: ((skor: number) => void) | null = null;
/** play a scene now, outside the timetable */
function mainBabak(id: string, o: { minit?: number; item?: string; selesai?: (skor: number) => void } = {}): void {
  const d = BABAK[id]; if (!d) throw new Error('babak ' + id); if (modalOpen) closeModal(); setMenu(false); selepasBabak = o.selesai ?? null;
  startAct({ id: o.item ?? 'b:' + id + ':' + Math.round(save!.time), act: 'babak', babak: id, place: 'padang', at: save!.time, dur: o.minit ?? d.minit ?? 45, label: d.nama } as SchedItem);
}
// before any activity: start for real, try it as practice (no score or time), or skip it
function pilihAktiviti(it: SchedItem): void {
  openModal(`<div class="kicker">${it.label}</div><h2>Sebelum mula</h2>
    <p class="fine">Pilih cara anda untuk aktiviti ini.</p>
    <div class="opts">
      <button data-p="mula"><b>▶</b>Mula sebenar<small style="display:block;font-weight:400;color:#a4aa98">Dikira markah, pangkat dan disiplin.</small></button>
      <button data-p="cuba"><b>🎯</b>Cuba dulu<small style="display:block;font-weight:400;color:#a4aa98">Latihan percuma. Tiada markah dan masa tidak bergerak.</small></button>
      <button data-p="langkau"><b>⏭</b>Langkau<small style="display:block;font-weight:400;color:#a4aa98">Tiada markah dan tiada ganjaran. Disiplin -1.</small></button>
    </div>`, root => {
    root.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.p!;
      closeModal();
      if (v === 'langkau') langkauAct(it);
      else startAct({ ...it, dicuba: true, latihan: v === 'cuba' });
    }));
  });
}
function langkauAct(it: SchedItem): void {
  const s = save!;
  addStat(s, 'disiplin', -1);
  s.done.push(it.id);
  s.time = Math.max(s.time, it.at + it.dur);
  s.log.push({ day: s.day, text: `${it.label}: dilangkau` });
  writeSave(s); renderHud();
  toast(`${it.label} dilangkau. Disiplin -1`);
}
function startAct(it: SchedItem): void {
  if (!it.act) return;
  // a scene needs its set models; fetch them first, then start the same item again
  if (it.act === 'babak' && !setSiapKah()) { toast('Memuatkan set…'); muatSet().then(() => startAct(it), () => toast('Set gagal dimuat, cuba semula')); return; }
  if (it.act !== 'babak' && it.act !== 'pangkat' && !it.dicuba) { pilihAktiviti(it); return; }
  const s = save!;
  const late = !it.latihan && s.time > it.at + LATE_AFTER;
  if (late) { addStat(s, 'disiplin', -2); sfx.talk('r_lambat', 1, true); toast(`Lewat ${Math.round(s.time - it.at)} minit! Disiplin -2`); }
  actItem = it; actStartTime = s.time;
  if (cer) { cer = null; $('ceremony').hidden = true; player.pose = 'bebas'; }
  hudAct.innerHTML = ''; pad.innerHTML = '';
  document.body.classList.add('in-act');
  act = makeAct(it, late);
  const dress: Partial<Record<ActId, Dress>> = { larian: 'pt', navigasi: 'hutan', menembak: 'tempur', panji: 'istiadat', para: 'tempur', komando: 'tempur', halangan: 'pt', rondaan: 'hutan', kelas: 'kerja', agama: 'kerja', panglima: 'istiadat', pangkat: 'istiadat' };
  if (it.act !== 'babak') player.setDress(dress[it.act] ?? 'celoreng');
  if (it.act === 'larian') npcs.list.slice(0, 5).forEach(n => n.setDress('pt'));
  mode = 'act';
  act.begin();
  document.body.classList.toggle('act-free', !act.ownsCamera);
}

function finishAct(r: Result): void {
  const s = save!, it = actItem!;
  if (it.latihan) r = { ...r, stats: {}, energy: 0, medal: undefined } as Result;
  act?.end();
  act = null; toastEl.classList.remove('on'); hudAct.innerHTML = ''; pad.innerHTML = '';
  document.body.classList.remove('in-act', 'act-free');
  npcs.reset();
  const changes: string[] = [];
  for (const [k, v] of Object.entries(r.stats) as [Stat, number][]) {
    if (!v) continue;
    const real = addStat(s, k, v > 0 ? Math.ceil(v * 1.5) : v);
    if (real) changes.push(`<span class="${real > 0 ? 'up' : 'dn'}">${STATS.find(x => x[0] === k)![1]} ${real > 0 ? '+' : ''}${real}</span>`);
  }
  if (it.act === 'kelas' && s.posting?.id === 'briged') { const x = addStat(s, 'kepimpinan', 1); if (x) changes.push('<span class="up">Kepimpinan +1 (markas)</span>'); }
  s.energy = Math.min(100, Math.max(0, s.energy - r.energy));
  if (!it.latihan) { s.time = Math.max(actStartTime, it.at) + it.dur; s.done.push(it.id); }
  if (it.act !== 'babak' && !it.latihan) s.best[it.act!] = Math.max(s.best[it.act!] ?? 0, r.score);
  let medal = '';
  if (r.medal && !s.medals.includes(r.medal)) { s.medals.push(r.medal); medal = `<p class="medal medal-img">${imgOf(badgeCanvas(r.medal, 120))}<span>🎖 Pingat baru: <b>${r.medal}</b></span></p>`; sfx.cash(); }
  if (it.act === 'para' && !it.latihan && r.title.includes('berjaya')) {
    s.paraJumps++;
    if (s.paraJumps >= 1 && !s.courses.includes('para')) { s.courses.push('para'); s.medals.push('Sayap Payung Terjun'); medal += '<p class="medal">🪂 <b>Sayap Payung Terjun</b> dianugerahkan. Anda boleh memohon ke Briged Para.</p>'; sfx.bugle(); }
  }
  if (it.act === 'komando' && r.medal && !s.courses.includes('komando')) { s.courses.push('komando'); medal += '<p class="medal">🟩 Anda boleh memohon penugasan ke <b>Pasukan Khas</b> di Pejabat Kerjaya.</p>'; }
  if ((it.act === 'kawad' || it.act === 'panji') && !it.latihan && hasSquad(s) && squadMoral(s) >= 70) { const x = addStat(s, 'kepimpinan', 1); if (x) changes.push('<span class="up">Kepimpinan +1 (anak buah bersemangat)</span>'); }
  if (!it.latihan) s.log.push({ day: s.day, text: `${it.label}: ${r.score}%` });
  writeSave(s);
  renderHud();
  // put the player back near where the activity happened
  const back: Record<ActId, [number, number, number]> = {
    larian: [PLACES.trek.x, PLACES.trek.z + 3, Math.PI], kawad: [31, 60, 0], menembak: [RANGE.x - 2.5, RANGE.line + 4, 0],
    babak: [0, 0, 0], istiadat: [31, 60, 0], pasak: [PLACES.hutan.x + 3, PLACES.hutan.z, Math.PI / 2],
    navigasi: [PLACES.hutan.x + 3, PLACES.hutan.z, Math.PI / 2], kelas: [PLACES.pejabat.x, PLACES.pejabat.z - 2.5, Math.PI], kawalan: [3, 112, Math.PI],
    periksa: [PLACES.berek.x + 2.5, PLACES.berek.z, Math.PI / 2],
    panji: [31, 64, 0], para: [TRACK.cx, TRACK.cz, 0], komando: [PLACES.trek.x, PLACES.trek.z + 3, Math.PI],
    halangan: [PLACES.halangan.x, PLACES.halangan.z + 5, Math.PI], agama: [PLACES.masjid.x + 1.5, PLACES.masjid.z, Math.PI / 2], panglima: [34, 60, 0], pangkat: [34, 58, 0], latihan: [62, 89, Math.PI], rondaan: [PLACES.hutan.x + 3, PLACES.hutan.z, Math.PI / 2],
  };
  const [bx, bz, bh] = it.act === 'babak' ? [player.pos.x, player.pos.z, player.heading] : back[it.act!];
  player.place(bx, bz, bh); player.pose = 'bebas'; player.marching = false; player.rifle.visible = false; player.root.visible = true; player.setDress(bajuHarian(s)); updateTab();
  camYaw = bh; camera.fov = 58; camera.updateProjectionMatrix();
  mode = 'free'; const lepas = selepasBabak; selepasBabak = null; if (lepas) { lepas(r.score); }
  openModal(`<small class="kicker">${it.label}</small><h2>${r.title}</h2>
    <div class="score"><b>${r.score}</b><small>/100</small></div>
    <p>${r.lines.join('<br>')}</p>
    <p class="chg">${changes.join(' ') || 'Tiada perubahan statistik'}</p>${medal}
    <p class="fine">Tenaga ${r.energy < 0 ? "+" + -r.energy : "-" + r.energy} · masa sekarang ${fmtClock(s.time)}</p>
    ${it.latihan ? '<button class="go2 wide" data-mula>▶ Mula sebenar sekarang</button><button class="wide" data-close>Tutup</button>' : '<button class="go2 wide" data-close>Teruskan</button>'}`, root => {
    root.querySelector<HTMLButtonElement>('[data-mula]')?.addEventListener('click', () => { closeModal(); startAct({ ...it, latihan: false, dicuba: true }); });
  });
}

// ---------------------------------------------------------------- places: meal, shop, office, sleep
const MEALS: Record<string, string> = { sarapan: 'Nasi lemak, telur rebus dan teh tarik', tghari: 'Nasi putih, ayam masak merah dan sayur campur', malam: 'Nasi goreng kampung dan air sirap' };
function eat(it: SchedItem): void {
  const s = save!;
  if (it.id === 'malam' && isFriday(s.day)) { messNight(it); return; }
  s.energy = Math.min(100, s.energy + 35);
  s.done.push(it.id);
  s.time = Math.max(s.time, it.at) + 20;
  writeSave(s); renderHud();
  sfx.ok();
  toast(`${it.label}: ${MEALS[it.id] ?? 'Makan'}. Tenaga +35`);
}

// Regimental mess night (Fridays): etiquette questions at a formal dinner
const MESS_Q: { q: string; a: string[]; ok: number; why: string }[] = [
  { q: 'Pakaian untuk Malam Mess Rejimen?', a: ['Celoreng dan but hutan', 'Pakaian Mess atau pakaian yang ditetapkan dalam Perintah Harian', 'Baju-T dan seluar jeans'], ok: 1, why: 'Ikut pakaian yang ditetapkan. Malam mess ialah majlis rasmi.' },
  { q: 'Tetamu kehormat dan Presiden Mess masuk ke dewan. Apa anda buat?', a: ['Terus duduk makan', 'Berdiri tegak sehingga dijemput duduk', 'Ambil gambar dengan telefon'], ok: 1, why: 'Semua berdiri menghormati tetamu dan Presiden Mess.' },
  { q: 'Bila boleh mula makan?', a: ['Bila makanan sampai', 'Selepas Presiden Mess atau tetamu kehormat mula', 'Bila lapar'], ok: 1, why: 'Tunggu Presiden Mess atau tetamu kehormat memulakan dulu.' },
  { q: 'Ucap selamat (toast) untuk Seri Paduka Baginda Yang di-Pertuan Agong diumumkan. Apa dibuat?', a: ['Kekal duduk dan terus berbual', 'Berdiri, angkat gelas dan ikut ucapan', 'Keluar dewan sekejap'], ok: 1, why: 'Ucap selamat kepada Ketua Turus Angkatan Tentera dibuat dengan berdiri. Gelas berisi air atau minuman ringan.' },
  { q: 'Anda perlu keluar dewan sebelum majlis tamat. Apa yang betul?', a: ['Bangun dan keluar senyap-senyap', 'Minta izin daripada Presiden Mess terlebih dahulu', 'Tunggu orang tak nampak'], ok: 1, why: 'Minta izin Presiden Mess. Keluar tanpa izin dianggap tidak sopan.' },
  { q: 'Telefon bimbit anda berbunyi semasa ucapan. Apa akibatnya mengikut adat mess?', a: ['Tiada apa-apa', 'Boleh didenda mengikut adat mess (contoh: belanja minuman)', 'Dinaikkan pangkat'], ok: 1, why: 'Telefon mesti disenyapkan. Kesalahan kecil di mess biasanya didenda secara adat.' },
  { q: 'Topik perbualan yang dielakkan di meja mess?', a: ['Politik, agama dan hal wanita/peribadi orang', 'Sukan dan cuaca', 'Pengalaman latihan'], ok: 0, why: 'Elak topik sensitif supaya suasana mess harmoni.' },
];
function messNight(it: SchedItem): void {
  const s = save!;
  const qs = [...MESS_Q].sort(() => Math.random() - 0.5).slice(0, 4);
  let i = 0, right = 0;
  const title = s.path === 'pegawai' ? 'Malam Mess Pegawai' : rankOf(s).name.includes('Sarjan') || s.rank >= 4 ? 'Malam Mess Bintara Kanan' : 'Majlis Makan Malam Rejimen';
  const show = () => {
    const q = qs[i];
    openModal(`<small class="kicker">${title} · ${i + 1}/4</small><h2>${q.q}</h2>
      <div class="opts">${q.a.map((t, k) => `<button data-k="${k}"><b>${'ABC'[k]}</b> ${t}</button>`).join('')}</div><p class="why" hidden></p><button class="go2 wide" id="mxNext" hidden>Seterusnya</button><span data-lock></span>`, root => {
      root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => {
        const k = Number(b.dataset.k);
        root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((x, j) => { x.disabled = true; if (j === q.ok) x.classList.add('ok'); else if (j === k) x.classList.add('no'); });
        if (k === q.ok) { right++; sfx.ok(); } else sfx.bad();
        const why = root.querySelector('.why') as HTMLElement; why.hidden = false; why.textContent = (k === q.ok ? 'Betul. ' : 'Kurang tepat. ') + q.why;
        const nx = root.querySelector('#mxNext') as HTMLElement; nx.hidden = false;
        nx.onclick = () => { i++; if (i < qs.length) show(); else done(); };
      });
    });
  };
  const done = () => {
    s.energy = Math.min(100, s.energy + 45);
    s.done.push(it.id); s.time = Math.max(s.time, it.at) + 90;
    const d = right >= 3 ? 2 : right >= 2 ? 0 : -2;
    addStat(s, 'disiplin', d); addStat(s, 'kepimpinan', right >= 3 ? 2 : 0);
    if (right === 4 && !s.medals.includes('Adab Mess')) s.medals.push('Adab Mess');
    writeSave(s); renderHud();
    openModal(`<small class="kicker">${title}</small><h2>${right >= 3 ? 'Majlis berjalan lancar' : 'Beberapa adab terlepas'}</h2>
      <p>Hidangan: sup ekor, nasi minyak, kambing panggang dan puding roti. Jawapan betul: ${right}/4.</p>
      <p class="chg"><span class="${d >= 0 ? 'up' : 'dn'}">Disiplin ${d >= 0 ? '+' : ''}${d}</span>${right >= 3 ? ' <span class="up">Kepimpinan +2</span>' : ''} · Tenaga +45</p>
      ${right === 4 ? '<p class="medal">🎖 Pingat: <b>Adab Mess</b></p>' : ''}
      <button class="go2 wide" data-close>Bersurai</button>`);
  };
  show();
}

/** scenes that open by themselves when their time comes, so the player does not have to walk to a place to find them */
const SCENE_AUTO = /^(ahad|ajar|hutan|rangsum|aset|menteri|terima|gangguan|peranan|kecemasan|perayaan|kereta|hormat|susulan|patj|tugas|denda-kawad|kawadp|mesyk|taklimat|lapangan|bomba|jpj|apm|hospital|pdrm|imigresen|perhutanan)-/;
const autoDone = new Set<string>();
function autoScene(): void {
  const s = save!;
  for (const it of today()) {
    if (!SCENE_AUTO.test(it.id) || s.done.includes(it.id)) continue;
    if (s.time < it.at || s.time > it.at + WINDOW_AFTER) continue;
    const key = `${s.day}|${it.id}`;
    if (autoDone.has(key)) continue;
    autoDone.add(key); chore(it); return;
  }
}
function chore(it: SchedItem): void {
  if (it.id.startsWith('pandu-')) { pemanduChore(it); return; }
  if (it.id.startsWith('arahan-')) { jeneralArahan(it); return; }
  if (it.id.startsWith('mesy-') || it.id.startsWith('lawat-')) { jeneralChore(it); return; }
  if (it.id.startsWith('cadangan-')) { jeneralCadangan(it); return; }
  if (it.id.startsWith('pantau-')) { jeneralPantau(it); return; }
  if (it.id.startsWith('peranan-')) { perananChore(it); return; }
  if (it.id.startsWith('kecemasan-')) { sceneKecemasan(it); return; }
  if (it.id.startsWith('perayaan-')) { scenePerayaan(it); return; }
  if (it.id.startsWith('kereta-')) { sceneKereta(it); return; }
  if (it.id.startsWith('hormat-')) { sceneHormat(it); return; }
  if (it.id.startsWith('susulan-')) { sceneSusulan(it); return; }
  if (it.id.startsWith('patj-')) { scenePAT(it); return; }
  if (it.id.startsWith('tugas-')) { sceneTugasPangkat(it); return; }
  if (it.id.startsWith('gangguan-')) { sceneGangguan(it); return; }
  if (it.id.startsWith('terima-')) { sceneTerima(it); return; }
  if (it.id.startsWith('hutan-')) { sceneHutan(it); return; }
  if (it.id.startsWith('rangsum-')) { sceneRangsum(it); return; }
  if (it.id.startsWith('aset-')) { sceneAset(it); return; }
  if (it.id.startsWith('menteri-')) { sceneMenteri(it); return; }
  if (it.id.startsWith('ajar-')) { sceneAjar(it); return; }
  if (it.id.startsWith('ahad-gotong-')) { sceneGotong(it); return; }
  if (it.id.startsWith('denda-kawad-')) { sceneDendaKawad(it); return; }
  if (it.id.startsWith('kawadp-')) { sceneKawadPlatun(it); return; }
  if (it.id.startsWith('mesyk-')) { sceneMesyuarat(it); return; }
  if (it.id.startsWith('taklimat-')) { sceneTaklimat(it); return; }
  if (it.id.startsWith('lapangan-')) { sceneLapangan(it); return; }
  if (it.id.startsWith('sidang-')) { sceneSidang(it); return; }
  if (/^(bomba|jpj|apm|hospital|pdrm|imigresen|perhutanan)-/.test(it.id)) { sceneAgensi(it); return; }
  if (it.id.startsWith('agensi-') || it.id.startsWith('rasmi-')) { jeneralAcara(it); return; }
  const s = save!;
  s.done.push(it.id); s.time = Math.max(s.time, it.at) + it.dur;
  s.energy = Math.max(0, s.energy - 15);
  addStat(s, 'disiplin', 2); addStat(s, 'kecergasan', 1);
  writeSave(s); renderHud(); sfx.ok();
  openModal(`<small class="kicker">${it.label}</small><h2>Kawasan kem bersih</h2><p>Platun memotong rumput, mencuci longkang dan mengecat batu tepi jalan putih. Kerja berpasukan!</p><p class="chg"><span class="up">Disiplin +2</span> <span class="up">Kecergasan +1</span> · Tenaga -15</p><button class="go2 wide" data-close>Siap</button>`);
}

function outing(): void {
  const s = save!;
  if (s.money < 25) { toast('Duit tak cukup untuk keluar (RM25).'); sfx.bad(); return; }
  openModal(`<h2>Keluar kem (cuti Ahad)</h2><p>Lapor diri di pos kawalan dan tandatangan buku keluar masuk. Mesti balik sebelum <b>1800</b>.</p>
    <div class="btnrow"><button class="go2" id="oGo">Keluar ke pekan (RM25)</button><button data-close>Batal</button></div>`, root => {
    (root.querySelector('#oGo') as HTMLElement).onclick = () => {
      s.money -= 25; s.time = Math.max(s.time, 17 * 60 + 30); s.energy = Math.min(100, s.energy + 40);
      s.log.push({ day: s.day, text: 'Keluar kem hari Ahad' });
      writeSave(s); renderHud(); sfx.cash();
      player.place(PLACES.pintu.x - 1, PLACES.pintu.z - 4, Math.PI);
      openModal(`<h2>Pulang ke kem, 1730</h2><p>Makan roti canai di kedai mamak, potong rambut di kedai gunting dan telefon keluarga. Tenaga +40.</p><button class="go2 wide" data-close>Lapor masuk</button>`);
    };
  });
}

function showAsset(a: (typeof camp.assets)[number]): void {
  openModal(`<div class="asset"><small class="kicker">Kawasan Aset</small><h2>${a.name}</h2><p><b>${a.type}</b></p><p>${a.role}</p>
    <ul class="tips">${a.facts.map(f => `<li>${f}</li>`).join('')}</ul>
    <p class="fine">Model ringkas untuk game. Bukan spesifikasi rasmi.</p></div><button class="wide" data-close>Tutup</button>`);
}

function updateTab(): void {
  const s = save; if (!s) return;
  player.setTab(s.path === 'pegawai' ? (s.rank > 0 ? true : false) : s.rank >= 2 ? false : null);
}

function openFile(): void {
  const s = save!;
  const best = (Object.entries(s.best) as [ActId, number][]).map(([k, v]) => `<span>${k}</span><b>${v}%</b>`).join('');
  const badges = BADGES.map(b => { const has = s.medals.includes(b.name); return `<div class="bdg ${has ? '' : 'off'}" title="${esc(b.how)}">${imgOf(badgeCanvas(b.name, 120, has))}<small>${esc(b.name.replace('Lencana ', ''))}</small>${has ? '' : `<em>${esc(b.how)}</em>`}</div>`; }).join('');
  openModal(`<div class="file-head">${imgOf(formationCanvas(s.pasukan || s.kor, 160), 'patch', 'f:' + (s.pasukan || s.kor))}<div><h2>FAIL PERIBADI</h2><p class="fine">Lencana formasi: ${unitOf(s)}</p></div>${imgOf(campCanvas(160), 'crest-s', 'kem')}</div>
    <div class="kv"><span>Nama</span><b>${esc(s.name)}</b><span>No. tentera</span><b>${s.noTentera}</b><span>Pangkat</span><b>${rankOf(s).name}</b><span>Agama</span><b>${s.agama === "islam" ? "Islam" : s.agama === "moral" ? "Bukan Islam (Pendidikan Moral)" : "Belum dipilih"}</b>
    <span>Laluan</span><b>${s.path === 'pegawai' ? 'Pegawai' : 'Lain-lain Pangkat'}</b><span>Kor</span><b>${KOR[s.kor].name}</b><span>Unit</span><b>${unitOf(s)}</b><span>Kelayakan akademik</span><b>${(s.studies ?? []).map(id => STUDIES.find(x => x.id === id)?.name ?? id).join(', ') || 'SPM'}</b>
    <span>Hari berkhidmat</span><b>${s.day}</b><span>Gaji harian</span><b>${rm(rankOf(s).pay)}</b><span>Amaran</span><b>${s.late}</b>${best}</div>
    <h3>Lencana latihan & pingat (${s.medals.filter(m => BADGES.some(b => b.name === m)).length}/${BADGES.length})</h3>
    <div class="badges">${badges}</div>
    <h3>Rantaian pemerintahan</h3>
    <div class="kv">${CHAIN.map(c => `<span>${c.role}</span><b>${c.rank} ${c.name}</b>`).join('')}</div>
    <h3>Lambang sendiri</h3>
    <p class="fine">Pilih gambar dari peranti awak untuk ganti lambang kem dan lencana formasi kor ${KOR[s.kor].name}. Gambar disimpan dalam pelayar ini sahaja, dan tak dikongsi dengan orang lain.</p>
    <div class="own-emb">
      <label class="btn">Lambang kem<input type="file" accept="image/*" data-own="kem" hidden></label>
      <label class="btn">Lencana formasi<input type="file" accept="image/*" data-own="f:${s.kor}" hidden></label>
      ${ownSlots().length ? '<button data-own-clear>Guna lambang asal</button>' : ''}
    </div>
    <p class="fine">Nama dan unit adalah rekaan.</p>
    <button class="wide" data-close>Tutup</button>`);
  const box = document.querySelector('.own-emb');
  box?.querySelectorAll<HTMLInputElement>('input[data-own]').forEach(inp => inp.onchange = async () => {
    const f = inp.files?.[0]; if (!f) return;
    try { await setOwn(inp.dataset.own!, f); toast('Lambang dikemas kini.'); applyFormation(); openFile(); }
    catch { toast('Gambar tak dapat dibaca. Cuba fail PNG atau JPG.'); }
  });
  box?.querySelector<HTMLButtonElement>('[data-own-clear]')?.addEventListener('click', async () => {
    for (const k of ownSlots()) await setOwn(k, null);
    toast('Lambang asal digunakan semula.'); applyFormation(); openFile();
  });
}

function openShop(): void {
  const s = save!;
  const render = () => `<h2>KEDAI KANTIN</h2><p>Duit anda: <b>${rm(s.money)}</b></p>
    <div class="shop">${SHOP.map(i => {
      const own = i.once && s.owned.includes(i.id);
      return `<button data-i="${i.id}" ${own ? 'disabled' : ''}><b>${i.name}</b><small>${i.desc}</small><em>${own ? 'Dimiliki' : rm(i.price)}</em></button>`;
    }).join('')}</div><button class="wide" data-close>Tutup</button>`;
  const wire = (root: HTMLElement) => root.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => {
    const i = SHOP.find(x => x.id === b.dataset.i)!;
    if (s.money < i.price) { toast('Duit tak cukup'); sfx.bad(); return; }
    s.money -= i.price;
    if (i.once) s.owned.push(i.id);
    if (i.id === 'isotonik') s.energy = Math.min(100, s.energy + 15);
    if (i.id === 'roti') s.energy = Math.min(100, s.energy + 10);
    sfx.cash(); writeSave(s); renderHud(); toast(`Beli ${i.name}`);
    openModal(render(), wire);
  });
  openModal(render(), wire);
}

function openBoard(): void {
  const s = save!, nr0 = nextRank(s), score = promoScore(s);
  // basic training is short: from day 2 the first board passes anyone with fewer than 3 warnings
  const quick = s.rank === 0 && s.day >= 2;
  const nr = nr0 && quick ? { ...nr0, need: Math.min(nr0.need, score) } : nr0;
  const wait = s.day - s.lastEval;
  const canTry = !!nr && wait >= 1;
  const rows = STATS.map(([k, n]) => `<span>${n}</span><b>${s.stats[k]}</b>`).join('');
  openModal(`<h2>LEMBAGA KENAIKAN PANGKAT</h2>
    <p>${esc(rankOf(s).name)} ${esc(s.name)} · Hari ${s.day}</p>
    <div class="kv">${rows}<span>Markah prestasi</span><b style="color:var(--yel)">${score}</b>${nr ? `<span>Perlu untuk ${nr.name}</span><b>${nr.need}</b>` : ''}<span>Amaran disiplin</span><b>${s.late}</b></div>
    <p class="fine">${!nr ? 'Anda sudah di pangkat tertinggi dalam game ini. Tahniah!' : wait < 1 ? `Lembaga bersidang sekali sehari. Datang semula esok (Hari ${s.lastEval + 1}).` : 'Markah dikira ikut pemberat laluan anda. Amaran 3 atau lebih = gagal.'}${s.rank === 0 ? (s.path === 'pegawai' ? ` <b>Latihan kadet hanya sehari:</b> anda ditauliahkan sebagai Leftenan Muda secara automatik bila lampu padam malam ini.` : ` <b>Latihan rekrut dipendekkan:</b> mulai Hari 2, lulus terus jika amaran disiplin kurang dari 3 (hari ini Hari ${s.day}).`) : ''}</p>
    <p class="fine">Pingat: ${s.medals.length ? s.medals.join(', ') : 'belum ada'}</p>
    <div class="btnrow">${canTry ? '<button class="go2" id="bTry">Hadap lembaga</button>' : ''}<button data-close>Tutup</button></div>`, root => {
    const b = root.querySelector('#bTry') as HTMLElement | null;
    if (b) b.onclick = () => {
      const needC = RANK_COURSE[s.path][s.rank + 1];
      if (needC && !s.courses.includes(needC)) { openModal(`<h2>Belum layak</h2><p>Perlu lulus <b>${COURSES.find(x => x.id === needC)!.name}</b> dahulu. Mohon di Pejabat Kerjaya.</p><button class="wide" data-close>Faham</button>`); return; }
      s.lastEval = s.day;
      if (score >= nr!.need && s.late < 3) {
        s.rank++; s.late = 0; s.squad = makeSquad(s.path, s.rank); anugerahPangkat(s); lepasiKursus(s); setSapaan(s.path, s.rank, s.gender);
        { const j = JAWATAN[RANKS.pegawai[s.rank]?.name ?? '']; if (j && s.path === 'pegawai') setTimeout(() => openModal(`<small class="kicker">Pelantikan jawatan</small><h2>${j.nama}</h2><ul>${j.tugas.map(x => `<li>${x}</li>`).join('')}</ul><button class="go2 wide" data-close>Terima</button>`), 300); }
        s.log.push({ day: s.day, text: `Dinaikkan pangkat ke ${rankOf(s).name}` });
        writeSave(s); renderHud(); updateTab(); sfx.bugle();
        const first = s.rank === 1;
        if (first) s.log.push({ day: s.day, text: s.path === 'pegawai' ? 'Istiadat Pentauliahan Pegawai' : 'Istiadat Tamat Latihan Asas' });
        openModal(`<h2>Lulus lembaga!</h2><canvas id="promoIns" width="120" height="120" class="bigins"></canvas><p>Anda layak dinaikkan pangkat ke <b>${rankOf(s).name}</b>. Gaji harian kini ${rm(rankOf(s).pay)}.</p><p class="fine">${first ? (s.path === 'pegawai' ? 'Istiadat Pentauliahan Pegawai' : 'Istiadat Tamat Latihan Asas') + ' dan m' : 'M'}ajlis Pemakaian Pangkat akan diadakan sekarang di padang kawad. Pegawai Memerintah sendiri akan memakaikan pangkat di bahu anda, disaksikan keluarga.</p><div class="btnrow"><button class="go2" id="bCer">🎖 Hadiri majlis</button><button id="bSkipCer">Langkau</button></div>`, r2 => {
          drawInsignia(r2.querySelector('#promoIns') as HTMLCanvasElement, s.path, s.rank);
          (r2.querySelector('#bCer') as HTMLElement).onclick = () => { closeModal(); startAct({ id: `pangkat${s.day}_${s.rank}`, act: 'pangkat', place: 'padang', at: s.time, dur: 20, label: 'Majlis Pemakaian Pangkat' }); };
          (r2.querySelector('#bSkipCer') as HTMLElement).onclick = () => { closeModal(); toast(`Pangkat ${rankOf(s).name} dipakai. Tahniah!`); };
        });
      } else {
        writeSave(s); sfx.bad();
        openModal(`<h2>Belum layak</h2><p>${s.late >= 3 ? 'Terlalu banyak amaran disiplin.' : `Markah ${score}, perlu ${nr!.need}.`} Teruskan berlatih dan cuba lagi esok.</p><button class="wide" data-close>Faham</button>`);
      }
    };
  });
}

// ---------------------------------------------------------------- RKAT (married quarters)
const doneToday = (k: string) => (save!.daily ?? {})[k] === save!.day;
const markToday = (k: string) => { const s = save!; (s.daily ??= {})[k] = s.day; };
function talkResident(pp: Person): void {
  pp.s.targetHeading = Math.atan2(player.pos.x - pp.s.pos.x, player.pos.z - pp.s.pos.z);
  if (pp.role === 'ustazah') { openUstazah(); return; }
  if (pp.role === 'cikgu') { openSekolah(); return; }
  toast(`<b>${pp.name}:</b> ${pp.lines[Math.floor(Math.random() * pp.lines.length)]}`);
}
/** you pass a member of your unit: you decide how to speak to him, whatever your rank */
function encounter(i: number): void {
  const s = save!, m = s.squad[i % s.squad.length];
  const jawatanKu = JAWATAN[RANKS.pegawai[s.rank]?.name ?? '']?.nama ?? '';
  const sapaan = honify('{tuan}');
  type Ahli = (typeof s.squad)[number];
  const pilihan: [string, string, (m: Ahli) => void, string][] = [
    ['Tegur, tanya khabar', 'Bertanya khabar dan dengar masalah anggota.', mm => { mm.moral = Math.min(100, mm.moral + 3); addStat(s, 'kepimpinan', 1); }, `"Sihat, ${sapaan}. Terima kasih tanya."`],
    ['Puji kerja baik', 'Akui usaha dan semangatnya.', mm => { mm.moral = Math.min(100, mm.moral + 6); addStat(s, 'kepimpinan', 1); }, `"Terima kasih, ${sapaan}!"`],
    ['Beri arahan', 'Nyatakan tugas yang perlu dibuat sekarang.', mm => { mm.moral = Math.min(100, mm.moral + 1); addStat(s, 'kepimpinan', 1); addStat(s, 'disiplin', 1); }, `"Baik, ${sapaan}. Dilaksanakan."`],
    ['Denda', 'Denda kerana lalai tugas atau pakaian tidak kemas.', mm => { mm.moral = Math.max(0, mm.moral - 6); addStat(s, 'disiplin', 1); }, `"Maaf, ${sapaan}. Saya akan perbetulkan."`],
    ['Marah dan jerit', 'Teguran keras di depan orang lain. Disiplin naik, semangat jatuh.', mm => { mm.moral = Math.max(0, mm.moral - 12); addStat(s, 'disiplin', 1); s.imej = Math.max(0, s.imej - 1); }, `"Ya, ${sapaan}!" (wajah pucat)`],
    ['Lalu sahaja', 'Tiada tindakan.', () => {}, ''],
  ];
  openModal(`<small class="kicker">Berselisih di kem${jawatanKu ? ' · ' + jawatanKu : ''}</small><h2>${m ? m.rank + ' ' + m.name : 'Anggota'}</h2>
    <p class="fine">Semangat ${m ? m.moral : '-'}. Anda berselisih dengan anggota ini. Apa yang anda lakukan?</p>
    <div class="opts">${pilihan.map((p, k) => `<button data-k="${k}"><b>${p[0]}</b><small>${p[1]}</small></button>`).join('')}</div>`, root => {
    root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => {
      const p = pilihan[Number(b.dataset.k)];
      if (m) p[2](m);
      s.energy = Math.max(0, s.energy - 1);
      writeSave(s); renderHud(); closeModal();
      if (p[3]) toast(`<b>${m ? m.name : 'Anggota'}:</b> ${p[3]}`);
    });
  });
}

function openHome(): void {
  const s = save!;
  if (s.rank === 0) { openModal(`<h2>Rumah Keluarga (RKAT)</h2><p>Rumah ini diperuntukkan kepada anggota yang telah tamat latihan. Semasa latihan asas, ${s.path === 'pegawai' ? 'kadet' : 'rekrut'} tinggal di <b>berek</b>.</p><p class="fine">Naik pangkat dahulu untuk mendapat kuarters keluarga di RKAT.</p><button class="wide" data-close>Faham</button>`); return; }
  const t = s.time, work = s.day % 7 !== 0 && s.day % 7 !== 6 && t >= 7 * 60 && t < 17 * 60;
  const opt = (id: string, title: string, sub: string, ok: boolean) => `<button id="${id}" ${ok ? '' : 'disabled'}><b>${title}</b><small>${ok ? sub : sub + ' · tidak tersedia sekarang'}</small></button>`;
  if (!work) { sfx.talk('k_ayah'); if (t >= 17 * 60) setTimeout(() => sfx.talk('kt_abang'), 2000); }
  openModal(`<h2>No. 1, Jalan Perwira 2</h2>
    <p class="fine">Rumah teres kuarters keluarga. ${work ? 'Sekarang waktu bekerja. Pilihan di rumah tersedia pada waktu rehat tengah hari (1200–1330) atau selepas 1700.' : 'Anak anda, Adik Amir, berlari ke pintu bila nampak anda balik.'}</p>
    <div class="opts">
      ${opt('hTengah', 'Makan tengah hari di rumah', doneToday('tengah') ? 'Sudah hari ini' : '1200–1330 · tenaga +10', !doneToday('tengah') && t >= 12 * 60 && t <= 13 * 60 + 30)}
      ${opt('hMakan', 'Makan malam bersama keluarga', doneToday('makan') ? 'Sudah hari ini' : '1900–2130 · tenaga +15', !doneToday('makan') && t >= 19 * 60 && t <= 21 * 60 + 30)}
      ${opt('hAnak', 'Tolong anak buat kerja sekolah', doneToday('anak') ? 'Sudah hari ini' : 'Selepas 1700 · kepimpinan +1, imej +1', !doneToday('anak') && t >= 17 * 60 && t < 22 * 60)}
      ${opt('hTidur', 'Tidur di rumah (tamat hari)', 'Selepas 2100 · ganti tidur di berek', t >= 21 * 60)}
      ${opt('hRehat', 'Rehat sejam', 'Tenaga +15', !work && t < 21 * 60)}
    </div><button class="wide" data-close>Keluar</button>`, root => {
    const on = (id: string, fn: () => void) => { const b = root.querySelector('#' + id) as HTMLButtonElement | null; if (b) b.onclick = fn; };
    on('hMakan', () => { markToday('makan'); s.energy = Math.min(100, s.energy + 15); s.time += 40; writeSave(s); renderHud(); closeModal(); sfx.ok(); toast('Nasi, ikan masak lemak dan sayur kangkung. Semua bercerita tentang hari masing-masing. Tenaga +15'); });
    on('hAnak', () => { markToday('anak'); s.time += 45; addStat(s, 'kepimpinan', 1); s.imej = Math.min(100, s.imej + 1); writeSave(s); renderHud(); closeModal(); sfx.ok(); toast('Kerja rumah Matematik siap. "Terima kasih, ayah!" Kepimpinan +1'); });
    on('hTengah', () => { markToday('tengah'); s.energy = Math.min(100, s.energy + 10); s.time += 40; writeSave(s); renderHud(); closeModal(); sfx.ok(); toast('Makan tengah hari bersama keluarga. Tenaga +10'); });
    on('hTidur', () => { closeModal(); endDay(false); });
    on('hRehat', () => { s.energy = Math.min(100, s.energy + 15); s.time += 60; writeSave(s); renderHud(); closeModal(); toast('Rehat sejam di rumah. Tenaga +15'); });
  });
}
function openKedai(): void {
  const s = save!, done = doneToday('kedai');
  sfx.talk('kt_masuk');
  openModal(`<h2>Kedai Runcit Kak Ton</h2><p class="fine">"Masuk, masuk! Anggota dapat diskaun lima peratus."</p>
    <button class="go2 wide" id="kNL" ${done || s.money < 2 ? 'disabled' : ''}>${done ? 'Sudah beli hari ini' : 'Nasi lemak bungkus & teh o ais · RM2 (tenaga +10)'}</button><button class="wide" data-close>Tutup</button>`, root => {
    const b = root.querySelector('#kNL') as HTMLButtonElement;
    b.onclick = () => { markToday('kedai'); s.money -= 2; s.energy = Math.min(100, s.energy + 10); writeSave(s); renderHud(); closeModal(); sfx.cash(); sfx.talk('kt_terima'); toast('Sedap! Tenaga +10'); };
  });
}
function openUstazah(): void {
  const s = save!, done = doneToday('ustazah');
  const moral = s.agama === 'moral';
  sfx.talk('uz_salam');
  openModal(`<h2>Ustazah Nurul</h2><p class="fine">"Assalamualaikum. Petang ini saya ajar anak-anak RKAT mengaji dan fardu ain di tadika. Ibu bapa dialu-alukan."</p>
    <button class="go2 wide" id="uK" ${done ? 'disabled' : ''}>${done ? 'Sudah hari ini' : moral ? 'Bantu susun buku cerita di perpustakaan tadika (30 minit · imej +2)' : 'Dengar tazkirah ringkas tentang amanah (30 minit · disiplin +1)'}</button><button class="wide" data-close>Terima kasih, ustazah</button>`, root => {
    const b = root.querySelector('#uK') as HTMLButtonElement;
    b.onclick = () => {
      markToday('ustazah'); s.time += 30;
      if (moral) s.imej = Math.min(100, s.imej + 2); else addStat(s, 'disiplin', 1);
      writeSave(s); renderHud(); closeModal(); sfx.ok(); if (!moral) sfx.talk('uz_solat');
      toast(moral ? '"Terima kasih! Anak-anak mesti suka." Imej +2' : '"Amanah itu bukan hanya pada harta, tapi pada masa dan tugas." Disiplin +1');
    };
  });
}
function openSekolah(): void {
  const s = save!, wk = Math.floor(s.day / 7);
  if ((s.daily ?? {}).sekolahWk === wk) { toast('<b>Cikgu Zainal:</b> "Terima kasih atas ceramah minggu ini. Murid-murid masih bercakap tentangnya!"'); return; }
  sfx.talk('k_askar');
  openModal(`<h2>SK Bukit Gajah · Program "Jom Kenal Tentera"</h2><p class="fine">Cikgu Zainal menjemput anda memberi ceramah kerjaya kepada murid Tahun 6. Sekali seminggu.</p><button class="go2 wide" id="skGo">Beri ceramah (soalan murid)</button><button class="wide" data-close>Lain kali</button>`, root => {
    (root.querySelector('#skGo') as HTMLElement).onclick = () => {
      quiz('🏫 Soalan murid Tahun 6', [
        { q: '"Encik, apa kerja askar masa tak ada perang?"', opts: ['Tidur je', 'Berlatih, menjaga sempadan, membantu masa banjir dan bencana', 'Main kad di berek'], right: 1, why: 'Tentera juga membantu rakyat semasa bencana.' },
        { q: '"Askar perempuan ada tak?"', opts: ['Ada. Ramai wanita berkhidmat sebagai pegawai dan anggota', 'Tak ada', 'Hanya jadi tukang masak'], right: 0, why: 'Wanita berkhidmat dalam pelbagai kor dan jawatan.' },
        { q: '"Kenapa askar kena bangun awal?"', opts: ['Sebab disiplin dan latihan fizikal pagi buat badan cergas', 'Sebab dendaan', 'Tak tahu'], right: 0, why: 'Jawab jujur dan beri contoh positif.' },
      ], r => {
        (s.daily ??= {}).sekolahWk = wk;
        const chg = evReward({ kepimpinan: r >= 2 ? 1 : 0 }, 0, r + 1);
        openModal(`<h2>${r >= 2 ? 'Murid-murid bertepuk tangan!' : 'Ceramah selesai'}</h2><p>${r}/3 jawapan terbaik. Guru Besar menghadiahkan cenderahati buatan murid.</p><p class="chg">${chg}</p><button class="go2 wide" data-close>Teruskan</button>`);
      });
    };
  });
}

// ---------------------------------------------------------------- surau, masjid, company office
const SOLAT: [string, number, number][] = [['Subuh', 5 * 60 + 30, 6 * 60 + 15], ['Zohor', 13 * 60 + 15, 14 * 60], ['Asar', 16 * 60 + 45, 17 * 60 + 25], ['Maghrib', 19 * 60 + 20, 20 * 60 + 15], ['Isyak', 20 * 60 + 25, 22 * 60 + 30]];
function openSurau(): void {
  const s = save!;
  if (!s.agama) {
    openModal(`<h2>Surau & Masjid Kem</h2><p class="fine">Anggota Islam boleh solat berjemaah di sini dan menghadiri kuliah agama. Anggota bukan Islam menghadiri kelas Pendidikan Moral dan boleh berehat di bilik bacaan. Pilihan ini disimpan dalam Fail Peribadi.</p>
      <div class="opts"><button data-f="islam"><b>A</b> Saya beragama Islam</button><button data-f="moral"><b>B</b> Saya bukan Islam</button></div>`, root => {
      root.querySelectorAll<HTMLButtonElement>('[data-f]').forEach(b => b.onclick = () => { s.agama = b.dataset.f as 'islam' | 'moral'; writeSave(s); closeModal(); openSurau(); });
    });
    return;
  }
  s.solat ??= [];
  if (s.agama === 'moral') {
    const done = s.solat.includes('baca');
    openModal(`<h2>Bilik Bacaan</h2><p class="fine">Ruang tenang di sebelah surau untuk membaca dan menulis surat. Hormati jemaah yang sedang solat: bercakap perlahan.</p>
      <button class="go2 wide" id="bBaca" ${done ? 'disabled' : ''}>${done ? 'Sudah berehat hari ini' : 'Baca 15 minit (tenaga +5, disiplin +1)'}</button><button class="wide" data-close>Tutup</button>`, root => {
      const b = root.querySelector('#bBaca') as HTMLButtonElement;
      b.onclick = () => { s.solat!.push('baca'); s.energy = Math.min(100, s.energy + 5); s.time += 15; addStat(s, 'disiplin', 1); writeSave(s); renderHud(); closeModal(); toast('Fikiran lebih tenang. Disiplin +1'); };
    });
    return;
  }
  const now = SOLAT.find(([, a, b]) => s.time >= a && s.time <= b);
  const next = SOLAT.find(([, a]) => a > s.time);
  const done = now ? s.solat.includes(now[0]) : false;
  const count = SOLAT.filter(x => s.solat!.includes(x[0])).length;
  openModal(`<h2>Solat berjemaah</h2>
    <p class="fine">Tanggal kasut di rak, ambil wuduk, dan beratur dalam saf. Imam ialah Pegawai Agama kem. ${count ? `Hari ini: ${count}/5 waktu berjemaah.` : ''}</p>
    ${now ? `<button class="go2 wide" id="bSolat" ${done ? 'disabled' : ''}>${done ? `Sudah solat ${now[0]} berjemaah` : `Solat ${now[0]} berjemaah (15 minit · disiplin +1 · tenaga +4)`}</button>` : `<p>Belum masuk waktu. ${next ? `Waktu seterusnya: <b>${next[0]}</b> ${fmtClock(next[1])}.` : 'Semua waktu hari ini sudah berlalu.'}</p>`}
    <p class="fine">Waktu (anggaran untuk game): Subuh 0530 · Zohor 1315 · Asar 1645 · Maghrib 1920 · Isyak 2025.</p>
    <button class="wide" data-close>Tutup</button>`, root => {
    const b = root.querySelector('#bSolat') as HTMLButtonElement | null;
    if (b) b.onclick = () => {
      s.solat!.push(now![0]); s.time += 15; s.energy = Math.min(100, s.energy + 4);
      const up = s.solat!.filter(x => SOLAT.some(y => y[0] === x)).length <= 3 ? addStat(s, 'disiplin', 1) : 0;
      writeSave(s); renderHud(); closeModal(); sfx.ok();
      toast(`Solat ${now![0]} berjemaah selesai.${up ? ' Disiplin +1' : ''}`);
    };
  });
}
function mentor(): void {
  const s = save!, peg = s.path === 'pegawai';
  const pool = peg ? [
    { q: '"Leftenan, anak buah awak minta cuti kecemasan pada hari latihan besar. Apa awak buat?"', opts: ['Tolak terus, latihan lebih penting', 'Siasat keperluannya, luluskan jika benar, dan atur pengganti', 'Suruh dia minta pada orang lain'], right: 1, why: 'Kebajikan anggota dan misi kedua-duanya dijaga.' },
    { q: '"Bagaimana awak bina kepercayaan sarjan platun yang lebih senior?"', opts: ['Tunjuk pangkat', 'Dengar pengalamannya, buat keputusan dengan jelas dan ambil tanggungjawab', 'Biar dia buat semua keputusan'], right: 1, why: 'Pegawai muda belajar daripada NCO dan tetap memimpin.' },
    { q: '"Laporan latihan perlu dihantar petang ini tapi belum siap. Apa tindakan awak?"', opts: ['Hantar separuh siap tanpa makluman', 'Maklumkan awal, minta tempoh singkat dan siapkan dengan tepat', 'Diam dan harap tak ditanya'], right: 1, why: 'Komunikasi awal dan integriti laporan.' },
  ] : [
    { q: '"Kenapa awak lambat ke kawad pagi tadi?"', opts: ['Beri alasan panjang', 'Akui silap, terangkan ringkas dan janji tak berulang', 'Salahkan rakan sebilik'], right: 1, why: 'Ketua platun menghargai kejujuran.' },
    { q: '"Apa matlamat awak dalam setahun ini?"', opts: ['Tak tahu lagi, tuan', 'Lulus kursus kenaikan pangkat dan tingkatkan kecergasan', 'Nak cepat pencen'], right: 1, why: 'Matlamat yang jelas memudahkan bimbingan.' },
    { q: '"Rakan awak nampak murung sejak minggu lepas. Apa patut awak buat?"', opts: ['Biarkan', 'Tegur dengan baik, dengar dan maklumkan kepada ketua seksyen jika perlu', 'Ejek supaya dia kuat'], right: 1, why: 'Jaga rakan seperjuangan.' },
  ];
  const qs = pool.sort(() => Math.random() - 0.5).slice(0, 2);
  quiz(peg ? '🎖 Bimbingan Ketua Kompeni' : '🎖 Bimbingan Ketua Platun', qs, r => {
    markToday('mentor');
    const chg = evReward(peg ? { kepimpinan: r } : { disiplin: r, kepimpinan: r >= 2 ? 1 : 0 }, 0, r);
    openModal(`<h2>${r >= 2 ? '"Bagus. Teruskan."' : '"Fikir semula, dan jumpa saya esok."'}</h2><p class="fine">${peg ? 'Mejar Hisham' : 'Leftenan Muda Aiman'} mencatat dalam buku rekod anggota.</p><p class="chg">${chg}</p><button class="go2 wide" data-close>Terima kasih, tuan!</button>`);
  });
}
function openKompeni(): void {
  const s = save!;
  const sq = hasSquad(s);
  openModal(`<h2>PEJABAT KOMPENI A</h2>
    <p class="fine">Ketuk pintu, berdiri tegak di depan meja dan beri tabik hormat sebelum bercakap. Kerani menyusun fail cuti, laporan sakit dan perintah harian.</p>
    <button class="wide" id="kMentor" ${doneToday('mentor') ? 'disabled' : ''}><b>${s.path === 'pegawai' ? 'Jumpa Ketua Kompeni (Mejar Hisham)' : 'Jumpa Ketua Platun (Leftenan Muda Aiman)'}</b> · ${doneToday('mentor') ? 'sudah hari ini' : 'bimbingan ringkas, sekali sehari'}</button>
    <button class="wide" id="kAudit" ${doneToday('audit') ? 'disabled' : ''}><b>📋 Bantu audit stor / akaun</b> · ${doneToday('audit') ? 'sudah hari ini' : 'stor kote, stor QM atau akaun kantin, sekali sehari'}</button>
    <div class="btnrow"><button class="go2" id="kPH">Perintah Harian</button><button id="kFail">Fail Peribadi</button>${sq ? '<button id="kSq">Anak buah</button>' : ''}<button data-close>Tutup</button></div>`, root => {
    (root.querySelector('#kPH') as HTMLElement).onclick = () => { closeModal(); openSchedule(); };
    (root.querySelector('#kMentor') as HTMLElement).onclick = () => { closeModal(); mentor(); };
    (root.querySelector('#kAudit') as HTMLElement).onclick = () => {
      closeModal(); markToday('audit');
      const kinds: AuditKind[] = ['kote', 'stor', 'akaun'], k = kinds[s.day % 3];
      openAudit(k, (r, t, m) => {
        const v = auditVerdict(k, r, t, m);
        const chg = (Object.entries(v.stats) as [Stat, number][]).map(([st, d]) => { const x = addStat(s, st, d); return x ? `<span class="${x > 0 ? 'up' : 'dn'}">${STATS.find(z => z[0] === st)![1]} ${x > 0 ? '+' : ''}${x}</span>` : ''; }).join(' ');
        s.time += 45; s.log.push({ day: s.day, text: `${AUDIT_ITEMS[k].title}: ${r}/${t}` }); writeSave(s); renderHud();
        if (v.good) sfx.ok(); else sfx.bad();
        openModal(`<small class="kicker">📋 ${AUDIT_ITEMS[k].title}</small><h2>${v.h}</h2><p>${v.body}</p><p class="chg">${chg || 'Tiada perubahan statistik'}</p><button class="go2 wide" data-close>Teruskan</button>`);
      });
    };
    (root.querySelector('#kFail') as HTMLElement).onclick = () => { closeModal(); openFile(); };
    const q = root.querySelector('#kSq') as HTMLElement | null; if (q) q.onclick = () => { closeModal(); openSquad(); };
  });
}

// ---------------------------------------------------------------- audit: compare the register with the real count
type AuditKind = 'kote' | 'stor' | 'akaun';
const AUDIT_ITEMS: Record<AuditKind, { title: string; who: string; rows: [string, string][] }> = {
  kote: { title: 'Audit Stor Kote (senjata)', who: 'Bintara Kote', rows: [['🔫', 'Senapang (No. siri dalam daftar)'], ['🗡️', 'Bayonet'], ['🔭', 'Teropong'], ['📻', 'Set radio'], ['🧰', 'Peti peluru latihan'], ['🔦', 'Lampu suluh taktikal']] },
  stor: { title: 'Audit Stor Kelengkapan (QM)', who: 'Kuartermaster', rows: [['⛑️', 'Topi keledar'], ['🎒', 'Beg galas'], ['🧭', 'Kompas'], ['🧴', 'Botol air'], ['⛺', 'Khemah'], ['🥾', 'Kasut but (pasang)']] },
  akaun: { title: 'Audit Akaun Kantin & Tabung Kebajikan', who: 'Kerani Kewangan', rows: [['Isnin', 'Jualan kantin'], ['Selasa', 'Jualan kantin'], ['Rabu', 'Kutipan tabung kebajikan'], ['Khamis', 'Jualan kantin'], ['Jumaat', 'Sumbangan majlis'], ['Sabtu', 'Jualan kantin']] },
};
/** a timed audit: for each row say whether the real count matches the register, is short or over */
function openAudit(kind: AuditKind, done: (right: number, total: number, missed: string[]) => void): void {
  const A = AUDIT_ITEMS[kind];
  const rows = A.rows.map(([ic, name]) => {
    const book = kind === 'akaun' ? 150 + Math.floor(Math.random() * 400) : 6 + Math.floor(Math.random() * 8);
    return { ic, name, book, real: book, ans: -1 };
  });
  const bad = [...rows].sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 2));
  for (const r of bad) {
    const d = kind === 'akaun' ? (Math.random() < 0.7 ? -1 : 1) * (10 * (1 + Math.floor(Math.random() * 5))) : (Math.random() < 0.7 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
    r.real = Math.max(1, r.book + d);
  }
  const truth = (r: typeof rows[0]) => r.real === r.book ? 0 : r.real < r.book ? 1 : 2;
  const icons = (r: typeof rows[0]) => {
    if (kind === 'akaun') return `<b class="au-rm">RM ${r.real.toFixed(2)}</b><small>wang tunai + resit</small>`;
    let h = ''; for (let i = 0; i < r.real; i++) h += (i && i % 5 === 0 ? '<i class="gap"></i>' : '') + `<span>${r.ic}</span>`;
    return h;
  };
  let left = 75, timer = 0, closed = false;
  const finish = () => {
    if (closed) return; closed = true; clearInterval(timer);
    let right = 0; const missed: string[] = [];
    rows.forEach(r => { if (r.ans === truth(r)) right++; else if (truth(r) !== 0) missed.push(`${kind === 'akaun' ? r.ic + ' ' : ''}${r.name}`); });
    closeModal(); done(right, rows.length, missed);
  };
  openModal(`<small class="kicker">📋 ${A.title} · ${A.who}</small><h2>Semak daftar dengan kiraan sebenar</h2>
    <p class="fine">Bandingkan <b>daftar</b> dengan barang/wang yang ada. Pilih <b>Sepadan</b>, <b>Kurang</b> atau <b>Lebih</b> untuk setiap baris, kemudian tandatangan. Masa: <b id="auT">75</b> s</p>
    <div class="audit">${rows.map((r, i) => `<div class="au-row"><div class="au-n">${kind === 'akaun' ? `<b>${r.ic}</b> ${r.name}<br><small>Buku: RM ${r.book.toFixed(2)}</small>` : `${r.ic} ${r.name}<br><small>Daftar: <b>${r.book}</b></small>`}</div>
      <div class="au-c">${icons(r)}</div><div class="au-b" data-i="${i}"><button data-a="0">Sepadan</button><button data-a="1">Kurang</button><button data-a="2">Lebih</button></div></div>`).join('')}</div>
    <button class="go2 wide" id="auSign">✍️ Tandatangan sijil audit</button>`, root => {
    root.querySelectorAll<HTMLElement>('.au-b').forEach(g => g.querySelectorAll<HTMLButtonElement>('button').forEach(b => b.onclick = () => {
      rows[Number(g.dataset.i)].ans = Number(b.dataset.a);
      g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); sfx.ok();
    }));
    (root.querySelector('#auSign') as HTMLElement).onclick = finish;
    const tEl = root.querySelector('#auT') as HTMLElement;
    timer = window.setInterval(() => { if (closed) return clearInterval(timer); left--; tEl.textContent = String(left); if (left <= 0) finish(); }, 1000);
  });
}
function auditVerdict(kind: AuditKind, right: number, total: number, missed: string[]): { h: string; body: string; stats: Partial<Record<Stat, number>>; good: boolean } {
  const good = right >= total - 1;
  const body = `${right}/${total} baris disemak dengan betul. ` + (missed.length
    ? `Percanggahan yang terlepas: <b>${missed.join(', ')}</b>. ${kind === 'kote' ? 'Senjata yang hilang mesti dilapor serta-merta; Lembaga Siasatan mungkin dibentuk.' : 'Pegawai Audit meminta semakan semula dan laporan bertulis.'}`
    : `Semua percanggahan dikesan dan dicatat dalam Laporan Audit. ${kind === 'kote' ? 'Kunci kote ditandatangani semula, senjata selamat.' : 'Akaun ditutup kemas.'}`);
  return { h: good ? 'Audit lulus: rekod kemas!' : 'Audit ada teguran', body, stats: good ? { kepimpinan: 2, disiplin: 1 } : { disiplin: -1 }, good };
}

function sleep(): void {
  const s = save!;
  if (s.time < 21 * 60) {
    s.energy = Math.min(100, s.energy + 20); s.time += 60;
    writeSave(s); renderHud(); toast('Rehat sejam di katil. Tenaga +20');
    return;
  }
  endDay(false);
}

let absent: string[] = [];
function endDay(forced: boolean): void {
  const s = save!;
  const missed = today().filter(i => i.act && !i.pilihan && !s.done.includes(i.id));
  missed.forEach(() => { addStat(s, 'disiplin', -6); s.late++; });
  const absentAll = [...absent, ...missed.map(m => m.label)]; absent = [];
  if (forced) addStat(s, 'disiplin', -5);
  const pay = rankOf(s).pay, el = elaunPangkat(s), elJ = el.reduce((a, b) => a + b.jumlah, 0);
  s.money += pay + elJ;
  let postLine = '';
  if (s.posting) {
    const p = POSTINGS.find(x => x.id === s.posting!.id)!;
    s.money += p.elaun; postLine = `Elaun posting (${p.name}): +${rm(p.elaun)}<br>`;
    if (s.day + 1 >= s.posting.until) { postLine += `Posting di ${p.name} tamat. Kembali ke unit asal. Kepimpinan +2.<br>`; addStat(s, 'kepimpinan', 2); s.log.push({ day: s.day, text: `Tamat posting ${p.name}` }); s.posting = null; }
  }
  let squadLine = '';
  if (hasSquad(s)) {
    const mo = squadMoral(s);
    if (s.squadIssue) squadLine += 'Masalah anak buah tidak diselesaikan hari ini. Semangat merosot.<br>';
    if (mo >= 70) { addStat(s, 'kepimpinan', 1); squadLine += `Semangat ${squadTitle(s).toLowerCase()} tinggi (${mo}). Kepimpinan +1.<br>`; }
    else if (mo < 35) { addStat(s, 'disiplin', -2); addStat(s, 'kepimpinan', -1); squadLine += `Semangat anak buah rendah (${mo}): seorang anggota ponteng (AWOL). Disiplin -2, kepimpinan -1.<br>`; }
  }
  talked.clear();
  if (mission) mission = null;
  if (driving) exitVehicle();
  const chg = Object.entries(s.dayStats).filter(([, v]) => v).map(([k, v]) => `<span class="${v! > 0 ? 'up' : 'dn'}">${STATS.find(x => x[0] === k)![1]} ${v! > 0 ? '+' : ''}${v}</span>`).join(' ');
  const day = s.day;
  // officer cadets are commissioned automatically at the end of their first day
  let commLine = '';
  if (s.path === 'pegawai' && s.rank === 0) {
    s.rank = 1; s.late = 0; s.lastEval = day + 1;
    s.log.push({ day, text: `Dinaikkan pangkat ke ${rankOf(s).name}` }, { day, text: 'Istiadat Pentauliahan Pegawai' });
    commLine = `<p class="medal">⚔️ <b>Istiadat Pentauliahan Pegawai</b></p><p class="fine">Latihan kadet tamat. Di padang kawad, kadet berbaris dalam Pakaian Istiadat. Pedang dihunus, panji-panji dibawa masuk, dan anda melafazkan ikrar taat setia kepada Raja dan Negara. Kini anda <b>${rankOf(s).name}</b>, pegawai bertauliah. Gaji harian kini ${rm(rankOf(s).pay)}.</p><button class="wide" id="bCer2">🎖 Hadiri Majlis Pemakaian Pangkat (pagi esok)</button>`;
  }
  s.day++; s.time = 5 * 60 + 30; s.energy = 100; s.done = []; s.dayStats = {}; s.hormat = 0; s.solat = [];
  rollIssue(s);
  s.events = rollEvents(s.day); evt = null;
  writeSave(s); renderHud();
  player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2); camYaw = Math.PI / 2;
  openModal(`<small class="kicker">Laporan Hari ${day}</small><h2>${forced ? 'Lewat tidur!' : 'Lampu padam. Selamat malam.'}</h2>
    <p>${forced ? 'Anda tak masuk berek sebelum 2300. Disiplin -5.<br>' : ''}${absentAll.length ? `Tidak hadir: ${absentAll.join(', ')} (disiplin -6 setiap satu)<br>` : 'Semua aktiviti dihadiri. Bagus!<br>'}</p>
    <p class="chg">${chg || 'Tiada perubahan statistik hari ini'}</p>
    <p>${squadLine}${postLine}Gaji harian masuk: <b>+${rm(pay + elJ)}</b> (gaji pangkat ${rm(pay)}${el.map(e => ` + ${e.nama} ${rm(e.jumlah)}`).join('')}) · Duit: ${rm(s.money)}</p>${commLine}
    <button class="go2 wide" data-close>Bangun: Hari ${s.day}, 0530</button>`, root => {
      sfx.bugle();
      const c2 = root.querySelector('#bCer2') as HTMLElement | null;
      if (c2) c2.onclick = () => { closeModal(); startAct({ id: `pangkat${s.day}_${s.rank}`, act: 'pangkat', place: 'padang', at: s.time, dur: 20, label: 'Majlis Pemakaian Pangkat' }); };
    });
}

// ---------------------------------------------------------------- anak buah (subordinates' welfare)
function openSquad(): void {
  const s = save!;
  rollIssue(s);
  if (!hasSquad(s)) {
    openModal(`<h2>ANAK BUAH</h2><p>Anda belum memimpin anggota. Naik pangkat ke <b>${s.path === 'llp' ? 'Lans Koperal' : 'Leftenan Muda'}</b> untuk mengetuai seksyen sendiri.</p>
      <p class="fine">Pemimpin yang menjaga kebajikan anak buah dapat semangat pasukan yang tinggi: markah kepimpinan naik, kawad lebih kemas.</p><button class="wide" data-close>Faham</button>`);
    return;
  }
  const mo = squadMoral(s);
  const issue = s.squadIssue ? ISSUES.find(i => i.id === s.squadIssue!.id)! : null;
  const who = issue ? s.squad[s.squadIssue!.who] : null;
  const bar = (v: number) => `<span class="bar" style="display:inline-block;width:70px;vertical-align:middle"><i style="width:${v}%;background:${v < 35 ? '#ff3b2f' : v < 60 ? '#e8c547' : '#3ee07a'}"></i></span>`;
  const rows = s.squad.map((m, i) => `<button data-m="${i}" ${s.squadCare.includes(i) ? 'disabled' : ''}><b>${m.rank} ${esc(m.name)}</b><small>${esc(m.note)}</small><small>Semangat ${bar(m.moral)} ${m.moral} · Cergas ${m.cergas}</small><em>${s.squadCare.includes(i) ? 'Sudah ditanya khabar hari ini' : 'Tanya khabar (+semangat)'}</em></button>`).join('');
  const done = (k: string) => s.squadCare.includes(k === 'teh' ? 100 : 101);
  openModal(`<h2>ANAK BUAH</h2><p class="fine">${squadTitle(s)} · purata semangat <b>${mo}</b></p>
    ${issue && who ? `<div class="card" style="border-top-color:#ff9a2a;padding:14px;margin:8px 0"><small class="kicker">Perlu tindakan: ${issue.title}</small><p>${esc(issue.text(who))}</p><div class="opts">${issue.choices.map((c, i) => `<button data-i="${i}"><b>${'ABC'[i]}</b>${c.t}</button>`).join('')}</div><p class="why" id="sqWhy"></p></div>` : '<p class="fine">Tiada masalah kebajikan dilaporkan hari ini.</p>'}
    <div class="shop">${rows}</div>
    <h3>Aktiviti seksyen</h3>
    <div class="shop">
      <button id="sqTeh" ${done('teh') || s.money < 25 ? 'disabled' : ''}><b>Belanja teh tarik seksyen</b><small>Duduk bersembang di kantin selepas latihan</small><em>${done('teh') ? 'Sudah hari ini' : 'RM25 · semangat +6 semua'}</em></button>
      <button id="sqPT" ${done('pt') || mode !== 'free' ? 'disabled' : ''}><b>Latihan tambahan seksyen</b><small>Larian berkumpulan petang. Penat, tapi cergas.</small><em>${done('pt') ? 'Sudah hari ini' : 'Cergas +4, semangat -3, 60 minit'}</em></button>
    </div>
    <button class="wide" data-close>Tutup</button>`, root => {
    root.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(b => b.onclick = () => {
      if (!issue || !who) return;
      const c = issue.choices[+b.dataset.i!];
      const best = Math.max(...issue.choices.map(x => x.lead));
      root.querySelectorAll<HTMLButtonElement>('[data-i]').forEach(x => { x.disabled = true; const cl = issue.choices[+x.dataset.i!].lead === best ? 'ok' : x === b ? 'no' : ''; if (cl) x.classList.add(cl); });
      who.moral = Math.max(0, Math.min(100, who.moral + c.moral));
      for (const m of s.squad) if (m !== who) m.moral = Math.max(0, Math.min(100, m.moral + Math.round(c.moral / 4)));
      addStat(s, 'kepimpinan', c.lead); if (c.disiplin) addStat(s, 'disiplin', c.disiplin); if (c.money) s.money += c.money;
      s.squadIssue = null; s.log.push({ day: s.day, text: `Anak buah: ${issue.title}` });
      writeSave(s); renderHud();
      if (c.lead > 0) sfx.ok(); else sfx.bad();
      (root.querySelector('#sqWhy') as HTMLElement).innerHTML = `${c.why}<br><b>Kepimpinan ${c.lead > 0 ? '+' : ''}${c.lead}</b>${c.disiplin ? ` · Disiplin ${c.disiplin}` : ''} · Semangat ${who.name.split(' ')[0]} ${c.moral > 0 ? '+' : ''}${c.moral}`;
      setTimeout(() => { if (modalOpen) openSquad(); }, 2600);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-m]').forEach(b => b.onclick = () => {
      const i = +b.dataset.m!, m = s.squad[i];
      s.squadCare.push(i); m.moral = Math.min(100, m.moral + 4);
      const talk = ['"Okey, {tuan}. Cuma rindu anak di rumah."', '"Alhamdulillah sihat, {tuan}. Terima kasih tanya."', '"Kasut but saya dah koyak, {tuan}. Boleh tolong mohon baru?"', '"Bila kita masuk hutan lagi, {tuan}? Saya suka."', '"Saya tengah simpan duit nak beli motor, {tuan}."'];
      writeSave(s); sfx.ok();
      toast(`${m.name.split(' ')[0]}: ${talk[(i + s.day) % talk.length]} Semangat +4`);
      openSquad();
    });
    (root.querySelector('#sqTeh') as HTMLButtonElement).onclick = () => {
      s.money -= 25; s.squadCare.push(100); for (const m of s.squad) m.moral = Math.min(100, m.moral + 6);
      writeSave(s); renderHud(); sfx.cash(); toast('Seksyen gelak ketawa di kantin. Semangat +6'); openSquad();
    };
    (root.querySelector('#sqPT') as HTMLButtonElement).onclick = () => {
      s.squadCare.push(101); for (const m of s.squad) { m.cergas = Math.min(100, m.cergas + 4); m.moral = Math.max(0, m.moral - 3); }
      s.time += 60; s.energy = Math.max(0, s.energy - 10); addStat(s, 'kepimpinan', 1); addStat(s, 'kecergasan', 1);
      writeSave(s); renderHud(); sfx.whistle(); toast('Larian seksyen 5 km selesai. Kepimpinan +1, Kecergasan +1'); openSquad();
    };
  });
}

const NOTICES = [
  'Pemeriksaan senjata oleh Kuartermaster pada hari Khamis, 1600.',
  'Derma darah di Dewan Makan. Anggota yang sihat digalakkan menderma.',
  'Larangan merokok di kawasan berek dan stor peluru.',
  'Ujian Kecergasan Fizikal Individu (UKAP) bulan depan. Berlatih sendiri pada waktu petang.',
  'Kenderaan persendirian mesti dipasang pas kem dan diletak di tempat letak kenderaan.',
  'Anggota yang hendak bercuti hantar borang cuti kepada Kerani Kompeni sekurang-kurangnya 3 hari awal.',
  'Gunting rambut ikut standard: pendek, rapi, tidak mencecah kolar.',
  'Solat Jumaat di Masjid Kem. Anggota bukan Islam ke kelas sivik di Bilik Kuliah.',
];
function openSchedule(): void {
  const s = save!, d = s.day;
  const names = ['Lt Daniel Raj', 'Kapt Nurul Ain', 'Lt M Farid', 'Lt Siti Hajar'];
  const ncos = ['Sjn Wong Kah Meng', 'S/Sjn Ramli', 'Sjn Kumaran', 'Kpl Azman'];
  const dress = today().filter(i => i.dress).map(i => `${fmtTime(i.at)}: ${i.dress}`).join('<br>') || 'Pakaian bebas kemas (hari cuti)';
  const note = [NOTICES[d % NOTICES.length], NOTICES[(d * 3 + 1) % NOTICES.length]];
  openModal(`<div class="ph">
    <h4>PERINTAH HARIAN BAHAGIAN I</h4>
    <div class="c">${unitOf(s)} · Kem Latihan Bukit Gajah<br>No. Siri: PH/${String(d).padStart(3, '0')} · ${dayName(d)}, Hari ${d}</div>
    <p><b>1. TUGAS</b><br>Pegawai Bertugas: ${names[d % 4]}<br>Bintara Bertugas: ${ncos[d % 4]}<br>Kompeni Bertugas: Kompeni ${'ABC'[d % 3]}</p>
    <p><b>2. PAKAIAN</b><br>${dress}</p>
    <p><b>3. JADUAL</b></p>
    <table>${today().map(i => {
      const done = s.done.includes(i.id);
      const now = !done && s.time >= i.at - WINDOW_BEFORE && s.time <= i.at + WINDOW_AFTER;
      return `<tr class="${done ? 'done' : now ? 'now' : ''}"><td>${fmtTime(i.at)}</td><td>${i.label}</td><td>${PLACE_NAME[i.place]}</td><td>${done ? '✓' : now ? 'SEKARANG' : ''}</td></tr>`;
    }).join('')}
    <tr><td>0750</td><td>Upacara menaikkan bendera</td><td>Di mana berada</td><td></td></tr>
    <tr><td>1830</td><td>Upacara menurunkan bendera</td><td>Di mana berada</td><td></td></tr></table>
    <p><b>4. PERHATIAN</b></p><ol>${note.map(n => `<li>${n}</li>`).join('')}</ol>
    <p class="c">t.t. Adjutan<br>Kapt Nurul Ain binti Zakaria</p></div>
  <p class="fine">Hadir dalam 30 minit sebelum hingga 30 minit selepas masa aktiviti. Lewat lebih 5 minit = disiplin -2. Tidak hadir = disiplin -6 dan amaran.</p>
  <button class="wide" data-close>Tutup</button>`);
}

function openHelp(): void {
  openModal(`<h2>CARA MAIN</h2><div class="keys">
    <span><b>W A S D</b> jalan</span><span><b>Shift</b> lari (stamina)</span><span><b>Seret / ← →</b> pusing kamera</span><span><b>Roda</b> zum</span>
    <span><b>E</b> aksi / mula aktiviti</span><span><b>H</b> beri hormat</span><span><b>J</b> Perintah Harian</span><span><b>P</b> Fail Peribadi</span><span><b>T</b> tunggu ke aktiviti seterusnya</span><span><b>B</b> Anak Buah</span><span><b>Tab</b> buka menu</span><span><b>Esc</b> tutup</span></div>
    <p><b>Larian:</b> tahan W untuk jog, Shift pecut. Jaga nafas. <b>Kawad:</b> tekan kekunci bila perkataan kuning keluar. <b>Menembak:</b> gerak tetikus untuk bidik, Shift untuk bidik dan tahan nafas, klik untuk tembak. <b>Navigasi:</b> ikut bearing di kompas, M untuk peta. <b>Kawalan:</b> semak pas, E benarkan, Q tahan.</p>
    <p><b>Adat:</b> beri hormat kepada pegawai (Leftenan ke atas) bila berselisih dalam jarak 7 m. Pegawai Waran dan bintara tidak diberi tabik hormat. Masa upacara bendera 0750 dan 1830, berhenti dan berdiri tegak. Malam Jumaat ada Malam Mess. Sabtu ada pemeriksaan berek. Ahad cuti: boleh keluar kem di pos kawalan.</p>
    <p><b>Memandu:</b> E dekat kenderaan di Kawasan Aset untuk naik. W/S gas dan brek, A/D stereng, Space brek tangan, Q hon. Had laju 30 km/j dalam kem, 50 di pekan, 80 di jalan luar. Kenderaan tentera perlu tugasan (Arahan Pergerakan) untuk keluar kem. <b>Ibu Pejabat:</b> Bilik Gerakan (tugasan), Pejabat Kerjaya (kursus, lesen, pertukaran kor, posting), Visi & Misi.</p>
    <p><b>Istiadat Panji-Panji (Khamis 0800):</b> A/D ikut gendang, E hormat senjata, W bahu senjata / pandang hadapan, D pandang kanan. Jangan bergerak masa pemeriksaan. <b>Payung terjun:</b> E kait tali statik, Space terjun bila lampu hijau, E periksa payung, A/D kemudi, Space untuk mendarat pada ~2 m. <b>Pemilihan Pasukan Khas:</b> W/Shift kawad bebanan, Q minum, ikut arahan di halangan, jangan tekan loceng. <b>Anak Buah (B):</b> dari Lans Koperal / Leftenan Muda ke atas, jaga kebajikan dan semangat seksyen.</p>
    <div class="btnrow"><button data-close class="go2">Faham</button><button id="hMenu">Menu utama</button></div>`, root => {
    (root.querySelector('#hMenu') as HTMLElement).onclick = () => { if (act) { act.end(); act = null; hudAct.innerHTML = ''; pad.innerHTML = ''; document.body.classList.remove('in-act', 'act-free'); npcs.reset(); } showMenu(); };
  });
}

function waitSkip(): void {
  const s = save!, n = nextItem();
  if (!n) { toast('Tiada lagi aktiviti. Tidur di berek.'); return; }
  if (driving || mission) { toast('Selesaikan tugasan / turun dari kenderaan dahulu.'); return; }
  // jump the clock (if early) and walk the player straight to the activity
  const target = n.at - 5;
  if (s.time < target) { s.energy = Math.min(100, s.energy + Math.floor((target - s.time) / 60) * 3); s.time = target; }
  const p = placePos(n.place);
  player.place(p.x + 1.5, p.z + 1.5, player.heading); player.move(0.016, 0, 0, false, world);
  writeSave(s); renderHud();
  toast(`⏩ ${fmtClock(s.time)} · anda di lokasi <b>${n.label}</b>. Tekan E untuk mula.`);
}

// ---------------------------------------------------------------- context action
type Action = { text: string; fn: () => void } | null;
let action: Action = null;
function findAction(): Action {
  const s = save!, p = player.pos;
  if (driving) return driving.kmh < 3 ? { text: `turun dari ${driving.name}`, fn: exitVehicle } : null;
  for (const v of vehicles) if (Math.hypot(p.x - v.x, p.z - v.z) < v.spec.len + 1.6) return { text: `naik ${v.name}`, fn: () => enterVehicle(v) };
  for (const c of town.civs) if (Math.hypot(p.x - c.s.pos.x, p.z - c.s.pos.z) < 2.4) return { text: `bercakap dengan ${c.name}`, fn: () => talkCiv(c) };
  if (s.squad.length) for (let i = 0; i < npcs.list.length; i++) {
    const n = npcs.list[i];
    if (n.root.visible && Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < 2.6) return { text: `bertegur dengan ${s.squad[i % s.squad.length].rank} ${s.squad[i % s.squad.length].name}`, fn: () => encounter(i) };
  }
  const near = (pl: Place, r = 5) => { const q = placePos(pl); return Math.hypot(p.x - q.x, p.z - q.z) < r; };
  for (const it of today()) {
    if (!it.act || s.done.includes(it.id)) continue;
    if (!near(it.place, it.place === 'padang' ? 14 : it.place === 'trek' ? 7 : 5)) continue;
    if (s.time < it.at - WINDOW_BEFORE) return { text: `${it.label} bermula ${fmtTime(it.at)}. Datang semula nanti (T = terus ke lokasi)`, fn: () => waitSkip() };
    if (s.time <= it.at + WINDOW_AFTER) return { text: `mula ${it.label}${s.time > it.at + LATE_AFTER ? ' (LEWAT)' : ''}`, fn: () => chooseAct(it) };
  }
  for (const it of today()) {
    if (!it.chore || s.done.includes(it.id) || !near(it.place, 14)) continue;
    if (s.time < it.at - WINDOW_BEFORE) return { text: `${it.label} bermula ${fmtTime(it.at)}`, fn: () => waitSkip() };
    if (s.time <= it.at + WINDOW_AFTER) return { text: `mula ${it.label}`, fn: () => chore(it) };
  }
  if (s.day % 7 === 0 && near('pintu', 6) && s.time >= 9 * 60 && s.time < 16 * 60) return { text: 'keluar kem (cuti Ahad)', fn: outing };
  for (const a of camp.assets) if (Math.hypot(p.x - a.x, p.z - a.z) < 3) return { text: `lihat ${a.name}`, fn: () => showAsset(a) };
  if (near('dewan')) {
    const meal = today().find(i => i.meal && !s.done.includes(i.id) && s.time >= i.at - 30 && s.time <= i.at + 60);
    return meal ? { text: `makan: ${meal.label}`, fn: () => eat(meal) } : { text: 'Dewan makan tutup sekarang', fn: () => toast('Waktu makan: 0700, 1230, 1900') };
  }
  if (near('kantin')) return { text: 'beli di Kedai Kantin', fn: openShop };
  for (const pp of rkat.people) if (pp.s.root.visible && Math.hypot(p.x - pp.s.pos.x, p.z - pp.s.pos.z) < 2.4) return { text: `bercakap dengan ${pp.name}`, fn: () => talkResident(pp) };
  const nearV = (q: Vector3, r: number) => Math.hypot(p.x - q.x, p.z - q.z) < r;
  if (nearV(RKAT.rumah, 3.2)) return { text: 'masuk rumah anda (RKAT)', fn: openHome };
  if (nearV(RKAT.kedai, 3.2)) return { text: 'beli di Kedai Runcit Kak Ton', fn: openKedai };
  if (nearV(RKAT.surau, 3.2)) return { text: 'masuk Surau An-Nur', fn: openSurau };
  // Friday prayers are at the mosque: a unit truck runs from the surau beside the barracks during the window
  {
    const jm = today().find(i => i.act === 'agama' && i.place === 'masjid' && !s.done.includes(i.id) && s.time >= i.at - WINDOW_BEFORE && s.time <= i.at + WINDOW_AFTER);
    if (jm && (near('surau', 6) || near('berek', 6))) return { text: 'naik trak unit ke Masjid (Solat Jumaat)', fn: () => { const q = placePos('masjid'); player.place(q.x + 2, q.z, -Math.PI / 2); s.time += 5; renderHud(); toast('Trak unit menghantar anggota ke Masjid Al-Hidayah. Tekan E di pintu masjid.'); } };
  }
  if (near('surau', 4) || near('masjid', 5)) return { text: near('surau', 4) ? 'masuk Surau Al-Ikhlas' : 'masuk Masjid Al-Hidayah', fn: openSurau };
  if (near('kompeni', 4)) return { text: 'masuk Pejabat Kompeni A (perintah harian)', fn: openKompeni };
  if (near('pejabat')) return { text: 'masuk Ibu Pejabat (misi, kerjaya, lembaga)', fn: openHQ };
  if (near('berek')) return { text: s.time >= 21 * 60 ? 'tidur (tamat hari)' : 'rehat sejam', fn: sleep };
  return null;
}

// ---------------------------------------------------------------- vehicles
function enterVehicle(v: Vehicle): void {
  const s = save!;
  if (v.spec.heavy && !s.courses.includes('lesen')) { toast(`${v.name} perlu Lesen Memandu Tentera. Mohon di Pejabat Kerjaya (Ibu Pejabat).`); sfx.bad(); return; }
  driving = v; lastVehicle = v; v.speed = 0;
  player.root.visible = false; player.speed = 0;
  camYaw = v.h; sfx.door(); sfx.engine(true);
  toast(touch ? 'Joystick: gas/brek & stereng. LARI = brek tangan.' : 'W/S gas & brek · A/D stereng · Space brek tangan · Q hon · E turun bila berhenti');
}
function exitVehicle(): void {
  const v = driving; if (!v) return;
  const h = v.h, off = v.spec.wid + 0.9;
  player.place(v.x - Math.cos(h) * off, v.z + Math.sin(h) * off, h);
  player.root.visible = true; driving = null; v.speed = 0;
  sfx.door(); sfx.drive(false, 0, false);
}
function parkHome(v: Vehicle): void {
  const a = camp.assets.find(x => x.mesh === v.mesh)!;
  v.mesh.position.set(a.home[0], 0, a.home[1]); v.mesh.rotation.y = 0; v.speed = 0; v.hits = 0; v.syncBox();
}

/** dialogue runner shared by missions, mess-style quizzes and street chats */
function runScript(title: string, intro: string, lines: Line[], done: (right: number, total: number, imej: number) => void): void {
  let i = 0, right = 0, imej = 0;
  const show = () => {
    const q = lines[i];
    openModal(`<small class="kicker">${title} · ${i + 1}/${lines.length}</small>${i === 0 && intro ? `<p class="fine">${intro}</p>` : ''}
      ${q.who ? `<p><b>${q.who}</b></p>` : ''}<h2>${q.q}</h2>
      <div class="opts">${q.a.map((t, k) => `<button data-k="${k}"><b>${'ABC'[k]}</b> ${t}</button>`).join('')}</div><p class="why" hidden></p><button class="go2 wide" id="scNext" hidden>Seterusnya</button><span data-lock></span>`, root => {
      root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => {
        const k = Number(b.dataset.k);
        root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((x, j) => { x.disabled = true; if (j === q.ok) x.classList.add('ok'); else if (j === k) x.classList.add('no'); });
        const good = k === q.ok;
        if (good) { right++; imej += q.imej ?? 0; sfx.ok(); } else { imej -= Math.ceil((q.imej ?? 2) / 2); sfx.bad(); }
        const why = root.querySelector('.why') as HTMLElement; why.hidden = false; why.textContent = (good ? 'Betul. ' : 'Kurang tepat. ') + q.why;
        const nx = root.querySelector('#scNext') as HTMLElement; nx.hidden = false;
        nx.onclick = () => { i++; if (i < lines.length) show(); else { closeModal(); done(right, lines.length, imej); } };
      });
    });
  };
  show();
}

function talkCiv(c: (typeof town.civs)[number]): void {
  const s = save!;
  if (talked.has(c.name)) { toast(`${c.name}: "Terima kasih, encik. Jumpa lagi!"`); return; }
  talked.add(c.name);
  const pool = CIV_TALK[c.kind];
  const q = { ...pool[Math.floor(Math.random() * pool.length)], who: c.name };
  c.s.targetHeading = Math.atan2(player.pos.x - c.s.pos.x, player.pos.z - c.s.pos.z);
  runScript(c.kind === 'polis' ? 'Polis' : 'Orang awam', '', [q], (r, _t, im) => {
    s.imej = Math.max(0, Math.min(100, s.imej + im)); writeSave(s);
    toast(r ? `Imej pasukan +${im}` : `Imej pasukan ${im}`);
  });
}

// ---------------------------------------------------------------- police and the gate
let policeCool = 0, mpCool = 0, gateCool = 0, overT = 0;
function policeStop(reason: string): void {
  const s = save!;
  if (driving) driving.speed = 0;
  sfx.whistle(); sfx.play('polis_lesen', 1, 1, 0.6, false);
  openModal(`<small class="kicker">Polis Trafik</small><h2>Anda ditahan polis</h2><p>${reason}</p><p><b>Konstabel:</b> "Lesen dan kad pengenalan, encik."</p>
    <div class="opts"><button data-o="0"><b>A</b> Serah dokumen, mengaku salah dan terima saman</button><button data-o="1"><b>B</b> Tunjuk kad tentera dan minta dilepaskan</button><button data-o="2"><b>C</b> Bertengkar dengan polis</button></div><span data-lock></span>`, root => {
    root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => {
      const o = Number(b.dataset.o);
      if (o === 0) { s.money = Math.max(0, s.money - 100); addStat(s, 'disiplin', -1); }
      if (o === 1) { s.money = Math.max(0, s.money - 150); addStat(s, 'disiplin', -4); s.imej = Math.max(0, s.imej - 5); }
      if (o === 2) { s.money = Math.max(0, s.money - 300); addStat(s, 'disiplin', -6); s.imej = Math.max(0, s.imej - 8); s.late++; }
      writeSave(s); renderHud();
      const msg = ['Saman RM100. Disiplin -1. Pegawai polis menghargai kerjasama anda.',
        'Saman RM150. Disiplin -4, imej -5. Anggota tentera tidak kebal undang-undang jalan raya. Kesalahan juga dilaporkan kepada unit.',
        'Saman RM300, laporan kepada Polis Tentera. Disiplin -6, imej -8, amaran +1.'][o];
      openModal(`<h2>${o === 0 ? 'Saman diterima' : 'Tindakan yang salah'}</h2><p>${msg}</p><button class="wide" data-close>Teruskan</button>`);
    });
  });
}
function missionNeedsOutside(): boolean {
  if (!mission) return false;
  return mission.m.steps.slice(mission.i).some(st => st.k === 'goto' && outsideCamp(st.x, st.z)) || mission.m.steps[mission.i]?.k === 'park' || mission.m.steps[mission.i]?.k === 'gate';
}
function maySleepOut(): boolean { const s = save!; return s.day % 7 === 0 && s.time >= 9 * 60 && s.time < 17 * 60 + 30; }

function updateDriving(dt: number): void {
  const s = save!, v = driving!;
  const mv = input.move();
  if (input.pressed('KeyQ')) sfx.horn();
  const counted = v.update(dt, mv.y, mv.x, input.down('Space') || input.run(), camp.colliders, camp.treeHit);
  if (counted) { sfx.bad(); toast(`Berlanggar! (${v.hits})`); }
  player.pos.set(v.x, 0, v.z); player.heading = v.h; player.speed = v.speed;
  enjinHidup = true; sfx.drive(true, Math.min(1, Math.abs(v.speed) / v.spec.max + Math.abs(mv.y) * 0.25), v.spec.heavy);
  // gate: military vehicles need a movement order (an active mission) to leave
  const auth = missionNeedsOutside();
  if (!auth && v.z > 113 && v.z < 125 && Math.abs(v.x) < 9) {
    v.mesh.position.z = 113; v.speed = 0; v.syncBox();
    if (gateCool <= 0) { gateCool = 20; addStat(s, 'disiplin', -1); renderHud(); sfx.whistle(); toast('Pengawal: "{Tuan}, mana Arahan Pergerakan Kenderaan? Kenderaan tentera tak boleh keluar tanpa tugasan." Disiplin -1'); }
  }
  // speed limits: Military Police inside the camp, traffic police outside
  const lim = speedLimit(v.x, v.z);
  overT = v.kmh > lim + 6 ? overT + dt : 0;
  if (overT > 2) {
    overT = 0;
    if (!outsideCamp(v.x, v.z)) { if (mpCool <= 0) { mpCool = 40; addStat(s, 'disiplin', -2); renderHud(); sfx.whistle(); toast(`Polis Tentera: "Had laju dalam kem ${lim} km/j!" Disiplin -2`); } }
    else if (policeCool <= 0 && (Math.abs(v.z - TOWN.roadblock.z) < 120 || v.z > 340)) { policeCool = 60; policeStop(`Anda dikesan memandu ${Math.round(v.kmh)} km/j di zon had laju ${lim} km/j.`); }
  }
  if (Math.abs(v.z - TOWN.roadblock.z) < 12 && v.kmh > 28 && policeCool <= 0 && !(mission && mission.m.id === 'sekatan')) { policeCool = 60; policeStop('Anda tidak memperlahankan kenderaan di sekatan jalan raya.'); }
}

// ---------------------------------------------------------------- missions
function currentStepText(): string {
  if (!mission) return '';
  const st = mission.m.steps[mission.i];
  return st ? st.text : '';
}
function stepTarget(): { x: number; z: number } | null {
  if (!mission) return null;
  const st = mission.m.steps[mission.i];
  if (!st) return null;
  if (st.k === 'goto') return { x: st.x, z: st.z };
  if (st.k === 'board') { const v = vehicles.find(v => st.want.includes(v.id)); return v ? { x: v.x, z: v.z } : null; }
  if (st.k === 'park') { const a = lastVehicle ? camp.assets.find(x => x.mesh === lastVehicle!.mesh) : null; return a ? { x: a.home[0], z: a.home[1] + 6 } : { x: -82, z: 104 }; }
  if (st.k === 'gate') return { x: 0, z: 112 };
  return null;
}
function startMission(m: Mission): void {
  sfx.talk(save?.gender === 'P' ? 'f_baik' : 'a_baik', 0.9);
  const s = save!;
  mission = { m, i: 0, right: 0, total: 0, imej: 0, talking: false };
  s.missionDay = s.day; writeSave(s);
  vehicles.forEach(v => v.hits = 0);
  closeModal(); sfx.ok();
  toast(`Tugasan: ${m.name}`);
}
function failMission(why: string): void {
  const s = save!, m = mission!.m;
  mission = null;
  addStat(s, 'disiplin', -2); s.imej = Math.max(0, s.imej - 2); writeSave(s); renderHud(); sfx.bad();
  if (driving) { driving.speed = 0; }
  openModal(`<small class="kicker">${m.name}</small><h2>Tugasan gagal</h2><p>${why}</p><p class="chg"><span class="dn">Disiplin -2</span> <span class="dn">Imej -2</span></p><button class="wide" data-close>Faham</button>`);
}
function completeMission(): void {
  const s = save!, mm = mission!, m = mm.m;
  mission = null;
  const chg: string[] = [];
  for (const [k, v] of Object.entries(m.reward.stats) as [Stat, number][]) { const r = addStat(s, k, v); if (r) chg.push(`<span class="up">${STATS.find(x => x[0] === k)![1]} +${r}</span>`); }
  const imej = m.reward.imej + mm.imej;
  s.imej = Math.max(0, Math.min(100, s.imej + imej));
  s.money += m.reward.money;
  if (m.reward.course && !s.courses.includes(m.reward.course)) s.courses.push(m.reward.course);
  s.log.push({ day: s.day, text: `Tugasan selesai: ${m.name}` });
  writeSave(s); renderHud(); sfx.cash();
  openModal(`<small class="kicker">${m.kind}</small><h2>Tugasan selesai: ${m.name}</h2>
    ${mm.total ? `<p>Keputusan di lapangan: ${mm.right}/${mm.total} tindakan betul.</p>` : ''}
    ${m.reward.course ? '<p class="medal">🪪 Lulus: <b>Lesen Memandu Tentera</b>. Kini boleh pandu lori dan kenderaan perisai.</p>' : ''}
    <p class="chg">${chg.join(' ')} <span class="${imej >= 0 ? 'up' : 'dn'}">Imej pasukan ${imej >= 0 ? '+' : ''}${imej}</span>${m.reward.money ? ` · Elaun tugasan +${rm(m.reward.money)}` : ''}</p>
    <button class="go2 wide" data-close>Siap, tuan!</button>`);
}
function updateMission(): void {
  const s = save!;
  if (!mission || modalOpen || mission.talking) return;
  const m = mission.m, st = m.steps[mission.i];
  if (s.time > 19 * 60 + 30) { failMission('Tamat masa tugasan (1930).'); return; }
  const v = driving ?? lastVehicle;
  if (m.maxHits !== undefined && v && v.hits > m.maxHits) { failMission(`Kenderaan berlanggar ${v.hits} kali. Kenderaan perlu dibaiki di bengkel.`); return; }
  if (m.maxKmh && driving && driving.kmh > m.maxKmh) { failMission(`Terlalu laju (${Math.round(driving.kmh)} km/j) semasa ujian.`); return; }
  if (!st) { completeMission(); return; }
  const p = driving ? { x: driving.x, z: driving.z } : player.pos;
  const next = () => { mission!.i++; sfx.beep(); if (mission!.m.steps[mission!.i]) toast(mission!.m.steps[mission!.i].text); };
  if (st.k === 'board' && driving && st.want.includes(driving.id)) next();
  else if (st.k === 'goto' && Math.hypot(p.x - st.x, p.z - st.z) < st.r) {
    if (st.drive && !driving) { if (gateCool <= 0) { gateCool = 6; toast('Bawa kenderaan ke sini.'); } }
    else next();
  } else if (st.k === 'talk') {
    if (driving && driving.kmh > 3) return;
    mission.talking = true;
    const sc = SCRIPTS[st.script];
    // at the police station the nearest officer salutes the soldier while the script runs
    const polis = st.script === 'balai' ? town.civs.filter(c => c.kind === 'polis').sort((a, b) => Math.hypot(a.s.pos.x - p.x, a.s.pos.z - p.z) - Math.hypot(b.s.pos.x - p.x, b.s.pos.z - p.z))[0] : undefined;
    if (polis) { polis.s.pose = 'hormat'; polis.s.targetHeading = Math.atan2(p.x - polis.s.pos.x, p.z - polis.s.pos.z); }
    runScript(sc.title, sc.intro, sc.lines, (r, t, im) => { if (polis) polis.s.pose = 'senang'; if (mission) { mission.right += r; mission.total += t; mission.imej += im; mission.talking = false; next(); } });
  } else if (st.k === 'park' && !driving && lastVehicle) {
    const a = camp.assets.find(x => x.mesh === lastVehicle!.mesh)!;
    if (Math.hypot(lastVehicle.x - a.home[0], lastVehicle.z - a.home[1]) < 18) { parkHome(lastVehicle); next(); }
  } else if (st.k === 'gate' && !outsideCamp(p.x, p.z) && p.z < 118) next();
}


// ---------------------------------------------------------------- quick finish (skip an activity you've done before)
const QUICK_STAT: Partial<Record<ActId, Stat>> = { larian: 'kecergasan', kawad: 'disiplin', menembak: 'menembak', navigasi: 'navigasi', kelas: 'kepimpinan', agama: 'disiplin', kawalan: 'disiplin', periksa: 'disiplin', panji: 'disiplin', halangan: 'kecergasan', rondaan: 'navigasi', latihan: 'disiplin' };
function chooseAct(it: SchedItem): void {
  const s = save!, st = it.act ? QUICK_STAT[it.act] : undefined;
  if (!it.act || !st) { startAct(it); return; }
  const est = Math.round(Math.min(72, 35 + s.stats[st] * 0.45));
  openModal(`<small class="kicker">${it.label}</small><h2>Main atau selesai pantas?</h2>
    <p>${s.best[it.act] !== undefined ? `Markah terbaik anda ${s.best[it.act]}%. ` : ''}<b>Selesai pantas</b> melangkau permainan: markah dikira dari statistik ${STATS.find(x => x[0] === st)![1]} anda (anggaran ~${est}%, maksimum 72%) dan kenaikan statistik kecil.</p>
    <div class="opts"><button id="qPlay"><b>▶ Main</b> markah penuh, ganjaran penuh</button><button id="qSkip"><b>⏩ Selesai pantas</b> jimat masa, markah sederhana</button></div>`, root => {
    (root.querySelector('#qPlay') as HTMLElement).onclick = () => { closeModal(); startAct(it); };
    (root.querySelector('#qSkip') as HTMLElement).onclick = () => { closeModal(); quickAct(it, st); };
  });
}
function quickAct(it: SchedItem, st: Stat): void {
  const s = save!;
  if (s.time > it.at + LATE_AFTER) { addStat(s, 'disiplin', -2); }
  actItem = it; actStartTime = s.time; act = null;
  const score = Math.max(25, Math.min(72, Math.round(35 + s.stats[st] * 0.45 + (Math.random() * 16 - 8))));
  finishAct({ score, title: score >= 60 ? 'Selesai dengan baik' : 'Selesai, boleh diperbaiki', lines: ['Aktiviti diselesaikan secara pantas (dikira dari statistik anda).'], stats: { [st]: score >= 60 ? 1 : 0 }, energy: it.act === 'larian' ? 14 : 8 });
}

// ---------------------------------------------------------------- random daily happenings
type LiveEvt = { e: DayEvent; x: number; z: number; r: number; left: number; text: string; arrive: () => void; miss: () => void };
let evt: LiveEvt | null = null;
function evReward(stats: Partial<Record<Stat, number>>, money = 0, imej = 0): string {
  const s = save!; const chg: string[] = [];
  for (const [k, v] of Object.entries(stats) as [Stat, number][]) { if (!v) continue; const r = addStat(s, k, v); if (r) chg.push(`<span class="${r > 0 ? 'up' : 'dn'}">${STATS.find(x => x[0] === k)![1]} ${r > 0 ? '+' : ''}${r}</span>`); }
  if (money) { s.money += money; chg.push(`<span class="${money > 0 ? 'up' : 'dn'}">${money > 0 ? '+' : '-'}${rm(Math.abs(money))}</span>`); }
  if (imej) { s.imej = Math.max(0, Math.min(100, s.imej + imej)); chg.push(`<span class="${imej > 0 ? 'up' : 'dn'}">Imej ${imej > 0 ? '+' : ''}${imej}</span>`); }
  writeSave(s); renderHud(); return chg.join(' ') || 'Tiada perubahan statistik';
}
function evResult(e: DayEvent, h: string, body: string, chg: string, good = true): void {
  const s = save!; e.done = true;
  s.log.push({ day: s.day, text: `${EV_INFO[e.kind].title}: ${h}` }); writeSave(s);
  if (good) sfx.ok(); else sfx.bad();
  openModal(`<small class="kicker">${EV_INFO[e.kind].icon} ${EV_INFO[e.kind].title}</small><h2>${h}</h2><p>${body}</p><p class="chg">${chg}</p><button class="go2 wide" data-close>Teruskan</button>`);
}
/** a short multiple-choice chain in one modal */
function quiz(kicker: string, qs: { q: string; opts: string[]; right: number; why: string }[], done: (right: number) => void): void {
  let i = 0, right = 0;
  const show = () => {
    const q = qs[i];
    openModal(`<small class="kicker">${kicker} · ${i + 1}/${qs.length}</small><h2>${q.q}</h2><div class="opts">${q.opts.map((o, k) => `<button data-o="${k}"><b>${'ABC'[k]}</b> ${o}</button>`).join('')}</div><p class="fine" id="qzW"></p>`, root => {
      root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => {
        const ok = Number(b.dataset.o) === q.right; if (ok) { right++; sfx.ok(); } else sfx.bad();
        root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(x => x.disabled = true);
        (root.querySelector('#qzW') as HTMLElement).innerHTML = `${ok ? '✔ Betul.' : '✘ Kurang tepat.'} ${q.why}`;
        setTimeout(() => { i++; if (i < qs.length) show(); else { closeModal(); done(right); } }, 1400);
      });
    });
  };
  show();
}
function tugOfWar(done: (win: boolean) => void): void {
  const s = save!, power = 1 + s.stats.kecergasan / 200 + (hasSquad(s) ? (squadMoral(s) - 50) / 300 : 0);
  openModal(`<small class="kicker">🪢 Sukan petang</small><h2>Tarik tali: Kompeni A lawan Kompeni B</h2>
    <p>Tekan <kbd>A</kbd> dan <kbd>D</kbd> <b>berselang-seli</b> secepat mungkin, atau ketik butang <b>TARIK</b> bertubi-tubi! Tarik reben merah ke garisan kiri.</p>
    <div class="tug"><div class="rope"><b class="ln l"></b><b class="ln r"></b><i id="tgK"></i></div><div class="tugl"><span>◀ Kompeni A (anda)</span><span id="tgT">15.0</span><span>Kompeni B ▶</span></div></div>
    <button class="go2 wide" id="tgB">TARIK!</button>`, root => {
    let p = 0, t = 15, last = '', run = true, prev = performance.now(), go = -1.2;
    const k = root.querySelector('#tgK') as HTMLElement, tt = root.querySelector('#tgT') as HTMLElement;
    const pull = (amt: number) => { if (go < 0 || !run) return; p += amt * power; sfx.stamp(); };
    const key = (e: KeyboardEvent) => { if (e.code !== 'KeyA' && e.code !== 'KeyD') return; e.preventDefault(); if (e.code !== last) { last = e.code; pull(0.034); } };
    window.addEventListener('keydown', key);
    (root.querySelector('#tgB') as HTMLElement).onpointerdown = e => { e.preventDefault(); pull(0.03); };
    sfx.say('Sedia'); sfx.whistle();
    const loop = (now: number) => {
      if (!run) return;
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      go += dt;
      if (go >= 0) {
        t -= dt;
        const ai = 0.13 + 0.07 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 4.3) + Math.min(0.06, s.day * 0.004);
        p -= ai * dt;
      } else tt.textContent = go > -0.6 ? 'TARIK!' : 'SEDIA…';
      p = Math.max(-1, Math.min(1, p));
      k.style.left = `${50 - p * 45}%`;
      if (go >= 0) tt.textContent = t.toFixed(1);
      if (p >= 1 || p <= -1 || t <= 0) { run = false; window.removeEventListener('keydown', key); sfx.whistle(true); setTimeout(() => { closeModal(); done(p > 0); }, 700); return; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}
function siren(): void { sfx.siren(); setTimeout(() => sfx.siren(), 1500); }
function fireEvent(e: DayEvent): void {
  const P = PLACES;
  const live = (x: number, z: number, r: number, left: number, text: string, arrive: () => void, miss: () => void) => { evt = { e, x, z, r, left, text, arrive, miss }; };
  const missPen = (h: string, st: Partial<Record<Stat, number>>) => () => evResult(e, h, 'Masa tamat sebelum anda sampai.', evReward(st), false);
  const brief = (body: string, btn = 'Baik, tuan!') => openModal(`<small class="kicker">${EV_INFO[e.kind].icon} Kejadian</small><h2>${EV_INFO[e.kind].title}</h2><p>${body}</p><button class="go2 wide" data-close>${btn}</button>`);
  switch (e.kind) {
    case 'kumpul':
      siren(); sfx.say('Stand to! Semua anggota berkumpul di padang!');
      live(P.padang.x, P.padang.z, 16, 60, 'Lari ke padang kawad sekarang!', () => evResult(e, 'Hadir tepat pada masanya!', 'Anda antara yang terawal berkumpul. Bintara Bertugas membuat kiraan kepala: semua lengkap. Latihan stand-to tamat.', evReward({ disiplin: 2, kecergasan: 1 })), missPen('Lewat berkumpul!', { disiplin: -3 }));
      brief('Siren berbunyi di seluruh kem. Ini latihan <b>stand-to</b> mengejut. Semua anggota mesti berkumpul di <b>padang kawad dalam 60 saat</b>. Lari!', 'LARI!');
      break;
    case 'hantar': {
      const t = HANTAR_TO[(e.arg ?? 0) % HANTAR_TO.length], q = P[t.place];
      live(q.x, q.z, 7, 100, `Hantar fail sulit ke ${t.name}`, () => evResult(e, 'Fail selamat diterima', `Fail diserahkan dan ditandatangani di ${t.name}. Pegawai Bertugas berpuas hati.`, evReward({ disiplin: 1, kepimpinan: 1 }, 10)), missPen('Fail lewat sampai', { disiplin: -2 }));
      brief(`Pegawai Bertugas memanggil anda: "Bawa <b>fail sulit</b> ini ke <b>${t.name}</b> dalam masa 100 saat. Jangan buka, jangan singgah!"`);
      break;
    }
    case 'cedera': {
      const sp = CEDERA_SPOTS[(e.arg ?? 0) % CEDERA_SPOTS.length];
      live(sp.x, sp.z, 6, 80, `Rakan cedera di ${sp.where}. Pergi bantu!`, () => {
        const qs = [...FIRST_AID].sort(() => Math.random() - 0.5).slice(0, 3);
        quiz('🩹 Bantuan kecemasan', qs, r => evResult(e, r >= 2 ? 'Nyawa rakan terselamat!' : 'Bantuan kurang tepat', r >= 2 ? `Tindakan pantas anda (${r}/3 betul) membantu. Medik tiba dan memuji anda.` : `Hanya ${r}/3 tindakan betul. Medik mengambil alih. Ulang kaji pertolongan cemas.`, evReward(r >= 2 ? { kepimpinan: 2, disiplin: 1 } : { kepimpinan: 0 }), r >= 2));
      }, missPen('Terlambat membantu', { kepimpinan: -1 }));
      brief(`Radio berbunyi: "Seorang anggota rebah di <b>${sp.where}</b>! Sesiapa yang berdekatan, beri bantuan!" Anda ada <b>80 saat</b>.`);
      break;
    }
    case 'ular':
      live(P.berek.x, P.berek.z, 5, 120, 'Ada ular dalam Berek A. Pergi uruskan!', () => {
        openModal(`<small class="kicker">🐍 Berek A</small><h2>Seekor ular sawa kecil di bawah katil!</h2><p>Rakan-rakan sudah keluar bilik. Semua memandang anda. Apa tindakan anda?</p><div class="opts">${ULAR_OPTS.map((o, i) => `<button data-o="${i}"><b>${'ABC'[i]}</b> ${o.t}</button>`).join('')}</div>`, root => {
          root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => { const o = ULAR_OPTS[Number(b.dataset.o)]; evResult(e, Number(b.dataset.o) === 0 ? 'Tindakan selamat' : 'Tindakan berisiko', o.msg, evReward(o.stats), Number(b.dataset.o) === 0); });
        });
      }, missPen('Ular hilang entah ke mana', { disiplin: -1 }));
      brief('Rakan sebilik menjerit: "<b>Ular! Ada ular dalam berek!</b>" Pergi ke Berek A dalam 120 saat.');
      break;
    case 'surat': {
      const v = (e.arg ?? Math.floor(Math.random() * 2)) % 2;
      const L = v === 0
        ? { h: 'Surat dari Mak', b: '"Assalamualaikum nak. Mak sihat. Adik kau perlukan <b>RM80</b> untuk yuran lawatan sekolah. Kalau ada lebih, tolonglah ya. Jaga diri baik-baik."', opts: [['Hantar RM80 kepada keluarga', { disiplin: 1 }, -80, 'Mak menelefon malam itu, gembira dan berdoa untuk anda. Semangat anda naik.'], ['Telefon Mak dan janji hantar hujung bulan', {}, 0, 'Mak faham. Suara Mak menenangkan hati anda.'], ['Simpan surat, fokus latihan dulu', {}, 0, 'Anda simpan surat itu dalam loker.']] }
        : { h: 'Surat dari sahabat kampung', b: '"Bro! Kampung kita banjir minggu lepas, tapi semua selamat. Orang kampung bangga ada anak kampung jadi askar. Bila balik nanti, ajar budak-budak sini kawad!"', opts: [['Balas surat dan cerita pengalaman di kem', { kepimpinan: 1 }, 0, 'Surat anda dibacakan di surau kampung. Ramai budak mula bercita-cita jadi askar.'], ['Derma RM30 untuk tabung mangsa banjir', { disiplin: 1 }, -30, 'Derma anda sampai ke tabung kampung. Imej pasukan naik.'], ['Baca dan simpan', {}, 0, 'Anda tersenyum membacanya.']] };
      e.done = true;
      openModal(`<small class="kicker">✉️ Surat</small><h2>${L.h}</h2><p>${L.b}</p><div class="opts">${L.opts.map((o, i) => `<button data-o="${i}"><b>${'ABC'[i]}</b> ${o[0]}</button>`).join('')}</div>`, root => {
        root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => {
          const o = L.opts[Number(b.dataset.o)] as [string, Partial<Record<Stat, number>>, number, string];
          if (o[2] < 0 && save!.money < -o[2]) { toast('Duit tak cukup.'); return; }
          save!.energy = Math.min(100, save!.energy + 10);
          evResult(e, L.h, o[3] + ' Tenaga +10.', evReward(o[1], o[2], v === 1 && Number(b.dataset.o) === 1 ? 3 : 0));
        });
      });
      break;
    }
    case 'sukan':
      live(P.padang.x, P.padang.z, 18, 150, 'Sukan petang: tarik tali di padang kawad', () => tugOfWar(win => evResult(e, win ? 'Kompeni A menang!' : 'Kompeni B menang', win ? 'Kompeni A bersorak! Anda dijulang rakan-rakan. Hadiah RM30 untuk setiap ahli pasukan.' : 'Nyaris! Kompeni B menang tipis. Pegawai Memerintah memuji semangat anda.', evReward(win ? { kecergasan: 1, kepimpinan: 1 } : { kecergasan: 1 }, win ? 30 : 0), win)), () => { e.done = true; toast('Anda terlepas sukan petang.'); });
      brief('Hari Rabu: <b>sukan petang</b>. Pertandingan tarik tali Kompeni A lawan Kompeni B di <b>padang kawad</b>. Datang dalam 150 saat!', 'Ke padang!');
      break;
    case 'kebakaran':
      siren(); sfx.say('Kebakaran! Kebakaran di dewan makan!');
      live(P.dewan.x, P.dewan.z, 8, 70, 'Bawa alat pemadam api ke dewan makan!', () => {
        quiz('🔥 Padam api', [...API_Q].sort(() => Math.random() - 0.5), r => evResult(e, r >= 2 ? 'Api berjaya dipadam!' : 'Api merebak sedikit', r >= 2 ? `Tindakan anda (${r}/3 betul) memadam api sebelum bomba tiba. Tukang masak selamat.` : `Hanya ${r}/3 betul. Bomba terpaksa mengambil alih. Ulang kaji latihan kebakaran.`, evReward(r >= 2 ? { disiplin: 2, kepimpinan: 2 } : { disiplin: 0 }, 0, r >= 2 ? 2 : 0), r >= 2));
      }, missPen('Terlambat ke tempat kejadian', { disiplin: -2 }));
      brief('Asap keluar dari dapur <b>dewan makan</b>! Ambil alat pemadam api dan sampai dalam <b>70 saat</b>.', 'LARI!');
      break;
    case 'derma':
      live(P.kompeni.x, P.kompeni.z, 7, 150, 'Kempen derma darah di Pejabat Kompeni', () => {
        openModal(`<small class="kicker">🩸 Derma darah</small><h2>Bas Pusat Darah sudah tiba</h2><p>Jururawat bertanya: "{Tuan} sihat hari ini? Tidur cukup dan sudah makan?"</p><div class="opts"><button data-o="0"><b>A</b> Ya, saya mahu derma darah</button><button data-o="1"><b>B</b> Saya kurang sihat, bantu urus barisan sahaja</button></div>`, root => {
          root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => {
            if (b.dataset.o === '0') { save!.energy = Math.max(0, save!.energy - 15); evResult(e, 'Terima kasih, wira!', 'Satu beg darah anda boleh menyelamatkan tiga nyawa. Anda dapat biskut, air milo dan sijil penghargaan. Tenaga -15.', evReward({ disiplin: 1, kepimpinan: 1 }, 0, 3)); }
            else evResult(e, 'Jujur dan membantu', 'Jururawat memuji kejujuran anda. Anda bantu susun barisan penderma.', evReward({ kepimpinan: 1 }, 0, 1));
          });
        });
      }, () => { e.done = true; toast('Kempen derma darah sudah tamat.'); });
      brief('Kempen <b>derma darah</b> bersama hospital daerah di <b>Pejabat Kompeni</b>. Datang dalam 150 saat jika mahu menyertai.', 'Saya datang!');
      break;
    case 'gotong':
      live(P.surau.x, P.surau.z, 9, 150, 'Gotong-royong di Surau Al-Ikhlas', () => {
        openModal(`<small class="kicker">🧹 Gotong-royong</small><h2>Pilih tugasan anda</h2><p>CSM membahagikan kerja. Apa yang anda pilih?</p><div class="opts"><button data-o="0"><b>A</b> Potong rumput dan tebas semak (berat)</button><button data-o="1"><b>B</b> Cuci longkang dan buang sampah</button><button data-o="2"><b>C</b> Ketuai satu seksyen dan agih alatan</button></div>`, root => {
          root.querySelectorAll<HTMLButtonElement>('[data-o]').forEach(b => b.onclick = () => {
            const o = Number(b.dataset.o);
            save!.energy = Math.max(0, save!.energy - (o === 0 ? 14 : 8));
            const st: Partial<Record<Stat, number>>[] = [{ kecergasan: 2, disiplin: 1 }, { disiplin: 2 }, { kepimpinan: 2, disiplin: 1 }];
            evResult(e, 'Kem bersih dan ceria!', ['Peluh menitik, tapi kawasan surau kemas. Rakan-rakan hulur air sirap.', 'Longkang bersih, nyamuk berkurang. Ustaz mengucapkan terima kasih.', 'Seksyen anda paling cepat siap. CSM mencatat nama anda.'][o] + ' Lepas itu, makan bubur lambuk bersama.', evReward(st[o], 0, 2));
          });
        });
      }, missPen('Ponteng gotong-royong', { disiplin: -2 }));
      brief('CSM: "Semua anggota, <b>gotong-royong perdana</b> di <b>Surau Al-Ikhlas</b>! Bawa cangkul dan penyapu, berkumpul dalam 150 saat."', 'Baik, {tuan}!');
      break;
    case 'banjir':
      siren(); sfx.say('Semua anggota bersedia untuk operasi bantuan banjir!');
      live(-82, 92, 14, 110, 'Naik trak 3 tan di Kawasan Aset', () => {
        quiz('🌊 Operasi banjir', [...BANJIR_Q].sort(() => Math.random() - 0.5), r => evResult(e, r >= 2 ? 'Penduduk diselamatkan!' : 'Operasi selesai', `${r}/3 keputusan tepat. Konvoi trak tentera memindahkan ${20 + r * 15} penduduk ke Pusat Pemindahan Sementara. Penduduk melambai dan berterima kasih.`, evReward(r >= 2 ? { kepimpinan: 3, kecergasan: 1 } : { kepimpinan: 1 }, 0, r * 2), r >= 2));
      }, missPen('Konvoi bertolak tanpa anda', { disiplin: -2 }));
      brief('Sungai di kampung berhampiran melimpah! Bilik Gerakan mengarahkan <b>Operasi Bantuan Banjir</b>. Berkumpul di <b>Kawasan Aset</b> dalam 110 saat dan naik trak 3 tan.', 'Siap, {tuan}!');
      break;
    case 'audit': {
      const kinds: AuditKind[] = ['kote', 'stor', 'akaun'], k = kinds[(e.arg ?? 0) % 3];
      live(P.kompeni.x, P.kompeni.z, 7, 120, `Pegawai Audit menunggu di Pejabat Kompeni`, () => openAudit(k, (r, t, m) => {
        const v = auditVerdict(k, r, t, m); evResult(e, v.h, v.body, evReward(v.stats), v.good);
      }), missPen('Tidak hadir semasa audit', { disiplin: -2 }));
      brief(`Pegawai Audit dari Markas tiba tanpa notis untuk <b>${AUDIT_ITEMS[k].title}</b>. Anda dilantik sebagai saksi. Hadir ke <b>Pejabat Kompeni</b> dalam 120 saat.`, 'Baik, {tuan}!');
      break;
    }
    case 'lawatan':
      rkat.visit.show();
      live(-82, 92, 14, 240, 'Sambut murid sekolah di Kawasan Aset', () => quiz('🏫 Soalan murid', [
        { q: '"Abang askar, kenapa kenderaan perisai ini ada rantai, bukan tayar?"', opts: ['Rantai sebar berat supaya boleh jalan di tanah lembut dan berlumpur', 'Saja nampak garang', 'Rahsia tentera! Pergi main jauh-jauh.'], right: 0, why: 'Terangkan dengan mesra dan ringkas.' },
        { q: '"Boleh saya pegang senapang abang?"', opts: ['Boleh, ambil lah', 'Tak boleh adik. Senjata hanya untuk anggota terlatih, tapi adik boleh tengok dari jauh', 'Jangan banyak tanya!'], right: 1, why: 'Keselamatan dahulu, tetap mesra.' },
        { q: '"Macam mana nak jadi askar macam abang?"', opts: ['Tak payah sekolah, terus masuk', 'Belajar rajin, jaga kesihatan, bersukan, dan mohon bila cukup umur', 'Askar ni susah, jangan'], right: 1, why: 'Jadi contoh yang baik kepada generasi muda.' },
      ], r => { evResult(e, r >= 2 ? 'Murid-murid gembira!' : 'Lawatan biasa sahaja', `${r}/3 jawapan terbaik. Cikgu mengucapkan terima kasih kepada pasukan. Murid-murid bergambar di depan kenderaan perisai sebelum menaiki bas.`, evReward({ kepimpinan: r >= 2 ? 1 : 0 }, 0, r * 2), r >= 2); setTimeout(() => rkat.visit.hide(), 40000); }), () => { e.done = true; rkat.visit.hide(); toast('Lawatan sekolah sudah tamat.'); });
      brief('Rombongan <b>lawatan sambil belajar</b> murid sekolah rendah tiba dengan bas. Anda diminta menyambut mereka di <b>Kawasan Aset</b> dan menjawab soalan.', 'Saya pergi!');
      break;
  }
}
function updateEvents(dt: number): void {
  const s = save!;
  if (modalOpen || mode !== 'free') return;
  if (evt) {
    if (driving) return;
    evt.left -= dt;
    const p = player.pos;
    if (Math.hypot(p.x - evt.x, p.z - evt.z) < evt.r) { const a = evt.arrive; evt = null; a(); }
    else if (evt.left <= 0) { const m = evt.miss; evt = null; m(); }
    return;
  }
  if (mission || cer || driving || s.time >= 22 * 60) return;
  const n = nextItem();
  if (n && n.act && n.at - s.time < 25 && s.time < n.at + WINDOW_AFTER) return; // don't clash with the timetable
  const e = s.events?.find(x => !x.done && s.time >= x.at);
  if (!e) return;
  if (s.time > e.at + 150) { e.done = true; writeSave(s); return; }
  fireEvent(e);
}

// ---------------------------------------------------------------- HQ: vision & mission, operations room, careers
function openHQ(): void {
  openModal(`<h2>IBU PEJABAT</h2><p class="fine">${unitOf(save!)} · Kem Latihan Bukit Gajah</p>
    <div class="shop">
      <button id="hqVisi"><b>Visi & Misi Pasukan</b><small>Visi, misi dan nilai teras</small></button>
      <button id="hqOps"><b>Bilik Gerakan</b><small>Tugasan: konvoi, bantuan banjir, sekatan bersama polis, hari kerjaya</small></button>
      <button id="hqCareer"><b>Pejabat Kerjaya</b><small>Kursus, lesen, pertukaran kor, posting</small></button>
      <button id="hqBoard"><b>Lembaga Kenaikan Pangkat</b><small>Hadap lembaga setiap hari</small></button>
      <button id="hqDir"><b>Direktori ATM</b><small>Struktur, 16 kor, pangkat dan istiadat dengan rujukan</small></button>
    </div><button class="wide" data-close>Keluar</button>`, root => {
    (root.querySelector('#hqVisi') as HTMLElement).onclick = openVisi;
    (root.querySelector('#hqOps') as HTMLElement).onclick = openOps;
    (root.querySelector('#hqCareer') as HTMLElement).onclick = openCareer;
    (root.querySelector('#hqBoard') as HTMLElement).onclick = openBoard;
    (root.querySelector('#hqDir') as HTMLElement).onclick = () => bukaDirektori();
  });
}
function openVisi(): void {
  openModal(`<div class="ph"><h4>VISI, MISI & NILAI TERAS</h4><div class="c">${unitOf(save!)}</div>
    <p><b>VISI</b><br>${VISI}</p><p><b>MISI</b><br>${MISI}</p><p><b>NILAI TERAS</b></p><ol>${NILAI.map(n => `<li>${n}</li>`).join('')}</ol>
    <p><b>MOTO</b><br>"Sedia Berkhidmat"</p></div><p class="fine">Pernyataan ini rekaan untuk unit dalam game, bukan pernyataan rasmi mana-mana pasukan.</p>
    <div class="btnrow"><button id="bBack">Kembali</button><button data-close>Tutup</button></div>`, r => { (r.querySelector('#bBack') as HTMLElement).onclick = openHQ; });
}
function openOps(): void {
  const s = save!;
  const busy = mission ? `<p class="medal">Tugasan aktif: <b>${mission.m.name}</b><br>${currentStepText()}</p>` : '';
  const done = s.missionDay === s.day && !mission;
  openModal(`<h2>BILIK GERAKAN</h2>${busy}<p class="fine">Satu tugasan sehari. Tamat sebelum 1930. Tugasan tidak mengecualikan jadual harian.</p>
    <div class="shop">${MISSIONS.map(m => {
      const why = m.ok(s) ?? (mission ? 'Selesaikan tugasan aktif dulu' : done ? 'Tugasan hari ini sudah diambil' : s.time > 18 * 60 ? 'Sudah lewat petang' : null);
      return `<button data-m="${m.id}" ${why ? 'disabled' : ''}><b>${m.name}</b><small>${m.kind} · ${m.brief}</small><em>${why ?? 'Terima tugasan'}</em></button>`;
    }).join('')}</div><div class="btnrow">${mission ? '<button id="bAbort">Batal tugasan</button>' : ''}<button id="bBack">Kembali</button><button data-close>Tutup</button></div>`, root => {
    root.querySelectorAll<HTMLButtonElement>('[data-m]').forEach(b => b.onclick = () => startMission(MISSIONS.find(m => m.id === b.dataset.m)!));
    (root.querySelector('#bBack') as HTMLElement).onclick = openHQ;
    const ab = root.querySelector('#bAbort') as HTMLElement | null;
    if (ab) ab.onclick = () => failMission('Tugasan dibatalkan.');
  });
}
function reqText(need: Partial<Record<Stat, number>>): string {
  return Object.entries(need).map(([k, v]) => `${STATS.find(x => x[0] === k)![1]} ${v}`).join(', ');
}
function meets(need: Partial<Record<Stat, number>>): boolean {
  const s = save!;
  return Object.entries(need).every(([k, v]) => s.stats[k as Stat] >= v!);
}
function openCareer(): void {
  const s = save!;
  const ladder = RANKS[s.path].map((r, i) => {
    const c = RANK_COURSE[s.path][i];
    return `<li${i === s.rank ? ' style="color:var(--yel)"' : ''}>${r.name}${c ? ` <small>(perlu ${COURSES.find(x => x.id === c)!.name})</small>` : ''}${i === s.rank ? ' ← anda' : ''}</li>`;
  }).join('');
  lepasiKursus(s);
  const courses = COURSES.filter(c => c.path === 'semua' || c.path === s.path).map(c => {
    const has = s.courses.includes(c.id);
    const practical = c.id === 'para' || c.id === 'komando';
    const why = has ? 'Lulus ✓' : s.rank < c.minRank ? `Perlu pangkat ${RANKS[s.path][c.minRank].name}` : !meets(c.need) ? `Perlu ${reqText(c.need)}` : c.id === 'komando' && !s.courses.includes('para') ? 'Perlu Sayap Payung Terjun dahulu' : mission ? 'Ada tugasan aktif' : practical && (s.time < 7 * 60 || s.time > 18 * 60) ? 'Sesi latihan 0700-1800' : null;
    const go = c.id === 'para' ? 'Mula terjunan' : c.id === 'komando' ? 'Mula pemilihan' : c.days ? 'Mohon (kursus 2 jam, terus lulus)' : 'Mula ujian';
    return `<button data-c="${c.id}" ${why ? 'disabled' : ''}><b>${c.name}</b><small>${c.desc} Membuka: ${c.unlock}.</small><em>${why ?? go}</em></button>`;
  }).join('');
  const korWait = s.korDay + 1 - s.day;
  const korTutup = (k: Kor) => k === s.kor ? 'Kor sekarang' : cabangOf(k) !== cabangOf(s.kor) ? 'Lain cabang: tidak boleh bertukar' : s.posting ? 'Sedang dalam posting' : korWait > 0 ? `Boleh mohon selepas ${korWait} hari lagi` : k === 'kptd' && s.stats.disiplin < 45 ? 'Perlu Disiplin 45' : k === 'kad' && !s.courses.includes('lesen') ? 'Perlu Lesen Memandu Tentera' : k === 'rad' && s.stats.menembak < 38 ? 'Perlu Menembak 38' : k === 'kagat' && s.agama !== 'islam' ? 'Perlu latar pengajian Islam' : null;
  const kors = cabangOf(s.kor) === 'darat' ? korPilih(s.kor, korTutup, 'Mohon pertukaran') : '<p class="fine">Pertukaran kor hanya untuk Tentera Darat.</p>';
  const pas = cabangOf(s.kor) !== 'darat' ? '' : `<h3>Penugasan khas</h3><div class="shop">${(Object.keys(PASUKAN) as Exclude<Pasukan, ''>[]).map(p => { const q = PASUKAN[p], why = s.pasukan === p ? 'Pasukan sekarang' : !s.courses.includes(q.need) ? `Perlu lulus ${COURSES.find(x => x.id === q.need)!.name}` : s.posting ? 'Sedang dalam posting' : null; return `<button data-u="${p}" ${why ? 'disabled' : ''}><b>${imgOf(formationCanvas(p, 64), 'kpatch')} ${q.name}</b><small>${q.desc}</small><em>${why ?? 'Mohon penugasan'}</em></button>`; }).join('')}${s.pasukan ? '<button data-u="tamat"><b>Kembali ke unit asal</b><small>Tamatkan penugasan khas.</small><em>Mohon</em></button>' : ''}</div>`;
  const rejWait = (s.rejDay ?? -99) + 1 - s.day;
  const rejs = REJIMEN[s.kor].map((r, i) => {
    const cur = (s.rejimen ?? 0) === i;
    const why = cur ? 'Unit sekarang' : s.posting ? 'Sedang dalam posting' : rejWait > 0 ? `Boleh mohon selepas ${rejWait} hari lagi` : s.rank < 1 ? 'Tamat latihan asas dahulu' : null;
    return `<button data-r="${i}" ${why ? 'disabled' : ''}><b>${r.name}</b><small>${r.desc}</small><em>${why ?? 'Mohon pertukaran rejimen'}</em></button>`;
  }).join('');
  const studs = STUDIES.map(st => {
    const has = (s.studies ?? []).includes(st.id);
    const why = has ? 'Lulus ✓' : s.rank < st.minRank[s.path] ? (st.minRank[s.path] > 50 ? 'Untuk pegawai kanan sahaja' : `Perlu pangkat ${RANKS[s.path][st.minRank[s.path]].name}`) : !meets(st.need) ? `Perlu ${reqText(st.need)}` : s.posting ? 'Sedang dalam posting' : mission ? 'Ada tugasan aktif' : null;
    return `<button data-s="${st.id}" ${why ? 'disabled' : ''}><b>${st.name}</b><small>${st.desc} ${st.days} hari, gaji tetap dibayar.</small><em>${why ?? 'Mohon cuti belajar'}</em></button>`;
  }).join('');
  const posts = POSTINGS.map(p => {
    const cur = s.posting?.id === p.id;
    const why = cur ? `Sedang berkhidmat (tamat Hari ${s.posting!.until})` : s.posting ? 'Sudah ada posting' : s.rank < p.minRank[s.path] ? `Perlu pangkat ${RANKS[s.path][p.minRank[s.path]].name}` : !meets(p.need) ? `Perlu ${reqText(p.need)}` : p.id === 'pbb' && s.imej < 55 ? 'Perlu imej pasukan 55' : null;
    return `<button data-p="${p.id}" ${why ? 'disabled' : ''}><b>${p.name}</b><small>${p.desc} ${p.days} hari · elaun ${rm(p.elaun)}/hari</small><em>${why ?? 'Mohon posting'}</em></button>`;
  }).join('');
  const jawatanBaru = JAWATAN_PILIH.filter(j => j.minRank[s.path] < 99).map(j => {
    const cur = s.jawatanPilih === j.id;
    const why = cur ? 'Jawatan sekarang' : s.posting ? 'Sedang dalam posting' : s.rank < j.minRank[s.path] ? `Perlu pangkat ${RANKS[s.path][Math.min(j.minRank[s.path], RANKS[s.path].length - 1)]?.name ?? 'lebih tinggi'}` : !meets(j.need) ? `Perlu ${reqText(j.need)}` : null;
    return `<button data-jw="${j.id}" ${why ? 'disabled' : ''}><b>${j.nama}</b><small>${j.desc} Tred: ${j.tred} · ${j.unit}.</small><em>${why ?? 'Mohon jawatan ini'}</em></button>`;
  }).join('');
  const jawatanSkrang = jawatanPilihan(s);
  openModal(`<h2>PEJABAT KERJAYA</h2>
    <h3>Laluan kerjaya: ${s.path === 'pegawai' ? 'Pegawai' : 'Lain-lain Pangkat'}</h3><ol class="fine">${ladder}</ol>
    ${s.path === 'llp' ? '<p class="fine">Lain-lain Pangkat yang cemerlang boleh ditauliahkan sebagai pegawai melalui Kursus Pegawai Kadet (Lans Koperal ke atas, kepimpinan 42 dan disiplin 45).</p>' : ''}
    <h3>Kursus & lesen</h3><div class="shop">${courses}</div>
    <h3>Pertukaran kor (sekarang: ${KOR[s.kor].name})</h3>${kors}${pas}
    <h3>Pertukaran rejimen / batalion (Kor ${KOR[s.kor].name})</h3><div class="shop">${rejs}</div>
    <h3>Sambung belajar</h3><div class="shop">${studs}</div>
    <h3>Jawatan, tred & unit</h3>
    <p class="fine">${jawatanSkrang ? `Sekarang: <b>${jawatanSkrang.nama}</b> · tred ${jawatanSkrang.tred} · ${jawatanSkrang.unit}. Skop: ${jawatanSkrang.skop.join(' ')}` : 'Belum memilih jawatan. Tugas harian mengikut pangkat anda.'} <i>(Tred dan unit rekaan, belum disahkan.)</i></p>
    <div class="shop">${jawatanBaru}</div>
    <h3>Posting</h3><div class="shop">${posts}</div>
    <div class="btnrow"><button id="bBack">Kembali</button><button data-close>Tutup</button></div>`, root => {
    (root.querySelector('#bBack') as HTMLElement).onclick = openHQ;
    root.querySelectorAll<HTMLButtonElement>('[data-c]').forEach(b => b.onclick = () => takeCourse(b.dataset.c!));
    root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k as Kor;
      s.kor = k; s.pasukan = ''; s.korDay = s.day; s.rejimen = 0; s.log.push({ day: s.day, text: `Bertukar ke ${KOR[k].name}` });
      s.done.push(...today().filter(i => i.at < s.time).map(i => i.id)); // the new unit's earlier items don't count against the player
      player.setBeret(beretOf(s)); npcs.setBeret(beretOf(s)); applyFormation();
      writeSave(s); renderHud(); sfx.stamp();
      openModal(`<h2>Pertukaran kor diluluskan</h2><p>Anda kini anggota <b>${unitOf(s)}</b>. Beret ${KOR[k].beretName} dikeluarkan oleh stor.</p><button class="wide" data-close>Terima kasih, tuan!</button>`);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-u]').forEach(b => b.onclick = () => {
      s.pasukan = b.dataset.u === 'tamat' ? '' : b.dataset.u as Pasukan; s.log.push({ day: s.day, text: s.pasukan ? `Penugasan khas: ${PASUKAN[s.pasukan].name}` : 'Tamat penugasan khas' });
      player.setBeret(beretOf(s)); npcs.setBeret(beretOf(s)); applyFormation(); writeSave(s); renderHud(); sfx.stamp();
      openModal(`<h2>${s.pasukan ? 'Penugasan diluluskan' : 'Kembali ke unit asal'}</h2><p>Anda kini berkhidmat di <b>${unitOf(s)}</b>. Kor anda kekal ${KOR[s.kor].name}.</p><button class="wide" data-close>Terima kasih, {tuan}!</button>`);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b => b.onclick = () => {
      s.rejimen = Number(b.dataset.r); s.rejDay = s.day; s.log.push({ day: s.day, text: `Bertukar ke ${unitOf(s)}` });
      writeSave(s); renderHud(); sfx.stamp();
      openModal(`<h2>Pertukaran rejimen diluluskan</h2><p>Anda kini berkhidmat di <b>${unitOf(s)}</b>. Lapor diri kepada Ketua Kompeni baharu esok pagi.</p><button class="wide" data-close>Terima kasih, tuan!</button>`);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => study(b.dataset.s!));
    root.querySelectorAll<HTMLButtonElement>('[data-jw]').forEach(b => b.onclick = () => {
      const j = JAWATAN_PILIH.find(x => x.id === b.dataset.jw)!;
      s.jawatanPilih = j.id; for (const [k, v] of Object.entries(j.gain)) addStat(s, k as Stat, v!);
      s.log.push({ day: s.day, text: `Dilantik ${j.nama} (${j.tred}, ${j.unit})` });
      writeSave(s); renderHud(); sfx.stamp();
      openModal(`<h2>Jawatan diluluskan</h2><p>Anda kini <b>${j.nama}</b> · tred ${j.tred} · ${j.unit}.</p><p class="fine"><b>Skop tugas:</b></p><ul>${j.skop.map(x => `<li>${x}</li>`).join('')}</ul><button class="wide" data-close>Terima kasih, tuan!</button>`);
    });
    root.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.onclick = () => {
      const p = POSTINGS.find(x => x.id === b.dataset.p)!;
      s.posting = { id: p.id, until: s.day + p.days }; s.log.push({ day: s.day, text: `Dipos ke ${p.name}` });
      writeSave(s); sfx.stamp();
      openModal(`<h2>Arahan posting</h2><p>Anda dipos ke <b>${p.name}</b> selama ${p.days} hari, hingga Hari ${s.posting.until}. Elaun ${rm(p.elaun)} sehari dibayar bersama gaji.</p>${p.id !== 'briged' ? '<p>Tugasan harian <b>Rondaan Kawasan Operasi</b> kini dibuka di Bilik Gerakan.</p>' : '<p>Kelas kepimpinan memberi markah kepimpinan tambahan semasa di markas.</p>'}<button class="wide" data-close>Terima arahan</button>`);
    });
  });
}
/** study leave: away for some days on full pay, back with stat gains and a qualification */
function study(id: string): void {
  const s = save!, st = STUDIES.find(x => x.id === id)!;
  const pay = rankOf(s).pay;
  for (let d = 0; d < st.days; d++) s.money += pay;
  const chg: string[] = [];
  for (const [k, v] of Object.entries(st.gain)) { addStat(s, k as Stat, v!); chg.push(`<span class="up">${STATS.find(x => x[0] === k)![1]} +${v}</span>`); }
  if (st.imej) { s.imej = Math.min(100, s.imej + st.imej); chg.push(`<span class="up">Imej +${st.imej}</span>`); }
  (s.studies ??= []).push(id);
  const from = s.day;
  s.day += st.days; s.time = 5 * 60 + 30; s.energy = 100; s.done = []; s.dayStats = {}; s.hormat = 0; s.solat = [];
  rollIssue(s); s.events = rollEvents(s.day); evt = null;
  s.log.push({ day: s.day, text: `Tamat ${st.name} (Hari ${from}–${s.day - 1})` });
  writeSave(s); renderHud(); sfx.bugle();
  player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2);
  openModal(`<small class="kicker">Cuti belajar · ${st.days} hari</small><h2>Tamat ${st.name}!</h2>
    <p>Anda belajar dari Hari ${from} hingga Hari ${s.day - 1} dan kembali ke unit dengan kelayakan baharu. Gaji ${st.days} hari (+${rm(pay * st.days)}) dibayar seperti biasa.</p>
    <p class="chg">${chg.join(' ')}</p><p class="fine">Kelayakan ini tercatat dalam Fail Peribadi.</p>
    <button class="go2 wide" data-close>Lapor diri: Hari ${s.day}, 0530</button>`);
}
function takeCourse(id: string): void {
  const s = save!, c = COURSES.find(x => x.id === id)!;
  if (id === 'lesen') { startMission(MISSIONS.find(m => m.id === 'ujian')!); return; }
  if (id === 'para' || id === 'komando') {
    s.courseDay = s.day;
    closeModal();
    startAct({ id: `kursus-${id}-${s.day}`, act: id, place: 'pejabat', at: s.time, dur: id === 'para' ? 120 : 240, label: c.name });
    return;
  }
  s.courses.push(id);
  addStat(s, 'kepimpinan', 3);
  s.time += 120; // a short course: two hours in the classroom
  let extra = '';
  if (id === 'tauliah') {
    s.path = 'pegawai'; s.rank = 1; s.late = 0; s.lastEval = s.day;
    s.log.push({ day: s.day, text: 'Ditauliahkan sebagai Leftenan Muda' });
    extra = '<p class="medal">⭐ Anda <b>ditauliahkan sebagai Leftenan Muda</b>. Kini anda seorang pegawai: anggota akan memberi hormat kepada anda.</p>';
    sfx.bugle(); updateTab();
  } else s.log.push({ day: s.day, text: `Lulus ${c.name}` });
  writeSave(s); renderHud(); sfx.cash();
  openModal(`<h2>Lulus ${c.name}</h2><p>Kursus ringkas 2 jam di bilik kuliah selesai. Masa sekarang ${fmtClock(s.time)}.</p>${extra}<p class="chg"><span class="up">Kepimpinan +3</span></p><button class="go2 wide" data-close>Kembali ke unit</button>`);
}

// ---------------------------------------------------------------- customs: salutes and flag ceremonies
type Enc = { greeted: boolean; close: boolean; cool: number };
const enc: Enc[] = OFFICERS.map(() => ({ greeted: false, close: false, cool: 0 }));
let saluteT = 0;
let salutePrompt: { i: number; text: string } | null = null;
function mustSalute(prank: number | null): boolean {
  const s = save!;
  if (prank === null) return false;
  if (s.path === 'pegawai') return prank > s.rank;
  return true;
}
function doSalute(): void {
  const s = save!;
  if (mode !== 'free' || saluteT > 0) return;
  player.pose = 'hormat'; player.speed = 0; saluteT = 1.1;
  const t = salutePrompt ? OFFICERS[salutePrompt.i] : null;
  if (!t) { toast('Tiada pegawai berdekatan.'); return; }
  const e = enc[salutePrompt!.i];
  if (t.prank === null) { toast(`${t.title} bukan pegawai bertauliah. Pegawai Waran tidak diberi tabik hormat, cukup berdiri tegak dan panggil "Tuan".`); e.greeted = true; return; }
  if (!mustSalute(t.prank)) { toast(`${t.title} sama pangkat atau lebih rendah. Pegawai rendah yang memberi hormat dulu.`); e.greeted = true; return; }
  if (e.greeted) return;
  e.greeted = true;
  const n = npcs.list[t.idx]; n.pose = 'hormat'; npcs.hold[t.idx] = 1.4;
  n.targetHeading = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
  if (s.hormat < 3) { s.hormat++; addStat(s, 'disiplin', 1); renderHud(); }
  sfx.stamp(); toast(`Hormat dibalas oleh ${t.title}.`);
  const am = s.time < 12 * 60, fo = !!t.female, me = s.gender === 'P';
  const clip = me ? (am ? (fo ? 'f_pagi_p' : 'f_pagi_t') : (fo ? 'f_petang_p' : 'f_petang_t'))
    : (am ? (fo ? 'm_pagi_p' : 'a_pagi') : (fo ? 'm_petang_p' : 'a_petang'));
  setTimeout(() => sfx.talk(clip, 0.9), 350);
}
// passing soldiers greet you, and the RSM checks your turnout once a day
let chatT = 8, beretDay = -1;
const CHAT: Record<string, string> = { a_salam: 'Assalamualaikum, bang.', a_salam_k: 'Assalamualaikum, kak.', a_makan: 'Jom, pergi makan.', a_penat: 'Penat gila latihan hari ni.' };
function updateChatter(dt: number): void {
  chatT -= dt; if (chatT > 0) return;
  const s = save!, h = s.time / 60;
  const near = (i: number, r: number) => { const n = npcs.list[i]; return !!n && n.root.visible && Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z) < r; };
  if (near(15, 4.5) && beretDay !== s.day && player.dress !== 'pt') {
    beretDay = s.day; chatT = 12; sfx.talk('r_beret', 1, true); toast('<b>Sarjan Mejar Rejimen:</b> "Betulkan beret kamu!" Pastikan lencana di atas mata kiri.'); return;
  }
  for (let i = 0; i < 10; i++) {
    if (!near(i, 3.6)) continue;
    const meal = (h >= 7 && h < 7.6) || (h >= 12.2 && h < 13.4) || (h >= 18.8 && h < 20);
    if (s.path === 'pegawai' && s.rank >= 6) {
      // seniors are addressed formally by their subordinates: no casual greetings, no invitations to lunch
      const sapaan = honify('{tuan}'), waktu = h < 12 ? 'pagi' : h < 18 ? 'petang' : 'malam';
      const ayat = meal ? `Makanan sudah tersedia, ${sapaan}.` : h >= 17 && Math.random() < 0.6 ? `${sapaan}, kami sedia menerima arahan.` : `Selamat ${waktu}, ${sapaan}.`;
      sfx.talk('a_salam', 0.75); toast(`<b>Anggota:</b> "${ayat}"`);
      chatT = 35 + Math.random() * 25; return;
    }
    if (s.squad.length && Math.random() < 0.6) { encounter(i); chatT = 45; return; }
    const k = meal ? 'a_makan' : h >= 17 && Math.random() < 0.6 ? 'a_penat' : save!.gender === 'P' ? 'a_salam_k' : 'a_salam';
    sfx.talk(k as 'a_salam', 0.75); toast(`<b>Rakan sepasukan:</b> "${CHAT[k]}"`);
    chatT = 35 + Math.random() * 25; return;
  }
  chatT = 1;
}
function updateSalutes(dt: number, on: boolean): void {
  const s = save!;
  salutePrompt = null;
  if (saluteT > 0) { saluteT -= dt; if (saluteT <= 0 && player.pose === 'hormat') player.pose = 'bebas'; }
  OFFICERS.forEach((o, i) => {
    const e = enc[i], n = npcs.list[o.idx];
    e.cool = Math.max(0, e.cool - dt);
    if (!on) { e.greeted = false; e.close = false; return; }
    const d = Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z);
    if (d < 7 && !e.greeted && (!salutePrompt || d < 4)) salutePrompt = { i, text: o.title };
    if (d < 3.5) e.close = true;
    if (d > 10) {
      if (e.close && !e.greeted && mustSalute(o.prank) && e.cool <= 0) {
        addStat(s, 'disiplin', -2); s.late += 0; renderHud(); sfx.bad();
        toast(`${o.title}: "Awak tak nampak saya ke?" Tidak beri hormat. Disiplin -2`);
        e.cool = 60;
      }
      e.greeted = false; e.close = false;
    }
  });
  // juniors salute a commissioned player
  if (s.path === 'pegawai' && s.rank > 0) {
    for (let i = 0; i < 6; i++) {
      const n = npcs.list[i];
      if (npcs.hold[i] > 0 || !n.root.visible) continue;
      if (Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z) < 3 && Math.random() < dt * 2) {
        n.pose = 'hormat'; npcs.hold[i] = 1.3; n.targetHeading = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
      }
    }
  }
}

// flag ceremonies: 0750 raise, 1830 lower. Stop and stand still until it ends.
const CEREMONY = [{ id: 'benderaPagi', at: 7 * 60 + 50, up: true, name: 'Upacara Menaikkan Bendera' }, { id: 'benderaPetang', at: 18 * 60 + 30, up: false, name: 'Upacara Menurunkan Bendera' }];
let cer: { c: (typeof CEREMONY)[number]; t: number; moved: boolean } | null = null;
const CER_LEN = 14;
function flagLevel(min: number): number {
  if (cer) { const k = Math.min(1, cer.t / CER_LEN); return cer.c.up ? k : 1 - k; }
  return min >= CEREMONY[0].at && min < CEREMONY[1].at ? 1 : 0;
}
function updateCeremony(dt: number): void {
  const s = save!, box = $('ceremony');
  if (!cer) {
    const c = CEREMONY.find(c => !s.done.includes(c.id) && s.time >= c.at && s.time < c.at + 20);
    if (c && mode === 'free') {
      cer = { c, t: 0, moved: false };
      s.done.push(c.id);
      sfx.bugle(); box.hidden = false;
    } else { box.hidden = true; return; }
  }
  cer.t += dt;
  if (Math.abs(player.speed) > 0.6 && cer.t > 2) {
    if (!cer.moved) { cer.moved = true; sfx.bad(); }
  }
  if (Math.abs(player.speed) < 0.3 && !driving) { player.pose = 'sedia'; player.targetHeading = Math.atan2(35 - player.pos.x, 76.5 - player.pos.z); player.turnToward(dt, 3); }
  box.innerHTML = `<b>🎺 ${cer.c.name}</b>Berhenti, berdiri tegak menghadap bendera. Jangan bergerak sehingga tamat.${cer.moved ? '<br><span style="color:#ff6b5e">Anda bergerak semasa upacara!</span>' : ''}<i><em style="width:${Math.min(100, cer.t / CER_LEN * 100)}%"></em></i>`;
  if (cer.t >= CER_LEN) {
    if (cer.moved) { addStat(s, 'disiplin', -3); toast('Bergerak semasa upacara bendera. Disiplin -3'); }
    else { addStat(s, 'disiplin', 1); toast('Upacara selesai. Disiplin +1'); sfx.ok(); }
    player.pose = 'bebas'; renderHud(); cer = null; box.hidden = true;
  }
}

// ---------------------------------------------------------------- input wiring
input.onWheel = d => { camDist = Math.max(2.4, Math.min(10, camDist + d * 0.6)); };
if (touch) {
  document.body.classList.add('touch');
  input.joystick($('joy'), $('knob'));
  input.hold($('tRun'), 'run');
  $('tAct').addEventListener('pointerdown', e => { e.preventDefault(); action?.fn(); });
}
$('prompt').addEventListener('click', () => action?.fn());
const menuBtn = $('bMenu'), menuList = $('menuList');
function setMenu(open: boolean): void { menuList.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); }
menuBtn.onclick = () => setMenu(menuList.hasAttribute('hidden'));
menuList.addEventListener('click', e => { const t = e.target as HTMLElement; if (t.closest('button') && !t.closest('#bQual,#bMute')) setMenu(false); });
document.addEventListener('pointerdown', e => { if (!menuList.hasAttribute('hidden') && !(e.target as HTMLElement).closest('#tr')) setMenu(false); });
// menu panels: say why when there is nothing to show yet, and never fail silently
const panel = (fn: () => void) => () => {
  if (!save || mode === 'menu') { toast('Daftar atau sambung permainan dahulu.'); return; }
  try { fn(); } catch (e) { console.error(e); toast('Maaf, panel ini gagal dibuka. Cuba muat semula halaman.'); }
};
$('bAnak').onclick = panel(openSquad);
$('bJadual').onclick = panel(openSchedule);
$('bFail').onclick = panel(openFile);
$('tSalute').addEventListener('pointerdown', e => { e.preventDefault(); if (save) doSalute(); });
$('bWait').onclick = () => save && mode === 'free' && waitSkip();
$('bHelp').onclick = () => openHelp();
$('bMute').onclick = () => { sfx.start(); sfx.setMuted(!sfx.muted); $('bMute').textContent = sfx.muted ? 'SENYAP' : 'BUNYI'; };
const qBtn = $('bQual');
const setQ = () => { qBtn.textContent = grafik.p.nama; };
qBtn.onclick = () => { const all = Object.keys(PRESET) as Mutu[]; setMutu(all[(all.indexOf(grafik.mutu) + 1) % all.length]); setQ(); toast(`Grafik: ${grafik.p.nama}`); };
setQ();
$('modal').addEventListener('click', e => { if (e.target === $('modal') && mode !== 'menu' && !modalBody.querySelector('[data-lock]')) closeModal(); });

// ---------------------------------------------------------------- resize
function resize(): void {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- loop
let last = performance.now(), clock = 0, enjinHidup = false; const arahKam = new Vector3(), bayangAsal = camp.sun.shadow.camera.right; let bayangKini = bayangAsal;
const markerPos = new Vector3();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now; clock += dt;
  const s = save;

  if (s) {
    // global keys
    if (!modalOpen) {
      if (input.pressed('KeyJ')) openSchedule();
      if (mode === 'free' && input.pressed('KeyT')) waitSkip();
      if (mode === 'free' && input.pressed('KeyE')) action?.fn();
      if (mode === 'free' && input.pressed('KeyH')) doSalute();
      if (input.pressed('KeyP')) openFile();
      if (input.pressed('KeyB')) openSquad();
      if (input.pressed('Tab')) setMenu(menuList.hasAttribute('hidden'));
    } else if (input.pressed('Escape') && mode !== 'menu') closeModal();
    if (input.pressed('Escape') && !modalOpen && mode !== 'menu') openHelp();
  }

  if (mode === 'free' && s && !modalOpen) {
    // time passes: 1 real second = 1 game minute
    s.time += dt;
    energyT += dt;
    if (energyT > 12) { energyT = 0; s.energy = Math.max(0, s.energy - 1); }
    // walk, camera-relative
    const mv = input.move();
    camYaw -= ((input.down('ArrowLeft') ? -1 : 0) + (input.down('ArrowRight') ? 1 : 0)) * dt * 2.2;
    camYaw -= input.dragX * 0.006;
    camPitch = Math.max(0.05, Math.min(1.1, camPitch + input.dragY * 0.004));
    const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
    // right of the camera's forward is -x when forward is +z
    const wx = fx * mv.y - fz * mv.x, wz = fz * mv.y + fx * mv.x;
    const maxSt = s.owned.includes('kasut') ? 125 : 100;
    const wantRun = input.run() && (mv.x || mv.y) && stamina > 2;
    stamina = Math.max(0, Math.min(maxSt, stamina + (wantRun ? -9 : 14) * dt));
    sfx.breath(driving ? 0 : wantRun ? 0.3 + (1 - stamina / maxSt) * 0.7 : Math.max(0, 0.7 - stamina / maxSt) * 1.2, wantRun ? 0.9 : 0.6, dt);
    policeCool -= dt; mpCool -= dt; gateCool -= dt;
    if (driving) updateDriving(dt);
    else if (saluteT > 0) player.move(dt, 0, 0, false, world); else player.move(dt, wx, wz, !!wantRun, world, s.energy < 20 ? 3.8 : 5.2);
    if (!driving && player.pos.z > 121.5 && Math.abs(player.pos.x) < 8 && !missionNeedsOutside() && !maySleepOut() && !outsideCamp(player.pos.x, player.pos.z - 4)) {
      player.pos.z = 118; player.speed = 0;
      if (gateCool <= 0) { gateCool = 8; sfx.whistle(); toast('Pengawal: "Keluar kem perlu kebenaran. Hari Ahad boleh keluar 0900-1730."'); }
    }
    updateMission();
    updateEvents(dt);
    if (cer && Math.abs(player.speed) < 0.3 && !(mv.x || mv.y)) { /* standing for the flag */ }
    updateCeremony(dt);
    if (!driving) player.sync(dt);
    // nearby soldiers' boots, quieter with distance
    npcs.list.forEach((n, i) => {
      if (n.root.visible === false || Math.abs(n.speed) < 0.4) return;
      const d = Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z); if (d > 16) return;
      if (n.stepped) sfx.step(n.speed > 3, surfaceAt(n.pos.x, n.pos.z), Math.max(0, 1 - d / 16) * 0.7);
    });
    if (!driving && player.stepped) sfx.step(player.speed > 3, surfaceAt(player.pos.x, player.pos.z), Math.abs(player.speed) < 0.5 ? 0.5 : 1);
    // schedule: missed activities and lights out
    for (const it of today()) {
      if (s.done.includes(it.id)) continue;
      if (it.act && s.time > it.at + WINDOW_AFTER) {
        s.done.push(it.id); if (it.pilihan) continue;
        addStat(s, 'disiplin', -6); s.late++; absent.push(it.label);
        toast(`Tidak hadir: ${it.label}! Disiplin -6, amaran +1`); sfx.bad(); renderHud();
      }
    }
    if (s.time >= 23 * 60) endDay(true);
  }

  if (mode === 'act' && act && s) {
    if (!act.ownsCamera && !modalOpen) {
      const mv = input.move();
      camYaw -= ((input.down('ArrowLeft') ? -1 : 0) + (input.down('ArrowRight') ? 1 : 0)) * dt * 2.2;
      camYaw -= input.dragX * 0.006;
      camPitch = Math.max(0.05, Math.min(1.1, camPitch + input.dragY * 0.004));
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      const wx = fx * mv.y - fz * mv.x, wz = fz * mv.y + fx * mv.x;
      const maxSt = s.owned.includes('kasut') ? 125 : 100;
      const wantRun = input.run() && (mv.x || mv.y) && stamina > 2;
      stamina = Math.max(0, Math.min(maxSt, stamina + (wantRun ? -9 : 14) * dt));
      sfx.breath(wantRun ? 0.3 + (1 - stamina / maxSt) * 0.7 : Math.max(0, 0.7 - stamina / maxSt) * 1.2, wantRun ? 0.9 : 0.6, dt);
      player.move(dt, wx, wz, !!wantRun, world, s.energy < 20 ? 3.8 : 5.2);
      player.sync(dt);
      if (player.stepped) sfx.step(player.speed > 3, surfaceAt(player.pos.x, player.pos.z));
    }
    if (!modalOpen) {
      const r = act.update(dt);
      if (r) finishAct(r);
    }
  }

  // environment
  const bbk = mode === 'act' && act instanceof Babak ? act : null, dn = bbk?.dunia;
  const hour = bbk ? bbk.jam : s ? (s.time / 60) % 24 : 7.5;
  dayInfo = camp.setTime(hour); camp.hemi.groundColor.setHex(dn?.pantul ?? 0x4a5a2a); if (dn) { camp.hemi.intensity *= dn.hemi; scene.environmentIntensity *= dn.env; }
  camp.cuaca.update(dt, clock, camera, dayInfo.day);
  const by = dn?.bayang ?? bayangAsal; if (by !== bayangKini) { bayangKini = by; const k = camp.sun.shadow.camera; k.left = k.bottom = -by; k.right = k.top = by; k.updateProjectionMatrix(); }
  bloom.strength = 0.16 + dayInfo.night * 0.3; gred.uniforms.uMalam.value = dayInfo.night;
  const inJungle = player.pos.x < -110;
  const fog = scene.fog as import('three').Fog;
  const kb = camp.cuaca.kabus, kl = bbk && bbk.t < 0.3 ? 1 : Math.min(1, dt * 2); fog.near += ((dn ? dn.kabus[0] : inJungle ? 14 : 260) * kb - fog.near) * kl;
  fog.far += ((dn ? dn.kabus[1] : inJungle ? 170 : 2100) * kb - fog.far) * kl;
  const officersOn = !!s && s.time > 7 * 60 && s.time < 18 * 60 + 20 && s.day % 7 !== 0;
  if (!bbk) {
  if (mode !== 'act' || (act?.id !== 'kawad' && act?.id !== 'larian')) npcs.update(dt, world, dayInfo.night > 0.6 && (s?.time ?? 0) > 21 * 60 + 30, officersOn);
  if (s && mode === 'free' && !modalOpen) { updateSalutes(dt, officersOn && !driving); if (!driving && !evt) updateChatter(dt); if (!driving && !evt) autoScene(); }
  town.update(dt, dayInfo.night, driving ? { x: driving.x, z: driving.z, r: driving.spec.len } : { x: player.pos.x, z: player.pos.z, r: 0.6 }, camera.position, basah.value, fog.far);
  if (s) town.warga.update(dt, clock, player.pos.x, player.pos.z, s.time, s.day % 7, camp.cuaca.hujan, '', mode === 'free' && player.pos.x < 300);
  rkat.update(dt, player.pos);
  town.trafik.root.visible = !(mode === 'act' && act?.id === 'kawalan');
  }
  if (mode !== 'act') { const open = !!driving && Math.abs(driving.x) < 10 && driving.z > 100 && driving.z < 135 && missionNeedsOutside(); camp.barrier.rotation.z += ((open ? -Math.PI / 2 * 0.95 : 0) - camp.barrier.rotation.z) * Math.min(1, dt * 3); }
  if (enjinHidup && (!driving || mode !== 'free')) { enjinHidup = false; sfx.enjin(null); }
  camp.flagRaise(flagLevel(s ? s.time : 9 * 60));
  camera.getWorldDirection(arahKam); sfx.kemas(dt, { x: camera.position.x, y: camera.position.y, z: camera.position.z, fx: arahKam.x, fz: arahKam.z, hujan: camp.cuaca.hujan, teduh: camp.cuaca.teduh, malam: dayInfo.night });

  // camera (free walk)
  if (mode === 'free' || mode === 'menu' || (mode === 'act' && act && !act.ownsCamera)) {
    const p = player.pos;
    if (mode === 'menu') { camYaw += dt * 0.05; camPitch = 0.25; }
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    if (driving && mode === 'free') { let d = driving.h - camYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(input.dragX) < 0.5) camYaw += d * Math.min(1, dt * 2.5); camPitch += (0.26 - camPitch) * Math.min(1, dt * 2); }
    const dist = mode === 'menu' ? 26 : driving ? driving.spec.cam : camDist;
    const tx = mode === 'menu' ? 35 : p.x, tz = mode === 'menu' ? 50 : p.z;
    let dd = dist;
    if (mode !== 'menu') {
      // pull the camera in front of walls between it and the player
      const steps = 24;
      for (let k = 1; k <= steps; k++) {
        const f = k / steps * dist;
        const qx = tx - Math.sin(camYaw) * cp * f, qz = tz - Math.cos(camYaw) * cp * f, qy = 1.6 + sp * f;
        let hit = false;
        for (const b of camp.colliders) if (b !== driving?.box && qy < 6 && qx > b.minX - 0.3 && qx < b.maxX + 0.3 && qz > b.minZ - 0.3 && qz < b.maxZ + 0.3 && (b.maxX - b.minX) > 1 && (b.maxZ - b.minZ) > 1) { hit = true; break; }
        if (hit) { dd = Math.max(1.2, f - dist / steps); break; }
      }
    }
    camPos.set(tx - Math.sin(camYaw) * cp * dd, (driving ? 2.6 : 1.6) + sp * dd, tz - Math.cos(camYaw) * cp * dd);
    camera.position.lerp(camPos, mode === 'menu' ? 1 : 1 - Math.exp(-dt * 12));
    camera.lookAt(tx, mode === 'menu' ? 3 : driving ? 2.2 : 1.45, tz);
  }

  // shadows follow the camera focus
  const focus = bbk ? bbk.saya.s.pos : mode === 'act' && act?.ownsCamera ? camera.position : player.pos;
  camp.sun.target.position.set(focus.x, 0, focus.z);
  camp.sun.position.add(camp.sun.target.position);
  camp.update(dt, clock, camera.position);

  // HUD
  if (s && mode !== 'menu') {
    $('hClock').textContent = `${dayName(s.day)}, Hari ${s.day} · ${fmtClock(s.time)}${s.posting ? ' · ' + (POSTINGS.find(p => p.id === s.posting!.id)?.name.split(',')[0] ?? '') : ''}`;
    const n = nextItem();
    const mt = mode === 'free' ? (evt ? { x: evt.x, z: evt.z } : stepTarget()) : null;
    camp.marker.visible = (!!n || !!mt) && mode === 'free';
    const spd = $('speedo');
    spd.hidden = !driving || mode !== 'free';
    if (driving) { const lim = speedLimit(driving.x, driving.z); spd.innerHTML = `<b style="color:${driving.kmh > lim + 3 ? '#ff5a4a' : '#fff'}">${Math.round(driving.kmh)}</b><small>km/j · had ${lim}</small><em>${driving.name}${mission?.m.maxHits !== undefined ? ` · langgar ${driving.hits}/${mission.m.maxHits}` : ''}</em>`; }
    const mEl = $('mission');
    mEl.hidden = !(mission || evt) || mode !== 'free';
    if (evt) mEl.innerHTML = `<small style="color:#ff6a5a">KEJADIAN · ${Math.ceil(evt.left)} s</small><b>${EV_INFO[evt.e.kind].icon} ${EV_INFO[evt.e.kind].title}</b><span>${evt.text}</span>`;
    else if (mission) mEl.innerHTML = `<small>TUGASAN</small><b>${mission.m.name}</b><span>${currentStepText()}</span>`;
    if (mt) {
      markerPos.set(mt.x, 0, mt.z); camp.marker.position.set(mt.x, 0, mt.z);
      const d = Math.round(Math.hypot(mt.x - player.pos.x, mt.z - player.pos.z));
      $('hNext').innerHTML = evt ? `<b style="color:#ff6a5a">${EV_INFO[evt.e.kind].icon} ${Math.ceil(evt.left)} s</b> ${evt.text} · ${d} m` : `<b>TUGASAN</b> ${currentStepText()} · ${d} m`;
      const a = Math.atan2(mt.x - player.pos.x, mt.z - player.pos.z) - camYaw;
      ($('hArrow') as HTMLElement).style.transform = `rotate(${-a}rad)`;
    } else if (n) {
      const q = placePos(n.place);
      markerPos.copy(q);
      camp.marker.position.set(q.x, 0, q.z);
      const d = Math.round(Math.hypot(q.x - player.pos.x, q.z - player.pos.z));
      const mins = Math.round(n.at - s.time);
      const tail = s.owned.includes('jam') ? (mins > 0 ? ` · dalam ${mins} min` : mins >= -WINDOW_AFTER ? ' · SEKARANG' : '') : '';
      $('hNext').innerHTML = `<b>${fmtTime(n.at)}</b> ${n.label} · ${PLACE_NAME[n.place]} · ${d} m${tail}`;
      const a = Math.atan2(q.x - player.pos.x, q.z - player.pos.z) - camYaw;
      ($('hArrow') as HTMLElement).style.transform = `rotate(${-a}rad)`;
    }
    action = mode === 'free' && !modalOpen ? findAction() : null;
    const pr = $('prompt');
    pr.hidden = !action;
    if (action) pr.innerHTML = touch ? `Ketik: ${action.text}` : `Tekan <kbd>E</kbd> untuk ${action.text}`;
    $('tAct').hidden = !action;
    const sp = mode === 'free' && !modalOpen ? salutePrompt : null;
    $('tSalute').hidden = !sp;
    if (sp) $('tSalute').textContent = touch ? 'HORMAT' : 'H · HORMAT';
    if (sp && !action) { pr.hidden = false; pr.innerHTML = touch ? `Pegawai: ${sp.text}` : `<kbd>H</kbd> beri hormat: ${sp.text}`; }
    renderBars();
    if (Math.floor(clock * 10) !== Math.floor((clock - dt) * 10)) { drawMini(n || mt ? markerPos : null); $('hMoney').textContent = rm(s.money); }
  }
  toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on');

  Soldier.eye.copy(camera.position);
  camp.langit.segar(renderer, scene, dt); lajuAuto(dt);
  if (grafik.p.bloom || grafik.p.ao) composer.render(dt); else renderer.render(scene, camera);
  input.endFrame();
}

// debug handle for tests
pasangHaptik();
(window as unknown as { askar: unknown }).askar = {
  scene, camera, camp, get player() { return player; }, get save() { return save; }, npcs, input, sfx,
  get mode() { return mode; }, get act() { return act; },
  startAct: (id: string) => { const it = today().find(i => i.act === id) ?? { id, act: id as ActId, place: 'padang', at: save!.time, dur: 30, label: id } as SchedItem; startAct(it); },
  openSquad, takeCourse,
  fireEvent: (k: string, arg = 0) => fireEvent({ kind: k as DayEvent['kind'], at: save!.time, arg }), get evt() { return evt; }, chooseAct: (id: string) => { const it = today().find(i => i.act === id); if (it) chooseAct(it); },
  today: () => today().map(i => ({ id: i.id, at: i.at, label: i.label, act: i.act ?? null, chore: !!i.chore })),
  setTime: (m: number) => { save!.time = m; }, closeModal, endDay, newGame: (n: string, p: Path, k: Kor = 'ramd', g: 'L' | 'P' = 'L') => { save = newSave(n, p, 1, k); save.gender = g; startGame(false); },
  setCam: (y: number, p: number, d: number) => { camYaw = y; camPitch = p; camDist = d; },
  vehicles, town, enterVehicle, exitVehicle, get driving() { return driving; }, get mission() { return mission; }, startMission: (id: string) => startMission(MISSIONS.find(m => m.id === id)!), openHQ, openCareer, openOps,
  doSalute, get salutePrompt() { return salutePrompt; }, get cer() { return cer; }, openSchedule, openFile,
  findAction: () => action?.text, Soldier, bukaDirektori, BABAK, babak: mainBabak, muatSet, H: () => H(save!), hos,
  /** run a scene to the end without a player; returns its result (used by the tests) */
  async ujiBabak(id: string, cabang = 0) { await muatSet(); if (modalOpen) closeModal(); mainBabak(id); const b = act as Babak; b.uji = b.auto = true; b.d.ujiCabang = cabang; let r: Result | null = null, n = 0; while (!r && n++ < 6000) r = b.update(0.05); if (!r) throw new Error(`babak ${id} tidak tamat (${(b as unknown as { i: number }).i})`); finishAct(r); closeModal(); return { score: r.score, n, lines: r.lines.length }; },
};

Object.assign(hos, {
  babak: mainBabak, sfx, modal: openModal, tutup: closeModal, toast, tulis: () => { if (save) { writeSave(save); renderHud(); } },
  bebas: () => mode !== 'free' ? 'Selesaikan aktiviti sekarang dahulu.' : driving ? 'Turun dari kenderaan dahulu.' : mission ? 'Selesaikan tugasan dahulu.' : null,
});
Object.defineProperty(hos, 'save', { get: () => save! });

$('loading').hidden = true;
showMenu();
requestAnimationFrame(frame);
// ---------------------------------------------------------------- autosave
// Saved locally on every change and every few seconds, mirrored to the player's private cloud store,
// and written at once whenever the page is hidden, closed or reloaded (mobile browsers skip beforeunload).
onSaveWrite((s, now) => cloudPush(s, now));
const autosave = (now = false) => {
  if (!save || mode === 'menu') return;
  if (mode === 'free' && !act && player.root.visible && player.pos.x < 300) save.pos = { x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), h: +player.heading.toFixed(3) };
  writeSave(save, now);
};
addEventListener('beforeunload', () => autosave(true));
addEventListener('pagehide', () => autosave(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') autosave(true); });
setInterval(() => autosave(), 5000);
void cloudInit(save).then(c => {
  if (!c) { if (save) cloudPush(save, true); return; }
  // a newer copy from the cloud (another device, or before an update): use it
  try { localStorage.setItem('askar_kem_v1', JSON.stringify(c)); } catch { /* ignore */ }
  if (mode === 'menu') { save = c; showMenu(); }
  else if (save && save.name === c.name && (c.savedAt ?? 0) > (save.savedAt ?? 0)) { /* keep playing; the local one is written next */ }
});
