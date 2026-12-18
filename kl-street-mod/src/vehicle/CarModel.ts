import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CircleGeometry, ConeGeometry, ExtrudeGeometry, Shape, CylinderGeometry, DoubleSide, FrontSide, Quaternion,
  Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry,
  TorusGeometry, Vector2, Vector3, CanvasTexture, RepeatWrapping, SRGBColorSpace,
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

function bodySection(spec: CarSpec, z: number): Section {
  const top = bodyTop(spec), { zf, zr } = bodyEnds(spec);
  const saga = spec.style === 'saga';
  const R = spec.rw + 0.055, endLen = saga ? 0.36 : 0.5;
  const ef = smooth01(zf - endLen, zf, z), er = smooth01(zr + endLen, zr, z), e = Math.max(ef, er);
  let y0 = spec.bottom + e * e * 0.07;
  for (const zw of [spec.wb / 2, -spec.wb / 2]) {
    const dz = z - zw;
    if (Math.abs(dz) < R) y0 = Math.max(y0, spec.rw + Math.sqrt(R * R - dz * dz) * 0.92);
  }
  const y1 = interp(top, z);
  y0 = Math.min(y0, y1 - 0.1);
  return { z, y0, y1, w: spec.W / 2 * (1 - (saga ? 0.08 : 0.15) * e ** 2.2), n: saga ? 5 : 4.2, tumble: 0.12, pinch: 0.05 };
}

// x of the body's outer skin at (z, y): used to stick trim onto the curved sides
function sideX(spec: CarSpec, z: number, y: number): number {
  const sec = bodySection(spec, z);
  const yc = (sec.y0 + sec.y1) / 2, h = (sec.y1 - sec.y0) / 2;
  const cy = Math.max(-0.999, Math.min(0.999, (y - yc) / h));
  const cx = (1 - Math.abs(cy) ** sec.n) ** (1 / sec.n);
  return sec.w * cx * (1 - sec.tumble * Math.max(0, cy) ** 1.6 - sec.pinch * Math.max(0, -cy) ** 2);
}

function bodyGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('body2:' + spec.id, () => {
    const { zf, zr } = bodyEnds(spec), M = 110, secs: Section[] = [];
    for (let i = 0; i <= M; i++) secs.push(bodySection(spec, zr + (zf - zr) * i / M));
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

// The greenhouse is one smooth skin. Vertex colours mark which parts are glass
// (dark, see-through), painted roof & pillars (white = paint colour) and the
// gloss-black B-pillar, so the roof and pillars join the glass like a real car.
const GLASS = 0, PAINT = 1, BLACK = 2;
function cabinKinds(spec: CarSpec, g: BufferGeometry): Uint8Array {
  const secs = cabinSections(spec);
  const [c0, c1, c2, c3] = spec.cabin;
  const zB = bPillarZ(spec);
  const lerpZ = (a: P2, b: P2, y: number) => a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (y - a[1]) / ((b[1] - a[1]) || 1)));
  const pos = g.getAttribute('position');
  const out = new Uint8Array(pos.count);
  const z0 = secs[0].z, z1 = secs[secs.length - 1].z;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const si = Math.round((z - z0) / ((z1 - z0) || 1) * (secs.length - 1));
    const sec = secs[Math.min(secs.length - 1, Math.max(0, si))];
    const yc = (sec.y0 + sec.y1) / 2, h = Math.max(0.005, (sec.y1 - sec.y0) / 2);
    const cy = (y - yc) / h, ax = Math.abs(x) / sec.w;
    let k = PAINT;
    if (cy > 0.45 && ax < 0.8) {
      if (z > c1[0] - 0.03 || z < c2[0] + 0.03) k = ax < 0.7 ? GLASS : PAINT;
    } else if (cy > -0.6) {
      const zf = lerpZ(c0, c1, y), zr = lerpZ(c3, c2, y);
      if (z < zf - 0.09 && z > zr + (spec.hatch ? 0.1 : 0.15) && y > sec.y0 + 0.035 && y < sec.y1 - 0.075) {
        k = Math.abs(z - zB) < 0.055 ? BLACK : GLASS;
      }
    }
    out[i] = k;
  }
  return out;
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

function seg(a: Vector3, b: Vector3, thick: number, wide: number, toward?: Vector3): BufferGeometry {
  const d = b.clone().sub(a), len = d.length();
  const g = new BoxGeometry(thick, len, wide);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  g.applyQuaternion(q);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  if (toward) {
    // shift the band sideways (in the y-z plane) so it lies on the glass toward `toward`
    const dn = d.clone().normalize();
    const perp = new Vector3(0, -dn.z, dn.y);
    if (perp.dot(toward.clone().sub(mid)) < 0) perp.negate();
    mid.addScaledVector(perp, wide / 2 - 0.01);
  }
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

function bPillarZ(spec: CarSpec): number {
  const [, c1, c2] = spec.cabin;
  return (c1[0] + c2[0]) / 2 - 0.1;
}

// z of the nose (front) or tail (rear) face at height y, following the side profile
function endZ(spec: CarSpec, y: number, front: boolean): number {
  const up = spec.upper;
  // below the top of the end cap the face is flat at the very end of the car
  const cap = front ? up[1] : up[up.length - 2];
  if (y <= cap[1]) return front ? bodyEnds(spec).zf : bodyEnds(spec).zr;
  const pts = front ? up.slice(0, 4) : up.slice(-4).reverse();
  for (let i = 1; i < pts.length; i++) {
    const [z0, y0] = pts[i - 1], [z1, y1] = pts[i];
    if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1)) return z0 + (z1 - z0) * (y - y0) / ((y1 - y0) || 1);
  }
  return front ? bodyEnds(spec).zf : bodyEnds(spec).zr;
}

// door shut-lines, belt trim, wipers and other small parts, merged per car
function trimGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('trim:' + spec.id, () => {
    const parts: BufferGeometry[] = [];
    const top = bodyTop(spec), cab = spec.cabin;
    const R = spec.rw + 0.06;
    const zB = bPillarZ(spec);
    const seams = [Math.min(cab[0][0] - 0.05, spec.wb / 2 - R - 0.03), zB];
    if (!spec.hatch) seams.push(Math.max(cab[3][0] + 0.18, -spec.wb / 2 + R + 0.03));
    else seams.push(Math.max(cab[3][0] + 0.05, -spec.wb / 2 + R + 0.03));
    for (const sx of [1, -1]) {
      for (const z of seams) {
        const sec = bodySection(spec, z);
        const ya = sec.y0 + 0.05, yb = interp(top, z) - 0.03;
        let prev: Vector3 | null = null;
        for (let k = 0; k <= 4; k++) {
          const y = ya + (yb - ya) * k / 4;
          const v = new Vector3(sx * (sideX(spec, z, y) + 0.002), y, z);
          if (prev) parts.push(seg(prev, v, 0.008, 0.008));
          prev = v;
        }
      }
      // lower door line along the sill
      const yl = spec.bottom + 0.16;
      parts.push(seg(new Vector3(sx * (sideX(spec, seams[0], yl) + 0.002), yl, seams[0]), new Vector3(sx * (sideX(spec, seams[2], yl) + 0.002), yl, seams[2]), 0.008, 0.008));
    }
    // wipers resting at the base of the windscreen
    const wz = cab[0][0] - 0.08, wy = cab[0][1] + 0.03;
    for (const x0 of [-0.55, 0.0]) parts.push(seg(new Vector3(x0, wy - 0.015, wz + 0.02), new Vector3(x0 + 0.45, wy + 0.01, wz - 0.07), 0.008, 0.012));
    // roof aerial
    parts.push(seg(new Vector3(0, interp([...cab].sort((a, b) => a[0] - b[0]) as P2[], cab[2][0] + 0.12) + 0.01, cab[2][0] + 0.12), new Vector3(0, interp([...cab].sort((a, b) => a[0] - b[0]) as P2[], cab[2][0] + 0.12) + 0.2, cab[2][0] - 0.05), 0.008, 0.008));
    return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!;
  });
}

// chrome (Saga) or black strip along the bottom of the side windows
function beltGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('belt:' + spec.id, () => {
    const parts: BufferGeometry[] = [];
    const top = bodyTop(spec), cab = spec.cabin;
    const z0 = cab[3][0] + 0.05, z1 = cab[0][0] - 0.05;
    for (const sx of [1, -1]) {
      let prev: Vector3 | null = null;
      for (let k = 0; k <= 12; k++) {
        const z = z0 + (z1 - z0) * k / 12, y = interp(top, z) - 0.012;
        const v = new Vector3(sx * (sideX(spec, z, y) * 0.985 + 0.004), y, z);
        if (prev) parts.push(seg(prev, v, 0.014, 0.022));
        prev = v;
      }
    }
    return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!;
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
    } else if (style === 'oem') {
      // factory 14" alloy: twin thin spokes, flat face
      for (let i = 0; i < 6; i++) for (const o of [-0.13, 0.13]) {
        const b = new BoxGeometry(0.03, rimR * 0.78, 0.028);
        b.translate(face, rimR * 0.39 + 0.05, 0);
        b.rotateX(i * Math.PI / 3 + o);
        parts.push(b);
      }
      const ring = new TorusGeometry(rimR * 0.9, 0.02, 5, 28);
      ring.rotateY(Math.PI / 2); ring.translate(face - 0.005, 0, 0);
      parts.push(ring);
      const cap = new CylinderGeometry(0.07, 0.08, 0.05, 18);
      cap.rotateZ(Math.PI / 2); cap.translate(face + 0.01, 0, 0);
      parts.push(cap);
    } else if (style === 'premium' || style === 'premiumFace') {
      // 15" dual-tone: black split spokes, machined silver face on top of each spoke
      const face2 = style === 'premiumFace';
      if (face2) parts.length = 0;
      for (let i = 0; i < 5; i++) for (const o of [-0.16, 0.16]) {
        const b = new BoxGeometry(face2 ? 0.006 : 0.035, rimR * (face2 ? 0.74 : 0.8), face2 ? 0.024 : 0.04);
        b.translate(face + (face2 ? 0.02 : 0), rimR * (face2 ? 0.37 : 0.4) + (face2 ? 0.07 : 0.05), 0);
        b.rotateX(i * Math.PI * 2 / 5 + o);
        parts.push(b);
      }
      if (face2) {
        const ring = new TorusGeometry(rimR * 0.96, 0.012, 5, 32);
        ring.rotateY(Math.PI / 2); ring.translate(w * 0.43 + 0.006, 0, 0);
        parts.push(ring);
      } else {
        const cap = new CylinderGeometry(0.06, 0.075, 0.05, 18);
        cap.rotateZ(Math.PI / 2); cap.translate(face + 0.01, 0, 0);
        parts.push(cap);
      }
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
const gloBlack = new MeshPhysicalMaterial({ color: 0x08090a, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
const mirrorMat = new MeshStandardMaterial({ color: 0xc8d0d8, metalness: 1, roughness: 0.04 });
const lensMat = new MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 0, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false });
const reflMat = new MeshStandardMaterial({ color: 0xbfc6cc, metalness: 1, roughness: 0.2 });
const amberMat = new MeshStandardMaterial({ color: 0x6a3a00, emissive: 0xff8a00, emissiveIntensity: 0.15 });
const interiorMat = new MeshStandardMaterial({ color: 0x121316, roughness: 0.95 });
const seatMat = new MeshStandardMaterial({ color: 0x2a2b2f, roughness: 0.95 });
const drlMat = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xf2f7ff, emissiveIntensity: 3 });
const redMat = new MeshPhysicalMaterial({ color: 0xc4121a, roughness: 0.2, clearcoat: 1 });
const hexMat = new MeshStandardMaterial({ map: hexTex(), color: 0xffffff, roughness: 0.35, metalness: 0.4 });

// dark honeycomb mesh for grilles
function hexTex(): CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#050506'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#3a3c42'; g.lineWidth = 3;
  const r = 9, h = r * Math.sqrt(3);
  for (let row = -1; row < 9; row++) for (let col = -1; col < 9; col++) {
    const cx = col * r * 3 + (row % 2 ? r * 1.5 : 0), cy = row * h / 2;
    g.beginPath();
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    g.closePath(); g.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// seats and dash you can see through the glass
function seatsGeo(spec: CarSpec): BufferGeometry {
  return cachedGeo('seats:' + spec.id, () => {
    const parts: BufferGeometry[] = [];
    const top = bodyTop(spec), cab = spec.cabin;
    const zB = bPillarZ(spec), belt = interp(top, zB);
    const fz = zB + 0.12, seatW = Math.min(0.5, spec.W * 0.28);
    for (const sx of [1, -1]) {
      const back = new BoxGeometry(seatW, 0.62, 0.1);
      back.rotateX(-0.22); back.translate(sx * spec.W * 0.2, belt + 0.02, fz);
      parts.push(back);
      const head = new BoxGeometry(0.24, 0.17, 0.09);
      head.rotateX(-0.22); head.translate(sx * spec.W * 0.2, belt + 0.42, fz - 0.08);
      parts.push(head);
    }
    if (!spec.hatch || cab[3][0] < zB - 0.6) {
      const rz = Math.max(cab[3][0] + 0.35, zB - 0.75);
      const bench = new BoxGeometry(spec.W - 0.4, 0.5, 0.12);
      bench.rotateX(-0.25); bench.translate(0, belt - 0.02, rz);
      parts.push(bench);
      for (const sx of [1, -1]) { const h = new BoxGeometry(0.18, 0.1, 0.07); h.translate(sx * spec.W * 0.22, belt + 0.24, rz - 0.07); parts.push(h); }
    }
    const dash = new BoxGeometry(spec.W - 0.25, 0.16, 0.42);
    dash.translate(0, interp(top, cab[0][0]) + 0.02, cab[0][0] - 0.3);
    parts.push(dash);
    return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!;
  });
}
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
  private roofParts: Mesh[] = [];
  private cabinMat = new MeshPhysicalMaterial({ vertexColors: true, transparent: true });
  private cabinGeo!: BufferGeometry;
  private cabinKind!: Uint8Array;
  private roofMesh!: Mesh;
  private interior = false;
  private lastTune!: Tuning;
  steerSpin = new Group();
  // driver's eye in body space (right-hand drive: driver sits on the -x side)
  eye = new Vector3();

  constructor(public spec: CarSpec, t: Tuning, public detail = true) {
    this.paint = new MeshPhysicalMaterial({ color: t.paint });
    this.glass = new MeshPhysicalMaterial({ color: 0x1a2228, metalness: 0.1, roughness: 0.07, transparent: true, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 });
    this.tail = new MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 0.5 });
    this.root.add(this.body);

    const body = new Mesh(bodyGeo(spec), this.paint);
    body.castShadow = true;
    this.body.add(body);
    // dark cabin interior behind the glass (seats, dash)
    const inner = new Mesh(cachedGeo('inner:' + spec.id, () => loft(cabinSections(spec, -0.09).map(sc => ({ ...sc, y1: sc.y1 - 0.08 })))), interiorMat);
    this.body.add(inner);
    this.body.add(new Mesh(seatsGeo(spec), seatMat));
    {
      const zB = bPillarZ(spec), belt = interp(bodyTop(spec), zB);
      const dx = -Math.min(0.36, spec.W * 0.2);
      this.eye.set(dx, belt + 0.34, zB + 0.28);
      if (detail) {
        // steering wheel: tilted column, the rim spins with the steering
        const col = new Group();
        col.position.set(dx, belt + 0.12, zB + 0.72);
        col.rotation.x = 0.42;
        const rim = new Mesh(cachedGeo('swRim', () => new TorusGeometry(0.17, 0.022, 8, 28)), darkMat);
        this.steerSpin.add(rim);
        for (const a of [0, Math.PI * 0.8, -Math.PI * 0.8]) {
          const sp = new Mesh(cachedGeo('swSpoke', () => new BoxGeometry(0.03, 0.15, 0.02).translate(0, -0.08, 0)), darkMat);
          sp.rotation.z = a;
          this.steerSpin.add(sp);
        }
        const hub = new Mesh(cachedGeo('swHub', () => new CylinderGeometry(0.055, 0.06, 0.05, 16).rotateX(Math.PI / 2)), darkMat);
        this.steerSpin.add(hub);
        col.add(this.steerSpin);
        this.body.add(col);
        // gauge cluster glow behind the wheel
        const gauge = new Mesh(cachedGeo('gauge', () => new PlaneGeometry(0.3, 0.09)), new MeshBasicMaterial({ color: 0x2a4a7a }));
        gauge.position.set(dx, belt + 0.2, zB + 0.95);
        gauge.rotation.y = Math.PI;
        gauge.rotation.x = 0.3;
        this.body.add(gauge);
      }
    }
    const cg = loft(cabinSections(spec));
    this.cabinKind = cabinKinds(spec, cg);
    cg.setAttribute('color', new BufferAttribute(new Float32Array(cg.getAttribute('position').count * 4), 4));
    this.cabinGeo = cg;
    const cabin = new Mesh(cg, this.cabinMat);
    cabin.renderOrder = 2;
    cabin.castShadow = true;
    this.body.add(cabin);
    // painted-over roof only shows as the gloss-black roof option
    this.roofMesh = new Mesh(roofGeo(spec), gloBlack);
    this.body.add(this.roofMesh);
    this.body.add(new Mesh(trimGeo(spec), darkMat));
    this.body.add(new Mesh(beltGeo(spec), gloBlack));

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
    if (spec.style === 'saga') this.sagaFace(hy, ty);
    else {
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
    }

    // door handles: dark recess + painted pull
    const top2 = bodyTop(spec), zB = bPillarZ(spec);
    const handles = [zB - 0.12];
    if (!spec.hatch) handles.push(spec.cabin[3][0] + 0.32);
    for (const sx of [1, -1]) for (const z of handles) {
      const y = interp(top2, z) - 0.1;
      const x = sideX(spec, z, y);
      const rec = new Mesh(cachedGeo('hrec', () => new BoxGeometry(0.01, 0.045, 0.16)), darkMat);
      rec.position.set(sx * (x + 0.001), y, z);
      this.body.add(rec);
      const h = new Mesh(cachedGeo('hpull', () => new CapsuleGeometry(0.014, 0.12, 3, 8).rotateX(Math.PI / 2)), spec.style === 'saga' ? chromeMat : this.paint);
      h.position.set(sx * (x + 0.012), y, z);
      this.body.add(h);
    }

    // soft contact shadow (ambient occlusion under the car)
    const ao = new Mesh(new PlaneGeometry(spec.W + 0.7, spec.L + 0.6).rotateX(-Math.PI / 2), aoMat);
    ao.position.y = 0.028;
    ao.renderOrder = -1;
    this.root.add(ao);

    // door mirrors: rounded housing on a short black arm
    for (const sx of [1, -1]) {
      const c0 = spec.cabin[0];
      const z = c0[0] - 0.2, beltY = interp(bodyTop(spec), z);
      const y = beltY + 0.1;
      // sit the housing just outside the door skin, on an arm from the belt line
      const x = sideX(spec, z, beltY - 0.03) - 0.01;
      const arm = new Mesh(cachedGeo('marm', () => new BoxGeometry(0.14, 0.06, 0.09)), darkMat);
      arm.position.set(sx * (x + 0.05), beltY + 0.05, z + 0.03);
      this.body.add(arm);
      const mir = new Mesh(cachedGeo('mhouse2', () => { const g = new CapsuleGeometry(0.05, 0.1, 6, 12); g.rotateZ(Math.PI / 2); g.scale(1, 0.95, 0.75); return g; }), this.paint);
      mir.userData.mirror = true;
      this.roofParts.push(mir);
      mir.position.set(sx * (x + 0.11), y, z);
      mir.castShadow = true;
      this.body.add(mir);
      if (detail) {
        const glassM = new Mesh(cachedGeo('mglass', () => { const g = new CircleGeometry(1, 16); g.scale(0.085, 0.05, 1); g.rotateY(Math.PI); return g; }), mirrorMat);
        glassM.position.set(sx * (x + 0.11), y, z - 0.055);
        this.body.add(glassM);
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

  // Saga-style front & rear: swept headlamps joined by a chrome bar, wide lower
  // grille with fog lamp pods, wedge tail lamps with a chrome strip on the boot.
  private sagaFace(hy: number, ty: number): void {
    const spec = this.spec;
    const ext = (pts: [number, number][], depth: number) => {
      const sh = new Shape();
      pts.forEach(([u, v], i) => i ? sh.lineTo(u, v) : sh.moveTo(u, v));
      sh.closePath();
      const g = new ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
      g.translate(0, 0, -depth);
      return g;
    };
    // the nose leans back: tilt parts to the profile's slope there
    const slope = (y: number, front: boolean) => Math.atan2(endZ(spec, y + 0.05, front) - endZ(spec, y - 0.05, front), 0.1);
    const place = (m: Mesh, x: number, y: number, front: boolean, out = 0) => {
      m.position.set(x, y, endZ(spec, y, front) + (front ? out : -out));
      m.rotation.x = slope(y, front);
      if (!front) m.rotation.y = Math.PI;
      this.body.add(m);
      return m;
    };
    const headPts: [number, number][] = [[0, -0.03], [0.3, -0.035], [0.44, 0.02], [0.47, 0.085], [0.05, 0.06]];
    const headGeo = cachedGeo('sagaHead', () => ext(headPts, 0.05));
    const projGeo = cachedGeo('sagaProj', () => new CapsuleGeometry(0.032, 0.05, 4, 10).rotateZ(Math.PI / 2));
    const drlGeo = cachedGeo('sagaDrl', () => ext([[0.06, 0.035], [0.42, 0.06], [0.43, 0.072], [0.06, 0.05]], 0.012));
    for (const sx of [1, -1]) {
      const x0 = sx * 0.2;
      const shell = place(new Mesh(headGeo, reflMat), x0, hy - 0.02, true, -0.03);
      shell.scale.x = sx;
      const lens = place(new Mesh(headGeo, lensMat), x0, hy - 0.02, true, 0.004);
      lens.scale.set(sx, 1, 0.2);
      lens.renderOrder = 3;
      const drl = place(new Mesh(drlGeo, headMat), x0, hy - 0.02, true, -0.005);
      drl.scale.x = sx;
      for (const u of [0.15, 0.27]) place(new Mesh(projGeo, headMat), x0 + sx * u, hy - 0.01, true, -0.012);
      const ind = place(new Mesh(cachedGeo('sagaInd', () => new BoxGeometry(0.07, 0.035, 0.02)), amberMat), x0 + sx * 0.39, hy + 0.035, true, -0.012);
      ind.rotation.z = sx * 0.3;
      // black bumper pods with a slanted LED daytime-running strip
      const fy = spec.bottom + 0.17;
      const pod = place(new Mesh(cachedGeo('sagaPod', () => new BoxGeometry(0.26, 0.08, 0.03)), gloBlack), sx * 0.58, fy, true, 0.004);
      pod.rotation.z = sx * 0.12;
      const led = place(new Mesh(cachedGeo('sagaLed', () => new BoxGeometry(0.21, 0.014, 0.02)), drlMat), sx * 0.58, fy + 0.012, true, 0.014);
      led.rotation.z = sx * 0.12;

      // tail lamp wedge: wraps from the boot lid edge round the corner
      const tl = place(new Mesh(cachedGeo('sagaTail', () => ext([[0.0, -0.06], [0.32, -0.08], [0.4, 0.04], [0.38, 0.07], [0.02, 0.06]], 0.05)), this.tail), sx * 0.3, ty - 0.02, false, 0.004);
      tl.scale.x = -sx;
      const rev = place(new Mesh(cachedGeo('sagaRev', () => new BoxGeometry(0.09, 0.04, 0.02)), reflMat), sx * 0.42, ty - 0.08, false, 0.006);
      rev.scale.y = 0.8;
      const side = new Mesh(cachedGeo('sagaTailSide', () => new BoxGeometry(0.012, 0.1, 0.16)), this.tail);
      const zs = bodyEnds(spec).zr + 0.12;
      side.position.set(sx * (sideX(spec, zs, ty - 0.02) + 0.002), ty - 0.02, zs);
      this.body.add(side);
      // bumper reflectors
      place(new Mesh(cachedGeo('sagaRefl', () => new BoxGeometry(0.12, 0.03, 0.02)), this.tail), sx * 0.62, spec.bottom + 0.2, false, 0.004);
    }
    // honeycomb upper grille between the headlamps, red accent line dipping into a V below it
    place(new Mesh(cachedGeo('sagaUpper', () => ext([[-0.2, -0.075], [0.2, -0.075], [0.27, 0.05], [-0.27, 0.05]], 0.04)), hexMat), 0, hy - 0.01, true, 0.002);
    for (const sx of [1, -1]) {
      const red = place(new Mesh(cachedGeo('sagaRed', () => new BoxGeometry(0.3, 0.014, 0.014)), redMat), sx * 0.15, hy - 0.09, true, 0.008);
      red.rotation.z = sx * 0.16;
      const red2 = place(new Mesh(cachedGeo('sagaRed2', () => new BoxGeometry(0.2, 0.012, 0.012)), redMat), sx * 0.38, hy - 0.06, true, 0.006);
      red2.rotation.z = sx * 0.04;
    }
    // wide lower grille with slats, body-colour lip and a black splitter
    const gy = spec.bottom + 0.14;
    place(new Mesh(cachedGeo('sagaGrille', () => ext([[-0.42, -0.07], [0.42, -0.07], [0.5, 0.075], [-0.5, 0.075]], 0.04)), hexMat), 0, gy, true, 0.004);
    for (const dy of [-0.035, 0.0, 0.035]) place(new Mesh(new BoxGeometry(0.86, 0.01, 0.02), gloBlack), 0, gy + dy, true, 0.012);
    place(new Mesh(new BoxGeometry(spec.W * 0.84, 0.03, 0.09), this.paint), 0, spec.bottom + 0.035, true, -0.02);
    place(new Mesh(new BoxGeometry(spec.W * 0.8, 0.014, 0.1), gloBlack), 0, spec.bottom + 0.012, true, -0.012);
    // chrome lettering on the boot lid
    const word = (text: string, w: number, h: number) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96;
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff'; g.font = '700 74px "Chakra Petch", Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      (g as unknown as { letterSpacing: string }).letterSpacing = '14px';
      g.fillText(text, 256, 50);
      const t = new CanvasTexture(c);
      const m = new MeshStandardMaterial({ color: 0x55585e, metalness: 1, roughness: 0.12, alphaMap: t, transparent: true, depthWrite: false });
      return new Mesh(new PlaneGeometry(w, h), m);
    };
    place(word('PROTON', 0.42, 0.08), 0, ty + 0.05, false, 0.006);
    place(word('SAGA', 0.2, 0.045), -0.34, ty - 0.13, false, 0.006);
    // chrome strip on the boot lid between the tail lamps, and the plate recess
    place(new Mesh(new BoxGeometry(0.62, 0.02, 0.02), chromeMat), 0, ty + 0.0, false, 0.0);
    place(new Mesh(new BoxGeometry(0.58, 0.17, 0.02), darkMat), 0, spec.bottom + 0.3, false, -0.008);
  }

  // camera inside the car: see the glass from the inside, much clearer
  setInterior(on: boolean): void {
    if (on === this.interior) return;
    this.interior = on;
    this.cabinMat.side = on ? DoubleSide : FrontSide;
    this.paint.side = on ? DoubleSide : FrontSide;
    this.cabinMat.needsUpdate = this.paint.needsUpdate = true;
    if (this.lastTune) this.apply(this.lastTune);
  }

  apply(t: Tuning): void {
    this.lastTune = t;
    const spec = this.spec;
    // paint
    const p = this.paint;
    p.color.set(t.paint);
    p.metalness = t.finish === 'metallic' ? 0.65 : 0.05;
    p.roughness = t.finish === 'matte' ? 0.75 : t.finish === 'metallic' ? 0.32 : 0.22;
    p.clearcoat = t.finish === 'matte' ? 0 : 1;
    p.clearcoatRoughness = 0.08;
    const cm = this.cabinMat;
    cm.color.copy(p.color); cm.metalness = p.metalness; cm.roughness = p.roughness;
    cm.clearcoat = 1; cm.clearcoatRoughness = 0.05;
    const col = this.cabinGeo.getAttribute('color') as BufferAttribute;
    const glassA = this.interior ? 0.1 + t.tint * 0.25 : 0.72 + t.tint * 0.28;
    // glass keeps a fixed dark tint whatever the paint colour: divide the paint back out
    const pc = p.color, gl = 0.035;
    const inv = (c: number) => Math.min(1, gl / Math.max(0.02, c));
    for (let i = 0; i < this.cabinKind.length; i++) {
      const k = this.cabinKind[i];
      if (k === PAINT) col.setXYZW(i, 1, 1, 1, 1);
      else if (k === BLACK) col.setXYZW(i, inv(pc.r) * 0.5, inv(pc.g) * 0.5, inv(pc.b) * 0.5, 1);
      else col.setXYZW(i, inv(pc.r), inv(pc.g) * 1.08, inv(pc.b) * 1.15, glassA);
    }
    col.needsUpdate = true;
    this.roofMesh.visible = t.blackRoof;
    this.glass.opacity = 0.62 + t.tint * 0.38;
    for (const m of this.roofParts) m.material = t.blackRoof || (m.userData.mirror && spec.style === 'saga') ? gloBlack : this.paint;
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
        const prem = t.rim === 'premium';
        const rim = new Mesh(rimGeo(t.rim, rimR, w), prem ? gloBlack : this.rimMat);
        if (wh.side < 0) rim.rotation.y = Math.PI;
        wh.spin.add(rim);
        if (prem) {
          const faceM = new Mesh(rimGeo('premiumFace', rimR, w), this.rimMat);
          if (wh.side < 0) faceM.rotation.y = Math.PI;
          wh.spin.add(faceM);
        }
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
    this.steerSpin.rotation.z = -steer * 9;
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
