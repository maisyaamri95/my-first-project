import { NoColorSpace,
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry,
  CylinderGeometry, DirectionalLight, DodecahedronGeometry, DoubleSide, Fog, Group, HemisphereLight, InstancedMesh,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, PointLight, Scene, ShaderMaterial,
  SphereGeometry, Sprite, SpriteMaterial, Texture, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvas, tex, glowTex, flagTex } from './Textures';

// ------------------------------------------------------------------ track
export class Track {
  pts: Vector3[] = [];
  tan: Vector3[] = [];
  left: Vector3[] = [];
  curv: number[] = [];
  N: number;
  L: number;
  ds: number;

  constructor(ctrl: [number, number][], N = 1400) {
    const curve = new CatmullRomCurve3(ctrl.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
    this.N = N;
    this.L = curve.getLength();
    this.ds = this.L / N;
    this.pts = curve.getSpacedPoints(N).slice(0, N);
    for (let i = 0; i < N; i++) {
      const a = this.pts[(i - 1 + N) % N], b = this.pts[(i + 1) % N];
      const t = b.clone().sub(a).normalize();
      this.tan.push(t);
      this.left.push(new Vector3(t.z, 0, -t.x));
    }
    for (let i = 0; i < N; i++) {
      const a = this.tan[(i - 3 + N) % N], b = this.tan[(i + 3) % N];
      const ang = Math.atan2(a.x * b.z - a.z * b.x, a.x * b.x + a.z * b.z);
      this.curv.push(Math.abs(ang) / (this.ds * 6));
    }
  }

  wrap(s: number): number { return ((s % this.L) + this.L) % this.L; }

  posAt(s: number, d: number, out: Vector3): Vector3 {
    s = this.wrap(s);
    const f = s / this.ds, i = Math.floor(f) % this.N, j = (i + 1) % this.N, u = f - Math.floor(f);
    const p = this.pts[i], q = this.pts[j], l = this.left[i], m = this.left[j];
    out.set(
      p.x + (q.x - p.x) * u + (l.x + (m.x - l.x) * u) * d,
      0,
      p.z + (q.z - p.z) * u + (l.z + (m.z - l.z) * u) * d,
    );
    return out;
  }

  headingAt(s: number): number {
    s = this.wrap(s);
    const f = s / this.ds, i = Math.floor(f) % this.N, j = (i + 1) % this.N, u = f - Math.floor(f);
    const a = this.tan[i], b = this.tan[j];
    return Math.atan2(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u);
  }

  curvAt(s: number): number { return this.curv[Math.floor(this.wrap(s) / this.ds) % this.N]; }

  nearest(x: number, z: number): { i: number; s: number; d: number } {
    let best = 0, bd = Infinity;
    for (let i = 0; i < this.N; i += 6) {
      const p = this.pts[i], dd = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (dd < bd) { bd = dd; best = i; }
    }
    for (let k = -7; k <= 7; k++) {
      const i = (best + k + this.N) % this.N, p = this.pts[i], dd = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (dd < bd) { bd = dd; best = i; }
    }
    const p = this.pts[best], t = this.tan[best], l = this.left[best];
    const dx = x - p.x, dz = z - p.z;
    return { i: best, s: this.wrap(best * this.ds + dx * t.x + dz * t.z), d: dx * l.x + dz * l.z };
  }
}

// ------------------------------------------------------------------ helpers
function pointInPoly(x: number, z: number, poly: Vector3[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

function textSprite(text: string, sub: string, color: string): Sprite {
  const t = tex(canvas(512, 160, c => {
    c.fillStyle = 'rgba(10,10,14,.78)';
    c.beginPath(); c.roundRect(6, 6, 500, 148, 24); c.fill();
    c.fillStyle = color; c.font = 'bold 58px Arial, sans-serif'; c.textAlign = 'center';
    c.fillText(text, 256, 78);
    c.fillStyle = '#ffffff'; c.font = 'bold 34px Arial, sans-serif';
    c.fillText(sub, 256, 128);
  }));
  const s = new Sprite(new SpriteMaterial({ map: t, depthTest: true, fog: false }));
  s.scale.set(6.4, 2, 1);
  return s;
}

const SHOPS: [string, string, string, string][] = [
  ['KEDAI RUNCIT AH SENG', 'Barang Runcit • Topup • Rokok', '#b3121b', '#f6e7b0'],
  ['NASI LEMAK MAK JAH', 'Nasi Lemak • Kopi O • Kuih', '#0f6d3a', '#f1e3c6'],
  ['KEDAI MAMAK', 'Roti Canai • Teh Tarik • 24 Jam', '#e2a400', '#d7e9e1'],
  ['KEDAI GUNTING RAMBUT', 'Gunting • Cukur • RM15', '#1f4fa8', '#f0d4d4'],
  ['DOBI LAYAN DIRI', 'Basuh • Kering • 24 Jam', '#1aa3c4', '#e6e6e6'],
  ['KEDAI HANDPHONE', 'Aksesori • Repair • Topup', '#d6421b', '#dfe6f0'],
  ['BENGKEL KERETA', 'Tuning • Tayar • Rim • Dyno', '#111111', '#e9e2d0'],
  ['KEDAI TAYAR & BATERI', 'Tayar Murah • Alignment', '#e8b400', '#d9e4d0'],
  ['KEDAI KOPI', 'Kopi • Roti Bakar • Telur', '#7a3b12', '#f3e9da'],
  ['FARMASI', 'Ubat • Kesihatan', '#139a52', '#f4f4f4'],
];

function signTex(title: string, sub: string, bg: string): Texture {
  return tex(canvas(1024, 192, c => {
    c.fillStyle = bg; c.fillRect(0, 0, 1024, 192);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 8; c.strokeRect(10, 10, 1004, 172);
    const light = bg === '#e2a400' || bg === '#e8b400';
    c.fillStyle = light ? '#1a1a1a' : '#ffffff';
    c.textAlign = 'center';
    c.font = `bold ${title.length > 16 ? 76 : 92}px Arial, sans-serif`;
    c.fillText(title, 512, 110);
    c.font = 'bold 36px Arial, sans-serif';
    c.fillText(sub, 512, 165);
  }));
}

function upperTex(wall: string, seed: number): Texture {
  return tex(canvas(512, 384, c => {
    c.fillStyle = wall; c.fillRect(0, 0, 512, 384);
    // stains
    for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(60,50,40,${Math.random() * 0.05})`; c.fillRect(Math.random() * 512, 0, 6 + Math.random() * 20, 384); }
    for (let w = 0; w < 3; w++) {
      const x = 40 + w * 158;
      c.fillStyle = '#2a2622'; c.fillRect(x, 70, 120, 200);
      const lit = (seed * 7 + w * 3) % 5 < 3;
      c.fillStyle = lit ? '#ffd994' : '#3b4650'; c.fillRect(x + 8, 78, 104, 184);
      c.fillStyle = 'rgba(40,35,30,.85)';
      for (let y = 82; y < 262; y += 14) c.fillRect(x + 8, y, 104, 6); // louvres
      c.fillStyle = '#ddd'; c.fillRect(x - 6, 270, 132, 10);
    }
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 0, 512, 24);
  }));
}

function groundTex(title: string, seed: number): Texture {
  return tex(canvas(512, 256, c => {
    c.fillStyle = '#2b2a28'; c.fillRect(0, 0, 512, 256);
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#fff1c9'); g.addColorStop(1, '#c9b48a');
    c.fillStyle = g; c.fillRect(20, 20, 472, 236);
    // shelves / interior blobs
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `hsl(${(seed * 47 + i * 37) % 360},55%,${45 + Math.random() * 20}%)`;
      c.fillRect(30 + Math.random() * 440, 60 + Math.random() * 170, 14 + Math.random() * 30, 10 + Math.random() * 30);
    }
    if (title === 'BENGKEL KERETA' || title.startsWith('KEDAI TAYAR')) {
      c.fillStyle = '#ececec'; c.fillRect(20, 20, 472, 236);
      c.fillStyle = '#222';
      for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(60 + i * 30, 220, 26, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#c33'; c.fillRect(280, 120, 180, 20);
    }
    // half-open roller shutter
    c.fillStyle = '#8b8f94'; c.fillRect(20, 20, 472, 40);
    c.fillStyle = '#6d7177'; for (let y = 22; y < 60; y += 6) c.fillRect(20, y, 472, 2);
  }));
}

// ------------------------------------------------------------------ world
export interface Box { minX: number; maxX: number; minZ: number; maxZ: number }

export interface World {
  track: Track;
  halfW: number;
  colliders: Box[];
  apron: Box;
  bengkel: Vector3;
  raceS: number;
  raceTrigger: Vector3;
  spawn: { x: number; z: number; h: number };
  sun: DirectionalLight;
  skyMat: ShaderMaterial;
  apronMat: MeshStandardMaterial;
  railAt(i: number, side: number): boolean;
  setNight(k: number): void;
  update(dt: number, time: number, cam: Vector3): void;
}

export function buildWorld(scene: Scene): World {
  const track = new Track([
    [0, -220], [200, -220], [350, -200], [420, -100], [430, 50], [380, 170], [250, 230], [80, 220],
    [-80, 180], [-200, 230], [-350, 210], [-430, 100], [-430, -80], [-370, -190], [-220, -222],
  ]);
  const halfW = 9;
  const N = track.N;
  const apron: Box = { minX: -135, maxX: 135, minZ: -292, maxZ: -226 };
  const apronMat = new MeshStandardMaterial({ roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -0.5 });
  const railAt = (i: number, side: number) => {
    if (side > 0) {
      const p = track.pts[i];
      if (p.z < -195 && p.x > apron.minX && p.x < apron.maxX) return false;
    }
    return true;
  };

  // ---------------- sky ----------------
  const skyMat = new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTop: { value: new Color() }, uHorizon: { value: new Color() }, uGround: { value: new Color() },
      uSunCol: { value: new Color() }, uSunDir: { value: new Vector3(-0.45, 0.05, 0.89).normalize() },
      uMoonDir: { value: new Vector3(0.5, 0.45, -0.6).normalize() }, uStars: { value: 0 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 uTop, uHorizon, uGround, uSunCol, uSunDir, uMoonDir; uniform float uStars;
      float hash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = h > 0.0 ? mix(uHorizon, uTop, pow(h, 0.42)) : mix(uHorizon, uGround, min(1.0, -h*8.0));
        float sd = max(dot(d, uSunDir), 0.0);
        col += uSunCol * (pow(sd, 900.0) * 3.0 + pow(sd, 10.0) * 0.45 + pow(sd, 4.0) * 0.07 * (1.0 - h));
        float md = max(dot(d, uMoonDir), 0.0);
        col += vec3(0.92,0.95,1.0) * smoothstep(0.99955, 0.9997, md) * uStars + vec3(0.3,0.35,0.5)*pow(md,40.0)*0.25*uStars;
        if (h > 0.02) { float s = hash(floor(d*420.0)); col += vec3(step(0.9982, s)) * uStars * smoothstep(0.02, 0.35, h); }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new Mesh(new SphereGeometry(2600, 32, 16), skyMat);
  sky.renderOrder = -1;
  scene.add(sky);
  scene.fog = new Fog(0xff9a5a, 220, 2600);

  const hemi = new HemisphereLight(0xffc79a, 0x2a2016, 1);
  scene.add(hemi);
  const sun = new DirectionalLight(0xffa860, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 300;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ---------------- ground ----------------
  const grass = tex(canvas(256, 256, c => {
    c.fillStyle = '#3d5a26'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = `hsl(${80 + Math.random() * 30},${35 + Math.random() * 20}%,${18 + Math.random() * 18}%)`;
      c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2 + Math.random() * 3);
    }
  }), true);
  grass.repeat.set(600, 600);
  const ground = new Mesh(new PlaneGeometry(6000, 6000), new MeshStandardMaterial({ map: grass, roughness: 1, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 8 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  // ---------------- road ----------------
  const roadTex = tex(canvas(512, 512, c => {
    c.fillStyle = '#38383c'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const v = 40 + Math.random() * 40;
      c.fillStyle = `rgb(${v},${v},${v + 3})`;
      c.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    const X = (d: number) => (d + halfW) / (halfW * 2) * 512;
    // worn tyre lines in each lane
    c.fillStyle = 'rgba(20,20,22,.35)';
    for (const lc of [-5.25, -1.75, 1.75, 5.25]) for (const o of [-0.8, 0.8]) c.fillRect(X(lc + o) - 6, 0, 12, 512);
    // shoulders
    c.fillStyle = 'rgba(80,80,80,.35)'; c.fillRect(0, 0, X(-7.15), 512); c.fillRect(X(7.15), 0, 512 - X(7.15), 512);
    // edge lines (yellow), centre double white, lane dashes
    c.fillStyle = '#e8b81f'; c.fillRect(X(-7.15) - 3, 0, 6, 512); c.fillRect(X(7.15) - 3, 0, 6, 512);
    c.fillStyle = '#f2f2ee'; c.fillRect(X(-0.2) - 2, 0, 4, 512); c.fillRect(X(0.2) - 2, 0, 4, 512);
    for (const d of [-3.5, 3.5]) c.fillRect(X(d) - 2.5, 0, 5, 160);
  }), true);
  roadTex.anisotropy = 8;
  // roughness: polished tyre tracks and damp patches catch the sky like real tarmac after rain
  const roadRough = tex(canvas(256, 512, c => {
    c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, 256, 512);
    const X = (d: number) => (d + halfW) / (halfW * 2) * 256;
    for (const lc of [-5.25, -1.75, 1.75, 5.25]) for (const o of [-0.8, 0.8]) {
      const g = c.createLinearGradient(X(lc + o) - 7, 0, X(lc + o) + 7, 0);
      g.addColorStop(0, 'rgba(120,120,120,0)'); g.addColorStop(0.5, 'rgba(120,120,120,.8)'); g.addColorStop(1, 'rgba(120,120,120,0)');
      c.fillStyle = g; c.fillRect(X(lc + o) - 7, 0, 14, 512);
    }
    for (let i = 0; i < 14; i++) {
      const x = Math.random() * 256, y = Math.random() * 512, r = 10 + Math.random() * 30;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(70,70,70,.9)'); g.addColorStop(1, 'rgba(70,70,70,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 0.6, r * 1.6, 0, 0, Math.PI * 2); c.fill();
    }
    for (let i = 0; i < 4000; i++) { const v = 150 + Math.random() * 105; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(Math.random() * 256, Math.random() * 512, 1, 1); }
  }), true);
  roadRough.colorSpace = NoColorSpace;
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const p = track.pts[i % N], l = track.left[i % N], v = i * track.ds / 10;
      pos.push(p.x - l.x * halfW, 0.02, p.z - l.z * halfW, p.x + l.x * halfW, 0.02, p.z + l.z * halfW);
      uv.push(0, v, 1, v);
      if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const road = new Mesh(g, new MeshStandardMaterial({ map: roadTex, roughnessMap: roadRough, roughness: 1, envMapIntensity: 1.3, polygonOffset: true, polygonOffsetFactor: -1 }));
    road.receiveShadow = true;
    scene.add(road);
  }

  // ---------------- guardrails ----------------
  {
    const railMat = new MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.75, roughness: 0.4, side: DoubleSide });
    const postGeo = new BoxGeometry(0.15, 0.8, 0.15); postGeo.translate(0, 0.4, 0);
    const posts: Vector3[] = [];
    for (const side of [1, -1]) {
      const off = side * (halfW + 0.7);
      let pos: number[] = [], idx: number[] = [], n = 0;
      const flush = () => {
        if (n > 1) {
          const g = new BufferGeometry();
          g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
          g.setIndex(idx); g.computeVertexNormals();
          const m = new Mesh(g, railMat); m.castShadow = true; scene.add(m);
        }
        pos = []; idx = []; n = 0;
      };
      for (let k = 0; k <= N; k++) {
        const i = k % N;
        if (!railAt(i, side)) { flush(); continue; }
        const p = track.pts[i], l = track.left[i];
        const x = p.x + l.x * off, z = p.z + l.z * off;
        pos.push(x, 0.45, z, x, 0.82, z);
        if (n > 0) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        n++;
        if (k % 2 === 0) posts.push(new Vector3(x, 0, z));
      }
      flush();
    }
    const im = new InstancedMesh(postGeo, railMat, posts.length);
    const o = new Object3D();
    posts.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    scene.add(im);
  }

  // ---------------- street lamps ----------------
  const lampHeadMat = new MeshStandardMaterial({ color: 0x332211, emissive: 0xffa040, emissiveIntensity: 2 });
  const poolMat = new MeshBasicMaterial({ map: glowTex(), color: 0xffa64d, transparent: true, opacity: 0.5, blending: AdditiveBlending, depthWrite: false, fog: false });
  {
    const poleGeo = mergeGeometries([
      new CylinderGeometry(0.09, 0.14, 9, 8).translate(0, 4.5, 0),
      new BoxGeometry(2.9, 0.1, 0.1).translate(1.45, 8.95, 0),
    ])!;
    const headGeo = new BoxGeometry(0.8, 0.16, 0.34).translate(2.75, 8.85, 0);
    const lamps: { x: number; z: number; r: number; px: number; pz: number }[] = [];
    for (let i = 0; i < N; i += 26) for (const side of [1, -1]) {
      if (!railAt(i, side)) continue;
      const p = track.pts[i], l = track.left[i], off = side * (halfW + 1.6);
      const dx = -l.x * side, dz = -l.z * side;
      lamps.push({ x: p.x + l.x * off, z: p.z + l.z * off, r: Math.atan2(-dz, dx), px: p.x + l.x * (off - side * 2.75), pz: p.z + l.z * (off - side * 2.75) });
    }
    const poleMat = new MeshStandardMaterial({ color: 0x8c9096, metalness: 0.6, roughness: 0.5 });
    const poles = new InstancedMesh(poleGeo, poleMat, lamps.length);
    const heads = new InstancedMesh(headGeo, lampHeadMat, lamps.length);
    const pools = new InstancedMesh(new PlaneGeometry(16, 16).rotateX(-Math.PI / 2), poolMat, lamps.length);
    const o = new Object3D();
    lamps.forEach((L, i) => {
      o.position.set(L.x, 0, L.z); o.rotation.set(0, L.r, 0); o.updateMatrix();
      poles.setMatrixAt(i, o.matrix); heads.setMatrixAt(i, o.matrix);
      o.position.set(L.px, 0.08, L.pz); o.rotation.set(0, 0, 0); o.updateMatrix();
      pools.setMatrixAt(i, o.matrix);
    });
    poles.castShadow = true;
    scene.add(poles, heads, pools);
  }

  // ---------------- overhead signs & speed limits ----------------
  {
    const signs: [number, string[]][] = [
      [0.12, ['KUALA LUMPUR', 'Petaling Jaya  ↗', 'Ipoh  180 km']],
      [0.42, ['SEREMBAN', 'Putrajaya  ↗', 'Johor Bahru  290 km']],
      [0.7, ['IPOH', 'Rawang  ↗', 'Bukit Kayu Hitam  460 km']],
    ];
    const postMat = new MeshStandardMaterial({ color: 0x9a9ea4, metalness: 0.6, roughness: 0.5 });
    for (const [f, lines] of signs) {
      const s = f * track.L, p = track.posAt(s, 0, new Vector3()), h = track.headingAt(s);
      const g = new Group();
      g.position.copy(p); g.rotation.y = h;
      for (const sx of [1, -1]) {
        const post = new Mesh(new BoxGeometry(0.4, 8, 0.4), postMat);
        post.position.set(sx * (halfW + 1.2), 4, 0); g.add(post);
      }
      const beam = new Mesh(new BoxGeometry(halfW * 2 + 3, 0.4, 0.4), postMat);
      beam.position.y = 7.8; g.add(beam);
      const t = tex(canvas(768, 320, c => {
        c.fillStyle = '#0a6b3d'; c.fillRect(0, 0, 768, 320);
        c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(10, 10, 748, 300);
        c.fillStyle = '#fff'; c.textAlign = 'left';
        c.font = 'bold 84px Arial, sans-serif'; c.fillText(lines[0], 40, 110);
        c.font = 'bold 54px Arial, sans-serif'; c.fillText(lines[1], 40, 200); c.fillText(lines[2], 40, 280);
      }));
      const board = new Mesh(new PlaneGeometry(7.2, 3), new MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }));
      board.position.set(halfW * 0.4, 7.4, 0.25);
      board.rotation.y = Math.PI; // faces oncoming (+t) traffic
      g.add(board);
      scene.add(g);
    }
    const lim = tex(canvas(256, 256, c => {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 124, 0, 7); c.fill();
      c.strokeStyle = '#d01818'; c.lineWidth = 26; c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke();
      c.fillStyle = '#111'; c.font = 'bold 96px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('110', 128, 134);
    }));
    for (const f of [0.05, 0.3, 0.55, 0.82]) {
      const s = f * track.L, p = track.posAt(s, halfW + 2.2, new Vector3()), h = track.headingAt(s);
      const g = new Group(); g.position.copy(p); g.rotation.y = h + Math.PI;
      const pole = new Mesh(new CylinderGeometry(0.05, 0.05, 2.6), postMat); pole.position.y = 1.3; g.add(pole);
      const disc = new Mesh(new CylinderGeometry(0.55, 0.55, 0.04, 24), new MeshStandardMaterial({ map: lim }));
      disc.rotation.x = Math.PI / 2; disc.position.y = 2.7; g.add(disc);
      scene.add(g);
    }
  }

  // ---------------- town: apron, shoplots, mamak, bengkel ----------------
  const colliders: Box[] = [];
  const signMats: MeshStandardMaterial[] = [];
  const windowMats: MeshStandardMaterial[] = [];
  {
    const conc = tex(canvas(256, 256, c => {
      c.fillStyle = '#6e6c68'; c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2500; i++) { const v = 90 + Math.random() * 40; c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
      c.fillStyle = 'rgba(40,40,40,.4)'; c.fillRect(0, 0, 256, 2); c.fillRect(0, 0, 2, 256);
    }), true);
    conc.repeat.set(27, 7);
    const apronMesh = new Mesh(new PlaneGeometry(apron.maxX - apron.minX, apron.maxZ - apron.minZ), apronMat);
    apronMat.map = conc;
    apronMesh.rotation.x = -Math.PI / 2;
    apronMesh.position.set((apron.minX + apron.maxX) / 2, -0.01, (apron.minZ + apron.maxZ) / 2);
    apronMesh.receiveShadow = true;
    scene.add(apronMesh);
    // parking lines
    const lineMat = new MeshBasicMaterial({ color: 0xe9e9e0 });
    for (let x = -48; x <= 48; x += 3) {
      if (x > 8 && x < 22) continue; // bengkel bay stays clear
      const l = new Mesh(new PlaneGeometry(0.12, 5), lineMat); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.02, -287); scene.add(l);
    }

    const unitW = 10, front = -292, depth = 14, x0 = -50;
    colliders.push({ minX: x0, maxX: x0 + unitW * SHOPS.length, minZ: front - depth, maxZ: front });
    const pillarMat = new MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.9 });
    const roofMat = new MeshStandardMaterial({ color: 0x8a3b26, roughness: 0.9 });
    const sideMat = new MeshStandardMaterial({ color: 0xc8c1b0, roughness: 0.95 });
    SHOPS.forEach(([title, sub, bg, wall], i) => {
      const cx = x0 + unitW * i + unitW / 2;
      const up = upperTex(wall, i);
      const upMat = new MeshStandardMaterial({ map: up, emissive: 0xffffff, emissiveMap: up, emissiveIntensity: 0.1, roughness: 0.9 });
      windowMats.push(upMat);
      const upper = new Mesh(new BoxGeometry(unitW, 3.6, depth), [sideMat, sideMat, roofMat, sideMat, upMat, sideMat]);
      upper.position.set(cx, 3.6 + 1.8, front - depth / 2);
      upper.castShadow = true; upper.receiveShadow = true;
      scene.add(upper);
      const gt = groundTex(title, i);
      const gMat = new MeshStandardMaterial({ map: gt, emissive: 0xffffff, emissiveMap: gt, emissiveIntensity: 0.35 });
      windowMats.push(gMat);
      const lower = new Mesh(new BoxGeometry(unitW, 3.6, depth - 2.6), [sideMat, sideMat, sideMat, sideMat, gMat, sideMat]);
      lower.position.set(cx, 1.8, front - 2.6 - (depth - 2.6) / 2);
      scene.add(lower);
      const col = new Mesh(new BoxGeometry(0.5, 3.6, 0.5), pillarMat);
      col.position.set(x0 + unitW * i + 0.25, 1.8, front - 0.3); col.castShadow = true; scene.add(col);
      const parapet = new Mesh(new BoxGeometry(unitW, 0.8, 0.3), pillarMat);
      parapet.position.set(cx, 7.6, front - 0.15); scene.add(parapet);
      const st = signTex(title, sub, bg);
      const sMat = new MeshStandardMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.6 });
      signMats.push(sMat);
      const sign = new Mesh(new BoxGeometry(unitW - 0.4, 1.15, 0.2), [sideMat, sideMat, sideMat, sideMat, sMat, sideMat]);
      sign.position.set(cx, 4.25, front + 0.15);
      scene.add(sign);
    });
    const endCol = new Mesh(new BoxGeometry(0.5, 3.6, 0.5), pillarMat);
    endCol.position.set(x0 + unitW * SHOPS.length - 0.25, 1.8, front - 0.3); scene.add(endCol);
    // five-foot-way ceiling
    const ceil = new Mesh(new PlaneGeometry(unitW * SHOPS.length, 2.6), new MeshStandardMaterial({ color: 0xbdb6a6, side: DoubleSide }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.58, front - 1.3); scene.add(ceil);

    // mamak tables & plastic stools
    const tableGeo = mergeGeometries([
      new CylinderGeometry(0.45, 0.45, 0.04, 16).translate(0, 0.74, 0),
      new CylinderGeometry(0.05, 0.05, 0.74, 6).translate(0, 0.37, 0),
    ])!;
    const stoolGeo = new CylinderGeometry(0.17, 0.2, 0.45, 10).translate(0, 0.225, 0);
    const tables = new InstancedMesh(tableGeo, new MeshStandardMaterial({ color: 0xd9d9d9, metalness: 0.6, roughness: 0.4 }), 8);
    const stools = new InstancedMesh(stoolGeo, new MeshStandardMaterial({ color: 0xd6262a, roughness: 0.6 }), 32);
    const o = new Object3D();
    for (let i = 0; i < 8; i++) {
      const tx = -29 + (i % 4) * 2.6, tz = -286 - Math.floor(i / 4) * 2.6;
      o.position.set(tx, 0, tz); o.updateMatrix(); tables.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + 0.4;
        o.position.set(tx + Math.cos(a) * 0.8, 0, tz + Math.sin(a) * 0.8); o.updateMatrix(); stools.setMatrixAt(i * 4 + k, o.matrix);
      }
    }
    tables.castShadow = stools.castShadow = true;
    scene.add(tables, stools);
    // big outdoor TV showing football
    const tvTex = tex(canvas(256, 144, c => {
      c.fillStyle = '#2f8f3a'; c.fillRect(0, 0, 256, 144);
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(10, 10, 236, 124); c.beginPath(); c.moveTo(128, 10); c.lineTo(128, 134); c.stroke();
      c.beginPath(); c.arc(128, 72, 18, 0, 7); c.stroke();
      c.fillStyle = '#111'; c.fillRect(4, 4, 90, 18); c.fillStyle = '#fff'; c.font = 'bold 13px Arial'; c.fillText('HRM 2 - 1 KDH', 8, 18);
    }));
    const tv = new Mesh(new PlaneGeometry(2.4, 1.35), new MeshBasicMaterial({ map: tvTex }));
    tv.position.set(-25, 2.6, -291.6); scene.add(tv);

    // bengkel tyre stacks
    const tyre = new TorusGeometry(0.3, 0.12, 8, 16).rotateX(Math.PI / 2);
    const stack = new InstancedMesh(tyre, new MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }), 30);
    for (let i = 0; i < 30; i++) {
      o.position.set((i < 15 ? 21.2 : 24.2) + (Math.floor((i % 15) / 5)) * 0.8, 0.12 + (i % 5) * 0.24, -293.2);
      o.updateMatrix(); stack.setMatrixAt(i, o.matrix);
    }
    scene.add(stack);

    // flag pole
    const fp = new Mesh(new CylinderGeometry(0.06, 0.08, 12, 8), new MeshStandardMaterial({ color: 0xdddddd, metalness: 0.8, roughness: 0.3 }));
    fp.position.set(-110, 6, -275); scene.add(fp);
  }

  const flagGeo = new PlaneGeometry(4, 2, 16, 4);
  const flag = new Mesh(flagGeo, new MeshStandardMaterial({ map: flagTex(), side: DoubleSide, roughness: 0.8 }));
  flag.position.set(-108, 10.8, -275);
  scene.add(flag);
  const flagBase = Float32Array.from(flagGeo.attributes.position.array as Float32Array);

  // town lights
  const townLights: PointLight[] = [];
  for (const x of [-25, 15, 40]) {
    const l = new PointLight(0xffc27a, 0, 30, 1.6);
    l.position.set(x, 3.2, -290);
    scene.add(l); townLights.push(l);
  }

  // bengkel zone
  const bengkel = new Vector3(15, 0, -279);
  const zoneMat = new MeshBasicMaterial({ color: 0x3cf0ff, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const zone = new Mesh(new CylinderGeometry(4.6, 4.6, 0.6, 40, 1, true), zoneMat);
  zone.position.set(bengkel.x, 0.3, bengkel.z); scene.add(zone);
  const disc = new Mesh(new PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: glowTex(), color: 0x3cf0ff, transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false }));
  disc.position.set(bengkel.x, 0.04, bengkel.z); scene.add(disc);
  const bLabel = textSprite('BENGKEL', 'Masuk & tekan E', '#3cf0ff');
  bLabel.position.set(bengkel.x, 5.2, bengkel.z); scene.add(bLabel);

  // race start marker
  const raceS = track.nearest(110, -221).s;
  const raceTrigger = track.posAt(raceS - 18, 5, new Vector3());
  {
    const p = track.posAt(raceS, 0, new Vector3()), h = track.headingAt(raceS);
    const g = new Group(); g.position.copy(p); g.rotation.y = h;
    const checker = tex(canvas(512, 96, c => {
      for (let x = 0; x < 512; x += 24) for (let y = 0; y < 96; y += 24) { c.fillStyle = ((x + y) / 24) % 2 ? '#111' : '#fff'; c.fillRect(x, y, 24, 24); }
      c.fillStyle = '#d4141c'; c.fillRect(120, 14, 272, 68);
      c.fillStyle = '#fff'; c.font = 'bold 50px Arial'; c.textAlign = 'center'; c.fillText('LUMBA JALANAN', 256, 66);
    }));
    const gm = new MeshStandardMaterial({ color: 0x222222 });
    for (const sx of [1, -1]) { const p2 = new Mesh(new BoxGeometry(0.6, 7, 0.6), gm); p2.position.set(sx * (halfW + 1.5), 3.5, 0); g.add(p2); }
    const ban = new Mesh(new BoxGeometry(halfW * 2 + 3.6, 1.4, 0.2), [gm, gm, gm, gm, new MeshBasicMaterial({ map: checker }), new MeshBasicMaterial({ map: checker })]);
    ban.position.y = 6.6; g.add(ban);
    // start line paint
    const line = new Mesh(new PlaneGeometry(halfW * 2, 1.2).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: checker, polygonOffset: true, polygonOffsetFactor: -2 }));
    line.position.y = 0.035; g.add(line);
    scene.add(g);
    const beam = new Mesh(new CylinderGeometry(2.5, 2.5, 60, 24, 1, true), new MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
    beam.position.set(raceTrigger.x, 30, raceTrigger.z); scene.add(beam);
    const rl = textSprite('LUMBA', 'Tekan R di sini', '#ff3b5c');
    rl.position.set(raceTrigger.x, 6, raceTrigger.z); scene.add(rl);
  }

  // ---------------- oil palms ----------------
  {
    const trunk = new CylinderGeometry(0.28, 0.4, 5, 7).translate(0, 2.5, 0);
    const fronds: BufferGeometry[] = [];
    for (let k = 0; k < 14; k++) {
      const f = new PlaneGeometry(0.9, 4.2, 1, 4);
      const a = f.attributes.position as BufferAttribute;
      for (let v = 0; v < a.count; v++) {
        const y = a.getY(v) + 2.1; // 0..4.2 along frond
        a.setXYZ(v, a.getX(v) * (1 - y / 5), 0, y);
        a.setY(v, -0.07 * y * y + 0.6 * y * (k % 2 ? 0.6 : 1));
      }
      f.rotateY(k * Math.PI * 2 / 14 + (k % 2) * 0.2);
      f.translate(0, 5, 0);
      fronds.push(f);
    }
    const crown = mergeGeometries(fronds)!;
    crown.computeVertexNormals();
    const spots: [number, number, number][] = [];
    const inner = track.pts;
    for (let x = -420; x <= 430; x += 11) for (let z = -215; z <= 235; z += 11) {
      const jx = x + (Math.random() - 0.5) * 2, jz = z + (Math.random() - 0.5) * 2;
      if (!pointInPoly(jx, jz, inner)) continue;
      if (Math.abs(track.nearest(jx, jz).d) < 18) continue;
      spots.push([jx, jz, 0.8 + Math.random() * 0.5]);
    }
    for (let i = 0; i < 500; i++) {
      const a = Math.random() * Math.PI * 2, r = 480 + Math.random() * 500;
      const x = Math.cos(a) * r * 1.1, z = Math.sin(a) * r * 0.8;
      if (z < -150 && Math.abs(x) < 220) continue;
      if (Math.abs(track.nearest(x, z).d) < 20) continue;
      spots.push([x, z, 0.9 + Math.random() * 0.6]);
    }
    const tm = new InstancedMesh(trunk, new MeshStandardMaterial({ color: 0x4a3b2a, roughness: 1 }), spots.length);
    const cm = new InstancedMesh(crown, new MeshStandardMaterial({ color: 0x3f6b24, roughness: 0.9, side: DoubleSide }), spots.length);
    const o = new Object3D();
    spots.forEach(([x, z, s], i) => {
      o.position.set(x, 0, z); o.rotation.set(0, Math.random() * 6.28, 0); o.scale.setScalar(s); o.updateMatrix();
      tm.setMatrixAt(i, o.matrix); cm.setMatrixAt(i, o.matrix);
    });
    scene.add(tm, cm);
  }

  // ---------------- distant hills ----------------
  {
    const hillMat = new MeshStandardMaterial({ color: 0x1f3a1c, roughness: 1, flatShading: true });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.1;
      if (Math.sin(a) > 0.55) continue; // keep the skyline side open
      const r = 1300 + Math.random() * 300;
      const h = new Mesh(new DodecahedronGeometry(1, 1), hillMat);
      h.scale.set(160 + Math.random() * 160, 90 + Math.random() * 120, 160 + Math.random() * 120);
      h.position.set(Math.cos(a) * r, -20, Math.sin(a) * r);
      scene.add(h);
    }
  }

  // ---------------- KL skyline ----------------
  const skyWinMats: MeshStandardMaterial[] = [];
  {
    const winTex = (seed: number) => tex(canvas(64, 256, c => {
      c.fillStyle = '#10131c'; c.fillRect(0, 0, 64, 256);
      for (let y = 4; y < 256; y += 8) for (let x = 3; x < 64; x += 7) {
        const r = Math.abs(Math.sin(x * 12.9 + y * 78.2 + seed * 3.1) * 43758.5);
        if (r - Math.floor(r) < 0.38) { c.fillStyle = (r * 10 % 1) < 0.5 ? '#ffd58a' : '#cfe6ff'; c.fillRect(x, y, 4, 4); }
      }
    }), true);
    const textures = [0, 1, 2, 3].map(winTex);
    const tm = textures.map(t => new MeshStandardMaterial({ color: 0x1a2030, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.4, fog: false }));
    skyWinMats.push(...tm);
    for (let i = 0; i < 70; i++) {
      const x = -700 + Math.random() * 1400, z = 950 + Math.random() * 450;
      if (Math.abs(x - 120) < 90 && z < 1250) continue;
      const w = 25 + Math.random() * 40, h = 50 + Math.random() * (Math.abs(x) < 400 ? 200 : 90);
      const m = tm[i % 4];
      const b = new Mesh(new BoxGeometry(w, h, w), m);
      b.position.set(x, h / 2, z); scene.add(b);
    }
    // twin towers
    const towerMat = new MeshStandardMaterial({ color: 0x8a93a3, metalness: 0.7, roughness: 0.35, emissive: 0x6d7b99, emissiveIntensity: 0.15, fog: false });
    skyWinMats.push(towerMat);
    for (const ox of [-28, 28]) {
      const g = new Group();
      let y = 0, r = 22;
      for (const h of [170, 60, 40, 28, 20, 14]) {
        const c = new Mesh(new CylinderGeometry(r * 0.94, r, h, 16), towerMat);
        c.position.y = y + h / 2; g.add(c); y += h; r *= 0.82;
      }
      const sp = new Mesh(new ConeGeometry(2.2, 75, 8), towerMat); sp.position.y = y + 37; g.add(sp);
      g.position.set(120 + ox, 0, 1180); scene.add(g);
    }
    const bridge = new Mesh(new BoxGeometry(40, 6, 8), towerMat); bridge.position.set(120, 175, 1180); scene.add(bridge);
    // tower with pod
    const tw = new Group();
    const shaft = new Mesh(new CylinderGeometry(8, 12, 280, 12), towerMat); shaft.position.y = 140; tw.add(shaft);
    const pod = new Mesh(new SphereGeometry(24, 20, 12), towerMat); pod.scale.y = 0.65; pod.position.y = 285; tw.add(pod);
    const ant = new Mesh(new CylinderGeometry(1, 2, 90, 6), towerMat); ant.position.y = 345; tw.add(ant);
    tw.position.set(-320, 40, 1060); scene.add(tw);
    const hillTop = new Mesh(new DodecahedronGeometry(1, 1), new MeshStandardMaterial({ color: 0x1c2a1e, flatShading: true, fog: false }));
    hillTop.scale.set(130, 60, 100); hillTop.position.set(-320, 0, 1060); scene.add(hillTop);
  }

  // ---------------- day / night ----------------
  const C = (h: number) => new Color(h);
  const sunset = { top: C(0x2c4aa8), hor: C(0xff9550), gnd: C(0x3a2a24), sun: C(0xffb060), hs: C(0xffc79a), hg: C(0x3a2a1a), dir: C(0xffa860), fog: C(0xe58a5a) };
  const night = { top: C(0x03060f), hor: C(0x1e2340), gnd: C(0x07070a), sun: C(0x000000), hs: C(0x27365e), hg: C(0x0a0a10), dir: C(0x8fa8ff), fog: C(0x141a2c) };
  const tmp = new Color();
  const lerp = (a: Color, b: Color, k: number) => tmp.copy(a).lerp(b, k);
  let night_k = 0;

  const world: World = {
    track, halfW, colliders, apron, bengkel, raceS, raceTrigger,
    spawn: { x: bengkel.x - 20, z: -262, h: 0 },
    sun,
    skyMat,
    apronMat,
    railAt,
    setNight(k: number) {
      night_k = k;
      const u = skyMat.uniforms;
      (u.uTop.value as Color).copy(lerp(sunset.top, night.top, k));
      (u.uHorizon.value as Color).copy(lerp(sunset.hor, night.hor, k));
      (u.uGround.value as Color).copy(lerp(sunset.gnd, night.gnd, k));
      (u.uSunCol.value as Color).copy(lerp(sunset.sun, night.sun, Math.min(1, k * 1.4)));
      u.uStars.value = Math.max(0, k * 1.3 - 0.3);
      hemi.color.copy(lerp(sunset.hs, night.hs, k));
      hemi.groundColor.copy(lerp(sunset.hg, night.hg, k));
      hemi.intensity = 1.1 - k * 0.7;
      sun.color.copy(lerp(sunset.dir, night.dir, k));
      sun.intensity = 2.4 * (1 - k) + 0.35 * k;
      (scene.fog as Fog).color.copy(lerp(sunset.fog, night.fog, k));
      scene.environmentIntensity = 0.9 - k * 0.65;
      lampHeadMat.emissiveIntensity = 0.6 + k * 3;
      poolMat.opacity = 0.05 + k * 0.95;
      for (const m of signMats) m.emissiveIntensity = 0.35 + k * 1.1;
      for (const m of windowMats) m.emissiveIntensity = 0.08 + k * 0.6;
      for (const m of skyWinMats) m.emissiveIntensity = 0.25 + k * 1.4;
      for (const l of townLights) l.intensity = k * 60;
    },
    update(_dt: number, time: number, cam: Vector3) {
      sky.position.copy(cam);
      const pulse = 0.3 + Math.sin(time * 3) * 0.12;
      zoneMat.opacity = pulse;
      // flag wave
      const a = flagGeo.attributes.position as BufferAttribute;
      for (let v = 0; v < a.count; v++) {
        const x = flagBase[v * 3] + 2;
        a.setZ(v, Math.sin(x * 1.6 - time * 5) * 0.18 * (x / 4));
      }
      a.needsUpdate = true;
      flagGeo.computeVertexNormals();
      void night_k;
    },
  };
  return world;
}
