import {
  BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Scene, Shape, ShapeGeometry, Vector3,
} from 'three';
import { CarModel } from '../vehicle/CarModel';
import { CarPhysics } from '../vehicle/CarPhysics';
import { carById, CarSpec, defaultTuning } from '../vehicle/TuningData';
import { canvas, tex } from '../world/Textures';

// Parking challenges in a car park south of the shops (lot centre O).
export const LOT = new Vector3(0, 0, -760);
const LW = 120, LD = 100; // lot size

type XZH = [number, number, number];
interface Level {
  name: string;
  hint: string;
  time: number;
  start: XZH;
  target: [number, number, number, number?]; // x, z, heading, optional extra bay length
  cars?: [number, number, number, string, string][]; // x, z, h, car id, paint
  cones?: [number, number][];
  walls?: [number, number, number, number, number][]; // x, z, h, width, length
}

const g = (x: number, z: number, h: number, id = 'merbok', paint = '#8a8f96'): [number, number, number, string, string] => [x, z, h, id, paint];
const row = (z: number, h: number, xs: number[], skip: number): [number, number, number, string, string][] =>
  xs.filter((_, i) => i !== skip).map((x, i) => g(x, z, h, ['merbok', 'rimau', 'pelanduk', 'saga'][i % 4], ['#c0c4c8', '#7a0c0c', '#f4c20d', '#1d3f8f', '#2c7a3f', '#111214'][i % 6]));
const coneLine = (x0: number, z0: number, x1: number, z1: number, step = 1.6): [number, number][] => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
  return Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n] as [number, number]);
};

export const LEVELS: Level[] = [
  { name: 'Asas', hint: 'Pandu terus masuk ke petak hijau.', time: 45, start: [0, -32, 0], target: [0, 0, 0],
    cars: row(0, 0, [-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1], 3) },
  { name: 'Mundur Masuk', hint: 'Lalu depan petak, kemudian undur (S) masuk.', time: 70, start: [-18, -4, Math.PI / 2], target: [0, 6, Math.PI],
    cars: row(6, Math.PI, [-8.1, -5.4, -2.7, 0, 2.7, 5.4, 8.1], 3), cones: coneLine(-22, -10, 22, -10) },
  { name: 'Selekoh 90°', hint: 'Ikut lorong kon, belok kanan, masuk petak.', time: 70, start: [-16, -34, 0], target: [14, 10, -Math.PI / 2],
    cones: [...coneLine(-19, -36, -19, 16), ...coneLine(-13, -36, -13, 4), ...coneLine(-19, 16, 6, 16), ...coneLine(-13, 4, 6, 4)],
    cars: [g(14, 12.7, -Math.PI / 2, 'rimau', '#7a0c0c'), g(14, 7.3, -Math.PI / 2, 'pelanduk', '#f4c20d')] },
  { name: 'Parking Selari', hint: 'Lalu sebelah, kemudian undur masuk celah antara dua kereta.', time: 80, start: [1, -26, 0], target: [5.6, 0, 0, 1.6],
    cars: [g(5.6, -6.2, 0, 'rimau', '#1d3f8f'), g(5.6, 6.2, 0, 'merbok', '#c0c4c8')], walls: [[7.6, 0, 0, 0.3, 30]] },
  { name: 'Slalom Kon', hint: 'Zig-zag antara kon tanpa langgar, kemudian parking.', time: 60, start: [0, -40, 0], target: [0, 20, 0],
    cones: [[-1.6, -30], [1.6, -24], [-1.6, -18], [1.6, -12], [-1.6, -6], [1.6, 0], [-1.6, 6]],
    cars: row(20, 0, [-5.4, -2.7, 0, 2.7, 5.4], 2) },
  { name: 'Tiang Sempit', hint: 'Petak sempit antara tiang. Undur masuk perlahan-lahan.', time: 80, start: [-14, -6, Math.PI / 2], target: [0, 4, Math.PI],
    walls: [[-1.55, 4, 0, 0.5, 0.5], [1.55, 4, 0, 0.5, 0.5], [-1.55, 8.5, 0, 0.5, 0.5], [1.55, 8.5, 0, 0.5, 0.5], [0, 7.6, 0, 9, 0.3]],
    cars: [g(-3.1, 4.3, Math.PI, 'saga', '#ebe6da'), g(3.1, 4.3, Math.PI, 'merbok', '#111214')], cones: coneLine(-20, -12, 20, -12) },
  { name: 'Garaj', hint: 'Pusing balik dalam ruang sempit, masuk garaj ke depan.', time: 90, start: [0, -2, Math.PI], target: [0, 9.5, 0],
    walls: [[-1.75, 9.5, 0, 0.2, 6], [1.75, 9.5, 0, 0.2, 6], [0, 12.6, 0, 3.7, 0.2]],
    cones: [...coneLine(-9, -14, -9, 6), ...coneLine(9, -14, 9, 6), ...coneLine(-9, -14, 9, -14), ...coneLine(-9, 6, -2.4, 6), ...coneLine(2.4, 6, 9, 6)] },
  { name: 'Pakar', hint: 'Slalom, belok, kemudian parking selari. Masa singkat!', time: 75, start: [-20, -40, 0], target: [17.6, 14, Math.PI / 2, 1.4],
    cones: [[-21.6, -32], [-18.4, -27], [-21.6, -22], [-18.4, -17], ...coneLine(-24, -10, -24, 18), ...coneLine(-24, 18, 26, 18)],
    cars: [g(11.6, 15.9, Math.PI / 2, 'seladang', '#111214'), g(23.6, 15.9, Math.PI / 2, 'rimau', '#7a0c0c')], walls: [[17.6, 18.2, 0, 30, 0.3]] },
];

interface Obb { x: number; z: number; h: number; hw: number; hl: number }
interface Cone { mesh: Mesh; x: number; z: number; down: boolean; vx: number; vz: number; t: number }

export interface ParkResult { win: boolean; stars: number; reward: number; reason: string; time: number; cones: number }

export class ParkingSystem {
  active = false;
  level = 0;
  timer = 0;
  hold = 0;
  coneHits = 0;
  state: 'idle' | 'play' | 'done' = 'idle';
  private lot = new Group();
  private course = new Group();
  private obbs: Obb[] = [];
  private cones: Cone[] = [];
  private targetMat = new MeshBasicMaterial({ color: 0x2bff88, transparent: true, opacity: 0.28, depthWrite: false });
  private target = { x: 0, z: 0, h: 0, w: 2, l: 5 };
  private coneGeo = new ConeGeometry(0.22, 0.7, 12).translate(0, 0.35, 0);
  private coneMat = new MeshStandardMaterial({ color: 0xff5a14, roughness: 0.6 });

  constructor(scene: Scene) {
    this.buildLot();
    this.lot.position.copy(LOT);
    scene.add(this.lot);
    this.course.position.copy(LOT);
    scene.add(this.course);
  }

  inLot(p: Vector3): boolean {
    return Math.abs(p.x - LOT.x) < LW / 2 + 15 && Math.abs(p.z - LOT.z) < LD / 2 + 15;
  }

  private buildLot(): void {
    const asphalt = tex(canvas(512, 512, c => {
      c.fillStyle = '#3a3a3e'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 12000; i++) { const v = 45 + Math.random() * 40; c.fillStyle = `rgb(${v},${v},${v + 3})`; c.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5); }
      for (let i = 0; i < 10; i++) {
        const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 70;
        const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,20,22,.3)'); gr.addColorStop(1, 'rgba(20,20,22,0)');
        c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }), true);
    asphalt.repeat.set(LW / 12, LD / 12);
    const ground = new Mesh(new PlaneGeometry(LW, LD).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: asphalt, roughness: 0.85 }));
    ground.position.y = 0.015;
    ground.receiveShadow = true;
    this.lot.add(ground);
    // kerb all round, painted yellow-black like Malaysian car parks
    const kerbTex = tex(canvas(64, 16, c => { c.fillStyle = '#f2c200'; c.fillRect(0, 0, 32, 16); c.fillStyle = '#1a1a1a'; c.fillRect(32, 0, 32, 16); }), true);
    kerbTex.repeat.set(LW / 2, 1);
    const kerbMat = new MeshStandardMaterial({ map: kerbTex, roughness: 0.8 });
    for (const [x, z, w, d] of [[0, LD / 2, LW, 0.3], [0, -LD / 2, LW, 0.3], [LW / 2, 0, 0.3, LD], [-LW / 2, 0, 0.3, LD]]) {
      const k = new Mesh(new BoxGeometry(w, 0.18, d), kerbMat);
      k.position.set(x, 0.09, z);
      this.lot.add(k);
    }
    // lamp posts and a sign
    const poleMat = new MeshStandardMaterial({ color: 0x8a8d92, metalness: 0.6, roughness: 0.4 });
    const headMat = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd9a0, emissiveIntensity: 1.5 });
    for (const x of [-LW / 2 + 2, LW / 2 - 2]) for (const z of [-30, 0, 30]) {
      const p = new Mesh(new CylinderGeometry(0.1, 0.14, 8, 8), poleMat);
      p.position.set(x, 4, z); this.lot.add(p);
      const h = new Mesh(new BoxGeometry(1.2, 0.15, 0.4), headMat);
      h.position.set(x - Math.sign(x) * 0.5, 8, z); this.lot.add(h);
    }
    const signTex = tex(canvas(512, 160, c => {
      c.fillStyle = '#1d4fa8'; c.fillRect(0, 0, 512, 160);
      c.fillStyle = '#fff'; c.font = 'bold 96px Chakra Petch'; c.textAlign = 'center'; c.fillText('P', 70, 118);
      c.font = 'bold 44px Chakra Petch'; c.textAlign = 'left'; c.fillText('TEMPAT LETAK', 140, 70); c.fillText('KERETA', 140, 122);
    }));
    const sign = new Mesh(new PlaneGeometry(4, 1.25), new MeshBasicMaterial({ map: signTex }));
    sign.position.set(0, 3.2, LD / 2 + 0.5); sign.rotation.y = Math.PI;
    this.lot.add(sign);
    for (const sx of [-1.9, 1.9]) { const p = new Mesh(new CylinderGeometry(0.06, 0.06, 3.2, 6), poleMat); p.position.set(sx, 1.6, LD / 2 + 0.55); this.lot.add(p); }
  }

  private lineMat = new MeshBasicMaterial({ color: 0xe9e9e2, transparent: true, opacity: 0.85, depthWrite: false });
  private paintBay(x: number, z: number, h: number, w: number, l: number, mat = this.lineMat, t = 0.12): void {
    const grp = new Group();
    for (const [px, pz, sw, sl] of [[-w / 2, 0, t, l], [w / 2, 0, t, l], [0, -l / 2, w, t], [0, l / 2, w, t]] as const) {
      const m = new Mesh(new PlaneGeometry(sw, sl).rotateX(-Math.PI / 2), mat);
      m.position.set(px, 0.03, pz);
      grp.add(m);
    }
    grp.position.set(x, 0, z); grp.rotation.y = h;
    this.course.add(grp);
  }

  private parked(id: string, paint: string): CarModel {
    const spec = carById(id);
    const m = new CarModel(spec, { ...defaultTuning(spec), paint, finish: 'metallic' }, false);
    m.pose(0, 0, 0, 0, 0);
    return m;
  }

  start(i: number, phys: CarPhysics, spec: CarSpec): void {
    this.clearCourse();
    const L = LEVELS[i];
    this.level = i;
    this.active = true;
    this.state = 'play';
    this.timer = L.time;
    this.hold = 0;
    this.coneHits = 0;
    // target bay sized to the player's car
    const [tx, tz, th] = L.target;
    const extra = L.target[3] ?? 0.8;
    this.target = { x: tx, z: tz, h: th, w: spec.W + 0.55, l: spec.L + extra };
    const fill = new Mesh(new PlaneGeometry(this.target.w, this.target.l).rotateX(-Math.PI / 2), this.targetMat);
    fill.position.set(tx, 0.035, tz); fill.rotation.y = th;
    this.course.add(fill);
    this.paintBay(tx, tz, th, this.target.w, this.target.l, new MeshBasicMaterial({ color: 0x2bff88 }), 0.16);
    // arrow showing which way the car must face
    const sh = new Shape();
    sh.moveTo(0, 0.7); sh.lineTo(0.5, 0); sh.lineTo(0.2, 0); sh.lineTo(0.2, -0.6); sh.lineTo(-0.2, -0.6); sh.lineTo(-0.2, 0); sh.lineTo(-0.5, 0); sh.closePath();
    const arrow = new Mesh(new ShapeGeometry(sh).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0x2bff88, transparent: true, opacity: 0.8, depthWrite: false }));
    arrow.geometry.rotateY(Math.PI); // shape +y -> world +z after rotateX
    arrow.position.set(tx, 0.04, tz); arrow.rotation.y = th;
    this.course.add(arrow);
    for (const [x, z, h, id, paint] of L.cars ?? []) {
      const m = this.parked(id, paint);
      m.root.position.set(x, 0, z); m.root.rotation.y = h;
      this.course.add(m.root);
      const s = carById(id);
      this.obbs.push({ x, z, h, hw: s.W / 2 + 0.02, hl: s.L / 2 + 0.02 });
      this.paintBay(x, z, h, s.W + 0.55, s.L + 0.8);
    }
    const wallMat = new MeshStandardMaterial({ color: 0x9a9993, roughness: 0.85 });
    for (const [x, z, h, w, l] of L.walls ?? []) {
      const m = new Mesh(new BoxGeometry(w, 1.4, l), wallMat);
      m.position.set(x, 0.7, z); m.rotation.y = h; m.castShadow = true;
      this.course.add(m);
      this.obbs.push({ x, z, h, hw: w / 2, hl: l / 2 });
    }
    for (const [x, z] of L.cones ?? []) {
      const mesh = new Mesh(this.coneGeo, this.coneMat);
      mesh.position.set(x, 0, z); mesh.castShadow = true;
      this.course.add(mesh);
      this.cones.push({ mesh, x, z, down: false, vx: 0, vz: 0, t: 0 });
    }
    const [sx, sz, sh2] = L.start;
    phys.place(LOT.x + sx, LOT.z + sz, sh2);
    phys.frozen = false;
  }

  private clearCourse(): void {
    this.course.traverse(o => { if (o instanceof Mesh && o.geometry !== this.coneGeo) o.geometry.dispose(); });
    this.course.clear();
    this.obbs = [];
    this.cones = [];
  }

  exit(): void {
    this.clearCourse();
    this.active = false;
    this.state = 'idle';
  }

  // player as three circles along the body; returns 'crash' on touching a car or wall
  collide(phys: CarPhysics, spec: CarSpec): { impact: number; crash: boolean } {
    let impact = 0, crash = false;
    const r = spec.W / 2, off = spec.L / 2 - r;
    const s = Math.sin(phys.heading), c = Math.cos(phys.heading);
    const lx = phys.pos.x - LOT.x, lz = phys.pos.z - LOT.z;
    for (const o of [-off, 0, off]) {
      const cx = lx + s * o, cz = lz + c * o;
      for (const b of this.obbs) {
        const bs = Math.sin(b.h), bc = Math.cos(b.h);
        const dx = cx - b.x, dz = cz - b.z;
        // into box frame: u along box right (bc, -bs), v along box forward (bs, bc)
        const u = dx * bc - dz * bs, v = dx * bs + dz * bc;
        const cu = Math.max(-b.hw, Math.min(b.hw, u)), cv = Math.max(-b.hl, Math.min(b.hl, v));
        let du = u - cu, dv = v - cv, d = Math.hypot(du, dv);
        let depth = r - d;
        if (d <= 1e-5) {
          // centre inside the box: push out along the shallowest side
          const pu = b.hw - Math.abs(u), pv = b.hl - Math.abs(v);
          if (pu < pv) { du = Math.sign(u) || 1; dv = 0; depth = pu + r; } else { du = 0; dv = Math.sign(v) || 1; depth = pv + r; }
          d = 1;
        }
        if (depth > 0 && d < r + 1) {
          const nu = du / d, nv = dv / d;
          const nx = nu * bc + nv * bs, nz = -nu * bs + nv * bc;
          phys.pos.x += nx * depth; phys.pos.z += nz * depth;
          impact = Math.max(impact, phys.hit(nx, nz, 0.2));
          crash = true;
        }
      }
      for (const k of this.cones) {
        if (k.down) continue;
        const dx = k.x - cx, dz = k.z - cz, d = Math.hypot(dx, dz);
        if (d < r + 0.22) {
          k.down = true; k.t = 0;
          const v = { x: 0, z: 0 }; phys.velocity(v);
          k.vx = v.x * 0.6 + dx * 0.5; k.vz = v.z * 0.6 + dz * 0.5;
          this.coneHits++;
        }
      }
    }
    // lot boundary kerb
    const lim = (v: number, h: number) => Math.max(-h + r, Math.min(h - r, v));
    const nx2 = lim(phys.pos.x - LOT.x, LW / 2), nz2 = lim(phys.pos.z - LOT.z, LD / 2);
    if (nx2 !== phys.pos.x - LOT.x || nz2 !== phys.pos.z - LOT.z) {
      const ddx = nx2 - (phys.pos.x - LOT.x), ddz = nz2 - (phys.pos.z - LOT.z), dd = Math.hypot(ddx, ddz);
      phys.pos.x = LOT.x + nx2; phys.pos.z = LOT.z + nz2;
      impact = Math.max(impact, phys.hit(ddx / dd, ddz / dd, 0.3));
    }
    return { impact, crash };
  }

  // 0..1 how well the car sits in the bay (1 = all four corners inside and aligned)
  fit(phys: CarPhysics, spec: CarSpec): { inside: boolean; aligned: boolean } {
    const t = this.target;
    const s = Math.sin(phys.heading), c = Math.cos(phys.heading);
    const ts = Math.sin(t.h), tc = Math.cos(t.h);
    let inside = true;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      // corner in world (lot frame): right = (c, -s)... left = (c, -s) * W/2? use left=(cos h, -sin h)
      const x = phys.pos.x - LOT.x + c * a * spec.W / 2 + s * b * spec.L / 2;
      const z = phys.pos.z - LOT.z - s * a * spec.W / 2 + c * b * spec.L / 2;
      const dx = x - t.x, dz = z - t.z;
      const u = dx * tc - dz * ts, v = dx * ts + dz * tc;
      if (Math.abs(u) > t.w / 2 || Math.abs(v) > t.l / 2) { inside = false; break; }
    }
    let dh = phys.heading - t.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    return { inside, aligned: Math.abs(dh) < 0.2 };
  }

  update(dt: number, phys: CarPhysics, spec: CarSpec, crash: boolean): ParkResult | null {
    for (const k of this.cones) if (k.down && k.t < 1) {
      k.t += dt * 2.5;
      k.mesh.rotation.x = Math.min(1, k.t) * Math.PI / 2 * 0.95;
      k.mesh.rotation.y = Math.atan2(k.vx, k.vz);
      k.x += k.vx * dt; k.z += k.vz * dt; k.vx *= 0.9; k.vz *= 0.9;
      k.mesh.position.set(k.x, 0.1 * Math.min(1, k.t), k.z);
    }
    if (this.state !== 'play') return null;
    const L = LEVELS[this.level];
    this.timer -= dt;
    const f = this.fit(phys, spec);
    this.targetMat.color.set(f.inside && f.aligned ? 0x2bff88 : f.inside ? 0xffd21f : 0x2bff88);
    this.targetMat.opacity = f.inside ? 0.45 : 0.22 + Math.sin(performance.now() / 300) * 0.06;
    if (f.inside && f.aligned && phys.speed < 0.4) this.hold += dt; else this.hold = Math.max(0, this.hold - dt * 2);
    const end = (win: boolean, reason: string): ParkResult => {
      this.state = 'done';
      phys.frozen = true;
      const used = L.time - Math.max(0, this.timer);
      let stars = 0;
      if (win) stars = this.coneHits === 0 && used < L.time * 0.6 ? 3 : this.coneHits <= 1 ? 2 : 1;
      const reward = win ? 150 + this.level * 100 + stars * 50 : 0;
      return { win, stars, reward, reason, time: used, cones: this.coneHits };
    };
    if (crash) return end(false, 'Langgar! Kereta atau dinding tak boleh disentuh.');
    if (this.coneHits > 3) return end(false, 'Terlalu banyak kon jatuh.');
    if (this.timer <= 0) return end(false, 'Masa tamat.');
    if (this.hold >= 1.2) return end(true, 'Parking cantik!');
    return null;
  }
}
