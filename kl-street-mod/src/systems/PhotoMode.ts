import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Group, LineBasicMaterial,
  LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, RectAreaLight, Scene, SphereGeometry, Texture, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { World } from '../world/MapBuilder';
import type { CarModel } from '../vehicle/CarModel';
import { canvas, tex } from '../world/Textures';

// Photo mode: four "automotive render" sets you can drop the player's car into.
export type Preset = 'studio' | 'wet' | 'rolling' | 'stance';
export const PRESETS: [Preset, string][] = [
  ['studio', 'Studio'], ['wet', 'Malam Basah KL'], ['rolling', 'Rolling Shot'], ['stance', 'Stance Parking'],
];

const STUDIO = new Vector3(0, 0, 5200);
const PARK = new Vector3(5200, 0, 0);

function envFrom(pmrem: PMREMGenerator, bg: number, panels: { pos: [number, number, number]; size: [number, number, number]; color: number; k: number }[]): Texture {
  const sc = new Scene();
  sc.add(new Mesh(new SphereGeometry(30, 32, 16), new MeshBasicMaterial({ color: bg, side: BackSide })));
  for (const p of panels) {
    const m = new Mesh(new BoxGeometry(...p.size), new MeshBasicMaterial({ color: new Color(p.color).multiplyScalar(p.k) }));
    m.position.set(...p.pos);
    sc.add(m);
  }
  return pmrem.fromScene(sc, 0.02).texture;
}

function wetFloor(geo: BufferGeometry, w: number, h: number): Reflector {
  const r = new Reflector(geo, { textureWidth: Math.round(w), textureHeight: Math.round(h), color: 0x8a8a8a, clipBias: 0.003 });
  r.rotation.x = -Math.PI / 2;
  return r;
}

export class PhotoMode {
  preset: Preset | null = null;
  env: Texture | null = null;
  envIntensity = 1;
  nightK = 0;
  bloom = 0.55;
  blurPass: ShaderPass;
  private orbit: OrbitControls | null = null;
  private studio = new Group();
  private park = new Group();
  private wet = new Group();
  private rain: LineSegments;
  private envStudio: Texture;
  private envPark: Texture;
  private envWet: Texture;
  private rollS = 0;
  private apronSaved = { opacity: 1, roughness: 0.9, transparent: false, color: new Color() };
  private tmp = new Vector3();
  private tmp2 = new Vector3();

  constructor(scene: Scene, renderer: WebGLRenderer, pmrem: PMREMGenerator, private world: World,
    private camera: PerspectiveCamera, private canvasEl: HTMLCanvasElement) {
    RectAreaLightUniformsLib.init();
    const rw = renderer.domElement.width * 0.5, rh = renderer.domElement.height * 0.5;

    // ---- studio: grey cyclorama, polished concrete floor, two big square ceiling lightboxes
    {
      const g = this.studio;
      const wallTex = tex(canvas(64, 256, c => {
        const gr = c.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, '#1e1f22'); gr.addColorStop(0.5, '#55575c'); gr.addColorStop(0.85, '#3e4044'); gr.addColorStop(1, '#2e2f33');
        c.fillStyle = gr; c.fillRect(0, 0, 64, 256);
      }));
      const wall = new Mesh(new CylinderGeometry(20, 20, 12, 64, 1, true), new MeshBasicMaterial({ map: wallTex, side: BackSide }));
      wall.position.y = 6;
      g.add(wall);
      const ceil = new Mesh(new CircleGeometry(20, 48).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: 0x141518 }));
      ceil.position.y = 7.5;
      g.add(ceil);
      const refl = wetFloor(new PlaneGeometry(40, 40), rw, rh);
      refl.position.y = -0.02;
      g.add(refl);
      const conc = tex(canvas(512, 512, c => {
        c.fillStyle = '#3a3b3e'; c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 7000; i++) { const v = 45 + Math.random() * 30; c.fillStyle = `rgba(${v},${v},${v + 2},.6)`; c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
        for (let i = 0; i < 16; i++) {
          const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 80;
          const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(25,25,27,.35)'); gr.addColorStop(1, 'rgba(25,25,27,0)');
          c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }), true);
      conc.repeat.set(5, 5);
      const floor = new Mesh(new CircleGeometry(20, 64).rotateX(-Math.PI / 2),
        new MeshPhysicalMaterial({ map: conc, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, transparent: true, opacity: 0.78 }));
      floor.receiveShadow = true;
      g.add(floor);
      const boxMat = new MeshBasicMaterial({ color: new Color(0xffffff).multiplyScalar(1.6) });
      for (const [x, z] of [[-2.6, -1.2], [3.2, 2.2]]) {
        const box = new Mesh(new PlaneGeometry(4.6, 4.6).rotateX(Math.PI / 2), boxMat);
        box.position.set(x, 7.45, z);
        g.add(box);
        const l = new RectAreaLight(0xffffff, 5, 4.6, 4.6);
        l.position.set(x, 7.4, z);
        l.lookAt(x, 0, z);
        g.add(l);
      }
      const fill = new RectAreaLight(0xffffff, 2.2, 5, 3);
      fill.position.set(-7, 2.4, 7.5);
      fill.lookAt(0, 0.7, 0);
      g.add(fill);
      const rim = new RectAreaLight(0xdfe6ff, 2.5, 8, 2.5);
      rim.position.set(4, 2.2, -8);
      rim.lookAt(0, 0.8, 0);
      g.add(rim);
      g.position.copy(STUDIO);
      g.visible = false;
      scene.add(g);
      this.envStudio = envFrom(pmrem, 0x2a2b2f, [
        { pos: [-4, 12, -2], size: [7, 0.2, 7], color: 0xffffff, k: 2.2 },
        { pos: [5, 12, 3], size: [7, 0.2, 7], color: 0xffffff, k: 2.2 },
        { pos: [-16, 3, 16], size: [8, 5, 8], color: 0xffffff, k: 0.8 },
        { pos: [0, -3, 0], size: [40, 0.1, 40], color: 0x3a3b3e, k: 1 },
      ]);
    }

    // ---- underground car park: concrete, pillars, fluorescent strips
    {
      const g = this.park;
      const conc = tex(canvas(512, 512, c => {
        c.fillStyle = '#6d6c68'; c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 9000; i++) { const v = 90 + Math.random() * 40; c.fillStyle = `rgba(${v},${v},${v - 4},.5)`; c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
        for (let i = 0; i < 12; i++) {
          const x = Math.random() * 512, y = Math.random() * 512, r = 20 + Math.random() * 60;
          const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(40,40,38,.35)'); gr.addColorStop(1, 'rgba(40,40,38,0)');
          c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }), true);
      conc.repeat.set(6, 6);
      const W = 34, D = 30, H = 3.2;
      const lines = tex(canvas(1024, 1024, c => {
        c.clearRect(0, 0, 1024, 1024);
        c.strokeStyle = 'rgba(235,235,225,.85)'; c.lineWidth = 6;
        // bays: 2.6 m wide, 5 m deep, along both walls
        const sx = 1024 / W, sz = 1024 / D;
        for (const zr of [[1.5, 6.5], [D - 6.5, D - 1.5]]) for (let x = 2; x <= W - 2; x += 2.6) {
          c.beginPath(); c.moveTo(x * sx, zr[0] * sz); c.lineTo(x * sx, zr[1] * sz); c.stroke();
        }
        c.fillStyle = 'rgba(235,235,225,.7)'; c.font = 'bold 60px Chakra Petch'; c.textAlign = 'center';
        c.save(); c.translate(W / 2 * sx, D / 2 * sz); c.rotate(Math.PI / 2); c.fillText('⟶  KELUAR', 0, 20); c.restore();
      }));
      const floorMat = new MeshStandardMaterial({ map: conc, roughness: 0.55, transparent: true, opacity: 0.88 });
      const refl = wetFloor(new PlaneGeometry(W, D), rw, rh);
      refl.position.y = -0.02;
      g.add(refl);
      const floor = new Mesh(new PlaneGeometry(W, D).rotateX(-Math.PI / 2), floorMat);
      floor.receiveShadow = true;
      g.add(floor);
      const paint = new Mesh(new PlaneGeometry(W, D).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: lines, transparent: true, depthWrite: false, color: 0x9a9a96 }));
      paint.position.y = 0.004;
      g.add(paint);
      const wallMat = new MeshStandardMaterial({ map: conc, color: 0x8a8984, roughness: 0.9, side: BackSide });
      const room = new Mesh(new BoxGeometry(W, H, D), wallMat);
      room.position.y = H / 2;
      g.add(room);
      // painted level sign and wall stripe
      const sign = tex(canvas(512, 256, c => {
        c.fillStyle = '#1d4fa8'; c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#fff'; c.font = 'bold 150px Chakra Petch'; c.textAlign = 'center'; c.fillText('B2', 256, 175);
      }));
      const signM = new Mesh(new PlaneGeometry(2, 1), new MeshBasicMaterial({ map: sign }));
      signM.position.set(0, 1.9, -D / 2 + 0.02);
      g.add(signM);
      const stripe = new Mesh(new PlaneGeometry(W, 0.35), new MeshStandardMaterial({ color: 0x1d4fa8, roughness: 0.7 }));
      stripe.position.set(0, 0.9, -D / 2 + 0.015);
      g.add(stripe);
      const hazard = tex(canvas(128, 32, c => {
        c.fillStyle = '#f2c200'; c.fillRect(0, 0, 128, 32);
        c.fillStyle = '#111'; for (let x = -32; x < 160; x += 32) { c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 16, 32); c.lineTo(x + 32, 0); c.lineTo(x + 16, 0); c.fill(); }
      }), true);
      hazard.repeat.set(4, 1);
      const pillarMat = new MeshStandardMaterial({ map: conc, color: 0x9a9993, roughness: 0.85 });
      const bandMat = new MeshStandardMaterial({ map: hazard, roughness: 0.7 });
      for (const x of [-10.4, 0, 10.4]) for (const z of [-7.5, 7.5]) {
        const p = new Mesh(new BoxGeometry(0.7, H, 0.7), pillarMat);
        p.position.set(x, H / 2, z); p.castShadow = true;
        g.add(p);
        const b = new Mesh(new BoxGeometry(0.72, 0.6, 0.72), bandMat);
        b.position.set(x, 0.3, z);
        g.add(b);
      }
      const tubeMat = new MeshBasicMaterial({ color: new Color(0xe4f1ff).multiplyScalar(2.4) });
      for (const x of [-11, -5.5, 0, 5.5, 11]) for (const z of [-4, 4]) {
        const t = new Mesh(new BoxGeometry(0.1, 0.05, 2.4), tubeMat);
        t.position.set(x, H - 0.05, z);
        g.add(t);
      }
      for (const x of [-5.5, 0, 5.5]) for (const z of [-4, 4]) {
        const l = new RectAreaLight(0xe4f1ff, 6, 0.3, 2.4);
        l.position.set(x, H - 0.08, z);
        l.lookAt(x, 0, z);
        g.add(l);
      }
      g.position.copy(PARK);
      g.visible = false;
      scene.add(g);
      this.envPark = envFrom(pmrem, 0x1a1b1c, [
        { pos: [-6, 3, -4], size: [0.3, 0.1, 3], color: 0xe4f1ff, k: 8 }, { pos: [0, 3, -4], size: [0.3, 0.1, 3], color: 0xe4f1ff, k: 8 },
        { pos: [6, 3, -4], size: [0.3, 0.1, 3], color: 0xe4f1ff, k: 8 }, { pos: [-6, 3, 4], size: [0.3, 0.1, 3], color: 0xe4f1ff, k: 8 },
        { pos: [0, 3, 4], size: [0.3, 0.1, 3], color: 0xe4f1ff, k: 8 }, { pos: [6, 3, 4], size: [0.3, 0.1, 3], color: 0xe4f1ff, k: 8 },
        { pos: [0, -2, 0], size: [40, 0.1, 40], color: 0x3a3a38, k: 1 },
      ]);
    }

    // ---- wet night street: mirror under a see-through apron, plus drizzle
    {
      const a = world.apron;
      const w = a.maxX - a.minX, d = a.maxZ - a.minZ;
      const refl = wetFloor(new PlaneGeometry(w, d), rw, rh);
      refl.position.set((a.minX + a.maxX) / 2, -0.035, (a.minZ + a.maxZ) / 2);
      this.wet.add(refl);
      // warm sodium street light overhead and a pink/cyan neon from the shop side
      const lamp = new RectAreaLight(0xffb15a, 45, 2.5, 1.2);
      lamp.position.set(-17, 6, -266); lamp.lookAt(-14, 0, -270);
      const neon = new RectAreaLight(0xff3d9a, 40, 3, 0.6);
      neon.position.set(-10, 2.6, -276); neon.lookAt(-14, 0.6, -270);
      const cyan = new RectAreaLight(0x38e0ff, 14, 3, 0.6);
      cyan.position.set(-20, 2.2, -275); cyan.lookAt(-14, 0.6, -270);
      this.wet.add(lamp, neon, cyan);
      this.wet.visible = false;
      scene.add(this.wet);
      this.envWet = envFrom(pmrem, 0x04050a, [
        { pos: [-4, 12, 4], size: [4, 0.2, 2], color: 0xffb15a, k: 5 },
        { pos: [6, 3, -12], size: [8, 1.2, 0.2], color: 0xff3d9a, k: 3 },
        { pos: [-8, 2.5, -12], size: [6, 1, 0.2], color: 0x38e0ff, k: 2.5 },
        { pos: [14, 4, 4], size: [0.2, 3, 10], color: 0xffd08a, k: 1.5 },
        { pos: [0, -3, 0], size: [40, 0.1, 40], color: 0x20232a, k: 1 },
      ]);
    }
    const N = 1600, pos = new Float32Array(N * 6);
    const rg = new BufferGeometry();
    rg.setAttribute('position', new BufferAttribute(pos, 3));
    this.rain = new LineSegments(rg, new LineBasicMaterial({ color: 0xb8c4d8, transparent: true, opacity: 0.28, depthWrite: false }));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    scene.add(this.rain);

    // ---- motion blur for the rolling shot (car stays sharp)
    this.blurPass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uC: { value: new Vector2(0.5, 0.5) }, uR: { value: new Vector2(0.2, 0.2) }, uDir: { value: new Vector2(1, 0) }, uAmt: { value: 0.03 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uC, uR, uDir; uniform float uAmt; varying vec2 vUv;
        void main(){
          float m = smoothstep(0.75, 1.35, length((vUv - uC) / uR));
          vec4 acc = vec4(0.0);
          for (int i = 0; i < 16; i++) {
            float t = (float(i) / 15.0 - 0.5) * uAmt * m;
            acc += texture2D(tDiffuse, vUv + uDir * t);
          }
          gl_FragColor = acc / 16.0;
        }`,
    });
    this.blurPass.enabled = false;
  }

  enter(p: Preset, car: CarModel, from: { x: number; z: number; h: number }): void {
    this.leaveSet();
    this.preset = p;
    this.env = null;
    this.envIntensity = 1;
    this.blurPass.enabled = false;
    this.bloom = p === 'wet' ? 0.4 : 0.22;
    const r = car.root;
    if (p === 'studio') {
      this.studio.visible = true;
      this.env = this.envStudio; this.envIntensity = 1; this.nightK = 1;
      r.position.copy(STUDIO); r.rotation.y = -0.35;
      this.orbitAround(r.position, 0.62, new Vector3(-6.6, 1.3, 3.9), 32, 4.5, 13);
    } else if (p === 'stance') {
      this.park.visible = true;
      this.env = this.envPark; this.envIntensity = 0.9; this.nightK = 1;
      r.position.copy(PARK).add(new Vector3(0.4, 0, 1.5)); r.rotation.y = -0.35;
      this.orbitAround(r.position, 0.55, new Vector3(-3.6, 0.75, 4.6), 34, 3.2, 9);
    } else if (p === 'wet') {
      this.wet.visible = true; this.rain.visible = true;
      this.nightK = 1;
      this.env = this.envWet; this.envIntensity = 1;
      const m = this.world.apronMat;
      this.apronSaved = { opacity: m.opacity, roughness: m.roughness, transparent: m.transparent, color: m.color.clone() };
      m.transparent = true; m.opacity = 0.62; m.roughness = 0.22; m.color.setScalar(0.55); m.needsUpdate = true;
      r.position.set(-14, 0, -270); r.rotation.y = 0.75;
      this.orbitAround(r.position, 0.6, new Vector3(4.6, 0.45, 3.4), 40, 3.5, 14);
    } else {
      this.nightK = 0;
      this.blurPass.enabled = true;
      // start on the nearest stretch of highway to where the player was
      this.rollS = this.world.track.nearest(from.x, from.z).s;
    }
    car.pose(0, 0, 0, 0, 0);
  }

  private orbitAround(target: Vector3, y: number, off: Vector3, fov: number, min: number, max: number): void {
    this.orbit?.dispose();
    const o = new OrbitControls(this.camera, this.canvasEl);
    o.target.set(target.x, y, target.z);
    this.camera.position.copy(target).add(off);
    this.camera.fov = fov; this.camera.updateProjectionMatrix();
    o.enableDamping = true; o.enablePan = false;
    o.minDistance = min; o.maxDistance = max;
    o.maxPolarAngle = Math.PI * 0.495;
    this.orbit = o;
  }

  private leaveSet(): void {
    this.studio.visible = this.park.visible = this.wet.visible = this.rain.visible = false;
    if (this.preset === 'wet') {
      const m = this.world.apronMat, s = this.apronSaved;
      m.transparent = s.transparent; m.opacity = s.opacity; m.roughness = s.roughness; m.color.copy(s.color); m.needsUpdate = true;
    }
    this.orbit?.dispose(); this.orbit = null;
  }

  exit(): void {
    this.leaveSet();
    this.preset = null;
    this.env = null;
    this.blurPass.enabled = false;
    this.camera.fov = 62; this.camera.updateProjectionMatrix();
  }

  // studio sets are lit by their own lights, not the world's sun
  afterNight(): void {
    if (this.preset === 'studio' || this.preset === 'stance') this.world.sun.intensity = 0;
  }

  update(dt: number, clock: number, car: CarModel): void {
    if (!this.preset) return;
    if (this.preset === 'rolling') {
      const tr = this.world.track, v = 26;
      this.rollS = tr.wrap(this.rollS + v * dt);
      const p = tr.posAt(this.rollS, 1.75, this.tmp), h = tr.headingAt(this.rollS);
      car.root.position.copy(p);
      car.root.rotation.y = h;
      car.pose(0, clock * v / car.spec.rw, 0, -0.004, Math.sin(clock * 9) * 0.004);
      // tracking car: one lane over to the right, a little ahead, low
      const c = tr.posAt(tr.wrap(this.rollS + 1.2), 1.75 - 4.4, this.tmp2);
      this.camera.position.set(c.x, 0.85, c.z);
      this.camera.lookAt(p.x, 0.62, p.z);
      if (this.camera.fov !== 40) { this.camera.fov = 40; this.camera.updateProjectionMatrix(); }
      // blur along the screen direction of travel, keep an ellipse round the car sharp
      const a = p.clone().setY(0.6).project(this.camera);
      const fwd = p.clone().add(new Vector3(Math.sin(h), 0, Math.cos(h)).multiplyScalar(4)).setY(0.6).project(this.camera);
      const u = this.blurPass.uniforms;
      (u.uC.value as Vector2).set(a.x * 0.5 + 0.5, a.y * 0.5 + 0.5);
      const dir = new Vector2(fwd.x - a.x, (fwd.y - a.y) * this.camera.aspect).normalize();
      (u.uDir.value as Vector2).set(dir.x, dir.y / this.camera.aspect);
      const sw = car.spec.L * 0.62 / (2 * Math.tan(this.camera.fov * Math.PI / 360) * this.camera.position.distanceTo(p) * this.camera.aspect);
      (u.uR.value as Vector2).set(Math.max(0.15, sw), Math.max(0.15, sw * this.camera.aspect * 0.55));
      u.uAmt.value = 0.06;
    } else {
      car.pose(0, 0, 0, 0, 0);
      this.orbit?.update();
    }
    if (this.rain.visible) {
      const pos = this.rain.geometry.getAttribute('position') as BufferAttribute;
      const arr = pos.array as Float32Array, cp = this.camera.position;
      for (let i = 0; i < arr.length; i += 6) {
        let y = arr[i + 1] - dt * 14;
        if (y < 0 || Math.abs(arr[i] - cp.x) > 14 || Math.abs(arr[i + 2] - cp.z) > 14) {
          arr[i] = cp.x + (Math.random() - 0.5) * 26; arr[i + 2] = cp.z + (Math.random() - 0.5) * 26;
          y = Math.random() * 9;
        }
        arr[i + 1] = y;
        arr[i + 3] = arr[i] + 0.02; arr[i + 4] = y + 0.35; arr[i + 5] = arr[i + 2];
      }
      pos.needsUpdate = true;
    }
  }
}
