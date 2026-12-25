import { BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, RingGeometry, Scene } from 'three';
import { model, type ModelId } from './Models';
import { asphaltTex, signTex } from './Textures';
import type { Box } from './Camp';

// Motor pool / asset park: army vehicles and a towed gun on a hardstand, each with an info plaque.
// The vehicles are Blender models (Models.ts); simplified look-alikes with no markings or crests.

export interface AssetInfo { id: string; name: string; type: string; role: string; facts: string[]; x: number; z: number; mesh: Group; box: Box; home: [number, number] }

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
const steel = std({ color: 0x2a2d2a, roughness: 0.45, metalness: 0.6 });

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

/** number plates and the helipad: the rest of the detail is in the models */
function detail(g: Group, id: string): void {
  const plate = (y: number, z: number, back: boolean) => { const p = new Mesh(new PlaneGeometry(0.5, 0.14), std({ map: signTex('Z 4271', '', '#111111'), roughness: 0.6 })); p.position.set(0, y, z); if (back) p.rotation.y = Math.PI; g.add(p); };
  if (id === '8x8') { plate(1.0, 4.12, false); plate(1.2, -4.06, true); }
  if (id === '4x4' || id === 'ambulans') { plate(0.66, 2.5, false); plate(0.7, -2.36, true); }
  if (id === 'heli') {
    const pad = new Mesh(new CylinderGeometry(7.5, 7.5, 0.05, 40), std({ color: 0x55585a, roughness: 0.95 })); pad.position.set(0, 0.02, -1.5); pad.receiveShadow = true; g.add(pad);
    const ring = new Mesh(new RingGeometry(6.1, 6.5, 48).rotateX(-Math.PI / 2), std({ color: 0xe8e2c8, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 })); ring.position.set(0, 0.05, -1.5); g.add(ring);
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

  const ids: Record<string, ModelId> = { '8x8': 'x8', trek: 'trek', '4x4': 'x4', lori: 'lori', meriam: 'meriam', kebal: 'kebal', roket: 'roket', ambulans: 'ambulans', heli: 'heli' };
  const out: AssetInfo[] = [];
  ASSETS.forEach((a, i) => {
    // the helicopter sits on its own pad north of the row; the rest stand in a row facing the plaques
    const isHeli = a.id === 'heli';
    const x = isHeli ? cx : cx - 24.5 + i * 7, z = isHeli ? cz - 24 : cz - 2;
    const m = model(ids[a.id]); detail(m, a.id); m.position.set(x, 0, z); m.rotation.y = 0; scene.add(m); // facing +z (south, toward the plaques)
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
