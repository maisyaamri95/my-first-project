import {
  ACESFilmicToneMapping, BackSide, CircleGeometry, HalfFloatType, Mesh, MeshBasicMaterial, Object3D, PCFShadowMap,
  PerspectiveCamera, PMREMGenerator, Scene, SphereGeometry, SpotLight, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
  WebGLRenderTarget, type Texture,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildWorld } from './world/MapBuilder';
import { CarModel, headMat } from './vehicle/CarModel';
import { CarPhysics, DriveInput } from './vehicle/CarPhysics';
import { SkidMarks, Smoke } from './vehicle/Effects';
import { carById, redlineOf, Tuning } from './vehicle/TuningData';
import { RaceSystem, Traffic, fmtTime, AICar, PlayerInfo } from './systems/RaceSystem';
import { GarageUI, loadSave, writeSave, tankOf } from './systems/GarageUI';
import { buildFuelStation, FUEL_PRICES, FuelType } from './world/FuelStation';
import { Walker, OBB } from './systems/OnFoot';
import { EngineAudio } from './audio/EngineAudio';
import { PhotoMode, Preset } from './systems/PhotoMode';
import { ParkingSystem, LEVELS } from './systems/ParkingSystem';

type Hot = { snapshot(fn: () => unknown): void; ready(fn: (d: unknown) => void): void; data?: unknown };
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

function boot(hotData: unknown): void {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

  // ---------------------------------------------------------------- renderer
  const canvasEl = $<HTMLCanvasElement>('gl');
  const renderer = new WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
  const touch = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);

  const world = buildWorld(scene);
  const station = buildFuelStation(scene);
  world.colliders.push(...station.colliders);

  // reflections come from the game's own sky, re-baked as the light changes
  const envScene = new Scene();
  envScene.add(new Mesh(new SphereGeometry(60, 32, 16), world.skyMat));
  const envGround = new Mesh(new CircleGeometry(55, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x2a2a2a, side: BackSide }));
  envGround.position.y = -2;
  envScene.add(envGround);
  let envTarget: WebGLRenderTarget | null = null, envK = -1;
  const bakeEnv = (k: number) => {
    if (Math.abs(k - envK) < 0.04) return;
    envK = k;
    (envGround.material as MeshBasicMaterial).color.setScalar(0.16 - k * 0.13);
    const rt = pmrem.fromScene(envScene, 0.015, 0.1, 200);
    scene.environment = rt.texture as Texture;
    envTarget?.dispose();
    envTarget = rt;
  };

  // ---------------------------------------------------------------- post-processing
  let quality: 'tinggi' | 'rendah' = 'tinggi';
  try { if (localStorage.getItem('klsm_quality') === 'rendah') quality = 'rendah'; } catch { /* ignore */ }
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }));
  const camera = new PerspectiveCamera(62, 1, 0.3, 6000);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const gtao = touch ? null : new GTAOPass(scene, camera, 1, 1);
  if (gtao) { gtao.blendIntensity = 0.75; composer.addPass(gtao); }
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.55, 0.55, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uVig: { value: 0.9 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, 1.1);
        col = (col - 0.5) * 1.06 + 0.5;
        vec2 d = vUv - 0.5; col *= 1.0 - uVig * dot(d, d) * 1.3;
        gl_FragColor = vec4(col, c.a);
      }`,
  });
  composer.addPass(grade);
  const photo = new PhotoMode(scene, renderer, pmrem, world, camera, canvasEl);
  composer.addPass(photo.blurPass);
  const track = world.track;

  // ---------------------------------------------------------------- player
  const save = loadSave((hotData as { save?: unknown } | null)?.save);
  hot?.snapshot(() => ({ save }));
  let tune: Tuning = save.tune[save.car];
  let spec = carById(save.car);
  let car = new CarModel(spec, tune, true);
  scene.add(car.root);
  let phys = new CarPhysics(spec, tune);
  phys.place(world.spawn.x, world.spawn.z, world.spawn.h);

  const headTarget = new Object3D();
  const spot = new SpotLight(0xfff2d6, 0, 70, 0.55, 0.5, 1.4);
  const attachLights = () => {
    headTarget.position.set(0, 0, 20);
    spot.position.set(0, 0.8, spec.L / 2);
    car.root.add(spot, headTarget);
    spot.target = headTarget;
  };
  attachLights();

  const switchCar = (id: string) => {
    scene.remove(car.root);
    spec = carById(id);
    tune = save.tune[id];
    const { x, z } = phys.pos, h = phys.heading;
    car = new CarModel(spec, tune, true);
    car.setInterior(camMode === 2 && !onFoot);
    scene.add(car.root);
    phys = new CarPhysics(spec, tune);
    phys.place(x, z, h);
    attachLights();
    if (orbit) orbit.target.set(x, 0.7, z);
    renderFuel();
  };

  // parked cars in front of the shops (static obstacles)
  const statics: { pos: Vector3; heading: number }[] = [];
  for (const [id, x, paint] of [['merbok', -40, '#c0c4c8'], ['rimau', -4, '#7a0c0c'], ['pelanduk', 42, '#f4c20d']] as [string, number, string][]) {
    const s = carById(id);
    const m = new CarModel(s, { ...save.tune[id], paint, wing: false, lip: false, scoop: false, skirts: false, carbonHood: false, underglow: '', rideHeight: 0, camberF: 0, camberR: 0 }, false);
    m.root.position.set(x, 0, -287.5);
    m.root.rotation.y = Math.PI;
    m.pose(0, 0, 0, 0, 0);
    scene.add(m.root);
    statics.push({ pos: m.root.position, heading: Math.PI });
  }

  const traffic = new Traffic(scene, track, touch ? 10 : 14);
  const race = new RaceSystem(scene, world);
  const parking = new ParkingSystem(scene);
  let parkCrash = false;
  const audio = new EngineAudio();
  race.onBeep = f => audio.beep(f, f > 1000 ? 0.5 : 0.2);
  const skids = new SkidMarks(scene);
  const smoke = new Smoke(scene);
  let flameT = 0;
  audio.onPop = () => { flameT = 0.07; };

  // ---------------------------------------------------------------- HUD helpers
  const toastEl = $('toast');
  let toastTimer = 0;
  const toast = (msg: string) => { toastEl.textContent = msg; toastEl.classList.add('on'); toastTimer = 2.6; };
  const cashEl = $('cash');
  const renderCash = () => { cashEl.textContent = 'RM' + Math.round(save.money).toLocaleString('en-MY'); };
  renderCash();

  // ---------------------------------------------------------------- garage
  let mode: 'drive' | 'garage' | 'photo' = 'drive';
  let orbit: OrbitControls | null = null;
  let dyno = { on: false, rpm: 900, throttle: 0 };
  const garageEl = $('garage');
  const garage = new GarageUI(garageEl, save, {
    apply: (t) => { car.apply(t); car.setRide(t.rideHeight); renderCash(); },
    switchCar,
    exit: () => exitGarage(),
    dynoFrame: (rpm, throttle, running) => { dyno = { on: running, rpm, throttle }; },
    toast,
    cash: () => { audio.cash(); renderCash(); },
  });
  car.setRide(tune.rideHeight);

  function enterGarage(): void {
    if (mode === 'garage' || race.active) return;
    mode = 'garage';
    phys.place(world.bengkel.x, world.bengkel.z, Math.PI * 0.85);
    phys.frozen = true;
    orbit = new OrbitControls(camera, canvasEl);
    orbit.target.set(world.bengkel.x, 0.7, world.bengkel.z);
    camera.position.set(world.bengkel.x + 4.5, 1.9, world.bengkel.z + 4.5);
    orbit.enableDamping = true;
    orbit.minDistance = 3.2; orbit.maxDistance = 10;
    orbit.maxPolarAngle = Math.PI * 0.49;
    orbit.enablePan = false;
    orbit.autoRotate = true; orbit.autoRotateSpeed = 0.6;
    orbit.addEventListener('start', () => { if (orbit) orbit.autoRotate = false; });
    garage.open();
    document.body.classList.add('in-garage');
    $('touch').hidden = true;
    resize();
  }
  function exitGarage(): void {
    if (mode !== 'garage') return;
    mode = 'drive';
    garage.close();
    document.body.classList.remove('in-garage');
    orbit?.dispose(); orbit = null;
    phys.frozen = false;
    camera.clearViewOffset();
    $('touch').hidden = !touch;
    writeSave(save);
    resize();
  }

  // ---------------------------------------------------------------- photo mode
  const photoEl = $('photo');
  let photoFrom = { x: 0, z: 0, h: 0 };
  let shotReq = false;
  const setPreset = (p: Preset) => {
    photo.enter(p, car, photoFrom);
    photoEl.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === p)));
    $('photoHint').hidden = p === 'rolling';
  };
  function enterPhoto(p: Preset = 'studio'): void {
    if (onFoot) { toast('Masuk kereta dulu (F)'); return; }
    if (race.active) { toast('Habiskan lumba dulu'); return; }
    if (mode === 'garage') exitGarage();
    if (mode !== 'photo') {
      photoFrom = { x: phys.pos.x, z: phys.pos.z, h: phys.heading };
      mode = 'photo';
      phys.frozen = true;
      document.body.classList.add('in-photo');
      photoEl.hidden = false;
    }
    setPreset(p);
  }
  function exitPhoto(): void {
    if (mode !== 'photo') return;
    photo.exit();
    mode = 'drive';
    photoEl.hidden = true; $('photoHint').hidden = true;
    document.body.classList.remove('in-photo');
    phys.place(photoFrom.x, photoFrom.z, photoFrom.h);
    phys.frozen = false;
    camHead = photoFrom.h;
    lastPos.set(0, -999, 0);
    resize();
  }
  photoEl.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(b => { b.onclick = () => enterPhoto(b.dataset.p as Preset); });
  $('pExit').onclick = exitPhoto;
  $('pShot').onclick = () => { shotReq = true; };
  const saveShot = () => {
    canvasEl.toBlob(b => {
      if (!b) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `klstreetmod-${photo.preset}-${Date.now()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }, 'image/png');
    photoEl.classList.remove('clean');
    toast('Gambar disimpan');
  };

  // ---------------------------------------------------------------- parking mode
  const pkMenu = $('pkMenu'), pkRes = $('pkRes'), pkHud = $('pkHud'), pkBtns = $('pkBtns');
  let parkFrom = { x: 0, z: 0, h: 0 };
  const starStr = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n);
  function openParkMenu(): void {
    if (onFoot) { toast('Masuk kereta dulu (F)'); return; }
    if (race.active) { toast('Habiskan lumba dulu'); return; }
    if (mode === 'garage') exitGarage();
    if (mode === 'photo') exitPhoto();
    const best = save.parking;
    $('pkGrid').innerHTML = LEVELS.map((L, i) => {
      const locked = i > 0 && !(best[i - 1] > 0);
      return `<button data-l="${i}" ${locked ? 'disabled' : ''}><b>${i + 1}. ${L.name}</b><small>${L.hint}</small><span class="st">${locked ? '🔒' : starStr(best[i] || 0)}</span></button>`;
    }).join('');
    $('pkGrid').querySelectorAll<HTMLButtonElement>('[data-l]').forEach(b => { b.onclick = () => startPark(+b.dataset.l!); });
    pkRes.hidden = true;
    pkMenu.hidden = false;
  }
  function startPark(i: number): void {
    if (!parking.active) parkFrom = { x: phys.pos.x, z: phys.pos.z, h: phys.heading };
    pkMenu.hidden = pkRes.hidden = true;
    parking.start(i, phys, spec);
    camHead = phys.heading;
    document.body.classList.add('in-parking');
    pkHud.hidden = pkBtns.hidden = false;
    $('pkLvl').textContent = String(i + 1);
    $('pkHint').textContent = LEVELS[i].hint;
    driftScore = 0;
  }
  function exitPark(): void {
    if (!parking.active) { pkMenu.hidden = true; return; }
    parking.exit();
    pkMenu.hidden = pkRes.hidden = pkHud.hidden = pkBtns.hidden = true;
    document.body.classList.remove('in-parking');
    phys.place(parkFrom.x, parkFrom.z, parkFrom.h);
    phys.frozen = false;
    camHead = parkFrom.h;
    lastPos.set(0, -999, 0);
  }
  $('bPark').onclick = openParkMenu;
  $('pkClose').onclick = () => { pkMenu.hidden = true; };
  $('pkRetry').onclick = () => startPark(parking.level);
  $('pkList').onclick = openParkMenu;
  $('pkQuit').onclick = exitPark;
  $('pkAgain').onclick = () => startPark(parking.level);
  $('pkMenuBtn').onclick = openParkMenu;
  $('pkOut').onclick = exitPark;
  $('pkNext').onclick = () => startPark(Math.min(LEVELS.length - 1, parking.level + 1));

  // ---------------------------------------------------------------- input
  const keys = new Set<string>();
  const tbtn: Record<string, boolean> = {};
  let shiftUpEdge = false, shiftDownEdge = false;
  let camMode = 0;
  let timeT = 0;
  const cycleCam = () => {
    camMode = (camMode + 1) % 4;
    car.setInterior(camMode === 2 && !onFoot);
    toast(['Kamera: belakang', 'Kamera: jauh', 'Kamera: dalam kereta', 'Kamera: atas'][camMode]);
  };
  const skipTime = () => { timeT += 60; toast('Masa dilangkau'); };
  const onR = () => {
    if (mode !== 'drive' || parking.active || onFoot) return;
    if (race.active) { race.cancel(); $('race').hidden = true; $('count').hidden = true; toast('Lumba dibatalkan'); return; }
    const p = race.start(traffic);
    phys.place(p.x, p.z, p.h);
    phys.frozen = true;
    camHead = p.h;
    toast('Lumba 2 pusingan. Ikut anak panah kuning!');
  };
  addEventListener('keydown', e => {
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    keys.add(e.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (e.code === 'KeyE' && mode !== 'photo') { if (mode === 'garage') exitGarage(); else if (!fuelUI.hidden) closeFuel(); else if (act?.key === 'E') act.fn(); }
    if (e.code === 'KeyF' && mode === 'drive') toggleFoot();
    if (e.code === 'Escape') { exitGarage(); exitPhoto(); closeFuel(); }
    if (e.code === 'KeyP') { if (mode === 'photo') exitPhoto(); else enterPhoto(); }
    if (e.code === 'KeyK' && mode !== 'photo') { if (!pkMenu.hidden) pkMenu.hidden = true; else openParkMenu(); }
    if (e.code === 'KeyR') onR();
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyT') skipTime();
    if (e.code === 'KeyH') audio.horn(true);
    if (e.code === 'KeyG' && parking.active) { exitPark(); return; }
    if (e.code === 'KeyG' && act?.key === 'G') { act.fn(); return; }
    if (e.code === 'KeyG' && onFoot) return;
    if (e.code === 'KeyG' && mode === 'drive' && !race.active) { phys.place(world.spawn.x, world.spawn.z, world.spawn.h); camHead = world.spawn.h; }
    if (e.code === 'KeyM' && mode === 'drive') { tune.manual = !tune.manual; writeSave(save); toast(tune.manual ? 'Gearbox: MANUAL (Shift/X naik, Ctrl/Z turun)' : 'Gearbox: AUTO'); updateTouchGears(); }
    if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') && !onFoot) shiftUpEdge = true;
    if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyZ') shiftDownEdge = true;
  });
  addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyH') audio.horn(false); });
  addEventListener('blur', () => keys.clear());

  const bindHold = (id: string, k: string) => {
    const b = $(id);
    b.addEventListener('pointerdown', e => { e.preventDefault(); tbtn[k] = true; b.setPointerCapture(e.pointerId); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => { tbtn[k] = false; });
  };
  bindHold('tLeft', 'l'); bindHold('tRight', 'r'); bindHold('tGas', 'g'); bindHold('tBrake', 'b'); bindHold('tHB', 'hb');
  $('tUp').addEventListener('pointerdown', () => { shiftUpEdge = true; });
  $('tDown').addEventListener('pointerdown', () => { shiftDownEdge = true; });
  const updateTouchGears = () => { $('tUp').hidden = $('tDown').hidden = !tune.manual; };
  if (touch) { document.body.classList.add('touch'); $('touch').hidden = false; updateTouchGears(); }

  $('bCam').onclick = cycleCam;
  $('bPhoto').onclick = () => enterPhoto();
  $('bTime').onclick = skipTime;
  $('bMute').onclick = () => { audio.start(); audio.setMuted(!audio.muted); $('bMute').textContent = audio.muted ? 'SENYAP' : 'BUNYI'; };
  const qBtn = $('bQual');
  const setQ = () => {
    qBtn.textContent = quality === 'tinggi' ? 'HD' : 'LITE';
    renderer.shadowMap.enabled = quality === 'tinggi' || !touch;
    try { localStorage.setItem('klsm_quality', quality); } catch { /* ignore */ }
  };
  qBtn.onclick = () => { quality = quality === 'tinggi' ? 'rendah' : 'tinggi'; setQ(); toast(quality === 'tinggi' ? 'Grafik: HD (bloom, AO, pantulan)' : 'Grafik: LITE (lebih laju)'); };
  setQ();
  $('bHelp').onclick = () => { $('intro').hidden = false; };
  $('start').onclick = () => { $('intro').hidden = true; audio.start(); };
  $('resOk').onclick = () => { $('results').hidden = true; };

  // prompt button acts like E / R on touch
  const promptEl = $('prompt');
  promptEl.style.pointerEvents = 'auto';
  promptEl.addEventListener('click', () => { act?.fn(); });

  const nearBengkel = () => Math.hypot(phys.pos.x - world.bengkel.x, phys.pos.z - world.bengkel.z) < 5.5;

  let steerIn = 0, gasIn = 0;
  const readInput = (dt: number): DriveInput => {
    const left = keys.has('KeyA') || keys.has('ArrowLeft') || tbtn.l;
    const right = keys.has('KeyD') || keys.has('ArrowRight') || tbtn.r;
    const target = (left ? 1 : 0) - (right ? 1 : 0);
    const rate = target === 0 ? 5 : (Math.sign(target) !== Math.sign(steerIn) ? 6 : 3.2);
    steerIn += Math.max(-rate * dt, Math.min(rate * dt, target - steerIn));
    const gas = keys.has('KeyW') || keys.has('ArrowUp') || tbtn.g;
    gasIn += Math.max(-8 * dt, Math.min(6 * dt, (gas ? 1 : 0) - gasIn));
    const inp: DriveInput = {
      throttle: gasIn,
      brake: keys.has('KeyS') || keys.has('ArrowDown') || tbtn.b ? 1 : 0,
      steer: steerIn,
      handbrake: keys.has('Space') || !!tbtn.hb,
      shiftUp: shiftUpEdge, shiftDown: shiftDownEdge,
    };
    shiftUpEdge = shiftDownEdge = false;
    return inp;
  };

  // ---------------------------------------------------------------- fuel
  const fuelHud = $('fuelHud'), fuelBar = $('fuelBar'), fuelTxt = $('fuelTxt');
  let lowWarned = false, emptyWarned = false;
  const fuelL = () => save.fuel[spec.id] ?? tankOf(spec.id);
  const renderFuel = () => {
    const tank = tankOf(spec.id), l = fuelL(), f = l / tank;
    fuelBar.style.width = (f * 100).toFixed(1) + '%';
    fuelBar.style.background = f < 0.15 ? '#ff3b2f' : f < 0.3 ? '#ff9a2a' : '#3ee07a';
    fuelTxt.textContent = l.toFixed(1) + ' L';
    fuelHud.classList.toggle('low', f < 0.15);
  };
  const fuelUI = $('fuelUI');
  let fuelType: FuelType = 'ron95', fuelAmt = 0, pumping = false, pumped = 0, pumpTick = 0;
  const renderFuelUI = () => {
    const tank = tankOf(spec.id), l = fuelL();
    $('fuState').textContent = `${spec.name} · tangki ${l.toFixed(1)} / ${tank} L`;
    ($('fuTankBar')).style.width = (l / tank * 100).toFixed(1) + '%';
    $('fuL').textContent = pumped.toFixed(2);
    $('fuRM').textContent = 'RM' + (pumped * FUEL_PRICES[fuelType]).toFixed(2);
    fuelUI.querySelectorAll<HTMLButtonElement>('[data-t]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.t === fuelType)); b.disabled = pumping; });
    fuelUI.querySelectorAll<HTMLButtonElement>('[data-a]').forEach(b => { b.setAttribute('aria-pressed', String(Number(b.dataset.a) === fuelAmt)); b.disabled = pumping; });
    ($('fuGo') as HTMLButtonElement).textContent = pumping ? 'BERHENTI' : 'ISI MINYAK';
  };
  const openFuel = () => {
    if (mode !== 'drive') return;
    pumped = 0; pumping = false;
    fuelUI.hidden = false; phys.frozen = true;
    renderFuelUI();
  };
  const finishPump = () => {
    if (!pumping) return;
    pumping = false; station.setPumping(false);
    const cost = pumped * FUEL_PRICES[fuelType];
    if (pumped > 0.01) { audio.cash(); toast(`Siap isi ${pumped.toFixed(1)} L ${fuelType.toUpperCase()} · RM${cost.toFixed(2)}`); }
    writeSave(save); renderFuelUI();
  };
  function closeFuel(): void {
    if (fuelUI.hidden) return;
    finishPump();
    fuelUI.hidden = true;
    if (!race.active) phys.frozen = false;
  }
  fuelUI.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest('button');
    if (!b) return;
    if (b.dataset.t) fuelType = b.dataset.t as FuelType;
    if (b.dataset.a) fuelAmt = Number(b.dataset.a);
    if (b.id === 'fuClose') { closeFuel(); return; }
    if (b.id === 'fuGo') {
      if (pumping) { finishPump(); return; }
      if (fuelL() > tankOf(spec.id) - 0.2) { toast('Tangki dah penuh'); return; }
      if (save.money < FUEL_PRICES[fuelType]) { toast('Duit tak cukup'); return; }
      pumped = 0; pumping = true; pumpTick = 0; station.setPumping(true);
    }
    renderFuelUI();
  });
  const pump = (dt: number) => {
    if (!pumping) return;
    const price = FUEL_PRICES[fuelType], tank = tankOf(spec.id);
    let add = 6 * dt;
    add = Math.min(add, tank - fuelL(), save.money / price);
    if (fuelAmt > 0) add = Math.min(add, fuelAmt / price - pumped);
    add = Math.max(0, add);
    save.fuel[spec.id] = fuelL() + add;
    save.money -= add * price;
    pumped += add;
    pumpTick += add;
    if (pumpTick > 1) { pumpTick -= 1; audio.beep(1500, 0.04); }
    renderCash(); renderFuel(); renderFuelUI();
    if (add < 1e-4) finishPump();
    if (fuelL() > tank * 0.15) lowWarned = emptyWarned = false;
  };
  const burnFuel = (dt: number) => {
    const rl = redlineOf(spec, tune);
    const burn = (0.0012 + phys.throttle * (phys.rpm / rl) * 0.045) * (1 + tune.stage * 0.2) * Math.sqrt(spec.torque / 150);
    save.fuel[spec.id] = Math.max(0, fuelL() - burn * dt);
    const f = fuelL() / tankOf(spec.id);
    if (f < 0.15 && !lowWarned) { lowWarned = true; toast('Minyak rendah! Pergi Stesen Minyak KITA (M di peta)'); }
    if (fuelL() <= 0 && !emptyWarned) { emptyWarned = true; toast('Minyak habis! Tekan G untuk panggil tunda (RM50)'); }
  };
  const tow = () => {
    const l = station.lanes[0];
    phys.place(l.x - 2.5, l.z, Math.PI / 2);
    camHead = Math.PI / 2;
    save.fuel[spec.id] = fuelL() + 5;
    save.money = Math.max(0, save.money - 50);
    renderCash(); renderFuel(); writeSave(save);
    toast('Lori tunda hantar ke stesen minyak (RM50) + 5 L percuma');
  };
  const buy = (what: string, price: number) => {
    if (save.money < price) { toast('Duit tak cukup'); return; }
    save.money -= price; renderCash(); audio.cash(); writeSave(save);
    toast(`${what}. Sedap! −RM${price.toFixed(2)}`);
  };
  renderFuel();

  // ---------------------------------------------------------------- on foot
  const walker = new Walker(scene);
  let onFoot = false;
  const MAMAK = new Vector3(-25, 0, -289.6);
  const footLabels = () => {
    $('tGas').textContent = onFoot ? 'JALAN' : 'GAS';
    $('tBrake').textContent = onFoot ? 'UNDUR' : 'BREK';
    $('tHB').textContent = onFoot ? 'LARI' : 'HB';
    $('bFoot').textContent = onFoot ? 'MASUK' : 'KELUAR';
    document.body.classList.toggle('on-foot', onFoot);
  };
  const nearCar = () => Math.hypot(walker.pos.x - phys.pos.x, walker.pos.z - phys.pos.z) < spec.L / 2 + 1.4;
  function toggleFoot(): void {
    if (mode !== 'drive') return;
    if (!onFoot) {
      if (race.active || parking.active) { toast('Tak boleh keluar kereta masa lumba atau parking'); return; }
      if (phys.kmh > 6) { toast('Berhenti dulu sebelum keluar kereta'); return; }
      closeFuel();
      // driver's door is on the right (local -x) in a right-hand-drive car
      const h = phys.heading, o = spec.W / 2 + 0.5;
      walker.place(phys.pos.x - Math.cos(h) * o + Math.sin(h) * 0.3, phys.pos.z + Math.sin(h) * o + Math.cos(h) * 0.3, h);
      onFoot = true; walker.root.visible = true;
      car.setInterior(false);
      camHead = h;
      audio.thud(2.5);
      toast(touch ? 'Keluar kereta. JALAN / LARI, ◀ ▶ pusing' : 'Keluar kereta. W jalan, Shift lari, A D pusing, F masuk semula');
    } else {
      if (!nearCar()) { toast('Pergi dekat kereta dulu untuk masuk'); return; }
      onFoot = false; walker.root.visible = false;
      car.setInterior(camMode === 2);
      camHead = phys.heading;
      audio.thud(2.5);
    }
    footLabels();
  }
  $('bFoot').onclick = () => toggleFoot();
  const walkObstacles = (): OBB[] => [
    { x: phys.pos.x, z: phys.pos.z, h: phys.heading, hw: spec.W / 2, hl: spec.L / 2 },
    ...statics.map(o => ({ x: o.pos.x, z: o.pos.z, h: o.heading, hw: 0.85, hl: 2.0 })),
    ...traffic.cars.map(c => ({ x: c.pos.x, z: c.pos.z, h: c.heading, hw: 0.9, hl: 2.1, speed: c.speed })),
    ...race.rivals.filter(r => r.model.root.visible).map(c => ({ x: c.pos.x, z: c.pos.z, h: c.heading, hw: 0.9, hl: 2.1, speed: c.speed })),
  ];

  // ---------------------------------------------------------------- context action (E / F / R / G)
  type Act = { key: string; text: string; fn: () => void } | null;
  let act: Act = null;
  const findAct = (): Act => {
    if (mode !== 'drive' || parking.active || !fuelUI.hidden) return null;
    if (onFoot) {
      const w = walker.pos;
      if (Math.hypot(w.x - station.kiosk.x, w.z - station.kiosk.z) < 2.6) return { key: 'E', text: 'beli air tin sejuk (RM2.50)', fn: () => buy('Air tin sejuk', 2.5) };
      if (Math.hypot(w.x - MAMAK.x, w.z - MAMAK.z) < 3.2) return { key: 'E', text: 'order teh tarik (RM2.80)', fn: () => buy('Teh tarik kurang manis', 2.8) };
      if (nearCar() && station.inLane(phys.pos.x, phys.pos.z)) return { key: 'E', text: 'isi minyak', fn: openFuel };
      if (nearCar()) return { key: 'F', text: 'masuk kereta', fn: toggleFoot };
      return null;
    }
    if (nearBengkel()) return { key: 'E', text: 'masuk Bengkel', fn: enterGarage };
    if (station.inLane(phys.pos.x, phys.pos.z)) {
      if (phys.kmh < 3) return { key: 'E', text: 'isi minyak', fn: openFuel };
      return { key: '', text: 'Berhenti dalam petak untuk isi minyak', fn: () => {} };
    }
    if (race.nearStart(phys.pos) && !race.active) return { key: 'R', text: 'mula lumba (2 pusingan)', fn: onR };
    if (fuelL() <= 0 && !race.active) return { key: 'G', text: 'panggil lori tunda (RM50)', fn: tow };
    return null;
  };

  // ---------------------------------------------------------------- collisions
  let prevD = 0;
  const lastPos = new Vector3(world.spawn.x, 0, world.spawn.z);
  const RAIL = world.halfW + 0.7, CARR = 0.95;
  const collide = (): number => {
    if (parking.active) {
      const r = parking.collide(phys, spec);
      parkCrash = r.crash;
      surfaceRoad = true; phys.surfaceGrip = 1; phys.surfaceDrag = 0;
      lastPos.copy(phys.pos);
      return r.impact;
    }
    let impact = 0;
    for (const b of world.colliders) {
      const x = phys.pos.x, z = phys.pos.z, m = 1.2;
      if (x > b.minX - m && x < b.maxX + m && z > b.minZ - m && z < b.maxZ + m) {
        const pen = [x - (b.minX - m), b.maxX + m - x, z - (b.minZ - m), b.maxZ + m - z];
        const k = pen.indexOf(Math.min(...pen));
        const nx = k === 0 ? -1 : k === 1 ? 1 : 0, nz = k === 2 ? -1 : k === 3 ? 1 : 0;
        phys.pos.x += nx * pen[k]; phys.pos.z += nz * pen[k];
        impact = Math.max(impact, phys.hit(nx, nz, 0.15));
      }
    }
    // cars: two circles per car
    const others: { pos: Vector3; heading: number; ai?: AICar }[] = [
      ...traffic.cars.map(c => ({ pos: c.pos, heading: c.heading, ai: c })),
      ...race.rivals.filter(r => r.model.root.visible).map(r => ({ pos: r.pos, heading: r.heading, ai: r })),
      ...statics,
    ];
    const pc = (x: number, z: number, h: number, o: number) => [x + Math.sin(h) * o, z + Math.cos(h) * o];
    for (const o of others) {
      if (Math.abs(o.pos.x - phys.pos.x) > 7 || Math.abs(o.pos.z - phys.pos.z) > 7) continue;
      for (const po of [-1.05, 1.05]) for (const oo of [-1.05, 1.05]) {
        const [ax, az] = pc(phys.pos.x, phys.pos.z, phys.heading, po);
        const [bx, bz] = pc(o.pos.x, o.pos.z, o.heading, oo);
        const dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz), R = 1.85;
        if (d < R && d > 1e-4) {
          const nx = dx / d, nz = dz / d;
          phys.pos.x += nx * (R - d); phys.pos.z += nz * (R - d);
          impact = Math.max(impact, phys.hit(nx, nz, 0.3));
          if (o.ai) o.ai.speed *= 0.85;
        }
      }
    }
    const n = track.nearest(phys.pos.x, phys.pos.z);
    const side = Math.sign(n.d) || 1;
    // a teleport (race start, G) is not a crossing of the guardrail
    if (lastPos.distanceTo(phys.pos) > 6) prevD = n.d;
    if (world.railAt(n.i, side)) {
      const l = track.left[n.i];
      if (Math.abs(prevD) < RAIL && Math.abs(n.d) > RAIL - CARR) {
        const push = side * (RAIL - CARR) - n.d;
        phys.pos.x += l.x * push; phys.pos.z += l.z * push;
        impact = Math.max(impact, phys.hit(-l.x * side, -l.z * side, 0.2));
        n.d = side * (RAIL - CARR);
      } else if (Math.abs(prevD) > RAIL && Math.abs(n.d) < RAIL + CARR) {
        const push = side * (RAIL + CARR) - n.d;
        phys.pos.x += l.x * push; phys.pos.z += l.z * push;
        impact = Math.max(impact, phys.hit(l.x * side, l.z * side, 0.2));
        n.d = side * (RAIL + CARR);
      }
    }
    prevD = n.d;
    phys.pos.x = Math.max(-1400, Math.min(1400, phys.pos.x));
    phys.pos.z = Math.max(-1400, Math.min(1400, phys.pos.z));
    lastPos.copy(phys.pos);
    // surface
    const onRoad = Math.abs(n.d) < world.halfW + 0.6;
    const a = world.apron;
    const onApron = phys.pos.x > a.minX && phys.pos.x < a.maxX && phys.pos.z > a.minZ && phys.pos.z < a.maxZ;
    surfaceRoad = onRoad || onApron;
    phys.surfaceGrip = surfaceRoad ? 1 : 0.7;
    phys.surfaceDrag = surfaceRoad ? 0 : phys.spec.mass * 0.45;
    playerTrack = n;
    return impact;
  };
  let surfaceRoad = true;
  let playerTrack = { i: 0, s: 0, d: 0 };

  // ---------------------------------------------------------------- drift score
  let driftScore = 0, driftIdle = 0;
  const driftEl = $('drift');

  // ---------------------------------------------------------------- HUD draw
  const speedo = $<HTMLCanvasElement>('speedo'), sctx = speedo.getContext('2d')!;
  const drawSpeedo = () => {
    const c = sctx, W = 420, cx = 210, cy = 220, r = 168;
    c.clearRect(0, 0, W, W);
    c.fillStyle = 'rgba(10,11,15,.72)'; c.beginPath(); c.arc(cx, cy - 10, 200, 0, Math.PI * 2); c.fill();
    const rl = redlineOf(spec, tune), max = Math.ceil((rl + 500) / 1000) * 1000;
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    const ang = (rpm: number) => a0 + (a1 - a0) * Math.min(1, rpm / max);
    c.lineWidth = 16; c.lineCap = 'butt';
    c.strokeStyle = '#2b2e38'; c.beginPath(); c.arc(cx, cy - 10, r, a0, a1); c.stroke();
    c.strokeStyle = '#ff3b2f'; c.beginPath(); c.arc(cx, cy - 10, r, ang(rl), a1); c.stroke();
    const rpm = mode === 'garage' && dyno.on ? dyno.rpm : phys.rpm;
    c.strokeStyle = rpm > rl - 300 ? '#ff3b2f' : '#ffd21f'; c.beginPath(); c.arc(cx, cy - 10, r, a0, ang(rpm)); c.stroke();
    c.fillStyle = '#9aa0ad'; c.font = '600 22px Chakra Petch'; c.textAlign = 'center';
    for (let k = 0; k <= max; k += 1000) {
      const a = ang(k), x = cx + Math.cos(a) * (r - 32), y = cy - 10 + Math.sin(a) * (r - 32);
      c.fillText(String(k / 1000), x, y + 8);
    }
    c.fillStyle = '#f2f1ec'; c.font = '700 84px Chakra Petch';
    c.fillText(String(Math.round(phys.kmh)), cx, cy + 6);
    c.fillStyle = '#9aa0ad'; c.font = '600 22px Barlow'; c.fillText('km/j', cx, cy + 36);
    const g = phys.reverse ? 'R' : Math.abs(phys.vx) < 0.3 && phys.throttle < 0.05 ? 'N' : String(phys.gear);
    c.fillStyle = '#ffd21f'; c.font = '700 54px Chakra Petch'; c.fillText(g, cx, cy + 104);
    c.fillStyle = '#9aa0ad'; c.font = '700 20px Chakra Petch'; c.fillText(tune.manual ? 'MANUAL' : 'AUTO', cx, cy + 134);
    if (phys.boost > 0.05) { c.fillStyle = '#4fb6ff'; c.font = '700 20px Chakra Petch'; c.fillText('BOOST ' + (phys.boost * 1.4).toFixed(1) + ' bar', cx, cy - 70); }
  };

  const mini = $<HTMLCanvasElement>('mini'), mctx = mini.getContext('2d')!;
  const MW = 380, MH = 260, msc = Math.min((MW - 30) / 880, (MH - 30) / 560);
  const mx = (x: number) => MW / 2 - x * msc, mz = (z: number) => MH / 2 + 20 * msc - z * msc;
  const drawMini = () => {
    const c = mctx;
    c.clearRect(0, 0, MW, MH);
    c.lineWidth = 7; c.strokeStyle = '#5b5f6b'; c.lineJoin = 'round';
    c.beginPath(); track.pts.forEach((p, i) => i ? c.lineTo(mx(p.x), mz(p.z)) : c.moveTo(mx(p.x), mz(p.z))); c.closePath(); c.stroke();
    c.fillStyle = '#8a7f6a'; c.fillRect(mx(50), mz(-292), 100 * msc, 14 * msc);
    c.fillStyle = '#3cf0ff'; c.beginPath(); c.arc(mx(world.bengkel.x), mz(world.bengkel.z), 7, 0, 7); c.fill();
    c.fillStyle = '#111'; c.font = 'bold 11px Barlow'; c.textAlign = 'center'; c.fillText('B', mx(world.bengkel.x), mz(world.bengkel.z) + 4);
    c.fillStyle = '#ff3b5c'; c.beginPath(); c.arc(mx(world.raceTrigger.x), mz(world.raceTrigger.z), 7, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.fillText('R', mx(world.raceTrigger.x), mz(world.raceTrigger.z) + 4);
    c.fillStyle = '#c9ccd4';
    for (const t of traffic.cars) c.fillRect(mx(t.pos.x) - 2, mz(t.pos.z) - 2, 4, 4);
    if (race.active) {
      c.fillStyle = '#ff9a2a';
      for (const r of race.rivals) { c.beginPath(); c.arc(mx(r.pos.x), mz(r.pos.z), 5, 0, 7); c.fill(); }
    }
    c.fillStyle = '#0d7f78'; c.beginPath(); c.arc(mx(station.center.x), mz(station.center.z), 7, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.fillText('M', mx(station.center.x), mz(station.center.z) + 4);
    if (onFoot) { c.fillStyle = '#ffd21f'; c.fillRect(mx(phys.pos.x) - 3, mz(phys.pos.z) - 3, 6, 6); }
    // player arrow
    const pp = onFoot ? walker.pos : phys.pos, ph = onFoot ? walker.heading : phys.heading;
    c.save(); c.translate(mx(pp.x), mz(pp.z)); c.rotate(ph + Math.PI);
    c.fillStyle = '#ffd21f'; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 8); c.lineTo(-7, 8); c.closePath(); c.fill();
    c.restore();
  };

  // ---------------------------------------------------------------- resize
  function resize(): void {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    if (mode === 'garage') {
      if (w / h > 1) camera.setViewOffset(w, h, Math.min(440, w) / 2, 0, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.27, w, h);
    } else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // ---------------------------------------------------------------- loop
  let camHead = phys.heading;
  const camPos = new Vector3(), look = new Vector3(), tmp = new Vector3();
  let last = performance.now(), clock = 0;
  const wheelP = new Vector3();
  let resultShown = false;

  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    timeT += dt;

    // day / night: starts at sunset, night at 150 s, back to sunset at 300 s
    const nightK = mode === 'photo' ? photo.nightK : (1 - Math.cos(timeT / 300 * Math.PI * 2)) / 2;
    world.setNight(nightK);
    station.setNight(nightK);
    if (mode === 'photo' && photo.env) {
      scene.environment = photo.env;
      scene.environmentIntensity = photo.envIntensity;
      envK = -1;
      photo.afterNight();
    } else {
      bakeEnv(nightK);
      scene.environmentIntensity = 1.1 - nightK * 0.45;
    }
    const pp = mode === 'photo' ? photo.preset : null;
    headMat.emissiveIntensity = pp === 'studio' || pp === 'stance' ? 1.4 : pp === 'wet' ? 3 : 0.5 + nightK * 4;
    spot.intensity = pp === 'wet' ? 40 : pp ? 0 : nightK * 220;
    bloom.strength = pp ? photo.bloom : 0.55;
    spot.castShadow = false;

    const inp = readInput(dt);
    if (onFoot) { inp.throttle = 0; inp.brake = 0; inp.steer = 0; inp.handbrake = true; }
    else if (mode === 'drive' && fuelL() <= 0) inp.throttle = 0;
    if (mode === 'garage') {
      inp.throttle = dyno.on ? dyno.throttle : 0;
    }
    phys.step(dt, inp);
    if (mode === 'garage' && dyno.on) phys.rpm = dyno.rpm;
    if (phys.lastShift) audio.shift();
    if (mode === 'drive' && !parking.active && !race.active && !onFoot) burnFuel(dt);
    pump(dt);
    if (onFoot && mode === 'drive') {
      const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || !!tbtn.hb;
      walker.update(dt, {
        fwd: (keys.has('KeyW') || keys.has('ArrowUp') || tbtn.g ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') || tbtn.b ? 1 : 0),
        turn: (keys.has('KeyA') || keys.has('ArrowLeft') || tbtn.l ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') || tbtn.r ? 1 : 0),
        run,
      }, world.colliders, walkObstacles());
      if (walker.bumped > 0.55) { audio.thud(5); toast('Aduh! Hati-hati melintas jalan.'); }
    }
    const impact = mode === 'drive' ? collide() : 0;
    if (impact > 4) { audio.thud(impact); phys.kick(-impact * 0.08); if (driftScore > 0) { driftScore = 0; toast('Drift gagal, langgar!'); } }
    if (!surfaceRoad && phys.kmh > 15 && Math.random() < dt * 8) phys.kick((Math.random() - 0.5) * 0.8);
    if (parking.active && mode === 'drive') {
      const res = parking.update(dt, phys, spec, parkCrash);
      parkCrash = false;
      $('pkTime').textContent = String(Math.max(0, Math.ceil(parking.timer)));
      $('pkCone').textContent = String(parking.coneHits);
      ($('pkBar').firstElementChild as HTMLElement).style.width = Math.min(100, parking.hold / 1.2 * 100) + '%';
      if (res) {
        const lv = parking.level, best = save.parking[lv] || 0;
        let pay = 0;
        if (res.win) {
          pay = res.stars > best ? res.reward : Math.round(res.reward * 0.25);
          save.parking[lv] = Math.max(best, res.stars);
          save.money += pay; renderCash(); audio.cash();
        } else audio.thud(6);
        writeSave(save);
        $('pkResTitle').textContent = res.win ? `Level ${lv + 1} lulus!` : 'Gagal';
        $('pkStars').innerHTML = res.win ? '★'.repeat(res.stars) + `<span class="off">${'★'.repeat(3 - res.stars)}</span>` : '';
        $('pkResText').textContent = res.win
          ? `${res.reason} Masa ${res.time.toFixed(1)} s · kon jatuh ${res.cones} · +RM${pay.toLocaleString('en-MY')}${res.stars <= best ? ' (main semula)' : ''}`
          : res.reason;
        $('pkNext').hidden = !res.win || lv >= LEVELS.length - 1;
        pkRes.hidden = false;
      }
    }

    // car visuals
    if (mode === 'photo') photo.update(dt, clock, car);
    else {
      car.root.position.copy(phys.pos);
      car.root.rotation.y = phys.heading;
      const spinVis = mode === 'garage' && dyno.on ? clock * dyno.rpm / 60 * 0.5 : phys.wheelSpin;
      car.pose(phys.steerAngle, spinVis, phys.roll, phys.pitch, phys.bounce);
    }
    car.setBrake(mode !== 'photo' && (inp.brake > 0 && !phys.reverse || inp.handbrake));
    flameT -= dt;
    car.flame.visible = car.flameGlow.visible = flameT > 0 && tune.exhaust !== 'stock';
    if (car.flame.visible) car.flame.scale.setScalar(0.7 + Math.random() * 0.6);

    // tyre smoke & skid marks
    const sliding = mode === 'drive' && surfaceRoad && (phys.slipRear > 0.2 || phys.wheelspin > 0.25 || (inp.handbrake && phys.kmh > 15));
    const smokeAmt = Math.min(1, Math.max(phys.slipRear - 0.15, phys.wheelspin) * 1.6 + (tune.tire === 'drift' ? 0.3 : 0));
    const v = { x: 0, z: 0 }; phys.velocity(v);
    for (let w = 0; w < 4; w++) {
      const isDriven = spec.drive === 'FWD' ? w < 2 : w >= 2;
      const on = sliding && (w >= 2 || (phys.wheelspin > 0.25 && isDriven) || phys.slipFront > 0.25);
      car.wheelWorld(w, wheelP);
      skids.mark(w, wheelP, on);
      if (mode === 'photo') continue;
      if (on && (w >= 2 || isDriven) && Math.random() < smokeAmt * dt * 26) smoke.spawn(wheelP, v.x, v.z, 0.85 - nightK * 0.55, smokeAmt);
    }
    smoke.update(dt);

    // drift scoring
    if (mode === 'drive' && !parking.active && sliding && phys.kmh > 35 && phys.slipRear > 0.22) {
      driftScore += dt * phys.kmh * phys.slipRear * 8;
      driftIdle = 0;
    } else if (driftScore > 0) {
      driftIdle += dt;
      if (driftIdle > 1.3) {
        const earn = Math.floor(driftScore / 10);
        if (earn > 0) { save.money += earn; renderCash(); writeSave(save); audio.cash(); toast(`Drift! +RM${earn}`); }
        driftScore = 0;
      }
    }
    driftEl.hidden = driftScore < 5;
    if (!driftEl.hidden) driftEl.textContent = `DRIFT ${Math.floor(driftScore)}  ·  RM${Math.floor(driftScore / 10)}`;

    // AI
    const along = phys.vx * Math.cos(phys.heading - track.headingAt(playerTrack.s));
    const pinfo: PlayerInfo = { s: playerTrack.s, d: playerTrack.d, along, pos: phys.pos };
    traffic.update(dt, pinfo, race.active ? race.rivals : []);
    const wasActive = race.active;
    const res = race.update(dt, pinfo, traffic.cars);
    if (race.state === 'racing' && phys.frozen && mode === 'drive') phys.frozen = false;
    const raceHud = $('race'), countEl = $('count');
    raceHud.hidden = !(race.state === 'racing' || race.state === 'countdown' || race.state === 'done');
    if (!raceHud.hidden) {
      $('rPos').textContent = `${race.position(playerTrack.s)}/3`;
      $('rLap').textContent = `${Math.min(race.laps, race.lap + 1)}/${race.laps}`;
      $('rTime').textContent = fmtTime(race.state === 'done' ? race.playerTime : race.timer);
    }
    countEl.hidden = race.state !== 'countdown' && !(race.state === 'racing' && race.timer < 0.8);
    if (!countEl.hidden) countEl.textContent = race.state === 'countdown' ? String(Math.ceil(race.countdown)) : 'GO!';
    if (wasActive && !race.active && race.state === 'done' && !resultShown) { /* waiting for rivals */ }
    if (res) {
      save.money += res.reward; save.races++; if (res.place === 1) save.wins++;
      writeSave(save); renderCash(); audio.cash();
      $('resPlace').textContent = `#${res.place}`;
      $('resTitle').textContent = res.place === 1 ? 'Menang! Raja jalanan malam ni.' : res.place === 2 ? 'Tempat kedua. Sikit lagi!' : 'Tempat ketiga. Pergi bengkel, upgrade dulu.';
      $('resRows').innerHTML = `<span>Masa anda</span><b>${fmtTime(res.time)}</b><span>Pusingan terbaik</span><b>${fmtTime(race.bestLap)}</b>`
        + res.order.map((n, i) => `<span>${i + 1}. ${n}</span><b>${['RM2,500', 'RM1,200', 'RM500'][i]}</b>`).join('')
        + `<span>Ganjaran</span><b style="color:var(--yel)">+RM${res.reward.toLocaleString('en-MY')}</b>`;
      $('results').hidden = false;
      resultShown = false;
    }

    // prompts
    act = findAct();
    let prompt = '';
    if (act) prompt = !act.key ? act.text : touch ? 'Ketik sini untuk ' + act.text : `Tekan <kbd>${act.key}</kbd> untuk ${act.text}`;
    promptEl.hidden = !prompt;
    if (prompt && promptEl.innerHTML !== prompt) promptEl.innerHTML = prompt;

    toastTimer -= dt;
    if (toastTimer <= 0) toastEl.classList.remove('on');

    // audio
    audio.update(dt, mode === 'photo' ? (photo.preset === 'rolling' ? 3100 : 850) : mode === 'garage' && dyno.on ? dyno.rpm : phys.rpm, mode === 'photo' ? 0.2 : phys.throttle, phys.boost,
      mode === 'drive' && surfaceRoad ? Math.max(phys.slipRear * (phys.kmh > 12 ? 1 : 0), phys.wheelspin * 0.8) : 0,
      tune.exhaust, spec.turbo > 0 || tune.stage >= 2, redlineOf(spec, tune));

    // camera
    if (mode === 'photo') { /* photo.update drives the camera */ } else if (mode === 'garage' && orbit) {
      orbit.target.set(phys.pos.x, 0.65, phys.pos.z);
      orbit.update();
    } else {
      const vel = Math.hypot(v.x, v.z);
      const velHead = Math.atan2(v.x, v.z);
      let want = phys.heading;
      if (vel > 4 && phys.vx > 0) { let dd = velHead - phys.heading; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); want = phys.heading + dd * 0.55; }
      let dh = want - camHead; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      camHead += dh * Math.min(1, dt * (camMode === 2 ? 20 : camMode === 3 ? 2.5 : 5));
      const dist = camMode === 1 ? 9.5 : 5.6 + phys.kmh * 0.008, hgt = camMode === 1 ? 3.6 : 1.9;
      if (camMode === 2) {
        // driver's seat (right-hand drive), looking down the road
        car.root.updateMatrixWorld();
        camera.position.copy(car.eye); car.body.localToWorld(camera.position);
        look.set(car.eye.x, car.eye.y - 0.12, car.eye.z + 10); car.body.localToWorld(look);
      } else if (camMode === 3) {
        // high top-down view for parking, rotated with the car
        const f = 1 - Math.exp(-dt * 6);
        camPos.set(phys.pos.x - Math.sin(camHead) * 5, 19, phys.pos.z - Math.cos(camHead) * 5);
        camera.position.lerp(camPos, f);
        look.set(phys.pos.x + Math.sin(camHead) * 1.5, 0, phys.pos.z + Math.cos(camHead) * 1.5);
      } else {
        camPos.set(phys.pos.x - Math.sin(camHead) * dist, hgt, phys.pos.z - Math.cos(camHead) * dist);
        camera.position.lerp(camPos, 1 - Math.exp(-dt * 10));
        look.set(phys.pos.x + Math.sin(camHead) * 3, 0.9, phys.pos.z + Math.cos(camHead) * 3);
      }
      if (onFoot) {
        let wd = walker.heading - camHead; wd = Math.atan2(Math.sin(wd), Math.cos(wd));
        camHead += wd * Math.min(1, dt * 4);
        const wp = walker.pos;
        camPos.set(wp.x - Math.sin(camHead) * 3.6, 2.1, wp.z - Math.cos(camHead) * 3.6);
        camera.position.lerp(camPos, 1 - Math.exp(-dt * 8));
        look.set(wp.x + Math.sin(camHead) * 1.6, 1.35, wp.z + Math.cos(camHead) * 1.6);
      }
      camera.lookAt(look);
      const fov = onFoot ? 58 : camMode === 2 ? 72 : camMode === 3 ? 50 : 62 + Math.min(16, phys.kmh * 0.075);
      if (Math.abs(camera.fov - fov) > 0.1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
    }

    // shadows follow the car
    tmp.set(-0.45, 0.42, 0.89).normalize();
    if (nightK > 0.5) tmp.set(0.5, 0.6, -0.6).normalize();
    const focus = mode === 'photo' ? car.root.position : onFoot ? walker.pos : phys.pos;
    world.sun.position.set(focus.x + tmp.x * 120, tmp.y * 120, focus.z + tmp.z * 120);
    world.sun.target.position.set(focus.x, 0, focus.z);
    world.update(dt, clock, camera.position);

    if (mode !== 'photo') {
      drawSpeedo();
      if (Math.floor(clock * 15) !== Math.floor((clock - dt) * 15)) drawMini();
    }
    if (quality === 'tinggi' || mode === 'photo') composer.render(dt); else renderer.render(scene, camera);
    if (shotReq) { shotReq = false; saveShot(); }
  };

  // handle for automated tests and the browser console
  (window as unknown as { kl: unknown }).kl = { scene, camera, get phys() { return phys; }, race, world, traffic, save, enterGarage, exitGarage, garage, switchCar, enterPhoto, exitPhoto, photo, composer, parking, startPark, exitPark, station, walker, toggleFoot, openFuel, closeFuel, get onFoot() { return onFoot; }, setCam: (m: number) => { camMode = m; car.setInterior(m === 2); }, get car() { return car; } };

  $('loading').hidden = true;
  requestAnimationFrame(frame);
  addEventListener('beforeunload', () => writeSave(save));
  setInterval(() => writeSave(save), 10000);
}

if (hot) hot.ready(boot);
else boot(null);
