import {
  BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, Scene,
} from 'three';
import { asphaltTex, roofTex, signTex, wallTex } from './Textures';
import type { Box } from './Camp';
import { Soldier, SKINS } from '../player/Soldier';

// Public road south of the main gate, a small town (Pekan Seri Gajah) with a police station, community hall (flood relief
// centre), supply depot and shops, plus a police roadblock and some civilian traffic. All names are fictional.

export const TOWN = {
  roadEnd: 520,
  junction: 400,
  roadblock: { x: -2.5, z: 262 },
  depot: { x: 52, z: 424 },
  dewan: { x: -42, z: 424 },
  balai: { x: -42, z: 380 },
  mamak: { x: 36, z: 380 },
};
/** true when the point is on the public road / town (outside the camp fence) */
export const outsideCamp = (x: number, z: number) => z > 124.5;
/** speed limit at a point, km/h */
export function speedLimit(x: number, z: number): number {
  if (!outsideCamp(x, z)) return 30;
  if (z > 360 && z < 460 && Math.abs(x) < 90) return 50;
  return 80;
}

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);

export function sedan(color: number, police = false): Group {
  const g = new Group();
  const paint = std({ color, roughness: 0.35, metalness: 0.5 });
  const glass = std({ color: 0x1a2328, roughness: 0.1, metalness: 0.6 });
  const black = std({ color: 0x151515, roughness: 0.8 });
  const body = new Mesh(new BoxGeometry(1.75, 0.65, 4.3), paint); body.position.y = 0.6; body.castShadow = true; g.add(body);
  const cab = new Mesh(new BoxGeometry(1.55, 0.55, 2.2), glass); cab.position.set(0, 1.2, -0.2); g.add(cab);
  const roof = new Mesh(new BoxGeometry(1.5, 0.06, 1.8), paint); roof.position.set(0, 1.5, -0.25); g.add(roof);
  const wg = new CylinderGeometry(0.32, 0.32, 0.22, 14).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]]) { const w = new Mesh(wg, black); w.position.set(x, 0.32, z); g.add(w); }
  const lm = std({ color: 0xffffff, emissive: 0xfff3d0, emissiveIntensity: 2 });
  for (const sx of [-0.6, 0.6]) { const l = new Mesh(new PlaneGeometry(0.35, 0.14), lm); l.position.set(sx, 0.7, 2.16); g.add(l); }
  const tl = std({ color: 0xaa0000, emissive: 0xff2010, emissiveIntensity: 1.2 });
  for (const sx of [-0.6, 0.6]) { const l = new Mesh(new PlaneGeometry(0.3, 0.12), tl); l.position.set(sx, 0.72, -2.16); l.rotation.y = Math.PI; g.add(l); }
  if (police) {
    const stripe = new Mesh(new BoxGeometry(1.77, 0.16, 3.2), std({ color: 0x1d3a8a, roughness: 0.4 })); stripe.position.set(0, 0.65, 0); g.add(stripe);
    const bar = new Mesh(new BoxGeometry(1.0, 0.1, 0.25), std({ color: 0x2244ff, emissive: 0x2244ff, emissiveIntensity: 2 })); bar.position.set(0, 1.6, -0.25); g.add(bar);
    const red = new Mesh(new BoxGeometry(0.45, 0.11, 0.26), std({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 2 })); red.position.set(0.28, 1.6, -0.25); g.add(red);
  }
  return g;
}

function shop(scene: Scene, colliders: Box[], x: number, z: number, w: number, d: number, name: string, sub: string, wall: string, trim: string, face: 1 | -1, roof = '#8a3b26'): void {
  const g = new Group(); g.position.set(x, 0, z); scene.add(g);
  const h = 6.2;
  const body = new Mesh(new BoxGeometry(w, h, d), std({ map: wallTex(wall, trim), roughness: 0.9 })); body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const r = new Mesh(new BoxGeometry(w + 0.6, 0.3, d + 0.6), std({ map: roofTex(roof), roughness: 0.7 })); r.position.y = h + 0.15; g.add(r);
  // five-foot way canopy
  const can = new Mesh(new BoxGeometry(w, 0.15, 2.4), std({ color: 0xd8d2bf })); can.position.set(0, 3.1, face * (d / 2 + 1.2)); g.add(can);
  const sign = new Mesh(new PlaneGeometry(Math.min(w - 0.4, 9), 1.2), std({ map: signTex(name, sub, '#1c2a44'), emissive: 0xffffff, emissiveMap: signTex(name, sub, '#1c2a44'), emissiveIntensity: 0.25, roughness: 0.6 }));
  sign.position.set(0, 3.9, face * (d / 2 + 0.02)); if (face < 0) sign.rotation.y = Math.PI; g.add(sign);
  const door = new Mesh(new PlaneGeometry(2.2, 2.4), std({ color: 0x2a2f33, roughness: 0.3, metalness: 0.4 })); door.position.set(0, 1.2, face * (d / 2 + 0.03)); if (face < 0) door.rotation.y = Math.PI; g.add(door);
  colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
}

export interface Civ { s: Soldier; x: number; z: number; h: number; kind: 'awam' | 'polis'; name: string; walk?: [number, number][]; leg: number }
export interface Car { g: Group; lane: number; z: number; dir: 1 | -1; speed: number }

export interface Town {
  civs: Civ[];
  cars: Car[];
  update(dt: number, night: number, playerCar: { x: number; z: number } | null): void;
  setVisible(v: boolean): void;
}

export function buildTown(scene: Scene, colliders: Box[]): Town {
  const root = new Group(); scene.add(root);
  const asp = asphaltTex();
  const road = (w: number, d: number, x: number, z: number) => {
    const t = asp.clone(); t.needsUpdate = true; t.repeat.set(w / 6, d / 6);
    const m = new Mesh(new PlaneGeometry(w, d), std({ map: t, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; root.add(m);
  };
  const len = TOWN.roadEnd - 124;
  road(10, len, 0, 124 + len / 2);
  road(180, 9, 0, TOWN.junction);
  // lane markings: dashed centre line, solid edge lines
  const white = std({ color: 0xf4f4f0, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
  for (let z = 128; z < TOWN.roadEnd; z += 8) { const m = new Mesh(new PlaneGeometry(0.15, 4), white); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.02, z); root.add(m); }
  for (const sx of [-4.6, 4.6]) { const m = new Mesh(new PlaneGeometry(0.15, len), white); m.rotation.x = -Math.PI / 2; m.position.set(sx, 0.02, 124 + len / 2); root.add(m); }
  // street lamps
  const pole = std({ color: 0x777777, metalness: 0.6, roughness: 0.4 });
  const lampM = std({ color: 0xffe2a8, emissive: 0xffc870, emissiveIntensity: 0 });
  const lights: PointLight[] = [];
  for (let z = 150; z < TOWN.roadEnd; z += 40) {
    const p = new Mesh(new CylinderGeometry(0.08, 0.1, 7, 6), pole); p.position.set(6, 3.5, z); root.add(p);
    const arm = new Mesh(new BoxGeometry(2.2, 0.1, 0.1), pole); arm.position.set(5, 7, z); root.add(arm);
    const l = new Mesh(new BoxGeometry(0.6, 0.15, 0.3), lampM); l.position.set(4, 6.9, z); root.add(l);
    if (z % 80 === 70) { const pl = new PointLight(0xffc070, 0, 26, 1.6); pl.position.set(4, 6.5, z); root.add(pl); lights.push(pl); }
  }
  // speed limit signs
  const limitSign = (x: number, z: number, n: number, rot = 0) => {
    const tex = signTex(String(n), 'km/j', '#ffffff');
    const s = new Mesh(new CylinderGeometry(0.45, 0.45, 0.05, 20).rotateX(Math.PI / 2), [std({ color: 0xcc1111 }), std({ map: tex }), std({ color: 0xcc1111 })]);
    s.position.set(x, 2.2, z); s.rotation.y = rot; root.add(s);
    const p = new Mesh(new CylinderGeometry(0.04, 0.04, 2.2, 6), pole); p.position.set(x, 1.1, z); root.add(p);
  };
  limitSign(6, 112, 30, Math.PI); limitSign(-6, 132, 80); limitSign(-6, 352, 50); limitSign(6, 470, 50, Math.PI);
  // kilometre/town sign
  const ts = new Mesh(new PlaneGeometry(5, 1.4), std({ map: signTex('PEKAN SERI GAJAH', 'Selamat datang · 1 km', '#1d5a2e'), side: DoubleSide }));
  ts.position.set(-7, 3, 330); ts.rotation.y = Math.PI; root.add(ts);

  // town buildings
  const J = TOWN.junction;
  shop(root as unknown as Scene, colliders, 22, J - 18, 10, 12, 'KEDAI RUNCIT', 'Ah Seng & Anak-anak', '#f2e6c8', '#a8452d', 1);
  shop(root as unknown as Scene, colliders, 36, J - 18, 10, 12, 'RESTORAN MAMAK', 'Roti canai · Teh tarik 24 jam', '#f7f0dc', '#2b6b3a', 1);
  shop(root as unknown as Scene, colliders, 50, J - 18, 10, 12, 'KEDAI GUNTING', 'Potongan askar RM8', '#efe4cf', '#2c4a78', 1);
  shop(root as unknown as Scene, colliders, -42, J - 18, 18, 12, 'BALAI POLIS', 'Pekan Seri Gajah', '#f4f4f4', '#1d3a8a', 1, '#1d3a8a');
  shop(root as unknown as Scene, colliders, -42, J + 20, 20, 14, 'DEWAN ORANG RAMAI', 'Pusat Pemindahan Sementara', '#f1ead4', '#7a2b22', -1);
  shop(root as unknown as Scene, colliders, 52, J + 20, 18, 14, 'DEPOT BEKALAN DAERAH', 'Terima bekalan 0800-1800', '#d9d2bd', '#555555', -1, '#4c4c4c');
  // flood relief: tents and supply boxes outside the hall
  const tentM = std({ color: 0x3e6aa8, roughness: 0.8, side: DoubleSide });
  for (const tx of [-54, -46]) {
    const t = new Mesh(new ConeGeometry(2.4, 2.6, 4, 1, true), tentM); t.position.set(tx, 1.3, J + 9); t.rotation.y = Math.PI / 4; root.add(t);
  }
  for (let i = 0; i < 6; i++) { const b = new Mesh(new BoxGeometry(0.6, 0.45, 0.45), std({ color: 0xb08a55 })); b.position.set(-36 + (i % 3) * 0.7, 0.23 + Math.floor(i / 3) * 0.46, J + 10.5); root.add(b); }

  // police roadblock: cones, sign, parked patrol car
  const rb = TOWN.roadblock;
  const coneM = std({ color: 0xff6a14, roughness: 0.6 });
  for (let i = 0; i < 9; i++) { const c = new Mesh(new ConeGeometry(0.22, 0.7, 10), coneM); c.position.set(-0.3 + Math.sin(i) * 0.2, 0.35, rb.z - 14 + i * 3.4); root.add(c); }
  const rbs = new Mesh(new PlaneGeometry(4.2, 1.1), std({ map: signTex('SEKATAN JALAN RAYA', 'Polis · Perlahan', '#1d3a8a'), side: DoubleSide }));
  rbs.position.set(-6.5, 1.6, rb.z - 22); root.add(rbs);
  const pcar = sedan(0xf2f2f2, true); pcar.position.set(-7.5, 0, rb.z + 4); root.add(pcar);
  colliders.push({ minX: -8.4, maxX: -6.6, minZ: rb.z + 1.8, maxZ: rb.z + 6.2 });

  // civilians and police officers
  const civs: Civ[] = [];
  const add = (kind: Civ['kind'], name: string, x: number, z: number, h: number, shirt: number, pants: number, skin: number, walk?: [number, number][]) => {
    const s = new Soldier(root as unknown as Scene, SKINS[skin], 0x1c2a4a);
    s.setCivvies(shirt, pants, kind === 'polis');
    s.place(x, z, h); s.pose = kind === 'polis' ? 'senang' : 'bebas';
    civs.push({ s, x, z, h, kind, name, walk, leg: 0 });
  };
  add('polis', 'Sarjan Polis Faizal', rb.x - 3.2, rb.z, Math.PI / 2, 0x1c2a4a, 0x1c2a4a, 1);
  add('polis', 'Konstabel Mei Ling', rb.x - 3.2, rb.z - 5, Math.PI / 2, 0x1c2a4a, 0x1c2a4a, 0);
  add('polis', 'Inspektor Ravi', TOWN.balai.x + 3, TOWN.balai.z + 8, 0, 0x1c2a4a, 0x1c2a4a, 2);
  add('awam', 'Pak Long Hamid (Ketua Kampung)', TOWN.dewan.x + 4, TOWN.dewan.z - 9.5, Math.PI, 0xf2f2f2, 0x3a3a3a, 1);
  add('awam', 'Mak Cik Rosnah', TOWN.dewan.x - 2, TOWN.dewan.z - 10, Math.PI, 0xa83a6a, 0x2a2a6a, 1);
  add('awam', 'Encik Tan (pemilik kedai)', 22, J - 10.5, 0, 0x3a7ab8, 0x2a2a2a, 0);
  add('awam', 'Adik Aiman', 34, J - 9, 0.3, 0xf0c020, 0x1a3a7a, 1, [[30, J - 9], [44, J - 9]]);
  add('awam', 'Encik Muthu', 48, J - 10, -0.4, 0x7a3a2a, 0x3a3a3a, 2, [[48, J - 9.5], [60, J - 6], [48, J - 9.5]]);
  add('awam', 'Cik Farah', -30, J - 8, 0, 0x5aa85a, 0x2a2a2a, 1, [[-30, J - 8], [-10, J - 8]]);

  // civilian traffic (keep left: southbound uses +x lane)
  const cars: Car[] = [];
  const cols = [0xb8bcc2, 0x8e1b1b, 0x1d2a44, 0xeeeeee, 0x2a2a2a];
  for (let i = 0; i < 5; i++) {
    const g = sedan(cols[i]); root.add(g);
    const dir: 1 | -1 = i % 2 ? 1 : -1;
    cars.push({ g, lane: dir === 1 ? 2.4 : -2.4, z: 150 + i * 75, dir, speed: 11 + i });
  }

  return {
    civs, cars,
    update(dt, night, pc) {
      lampM.emissiveIntensity = night * 3;
      for (const l of lights) l.intensity = night * 30;
      for (const c of cars) {
        // slow down behind the roadblock and for the player's vehicle
        let v = c.speed;
        if (Math.abs(c.z - rb.z) < 25) v = Math.min(v, 5);
        if (pc && Math.abs(pc.x - c.lane) < 2.6 && (pc.z - c.z) * c.dir > 0 && (pc.z - c.z) * c.dir < 14) v = 0;
        c.z += c.dir * v * dt;
        if (c.z > TOWN.roadEnd) { c.dir = -1; c.lane = -2.4; c.z = TOWN.roadEnd; }
        if (c.z < 130) { c.dir = 1; c.lane = 2.4; c.z = 130; }
        c.g.position.set(c.lane, 0, c.z); c.g.rotation.y = c.dir === 1 ? 0 : Math.PI;
      }
      for (const v of civs) {
        if (v.walk) {
          const [tx, tz] = v.walk[v.leg];
          const dx = tx - v.s.pos.x, dz = tz - v.s.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.6) v.leg = (v.leg + 1) % v.walk.length;
          v.s.move(dt, dx / (d || 1) * 0.7, dz / (d || 1) * 0.7, false, null);
        }
        v.s.sync(dt);
      }
    },
    setVisible(v) { root.visible = v; },
  };
}
