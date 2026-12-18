import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Quaternion,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry,
  TorusGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CarSpec, Tuning } from './TuningData';
import { aoTex, carbonTex, glowTex, plateTex } from '../world/Textures';

const geoCache = new Map<string, BufferGeometry>();
function cachedGeo(key: string, make: () => BufferGeometry): BufferGeometry {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}

// ---------------------------------------------------------------- lofted body
// The body is built like a subdivision model in Blender: rings of rounded
// (superellipse) cross-sections along the car, joined into one smooth skin.

type P2 = [number, number];
// y at x on a polyline sorted by x (clamped at the ends)
function interp(pts: P2[], x: number): number {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0 || 1);
    }
  }
  return pts[pts.length - 1][1];
}
const smooth01 = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function bodyTop(spec: CarSpec): P2[] {
  return spec.upper.slice(1, spec.upper.length - 1).map(p => [p[0], p[1]] as P2).sort((a, b) => a[0] - b[0]);
}
export function bodyEnds(spec: CarSpec): { zf: number; zr: number } {
  const xs = spec.upper.map(p => p[0]);
  return { zf: Math.max(...xs), zr: Math.min(...xs) };
}

interface Section { z: number; y0: number; y1: number; w: number; n: number; tumble: number; pinch: number }

function loft(sections: Section[], K = 32, caps = true): BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const ring = (sec: Section) => {
    const out: number[] = [];
    const yc = (sec.y0 + sec.y1) / 2, h = Math.max(0.005, (sec.y1 - sec.y0) / 2), e = 2 / sec.n;
    for (let k = 0; k < K; k++) {
      const th = -Math.PI / 2 + k / K * Math.PI * 2;
      const c = Math.cos(th), sn = Math.sin(th);
      const cx = Math.sign(c) * Math.abs(c) ** e, cy = Math.sign(sn) * Math.abs(sn) ** e;
      const x = sec.w * cx * (1 - sec.tumble * Math.max(0, cy) ** 1.6 - sec.pinch * Math.max(0, -cy) ** 2);
      out.push(x, yc + h * cy, sec.z);
    }
    return out;
  };
  sections.forEach((sec, i) => {
    pos.push(...ring(sec));
    if (i > 0) {
      const a0 = (i - 1) * K, b0 = i * K;
      for (let k = 0; k < K; k++) {
        const k1 = (k + 1) % K;
        idx.push(a0 + k, a0 + k1, b0 + k, a0 + k1, b0 + k1, b0 + k);
      }
    }
  });
  if (caps) {
    // end caps with their own vertices so the front/rear faces keep a crisp edge
    for (const [si, dir] of [[0, -1], [sections.length - 1, 1]] as [number, number][]) {
      const r = ring(sections[si]), base = pos.length / 3;
      pos.push(...r);
      const sec = sections[si];
      pos.push(0, (sec.y0 + sec.y1) / 2, sec.z + dir * 0.015);
      const c = base + K;
      for (let k = 0; k < K; k++) {
        const k1 = (k + 1) % K;
        if (dir > 0) idx.push(base + k, base + k1, c); else idx.push(base + k1, base + k, c);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function bodyGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('body2:' + spec.id, () => {
    const top = bodyTop(spec), { zf, zr } = bodyEnds(spec);
    const R = spec.rw + 0.055, M = 110, secs: Section[] = [];
    const endLen = 0.5;
    for (let i = 0; i <= M; i++) {
      const z = zr + (zf - zr) * i / M;
      const ef = smooth01(zf - endLen, zf, z), er = smooth01(zr + endLen, zr, z), e = Math.max(ef, er);
      let y0 = spec.bottom + e * e * 0.07;
      for (const zw of [spec.wb / 2, -spec.wb / 2]) {
        const dz = z - zw;
        if (Math.abs(dz) < R) y0 = Math.max(y0, spec.rw + Math.sqrt(R * R - dz * dz) * 0.92);
      }
      const y1 = interp(top, z);
      y0 = Math.min(y0, y1 - 0.1);
      secs.push({ z, y0, y1, w: spec.W / 2 * (1 - 0.15 * e ** 2.2), n: 4.2, tumble: 0.12, pinch: 0.05 });
    }
    return loft(secs);
  });
}

function cabinSections(spec: CarSpec, grow = 0): Section[] {
  const top = bodyTop(spec);
  const cab = [...spec.cabin].map(p => [p[0], p[1]] as P2).sort((a, b) => a[0] - b[0]);
  const z0 = cab[0][0], z1 = cab[cab.length - 1][0], M = 60, secs: Section[] = [];
  for (let i = 0; i <= M; i++) {
    const z = z0 + (z1 - z0) * i / M;
    const y0 = interp(top, z) - 0.05;
    const y1 = Math.max(y0 + 0.01, interp(cab, z));
    secs.push({ z, y0, y1, w: spec.W / 2 - 0.07 + grow, n: 5, tumble: 0.26, pinch: 0 });
  }
  return secs;
}

function cabinGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('cabin2:' + spec.id, () => loft(cabinSections(spec)));
}

// painted roof skin: the top of the greenhouse, slightly proud of the glass
function roofGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('roof2:' + spec.id, () => {
    const cab = [...spec.cabin].map(p => [p[0], p[1]] as P2).sort((a, b) => a[0] - b[0]);
    const zA = cab[1][0] + 0.05, zB = cab[2][0] - 0.06; // roof between the rear & front glass
    const wTop = (spec.W / 2 - 0.07) * (1 - 0.26) + 0.03;
    const secs: Section[] = [];
    for (let i = 0; i <= 30; i++) {
      const z = zA + (zB - zA) * i / 30;
      const y1 = interp(cab, z) + 0.018;
      secs.push({ z, y0: y1 - 0.11, y1, w: wTop, n: 6, tumble: 0.05, pinch: 0 });
    }
    return loft(secs, 32);
  });
}

function seg(a: Vector3, b: Vector3, thick: number, wide: number): BufferGeometry {
  const d = b.clone().sub(a), len = d.length();
  const g = new BoxGeometry(thick, len, wide);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize());
  g.applyQuaternion(q);
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return g;
}

function pillarGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('pillars2:' + spec.id, () => {
    const [c0, c1, c2, c3] = spec.cabin;
    const wB = spec.W / 2 - 0.085, wT = (spec.W / 2 - 0.07) * (1 - 0.26) + 0.012;
    const parts: BufferGeometry[] = [];
    const zm = (c1[0] + c2[0]) / 2 - 0.1;
    const belt = interp(bodyTop(spec), zm);
    for (const sx of [1, -1]) {
      parts.push(seg(new Vector3(sx * wB, c0[1] + 0.01, c0[0] - 0.04), new Vector3(sx * wT, c1[1] - 0.01, c1[0] + 0.02), 0.04, 0.08));
      parts.push(seg(new Vector3(sx * wB, c3[1] + 0.01, c3[0] + 0.06), new Vector3(sx * wT, c2[1] - 0.01, c2[0] - 0.03), 0.04, spec.hatch ? 0.14 : 0.2));
      parts.push(seg(new Vector3(sx * (wB + 0.005), belt, zm), new Vector3(sx * wT, interp([...spec.cabin].sort((a, b) => a[0] - b[0]) as P2[], zm) - 0.01, zm), 0.04, 0.09));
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
const aoMat = new MeshBasicMaterial({ map: aoTex(), transparent: true, depthWrite: false, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
const interiorMat = new MeshStandardMaterial({ color: 0x050506, roughness: 0.9 });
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
    this.glass = new MeshPhysicalMaterial({ color: 0x0a0d11, metalness: 0.1, roughness: 0.03, transparent: true, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 });
    this.tail = new MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0.5 });
    this.root.add(this.body);

    const body = new Mesh(bodyGeo(spec), this.paint);
    body.castShadow = true;
    this.body.add(body);
    // dark cabin interior behind the glass (seats, dash)
    const inner = new Mesh(cachedGeo('inner:' + spec.id, () => loft(cabinSections(spec, -0.09).map(sc => ({ ...sc, y1: sc.y1 - 0.08 })))), interiorMat);
    this.body.add(inner);
    const cabin = new Mesh(cabinGeo(spec), this.glass);
    cabin.renderOrder = 2;
    this.body.add(cabin);
    const roof = new Mesh(roofGeo(spec), this.paint);
    roof.castShadow = true;
    this.body.add(roof);
    this.body.add(new Mesh(pillarGeo(spec), this.paint));

    // under-tray and dark wheel wells so you can't see through the arches
    const floor = new Mesh(new BoxGeometry(spec.W - 0.25, 0.05, spec.L - 0.6), darkMat);
    floor.position.y = spec.bottom + 0.05;
    this.body.add(floor);
    for (const zw of [spec.wb / 2, -spec.wb / 2]) {
      const well = new Mesh(new BoxGeometry(spec.W - 0.3, spec.rw + 0.05, (spec.rw + 0.05) * 2), darkMat);
      well.position.set(0, spec.rw + 0.28, zw);
      this.body.add(well);
    }

    // lamps sit on the rounded nose / tail
    const top = bodyTop(spec), { zf, zr } = bodyEnds(spec);
    const hy = Math.min(spec.headY, interp(top, zf - 0.1) - 0.06);
    const ty = Math.min(spec.tailY, interp(top, zr + 0.1) - 0.07);
    const wf = spec.W / 2 * 0.85;
    const lampGeo = cachedGeo('lamp', () => new CapsuleGeometry(0.055, 0.22, 4, 10).rotateZ(Math.PI / 2));
    for (const sx of [1, -1]) {
      const housing = new Mesh(new BoxGeometry(0.4, 0.15, 0.06), darkMat);
      housing.position.set(sx * (wf - 0.26), hy, zf - 0.035);
      this.body.add(housing);
      const hl = new Mesh(lampGeo, headMat);
      hl.position.set(sx * (wf - 0.26), hy, zf - 0.005);
      this.body.add(hl);
      const tl = new Mesh(lampGeo, this.tail);
      tl.scale.set(1.1, 0.9, 1);
      tl.position.set(sx * (wf - 0.22), ty, zr + 0.005);
      this.body.add(tl);
    }
    const grille = new Mesh(new BoxGeometry(spec.W * 0.36, 0.1, 0.05), darkMat);
    grille.position.set(0, hy - 0.02, zf - 0.02);
    this.body.add(grille);
    const intake = new Mesh(new BoxGeometry(spec.W * 0.55, 0.07, 0.05), darkMat);
    intake.position.set(0, spec.bottom + 0.16, zf - 0.03);
    this.body.add(intake);

    // soft contact shadow (ambient occlusion under the car)
    const ao = new Mesh(new PlaneGeometry(spec.W + 0.7, spec.L + 0.6).rotateX(-Math.PI / 2), aoMat);
    ao.position.y = 0.028;
    ao.renderOrder = -1;
    this.root.add(ao);

    if (detail) {
      for (const sx of [1, -1]) {
        const mir = new Mesh(new BoxGeometry(0.13, 0.08, 0.07), this.paint);
        mir.position.set(sx * (spec.W / 2 + 0.03), spec.cabin[0][1] + 0.1, spec.cabin[0][0] - 0.18);
        this.body.add(mir);
      }
    }

    // exhaust + flame
    this.exhaust.position.set(-(spec.W / 2 - 0.35), spec.bottom + 0.06, zr + 0.08);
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
    this.glass.opacity = 0.8 + t.tint * 0.2;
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
      const m = add(g, carbonMat, 0, (y1 + y2) / 2 + 0.008, (x1 + x2) / 2);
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
    const ends = bodyEnds(spec);
    for (const [z, rot] of [[ends.zf + 0.02, 0], [ends.zr - 0.02, Math.PI]] as [number, number][]) {
      const pl = add(new PlaneGeometry(0.52, 0.13), new MeshStandardMaterial({ map: plateTex(t.plate), roughness: 0.4 }), 0, rot ? spec.bottom + 0.3 : spec.bottom + 0.2, z);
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
