// RKAT (Rumah Keluarga Angkatan Tentera): the married quarters annex east of the camp.
// Flats, terrace houses, a primary school, a kindergarten, a surau, a corner shop and a
// playground, with families going about their day. All names are fictional.
import {
  BoxGeometry, Color, ConeGeometry, Matrix4, CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Scene, SphereGeometry,
  TorusGeometry, Vector3,
} from 'three';
import { signTex } from './Textures';
import { bahan } from './Bahan';
import { banyak, letak, model, papan } from './Models';
import { kosong } from './Camp';
import { sedan } from './Town';
import { Soldier, SKINS } from '../player/Soldier';
import type { Box } from './Camp';

export const RKAT = {
  minX: 110, maxX: 230, minZ: -20, maxZ: 124,
  gate: new Vector3(110, 0, 23),
  rumah: new Vector3(124, 0, 36),      // the player's terrace house door (No. 1, Jalan Perwira 2)
  sekolah: new Vector3(140, 0, 93),    // school door
  tadika: new Vector3(190, 0, 94.2),   // kindergarten door (the ustazah teaches here)
  surau: new Vector3(210, 0, 94.6),
  kedai: new Vector3(224, 0, 9.4),
  taman: new Vector3(200, 0, 66),
};

export interface Person { s: Soldier; name: string; lines: string[]; role?: 'ustazah' | 'cikgu' | 'keluarga'; walk?: [number, number][]; leg: number; pace: number }

export interface Rkat {
  people: Person[];
  update(dt: number, player: Vector3): void;
  visit: { show(): void; hide(): void; shown: boolean };
}

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);

export function buildRkat(scene: Scene, colliders: Box[]): Rkat {
  const root = new Group(); scene.add(root);
  const sign = (t: string, sub: string, w: number) => new Mesh(new PlaneGeometry(w, w * 0.1875), std({ map: signTex(t, sub), emissive: 0xffffff, emissiveMap: signTex(t, sub), emissiveIntensity: 0.15, roughness: 0.6 }));
  const flat = (w: number, d: number, x: number, z: number, m: MeshStandardMaterial, y = 0.012) => {
    const p = new Mesh(new PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; root.add(p); return p;
  };
  const road = (w: number, d: number, x: number, z: number) => {
    const b = bahan('asfalt', w, d, 4, 0xffffff, { wet: 0.75 }), m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
    flat(w, d, x, z, m, 0.015 + (w > d ? 0.002 : 0)); kosong.push({ minX: x - w / 2 - 0.3, maxX: x + w / 2 + 0.3, minZ: z - d / 2 - 0.3, maxZ: z + d / 2 + 0.3 });
  };
  road(116, 7, 170, 23);      // Jalan Perwira (from the RKAT gate)
  road(6, 136, 170, 52);      // Jalan Perwira 2 (north-south)
  const lawn = std({ color: 0x7aa24a, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 });

  const tingkap: Matrix4[] = [];
  /** a plastered building with a gable roof; floors > 1 repeats the window band */
  const house = (x: number, z: number, w: number, d: number, floors: number, wall: string, trim: string, roof: string, door: 'nz' | 'pz', label?: [string, string]) => {
    const h = floors * 3.2;
    const g = new Group(); g.position.set(x, 0, z); root.add(g);
    const mw = bahan('dinding', w, h, 3, new Color(wall).getHex()), md = bahan('dinding', d, h, 3, new Color(wall).getHex()), tp = bahan('simen', w, d, 2.5);
    const body = new Mesh(new BoxGeometry(w, h, d), [md, md, tp, tp, mw, mw]);
    body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const dado = new Mesh(new BoxGeometry(w + 0.05, 0.8, d + 0.05), bahan('dinding', w, 0.8, 3, new Color(trim).getHex())); dado.position.y = 0.4; g.add(dado);
    const apr = new Mesh(new BoxGeometry(w + 2, 0.1, d + 2), bahan('simen', w + 2, d + 2, 2.5, 0xffffff, { wet: 0.4 })); apr.position.y = 0.02; apr.receiveShadow = true; g.add(apr);
    for (const [L, hx, hz, ry] of [[w, 0, d / 2, 0], [w, 0, -d / 2, Math.PI], [d, w / 2, 0, Math.PI / 2], [d, -w / 2, 0, -Math.PI / 2]] as const) { const n = Math.max(1, Math.floor((L - 1) / 3)); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const q = (i - (n - 1) / 2) * (L / n); if (f === 0 && hz && (hz > 0) === (door === 'pz') && Math.abs(q) < 1.6) continue; tingkap.push(letak(x + hx + (hx ? 0 : q), z + hz + (hx ? q : 0), ry, 1, f * 3.2 + 1.95)); } }
    const rh = Math.min(2.6, d * 0.28);
    const rf = new Mesh(new ConeGeometry(1, 1, 4, 1, true), bahan(new Color(roof).r > 0.3 ? 'genting' : 'zink', w * 3, 5, 2.4, new Color(roof).r > 0.3 ? 0xffffff : new Color(roof).lerp(new Color(0xffffff), 0.2).getHex()));
    // rotate inside a parent and scale the parent, so the hip roof stays square to the walls
    const rg = new Group(); rf.rotation.y = Math.PI / 4; rf.castShadow = true; rg.add(rf);
    rg.scale.set((w + 1) * 0.7071, rh, (d + 1) * 0.7071); rg.position.y = h + rh / 2; g.add(rg);
    const dz = door === 'nz' ? -d / 2 : d / 2, rot = door === 'nz' ? Math.PI : 0;
    if (label) { const sg = sign(label[0], label[1], Math.min(6, w * 0.6)); sg.position.set(0, Math.min(h - 0.6, 3.4), dz + (door === 'nz' ? -0.07 : 0.07)); sg.rotation.y = rot; g.add(sg); }
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    return { g, h, dz, rot };
  };
  const doorAt = (g: Group, x: number, dz: number, rot: number, color = 0x5a3b22) => {
    const dg = new Group(); dg.position.set(x, 0, dz); dg.rotation.y = rot; g.add(dg);
    const dr = model('pintu_m'); void color; dg.add(dr);
    const st = new Mesh(new BoxGeometry(1.6, 0.16, 0.9), std({ color: 0xa8a49a, roughness: 0.9 })); st.position.set(0, 0.08, 0.45); dg.add(st);
    return dg;
  };

  // ---------------- gate, guard hut and boundary sign ----------------
  {
    const arch = new Group(); arch.position.set(111.5, 0, 23); root.add(arch);
    for (const sz of [-4.2, 4.2]) { const p = new Mesh(new BoxGeometry(0.5, 4.2, 0.5), std({ color: 0xf2f0ea, roughness: 0.8 })); p.position.set(0, 2.1, sz); arch.add(p); }
    const top = sign('RKAT BUKIT GAJAH', 'Rumah Keluarga Angkatan Tentera · Had laju 20', 8.6); top.position.set(-0.1, 4.4, 0); top.rotation.y = -Math.PI / 2; arch.add(top);
    const top2 = top.clone(); top2.position.x = 0.1; top2.rotation.y = Math.PI / 2; arch.add(top2);
    const hut = new Mesh(new BoxGeometry(2.4, 2.6, 2.4), std({ color: 0xe9e1c8, roughness: 0.9 })); hut.position.set(115, 1.3, 30); hut.castShadow = true; root.add(hut);
    const hr = new Mesh(new BoxGeometry(3, 0.2, 3), std({ color: 0x2f5b3a })); hr.position.set(115, 2.7, 30); root.add(hr);
    colliders.push({ minX: 113.8, maxX: 116.2, minZ: 28.8, maxZ: 31.2 });
  }

  // ---------------- flats (rumah pangsa), corner shop ----------------
  for (const x of [140, 200]) {
    const f = model('flat'); f.position.set(x, 0, 1); root.add(f); colliders.push({ minX: x - 15, maxX: x + 15, minZ: -3.5, maxZ: 5.5 }); kosong.push({ minX: x - 17, maxX: x + 17, minZ: -5, maxZ: 19 });
    const sg = sign(`RUMAH PANGSA ${x === 140 ? 'BLOK A' : 'BLOK B'}`, '5 tingkat · 40 unit', 5); sg.position.set(x + 19, 2.4, 16); root.add(sg); for (const q of [-2, 2]) { const p = new Mesh(new CylinderGeometry(0.05, 0.05, 2.8, 8), std({ color: 0x8a8d8f, metalness: 0.6, roughness: 0.4 })); p.position.set(x + 19 + q, 1.4, 15.95); root.add(p); }
    { const b = bahan('asfalt', 34, 12, 4, 0xffffff, { wet: 0.75 }), m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; m.polygonOffset = true; m.polygonOffsetFactor = -1; flat(34, 12, x, 12.5, m, 0.013); }
    for (let i = 0; i < 4; i++) { const car = sedan([0xb8bcc2, 0x8e1b1b, 0xeeeeee, 0x1d2a44][(i + x) % 4]); car.position.set(x - 12 + i * 3.1, 0, 11); root.add(car); colliders.push({ minX: x - 13 + i * 3.1, maxX: x - 11 + i * 3.1, minZ: 8.8, maxZ: 13.2 }); }
    root.add(banyak(x === 140 ? 'kapcai' : 'skuter', [0, 1, 2, 3].map(i => letak(x + 3 + i * 0.9, 10, Math.PI))));
  }
  {
    const k = house(224, 2, 8, 9, 1, '#f3e9b8', '#b0322a', '#b0322a', 'pz', ['KEDAI RUNCIT KAK TON', 'Roti · susu · topup']);
    doorAt(k.g, 0, k.dz, k.rot, 0x6a8ab0);
    const aw = new Mesh(new BoxGeometry(7.6, 0.12, 2), std({ color: 0xc23a2a, roughness: 0.7 })); aw.position.set(224, 2.7, 7.4); aw.rotation.x = 0.15; root.add(aw);
  }

  // ---------------- terrace houses (rumah teres) ----------------
  for (const cx of [140, 200]) for (let u = 0; u < 3; u++) {
    const x = cx - 14 + u * 14, g = model('teres'), n = u * 2 + 1 + (cx === 200 ? 6 : 0); g.position.set(x, 0, 41.5); g.rotation.y = Math.PI; root.add(g);
    // seen from the road the first unit is on the left: papan_1 is the unit at the smaller x
    papan(g, 1, signTex('No. ' + n, n === 1 ? 'Rumah anda' : 'Jln Perwira 2', '#2a2f33'), 0.2); papan(g, 0, signTex('No. ' + (n + 1), 'Jln Perwira 2', '#2a2f33'), 0.2);
    colliders.push({ minX: x - 7, maxX: x + 7, minZ: 38.6, maxZ: 49.5 }); kosong.push({ minX: x - 8, maxX: x + 8, minZ: 32.5, maxZ: 50.5 });
  }

  // ---------------- playground ----------------
  {
    const t = RKAT.taman; const pg = new Group(); pg.position.copy(t); root.add(pg);
    flat(20, 14, t.x, t.z, std({ color: 0xd8c49a, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), 0.014);
    const red = std({ color: 0xd83a2a, roughness: 0.5 }), yel = std({ color: 0xf2c230, roughness: 0.5 }), blu = std({ color: 0x2f6ab8, roughness: 0.5 }), steel = std({ color: 0x9a9a9a, metalness: 0.6, roughness: 0.4 });
    // slide
    const tower = new Mesh(new BoxGeometry(1.6, 0.15, 1.6), yel); tower.position.set(-5, 1.8, 0); pg.add(tower);
    for (const [px, pz] of [[-5.7, -0.7], [-4.3, -0.7], [-5.7, 0.7], [-4.3, 0.7]]) { const p = new Mesh(new CylinderGeometry(0.06, 0.06, 2.4, 8), blu); p.position.set(px, 1.2, pz); pg.add(p); }
    const roofp = new Mesh(new ConeGeometry(1.2, 0.8, 4), red); roofp.position.set(-5, 2.8, 0); roofp.rotation.y = Math.PI / 4; pg.add(roofp);
    const slide = new Mesh(new BoxGeometry(0.8, 0.06, 3.4), red); slide.position.set(-5, 0.95, 2.3); slide.rotation.x = -0.56; pg.add(slide);
    // swings
    const bar = new Mesh(new CylinderGeometry(0.06, 0.06, 4.4, 8), steel); bar.rotation.z = Math.PI / 2; bar.position.set(2, 2.4, -3); pg.add(bar);
    for (const sx of [0, 4]) for (const sz of [-0.8, 0.8]) { const l = new Mesh(new CylinderGeometry(0.05, 0.05, 2.7, 6), steel); l.position.set(sx, 1.2, -3 + sz); l.rotation.x = sz > 0 ? -0.3 : 0.3; pg.add(l); }
    for (const sx of [1.2, 2.8]) { const seat = new Mesh(new BoxGeometry(0.5, 0.05, 0.25), yel); seat.position.set(sx, 0.55, -3); pg.add(seat); }
    // see-saw and benches
    const ss = new Mesh(new BoxGeometry(3.4, 0.08, 0.3), blu); ss.position.set(3, 0.45, 3); ss.rotation.z = 0.18; pg.add(ss);
    const piv = new Mesh(new CylinderGeometry(0.15, 0.25, 0.42, 8), steel); piv.position.set(3, 0.21, 3); pg.add(piv);
    for (const bx of [-8.5, 8.5]) { const b = new Mesh(new BoxGeometry(2, 0.1, 0.5), std({ color: 0x6a4a2a })); b.position.set(bx, 0.45, 5.5); pg.add(b); }
    const ts = sign('TAMAN PERMAINAN', 'Kanak-kanak diawasi ibu bapa', 4); ts.position.set(0, 2.4, -7.2); pg.add(ts);
    const tp = new Mesh(new BoxGeometry(0.1, 2.6, 0.1), steel); tp.position.set(-1.8, 1.3, -7.25); pg.add(tp); const tp2 = tp.clone(); tp2.position.x = 1.8; pg.add(tp2);
  }

  // ---------------- school, kindergarten, surau ----------------
  {
    flat(40, 18, 140, 72, lawn, 0.013);
    for (const gx of [121.5, 158.5]) {
      const gp = new Group(); gp.position.set(gx, 0, 72); root.add(gp);
      const w = std({ color: 0xffffff });
      for (const sz of [-2.4, 2.4]) { const p = new Mesh(new CylinderGeometry(0.06, 0.06, 2.2, 8), w); p.position.set(0, 1.1, sz); gp.add(p); }
      const cb = new Mesh(new CylinderGeometry(0.06, 0.06, 4.8, 8), w); cb.rotation.x = Math.PI / 2; cb.position.y = 2.2; gp.add(cb);
    }
    for (const [x, t, u] of [[129, 'SK BUKIT GAJAH', 'Berilmu · Berdisiplin · Berbakti'], [151, 'BLOK ILMU', 'Perpustakaan · Makmal'] ] as const) { const g = model('awam'); g.position.set(x, 0, 100); g.rotation.y = Math.PI; root.add(g); papan(g, 0, signTex(t, u, '#2f4f8a'), 0.2); colliders.push({ minX: x - 11, maxX: x + 11, minZ: 95.5, maxZ: 104.5 }); }
    const pole = new Mesh(new CylinderGeometry(0.06, 0.08, 9, 8), std({ color: 0xdedede, metalness: 0.7, roughness: 0.3 })); pole.position.set(116, 4.5, 90); root.add(pole);
    const fl = new Mesh(new PlaneGeometry(1.8, 0.9), std({ color: 0x2f4f8a, side: DoubleSide })); fl.position.set(117, 8.4, 90); root.add(fl);

    const td = house(190, 100, 14, 8, 1, '#fbe8f0', '#e06a9a', '#e06a9a', 'nz', ['TADIKA BUKIT GAJAH', 'Kelas fardu ain · Ustazah Nurul']);
    doorAt(td.g, 0, td.dz, td.rot, 0xf2c230);
    for (let i = 0; i < 5; i++) { const b = new Mesh(new SphereGeometry(0.3, 10, 8), std({ color: [0xd8337f, 0xf2c230, 0x2f6ab8, 0x5aa85a, 0xf28a1e][i] })); b.position.set(184 + i * 3, 0.3, 93.5); root.add(b); }

    const su = house(210, 100, 10, 8, 1, '#f4f1e6', '#1f6b3a', '#2f6b4a', 'nz', ['SURAU AN-NUR', 'RKAT Bukit Gajah']);
    doorAt(su.g, 0, su.dz, su.rot);
    const dm = new Mesh(new SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: 0x1f6f5a, roughness: 0.35, metalness: 0.3 })); dm.scale.y = 1.2; dm.position.set(210, su.h + 2.1, 100); root.add(dm);
  }

  root.add(banyak('tingkap_m', tingkap, undefined, false));

  // ---------------- residents ----------------
  const people: Person[] = [];
  const add = (name: string, x: number, z: number, h: number, look: (s: Soldier) => void, lines: string[], walk?: [number, number][], role?: Person['role'], pace = 0.6) => {
    const s = new Soldier(root as unknown as Scene, SKINS[Math.floor(Math.random() * 3)]);
    look(s); s.place(x, z, h); s.pose = 'bebas';
    people.push({ s, name, lines, walk, leg: 0, role, pace });
  };
  const woman = (b: number, k: number, t: number) => (s: Soldier) => s.setWoman(b, k, t);
  const kid = (b: number, k: number, girl = false) => (s: Soldier) => { if (girl) s.setWoman(b, k, 0xffffff); else s.setCivvies(b, k); s.setKid(0.6); };
  add('Ustazah Nurul', 190, 92.6, Math.PI, woman(0x2a3a5a, 0x2a3a5a, 0xf2f2f2), [], undefined, 'ustazah');
  add('Cikgu Zainal (Guru Besar)', 146, 92.2, Math.PI, s => s.setCivvies(0xf2f2f2, 0x2a2a3a), [], undefined, 'cikgu');
  add('Puan Aishah', 130, 30, 0, woman(0xa83a6a, 0x3a2a4a, 0x6a2a4a), ['"Encik baru pindah ke RKAT? Selamat datang! Malam Jumaat ada bacaan Yasin di surau."', '"Hujung bulan ni ada gotong-royong RKAT. Jangan lupa datang ya."'], [[130, 30], [160, 30], [222, 14], [160, 30]]);
  add('Puan Kavitha', 196, 58, 0.5, s => s.setCivvies(0x7a3aa8, 0x7a3aa8), ['"Anak-anak suka main di sini lepas sekolah. Suami saya bertugas di sempadan bulan ni."', '"Deepavali nanti datang rumah terbuka kami, ya!"']);
  add('Puan Mei Lin', 206, 58, -0.4, s => s.setCivvies(0x3a8ab8, 0x2a2a2a), ['"Kedai Kak Ton jual kuih paling sedap pagi-pagi."', '"Kalau ada kecemasan, telefon Pegawai Kebajikan RKAT."']);
  add('Adik Amir', 196, 66, 0, kid(0xf0c020, 0x1a3a7a), ['"Abang askar! Nanti saya pun nak jadi askar!"'], [[194, 62], [206, 62], [206, 70], [194, 70]], undefined, 1.4);
  add('Adik Sofia', 202, 68, 0, kid(0xffffff, 0x2a4a9a, true), ['"Saya dah hafal surah Al-Fatihah dengan Ustazah Nurul!"'], [[198, 70], [204, 64], [198, 64]], undefined, 1.1);
  add('Adik Daniel', 200, 63, 0, kid(0xd83a2a, 0x2a2a2a), ['"Ayah saya sarjan! Dia garang tapi baik."'], [[192, 66], [208, 66]], undefined, 1.6);
  add('Adik Arjun', 135, 74, 0, kid(0xffffff, 0x1a3a7a), ['"Kami latihan bola sepak untuk kejohanan sekolah!"'], [[126, 70], [154, 74], [126, 76]], undefined, 1.8);
  add('Adik Hana', 145, 70, 0, kid(0xffffff, 0x2a4a9a, true), ['"Cikgu kata minggu depan kami lawatan sambil belajar ke kem!"'], [[150, 66], [130, 68]], undefined, 1.2);
  add('Kak Ton (kedai runcit)', 224, 8.6, 0, woman(0xd8a23a, 0x5a3a2a, 0x3a5a3a), ['"Roti, susu, gula semua ada. Anggota dapat diskaun lima peratus!"', '"Hari ni ada nasi lemak bungkus, RM2 je."']);

  // ---------------- school visit group (lawatan sambil belajar) ----------------
  const visitG = new Group(); visitG.visible = false; scene.add(visitG);
  const visitKids: Soldier[] = [];
  {
    const bus = new Group(); bus.position.set(-60, 0, 113); bus.rotation.y = Math.PI / 2; visitG.add(bus);
    const yb = std({ color: 0xf2b823, roughness: 0.5 }), dk = std({ color: 0x1a1a1a, roughness: 0.4 });
    const bb = new Mesh(new BoxGeometry(2.4, 2.6, 9), yb); bb.position.y = 1.65; bb.castShadow = true; bus.add(bb);
    for (const sx of [-1.21, 1.21]) { const win = new Mesh(new BoxGeometry(0.02, 0.8, 7.4), std({ color: 0x223040, roughness: 0.1, metalness: 0.6 })); win.position.set(sx, 2.2, 0.3); bus.add(win); }
    for (const [wx, wz] of [[-1.15, 3], [1.15, 3], [-1.15, -3], [1.15, -3]]) { const w = new Mesh(new TorusGeometry(0.38, 0.16, 8, 16), dk); w.rotation.y = Math.PI / 2; w.position.set(wx, 0.45, wz); bus.add(w); }
    const bs = sign('BAS SEKOLAH', 'SK Bukit Gajah', 2.4); bs.position.set(0, 2.2, 4.52); bus.add(bs);
    for (let i = 0; i < 8; i++) {
      const s = new Soldier(visitG as unknown as Scene, SKINS[i % 3]);
      if (i % 2) s.setWoman(0xffffff, 0x2a4a9a, 0xffffff); else s.setCivvies(0xffffff, 0x1a3a7a);
      s.setKid(0.6); s.place(-74 + (i % 4) * 1.1, 99 + Math.floor(i / 4) * 1.2, Math.PI); s.pose = 'bebas';
      visitKids.push(s);
    }
    const cg = new Soldier(visitG as unknown as Scene, SKINS[1]); cg.setWoman(0x3a6a5a, 0x2a2a3a, 0x2a4a3a); cg.place(-75.5, 98, Math.PI * 0.8); visitKids.push(cg);
  }

  return {
    people,
    visit: {
      shown: false,
      show() { visitG.visible = true; this.shown = true; },
      hide() { visitG.visible = false; this.shown = false; },
    },
    update(dt, pl) {
      const near = Math.hypot(pl.x - 170, pl.z - 52) < 140;
      root.visible = near || pl.x > 80;
      if (near) for (const p of people) {
        if (p.walk) {
          const [tx, tz] = p.walk[p.leg];
          const dx = tx - p.s.pos.x, dz = tz - p.s.pos.z, d = Math.hypot(dx, dz);
          if (d < 0.6) p.leg = (p.leg + 1) % p.walk.length;
          p.s.move(dt, dx / (d || 1) * 0.7, dz / (d || 1) * 0.7, p.pace > 1.3, null, p.pace * 2.4);
        }
        p.s.sync(dt);
      }
      if (visitG.visible) for (const k of visitKids) k.sync(dt);
    },
  };
}
