import {
  ACESFilmicToneMapping, HalfFloatType, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildCamp, PLACES, RANGE } from './world/Camp';
import { Soldier, SKINS, type Dress } from './player/Soldier';
import { Npcs, OFFICERS } from './game/Npcs';
import { Input } from './game/Input';
import { Sfx } from './audio/Sfx';
import {
  ActId, Path, Place, RANKS, SHOP, STATS, Save, SchedItem, Stat, WINDOW_AFTER, WINDOW_BEFORE, LATE_AFTER, KOR, Kor, CHAIN,
  dayName, isFriday, addStat, clearSave, fmtClock, fmtTime, loadSave, newSave, nextRank, promoScore, rankOf, scheduleFor, writeSave,
} from './game/Career';
import type { Activity, Ctx, Result } from './game/Activity';
import { RunAct } from './game/acts/Run';
import { DrillAct } from './game/acts/Drill';
import { RangeAct } from './game/acts/Range';
import { NavAct } from './game/acts/Nav';
import { ClassAct } from './game/acts/Class';
import { GuardAct } from './game/acts/Guard';
import { PeriksaAct } from './game/acts/Periksa';
import { drawInsignia } from './ui/Insignia';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const rm = (n: number) => 'RM' + Math.round(n).toLocaleString('en-MY');

// ---------------------------------------------------------------- renderer
const canvas = $<HTMLCanvasElement>('gl');
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const input = new Input(canvas);
const touch = input.touch;
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = SRGBColorSpace;

const scene = new Scene();
const pmrem = new PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new PerspectiveCamera(58, 1, 0.1, 5000);
scene.add(camera);

let quality: 'hd' | 'lite' = 'hd';
try { if (localStorage.getItem('askar_q') === 'lite') quality = 'lite'; } catch { /* ignore */ }
const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, camera));
const gtao = touch ? null : new GTAOPass(scene, camera, 1, 1);
if (gtao) { gtao.blendIntensity = 0.8; composer.addPass(gtao); }
const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.35, 0.5, 0.9);
composer.addPass(bloom);
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126,0.7152,0.0722)); col = mix(vec3(l), col, 1.08);
      col = (col - 0.5) * 1.05 + 0.5; vec2 d = vUv - 0.5; col *= 1.0 - dot(d,d) * 1.0;
      gl_FragColor = vec4(col, c.a); }`,
}));

// ---------------------------------------------------------------- world
const camp = buildCamp(scene);
const sfx = new Sfx();
const npcs = new Npcs(scene);
let save: Save | null = loadSave();
let player = new Soldier(scene, SKINS[save?.skin ?? 1]);
player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2);
const world = { colliders: camp.colliders, treeHit: camp.treeHit };

// ---------------------------------------------------------------- UI helpers
const toastEl = $('toast');
let toastT = 0;
const toast = (m: string) => { toastEl.innerHTML = m; toastEl.classList.add('on'); toastT = 3; };
const modal = $('modal'), modalBody = $('modalBody');
let modalOpen = false;
const openModal = (html: string, wire?: (root: HTMLElement) => void) => {
  modalBody.innerHTML = html; modal.hidden = false; modalOpen = true;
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
let lastStep = 0;
let energyT = 0;

const ctx = (): Ctx => ({
  scene, camera, player, camp, sfx, input, save: save!, hud: hudAct, pad, toast, npcs: npcs.list,
});

const today = () => scheduleFor(save!.day);
const placePos = (p: Place) => PLACES[p];
const PLACE_NAME: Record<Place, string> = {
  trek: 'Trek larian', padang: 'Padang kawad', sasar: 'Lapang sasar', hutan: 'Pintu hutan', pejabat: 'Ibu pejabat',
  pintu: 'Pos kawalan', dewan: 'Dewan makan', berek: 'Berek A', kantin: 'Kedai kantin',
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
  $('hRank').textContent = `${rankOf(s).name} · ${s.path === 'pegawai' ? 'Pegawai' : 'Lain-lain Pangkat'}`;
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
function showMenu(): void {
  mode = 'menu';
  $('hud').hidden = true;
  const cont = loadSave();
  openModal(`
    <h1>ASKAR <em>HIDUP DI KEM</em></h1>
    <p>Kem Latihan Bukit Gajah. Pilih laluan kerjaya dan kor, ikut jadual harian dari subuh sampai lampu padam, dan naik pangkat ikut prestasi.</p>
    ${cont ? `<button class="go2 wide" id="mCont">Sambung: ${esc(cont.name)} · ${RANKS[cont.path][cont.rank].name} · Hari ${cont.day}</button>` : ''}
    <h3>Rekrut baru</h3>
    <label class="fld">Nama<input id="mName" maxlength="24" placeholder="contoh: Hafiz" value=""></label>
    <div class="paths">
      <button data-p="llp" aria-pressed="true"><b>Lain-lain Pangkat</b><small>Mula sebagai Rekrut. Kecergasan, disiplin dan menembak paling penting. Naik sampai Pegawai Waran II.</small></button>
      <button data-p="pegawai"><b>Pegawai</b><small>Mula sebagai Kadet Pegawai. Kepimpinan dan navigasi paling penting. Naik sampai Leftenan Kolonel.</small></button>
    </div>
    <h3>Kor</h3>
    <div class="kors">${(Object.keys(KOR) as Kor[]).map((k, i) => `<button data-k="${k}" aria-pressed="${i === 0}"><b><i style="background:#${KOR[k].beret.toString(16).padStart(6, '0')}"></i>${KOR[k].name}</b><small>${KOR[k].desc} Beret ${KOR[k].beretName}.</small></button>`).join('')}</div>
    <div class="skins">Warna kulit ${SKINS.map((c, i) => `<button data-s="${i}" style="background:#${c.toString(16).padStart(6, '0')}" aria-pressed="${i === 1}" aria-label="Warna kulit ${i + 1}"></button>`).join('')}</div>
    <button class="go2 wide" id="mNew">Daftar masuk kem</button>
    <p class="fine">Kem, unit dan nama dalam game ini rekaan. Bukan simulasi rasmi mana-mana pasukan tentera.</p>
  `, root => {
    let path: Path = 'llp', skin = 1, kor: Kor = 'infantri';
    root.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => { kor = b.dataset.k as Kor; root.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    root.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.onclick = () => { path = b.dataset.p as Path; root.querySelectorAll('[data-p]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    root.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = () => { skin = Number(b.dataset.s); root.querySelectorAll('[data-s]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    $('mNew').onclick = () => {
      const name = ($<HTMLInputElement>('mName').value.trim() || 'Ali').slice(0, 24);
      if (cont && !confirm('Mula baru akan padam simpanan lama. Teruskan?')) return;
      clearSave();
      save = newSave(name, path, skin, kor);
      startGame(true);
    };
    if (cont) $('mCont').onclick = () => { save = cont; startGame(false); };
  });
}

function startGame(fresh: boolean): void {
  sfx.start();
  closeModal();
  scene.remove(player.root);
  player = new Soldier(scene, SKINS[save!.skin], KOR[save!.kor].beret);
  player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2);
  npcs.setBeret(KOR[save!.kor].beret);
  updateTab();
  camYaw = Math.PI / 2;
  mode = 'free';
  $('hud').hidden = false;
  renderHud();
  writeSave(save!);
  if (fresh) {
    sfx.bugle();
    openModal(`<h2>Selamat datang, ${esc(rankOf(save!).name)} ${esc(save!.name)}!</h2>
      <p>No. tentera <b>${save!.noTentera}</b> · ${KOR[save!.kor].unit}. Hari pertama di kem. Ikut <b>jadual</b>: pergi ke tempat yang ditanda <b style="color:var(--yel)">tiang cahaya kuning</b> dan tekan <b>E</b> untuk mula aktiviti. Datang lewat atau ponteng = disiplin jatuh.</p>
      <ul class="tips"><li>Makan di Dewan Makan untuk tenaga. Tidur di Berek A selepas 2100.</li><li>Gaji harian masuk bila tidur. Beli kelengkapan di Kedai Kantin.</li><li>Hadap Lembaga Kenaikan Pangkat di Ibu Pejabat bila markah cukup.</li><li><b>Beri hormat (H)</b> kepada pegawai bila berselisih. Pegawai Waran tidak diberi tabik hormat.</li><li>Masa upacara bendera (0750 & 1830), <b>berhenti dan berdiri tegak</b>.</li><li>Baca <b>Perintah Harian</b> untuk jadual dan pakaian hari ini.</li></ul>
      <button class="go2 wide" data-close>Mula</button>`);
  } else toast(`Selamat kembali. Hari ${save!.day}, ${fmtClock(save!.time)}.`);
}

// ---------------------------------------------------------------- activities
function makeAct(id: ActId): Activity {
  const c = ctx();
  switch (id) {
    case 'larian': return new RunAct(c);
    case 'kawad': return new DrillAct(c);
    case 'menembak': return new RangeAct(c);
    case 'navigasi': return new NavAct(c);
    case 'kelas': return new ClassAct(c);
    case 'kawalan': return new GuardAct(c);
    case 'periksa': return new PeriksaAct(c);
  }
}

function startAct(it: SchedItem): void {
  if (!it.act) return;
  const s = save!;
  const late = s.time > it.at + LATE_AFTER;
  if (late) { addStat(s, 'disiplin', -2); toast(`Lewat ${Math.round(s.time - it.at)} minit! Disiplin -2`); }
  actItem = it; actStartTime = s.time;
  hudAct.innerHTML = ''; pad.innerHTML = '';
  document.body.classList.add('in-act');
  act = makeAct(it.act);
  const dress: Partial<Record<ActId, Dress>> = { larian: 'pt', navigasi: 'hutan', menembak: 'tempur' };
  player.setDress(dress[it.act] ?? 'celoreng');
  if (it.act === 'larian') npcs.list.slice(0, 5).forEach(n => n.setDress('pt'));
  mode = 'act';
  act.begin();
  document.body.classList.toggle('act-free', !act.ownsCamera);
}

function finishAct(r: Result): void {
  const s = save!, it = actItem!;
  act!.end();
  act = null; toastEl.classList.remove('on'); hudAct.innerHTML = ''; pad.innerHTML = '';
  document.body.classList.remove('in-act', 'act-free');
  npcs.reset();
  const changes: string[] = [];
  for (const [k, v] of Object.entries(r.stats) as [Stat, number][]) {
    if (!v) continue;
    const real = addStat(s, k, v);
    if (real) changes.push(`<span class="${real > 0 ? 'up' : 'dn'}">${STATS.find(x => x[0] === k)![1]} ${real > 0 ? '+' : ''}${real}</span>`);
  }
  s.energy = Math.max(0, s.energy - r.energy);
  s.time = Math.max(actStartTime, it.at) + it.dur;
  s.done.push(it.id);
  s.best[it.act!] = Math.max(s.best[it.act!] ?? 0, r.score);
  let medal = '';
  if (r.medal && !s.medals.includes(r.medal)) { s.medals.push(r.medal); medal = `<p class="medal">🎖 Pingat baru: <b>${r.medal}</b></p>`; sfx.cash(); }
  s.log.push({ day: s.day, text: `${it.label}: ${r.score}%` });
  writeSave(s);
  renderHud();
  // put the player back near where the activity happened
  const back: Record<ActId, [number, number, number]> = {
    larian: [PLACES.trek.x, PLACES.trek.z + 3, Math.PI], kawad: [31, 60, 0], menembak: [RANGE.x - 2.5, RANGE.line + 4, 0],
    navigasi: [PLACES.hutan.x + 3, PLACES.hutan.z, Math.PI / 2], kelas: [PLACES.pejabat.x, PLACES.pejabat.z - 2.5, Math.PI], kawalan: [3, 112, Math.PI],
    periksa: [PLACES.berek.x + 2.5, PLACES.berek.z, Math.PI / 2],
  };
  const [bx, bz, bh] = back[it.act!];
  player.place(bx, bz, bh); player.pose = 'bebas'; player.marching = false; player.rifle.visible = false; player.root.visible = true; player.setDress('celoreng'); updateTab();
  camYaw = bh; camera.fov = 58; camera.updateProjectionMatrix();
  mode = 'free';
  openModal(`<small class="kicker">${it.label}</small><h2>${r.title}</h2>
    <div class="score"><b>${r.score}</b><small>/100</small></div>
    <p>${r.lines.join('<br>')}</p>
    <p class="chg">${changes.join(' ') || 'Tiada perubahan statistik'}</p>${medal}
    <p class="fine">Tenaga -${r.energy} · masa sekarang ${fmtClock(s.time)}</p>
    <button class="go2 wide" data-close>Teruskan</button>`);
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

function chore(it: SchedItem): void {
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
  openModal(`<h2>FAIL PERIBADI</h2>
    <div class="kv"><span>Nama</span><b>${esc(s.name)}</b><span>No. tentera</span><b>${s.noTentera}</b><span>Pangkat</span><b>${rankOf(s).name}</b>
    <span>Laluan</span><b>${s.path === 'pegawai' ? 'Pegawai' : 'Lain-lain Pangkat'}</b><span>Kor</span><b>${KOR[s.kor].name}</b><span>Unit</span><b>${KOR[s.kor].unit}</b>
    <span>Hari berkhidmat</span><b>${s.day}</b><span>Gaji harian</span><b>${rm(rankOf(s).pay)}</b><span>Amaran</span><b>${s.late}</b>${best}</div>
    <p class="fine">Pingat: ${s.medals.length ? s.medals.join(', ') : 'belum ada'}</p>
    <h3>Rantaian pemerintahan</h3>
    <div class="kv">${CHAIN.map(c => `<span>${c.role}</span><b>${c.rank} ${c.name}</b>`).join('')}</div>
    <p class="fine">Nama dan unit rekaan.</p>
    <button class="wide" data-close>Tutup</button>`);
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
  const s = save!, nr = nextRank(s), score = promoScore(s);
  const wait = s.day - s.lastEval;
  const canTry = !!nr && wait >= 2;
  const rows = STATS.map(([k, n]) => `<span>${n}</span><b>${s.stats[k]}</b>`).join('');
  openModal(`<h2>LEMBAGA KENAIKAN PANGKAT</h2>
    <p>${esc(rankOf(s).name)} ${esc(s.name)} · Hari ${s.day}</p>
    <div class="kv">${rows}<span>Markah prestasi</span><b style="color:var(--yel)">${score}</b>${nr ? `<span>Perlu untuk ${nr.name}</span><b>${nr.need}</b>` : ''}<span>Amaran disiplin</span><b>${s.late}</b></div>
    <p class="fine">${!nr ? 'Anda sudah di pangkat tertinggi dalam game ini. Tahniah!' : wait < 2 ? `Lembaga hanya bersidang setiap 2 hari. Datang semula pada Hari ${s.lastEval + 2}.` : 'Markah dikira ikut pemberat laluan anda. Amaran 3 atau lebih = gagal.'}</p>
    <p class="fine">Pingat: ${s.medals.length ? s.medals.join(', ') : 'belum ada'}</p>
    <div class="btnrow">${canTry ? '<button class="go2" id="bTry">Hadap lembaga</button>' : ''}<button data-close>Tutup</button></div>`, root => {
    const b = root.querySelector('#bTry') as HTMLElement | null;
    if (b) b.onclick = () => {
      s.lastEval = s.day;
      if (score >= nr!.need && s.late < 3) {
        s.rank++; s.late = 0;
        s.log.push({ day: s.day, text: `Dinaikkan pangkat ke ${rankOf(s).name}` });
        writeSave(s); renderHud(); updateTab(); sfx.bugle();
        openModal(`<h2>Tahniah!</h2><canvas id="promoIns" width="120" height="120" class="bigins"></canvas><p>Anda dinaikkan pangkat ke <b>${rankOf(s).name}</b>. Gaji harian kini ${rm(rankOf(s).pay)}.</p><button class="go2 wide" data-close>Terima kasih, tuan!</button>`, r2 => drawInsignia(r2.querySelector('#promoIns') as HTMLCanvasElement, s.path, s.rank));
      } else {
        writeSave(s); sfx.bad();
        openModal(`<h2>Belum layak</h2><p>${s.late >= 3 ? 'Terlalu banyak amaran disiplin.' : `Markah ${score}, perlu ${nr!.need}.`} Teruskan berlatih dan cuba lagi 2 hari lagi.</p><button class="wide" data-close>Faham</button>`);
      }
    };
  });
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
  const missed = today().filter(i => i.act && !s.done.includes(i.id));
  missed.forEach(() => { addStat(s, 'disiplin', -6); s.late++; });
  const absentAll = [...absent, ...missed.map(m => m.label)]; absent = [];
  if (forced) addStat(s, 'disiplin', -5);
  const pay = rankOf(s).pay;
  s.money += pay;
  const chg = Object.entries(s.dayStats).filter(([, v]) => v).map(([k, v]) => `<span class="${v! > 0 ? 'up' : 'dn'}">${STATS.find(x => x[0] === k)![1]} ${v! > 0 ? '+' : ''}${v}</span>`).join(' ');
  const day = s.day;
  s.day++; s.time = 5 * 60 + 30; s.energy = 100; s.done = []; s.dayStats = {}; s.hormat = 0;
  writeSave(s); renderHud();
  player.place(PLACES.spawn.x, PLACES.spawn.z, Math.PI / 2); camYaw = Math.PI / 2;
  openModal(`<small class="kicker">Laporan Hari ${day}</small><h2>${forced ? 'Lewat tidur!' : 'Lampu padam. Selamat malam.'}</h2>
    <p>${forced ? 'Anda tak masuk berek sebelum 2300. Disiplin -5.<br>' : ''}${absentAll.length ? `Tidak hadir: ${absentAll.join(', ')} (disiplin -6 setiap satu)<br>` : 'Semua aktiviti dihadiri. Bagus!<br>'}</p>
    <p class="chg">${chg || 'Tiada perubahan statistik hari ini'}</p>
    <p>Gaji harian masuk: <b>+${rm(pay)}</b> · Duit: ${rm(s.money)}</p>
    <button class="go2 wide" data-close>Bangun: Hari ${s.day}, 0530</button>`, () => { sfx.bugle(); });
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
    <div class="c">${KOR[s.kor].unit} · Kem Latihan Bukit Gajah<br>No. Siri: PH/${String(d).padStart(3, '0')} · ${dayName(d)}, Hari ${d}</div>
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
    <span><b>E</b> aksi / mula aktiviti</span><span><b>H</b> beri hormat</span><span><b>J</b> Perintah Harian</span><span><b>P</b> Fail Peribadi</span><span><b>T</b> tunggu ke aktiviti seterusnya</span><span><b>Esc</b> tutup</span></div>
    <p><b>Larian:</b> tahan W untuk jog, Shift pecut. Jaga nafas. <b>Kawad:</b> tekan kekunci bila perkataan kuning keluar. <b>Menembak:</b> gerak tetikus untuk bidik, Shift untuk bidik dan tahan nafas, klik untuk tembak. <b>Navigasi:</b> ikut bearing di kompas, M untuk peta. <b>Kawalan:</b> semak pas, E benarkan, Q tahan.</p>
    <p><b>Adat:</b> beri hormat kepada pegawai (Leftenan ke atas) bila berselisih dalam jarak 7 m. Pegawai Waran dan bintara tidak diberi tabik hormat. Masa upacara bendera 0750 dan 1830, berhenti dan berdiri tegak. Malam Jumaat ada Malam Mess. Sabtu ada pemeriksaan berek. Ahad cuti: boleh keluar kem di pos kawalan.</p>
    <div class="btnrow"><button data-close class="go2">Faham</button><button id="hMenu">Menu utama</button></div>`, root => {
    (root.querySelector('#hMenu') as HTMLElement).onclick = () => { if (act) { act.end(); act = null; hudAct.innerHTML = ''; pad.innerHTML = ''; document.body.classList.remove('in-act', 'act-free'); npcs.reset(); } showMenu(); };
  });
}

function waitSkip(): void {
  const s = save!, n = nextItem();
  if (!n) { toast('Tiada lagi aktiviti. Tidur di berek.'); return; }
  const target = n.at - 10;
  if (s.time >= target) { toast('Aktiviti sudah dekat. Pergi sekarang!'); return; }
  s.energy = Math.min(100, s.energy + Math.floor((target - s.time) / 60) * 3);
  s.time = target; writeSave(s); renderHud();
  toast(`Masa dilangkau ke ${fmtClock(s.time)}`);
}

// ---------------------------------------------------------------- context action
type Action = { text: string; fn: () => void } | null;
let action: Action = null;
function findAction(): Action {
  const s = save!, p = player.pos;
  const near = (pl: Place, r = 5) => { const q = placePos(pl); return Math.hypot(p.x - q.x, p.z - q.z) < r; };
  for (const it of today()) {
    if (!it.act || s.done.includes(it.id)) continue;
    if (!near(it.place, it.place === 'padang' ? 14 : it.place === 'trek' ? 7 : 5)) continue;
    if (s.time < it.at - WINDOW_BEFORE) return { text: `${it.label} bermula ${fmtTime(it.at)}. Datang semula nanti (T = tunggu)`, fn: () => waitSkip() };
    if (s.time <= it.at + WINDOW_AFTER) return { text: `mula ${it.label}${s.time > it.at + LATE_AFTER ? ' (LEWAT)' : ''}`, fn: () => startAct(it) };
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
  if (near('pejabat')) return { text: 'Lembaga Kenaikan Pangkat', fn: openBoard };
  if (near('berek')) return { text: s.time >= 21 * 60 ? 'tidur (tamat hari)' : 'rehat sejam', fn: sleep };
  return null;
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
  if (Math.abs(player.speed) < 0.3) { player.pose = 'sedia'; player.targetHeading = Math.atan2(35 - player.pos.x, 76.5 - player.pos.z); player.turnToward(dt, 3); }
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
$('bJadual').onclick = () => save && openSchedule();
$('bFail').onclick = () => save && openFile();
$('tSalute').addEventListener('pointerdown', e => { e.preventDefault(); if (save) doSalute(); });
$('bWait').onclick = () => save && mode === 'free' && waitSkip();
$('bHelp').onclick = () => openHelp();
$('bMute').onclick = () => { sfx.start(); sfx.setMuted(!sfx.muted); $('bMute').textContent = sfx.muted ? 'SENYAP' : 'BUNYI'; };
const qBtn = $('bQual');
const setQ = () => { qBtn.textContent = quality === 'hd' ? 'HD' : 'LITE'; try { localStorage.setItem('askar_q', quality); } catch { /* ignore */ } };
qBtn.onclick = () => { quality = quality === 'hd' ? 'lite' : 'hd'; setQ(); toast(quality === 'hd' ? 'Grafik: HD' : 'Grafik: LITE (lebih laju)'); };
setQ();
$('modal').addEventListener('click', e => { if (e.target === $('modal') && mode !== 'menu' && !modalBody.querySelector('[data-lock]')) closeModal(); });

// ---------------------------------------------------------------- resize
function resize(): void {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- loop
let last = performance.now(), clock = 0;
const markerPos = new Vector3();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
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
    if (saluteT > 0) player.move(dt, 0, 0, false, world); else player.move(dt, wx, wz, !!wantRun, world, s.energy < 20 ? 3.8 : 5.2);
    if (cer && Math.abs(player.speed) < 0.3 && !(mv.x || mv.y)) { /* standing for the flag */ }
    updateCeremony(dt);
    player.sync(dt);
    if (Math.abs(player.speed) > 0.5) { lastStep += dt * Math.abs(player.speed); if (lastStep > 1.5) { lastStep = 0; sfx.step(player.speed > 3); } }
    // schedule: missed activities and lights out
    for (const it of today()) {
      if (s.done.includes(it.id)) continue;
      if (it.act && s.time > it.at + WINDOW_AFTER) {
        s.done.push(it.id); addStat(s, 'disiplin', -6); s.late++; absent.push(it.label);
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
      player.move(dt, wx, wz, !!wantRun, world, s.energy < 20 ? 3.8 : 5.2);
      player.sync(dt);
      if (Math.abs(player.speed) > 0.5) { lastStep += dt * Math.abs(player.speed); if (lastStep > 1.5) { lastStep = 0; sfx.step(player.speed > 3); } }
    }
    if (!modalOpen) {
      const r = act.update(dt);
      if (r) finishAct(r);
    }
  }

  // environment
  const hour = s ? (s.time / 60) % 24 : 7.5;
  dayInfo = camp.setTime(hour);
  scene.environmentIntensity = 0.12 + dayInfo.day * 0.28;
  bloom.strength = 0.3 + dayInfo.night * 0.25;
  const inJungle = player.pos.x < -110;
  const fog = scene.fog as import('three').Fog;
  fog.near += ((inJungle ? 18 : 120) - fog.near) * Math.min(1, dt * 2);
  fog.far += ((inJungle ? 120 : 700) - fog.far) * Math.min(1, dt * 2);
  const officersOn = !!s && s.time > 7 * 60 && s.time < 18 * 60 + 20 && s.day % 7 !== 0;
  if (mode !== 'act' || (act?.id !== 'kawad' && act?.id !== 'larian')) npcs.update(dt, world, dayInfo.night > 0.6 && (s?.time ?? 0) > 21 * 60 + 30, officersOn);
  if (s && mode === 'free' && !modalOpen) updateSalutes(dt, officersOn);
  camp.flagRaise(flagLevel(s ? s.time : 9 * 60));
  sfx.ambient(dt, dayInfo.night, inJungle);

  // camera (free walk)
  if (mode === 'free' || mode === 'menu' || (mode === 'act' && act && !act.ownsCamera)) {
    const p = player.pos;
    if (mode === 'menu') { camYaw += dt * 0.05; camPitch = 0.25; }
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    const dist = mode === 'menu' ? 26 : camDist;
    const tx = mode === 'menu' ? 35 : p.x, tz = mode === 'menu' ? 50 : p.z;
    let dd = dist;
    if (mode !== 'menu') {
      // pull the camera in front of walls between it and the player
      const steps = 24;
      for (let k = 1; k <= steps; k++) {
        const f = k / steps * dist;
        const qx = tx - Math.sin(camYaw) * cp * f, qz = tz - Math.cos(camYaw) * cp * f, qy = 1.6 + sp * f;
        let hit = false;
        for (const b of camp.colliders) if (qy < 6 && qx > b.minX - 0.3 && qx < b.maxX + 0.3 && qz > b.minZ - 0.3 && qz < b.maxZ + 0.3 && (b.maxX - b.minX) > 1 && (b.maxZ - b.minZ) > 1) { hit = true; break; }
        if (hit) { dd = Math.max(1.2, f - dist / steps); break; }
      }
    }
    camPos.set(tx - Math.sin(camYaw) * cp * dd, 1.6 + sp * dd, tz - Math.cos(camYaw) * cp * dd);
    camera.position.lerp(camPos, mode === 'menu' ? 1 : 1 - Math.exp(-dt * 12));
    camera.lookAt(tx, mode === 'menu' ? 3 : 1.45, tz);
  }

  // shadows follow the camera focus
  const focus = mode === 'act' && act?.ownsCamera ? camera.position : player.pos;
  camp.sun.target.position.set(focus.x, 0, focus.z);
  camp.sun.position.add(camp.sun.target.position);
  camp.update(dt, clock, camera.position);

  // HUD
  if (s && mode !== 'menu') {
    $('hClock').textContent = `Hari ${s.day} · ${fmtClock(s.time)}`;
    const n = nextItem();
    camp.marker.visible = !!n && mode === 'free';
    if (n) {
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
    if (Math.floor(clock * 10) !== Math.floor((clock - dt) * 10)) { drawMini(n ? markerPos : null); $('hMoney').textContent = rm(s.money); }
  }
  toastT -= dt; if (toastT <= 0) toastEl.classList.remove('on');

  if (quality === 'hd') composer.render(dt); else renderer.render(scene, camera);
  input.endFrame();
}

// debug handle for tests
(window as unknown as { askar: unknown }).askar = {
  scene, camera, camp, get player() { return player; }, get save() { return save; }, npcs, input, sfx,
  get mode() { return mode; }, get act() { return act; },
  startAct: (id: string) => { const it = today().find(i => i.act === id) ?? { id, act: id as ActId, place: 'padang', at: save!.time, dur: 30, label: id } as SchedItem; startAct(it); },
  setTime: (m: number) => { save!.time = m; }, closeModal, newGame: (n: string, p: Path, k: Kor = 'infantri') => { save = newSave(n, p, 1, k); startGame(false); },
  setCam: (y: number, p: number, d: number) => { camYaw = y; camPitch = p; camDist = d; },
  doSalute, get salutePrompt() { return salutePrompt; }, get cer() { return cer; }, openSchedule, openFile,
  findAction: () => action?.text,
};

$('loading').hidden = true;
showMenu();
requestAnimationFrame(frame);
addEventListener('beforeunload', () => { if (save) writeSave(save); });
setInterval(() => { if (save && mode !== 'menu') writeSave(save); }, 10000);
