import {
  BoxGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Scene, Shape,
} from 'three';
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

/** side profile extruded across the width (profile in z/y, extruded along x) */
function hull(profile: [number, number][], width: number, mat: MeshStandardMaterial): Mesh {
  const sh = new Shape(); profile.forEach(([z, y], i) => i ? sh.lineTo(z, y) : sh.moveTo(z, y));
  const g = new ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2);
  const m = new Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function wheel(r: number, w: number): Mesh {
  const m = new Mesh(new CylinderGeometry(r, r, w, 18).rotateZ(Math.PI / 2), black); m.castShadow = true;
  const hub = new Mesh(new CylinderGeometry(r * 0.45, r * 0.45, w + 0.02, 10).rotateZ(Math.PI / 2), steel); m.add(hub);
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
  const ramp = new Mesh(new BoxGeometry(1.6, 1.3, 0.06), p); ramp.position.set(0, 1.4, -3.94); g.add(ramp);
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
  return g;
}

/** 3-tonne truck, cab-over-engine, canvas tilt */
function truck3t(): Group {
  const g = new Group(), p = paint();
  g.add(hull([[2.0, 0.9], [3.6, 0.9], [3.65, 2.9], [2.0, 2.9]], 2.3, p));
  const ws = new Mesh(new PlaneGeometry(2.0, 0.8), glass); ws.position.set(0, 2.35, 3.71); g.add(ws);
  const bed = new Mesh(new BoxGeometry(2.4, 0.25, 4.6), p); bed.position.set(0, 1.05, -0.5); g.add(bed);
  const tilt = new Mesh(new BoxGeometry(2.4, 1.7, 4.6), std({ color: 0x4a5236, roughness: 1 })); tilt.position.set(0, 2.0, -0.5); tilt.castShadow = true; g.add(tilt);
  const chassis = new Mesh(new BoxGeometry(1.2, 0.3, 7.0), black); chassis.position.set(0, 0.75, 0.6); g.add(chassis);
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

export const ASSETS: Omit<AssetInfo, 'x' | 'z' | 'mesh' | 'box' | 'home'>[] = [
  { id: '8x8', name: 'Kenderaan Perisai 8x8', type: 'Kenderaan tempur infantri beroda', role: 'Bawa seksyen infantri ke medan dan beri bantuan tembakan.', facts: ['Kru 3 + 8 askar', 'Meriam 30 mm dalam turet', 'Boleh berenang & tahan periuk api ringan'] },
  { id: 'trek', name: 'Kenderaan Perisai Berantai', type: 'Pengangkut personel berperisai (APC)', role: 'Gerak merentas paya dan ladang di mana roda tak sesuai.', facts: ['Kru 3 + 8 askar', 'Meriam 25 mm', 'Rantai besi untuk tanah lembut'] },
  { id: '4x4', name: 'Kenderaan Utiliti 4x4', type: 'Kenderaan ringan pelbagai guna', role: 'Rondaan, komunikasi dan bawa pegawai di jalan ladang.', facts: ['4 hingga 6 orang', 'Bar senjata di belakang', 'Antena radio untuk Semboyan'] },
  { id: 'lori', name: 'Lori 3 Tan', type: 'Trak logistik taktikal', role: 'Bawa askar, catuan, peluru dan khemah.', facts: ['Muat 20 askar atau 3 tan barang', 'Kanvas boleh dibuka', 'Penarik meriam 105 mm'] },
  { id: 'meriam', name: 'Meriam Ringan 105 mm', type: 'Meriam tarik (artileri medan)', role: 'Bantuan tembakan tidak langsung untuk briged infantri.', facts: ['Krew 6 orang', 'Ditarik lori 3 tan', 'Jarak tembak belasan kilometer'] },
];

/** build the asset park centred at (cx, cz); returns plaque positions for interaction */
export function buildAssets(scene: Scene, colliders: Box[], cx: number, cz: number): AssetInfo[] {
  const pad = new Mesh(new PlaneGeometry(56, 26), std({ map: asphaltTex(), color: 0xb8b8b0, roughness: 0.95 }));
  (pad.material as MeshStandardMaterial).map!.repeat.set(4, 2);
  pad.rotation.x = -Math.PI / 2; pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; scene.add(pad);
  // sign gantry
  const sign = new Mesh(new PlaneGeometry(8, 1.5), std({ map: signTex('KAWASAN ASET', 'Motor Pool · Lihat, jangan sentuh', '#2c3a20'), roughness: 0.6, side: DoubleSide }));
  sign.position.set(cx, 3.4, cz + 13.2); scene.add(sign);
  for (const sx of [-4, 4]) { const post = new Mesh(new CylinderGeometry(0.08, 0.08, 4.2, 8), steel); post.position.set(cx + sx, 2.1, cz + 13.2); scene.add(post); }

  const makers: Record<string, () => Group> = { '8x8': apc8x8, trek: tracked, '4x4': utility4x4, lori: truck3t, meriam: lightGun };
  const out: AssetInfo[] = [];
  ASSETS.forEach((a, i) => {
    const x = cx - 22 + i * 11, z = cz - 2;
    const m = makers[a.id](); m.position.set(x, 0, z); m.rotation.y = 0; scene.add(m); // facing +z (south, toward the plaques)
    const len = a.id === '8x8' ? 4.3 : a.id === 'lori' ? 3.8 : a.id === 'meriam' ? 3.6 : 2.8, wid = a.id === '4x4' || a.id === 'meriam' ? 1.1 : 1.45;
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
