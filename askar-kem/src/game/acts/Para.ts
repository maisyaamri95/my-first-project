import {
  BoxGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, PointsMaterial,
  BufferGeometry, Float32BufferAttribute, RingGeometry, SphereGeometry, Vector3,
} from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { TRACK } from '../../world/Camp';

// Kursus Asas Payung Terjun: static-line jump from a transport aircraft onto the
// drop zone in the middle of the running track. Steer the round canopy, then land.

const DZ = new Vector3(TRACK.cx, 0, TRACK.cz);
const ALT = 140;          // canopy opens at this height (compressed for play)
const PLANE_ALT = 180;

function transport(): Group {
  const g = new Group();
  const skin = new MeshStandardMaterial({ color: 0x5b6450, roughness: 0.6, metalness: 0.2 });
  const dark = new MeshStandardMaterial({ color: 0x2a2e26, roughness: 0.5 });
  const glass = new MeshStandardMaterial({ color: 0x15232b, roughness: 0.05, metalness: 0.8 });
  const body = new Mesh(new CylinderGeometry(2, 2, 22, 20).rotateX(Math.PI / 2), skin); g.add(body);
  const nose = new Mesh(new SphereGeometry(2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), skin); nose.scale.set(1, 1, 1.4); nose.position.z = 11; g.add(nose);
  const cock = new Mesh(new BoxGeometry(2.2, 0.6, 1.2), glass); cock.position.set(0, 1.3, 11.6); cock.rotation.x = -0.4; g.add(cock);
  const tail = new Mesh(new CylinderGeometry(2, 0.6, 9, 20).rotateX(-Math.PI / 2), skin); tail.position.set(0, 0.9, -15.3); tail.rotation.x = 0.12; g.add(tail);
  const fin = new Mesh(new BoxGeometry(0.3, 6.5, 4.5), skin); fin.position.set(0, 4.5, -18); fin.rotation.x = -0.3; g.add(fin);
  const stab = new Mesh(new BoxGeometry(12, 0.25, 3), skin); stab.position.set(0, 1.6, -18.5); g.add(stab);
  const wing = new Mesh(new BoxGeometry(40, 0.45, 4.2), skin); wing.position.set(0, 2.1, 1.5); g.add(wing);
  const props: Mesh[] = [];
  for (const x of [-12, -6, 6, 12]) {
    const eng = new Mesh(new CylinderGeometry(0.7, 0.8, 4, 14).rotateX(Math.PI / 2), skin); eng.position.set(x, 1.5, 3.6); g.add(eng);
    const prop = new Mesh(new BoxGeometry(4.2, 0.25, 0.08), dark); prop.position.set(x, 1.5, 5.7); g.add(prop); props.push(prop);
  }
  g.userData.props = props;
  // open side door with a red/green jump light
  const door = new Mesh(new BoxGeometry(0.1, 2, 1.1), new MeshBasicMaterial({ color: 0x050505 })); door.position.set(2.02, -0.4, -6); g.add(door);
  return g;
}

function canopy(): Group {
  const g = new Group();
  const cloth = new MeshStandardMaterial({ color: 0x4f5a39, roughness: 0.85, side: DoubleSide });
  const dome = new Mesh(new SphereGeometry(3.4, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), cloth); dome.scale.set(1, 0.55, 1); dome.position.y = 6.2; dome.castShadow = true; g.add(dome);
  const vent = new Mesh(new CircleGeometry(0.35, 12), new MeshBasicMaterial({ color: 0x1a1a1a, side: DoubleSide })); vent.rotation.x = -Math.PI / 2; vent.position.y = 8.08; g.add(vent);
  const line = new MeshBasicMaterial({ color: 0xd9d6c8 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const top = new Vector3(Math.cos(a) * 3.1, 6.1, Math.sin(a) * 3.1), bot = new Vector3(Math.cos(a) * 0.18, 1.6, Math.sin(a) * 0.12);
    const len = top.distanceTo(bot);
    const l = new Mesh(new CylinderGeometry(0.008, 0.008, len, 3), line);
    l.position.copy(top).add(bot).multiplyScalar(0.5); l.lookAt(top); l.rotateX(Math.PI / 2); g.add(l);
  }
  g.visible = false;
  return g;
}

type Phase = 'brief' | 'door' | 'fall' | 'canopy' | 'flare' | 'down';

export class ParaAct implements Activity {
  readonly id = 'para' as const;
  readonly name = 'Kursus Asas Payung Terjun';
  ownsCamera = true;
  private plane = transport();
  private chute = canopy();
  private dz = new Group();
  private smoke!: Points;
  private phase: Phase = 'brief';
  private t = 0;
  private planeX = -260;
  private greenAt = 0;
  private hooked = false;
  private exitLate = 0;
  private pos = new Vector3();
  private vel = new Vector3();
  private heading = Math.PI / 2;
  private alt = PLANE_ALT;
  private twist = 0;
  private checked = false;
  private flareT = -1;
  private landing = '';
  private wind = new Vector3(0.9, 0, 0.5);
  private hudEl!: HTMLElement;
  private pending: string | null = null;
  private camPos = new Vector3();

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    for (const n of c.npcs) n.root.visible = false;
    c.player.setDress('tempur'); c.player.pack.visible = true; c.player.rifle.visible = false;
    c.scene.add(this.plane, this.chute, this.dz);
    // drop zone: white cross panels, ring and orange smoke
    const white = new MeshBasicMaterial({ color: 0xf4f1e8 });
    for (const [w, d] of [[10, 1.6], [1.6, 10]]) { const p = new Mesh(new BoxGeometry(w, 0.05, d), white); p.position.set(DZ.x, 0.05, DZ.z); this.dz.add(p); }
    const ring = new Mesh(new RingGeometry(14.5, 15.5, 48), new MeshBasicMaterial({ color: 0xffd21f, side: DoubleSide, transparent: true, opacity: 0.7 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(DZ.x, 0.06, DZ.z); this.dz.add(ring);
    const N = 80, pts: number[] = [];
    for (let i = 0; i < N; i++) pts.push(DZ.x + 18, i * 0.25, DZ.z + 12);
    const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(pts, 3));
    this.smoke = new Points(sg, new PointsMaterial({ color: 0xff8a2a, size: 2.2, transparent: true, opacity: 0.55, depthWrite: false }));
    this.dz.add(this.smoke);
    this.greenAt = 9 + Math.random() * 2;
    // green light comes on when the door is ~90 m short of the drop zone (wind and throw carry you in)
    this.planeX = DZ.x - 90 + 6 - 52 * this.greenAt;
    this.plane.position.set(this.planeX, PLANE_ALT, DZ.z - 6);
    this.plane.rotation.y = Math.PI / 2;
    this.hudEl = el(`<div class="act-run">
      <div class="pill big"><small>Ketinggian</small><b id="paA">${PLANE_ALT} m</b></div>
      <div class="pill big"><small>Ke zon terjun</small><b id="paD">-</b></div>
      <div class="pill big"><small>Terjunan</small><b>${c.save.paraJumps + 1}/3</b></div>
      <div class="pill big" id="paL" style="min-width:120px"><small>Lampu pintu</small><b style="color:#ff3b2f">MERAH</b></div>
      <p class="hint" id="paH">Jurulatih: "Berdiri! Kaitkan tali statik!" Tekan <b>E</b></p>
    </div>`);
    c.hud.appendChild(this.hudEl);
    if (c.input.touch) {
      padBtn(c, 'KIRI', () => { this.pending = 'L'; }, 'sm');
      padBtn(c, 'E / PERIKSA', () => { this.pending = 'E'; }, 'sm');
      padBtn(c, 'TERJUN / MENDARAT', () => { this.pending = 'J'; }, 'hot');
      padBtn(c, 'KANAN', () => { this.pending = 'R'; }, 'sm');
    }
    this.phase = 'door'; this.t = 0;
    c.sfx.say('Berdiri. Kaitkan tali statik', 1);
  }

  private hint(h: string): void { (this.hudEl.querySelector('#paH') as HTMLElement).innerHTML = h; }
  private light(green: boolean | null): void {
    (this.hudEl.querySelector('#paL') as HTMLElement).innerHTML = green === null ? '<small>Payung</small><b style="color:#3ee07a">TERBUKA</b>'
      : `<small>Lampu pintu</small><b style="color:${green ? '#3ee07a' : '#ff3b2f'}">${green ? 'HIJAU' : 'MERAH'}</b>`;
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input, pl = c.player;
    this.t += dt;
    for (const n of c.npcs) n.root.visible = false;
    const pend = this.pending; this.pending = null;
    const pE = inp.pressed('KeyE') || pend === 'E';
    const pJ = inp.pressed('Space') || pend === 'J';
    const steer = (inp.down('KeyA', 'ArrowLeft') || pend === 'L' ? 1 : 0) - (inp.down('KeyD', 'ArrowRight') || pend === 'R' ? 1 : 0) + (inp.joyX ? -inp.joyX : 0);
    const fwd = (inp.down('KeyW', 'ArrowUp') ? 1 : 0) - (inp.down('KeyS', 'ArrowDown') ? 1 : 0) + (inp.joyY || 0);
    // aircraft keeps flying east across the camp
    this.planeX += 52 * dt;
    this.plane.position.x = this.planeX;
    for (const p of this.plane.userData.props as Mesh[]) p.rotation.z += dt * 40;

    if (this.phase === 'door') {
      c.sfx.air(1, 0.4);
      const door = new Vector3(this.planeX - 6, PLANE_ALT - 0.4, DZ.z - 6 + 2.05);
      pl.root.visible = false;
      c.camera.position.set(door.x - 1.5, door.y + 0.6, door.z - 1.4);
      c.camera.lookAt(door.x + 2, door.y - 14, door.z + 18);
      if (!this.hooked && pE) { this.hooked = true; c.sfx.ok(); this.hint('"Periksa peralatan!… Sedia di pintu!" Tunggu lampu <b style="color:#3ee07a">HIJAU</b>, kemudian tekan <b>SPACE</b> untuk terjun'); }
      if (this.t > this.greenAt) {
        this.light(true);
        if (this.t - this.greenAt < 0.1) c.sfx.say('Pergi!', 1.2);
      }
      if (pJ) {
        if (!this.hooked) { this.hint('Tali statik belum dikait! Tekan <b>E</b> dahulu.'); c.sfx.bad(); }
        else if (this.t < this.greenAt) { this.exitLate = -1; this.hint('Lampu masih MERAH! Jangan terjun.'); c.sfx.bad(); }
        else this.jump(door);
      }
      if (this.hooked && this.t > this.greenAt + 4) this.jump(door);
    } else if (this.phase === 'fall') {
      c.sfx.air(Math.max(0, 1 - this.t / 2), 1);
      const n = Math.floor(this.t / 0.7) + 1;
      if (n <= 4) this.hint(`<b class="huge" style="font-size:44px">${['Satu ribu', 'Dua ribu', 'Tiga ribu', 'Empat ribu'][n - 1]}…</b>`);
      else if (!this.checked) this.hint('<b>PERIKSA PAYUNG!</b> Tekan <b>E</b> dan dongak ke atas');
      this.vel.y -= 9.8 * dt; this.vel.multiplyScalar(1 - dt * 0.4);
      this.pos.addScaledVector(this.vel, dt);
      this.alt = this.pos.y;
      if (this.t > 2.0) { this.chute.visible = true; const k = clamp((this.t - 2) / 0.8, 0.05, 1); this.chute.scale.set(k, 1, k); }
      if (this.t > 2.8 && (pE || this.t > 5.2)) {
        this.checked = pE;
        if (!pE) { c.toast('Tidak memeriksa payung! Markah ditolak.'); }
        this.twist = Math.random() < 0.3 ? 6 : 0;
        if (this.twist) { c.toast('TALI TERBELIT! Tekan A dan D berselang-seli (kayuh) untuk lepaskan.'); c.sfx.bad(); }
        else c.sfx.ok();
        this.phase = 'canopy'; this.t = 0; this.light(null);
        this.vel.set(0, 0, 0);
      }
      this.cam(dt, 7, 3);
    } else if (this.phase === 'canopy' || this.phase === 'flare') {
      c.sfx.air(0, 0.25);
      if (this.twist > 0) {
        if ((inp.pressed('KeyA') || inp.pressed('KeyD') || pend === 'L' || pend === 'R')) { this.twist--; c.sfx.beep(600 + this.twist * 60); if (!this.twist) { c.toast('Tali terlerai. Kawal payung!'); c.sfx.ok(); } }
        this.heading += dt * 2.5;
        this.hint(`Tali terbelit! Kayuh <b>A</b>/<b>D</b> berselang-seli (${this.twist} lagi)`);
      } else {
        this.heading += steer * dt * 0.9;
        const d = Math.round(Math.hypot(this.pos.x - DZ.x, this.pos.z - DZ.z));
        if (this.phase === 'canopy') this.hint(`Kemudi <b>A / D</b>, <b>W</b> laju, <b>S</b> perlahan. Angin dari barat daya. Sasar silang putih (${d} m)`);
      }
      const spd = 4.2 + fwd * 1.6;
      const sink = this.twist ? 7 : 4.6 - (fwd < 0 ? 0.6 : 0);
      this.pos.x += (Math.sin(this.heading) * spd + this.wind.x) * dt;
      this.pos.z += (Math.cos(this.heading) * spd + this.wind.z) * dt;
      this.pos.y -= sink * dt * (this.phase === 'flare' ? 0.45 : 1);
      this.alt = this.pos.y;
      if (this.alt < 8 && this.phase === 'canopy') { this.phase = 'flare'; this.hint('<b>SEDIA MENDARAT!</b> Kaki rapat, lutut bengkok. Tekan <b>SPACE</b> pada ~2 m'); }
      if (this.phase === 'flare' && pJ && this.flareT < 0) this.flareT = this.alt;
      if (this.alt <= 0) { this.pos.y = 0; this.land(); }
      this.cam(dt, 11, 7.5);
    } else if (this.phase === 'down') {
      c.sfx.air(0, 0);
      this.chute.position.y -= dt * 1.5; this.chute.rotation.z = Math.min(1.4, this.chute.rotation.z + dt * 0.8);
      this.cam(dt, 7, 2.5);
      if (this.t > 3.2) return this.finish();
    }

    // soldier and canopy follow the body position
    if (this.phase !== 'door') {
      pl.root.visible = true;
      pl.pos.set(this.pos.x, 0, this.pos.z); pl.heading = pl.targetHeading = this.heading; pl.speed = 0;
      pl.pose = this.phase === 'down' ? 'bebas' : this.phase === 'fall' && this.t < 2 ? 'sedia' : 'naik';
      pl.sync(dt);
      pl.root.position.y = this.pos.y;
      if (this.phase !== 'down') { this.chute.position.set(this.pos.x, this.pos.y, this.pos.z); this.chute.rotation.y = this.heading; this.chute.rotation.z = this.twist ? Math.sin(this.t * 6) * 0.08 : steer * 0.12; }
    }
    // HUD
    (this.hudEl.querySelector('#paA') as HTMLElement).textContent = `${Math.max(0, Math.round(this.phase === 'door' ? PLANE_ALT : this.alt))} m`;
    const ref = this.phase === 'door' ? new Vector3(this.planeX - 6, 0, DZ.z) : this.pos;
    (this.hudEl.querySelector('#paD') as HTMLElement).textContent = `${Math.round(Math.hypot(ref.x - DZ.x, ref.z - DZ.z))} m`;
    // smoke drifts with the wind
    const sp = this.smoke.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) { const y = (sp.getY(i) + dt * 2.5) % 20; sp.setXYZ(i, DZ.x + 18 + y * this.wind.x * 0.8 + Math.sin(i) * 0.3, y, DZ.z + 12 + y * this.wind.z * 0.8); }
    sp.needsUpdate = true;
    return null;
  }

  private jump(door: Vector3): void {
    this.exitLate = Math.max(0, this.t - this.greenAt);
    this.pos.copy(door).add(new Vector3(0.5, -1, 0.6));
    this.vel.set(14, 0, 1);
    this.heading = Math.PI / 2;
    this.phase = 'fall'; this.t = 0;
    this.c.sfx.whistle();
    // canopy opens lower than the aircraft: drop the body to the opening height quickly
    this.pos.y = ALT + 30;
  }

  private land(): void {
    const c = this.c;
    const good = this.flareT > 0.8 && this.flareT < 3.6;
    this.landing = good ? 'Pendaratan payung terjun (PLF) sempurna' : this.flareT < 0 ? 'Tak bersedia: mendarat keras' : this.flareT >= 3.6 ? 'Terlalu awal: kaki lurus semasa mencecah tanah' : 'Terlalu lewat: mendarat keras';
    c.sfx.stamp(); if (!good) c.sfx.bad();
    this.phase = 'down'; this.t = 0;
    this.hint(this.landing);
  }

  private cam(dt: number, back: number, up: number): void {
    const cam = this.c.camera, h = this.heading;
    this.camPos.set(this.pos.x - Math.sin(h) * back + Math.cos(h) * 2, this.pos.y + up, this.pos.z - Math.cos(h) * back - Math.sin(h) * 2);
    cam.position.lerp(this.camPos, 1 - Math.exp(-dt * 4));
    cam.lookAt(this.pos.x + Math.sin(h) * 4, Math.max(0.5, this.pos.y + (this.phase === 'canopy' || this.phase === 'flare' ? 2.5 : 1)), this.pos.z + Math.cos(h) * 4);
  }

  private finish(): Result {
    const d = Math.hypot(this.pos.x - DZ.x, this.pos.z - DZ.z);
    const good = this.landing.startsWith('Pendaratan');
    let score = clamp(100 - d * 2.2, 10, 100);
    if (!good) score -= 25;
    if (!this.checked) score -= 10;
    if (this.exitLate > 1.5) score -= 10;
    score = Math.round(clamp(score, 0, 100));
    const pass = score >= 50 && d < 60;
    const jumps = this.c.save.paraJumps + (pass ? 1 : 0);
    const res: Result = {
      score,
      title: pass ? `Terjunan ${jumps}/3 berjaya` : 'Terjunan tidak diterima',
      lines: [`Jarak dari silang zon terjun: <b>${Math.round(d)} m</b>`, this.landing, `Keluar pintu: ${this.exitLate < 0.8 ? 'pantas' : this.exitLate.toFixed(1) + ' s selepas lampu hijau'}${this.checked ? '' : ' · tidak memeriksa payung'}`,
        pass ? (jumps >= 3 ? 'Tiga terjunan selesai: anda layak memakai <b>Sayap Payung Terjun</b>.' : `Perlu ${3 - jumps} terjunan lagi (satu sehari) di Pejabat Kerjaya.`) : 'Ulang terjunan esok.'],
      stats: { kecergasan: pass ? 2 : 0, disiplin: pass ? 1 : -1 },
      energy: 20,
    };
    return res;
  }

  end(): void {
    const c = this.c;
    c.scene.remove(this.plane, this.chute, this.dz);
    c.sfx.air(0, 0);
    c.player.pack.visible = false; c.player.root.position.y = 0; c.player.root.visible = true;
    c.npcs.forEach(n => { n.root.visible = true; });
  }
}
