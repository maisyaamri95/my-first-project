import {
  AdditiveBlending, BackSide, LatheGeometry, BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  DynamicDrawUsage, ExtrudeGeometry, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, Texture, PointLight, RingGeometry, TorusGeometry, Scene, Shape, ShaderMaterial, SphereGeometry, Vector2, Vector3,
  Fog, BufferAttribute,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  asphaltTex, camoTex, dirtTex, flagTex, glowTex, grassNormal, grassTex, plasterNormal, rng, roofNormal, roofTex, signTex, targetTex, trackTex, tuftTex, wallTex, fernTex, bushTex, litterTex,
} from './Textures';
import { buildAssets, type AssetInfo } from './Assets';

export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Circle { x: number; z: number; r: number }

/** named places in the camp (world metres; north = -z, east = +x) */
export const PLACES = {
  spawn: new Vector3(-11, 0, 47),
  berek: new Vector3(-16.2, 0, 50),        // door of Berek A (sleep)
  padang: new Vector3(35, 0, 50),          // parade ground centre
  dewan: new Vector3(76.2, 0, 50),         // mess hall door
  pejabat: new Vector3(30, 0, 93.6),       // HQ / classroom door
  kantin: new Vector3(78.6, 0, 15),        // camp shop door
  trek: new Vector3(35, 0, -35),           // running track start line (north straight)
  sasar: new Vector3(-75, 0, -30),         // firing point
  pintu: new Vector3(4.5, 0, 116),         // guard post at the main gate
  hutan: new Vector3(-104, 0, 20),
  halangan: new Vector3(-4, 0, -122),      // obstacle course start
  masjid: new Vector3(96.5, 0, 100),        // east door of the camp mosque
  surau: new Vector3(-33, 0, 24.6),         // door of the surau beside the barracks
  kompeni: new Vector3(62, 0, 93.6),        // company office door
  aset: new Vector3(-68, 0, 100),           // asset park gathering point (corps training)
};

export const TRACK = { cx: 35, cz: -60, half: 40, r: 25 }; // straights along x, radius at the ends
export const RANGE = { x: -75, line: -30, dists: [25, 50, 100] };
export const NAV_CPS = [
  { id: 'A', x: -165, z: 70 },
  { id: 'B', x: -240, z: -15 },
  { id: 'C', x: -175, z: -105 },
];

export interface Camp {
  colliders: Box[];
  trees: Circle[];
  sun: DirectionalLight;
  hemi: HemisphereLight;
  flag: Mesh;
  marker: Group;           // glowing beam over the next scheduled place
  targets: { mesh: Mesh; dist: number; x: number }[];
  navFlags: Mesh[];
  barrier: Object3D;
  assets: AssetInfo[];
  flagRaise(k: number): void;  // 0 = lowered, 1 = at the masthead
  setTime(hour: number): { night: number; day: number };
  update(dt: number, t: number, cam: Vector3): void;
  treeHit(x: number, z: number, r: number): Circle | null;
}

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);

function textPlane(texture: ReturnType<typeof signTex>, w: number, h: number): Mesh {
  const m = new Mesh(new PlaneGeometry(w, h), std({ map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.15, roughness: 0.6 }));
  return m;
}

export function buildCamp(scene: Scene): Camp {
  const colliders: Box[] = [];
  const trees: Circle[] = [];
  scene.fog = new Fog(0xb9c7cf, 120, 700);

  // ---------------- sky ----------------
  const skyMat = new ShaderMaterial({
    side: BackSide, depthWrite: false,
    uniforms: { uTop: { value: new Color() }, uHor: { value: new Color() }, uSun: { value: new Vector3(0, 1, 0) }, uSunCol: { value: new Color() }, uStars: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uStars; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){
        float y = max(vP.y, 0.0);
        vec3 col = mix(uHor, uTop, pow(y, 0.55));
        float s = max(dot(vP, normalize(uSun)), 0.0);
        col += uSunCol * (pow(s, 600.0) * 3.0 + pow(s, 12.0) * 0.35);
        vec3 q = floor(vP * 300.0);
        col += vec3(step(0.9975, h(q)) * uStars * smoothstep(0.05, 0.3, y));
        if (vP.y < 0.0) col = mix(uHor, uHor * 0.6, min(1.0, -vP.y * 4.0));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new Mesh(new SphereGeometry(2400, 32, 16), skyMat);
  scene.add(sky);

  const hemi = new HemisphereLight(0xcfe4ff, 0x4a5a2a, 0.9);
  scene.add(hemi);
  const sun = new DirectionalLight(0xfff1dc, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 10; sc.far = 400;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ---------------- ground ----------------
  const gt = grassTex(); gt.repeat.set(500, 500);
  const gn = grassNormal(); gn.repeat.set(1500, 1500);
  const groundM = std({ map: gt, normalMap: gn, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8 });
  // break up the tiling: sample the same grass map at two much larger scales in world space
  // and use them to tint patches lighter/drier and darker/lusher
  groundM.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvGW = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGW;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float mA = texture2D(map, vGW * 0.0041).g, mB = texture2D(map, vGW * 0.00093 + 0.37).g;
        float k = smoothstep(0.25, 0.55, mA * 0.6 + mB * 0.6);
        diffuseColor.rgb *= mix(vec3(0.78, 0.86, 0.74), vec3(1.16, 1.1, 0.92), k);`);
  };
  const ground = new Mesh(new PlaneGeometry(3000, 3000), groundM);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true;
  scene.add(ground);

  const flat = (w: number, d: number, x: number, z: number, mat: MeshStandardMaterial, y = 0.01) => {
    const m = new Mesh(new PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m;
  };
  const asp = asphaltTex();
  const roadMat = (w: number, d: number) => { const t = asp.clone(); t.needsUpdate = true; t.repeat.set(w / 6, d / 6); return std({ map: t, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1 }); };
  flat(8, 150, 0, 48, roadMat(8, 150));        // main road from the gate
  flat(200, 8, -5, -10, roadMat(200, 8));      // cross road
  flat(14, 40, -10, 50, roadMat(14, 40), 0.012); // berek apron
  flat(106, 5, 57, 23, roadMat(106, 5), 0.0115); // road to the RKAT gate
  // parade ground: asphalt with white markings
  const padMat = roadMat(54, 44); padMat.color.set(0x9a9a98);
  flat(54, 44, PLACES.padang.x, PLACES.padang.z, padMat, 0.015);
  const lineMat = std({ color: 0xf2f0e8, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -3 });
  for (let i = 0; i < 4; i++) { flat(0.15, 40, 15 + i * 13.3, 50, lineMat, 0.02); }
  for (const z of [30, 70]) flat(54, 0.15, 35, z, lineMat, 0.02);
  // formation spots on the parade ground (where the platoon stands)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const dot = new Mesh(new RingGeometry(0.25, 0.32, 20).rotateX(-Math.PI / 2), lineMat);
    dot.position.set(29 + c * 2, 0.022, 52 + r * 2); scene.add(dot);
  }

  // ---------------- buildings ----------------
  const roofGeo = (w: number, d: number, h: number) => {
    const s = new Shape(); s.moveTo(-w / 2 - 0.6, 0); s.lineTo(0, h); s.lineTo(w / 2 + 0.6, 0); s.lineTo(-w / 2 - 0.6, 0);
    const g = new ExtrudeGeometry(s, { depth: d + 1.2, bevelEnabled: false });
    g.translate(0, 0, -(d + 1.2) / 2);
    const uv = g.attributes.uv as BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
    return g;
  };
  /** long axis along z when alongZ; door on the given side (+x/-x/+z/-z) */
  const building = (x: number, z: number, w: number, d: number, h: number, wall: string, trim: string, roof: string, sign: string, sub: string, door: 'px' | 'nx' | 'pz' | 'nz') => {
    const g = new Group(); g.position.set(x, 0, z); scene.add(g);
    const wt = wallTex(wall, trim).clone(); wt.needsUpdate = true;
    const wtD = wt.clone(); wtD.needsUpdate = true;
    wt.repeat.set(w / 12, 1); wtD.repeat.set(d / 12, 1);
    const pn = plasterNormal().clone(); pn.needsUpdate = true; pn.repeat.set(w / 4, h / 4);
    const pnD = pn.clone(); pnD.needsUpdate = true; pnD.repeat.set(d / 4, h / 4);
    const nScale = new Vector2(0.6, 0.6);
    const mw = std({ map: wt, normalMap: pn, normalScale: nScale, roughness: 0.92 }), md = std({ map: wtD, normalMap: pnD, normalScale: nScale, roughness: 0.92 });
    // box faces: +x, -x, +y, -y, +z, -z
    const body = new Mesh(new BoxGeometry(w, h, d), [md, md, std({ color: 0x777777 }), std({ color: 0x777777 }), mw, mw]);
    body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const rt = roofTex(roof).clone(); rt.needsUpdate = true; rt.repeat.set(1, 1);
    const along = d >= w;
    const rg = along ? roofGeo(w, d, 2.2) : roofGeo(d, w, 2.2);
    const rn = roofNormal().clone(); rn.needsUpdate = true; rn.repeat.set(1, 4);
    const rf = new Mesh(rg, std({ map: rt, normalMap: rn, normalScale: new Vector2(1.2, 1.2), roughness: 0.55, metalness: 0.45, side: DoubleSide }));
    rf.position.y = h; if (!along) rf.rotation.y = Math.PI / 2;
    rf.castShadow = true; g.add(rf);
    // door, canopy and sign
    const dm = std({ color: 0x5a3b22, roughness: 0.7 });
    const doorG = new Group();
    const dr = new Mesh(new BoxGeometry(2.0, 2.4, 0.12), dm); dr.position.y = 1.2; doorG.add(dr);
    const canopy = new Mesh(new BoxGeometry(3.4, 0.15, 1.6), std({ color: 0x2f5b3a, roughness: 0.6 })); canopy.position.set(0, 2.85, 0.75); doorG.add(canopy);
    const sg = textPlane(signTex(sign, sub), 5.2, 0.98); sg.position.set(0, 3.55, 0.08); doorG.add(sg);
    const step = new Mesh(new BoxGeometry(3, 0.18, 1.2), std({ color: 0xa8a49a, roughness: 0.9 })); step.position.set(0, 0.09, 0.6); doorG.add(step);
    if (door === 'px') { doorG.position.set(w / 2, 0, 0); doorG.rotation.y = Math.PI / 2; }
    if (door === 'nx') { doorG.position.set(-w / 2, 0, 0); doorG.rotation.y = -Math.PI / 2; }
    if (door === 'pz') { doorG.position.set(0, 0, d / 2); }
    if (door === 'nz') { doorG.position.set(0, 0, -d / 2); doorG.rotation.y = Math.PI; }
    g.add(doorG);
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    return g;
  };
  building(-22, 50, 10, 30, 3.6, '#e9e1c8', '#7a2b22', '#3f6a46', 'BEREK A', 'Platun 1 · tidur di sini', 'px');
  building(-44, 50, 10, 30, 3.6, '#e9e1c8', '#7a2b22', '#3f6a46', 'BEREK B', 'Platun 2', 'px');
  building(85, 50, 16, 26, 4.4, '#f0ead6', '#2f5b3a', '#8a3b26', 'DEWAN MAKAN', 'Sarapan 0700 · Tengah hari 1230 · Malam 1900', 'nx');
  building(30, 100, 28, 12, 4.4, '#f3efe4', '#1d4d2a', '#2f4f6a', 'IBU PEJABAT', 'Bilik Kuliah · Lembaga Kenaikan Pangkat', 'nz');
  building(85, 15, 12, 10, 3.4, '#f0ead6', '#c79a2a', '#8a3b26', 'KEDAI KANTIN', 'Barang keperluan askar', 'nx');
  // quartermaster store & vehicle shed for scenery
  building(85, -15, 14, 10, 4, '#d9d2bd', '#555', '#4c4c4c', 'STOR', 'Kuartermaster', 'nx');
  // ---------------- religious buildings, company office, beautification ----------------
  building(-33, 18, 12, 9, 3.4, '#f4f1e6', '#1f6b3a', '#2f6b4a', 'SURAU AL-IKHLAS', 'Solat berjemaah · jaga kebersihan', 'pz');
  {
    const dm = std({ color: 0x1f6f5a, roughness: 0.35, metalness: 0.3 });
    const d = new Mesh(new SphereGeometry(1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), dm); d.scale.y = 1.2; d.position.set(-33, 5.6, 18); d.castShadow = true; scene.add(d);
    const dr = new Mesh(new CylinderGeometry(1.15, 1.15, 0.6, 18), std({ color: 0xf4f1e6, roughness: 0.9 })); dr.position.set(-33, 5.3, 18); scene.add(dr);
    const fin = new Mesh(new ConeGeometry(0.08, 0.7, 8), std({ color: 0xd8b24a, metalness: 0.8, roughness: 0.3 })); fin.position.set(-33, 7.25, 18); scene.add(fin);
  }
  building(62, 100, 14, 10, 3.8, '#f3efe4', '#1d4d2a', '#2f4f6a', 'PEJABAT KOMPENI A', 'Ketua Kompeni · SMK · Kerani', 'nz');
  buildMasjid();
  beautify();
  props();

  {
    const shed = new Group(); shed.position.set(-40, 0, 95); scene.add(shed);
    const roofM = std({ map: roofTex('#6e6e6e'), roughness: 0.5, metalness: 0.4, side: DoubleSide });
    const top = new Mesh(new BoxGeometry(24, 0.2, 10), roofM); top.position.y = 4.6; top.castShadow = true; shed.add(top);
    for (const px of [-11.5, 0, 11.5]) for (const pz of [-4.6, 4.6]) {
      const p = new Mesh(new BoxGeometry(0.3, 4.6, 0.3), std({ color: 0x3a3a3a })); p.position.set(px, 2.3, pz); shed.add(p);
    }
    // two army trucks under the shed
    for (const tx of [-5, 5]) {
      const tr = truck(); tr.position.set(tx, 0, 0); tr.rotation.y = Math.PI; shed.add(tr);
    }
    colliders.push({ minX: -50, maxX: -30, minZ: 92, maxZ: 98 });
  }

  const assets = buildAssets(scene, colliders, -82, 92);

  function buildMasjid(): void {
    const cx = 86, cz = 100;
    const g = new Group(); g.position.set(cx, 0, cz); scene.add(g);
    const white = std({ color: 0xf6f3ea, roughness: 0.85, normalMap: plasterNormal(), normalScale: new Vector2(0.4, 0.4) });
    const green = std({ color: 0x1f6f5a, roughness: 0.32, metalness: 0.35 });
    const gold = std({ color: 0xd8b24a, metalness: 0.85, roughness: 0.28 });
    const glass = std({ color: 0x23453c, roughness: 0.15, metalness: 0.6 });
    const trimM = std({ color: 0x1d4d3a, roughness: 0.7 });
    const add = (m: Mesh, x: number, y: number, z: number, cast = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
    // prayer hall
    add(new Mesh(new BoxGeometry(16, 6, 16), white), 0, 3, 0);
    add(new Mesh(new BoxGeometry(16.8, 0.35, 16.8), white), 0, 6.15, 0);
    add(new Mesh(new BoxGeometry(16.9, 0.5, 16.9), trimM), 0, 0.25, 0, false);
    // pointed-arch windows on three sides, a green band along the parapet
    const arch = new Shape(); arch.moveTo(-0.7, 0); arch.lineTo(0.7, 0); arch.lineTo(0.7, 1.9); arch.quadraticCurveTo(0.7, 2.7, 0, 3.1); arch.quadraticCurveTo(-0.7, 2.7, -0.7, 1.9); arch.lineTo(-0.7, 0);
    const archG = new ExtrudeGeometry(arch, { depth: 0.08, bevelEnabled: false });
    for (let i = -2; i <= 2; i++) {
      for (const [x, z, ry] of [[i * 3, -8.02, Math.PI], [i * 3, 8.02, 0], [-8.02, i * 3, -Math.PI / 2]] as [number, number, number][]) {
        const w = new Mesh(archG, glass); w.position.set(x, 1.3, z); w.rotation.y = ry; g.add(w);
      }
    }
    for (const [x, z, w, d] of [[0, -8.05, 16.2, 0.1], [0, 8.05, 16.2, 0.1], [-8.05, 0, 0.1, 16.2], [8.05, 0, 0.1, 16.2]]) add(new Mesh(new BoxGeometry(w, 0.35, d), green), x, 5.6, z, false);
    // drum and main onion dome
    add(new Mesh(new CylinderGeometry(4.3, 4.3, 1.8, 24), white), 0, 7.2, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const w = new Mesh(new BoxGeometry(0.55, 1.0, 0.1), glass); w.position.set(Math.cos(a) * 4.32, 7.2, Math.sin(a) * 4.32); w.rotation.y = -a + Math.PI / 2; g.add(w); }
    const domeProfile: Vector2[] = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; const r = 4.5 * Math.sin(Math.PI * Math.min(1, t * 1.08)) * (1 - t * 0.35) + (t < 0.1 ? 0.2 : 0); domeProfile.push(new Vector2(Math.max(0.02, r), t * 6.2)); }
    domeProfile[0].set(4.3, 0);
    add(new Mesh(new LatheGeometry(domeProfile, 32), green), 0, 8.1, 0);
    add(new Mesh(new CylinderGeometry(0.06, 0.12, 1.6, 8), gold), 0, 15, 0);
    add(new Mesh(new SphereGeometry(0.28, 12, 8), gold), 0, 14.6, 0);
    // corner domes
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(new Mesh(new CylinderGeometry(0.9, 0.9, 1, 12), white), sx * 7, 6.8, sz * 7);
      const cd = add(new Mesh(new SphereGeometry(0.95, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), green), sx * 7, 7.3, sz * 7); cd.scale.y = 1.3;
      add(new Mesh(new ConeGeometry(0.05, 0.6, 6), gold), sx * 7, 8.8, sz * 7, false);
    }
    // east verandah (main entrance faces away from the qibla) with columns and arches
    add(new Mesh(new BoxGeometry(4.2, 0.3, 14), std({ color: 0xd9d4c6, roughness: 0.8 })), 10.1, 0.15, 0, false);
    add(new Mesh(new BoxGeometry(4.4, 0.35, 14.4), white), 10.1, 4.6, 0);
    add(new Mesh(new BoxGeometry(4.5, 0.25, 14.5), green), 10.1, 4.9, 0, false);
    for (let i = 0; i < 6; i++) add(new Mesh(new CylinderGeometry(0.22, 0.25, 4.3, 10), white), 12, 2.45, -6.5 + i * 2.6);
    const door = add(new Mesh(new BoxGeometry(0.12, 3.2, 2.6), std({ color: 0x5a3b22, roughness: 0.6 })), 8.06, 1.9, 0, false); void door;
    const doorArch = new Mesh(archG, std({ color: 0x5a3b22, roughness: 0.6 })); doorArch.scale.set(1.9, 1.25, 1); doorArch.position.set(8.1, 0.3, 0); doorArch.rotation.y = Math.PI / 2; g.add(doorArch);
    const sg = textPlane(signTex('MASJID AL-HIDAYAH', 'Kem Latihan Bukit Gajah'), 5.6, 1.05); sg.position.set(12.3, 5.25, 0); sg.rotation.y = Math.PI / 2; g.add(sg);
    // minaret
    const mn = new Group(); mn.position.set(13.5, 0, -9.5); g.add(mn);
    const mAdd = (m: Mesh, y: number) => { m.position.y = y; m.castShadow = true; mn.add(m); return m; };
    mAdd(new Mesh(new CylinderGeometry(1.5, 1.7, 2, 8), trimM), 1);
    mAdd(new Mesh(new CylinderGeometry(1.15, 1.4, 16, 8), white), 10);
    mAdd(new Mesh(new CylinderGeometry(1.9, 1.5, 0.6, 8), green), 16.5);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const p = new Mesh(new BoxGeometry(0.15, 1.1, 0.15), white); p.position.set(Math.cos(a) * 1.75, 17.35, Math.sin(a) * 1.75); mn.add(p); }
    mAdd(new Mesh(new CylinderGeometry(1.0, 1.0, 2.4, 8), white), 19);
    mAdd(new Mesh(new CylinderGeometry(1.95, 1.95, 0.2, 8), white), 17.9);
    const top = mAdd(new Mesh(new SphereGeometry(1.05, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), green), 20.2); top.scale.y = 1.6;
    mAdd(new Mesh(new ConeGeometry(0.07, 1.4, 6), gold), 22.6);
    // ablution shelter on the south side
    const ab = new Group(); ab.position.set(0, 0, 11); g.add(ab);
    const abRoof = new Mesh(new BoxGeometry(8, 0.2, 3), std({ map: roofTex('#2f6b4a'), roughness: 0.5, metalness: 0.4 })); abRoof.position.y = 2.7; abRoof.castShadow = true; ab.add(abRoof);
    for (const px of [-3.8, 3.8]) for (const pz of [-1.3, 1.3]) { const p = new Mesh(new BoxGeometry(0.2, 2.7, 0.2), white); p.position.set(px, 1.35, pz); ab.add(p); }
    const basin = new Mesh(new BoxGeometry(7, 0.8, 0.6), std({ color: 0xc9c4b6, roughness: 0.6 })); basin.position.set(0, 0.4, 0.6); ab.add(basin);
    for (let i = 0; i < 6; i++) { const tap = new Mesh(new CylinderGeometry(0.03, 0.03, 0.4, 6), gold); tap.position.set(-2.8 + i * 1.12, 1.0, 0.75); ab.add(tap); }
    const abs = textPlane(signTex('TEMPAT WUDUK', 'Jimat air'), 2.8, 0.53); abs.position.set(0, 2.25, 1.52); ab.add(abs);
    colliders.push({ minX: cx - 8, maxX: cx + 8, minZ: cz - 8, maxZ: cz + 8 });
    colliders.push({ minX: cx + 13.5 - 1.7, maxX: cx + 13.5 + 1.7, minZ: cz - 9.5 - 1.7, maxZ: cz - 9.5 + 1.7 });
    colliders.push({ minX: cx - 3.6, maxX: cx + 3.6, minZ: cz + 11.3, maxZ: cz + 11.9 });
    // courtyard and paths
    const tile = std({ color: 0xcfc8b8, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1 });
    flat(10, 22, 103, 100, tile, 0.012);
    flat(100, 3, 54, 86, tile, 0.011);
    flat(3, 9, 103.5, 88.5, tile, 0.0115);
  }

  /** everyday camp details: street lamps, water tower, clothes lines, benches, bins, bunker, generator */
  function props(): void {
    const used = (x: number, z: number, r: number) => colliders.some(c => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r);
    const metal = std({ color: 0x5d6266, roughness: 0.45, metalness: 0.6 });
    const green = std({ color: 0x2f5b3a, roughness: 0.7 });
    // street lamps (sodium) along the main road and the cross road
    const lampPts: [number, number, number][] = [];
    for (let z = 4; z < 112; z += 18) { lampPts.push([-5.4, z, 1]); lampPts.push([5.4, z + 9, -1]); }
    for (let x = -96; x < 100; x += 24) if (Math.abs(x) > 10) lampPts.push([x, -15.6, 0]);
    const pole = new InstancedMesh(new CylinderGeometry(0.06, 0.09, 6, 8).translate(0, 3, 0), metal, lampPts.length);
    const arm = new InstancedMesh(new BoxGeometry(1.2, 0.07, 0.07).translate(0.55, 6, 0), metal, lampPts.length);
    const head = new InstancedMesh(new BoxGeometry(0.5, 0.12, 0.24).translate(1.1, 5.95, 0), std({ color: 0xffe6b0, emissive: 0xffc870, emissiveIntensity: 0.5 }), lampPts.length);
    const o = new Object3D();
    lampPts.forEach(([x, z, side], i) => { o.position.set(x, 0, z); o.rotation.set(0, side === 1 ? 0 : side === -1 ? Math.PI : -Math.PI / 2, 0); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); arm.setMatrixAt(i, o.matrix); head.setMatrixAt(i, o.matrix); });
    pole.castShadow = true; scene.add(pole, arm, head);
    // water tower on four legs, beside the barracks
    {
      const wx0 = -48, wz0 = 64;
      if (!used(wx0, wz0, 3)) {
        const g = new Group(); g.position.set(wx0, 0, wz0); scene.add(g);
        for (const sx of [-1.4, 1.4]) for (const sz of [-1.4, 1.4]) { const leg = new Mesh(new CylinderGeometry(0.12, 0.14, 9, 6), metal); leg.position.set(sx, 4.5, sz); leg.castShadow = true; g.add(leg); }
        for (const y of [3, 6]) for (const r of [0, Math.PI / 2]) { const br = new Mesh(new BoxGeometry(2.9, 0.06, 0.06), metal); br.position.y = y; br.rotation.y = r; g.add(br); }
        const tank = new Mesh(new CylinderGeometry(2.1, 2.1, 2.6, 20), std({ color: 0x9fb2b8, roughness: 0.4, metalness: 0.5 })); tank.position.y = 10.3; tank.castShadow = true; g.add(tank);
        const cap = new Mesh(new ConeGeometry(2.2, 0.7, 20), metal); cap.position.y = 11.95; g.add(cap);
        const lad = new Mesh(new BoxGeometry(0.4, 9, 0.05), metal); lad.position.set(1.6, 4.5, 1.7); g.add(lad);
        colliders.push({ minX: wx0 - 1.7, maxX: wx0 + 1.7, minZ: wz0 - 1.7, maxZ: wz0 + 1.7 });
      }
    }
    // clothes lines with drying PT kit and celoreng behind the barracks
    {
      const lineM = std({ color: 0xdddddd });
      const cloth = [std({ color: 0x1d3f7a, roughness: 0.9, side: DoubleSide }), std({ map: camoTex(), roughness: 0.95, side: DoubleSide }), std({ color: 0xeeeeee, roughness: 0.9, side: DoubleSide }), std({ color: 0x2a3a24, roughness: 0.9, side: DoubleSide })];
      for (let row = 0; row < 3; row++) {
        const x = -52 + row * 2.4, z0 = 38, z1 = 50;
        if (used(x, z0, 0.8) || used(x, z1, 0.8) || used(x, (z0 + z1) / 2, 0.8)) continue;
        for (const z of [z0, z1]) { const p2 = new Mesh(new CylinderGeometry(0.04, 0.04, 2, 6), metal); p2.position.set(x, 1, z); scene.add(p2); }
        const ln = new Mesh(new CylinderGeometry(0.008, 0.008, z1 - z0, 4).rotateX(Math.PI / 2), lineM); ln.position.set(x, 1.95, (z0 + z1) / 2); scene.add(ln);
        for (let z = z0 + 0.8; z < z1 - 0.6; z += 0.9 + ((z * 7) % 1) * 0.6) {
          const m = cloth[Math.floor(z * 3 + row) % cloth.length];
          const c = new Mesh(new PlaneGeometry(0.55, 0.62), m); c.position.set(x, 1.62, z); c.rotation.y = Math.PI / 2; c.rotation.z = (Math.sin(z * 3) * 0.05); scene.add(c);
        }
      }
    }
    // benches and bins along the main road; a bicycle rack at the barracks
    for (let z = 14; z < 110; z += 26) for (const sx of [-1, 1]) {
      const x = sx * 6.4; if (used(x, z, 0.6)) continue;
      const g = new Group(); g.position.set(x, 0, z); g.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(g);
      const seat = new Mesh(new BoxGeometry(1.6, 0.06, 0.42), std({ color: 0x7a5432, roughness: 0.8 })); seat.position.y = 0.45; seat.castShadow = true; g.add(seat);
      const back = new Mesh(new BoxGeometry(1.6, 0.3, 0.05), seat.material); back.position.set(0, 0.75, -0.2); g.add(back);
      for (const lx of [-0.7, 0.7]) { const l = new Mesh(new BoxGeometry(0.06, 0.45, 0.4), metal); l.position.set(lx, 0.22, 0); g.add(l); }
      const bin = new Mesh(new CylinderGeometry(0.25, 0.22, 0.8, 12), green); bin.position.set(1.3, 0.4, 0); g.add(bin);
    }
    {
      const rx = -6, rz = 40; // bicycle rack on the berek apron
      if (!used(rx, rz, 0.5)) for (let i = 0; i < 5; i++) {
        const hoop = new Mesh(new TorusGeometry(0.35, 0.025, 6, 16, Math.PI), metal); hoop.position.set(rx, 0, rz + i * 0.7); hoop.rotation.y = Math.PI / 2; scene.add(hoop);
      }
    }
    // sandbag bunker at the edge of the parade ground (stand-to position) and a generator shed with fuel drums
    {
      const bag = new SphereGeometry(0.5, 10, 6).scale(0.66, 0.24, 0.34);
      const pts: [number, number, number][] = [];
      const bx = 70, bz = 30;
      for (let L = 0; L < 4; L++) for (let i = 0; i < 12; i++) { const side = Math.floor(i / 3), t = (i % 3) / 2 - 0.5; const px = side === 0 ? t * 2.4 : side === 1 ? 1.2 : side === 2 ? -t * 2.4 : -1.2, pz = side === 0 ? -1.2 : side === 1 ? t * 2.4 : side === 2 ? 1.2 : -t * 2.4; pts.push([bx + px, bz + pz, side % 2 ? Math.PI / 2 : 0]); void L; }
      if (!used(bx, bz, 1.5)) {
        const im = new InstancedMesh(bag, std({ color: 0x9c8a60, roughness: 1 }), pts.length);
        pts.forEach(([x, z, r], i) => { o.position.set(x, 0.12 + Math.floor(i / 12) * 0.22, z); o.rotation.set(0, r, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
        im.castShadow = true; scene.add(im);
        const roof = new Mesh(new BoxGeometry(3.2, 0.12, 3.2), std({ color: 0x4a4a3a, roughness: 0.9 })); roof.position.set(bx, 1.05, bz); scene.add(roof);
        colliders.push({ minX: bx - 1.5, maxX: bx + 1.5, minZ: bz - 1.5, maxZ: bz + 1.5 });
      }
      const gx2 = 86, gz2 = 70;
      if (!used(gx2, gz2, 2)) {
        const shed = new Mesh(new BoxGeometry(3.4, 2.4, 2.6), std({ color: 0x6b7a58, roughness: 0.8 })); shed.position.set(gx2, 1.2, gz2); shed.castShadow = true; scene.add(shed);
        const lv = new Mesh(new PlaneGeometry(1.8, 1.2), std({ color: 0x2a2a2a })); lv.position.set(gx2, 1.3, gz2 + 1.31); scene.add(lv);
        const sign = textPlane(signTex('BAHAYA', 'Janakuasa elektrik', '#9a1a1a'), 1.6, 0.45); sign.position.set(gx2, 2.1, gz2 + 1.32); scene.add(sign);
        for (let i = 0; i < 4; i++) { const d = new Mesh(new CylinderGeometry(0.3, 0.3, 0.88, 14), std({ color: i % 2 ? 0x2a4a7a : 0x3a5a2a, roughness: 0.6, metalness: 0.3 })); d.position.set(gx2 + 2.3 + (i % 2) * 0.65, 0.44, gz2 - 0.6 + Math.floor(i / 2) * 0.65); scene.add(d); }
        colliders.push({ minX: gx2 - 1.7, maxX: gx2 + 3.4, minZ: gz2 - 1.3, maxZ: gz2 + 1.3 });
      }
    }
  }

  function beautify(): void {
    // black-and-white painted kerbs along the roads
    const kerbs: { x: number; z: number; along: 'x' | 'z' }[] = [];
    const runZ = (x: number, z0: number, z1: number) => { for (let z = z0 + 0.5; z < z1; z += 1) kerbs.push({ x, z, along: 'z' }); };
    const runX = (z: number, x0: number, x1: number) => { for (let x = x0 + 0.5; x < x1; x += 1) kerbs.push({ x, z, along: 'x' }); };
    runZ(-4.25, -27, -14.3); runZ(-4.25, -5.7, 30); runZ(-4.25, 70, 123);
    runZ(4.25, -27, -14.3); runZ(4.25, -5.7, 20.4); runZ(4.25, 25.6, 84.4); runZ(4.25, 87.6, 123);
    for (const z of [-14.25, -5.75]) { runX(z, -104, -4.3); runX(z, 4.3, 94); }
    const kg = new BoxGeometry(1, 0.22, 0.24);
    const km = new InstancedMesh(kg, std({ color: 0xffffff, roughness: 0.7 }), kerbs.length);
    const o = new Object3D(), cW = new Color(0xf2f0ea), cB = new Color(0x1c1c1c);
    kerbs.forEach((k, i) => {
      o.position.set(k.x, 0.1, k.z); o.rotation.set(0, k.along === 'z' ? Math.PI / 2 : 0, 0); o.updateMatrix(); km.setMatrixAt(i, o.matrix);
      km.setColorAt(i, Math.floor((k.along === 'z' ? k.z : k.x) + 1000) % 2 ? cW : cB);
    });
    km.receiveShadow = true; scene.add(km);

    // flower beds with brick borders (bougainvillea, ixora, marigold colours)
    const beds: [number, number, number, number][] = [
      [20, 91.6, 8, 2], [40, 91.6, 8, 2], [56.5, 93, 4, 1.6], [67.5, 93, 4, 1.6],
      [29, 79.5, 5, 2], [41, 79.5, 5, 2], [106, 92, 3, 6], [106, 108, 3, 6],
      [-27.5, 24.5, 4, 1.4], [-38.5, 24.5, 4, 1.4], [-11, 31.5, 4, 1.4], [11, 116, 6, 2], [-11, 116, 6, 2],
    ];
    const brick = std({ color: 0xa4563a, roughness: 0.9 }), soil = std({ color: 0x3b2a1e, roughness: 1 });
    const blooms: { x: number; z: number; c: number; s: number }[] = [];
    const leaves: { x: number; z: number; s: number }[] = [];
    const palette = [0xd8337f, 0xe23b3b, 0xf2c230, 0xf28a1e, 0xf5f0f0, 0xb03aa8];
    let seed = 7; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (const [x, z, w, d] of beds) {
      const b = new Mesh(new BoxGeometry(w, 0.32, d), brick); b.position.set(x, 0.16, z); b.receiveShadow = true; scene.add(b);
      const t = new Mesh(new BoxGeometry(w - 0.24, 0.02, d - 0.24), soil); t.position.set(x, 0.33, z); scene.add(t);
      const col = palette[Math.floor(rr() * palette.length)];
      const n = Math.round(w * d * 5);
      for (let i = 0; i < n; i++) {
        const px = x + (rr() - 0.5) * (w - 0.5), pz = z + (rr() - 0.5) * (d - 0.5);
        leaves.push({ x: px, z: pz, s: 0.22 + rr() * 0.12 });
        if (rr() < 0.75) blooms.push({ x: px + (rr() - 0.5) * 0.15, z: pz + (rr() - 0.5) * 0.15, c: rr() < 0.8 ? col : palette[Math.floor(rr() * palette.length)], s: 0.07 + rr() * 0.05 });
      }
    }
    const lm = new InstancedMesh(new IcosahedronGeometry(1, 0), std({ color: 0x2f5a22, roughness: 0.85 }), leaves.length);
    leaves.forEach((l, i) => { o.position.set(l.x, 0.4 + l.s * 0.5, l.z); o.rotation.set(0, l.x * 3, 0); o.scale.set(l.s, l.s * 0.8, l.s); o.updateMatrix(); lm.setMatrixAt(i, o.matrix); });
    lm.castShadow = true; scene.add(lm);
    const bm = new InstancedMesh(new IcosahedronGeometry(1, 0), std({ color: 0xffffff, roughness: 0.6 }), blooms.length);
    const cc = new Color();
    blooms.forEach((f, i) => { o.position.set(f.x, 0.62 + f.s, f.z); o.rotation.set(0, 0, 0); o.scale.setScalar(f.s); o.updateMatrix(); bm.setMatrixAt(i, o.matrix); bm.setColorAt(i, cc.setHex(f.c)); });
    scene.add(bm);
    for (const [x, z, w, d] of beds) colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });

    // trimmed hedges along the parade ground's north edge and the mosque path
    const hedges: [number, number, number, number][] = [[20, 25.8, 24, 0.8], [50, 25.8, 24, 0.8]];
    for (const z of [84, 88]) for (const [x0, x1] of [[8, 26], [34, 58], [66, 99]]) hedges.push([(x0 + x1) / 2, z, x1 - x0, 0.7]);
    const hm = std({ color: 0x2e5222, roughness: 0.95 });
    for (const [x, z, w, d] of hedges) {
      const h = new Mesh(new BoxGeometry(w, 0.75, d), hm); h.position.set(x, 0.375, z); h.castShadow = true; h.receiveShadow = true; scene.add(h);
    }

    // regimental notice boards (fictional wording)
    const board = (x: number, z: number, ry: number, title: string, sub: string) => {
      const b = new Group(); b.position.set(x, 0, z); b.rotation.y = ry; scene.add(b);
      const back = new Mesh(new BoxGeometry(5.4, 1.3, 0.12), std({ color: 0x1d4d2a, roughness: 0.7 })); back.position.y = 2.2; b.add(back);
      const t = textPlane(signTex(title, sub), 5.1, 0.96); t.position.set(0, 2.2, 0.07); b.add(t);
      for (const sx of [-2.4, 2.4]) { const p = new Mesh(new BoxGeometry(0.12, 2.9, 0.12), std({ color: 0xf2f0ea })); p.position.set(sx, 1.45, -0.02); b.add(p); }
    };
    board(-6.5, 22, Math.PI / 2, 'DISIPLIN ASAS KEJAYAAN', 'Kemas · Bersih · Tepat masa');
    board(-33, 28.5, 0, 'KEBERSIHAN SEBAHAGIAN DARIPADA IMAN', 'Tanggal kasut sebelum masuk surau');
    board(64, 50, -Math.PI / 2, 'DILARANG MELINTAS PADANG KAWAD', 'Kecuali semasa latihan dan istiadat');
    board(70, 66, -Math.PI / 2, 'ADAB MESS', 'Tunggu arahan duduk · pinggan ke kaunter');
    board(8, 106, -Math.PI / 2, 'BERSATU · BERKHIDMAT · BERKORBAN', 'Semangat Kem Latihan Bukit Gajah');
    board(48, 82, Math.PI, 'JALAN KE MASJID AL-HIDAYAH', 'Kuliah agama 1730 · Jumaat 1300');
  }


  // ---------------- flag pole & rostrum ----------------
  const pole = new Mesh(new CylinderGeometry(0.07, 0.1, 14, 10), std({ color: 0xdedede, metalness: 0.8, roughness: 0.3 }));
  pole.position.set(35, 7, 76.5); pole.castShadow = true; scene.add(pole);
  const flagGeo = new PlaneGeometry(3.2, 1.6, 16, 4);
  const flag = new Mesh(flagGeo, std({ map: flagTex(), side: DoubleSide, roughness: 0.8 }));
  flag.position.set(36.65, 12.8, 76.5); scene.add(flag);
  const flagBase = Float32Array.from(flagGeo.attributes.position.array as Float32Array);
  const ros = new Mesh(new BoxGeometry(8, 0.8, 4), std({ color: 0xbfb8a6, roughness: 0.9 }));
  ros.position.set(35, 0.4, 73.5); ros.castShadow = true; ros.receiveShadow = true; scene.add(ros);
  colliders.push({ minX: 31, maxX: 39, minZ: 71.5, maxZ: 77 });
  const motto = textPlane(signTex('PADANG KAWAD', 'Taat · Setia · Berkhidmat'), 6, 1.13);
  motto.position.set(35, 1.4, 71.45); motto.rotation.y = Math.PI; scene.add(motto);

  // ---------------- running track ----------------
  {
    const { cx, cz, half, r } = TRACK;
    const inner = r - 3, outer = r + 3;
    const pts: number[] = [], uvs: number[] = [], idx: number[] = [];
    const N = 160;
    const perim = 4 * half + 2 * Math.PI * r;
    for (let i = 0; i <= N; i++) {
      const s = i / N * perim;
      const { x, z, nx, nz } = trackPoint(s);
      for (const [k, rr] of [[0, -3], [1, 3]] as [number, number][]) {
        pts.push(x + nx * rr, 0.02, z + nz * rr);
        uvs.push(s / 10, k);
      }
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    void inner; void outer; void cx; void cz;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
    g.setIndex(idx); g.computeVertexNormals();
    const tt = trackTex();
    const tm = new Mesh(g, std({ map: tt, roughness: 0.85, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    tm.receiveShadow = true; scene.add(tm);
    // start line
    const sl = new Mesh(new PlaneGeometry(0.4, 6).rotateX(-Math.PI / 2), lineMat); sl.position.set(PLACES.trek.x, 0.03, PLACES.trek.z); scene.add(sl);
    const bannerT = textPlane(signTex('UJIAN KECERGASAN', 'Larian 2.4 km · mula di sini'), 7, 1.3);
    const ban = new Group(); ban.position.set(PLACES.trek.x, 0, PLACES.trek.z - 4.5);
    bannerT.position.y = 3.2; ban.add(bannerT);
    for (const sx of [-3.4, 3.4]) { const p = new Mesh(new CylinderGeometry(0.08, 0.08, 3.9, 8), std({ color: 0xcccccc })); p.position.set(sx, 1.95, 0); ban.add(p); }
    scene.add(ban);
  }

  // ---------------- shooting range ----------------
  const targets: Camp['targets'] = [];
  {
    const x0 = RANGE.x, line = RANGE.line;
    const dm = dirtTex().clone(); dm.needsUpdate = true; dm.repeat.set(8, 24);
    flat(44, 120, x0, line - 58, std({ map: dm, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), 0.008);
    // firing point shelter
    const fp = new Group(); fp.position.set(x0, 0, line + 2); scene.add(fp);
    const top = new Mesh(new BoxGeometry(30, 0.2, 6), std({ map: roofTex('#5f5f5f'), metalness: 0.4, roughness: 0.5 })); top.position.y = 3.2; top.castShadow = true; fp.add(top);
    for (const px of [-14.5, -5, 5, 14.5]) for (const pz of [-2.8, 2.8]) { const p = new Mesh(new BoxGeometry(0.25, 3.2, 0.25), std({ color: 0x3a3a3a })); p.position.set(px, 1.6, pz); fp.add(p); }
    const bench = new Mesh(new BoxGeometry(28, 0.9, 0.8), std({ color: 0x8a7a5a, roughness: 0.9 })); bench.position.set(0, 0.45, -2.2); fp.add(bench);
    // sandbag lanes + numbered boards
    for (let k = 0; k < 6; k++) {
      const lx = -12.5 + k * 5;
      const sb = new Mesh(new BoxGeometry(1.4, 0.5, 0.6), std({ color: 0x9c8a62, roughness: 1 })); sb.position.set(lx, 0.25, -3.2); fp.add(sb);
    }
    const rs = textPlane(signTex('LAPANG SASAR', 'Bahaya · Kawasan menembak'), 6, 1.13); rs.position.set(0, 4.2, 3.05); fp.add(rs);
    // red flag (range in use)
    const rf = new Mesh(new PlaneGeometry(1.2, 0.8), std({ color: 0xd11f1f, side: DoubleSide })); rf.position.set(16, 5.2, 0); fp.add(rf);
    const rp = new Mesh(new CylinderGeometry(0.04, 0.04, 5.6, 6), std({ color: 0xcccccc })); rp.position.set(15.4, 2.8, 0); fp.add(rp);
    // target frames at 25/50/100 m (lane 3, the player's lane, sits at x0)
    const tmat = std({ map: targetTex(), roughness: 0.9 });
    const frame = std({ color: 0x6b5233, roughness: 0.9 });
    for (const dist of RANGE.dists) for (let k = 0; k < 6; k++) {
      const lx = x0 - 12.5 + k * 5;
      const scale = dist === 25 ? 0.6 : dist === 50 ? 0.9 : 1.4;
      const t = new Mesh(new PlaneGeometry(scale, scale), tmat);
      t.position.set(lx, 1.35, line - dist); t.rotation.y = 0;
      // targets face north (toward the firing point at higher z): plane faces +z by default
      scene.add(t);
      targets.push({ mesh: t, dist, x: lx });
      const post = new Mesh(new BoxGeometry(0.08, 1.4, 0.08), frame);
      for (const sx of [-scale / 2, scale / 2]) { const p2 = post.clone(); p2.position.set(lx + sx, 0.7, line - dist - 0.03); scene.add(p2); }
    }
    // earth berm behind the targets and on the sides
    const bermMat = std({ map: dm, color: 0xb59570, roughness: 1 });
    const berm = new Mesh(new BoxGeometry(48, 8, 10), bermMat); berm.position.set(x0, 2, line - 112); berm.castShadow = true; scene.add(berm);
    for (const sx of [-1, 1]) {
      const sideB = new Mesh(new BoxGeometry(4, 3, 104), bermMat); sideB.position.set(x0 + sx * 23, 1.5, line - 58); scene.add(sideB);
      colliders.push({ minX: x0 + sx * 23 - 2, maxX: x0 + sx * 23 + 2, minZ: line - 110, maxZ: line - 6 });
    }
    colliders.push({ minX: x0 - 24, maxX: x0 + 24, minZ: line - 117, maxZ: line - 107 });
    // keep people off the range floor
    colliders.push({ minX: x0 - 21, maxX: x0 + 21, minZ: line - 106, maxZ: line - 5.5 });
  }

  // ---------------- main gate ----------------
  let barrier: Object3D;
  {
    const gx = 0, gz = 120;
    const arch = new Group(); arch.position.set(gx, 0, gz + 4); scene.add(arch);
    const am = std({ color: 0xe8e2cf, roughness: 0.9 });
    for (const sx of [-6, 6]) { const p = new Mesh(new BoxGeometry(1.2, 6, 1.2), am); p.position.set(sx, 3, 0); p.castShadow = true; arch.add(p); colliders.push({ minX: gx + sx - 0.6, maxX: gx + sx + 0.6, minZ: gz + 3.4, maxZ: gz + 4.6 }); }
    const beam = new Mesh(new BoxGeometry(13.6, 1.4, 1.2), am); beam.position.y = 6.4; arch.add(beam);
    const s1 = textPlane(signTex('KEM LATIHAN BUKIT GAJAH', 'Selamat datang · Sedia Berkhidmat'), 12, 1.3);
    s1.position.set(0, 6.4, 0.62); arch.add(s1);
    const s2 = s1.clone(); s2.position.z = -0.62; s2.rotation.y = Math.PI; arch.add(s2);
    // guard house
    const gh = new Group(); gh.position.set(gx + 7.5, 0, gz - 2); scene.add(gh);
    const ghw = std({ map: wallTex('#f0ead6', '#2f5b3a'), roughness: 0.9 });
    const box = new Mesh(new BoxGeometry(4, 2.8, 4), ghw); box.position.y = 1.4; box.castShadow = true; gh.add(box);
    const win = new Mesh(new PlaneGeometry(2.6, 1.0), std({ color: 0x1a2a30, roughness: 0.1, metalness: 0.5 })); win.position.set(-2.01, 1.6, 0); win.rotation.y = -Math.PI / 2; gh.add(win);
    const ghr = new Mesh(new BoxGeometry(5, 0.25, 5), std({ color: 0x2f5b3a })); ghr.position.y = 2.95; gh.add(ghr);
    const gs = textPlane(signTex('POS KAWALAN', 'Tunjuk pas di sini'), 3.6, 0.68); gs.position.set(-2.03, 2.45, 0); gs.rotation.y = -Math.PI / 2; gh.add(gs);
    colliders.push({ minX: gx + 5.5, maxX: gx + 9.5, minZ: gz - 4, maxZ: gz });
    // boom barrier
    const bp = new Mesh(new BoxGeometry(0.6, 1.1, 0.6), std({ color: 0xdddddd })); bp.position.set(gx + 4.6, 0.55, gz + 1); scene.add(bp);
    barrier = new Group(); barrier.position.set(gx + 4.6, 1.0, gz + 1); scene.add(barrier);
    const stripes = signTex(' ', '', '#d11f1f');
    const arm = new Mesh(new BoxGeometry(8.6, 0.14, 0.14), [std({ color: 0xffffff }), std({ color: 0xffffff }), std({ map: stripes }), std({ map: stripes }), std({ color: 0xd11f1f }), std({ color: 0xffffff })]);
    arm.position.x = -4.3; barrier.add(arm);
    // ----- guard post details: door, side windows, overhang, light, AC unit, notices, sandbag sangar, drums, hump
    const dm = std({ color: 0x3a2a1a, roughness: 0.7 });
    const door = new Mesh(new BoxGeometry(0.06, 2.1, 0.95), dm); door.position.set(2.02, 1.05, 1.0); gh.add(door);
    for (const sz of [-1, 1]) { const w2 = new Mesh(new PlaneGeometry(1.4, 0.9), std({ color: 0x1a2a30, roughness: 0.1, metalness: 0.5 })); w2.position.set(0, 1.65, sz * 2.01); w2.rotation.y = sz > 0 ? 0 : Math.PI; gh.add(w2);
      const sill = new Mesh(new BoxGeometry(1.6, 0.08, 0.16), std({ color: 0x2f5b3a })); sill.position.set(0, 1.15, sz * 2.06); gh.add(sill); }
    const counter = new Mesh(new BoxGeometry(0.4, 0.08, 2.8), std({ color: 0x2f5b3a })); counter.position.set(-2.2, 1.1, 0); gh.add(counter);
    const lamp = new Mesh(new SphereGeometry(0.16, 10, 8), std({ color: 0xfff3c8, emissive: 0xffe2a0, emissiveIntensity: 0.8 })); lamp.position.set(-2.3, 2.75, 1.6); gh.add(lamp);
    const ac = new Mesh(new BoxGeometry(0.3, 0.55, 0.8), std({ color: 0xd8d8d2, roughness: 0.6 })); ac.position.set(2.17, 2.1, -1.0); gh.add(ac);
    const cctv = new Mesh(new BoxGeometry(0.14, 0.14, 0.32), std({ color: 0xeeeeee })); cctv.position.set(-2.3, 2.7, -1.7); cctv.rotation.y = 0.6; gh.add(cctv);
    // notice boards facing incoming traffic
    const n1 = textPlane(signTex('BERHENTI', 'Semua kenderaan & pelawat diperiksa', '#9a1a1a'), 2.6, 0.9); n1.position.set(gx + 5.2, 1.6, gz + 7); n1.rotation.y = 0; scene.add(n1);
    const n2 = textPlane(signTex('KAWASAN LARANGAN', 'Akta Kawasan Larangan · Dilarang mengambil gambar', '#7a1414'), 3.2, 0.9); n2.position.set(gx - 6.2, 1.7, gz + 7.5); scene.add(n2);
    const n3 = textPlane(signTex('PERLAHAN 10 km/j', 'Matikan lampu besar · Buka tingkap', '#2c3a20'), 2.6, 0.8); n3.position.set(gx + 5.2, 1.6, gz + 16); scene.add(n3);
    for (const [x, z] of [[gx + 5.2, gz + 7], [gx - 6.2, gz + 7.5], [gx + 5.2, gz + 16]]) for (const sx of [-1, 1]) { const po = new Mesh(new CylinderGeometry(0.04, 0.04, 2.2, 6), std({ color: 0x777777, metalness: 0.6, roughness: 0.4 })); po.position.set(x + sx * 1.1, 1.1, z - 0.03); scene.add(po); }
    // speed hump and drums at the road edges (chicane), mirror for under-vehicle checks on a stand
    const hump = new Mesh(new CylinderGeometry(0.35, 0.35, 7.6, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), std({ map: stripes, roughness: 0.7 })); hump.scale.set(1, 0.3, 1); hump.position.set(gx, 0.0, gz + 9); scene.add(hump);
    const drumM = std({ map: signTex(' ', '', '#d11f1f'), roughness: 0.6 });
    for (const [x, z] of [[-3.4, gz + 12], [3.4, gz + 15], [-3.4, gz + 18], [3.4, gz + 21]]) { const d = new Mesh(new CylinderGeometry(0.3, 0.3, 0.9, 14), drumM); d.position.set(x, 0.45, z); d.castShadow = true; scene.add(d); }
    const mir = new Group(); mir.position.set(gx + 4.9, 0, gz - 1.6); scene.add(mir);
    const mp = new Mesh(new CylinderGeometry(0.03, 0.03, 1.2, 6), std({ color: 0x555555 })); mp.position.y = 0.6; mir.add(mp);
    const mr = new Mesh(new CylinderGeometry(0.32, 0.32, 0.03, 18), std({ color: 0xcfd6dc, metalness: 1, roughness: 0.05 })); mr.position.y = 0.15; mr.rotation.z = 1.2; mir.add(mr);
    // sandbag sangar on the far side of the road, open to the rear
    const bag = new SphereGeometry(0.5, 10, 6).scale(0.66, 0.24, 0.34);
    const bags = new InstancedMesh(bag, std({ color: 0x9c8a60, roughness: 1 }), 3 * 15), o = new Object3D();
    let bi = 0;
    for (let L = 0; L < 3; L++) for (let i = 0; i < 15; i++) {
      const a = -Math.PI * 0.85 + i / 14 * Math.PI * 1.7 + (L % 2) * 0.06;
      o.position.set(gx - 7.6 + Math.sin(a) * 1.6, 0.12 + L * 0.22, gz - 1 + Math.cos(a) * 1.6); o.rotation.set(0, a, 0); o.updateMatrix(); bags.setMatrixAt(bi++, o.matrix);
    }
    bags.castShadow = true; bags.receiveShadow = true; scene.add(bags);
    colliders.push({ minX: gx - 9.3, maxX: gx - 5.9, minZ: gz - 2.7, maxZ: gz + 0.7 });
    // floodlight pole lighting the check point
    const fp = new Mesh(new CylinderGeometry(0.08, 0.1, 6, 8), std({ color: 0x666666, metalness: 0.5, roughness: 0.5 })); fp.position.set(gx - 5, 3, gz - 3); scene.add(fp);
    const fl = new Mesh(new BoxGeometry(0.6, 0.35, 0.25), std({ color: 0xfaf3d8, emissive: 0xfff0c0, emissiveIntensity: 0.6 })); fl.position.set(gx - 4.7, 5.9, gz - 2.8); fl.rotation.x = 0.5; scene.add(fl);
  }

  // ---------------- fence ----------------
  {
    const postGeo = new CylinderGeometry(0.06, 0.06, 2.2, 6);
    const posts: [number, number][] = [];
    const wires: { a: [number, number]; b: [number, number] }[] = [];
    const run = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 4);
      for (let i = 0; i <= n; i++) posts.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]);
      wires.push({ a: [x0, z0], b: [x1, z1] });
      const t = 0.3;
      colliders.push({ minX: Math.min(x0, x1) - t, maxX: Math.max(x0, x1) + t, minZ: Math.min(z0, z1) - t, maxZ: Math.max(z0, z1) + t });
    };
    run(-110, -150, 110, -150);  // north
    run(110, -150, 110, -20);    // east, north of the RKAT annex
    run(110, -20, 230, -20); run(230, -20, 230, 124); // RKAT annex (married quarters)
    run(110, -20, 110, 20); run(110, 26, 110, 124); // inner fence between the camp and RKAT, gate at z 23
    run(230, 124, 7, 124); run(-7, 124, -110, 124); // south with the main gate
    run(-110, 124, -110, 26); run(-110, 14, -110, -150); // west with the jungle gate
    const pm = new InstancedMesh(postGeo, std({ color: 0x5a5a5a, metalness: 0.6, roughness: 0.5 }), posts.length);
    const o = new Object3D();
    posts.forEach(([x, z], i) => { o.position.set(x, 1.1, z); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); });
    scene.add(pm);
    const wm = std({ color: 0x777777, metalness: 0.7, roughness: 0.4 });
    for (const w of wires) for (const y of [0.6, 1.2, 1.8]) {
      const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      const m = new Mesh(new BoxGeometry(len, 0.03, 0.03), wm);
      m.position.set((w.a[0] + w.b[0]) / 2, y, (w.a[1] + w.b[1]) / 2);
      m.rotation.y = -Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]);
      scene.add(m);
    }
    // jungle training gate sign
    const js = textPlane(signTex('KAWASAN LATIHAN HUTAN', 'Navigasi kompas · jangan sesat'), 6, 1.13);
    js.position.set(-110.2, 3.2, 20); js.rotation.y = -Math.PI / 2; scene.add(js);
    for (const sz of [14, 26]) { const p = new Mesh(new CylinderGeometry(0.1, 0.1, 3.8, 8), std({ color: 0x555555 })); p.position.set(-110, 1.9, sz); scene.add(p); }
  }

  // ---------------- trees: camp rain trees + jungle ----------------
  const R = rng(21);
  const trunkPos: { x: number; z: number; s: number; kind: number }[] = [];
  const inCamp = (x: number, z: number) => (x > -112 && x < 112 && z > -152 && z < 126) || (x >= 112 && x < 232 && z > -22 && z < 126);
  const clear = (x: number, z: number) => {
    for (const b of colliders) if (x > b.minX - 3 && x < b.maxX + 3 && z > b.minZ - 3 && z < b.maxZ + 3) return false;
    if (Math.abs(x) < 7 && z > -15 && z < 130) return false; // main road
    if (Math.abs(z + 10) < 6 && x > -110 && x < 100) return false; // cross road
    if (x > 6 && x < 64 && z > 26 && z < 74) return false; // parade ground
    if (x > -38 && x < 108 && z > -90 && z < -30) return false; // track
    if (x > -100 && x < -50 && z > -150 && z < -24) return false; // range
    if (x > -12 && x < 124 && z > -130 && z < -114) return false; // obstacle course
    return true;
  };
  // rows of rain trees along the roads in camp
  for (let z = -2; z < 118; z += 14) for (const x of [-9, 9]) if (clear(x, z) || Math.abs(x) === 9) trunkPos.push({ x, z, s: 0.9 + R() * 0.3, kind: 0 });
  for (let x = -100; x < 100; x += 16) for (const z of [-19, -1]) if (clear(x, z)) trunkPos.push({ x, z, s: 0.8 + R() * 0.3, kind: 0 });
  // jungle west of the fence
  for (let i = 0; i < 1500; i++) {
    const x = -116 - R() * 300, z = -220 + R() * 470;
    if (Math.hypot(x + 104, z - 20) < 10) continue; // training gate
    let ok = true; for (const c of NAV_CPS) if (Math.hypot(x - c.x, z - c.z) < 4) ok = false;
    if (ok) trunkPos.push({ x, z, s: 0.7 + R() * 0.8, kind: 1 });
  }
  // scattered trees outside the other sides
  for (let i = 0; i < 260; i++) {
    const a = R() * Math.PI * 2, d = 170 + R() * 260;
    const x = 20 + Math.cos(a) * d, z = Math.sin(a) * d;
    const town = (Math.abs(x) < 16 && z > 110 && z < 540) || (Math.abs(x) < 100 && z > 350 && z < 460);
    if (!inCamp(x, z) && x > -110 && !town) trunkPos.push({ x, z, s: 0.8 + R() * 0.6, kind: 1 });
  }
  const trunkGeo = new CylinderGeometry(0.22, 0.35, 6, 7).translate(0, 3, 0);
  const crownGeo = mergeGeometries([
    new IcosahedronGeometry(3.2, 1).scale(1.4, 0.75, 1.4).translate(0, 6.8, 0),
    new IcosahedronGeometry(2.4, 1).scale(1.2, 0.7, 1.2).translate(1.8, 6.2, 0.8),
    new IcosahedronGeometry(2.2, 1).scale(1.2, 0.7, 1.2).translate(-1.6, 6.4, -1),
  ])!;
  const jungleCrown = mergeGeometries([
    new IcosahedronGeometry(2.6, 1).scale(1, 1.3, 1).translate(0, 9.5, 0),
    new IcosahedronGeometry(2.0, 1).translate(1.2, 7.6, 0.4),
  ])!;
  const tall = new CylinderGeometry(0.2, 0.32, 9, 6).translate(0, 4.5, 0);
  const camps = trunkPos.filter(t => t.kind === 0), jung = trunkPos.filter(t => t.kind === 1);
  const barkM = std({ color: 0x4d3b2a, roughness: 1 });
  const leafM = std({ color: 0x3d5e26, roughness: 0.9 });
  const leafM2 = std({ color: 0x2c4a1e, roughness: 0.9 });
  const place = (geo: BufferGeometry, mat: MeshStandardMaterial, list: typeof trunkPos, shadow: boolean) => {
    const im = new InstancedMesh(geo, mat, list.length);
    const o = new Object3D(), col = new Color();
    list.forEach((t, i) => {
      o.position.set(t.x, 0, t.z); o.rotation.y = (t.x * 13.1 + t.z * 7.7) % 6.28; o.scale.setScalar(t.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      col.setHSL(0.24 + ((t.x * 3.3 + t.z) % 1 + 1) % 1 * 0.06, 0.45, 0.85 + ((t.z * 1.7) % 1 + 1) % 1 * 0.3); im.setColorAt(i, col);
    });
    im.castShadow = shadow; im.receiveShadow = true;
    scene.add(im);
  };
  place(trunkGeo, barkM, camps, true);
  // lime-washed lower trunks along the camp roads
  place(new CylinderGeometry(0.33, 0.365, 1.25, 7).translate(0, 0.62, 0), std({ color: 0xf1efe6, roughness: 0.95 }), camps, false);
  place(crownGeo, leafM, camps, true);
  place(tall, barkM, jung, false);
  place(jungleCrown, leafM2, jung, false);
  // ---------------- jungle floor and undergrowth: leaf litter, ferns, broad-leaf shrubs, bertam palms ----------------
  {
    const lite0 = localStorage.getItem('askar_q') === 'lite';
    const floor = new Mesh(new PlaneGeometry(310, 470), std({ map: litterTex(), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(-267, 0.014, 15); floor.receiveShadow = true; scene.add(floor);
    const free = (x: number, z: number) => Math.hypot(x + 104, z - 20) > 9 && NAV_CPS.every(c => Math.hypot(x - c.x, z - c.z) > 3.5);
    /** a fan of drooping fronds (cards bent along their length) */
    const fan = (n: number, len: number, wid: number, tilt: number, droop: number) => mergeGeometries(Array.from({ length: n }, (_, k) => {
      const g = new PlaneGeometry(wid, len, 1, 6).translate(0, len / 2, 0);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), f = y / len; pos.setZ(i, Math.sin(tilt) * y + droop * f * f * len); pos.setY(i, Math.cos(tilt) * y - droop * 0.6 * f * f * len); }
      g.computeVertexNormals();
      return g.rotateY(k / n * Math.PI * 2 + (k % 2) * 0.3);
    }))!;
    const scatter = (geo: BufferGeometry, mat: MeshStandardMaterial, n: number, sMin: number, sMax: number, hue: number) => {
      const im = new InstancedMesh(geo, mat, n), o = new Object3D(), col = new Color();
      let i = 0;
      while (i < n) {
        const x = -114 - R() * 300, z = -220 + R() * 470;
        if (!free(x, z)) continue;
        const sc = sMin + R() * (sMax - sMin);
        o.position.set(x, 0, z); o.rotation.set(0, R() * 6.28, 0); o.scale.set(sc, sc * (0.85 + R() * 0.3), sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
        col.setHSL(hue + (R() - 0.5) * 0.04, 0.35 + R() * 0.2, 0.6 + R() * 0.35); im.setColorAt(i, col);
        i++;
      }
      im.receiveShadow = true; scene.add(im);
    };
    const leaf = (map: Texture) => std({ map, alphaTest: 0.45, side: DoubleSide, roughness: 0.85 });
    const k = lite0 ? 0.45 : 1;
    scatter(fan(7, 1.25, 0.34, 0.85, 0.35), leaf(fernTex()), Math.floor(5200 * k), 0.6, 1.3, 0.25);
    // shrubs: crossed leaf cards in a rough ball
    const shrub = mergeGeometries([0, 1, 2, 3].map(j => new PlaneGeometry(1.5, 1.4).rotateY(j * Math.PI / 4).rotateX((j % 2 ? 1 : -1) * 0.25).translate(0, 0.75, 0)).concat([new PlaneGeometry(1.4, 1.4).rotateX(-Math.PI / 2).translate(0, 1.2, 0)]))!;
    scatter(shrub, leaf(bushTex()), Math.floor(2800 * k), 0.7, 1.6, 0.27);
    // bertam: tall stemless palm, long arching fronds
    scatter(fan(9, 2.6, 0.5, 0.45, 0.55), leaf(fernTex()), Math.floor(1000 * k), 0.9, 1.5, 0.23);
  }
  // ---------------- real grass: dense blade clumps around the camera, swaying in the wind ----------------
  // Clumps sit on a fixed world grid (hashed jitter), so they don't shift when the window is rebuilt as you move.
  const lite = localStorage.getItem('askar_q') === 'lite';
  const grassField = (() => {
    const W = 0.7, Hh = 0.32;
    const cards = [0, 1, 2].map(k => new PlaneGeometry(W, Hh, 1, 3).translate(0, Hh / 2, 0).rotateY(k * Math.PI / 3));
    const clump = mergeGeometries(cards)!;
    const gm = std({ map: tuftTex(), alphaTest: 0.5, side: DoubleSide, roughness: 0.95 });
    const wind = { value: 0 };
    gm.onBeforeCompile = sh => {
      sh.uniforms.uWind = wind;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float bend = position.y * position.y * 2.2;
          float gust = sin(uWind * 1.7 + wp.x * 0.35 + wp.z * 0.21) * 0.6 + sin(uWind * 3.1 + wp.x * 1.3) * 0.25;
          transformed.x += bend * (0.06 + 0.05 * gust);
          transformed.z += bend * 0.03 * sin(uWind * 2.3 + wp.z * 0.9);`);
      // blades get lighter toward the tips (cheap fake translucency)
      sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz *= 0.8 + 0.45 * clamp(position.y / 0.32, 0.0, 1.0);\n#endif');
    };
    const RADIUS = lite ? 16 : 30, STEP = lite ? 0.7 : 0.5;
    const cap = Math.ceil((2 * RADIUS / STEP) ** 2 * 0.8);
    const im = new InstancedMesh(clump, gm, cap);
    im.frustumCulled = false; im.receiveShadow = true; im.count = 0; im.name = 'grass';
    scene.add(im);
    const o = new Object3D(), col = new Color();
    const hash = (x: number, z: number, k: number) => { const h = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return h - Math.floor(h); };
    let cx = 1e9, cz = 1e9;
    const rebuild = (px: number, pz: number) => {
      cx = px; cz = pz;
      let n = 0;
      const i0 = Math.floor((px - RADIUS) / STEP), i1 = Math.ceil((px + RADIUS) / STEP);
      const j0 = Math.floor((pz - RADIUS) / STEP), j1 = Math.ceil((pz + RADIUS) / STEP);
      for (let i = i0; i <= i1 && n < cap; i++) for (let j = j0; j <= j1 && n < cap; j++) {
        const x = i * STEP + (hash(i, j, 1) - 0.5) * STEP * 0.9, z = j * STEP + (hash(i, j, 2) - 0.5) * STEP * 0.9;
        const d = Math.hypot(x - px, z - pz); if (d > RADIUS) continue;
        if (surfaceAt(x, z) !== 'grass' || !clear(x, z) || (z > 124.5 && Math.abs(x) < 9) || x < -112) continue;
        // patchy density: skip some clumps where a slow noise is low (worn patches)
        const patch = Math.sin(x * 0.11) * Math.cos(z * 0.13) + Math.sin(x * 0.031 + z * 0.027);
        if (hash(i, j, 3) > 0.62 + patch * 0.3) continue;
        const fade = Math.min(1, (RADIUS - d) / 6); // shrink toward the edge so the window has no hard line
        const sc = (0.7 + hash(i, j, 4) * 0.6) * fade;
        // mown lawn inside the camp, longer grass outside the fence
        const tall = inCamp(x, z) ? 0.55 + hash(i, j, 6) * 0.35 : 0.85 + hash(i, j, 6) * 0.6;
        o.position.set(x, -0.07, z); o.rotation.set(0, hash(i, j, 5) * 6.28, 0);
        o.scale.set(sc, sc * tall, sc); o.updateMatrix(); im.setMatrixAt(n, o.matrix);
        const dry = hash(i, j, 7);
        col.setRGB(0.85 + dry * 0.3, 0.9 + dry * 0.15, 0.75 + dry * 0.2 * (dry > 0.8 ? 2 : 0.4));
        im.setColorAt(n, col);
        n++;
      }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    };
    return {
      update(t: number, cam: Vector3) {
        wind.value = t;
        if (!im.visible) return;
        if (Math.hypot(cam.x - cx, cam.z - cz) > RADIUS * 0.25) rebuild(cam.x, cam.z);
      },
      mesh: im,
    };
  })();
  for (const t of trunkPos) trees.push({ x: t.x, z: t.z, r: 0.45 * t.s });
  // spatial grid for tree lookups
  const GRID = 10, grid = new Map<string, Circle[]>();
  for (const c of trees) { const k = Math.floor(c.x / GRID) + ',' + Math.floor(c.z / GRID); (grid.get(k) ?? grid.set(k, []).get(k)!).push(c); }

  // jungle checkpoint flags
  const navFlags: Mesh[] = [];
  for (const cp of NAV_CPS) {
    const g = new Group(); g.position.set(cp.x, 0, cp.z); scene.add(g);
    const p = new Mesh(new CylinderGeometry(0.05, 0.05, 2.6, 6), std({ color: 0xdddddd })); p.position.y = 1.3; g.add(p);
    const f = new Mesh(new PlaneGeometry(0.9, 0.6), std({ map: signTex(cp.id, '', '#e06a12'), side: DoubleSide, emissive: 0xffffff, emissiveMap: signTex(cp.id, '', '#e06a12'), emissiveIntensity: 0.3 }));
    f.position.set(0.48, 2.25, 0); g.add(f);
    navFlags.push(f);
  }

  // distant hills
  {
    const hm = std({ color: 0x41603a, roughness: 1, flatShading: true });
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2, d = 900 + (i % 3) * 120;
      const h = new Mesh(new SphereGeometry(1, 12, 8), hm);
      h.scale.set(220 + (i % 4) * 60, 90 + (i % 5) * 30, 180);
      h.position.set(Math.cos(a) * d, -30, Math.sin(a) * d);
      scene.add(h);
    }
  }

  // ---------------- lamps ----------------
  const lampGlowMat = new MeshBasicMaterial({ map: glowTex(), color: 0xffc27a, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  const lampHeadMat = std({ color: 0x333333, emissive: 0xffc27a, emissiveIntensity: 0 });
  const lampSpots: [number, number][] = [[6, 20], [6, 60], [6, 100], [-6, 40], [-6, 80], [62, 30], [62, 70], [8, 70], [60, -10], [-40, -10], [-70, -24]];
  for (const [x, z] of lampSpots) {
    const p = new Mesh(new CylinderGeometry(0.08, 0.12, 7, 8), std({ color: 0x555555, metalness: 0.6 })); p.position.set(x, 3.5, z); scene.add(p);
    const head = new Mesh(new BoxGeometry(0.5, 0.18, 0.9), lampHeadMat); head.position.set(x, 7, z); scene.add(head);
    const gl = new Mesh(new PlaneGeometry(4, 4), lampGlowMat); gl.position.set(x, 6.9, z); gl.rotation.x = -Math.PI / 2; scene.add(gl);
    colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2 });
  }
  const pls: PointLight[] = [];
  for (const [x, z] of [[20, 50], [-10, 50], [62, 50], [30, 92], [4, 114]]) {
    const l = new PointLight(0xffc27a, 0, 32, 1.5); l.position.set(x, 6.5, z); scene.add(l); pls.push(l);
  }

  // ---------------- marker beam ----------------
  const marker = new Group();
  const beamM = new MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const beam = new Mesh(new CylinderGeometry(0.9, 0.9, 60, 20, 1, true), beamM); beam.position.y = 30; marker.add(beam);
  const ringM = new MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false });
  const ring = new Mesh(new RingGeometry(1.4, 1.8, 40).rotateX(-Math.PI / 2), ringM); ring.position.y = 0.06; marker.add(ring);
  scene.add(marker);

  // ---------------- time of day ----------------
  const C = (h: number) => new Color(h);
  const keys: [number, Color, Color, Color, number, number][] = [
    // hour, top, horizon, sun colour, sun intensity, hemi intensity
    [0, C(0x060b16), C(0x141e32), C(0x000000), 0, 0.16],
    [5.5, C(0x1a2a50), C(0x56607a), C(0x000000), 0, 0.32],
    [6.5, C(0x3a5a8f), C(0xf0a470), C(0xff9a5a), 1.0, 0.45],
    [8, C(0x4f86c6), C(0xc9dbe6), C(0xfff0d8), 2.4, 0.85],
    [12, C(0x3d78c4), C(0xcfe0ea), C(0xffffff), 2.8, 0.95],
    [17, C(0x4a7dbd), C(0xd6d8cf), C(0xfff0d0), 2.4, 0.85],
    [18.8, C(0x2f4a7d), C(0xf08a50), C(0xff8040), 1.1, 0.5],
    [19.6, C(0x0f1a38), C(0x3a3050), C(0x000000), 0, 0.2],
    [24, C(0x060b16), C(0x141e32), C(0x000000), 0, 0.16],
  ];
  const tmpC = new Color();
  const setTime = (hour: number) => {
    let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= hour) i++;
    const a = keys[i], b = keys[i + 1], f = Math.min(1, Math.max(0, (hour - a[0]) / (b[0] - a[0])));
    const u = skyMat.uniforms;
    (u.uTop.value as Color).copy(a[1]).lerp(b[1], f);
    (u.uHor.value as Color).copy(a[2]).lerp(b[2], f);
    (u.uSunCol.value as Color).copy(a[3]).lerp(b[3], f);
    sun.color.copy(tmpC.copy(a[3]).lerp(b[3], f)).lerp(new Color(0xffffff), 0.3);
    sun.intensity = a[4] + (b[4] - a[4]) * f;
    hemi.intensity = a[5] + (b[5] - a[5]) * f;
    // sun path: rises in the east (+x), noon high, sets in the west
    const ang = (hour - 6) / 12.6 * Math.PI;
    const dir = new Vector3(Math.cos(ang), Math.max(0.05, Math.sin(ang)), -0.35).normalize();
    (u.uSun.value as Vector3).copy(dir);
    sun.position.copy(dir).multiplyScalar(150);
    const day = Math.min(1, sun.intensity / 2.4);
    const night = Math.max(0, Math.min(1, 1 - (hemi.intensity - 0.16) / 0.3));
    u.uStars.value = night;
    (scene.fog as Fog).color.copy(u.uHor.value as Color).lerp(u.uTop.value as Color, 0.25);
    hemi.color.copy(u.uTop.value as Color).lerp(new Color(0xffffff), 0.6);
    lampGlowMat.opacity = night * 0.85;
    lampHeadMat.emissiveIntensity = night * 3;
    for (const l of pls) l.intensity = night * 40;
    return { night, day };
  };

  const treeHit = (x: number, z: number, r: number): Circle | null => {
    const gx = Math.floor(x / GRID), gz = Math.floor(z / GRID);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const list = grid.get((gx + i) + ',' + (gz + j));
      if (list) for (const c of list) if (Math.hypot(x - c.x, z - c.z) < c.r + r) return c;
    }
    return null;
  };

  return {
    colliders, trees, sun, hemi, flag, marker, targets, navFlags, barrier, setTime, treeHit, assets,
    flagRaise(k: number) { flag.position.y = 1.6 + k * 11.2; flag.visible = k > 0.02; },
    update(_dt, t, cam) {
      sky.position.copy(cam);
      grassField.update(t, cam);
      const a = flagGeo.attributes.position as BufferAttribute;
      a.setUsage(DynamicDrawUsage);
      for (let v = 0; v < a.count; v++) {
        const x = flagBase[v * 3] + 1.6;
        a.setZ(v, Math.sin(x * 2.2 - t * 5) * 0.12 * x / 3.2);
      }
      a.needsUpdate = true;
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
    },
  };
}

/** point on the running track at distance s from the start line (south straight, running east first) */
function trackPoint(s: number): { x: number; z: number; nx: number; nz: number; h: number } {
  const { cx, cz, half, r } = TRACK;
  const L = 2 * half, C = Math.PI * r, per = 2 * L + 2 * C;
  s = ((s % per) + per) % per;
  const curve = (ox: number, a: number) => ({ x: ox + Math.cos(a) * r, z: cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a), h: Math.atan2(Math.sin(a), -Math.cos(a)) });
  if (s < half) return { x: cx + s, z: cz + r, nx: 0, nz: 1, h: Math.PI / 2 };
  s -= half;
  if (s < C) return curve(cx + half, Math.PI / 2 - s / r);
  s -= C;
  if (s < L) return { x: cx + half - s, z: cz - r, nx: 0, nz: -1, h: -Math.PI / 2 };
  s -= L;
  if (s < C) return curve(cx - half, -Math.PI / 2 - s / r);
  s -= C;
  return { x: cx - half + s, z: cz + r, nx: 0, nz: 1, h: Math.PI / 2 };
}
export const TRACK_LEN = 4 * TRACK.half + 2 * Math.PI * TRACK.r;
export { trackPoint };

/** generic 3-tonne army truck, olive drab, canvas back */
export function truck(): Group {
  const g = new Group();
  const od = std({ color: 0x4b5232, roughness: 0.8 });
  const canvasM = std({ map: camoTex(), color: 0x9aa070, roughness: 1 });
  const black = std({ color: 0x1a1a1a, roughness: 0.8 });
  const glass = std({ color: 0x223038, roughness: 0.1, metalness: 0.5 });
  const cab = new Mesh(new BoxGeometry(2.3, 1.6, 1.8), od); cab.position.set(0, 1.9, 2.4); cab.castShadow = true; g.add(cab);
  const hood = new Mesh(new BoxGeometry(2.2, 1.0, 1.3), od); hood.position.set(0, 1.5, 3.8); g.add(hood);
  const ws = new Mesh(new PlaneGeometry(2.0, 0.7), glass); ws.position.set(0, 2.25, 3.31); g.add(ws);
  const bed = new Mesh(new BoxGeometry(2.4, 0.3, 4.4), od); bed.position.set(0, 1.15, -0.8); g.add(bed);
  const cover = new Mesh(new CylinderGeometry(1.2, 1.2, 4.4, 14, 1, false, 0, Math.PI), canvasM);
  cover.rotation.set(Math.PI / 2, 0, Math.PI / 2); cover.scale.set(1, 1, 0.85); cover.position.set(0, 1.9, -0.8); cover.castShadow = true;
  g.add(cover);
  const side = new Mesh(new BoxGeometry(2.4, 0.6, 4.4), canvasM); side.position.set(0, 1.6, -0.8); g.add(side);
  const wheelG = new CylinderGeometry(0.55, 0.55, 0.4, 16).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-1.1, 3.6], [1.1, 3.6], [-1.1, -0.2], [1.1, -0.2], [-1.1, -1.6], [1.1, -1.6]]) {
    const w = new Mesh(wheelG, black); w.position.set(x, 0.55, z); w.castShadow = true; g.add(w);
  }
  return g;
}

export type Surface = 'hard' | 'grass' | 'gravel' | 'jungle' | 'wood';
/** what the ground is made of at (x, z), for footstep sounds */
export function surfaceAt(x: number, z: number): Surface {
  if (x > 300 && z > 300) return 'wood'; // inspection room
  if (z > 124.5) return Math.abs(x) < 6 ? 'hard' : 'grass';
  if (x < -104) return 'jungle';
  if (Math.abs(x) < 4.2 && z > -27 && z < 124) return 'hard';
  if (z > 84.5 && z < 87.5 && x > 4 && x < 104) return 'hard';
  if (z > 20.5 && z < 25.5 && x > 4 && x < 110) return 'hard';
  if (x > 110 && x < 230 && ((Math.abs(z - 23) < 3.5) || (Math.abs(x - 170) < 3 && z > -16 && z < 120))) return 'hard';
  if (x > 98 && x < 108 && z > 84.5 && z < 111) return 'hard';
  if (Math.abs(z + 10) < 4.2 && x > -105 && x < 95) return 'hard';
  if (x > -17.5 && x < -2.5 && z > 30 && z < 70) return 'hard';
  if (x > 7.5 && x < 62.5 && z > 27.5 && z < 72.5) return 'hard';
  const { cx, cz, half, r } = TRACK;
  const dx = Math.max(0, Math.abs(x - cx) - half);
  if (Math.abs(Math.hypot(dx, z - cz) - r) < 3.2) return 'gravel';
  if (Math.abs(x - RANGE.x) < 14 && z < RANGE.line + 4 && z > RANGE.line - 110) return 'gravel';
  return 'grass';
}
