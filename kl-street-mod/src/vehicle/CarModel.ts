import {
  AdditiveBlending, BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry,
  Shape, TorusGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CarSpec, Tuning } from './TuningData';
import { carbonTex, glowTex, plateTex } from '../world/Textures';

const geoCache = new Map<string, BufferGeometry>();
function cachedGeo(key: string, make: () => BufferGeometry): BufferGeometry {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}

// shape x = forward, y = up; extrude across the car and turn so x -> model +z
function extrude(shape: Shape, width: number, bevel: number): BufferGeometry {
  const g = new ExtrudeGeometry(shape, {
    depth: width - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 10,
  });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function bodyGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('body:' + spec.id, () => {
    const s = new Shape();
    const R = spec.rw + 0.05, xf = spec.wb / 2, xr = -spec.wb / 2, yb = spec.bottom, yc = spec.rw;
    const up = spec.upper;
    s.moveTo(up[up.length - 1][0], yb);
    s.lineTo(xr - R, yb); s.lineTo(xr - R, yc);
    s.absarc(xr, yc, R, Math.PI, 0, true);
    s.lineTo(xr + R, yb); s.lineTo(xf - R, yb); s.lineTo(xf - R, yc);
    s.absarc(xf, yc, R, Math.PI, 0, true);
    s.lineTo(xf + R, yb);
    for (const [x, y] of up) s.lineTo(x, y);
    s.closePath();
    return extrude(s, spec.W, 0.06);
  });
}

function cabinGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('cabin:' + spec.id, () => {
    const s = new Shape(spec.cabin.map(([x, y]) => new Vector2(x, y)));
    return extrude(s, spec.W - 0.24, 0.05);
  });
}

function roofGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('roof:' + spec.id, () => {
    const [, c1, c2] = spec.cabin;
    const s = new Shape([
      new Vector2(c1[0] + 0.02, c1[1] - 0.03), new Vector2(c2[0] - 0.02, c2[1] - 0.03),
      new Vector2(c2[0] - 0.02, c2[1] + 0.07), new Vector2(c1[0] + 0.02, c1[1] + 0.07),
    ]);
    return extrude(s, spec.W - 0.26, 0.04);
  });
}

function bar(p1: [number, number], p2: [number, number], x: number, thick: number, wide: number): BufferGeometry {
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], len = Math.hypot(dx, dy);
  const g = new BoxGeometry(thick, len, wide);
  g.rotateX(Math.atan2(dx, dy)); // tilt the y-axis toward +z
  g.translate(x, (p1[1] + p2[1]) / 2, (p1[0] + p2[0]) / 2);
  return g;
}

function pillarGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('pillars:' + spec.id, () => {
    const [c0, c1, c2, c3] = spec.cabin;
    const parts: BufferGeometry[] = [];
    const x = spec.W / 2 - 0.115;
    const midTop: [number, number] = [(c1[0] + c2[0]) / 2 - 0.15, (c1[1] + c2[1]) / 2];
    const midBot: [number, number] = [midTop[0], (c0[1] + c3[1]) / 2];
    for (const sx of [1, -1]) {
      parts.push(bar(c0, c1, sx * x, 0.03, 0.09));
      parts.push(bar(c2, c3, sx * x, 0.03, 0.16));
      parts.push(bar(midBot, midTop, sx * x, 0.03, 0.08));
    }
    return mergeGeometries(parts)!;
  });
}

function tireWidth(spec: CarSpec, t: Tuning): number {
  const base = t.tire === 'semislick' ? 0.235 : t.tire === 'drift' ? 0.215 : 0.185;
  return base * (spec.W / 1.66) + (t.rimSize - 14) * 0.006;
}

function tireGeo(rw: number, rimR: number, w: number): BufferGeometry {
  return cachedGeo(`tire:${rw}:${rimR.toFixed(3)}:${w.toFixed(3)}`, () => {
    const h = w / 2, e = 0.035;
    const pts = [
      new Vector2(rimR, -h * 0.92), new Vector2(rw - e, -h), new Vector2(rw, -h + e),
      new Vector2(rw, h - e), new Vector2(rw - e, h), new Vector2(rimR, h * 0.92),
    ];
    const g = new LatheGeometry(pts, 30);
    g.rotateZ(Math.PI / 2);
    return g;
  });
}

// rim facing +x, axle along x
function rimGeo(style: string, rimR: number, w: number): BufferGeometry {
  return cachedGeo(`rim:${style}:${rimR.toFixed(3)}:${w.toFixed(3)}`, () => {
    const parts: BufferGeometry[] = [];
    const barrel = new CylinderGeometry(rimR, rimR, w * 0.86, 28, 1, true);
    barrel.rotateZ(Math.PI / 2);
    parts.push(barrel);
    const lip = new TorusGeometry(rimR, 0.013, 6, 28);
    lip.rotateY(Math.PI / 2); lip.translate(w * 0.43, 0, 0);
    parts.push(lip);
    const face = w * 0.3;
    const hub = new CylinderGeometry(0.055, 0.065, 0.06, 14);
    hub.rotateZ(Math.PI / 2); hub.translate(face + 0.02, 0, 0);
    parts.push(hub);
    const spoke = (n: number, thick: number, wide: number, tilt: number, len = rimR * 0.92) => {
      for (let i = 0; i < n; i++) {
        const b = new BoxGeometry(thick, len, wide);
        b.rotateX(tilt);
        b.translate(face, len / 2 + 0.03, 0);
        b.rotateX(i * Math.PI * 2 / n);
        parts.push(b);
      }
    };
    if (style === 'steelie') {
      const disc = new CylinderGeometry(rimR * 0.97, rimR * 0.97, 0.02, 28);
      disc.rotateZ(Math.PI / 2); disc.translate(face - 0.03, 0, 0);
      parts.push(disc);
      const cap = new CylinderGeometry(rimR * 0.55, rimR * 0.62, 0.05, 24);
      cap.rotateZ(Math.PI / 2); cap.translate(face, 0, 0);
      parts.push(cap);
    } else if (style === 'spoke5') {
      spoke(5, 0.04, 0.075, 0);
    } else if (style === 'spoke6') {
      spoke(6, 0.035, 0.05, 0);
      const ring = new TorusGeometry(rimR * 0.92, 0.012, 5, 28);
      ring.rotateY(Math.PI / 2); ring.translate(face, 0, 0);
      parts.push(ring);
    } else {
      spoke(10, 0.016, 0.02, 0.42, rimR * 0.98);
      spoke(10, 0.016, 0.02, -0.42, rimR * 0.98);
      const ring = new TorusGeometry(rimR * 0.95, 0.014, 5, 28);
      ring.rotateY(Math.PI / 2); ring.translate(face, 0, 0);
      parts.push(ring);
    }
    return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!;
  });
}

interface Wheel { pivot: Group; camber: Group; spin: Group; side: number; front: boolean }

const darkMat = new MeshStandardMaterial({ color: 0x111113, roughness: 0.8 });
const tireMat = new MeshStandardMaterial({ color: 0x151515, roughness: 0.92 });
const chromeMat = new MeshStandardMaterial({ color: 0xdddddd, metalness: 1, roughness: 0.18 });
const discMat = new MeshStandardMaterial({ color: 0x8a8a90, metalness: 0.8, roughness: 0.35 });
const carbonMat = new MeshStandardMaterial({ map: carbonTex(), roughness: 0.35, metalness: 0.3 });
export const headMat = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 0.4 });

export class CarModel {
  root = new Group();
  body = new Group();
  paint: MeshPhysicalMaterial;
  glass: MeshPhysicalMaterial;
  tail: MeshStandardMaterial;
  rimMat = new MeshStandardMaterial({ metalness: 0.85, roughness: 0.3, side: DoubleSide });
  caliperMat = new MeshStandardMaterial({ color: 0x777777, roughness: 0.5 });
  wheels: Wheel[] = [];
  kit = new Group();
  flame: Mesh;
  flameGlow: Mesh;
  exhaust = new Group();
  glow: Mesh;
  exhaustLocal = new Vector3();
  private tuneKey = '';

  constructor(public spec: CarSpec, t: Tuning, public detail = true) {
    this.paint = new MeshPhysicalMaterial({ color: t.paint });
    this.glass = new MeshPhysicalMaterial({ color: 0x0b1016, metalness: 0.4, roughness: 0.06, transparent: true, clearcoat: 1 });
    this.tail = new MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0.5 });
    this.root.add(this.body);

    const body = new Mesh(bodyGeo(spec), this.paint);
    body.castShadow = true;
    this.body.add(body);
    const cabin = new Mesh(cabinGeo(spec), this.glass);
    this.body.add(cabin);
    const roof = new Mesh(roofGeo(spec), this.paint);
    roof.castShadow = true;
    this.body.add(roof);
    this.body.add(new Mesh(pillarGeo(spec), this.paint));

    // under-tray so you can't see through the arches
    const floor = new Mesh(new BoxGeometry(spec.W - 0.2, 0.05, spec.L - 0.5), darkMat);
    floor.position.y = spec.bottom + 0.03;
    this.body.add(floor);

    const fx = spec.upper[1][0] + 0.045, rx = spec.upper[spec.upper.length - 2][0] - 0.045;
    for (const sx of [1, -1]) {
      const hl = new Mesh(new BoxGeometry(0.34, 0.11, 0.05), headMat);
      hl.position.set(sx * (spec.W / 2 - 0.3), spec.headY, fx);
      this.body.add(hl);
      const tl = new Mesh(new BoxGeometry(0.3, 0.1, 0.05), this.tail);
      tl.position.set(sx * (spec.W / 2 - 0.25), spec.tailY, rx);
      this.body.add(tl);
    }
    const grille = new Mesh(new BoxGeometry(spec.W * 0.42, 0.12, 0.04), darkMat);
    grille.position.set(0, spec.headY - 0.03, fx);
    this.body.add(grille);
    const intake = new Mesh(new BoxGeometry(spec.W * 0.6, 0.08, 0.04), darkMat);
    intake.position.set(0, spec.bottom + 0.14, spec.upper[0][0] + 0.04);
    this.body.add(intake);

    if (detail) {
      for (const sx of [1, -1]) {
        const mir = new Mesh(new BoxGeometry(0.13, 0.08, 0.07), this.paint);
        mir.position.set(sx * (spec.W / 2 + 0.03), spec.cabin[0][1] + 0.1, spec.cabin[0][0] - 0.18);
        this.body.add(mir);
      }
    }

    // exhaust + flame
    this.exhaust.position.set(-(spec.W / 2 - 0.35), spec.bottom + 0.06, rx - 0.02);
    this.body.add(this.exhaust);
    this.flame = new Mesh(new ConeGeometry(0.07, 0.45, 8, 1, true),
      new MeshBasicMaterial({ color: 0xff8a1e, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false }));
    this.flame.geometry.rotateX(-Math.PI / 2);
    this.flame.geometry.translate(0, 0, -0.32);
    this.flame.visible = false;
    this.exhaust.add(this.flame);
    this.flameGlow = new Mesh(new PlaneGeometry(0.9, 0.9),
      new MeshBasicMaterial({ map: glowTex(), color: 0xff7a1a, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    this.flameGlow.position.z = -0.2;
    this.flameGlow.visible = false;
    this.exhaust.add(this.flameGlow);

    this.glow = new Mesh(new PlaneGeometry(spec.W + 1.2, spec.L + 0.8),
      new MeshBasicMaterial({ map: glowTex(), transparent: true, blending: AdditiveBlending, depthWrite: false }));
    this.glow.rotation.x = -Math.PI / 2;
    this.glow.position.y = 0.03;
    this.root.add(this.glow);

    this.body.add(this.kit);

    for (const front of [true, false]) for (const side of [1, -1]) {
      const pivot = new Group(), camber = new Group(), spin = new Group();
      pivot.add(camber); camber.add(spin);
      this.root.add(pivot);
      this.wheels.push({ pivot, camber, spin, side, front });
    }
    this.apply(t);
  }

  apply(t: Tuning): void {
    const spec = this.spec;
    // paint
    const p = this.paint;
    p.color.set(t.paint);
    p.metalness = t.finish === 'metallic' ? 0.65 : 0.05;
    p.roughness = t.finish === 'matte' ? 0.75 : t.finish === 'metallic' ? 0.32 : 0.22;
    p.clearcoat = t.finish === 'matte' ? 0 : 1;
    p.clearcoatRoughness = 0.08;
    this.glass.opacity = 0.55 + t.tint * 0.45;
    this.rimMat.color.set(t.rimColor);
    this.rimMat.metalness = t.rimColor === '#1a1a1c' ? 0.4 : 0.85;
    this.caliperMat.color.set(t.brakes === 'bbk' ? 0xd01818 : t.brakes === 'sport' ? 0xe8b400 : 0x6a6a6a);
    this.body.position.y = t.rideHeight;
    (this.glow.material as MeshBasicMaterial).color.set(t.underglow || '#000000');
    this.glow.visible = !!t.underglow;

    // wheels (rebuild only if something about them changed)
    const w = tireWidth(spec, t);
    const rimR = t.rimSize * 0.0254 / 2 + 0.01;
    const key = [t.rim, t.rimSize, t.tire, t.brakes, t.spacer, t.camberF, t.camberR].join('|');
    if (key !== this.tuneKey) {
      this.tuneKey = key;
      for (const wh of this.wheels) {
        wh.spin.clear();
        wh.camber.clear();
        wh.camber.add(wh.spin);
        const tire = new Mesh(tireGeo(spec.rw, rimR, w), tireMat);
        tire.castShadow = true;
        wh.spin.add(tire);
        const rim = new Mesh(rimGeo(t.rim, rimR, w), this.rimMat);
        if (wh.side < 0) rim.rotation.y = Math.PI;
        wh.spin.add(rim);
        if (this.detail) {
          const disc = new Mesh(cachedGeo('disc:' + rimR.toFixed(3), () => {
            const g = new CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.025, 20);
            g.rotateZ(Math.PI / 2); return g;
          }), discMat);
          wh.camber.add(disc);
          const cal = new Mesh(cachedGeo('cal', () => new BoxGeometry(0.07, 0.13, 0.2)), this.caliperMat);
          const big = t.brakes === 'bbk' ? 1.25 : 1;
          cal.scale.setScalar(big);
          cal.position.set(wh.side * 0.03, rimR * 0.62, wh.front ? -0.1 : 0.1);
          wh.camber.add(cal);
        }
        const x = wh.side * (spec.track / 2 + t.spacer);
        wh.pivot.position.set(x, spec.rw, (wh.front ? 1 : -1) * spec.wb / 2);
        const cam = (wh.front ? t.camberF : t.camberR) * Math.PI / 180;
        wh.camber.rotation.z = wh.side * cam;
      }
    }

    // exhaust tip
    this.exhaust.children.filter(c => c.userData.tip).forEach(c => this.exhaust.remove(c));
    if (this.detail) {
      const r = t.exhaust === 'straight' ? 0.065 : t.exhaust === 'sport' ? 0.05 : 0.03;
      const tip = new Mesh(new CylinderGeometry(r, r * 0.85, 0.28, 14, 1, true), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.userData.tip = true;
      (tip.material as MeshStandardMaterial).side = DoubleSide;
      this.exhaust.add(tip);
    }

    // body kit
    this.kit.traverse(o => { if (o instanceof Mesh) o.geometry.dispose(); });
    this.kit.clear();
    if (!this.detail) return;
    const add = (g: BufferGeometry, m: MeshStandardMaterial | MeshPhysicalMaterial, x: number, y: number, z: number) => {
      const mesh = new Mesh(g, m); mesh.position.set(x, y, z); mesh.castShadow = true; this.kit.add(mesh); return mesh;
    };
    const up = spec.upper, cab = spec.cabin;
    if (t.wing) {
      let z: number, y: number;
      if (spec.hatch) { z = cab[2][0] + 0.12; y = cab[2][1] + 0.08; }
      else { z = up[up.length - 3][0] + 0.25; y = up[up.length - 3][1] + 0.04; }
      for (const sx of [1, -1]) add(new BoxGeometry(0.03, 0.3, 0.12), carbonMat, sx * 0.45, y + 0.14, z);
      add(new BoxGeometry(spec.W - 0.1, 0.035, 0.3), carbonMat, 0, y + 0.3, z - 0.03);
      for (const sx of [1, -1]) add(new BoxGeometry(0.02, 0.14, 0.34), carbonMat, sx * (spec.W / 2 - 0.05), y + 0.3, z - 0.03);
    }
    if (t.lip) add(new BoxGeometry(spec.W - 0.08, 0.035, 0.18), carbonMat, 0, spec.bottom + 0.01, up[0][0] + 0.02);
    if (t.carbonHood) {
      const [x1, y1] = up[2], [x2, y2] = up[3];
      const len = Math.hypot(x1 - x2, y1 - y2);
      const g = new PlaneGeometry(spec.W - 0.36, len);
      g.rotateX(-Math.PI / 2);
      const m = add(g, carbonMat, 0, (y1 + y2) / 2 + 0.062, (x1 + x2) / 2);
      m.rotation.x = Math.atan2(y2 - y1, x1 - x2);
    }
    if (t.scoop) {
      const zc = (cab[1][0] + cab[2][0]) / 2 + 0.25, yc = (cab[1][1] + cab[2][1]) / 2 + 0.12;
      add(new BoxGeometry(0.5, 0.07, 0.42), this.paint as MeshPhysicalMaterial, 0, yc, zc);
      add(new BoxGeometry(0.4, 0.05, 0.02), carbonMat, 0, yc, zc + 0.21);
    }
    if (t.skirts) {
      const R = spec.rw + 0.06;
      for (const sx of [1, -1]) add(new BoxGeometry(0.06, 0.09, spec.wb - R * 2), carbonMat, sx * (spec.W / 2 + 0.005), spec.bottom + 0.03, 0);
    }
    for (const [z, rot] of [[up[0][0] + 0.07, 0], [up[up.length - 1][0] - 0.07, Math.PI]] as [number, number][]) {
      const pl = add(new PlaneGeometry(0.52, 0.13), new MeshStandardMaterial({ map: plateTex(t.plate), roughness: 0.4 }), 0, rot ? spec.tailY - 0.24 : spec.bottom + 0.2, z);
      pl.rotation.y = rot;
    }
  }

  // drive visuals from physics state
  pose(steer: number, spin: number, roll: number, pitch: number, bounce: number): void {
    for (const w of this.wheels) {
      w.pivot.rotation.y = w.front ? steer : 0;
      w.spin.rotation.x = spin;
    }
    this.body.rotation.set(pitch, 0, roll);
    this.body.position.y = (this.body.userData.ride ?? 0) + bounce;
  }

  setRide(y: number): void { this.body.userData.ride = y; }

  setBrake(on: boolean): void { this.tail.emissiveIntensity = on ? 2.2 : 0.5; }

  // world position of a wheel's contact patch
  wheelWorld(i: number, out: Vector3): Vector3 {
    const w = this.wheels[i];
    out.set(w.pivot.position.x, 0.02, w.pivot.position.z);
    return this.root.localToWorld(out);
  }
}
