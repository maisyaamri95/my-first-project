import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, TorusGeometry, Scene, Shape, SRGBColorSpace, Vector2,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { asphaltTex, signTex, vehCamoTex } from './Textures';
import type { Box } from './Camp';

// Motor pool / asset park: army vehicles and a towed gun on a hardstand, each with an info plaque.
// Shapes are simplified look-alikes built from primitives; no markings or crests.

export interface AssetInfo { id: string; name: string; type: string; role: string; facts: string[]; x: number; z: number; mesh: Group; box: Box; home: [number, number] }

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
const paint = () => std({ map: vehCamoTex(), roughness: 0.75, metalness: 0.15 });
const black = std({ color: 0x161616, roughness: 0.85 });
const steel = std({ color: 0x2a2d2a, roughness: 0.45, metalness: 0.6 });
const glass = std({ color: 0x1b2a30, roughness: 0.08, metalness: 0.6 });
const lampM = std({ color: 0xfff6d8, emissive: 0xfff1c4, emissiveIntensity: 0.6, roughness: 0.2 });
const redM = std({ color: 0x8a1010, emissive: 0x500000, roughness: 0.3 });
// rubber with a chunky off-road tread pattern
const treadTex = (() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d')!;
  x.fillStyle = '#1b1b1b'; x.fillRect(0, 0, 64, 256);
  x.fillStyle = '#0a0a0a';
  for (let i = 0; i < 16; i++) { const y = i * 16; x.beginPath(); x.moveTo(4, y); x.lineTo(28, y + 6); x.lineTo(28, y + 12); x.lineTo(4, y + 6); x.fill(); x.beginPath(); x.moveTo(60, y + 8); x.lineTo(36, y + 14); x.lineTo(36, y + 20); x.lineTo(60, y + 14); x.fill(); }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; t.repeat.set(1, 2);
  return t;
})();
const tyreM = std({ map: treadTex, roughness: 0.92 });
const rimM = std({ color: 0x3c4232, roughness: 0.55, metalness: 0.4 });
const rbox = (w: number, h: number, d: number, r = 0.06, mat: MeshStandardMaterial = black) => { const m = new Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat); m.castShadow = true; m.receiveShadow = true; return m; };
/** pair of headlights (and optional tail lights) at the given half-width */
function lights(g: Group, hx: number, y: number, zf: number, zb?: number): void {
  for (const sx of [-1, 1]) {
    const hl = new Mesh(new CylinderGeometry(0.11, 0.11, 0.06, 16).rotateX(Math.PI / 2), lampM); hl.position.set(sx * hx, y, zf); g.add(hl);
    const ring = new Mesh(new CylinderGeometry(0.13, 0.13, 0.04, 16).rotateX(Math.PI / 2), steel); ring.position.set(sx * hx, y, zf - 0.02); g.add(ring);
    if (zb !== undefined) { const tl = new Mesh(new BoxGeometry(0.16, 0.1, 0.04), redM); tl.position.set(sx * hx, y, zb); g.add(tl); }
  }
}
function mirrors(g: Group, hx: number, y: number, z: number): void {
  for (const sx of [-1, 1]) {
    const arm = new Mesh(new CylinderGeometry(0.015, 0.015, 0.3, 6).rotateZ(Math.PI / 2), steel); arm.position.set(sx * (hx + 0.15), y, z); g.add(arm);
    const m = rbox(0.06, 0.24, 0.16, 0.02); m.position.set(sx * (hx + 0.3), y, z); g.add(m);
  }
}

/** side profile extruded across the width (profile in z/y, extruded along x) */
function hull(profile: [number, number][], width: number, mat: MeshStandardMaterial): Mesh {
  const sh = new Shape(); profile.forEach(([z, y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y));
  const g = new ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 });
  g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2);
  const m = new Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function wheel(r: number, w: number): Mesh {
  // rounded tyre (lathe profile around the axle), recessed rim, hub and wheel nuts
  const hw = w / 2, rr = r * 0.62, sh = Math.min(hw, r * 0.18);
  const prof = [[rr, -hw * 0.8], [r - sh, -hw], [r - sh * 0.25, -hw + sh * 0.3], [r, -hw + sh], [r, hw - sh], [r - sh * 0.25, hw - sh * 0.3], [r - sh, hw], [rr, hw * 0.8]].map(([a, b]) => new Vector2(a, b));
  const m = new Mesh(new LatheGeometry(prof, 28).rotateZ(Math.PI / 2), tyreM); m.castShadow = true;
  for (const sx of [-1, 1]) {
    const rim = new Mesh(new CylinderGeometry(rr, rr, 0.02, 20).rotateZ(Math.PI / 2), rimM); rim.position.x = sx * hw * 0.72; m.add(rim);
    const hub = new Mesh(new CylinderGeometry(r * 0.2, r * 0.24, 0.08, 12).rotateZ(Math.PI / 2), steel); hub.position.x = sx * hw * 0.78; m.add(hub);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const nut = new Mesh(new CylinderGeometry(0.022, 0.022, 0.04, 6).rotateZ(Math.PI / 2), steel); nut.position.set(sx * hw * 0.8, Math.sin(a) * r * 0.34, Math.cos(a) * r * 0.34); m.add(nut); }
  }
  return m;
}

/** 8x8 armoured wheeled vehicle with a two-man turret */
function apc8x8(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[-3.9, 0.7], [3.2, 0.7], [4.1, 1.5], [3.6, 2.3], [-3.9, 2.3]], 2.7, p));
  for (const z of [2.5, 1.1, -1.1, -2.5]) for (const x of [-1.25, 1.25]) { const w = wheel(0.62, 0.42); w.position.set(x, 0.62, z); g.add(w); }
  const tur = new Group(); tur.position.set(0, 2.3, 0.2); g.add(tur);
  const tb = hull([[-1.0, 0], [0.9, 0], [1.3, 0.35], [0.8, 0.7], [-1.0, 0.7]], 1.8, p); tur.add(tb);
  const gun = new Mesh(new CylinderGeometry(0.06, 0.07, 2.6, 10).rotateX(Math.PI / 2), steel); gun.position.set(0, 0.35, 2.4); tur.add(gun);
  const sight = new Mesh(new BoxGeometry(0.3, 0.25, 0.3), steel); sight.position.set(0.55, 0.85, 0.3); tur.add(sight);
  for (const x of [-0.75, 0.75]) { const sm = new Mesh(new BoxGeometry(0.3, 0.18, 0.3), steel); sm.position.set(x, 0.45, 0.85); tur.add(sm); } // smoke launchers
  const ramp = rbox(1.6, 1.3, 0.08, 0.03, p); ramp.position.set(0, 1.4, -3.96); g.add(ramp);
  lights(g, 1.0, 1.55, 3.85, -3.98);
  for (const x of [-0.6, 0.6]) { const hatch = new Mesh(new CylinderGeometry(0.35, 0.35, 0.06, 16), p); hatch.position.set(x, 2.34, -2.2); g.add(hatch); }
  return g;
}

/** tracked armoured personnel carrier, low turret with cannon */
function tracked(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[-2.6, 0.55], [2.0, 0.55], [2.75, 1.35], [2.3, 1.9], [-2.6, 1.9]], 2.4, p));
  for (const x of [-1.3, 1.3]) {
    const track = new Mesh(new BoxGeometry(0.42, 0.85, 5.3), black); track.position.set(x, 0.45, 0); track.castShadow = true; g.add(track);
    for (let i = 0; i < 5; i++) { const w = new Mesh(new CylinderGeometry(0.3, 0.3, 0.46, 12).rotateZ(Math.PI / 2), steel); w.position.set(x, 0.34, -1.9 + i * 0.95); g.add(w); }
    const skirt = new Mesh(new BoxGeometry(0.06, 0.4, 5.2), p); skirt.position.set(x * 1.18, 0.95, 0); g.add(skirt);
  }
  const tur = new Group(); tur.position.set(0, 1.9, -0.2); g.add(tur);
  tur.add(hull([[-0.7, 0], [0.6, 0], [0.9, 0.3], [0.5, 0.55], [-0.7, 0.55]], 1.3, p));
  const gun = new Mesh(new CylinderGeometry(0.045, 0.05, 1.8, 10).rotateX(Math.PI / 2), steel); gun.position.set(0, 0.28, 1.6); tur.add(gun);
  return g;
}

/** 4x4 light utility vehicle with canvas-less rear bench */
function utility4x4(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[-2.2, 0.55], [2.1, 0.55], [2.3, 1.15], [1.1, 1.3], [0.6, 1.95], [-0.5, 1.95], [-0.5, 1.3], [-2.2, 1.3]], 1.95, p));
  const ws = new Mesh(new PlaneGeometry(1.7, 0.55), glass); ws.position.set(0, 1.63, 0.86); ws.rotation.x = -0.65; g.add(ws);
  for (const z of [1.45, -1.35]) for (const x of [-0.95, 0.95]) { const w = wheel(0.45, 0.35); w.position.set(x, 0.45, z); g.add(w); }
  const spare = wheel(0.42, 0.3); spare.rotation.y = Math.PI / 2; spare.position.set(0, 1.0, -2.32); g.add(spare);
  const bar = new Mesh(new CylinderGeometry(0.035, 0.035, 1.9, 8).rotateZ(Math.PI / 2), steel); bar.position.set(0, 2.05, -1.3); g.add(bar);
  for (const x of [-0.93, 0.93]) { const post = new Mesh(new CylinderGeometry(0.035, 0.035, 0.75, 8), steel); post.position.set(x, 1.68, -1.3); g.add(post); }
  const ant = new Mesh(new CylinderGeometry(0.008, 0.008, 2.2, 4), steel); ant.position.set(0.85, 2.4, -1.9); g.add(ant);
  const bumper = rbox(2.1, 0.2, 0.2, 0.05); bumper.position.set(0, 0.6, 2.35); g.add(bumper);
  const grille = rbox(1.0, 0.36, 0.04, 0.02, steel); grille.position.set(0, 0.95, 2.36); g.add(grille);
  lights(g, 0.72, 0.98, 2.34, -2.27); mirrors(g, 0.98, 1.45, 0.75);
  for (const z of [1.45, -1.35]) for (const x of [-0.95, 0.95]) { const fl = rbox(0.46, 0.08, 1.05, 0.03, p); fl.position.set(x, 1.0, z); g.add(fl); }
  return g;
}

/** 3-tonne truck, cab-over-engine, canvas tilt */
function truck3t(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[2.0, 0.9], [3.6, 0.9], [3.65, 2.9], [2.0, 2.9]], 2.3, p));
  const ws = new Mesh(new PlaneGeometry(2.0, 0.8), glass); ws.position.set(0, 2.35, 3.71); g.add(ws);
  const bed = rbox(2.4, 0.3, 4.6, 0.05, p); bed.position.set(0, 1.05, -0.5); g.add(bed);
  const tilt = rbox(2.42, 1.7, 4.6, 0.18, std({ color: 0x4a5236, roughness: 1 })); tilt.position.set(0, 2.05, -0.5); g.add(tilt);
  for (let i = 0; i < 4; i++) { const hoop = rbox(2.46, 0.06, 0.06, 0.02, std({ color: 0x3f462e, roughness: 1 })); hoop.position.set(0, 2.88, -2.4 + i * 1.25); g.add(hoop); }
  const chassis = rbox(1.2, 0.3, 7.0, 0.05); chassis.position.set(0, 0.75, 0.6); g.add(chassis);
  const bumper = rbox(2.4, 0.22, 0.18, 0.05); bumper.position.set(0, 0.95, 3.75); g.add(bumper);
  const grille = rbox(1.2, 0.5, 0.04, 0.02, steel); grille.position.set(0, 1.45, 3.7); g.add(grille);
  lights(g, 0.85, 1.45, 3.72); mirrors(g, 1.15, 2.4, 3.3);
  for (const x of [-1.0, 1.0]) { const fender = rbox(0.5, 0.08, 1.3, 0.03); fender.position.set(x, 1.15, 3.0); g.add(fender); }
  for (const z of [3.0, -1.0, -2.3]) for (const x of [-1.0, 1.0]) { const w = wheel(0.55, 0.42); w.position.set(x, 0.55, z); g.add(w); }
  return g;
}

/** 105 mm towed light gun, deployed with trail on the ground */
function lightGun(): Group {
  const g = new Group(), p = paint();
  const cradle = new Mesh(new BoxGeometry(0.45, 0.4, 1.3), p); cradle.position.set(0, 1.15, 0.2); g.add(cradle);
  const brl = new Mesh(new CylinderGeometry(0.07, 0.085, 3.2, 12).rotateX(Math.PI / 2), steel); brl.position.set(0, 1.25, 2.0); brl.rotation.x = -0.18; g.add(brl);
  const mb = new Mesh(new CylinderGeometry(0.11, 0.11, 0.35, 12).rotateX(Math.PI / 2), steel); mb.position.set(0, 1.55, 3.55); g.add(mb);
  const shield = new Mesh(new BoxGeometry(1.7, 0.8, 0.05), p); shield.position.set(0, 1.0, 0.7); g.add(shield);
  for (const x of [-0.8, 0.8]) { const w = wheel(0.55, 0.28); w.position.set(x, 0.55, 0.3); g.add(w); }
  const trail = new Mesh(new BoxGeometry(0.28, 0.2, 3.2), p); trail.position.set(0, 0.45, -1.5); trail.rotation.x = 0.22; g.add(trail);
  const spade = new Mesh(new BoxGeometry(0.6, 0.35, 0.08), steel); spade.position.set(0, 0.12, -3.05); g.add(spade);
  return g;
}


/** main battle tank: long low hull, big turret, 120 mm gun with a fume extractor */
function tank(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[-3.6, 0.55], [3.2, 0.55], [3.75, 1.15], [3.4, 1.55], [-3.6, 1.6]], 3.0, p));
  for (const x of [-1.55, 1.55]) {
    const track = rbox(0.6, 0.9, 7.2, 0.3); track.position.set(x, 0.45, 0); g.add(track);
    for (let i = 0; i < 7; i++) { const w = new Mesh(new CylinderGeometry(0.33, 0.33, 0.62, 14).rotateZ(Math.PI / 2), steel); w.position.set(x, 0.36, -2.9 + i * 0.97); g.add(w); }
    const skirt = rbox(0.08, 0.55, 6.4, 0.03, p); skirt.position.set(x * 1.22, 1.0, 0.2); g.add(skirt);
  }
  const tur = new Group(); tur.position.set(0, 1.6, -0.4); g.add(tur);
  tur.add(hull([[-1.9, 0], [1.4, 0], [2.1, 0.35], [1.6, 0.85], [-1.9, 0.85]], 2.6, p));
  const gun = new Mesh(new CylinderGeometry(0.08, 0.1, 5.0, 12).rotateX(Math.PI / 2), steel); gun.position.set(0, 0.45, 4.4); tur.add(gun);
  const fume = new Mesh(new CylinderGeometry(0.14, 0.14, 0.6, 12).rotateX(Math.PI / 2), steel); fume.position.set(0, 0.45, 4.2); tur.add(fume);
  const mant = rbox(0.8, 0.6, 0.5, 0.08, p); mant.position.set(0, 0.45, 2.1); tur.add(mant);
  for (const x of [-0.7, 0.6]) { const cup = new Mesh(new CylinderGeometry(0.32, 0.36, 0.25, 14), p); cup.position.set(x, 0.98, -0.4); tur.add(cup); }
  const mg = new Mesh(new CylinderGeometry(0.025, 0.025, 1.0, 6).rotateX(Math.PI / 2), steel); mg.position.set(-0.7, 1.25, 0.1); tur.add(mg);
  const bustle = rbox(2.4, 0.5, 0.6, 0.05, p); bustle.position.set(0, 0.5, -2.15); tur.add(bustle);
  lights(g, 1.1, 1.3, 3.6);
  return g;
}

/** utility helicopter on its pad, rotor blades tied down */
function heli(): Group {
  const g = new Group(), p = std({ color: 0x3b4630, roughness: 0.6, metalness: 0.2 });
  const body = new Mesh(new LatheGeometry([[0, -2.6], [0.75, -2.3], [1.15, -1.2], [1.2, 0.8], [1.0, 1.9], [0.55, 2.6], [0, 2.75]].map(([r, y]) => new Vector2(r, y)), 20), p);
  body.rotation.x = Math.PI / 2; body.scale.set(1, 1, 1.05); body.position.y = 1.55; body.castShadow = true; g.add(body);
  const nose = new Mesh(new PlaneGeometry(1.5, 0.8), glass); nose.position.set(0, 1.95, 2.35); nose.rotation.x = -0.6; g.add(nose);
  for (const sx of [-1, 1]) { const w = new Mesh(new PlaneGeometry(0.7, 0.55), glass); w.position.set(sx * 1.17, 1.9, 1.4); w.rotation.y = sx * Math.PI / 2; g.add(w); }
  const door = rbox(0.05, 1.1, 1.4, 0.02, p); door.position.set(1.2, 1.4, 0.1); g.add(door);
  const boom = new Mesh(new CylinderGeometry(0.22, 0.38, 5.6, 12).rotateX(Math.PI / 2), p); boom.position.set(0, 2.15, -5.2); boom.castShadow = true; g.add(boom);
  const fin = rbox(0.12, 1.5, 0.9, 0.05, p); fin.position.set(0, 2.85, -7.9); fin.rotation.x = -0.3; g.add(fin);
  const stab = rbox(1.8, 0.07, 0.5, 0.03, p); stab.position.set(0, 2.2, -7.3); g.add(stab);
  const trot = new Mesh(new BoxGeometry(0.05, 1.7, 0.18), black); trot.position.set(0.14, 3.1, -8.0); g.add(trot);
  const eng = rbox(1.3, 0.6, 2.4, 0.2, p); eng.position.set(0, 3.0, -0.4); g.add(eng);
  const mast = new Mesh(new CylinderGeometry(0.1, 0.12, 0.6, 10), steel); mast.position.set(0, 3.55, 0); g.add(mast);
  for (let k = 0; k < 4; k++) { const bl = new Mesh(new BoxGeometry(0.42, 0.05, 7.2), black); bl.geometry.translate(0, 0, 3.6); bl.position.set(0, 3.85, 0); bl.rotation.y = k * Math.PI / 2 + 0.4; bl.rotation.x = 0.04; g.add(bl); }
  for (const x of [-1.1, 1.1]) { const sk = new Mesh(new CylinderGeometry(0.05, 0.05, 3.6, 8).rotateX(Math.PI / 2), steel); sk.position.set(x, 0.08, 0.2); g.add(sk); for (const z of [-0.9, 1.1]) { const st = new Mesh(new CylinderGeometry(0.04, 0.04, 0.75, 6), steel); st.position.set(x * 0.85, 0.42, z); st.rotation.z = x > 0 ? 0.3 : -0.3; g.add(st); } }
  // painted helipad under it
  const pad = new Mesh(new CylinderGeometry(7.5, 7.5, 0.05, 40), std({ color: 0x55585a, roughness: 0.95 })); pad.position.set(0, 0.02, -1.5); pad.receiveShadow = true; g.add(pad);
  const ring = new Mesh(new CylinderGeometry(6.4, 6.4, 0.06, 40, 1, true), std({ color: 0xe8e2c8, side: DoubleSide })); ring.scale.y = 0.6; ring.position.set(0, 0.04, -1.5); g.add(ring);
  return g;
}

/** multiple rocket launcher on a 6x6 truck */
function rocket(): Group {
  const g = truck3t();
  // swap the canvas tilt for a launcher pod
  g.children.filter(c => (c as Mesh).geometry && (c as Mesh).position.y > 1.9 && (c as Mesh).position.z < 2).forEach(c => g.remove(c));
  const p = paint();
  const pod = rbox(2.0, 1.0, 3.6, 0.06, p); pod.position.set(0, 2.2, -0.9); pod.rotation.x = -0.3; g.add(pod);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const t = new Mesh(new CylinderGeometry(0.11, 0.11, 0.05, 10).rotateX(Math.PI / 2), black); t.position.set(-0.75 + i * 0.3, 2.0 + j * 0.3 * Math.cos(0.3), 0.95 + j * 0.3 * Math.sin(0.3) - 0.02); g.add(t); }
  const base = rbox(1.6, 0.4, 1.2, 0.05, steel); base.position.set(0, 1.45, -1.2); g.add(base);
  return g;
}

/** field ambulance on the 4x4 chassis with a box body */
function ambulance(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[0.6, 0.55], [2.1, 0.55], [2.3, 1.15], [1.6, 1.3], [1.2, 1.95], [0.6, 1.95]], 1.95, p));
  const ws = new Mesh(new PlaneGeometry(1.7, 0.55), glass); ws.position.set(0, 1.63, 1.45); ws.rotation.x = -0.65; g.add(ws);
  const box = rbox(2.1, 1.75, 2.8, 0.08, p); box.position.set(0, 1.55, -0.8); g.add(box);
  const red = std({ color: 0xb01818, roughness: 0.6 }), white = std({ color: 0xf2f2ee, roughness: 0.6 });
  for (const sx of [-1, 1]) {
    const pl = new Mesh(new PlaneGeometry(0.9, 0.9), white); pl.position.set(sx * 1.06, 1.7, -0.8); pl.rotation.y = sx * Math.PI / 2; g.add(pl);
    const h = new Mesh(new PlaneGeometry(0.7, 0.2), red), v = new Mesh(new PlaneGeometry(0.2, 0.7), red);
    for (const m of [h, v]) { m.position.set(sx * 1.07, 1.7, -0.8); m.rotation.y = sx * Math.PI / 2; g.add(m); }
  }
  for (const z of [1.45, -1.35]) for (const x of [-0.95, 0.95]) { const w = wheel(0.45, 0.35); w.position.set(x, 0.45, z); g.add(w); }
  const bumper = rbox(2.1, 0.2, 0.2, 0.05); bumper.position.set(0, 0.6, 2.35); g.add(bumper);
  lights(g, 0.72, 0.98, 2.34, -2.22); mirrors(g, 0.98, 1.45, 1.3);
  return g;
}

export const ASSETS: Omit<AssetInfo, 'x' | 'z' | 'mesh' | 'box' | 'home'>[] = [
  { id: '8x8', name: 'Kenderaan Perisai 8x8', type: 'Kenderaan tempur infantri beroda', role: 'Bawa seksyen infantri ke medan dan beri bantuan tembakan.', facts: ['Kru 3 + 8 askar', 'Meriam 30 mm dalam turet', 'Boleh berenang & tahan periuk api ringan'] },
  { id: 'trek', name: 'Kenderaan Perisai Berantai', type: 'Pengangkut personel berperisai (APC)', role: 'Gerak merentas paya dan ladang di mana roda tak sesuai.', facts: ['Kru 3 + 8 askar', 'Meriam 25 mm', 'Rantai besi untuk tanah lembut'] },
  { id: '4x4', name: 'Kenderaan Utiliti 4x4', type: 'Kenderaan ringan pelbagai guna', role: 'Rondaan, komunikasi dan bawa pegawai di jalan ladang.', facts: ['4 hingga 6 orang', 'Bar senjata di belakang', 'Antena radio untuk Semboyan'] },
  { id: 'lori', name: 'Lori 3 Tan', type: 'Trak logistik taktikal', role: 'Bawa askar, catuan, peluru dan khemah.', facts: ['Muat 20 askar atau 3 tan barang', 'Kanvas boleh dibuka', 'Penarik meriam 105 mm'] },
  { id: 'meriam', name: 'Meriam Ringan 105 mm', type: 'Meriam tarik (artileri medan)', role: 'Bantuan tembakan tidak langsung untuk briged infantri.', facts: ['Krew 6 orang', 'Ditarik lori 3 tan', 'Jarak tembak belasan kilometer'] },
  { id: 'kebal', name: 'Kereta Kebal Tempur Utama', type: 'Kereta kebal (Kor Armor)', role: 'Gempur dan lindungi infantri dengan perisai tebal dan meriam besar.', facts: ['Kru 4 orang', 'Meriam licin 120 mm', 'Seberat lebih 45 tan'] },
  { id: 'roket', name: 'Pelancar Roket Berganda', type: 'Sistem roket artileri atas trak', role: 'Hujani sasaran jauh dengan roket dalam masa beberapa saat.', facts: ['Kru 3 orang', '18 tiub roket', 'Tembak dan beredar sebelum dikesan'] },
  { id: 'ambulans', name: 'Ambulans Medan', type: 'Kenderaan perubatan 4x4', role: 'Pindahkan anggota cedera dari barisan hadapan ke pos rawatan.', facts: ['2 pengusung', 'Kor Kesihatan menjaganya', 'Tanda palang merah dilindungi undang-undang perang'] },
  { id: 'heli', name: 'Helikopter Utiliti', type: 'Helikopter angkut sederhana', role: 'Hantar askar ke hutan, bekalkan logistik dan pindahan perubatan (CASEVAC).', facts: ['Muat sekitar 12 askar', 'Juruterbang dan kru dari Kor Udara', 'Mendarat di zon pendaratan kecil di hutan'] },
];

/** stowage and fittings added to every vehicle: whip antennas, jerrycans, number plates, tow cables, track links */
function detail(g: Group, id: string): void {
  const jerryM = std({ color: 0x3c4a2a, roughness: 0.6, metalness: 0.2 });
  const jerry = (x: number, y: number, z: number, ry = 0) => { const j = rbox(0.17, 0.46, 0.34, 0.03, jerryM); j.position.set(x, y, z); j.rotation.y = ry; g.add(j); const cap = new Mesh(new CylinderGeometry(0.025, 0.025, 0.05, 8), steel); cap.position.set(x, y + 0.26, z + 0.1); g.add(cap); };
  const whip = (x: number, y: number, z: number, h = 2.6) => { const b = new Mesh(new CylinderGeometry(0.04, 0.05, 0.12, 8), steel); b.position.set(x, y, z); g.add(b); const w = new Mesh(new CylinderGeometry(0.006, 0.01, h, 4), steel); w.position.set(x, y + h / 2, z); w.rotation.x = -0.12; g.add(w); };
  const plate = (y: number, z: number, back: boolean) => { const pm = std({ map: signTex('Z 4271', '', '#111111'), roughness: 0.6 }); const p = new Mesh(new PlaneGeometry(0.5, 0.14), pm); p.position.set(0, y, z); if (back) p.rotation.y = Math.PI; g.add(p); };
  const cable = (x: number, y: number, z: number) => { const c = new Mesh(new TorusGeometry(0.22, 0.025, 6, 16), steel); c.position.set(x, y, z); c.rotation.y = Math.PI / 2; g.add(c); };
  switch (id) {
    case '8x8': whip(-0.9, 2.35, -2.8); whip(0.9, 2.35, -2.8, 2.2); plate(1.0, 4.05, false); plate(1.0, -4.0, true); jerry(1.42, 1.6, -3.2); cable(-1.42, 1.6, 1.8); break;
    case 'trek': whip(-0.8, 1.95, -2.2); whip(0.8, 1.95, -2.2, 2.0); jerry(1.3, 2.15, -2.4, 0); for (let i = 0; i < 4; i++) { const l = rbox(0.38, 0.06, 0.16, 0.02, steel); l.position.set(-0.6 + i * 0.4, 1.72, 2.45); l.rotation.x = -0.6; g.add(l); } break;
    case '4x4': jerry(-0.6, 1.25, -2.3); jerry(0.6, 1.25, -2.3); plate(0.85, 2.38, false); plate(0.9, -2.3, true); { const tarp = new Mesh(new CylinderGeometry(0.16, 0.16, 1.6, 10).rotateZ(Math.PI / 2), std({ color: 0x4c5636, roughness: 1 })); tarp.position.set(0, 1.45, -1.7); g.add(tarp); } break;
    case 'lori': jerry(1.3, 1.4, 1.2); jerry(-1.3, 1.4, 1.2); plate(1.05, 3.85, false); plate(1.2, -2.85, true); whip(1.05, 2.95, 2.4, 1.8); break;
    case 'kebal': { whip(-1.0, 2.6, -2.2); whip(1.0, 2.6, -2.2, 2.4); for (let i = 0; i < 6; i++) { const l = rbox(0.45, 0.06, 0.18, 0.02, steel); l.position.set(-1.1 + i * 0.44, 1.25, 3.45); l.rotation.x = -0.75; g.add(l); }
      const roll = new Mesh(new CylinderGeometry(0.18, 0.18, 2.0, 10).rotateZ(Math.PI / 2), std({ color: 0x4c5636, roughness: 1 })); roll.position.set(0, 2.25, -2.9); g.add(roll); jerry(1.6, 1.85, -3.0); break; }
    case 'roket': plate(1.05, 3.85, false); jerry(1.3, 1.4, 1.2); whip(1.05, 2.95, 2.4, 1.8); break;
    case 'ambulans': plate(0.85, 2.38, false); { const bar = rbox(0.9, 0.12, 0.2, 0.04, std({ color: 0x2255cc, emissive: 0x112266, roughness: 0.3 })); bar.position.set(0, 2.0, 1.25); g.add(bar); } break;
    case 'meriam': { const box = rbox(0.5, 0.35, 0.8, 0.03, jerryM); box.position.set(1.4, 0.18, -1.2); g.add(box); const box2 = box.clone(); box2.position.set(1.4, 0.53, -1.2); g.add(box2); break; }
  }
}

/** build the asset park centred at (cx, cz); returns plaque positions for interaction */
export function buildAssets(scene: Scene, colliders: Box[], cx: number, cz: number): AssetInfo[] {
  const pad = new Mesh(new PlaneGeometry(60, 26), std({ map: asphaltTex(), color: 0xb8b8b0, roughness: 0.95 }));
  (pad.material as MeshStandardMaterial).map!.repeat.set(4, 2);
  pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; scene.add(pad);
  // sign gantry
  const sign = new Mesh(new PlaneGeometry(8, 1.5), std({ map: signTex('KAWASAN ASET', 'Motor Pool · Lihat, jangan sentuh', '#2c3a20'), roughness: 0.6, side: DoubleSide }));
  sign.position.set(cx, 3.4, cz + 13.2); scene.add(sign);
  for (const sx of [-4, 4]) { const post = new Mesh(new CylinderGeometry(0.08, 0.08, 4.2, 8), steel); post.position.set(cx + sx, 2.1, cz + 13.2); scene.add(post); }

  const makers: Record<string, () => Group> = { '8x8': apc8x8, trek: tracked, '4x4': utility4x4, lori: truck3t, meriam: lightGun, kebal: tank, roket: rocket, ambulans: ambulance, heli };
  const out: AssetInfo[] = [];
  ASSETS.forEach((a, i) => {
    // the helicopter sits on its own pad north of the row; the rest stand in a row facing the plaques
    const isHeli = a.id === 'heli';
    const x = isHeli ? cx : cx - 24.5 + i * 7, z = isHeli ? cz - 24 : cz - 2;
    const m = makers[a.id](); detail(m, a.id); m.position.set(x, 0, z); m.rotation.y = 0; scene.add(m); // facing +z (south, toward the plaques)
    const len = a.id === '8x8' ? 4.3 : a.id === 'lori' || a.id === 'roket' ? 3.8 : a.id === 'meriam' ? 3.6 : a.id === 'kebal' ? 4.7 : a.id === 'heli' ? 2.8 : a.id === 'ambulans' ? 2.4 : 2.8;
    const wid = a.id === '4x4' || a.id === 'meriam' ? 1.1 : a.id === 'kebal' ? 1.9 : 1.45;
    const box = { minX: x - wid, maxX: x + wid, minZ: z - len, maxZ: z + len };
    colliders.push(box);
    // plaque on a post in front
    const pl = new Mesh(new PlaneGeometry(2.4, 0.55), std({ map: signTex(a.name.toUpperCase(), a.type, '#22301a'), roughness: 0.7 }));
    pl.position.set(x, 1.1, z + len + 2.4); pl.rotation.x = -0.4; scene.add(pl);
    const post = new Mesh(new BoxGeometry(0.08, 0.9, 0.08), steel); post.position.set(x, 0.45, z + len + 2.35); scene.add(post);
    out.push({ ...a, x, z: z + len + 3.2, mesh: m, box, home: [x, z] });
  });
  return out;
}
