import {
  AdditiveBlending, BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight,
  Raycaster, Sprite, SpriteMaterial, Vector2,
} from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { RANGE } from '../../world/Camp';
import { glowTex } from '../../world/Textures';
import { SKINS } from '../../player/Soldier';

// Marksmanship on paper targets: 5 rounds each at 25, 50 and 100 metres.
const LANE_X = RANGE.x - 2.5;
const ROUNDS = 5;
const STAGE_TIME = 30;

export class RangeAct implements Activity {
  readonly id = 'menembak' as const;
  readonly name = 'Latihan menembak';
  ownsCamera = true;
  private stage = 0;
  private left = ROUNDS;
  private stageT = 0;
  private brief = 2.5;
  private points: number[] = [];
  private stagePts: number[][] = [[], [], []];
  private holes: Mesh[] = [];
  private yaw = 0; private pitch = 0;
  private aimX = 0; private aimY = 0;
  private recoil = 0;
  private breath = 100;
  private t = 0;
  private ads = false;
  private fireReq = false;
  private hudEl!: HTMLElement;
  private spot!: HTMLCanvasElement;
  private gun = new Group();
  private flash: Sprite;
  private flashLight = new PointLight(0xffc070, 0, 8, 2);
  private ray = new Raycaster();
  private done = 0;
  private sway = 1;

  constructor(private c: Ctx) {
    const m = new MeshStandardMaterial({ color: 0x1c1e1d, roughness: 0.45, metalness: 0.5 });
    const hg = new Mesh(new BoxGeometry(0.06, 0.07, 0.42), m); hg.position.z = -0.25; this.gun.add(hg);
    const rec = new Mesh(new BoxGeometry(0.07, 0.1, 0.3), m); rec.position.z = 0.08; this.gun.add(rec);
    const brl = new Mesh(new CylinderGeometry(0.012, 0.012, 0.4, 8), m); brl.rotation.x = Math.PI / 2; brl.position.z = -0.62; this.gun.add(brl);
    const fs = new Mesh(new BoxGeometry(0.008, 0.06, 0.01), m); fs.position.set(0, 0.06, -0.62); this.gun.add(fs);
    const rs = new Mesh(new BoxGeometry(0.05, 0.05, 0.02), m); rs.position.set(0, 0.07, 0.16); this.gun.add(rs);
    const mag = new Mesh(new BoxGeometry(0.04, 0.16, 0.07), m); mag.position.set(0, -0.12, 0.0); mag.rotation.x = -0.2; this.gun.add(mag);
    const grip = new Mesh(new BoxGeometry(0.04, 0.12, 0.05), m); grip.position.set(0, -0.09, 0.2); grip.rotation.x = 0.3; this.gun.add(grip);
    const skin = new MeshStandardMaterial({ color: SKINS[c.save.skin] ?? SKINS[1], roughness: 0.7 });
    const hand = new Mesh(new BoxGeometry(0.07, 0.06, 0.12), skin); hand.position.set(-0.02, -0.05, -0.3); this.gun.add(hand);
    const sleeve = new Mesh(new CylinderGeometry(0.05, 0.06, 0.3, 10), new MeshStandardMaterial({ color: 0x4f5a35, roughness: 1 }));
    sleeve.rotation.x = Math.PI / 2.4; sleeve.position.set(-0.08, -0.14, -0.2); this.gun.add(sleeve);
    this.flash = new Sprite(new SpriteMaterial({ map: glowTex(), color: 0xffc070, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    this.flash.scale.setScalar(0.35); this.flash.position.set(0, 0, -0.86); this.gun.add(this.flash);
    this.flashLight.position.set(0, 0, -0.9); this.gun.add(this.flashLight);
  }

  begin(): void {
    const c = this.c;
    c.player.root.visible = false;
    c.camera.add(this.gun);
    if (!c.camera.parent) c.scene.add(c.camera);
    this.gun.position.set(0.16, -0.17, -0.25);
    this.sway = (c.save.owned.includes('cermin') ? 0.65 : 1) * (c.save.energy < 25 ? 1.6 : 1);
    this.showStage();
    this.hudEl = el(`<div class="act-range">
      <div class="row"><div class="pill"><small>Jarak</small><b id="rgD">25 m</b></div><div class="pill"><small>Peluru</small><b id="rgA">5</b></div><div class="pill"><small>Markah</small><b id="rgS">0</b></div><div class="pill"><small>Masa</small><b id="rgT">30</b></div></div>
      <div class="bar-l"><small>Nafas</small><div class="bar"><i id="rgB"></i></div></div>
      <p class="hint" id="rgH"></p>
      <canvas id="rgSpot" width="220" height="220"></canvas>
      <div class="xhair"></div><div class="scope"></div>
    </div>`);
    c.hud.appendChild(this.hudEl);
    this.spot = this.hudEl.querySelector('#rgSpot') as HTMLCanvasElement;
    (this.hudEl.querySelector('#rgH') as HTMLElement).innerHTML = c.input.touch
      ? 'Seret untuk bidik · tahan <b>BIDIK</b> (tahan nafas) · tekan <b>TEMBAK</b>'
      : 'Gerak tetikus untuk bidik · tahan <b>Shift</b> = bidik & tahan nafas · <b>klik</b> = tembak';
    c.input.onFire = () => { this.fireReq = true; };
    if (c.input.touch) {
      const b = document.createElement('button'); b.textContent = 'BIDIK'; c.input.hold(b, 'run'); c.pad.appendChild(b);
      padBtn(c, 'TEMBAK', () => { this.fireReq = true; }, 'hot');
    }
    this.drawSpot();
    c.sfx.say('Muat lima butir. Sedia.');
    c.toast('Sasaran kertas sahaja. Ikut arahan pegawai lapang sasar.');
  }

  private showStage(): void {
    const dist = RANGE.dists[this.stage];
    for (const t of this.c.camp.targets) t.mesh.visible = t.dist === dist;
  }

  private pos(): void {
    const cam = this.c.camera;
    cam.position.set(LANE_X, 1.45, RANGE.line + 0.6);
    cam.rotation.set(0, 0, 0, 'YXZ');
    // sway: slow figure-eight that grows when out of breath
    const holding = this.ads && this.breath > 0;
    const amp = 0.004 * this.sway * (holding ? 0.28 : this.breath <= 0 ? 1.9 : 1) * (this.ads ? 1 : 1.4);
    const sx = Math.sin(this.t * 0.9) * amp + Math.sin(this.t * 2.3) * amp * 0.35;
    const sy = Math.sin(this.t * 1.7) * amp * 0.7 + Math.cos(this.t * 0.6) * amp * 0.4;
    cam.rotation.y = this.yaw + sx;
    cam.rotation.x = this.pitch + sy + this.recoil;
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    this.t += dt;
    // aim
    if (inp.touch) { this.aimX = clamp(this.aimX + inp.dragX * 0.0012, -1, 1); this.aimY = clamp(this.aimY - inp.dragY * 0.0012, -1, 1); }
    else { this.aimX = inp.px; this.aimY = inp.py; }
    const dist = RANGE.dists[this.stage];
    this.yaw = -this.aimX * 0.12;
    this.pitch = -Math.atan2(1.45 - 1.35, dist + 0.6) + this.aimY * 0.07;
    this.ads = inp.run();
    this.breath = clamp(this.breath + (this.ads && this.breath > 0 ? -22 : 14) * dt, 0, 100);
    this.recoil *= Math.exp(-dt * 7);
    const want = this.ads ? (dist === 25 ? 30 : dist === 50 ? 20 : 12) : 52;
    c.camera.fov += (want - c.camera.fov) * Math.min(1, dt * 10); c.camera.updateProjectionMatrix();
    this.gun.visible = !this.ads;
    (this.hudEl.querySelector('.scope') as HTMLElement).classList.toggle('on', this.ads);
    (this.hudEl.querySelector('.xhair') as HTMLElement).classList.toggle('on', !this.ads);
    this.pos();
    (this.flash.material as SpriteMaterial).opacity *= Math.exp(-dt * 30);
    this.flashLight.intensity *= Math.exp(-dt * 30);
    this.gun.position.z += (-0.25 - this.gun.position.z) * Math.min(1, dt * 12);

    if (this.brief > 0) {
      this.brief -= dt;
      (this.hudEl.querySelector('#rgH') as HTMLElement).dataset.b = '1';
      if (this.brief <= 0) { c.sfx.say('Tembak!', 1.1); c.sfx.whistle(); }
      this.fireReq = false;
    } else if (!this.done) {
      this.stageT += dt;
      if (this.fireReq && this.left > 0) this.fire();
      if (this.left === 0 || this.stageT > STAGE_TIME) {
        if (this.left > 0) { for (let k = 0; k < this.left; k++) this.points.push(0); c.toast('Masa tamat untuk jarak ini.'); }
        this.stage++;
        if (this.stage >= 3) this.done = this.t;
        else {
          this.left = ROUNDS; this.stageT = 0; this.brief = 2.2; this.showStage(); this.drawSpot();
          c.sfx.say(`Jarak ${RANGE.dists[this.stage]} meter. Muat lima butir.`);
        }
      }
    }
    this.fireReq = false;
    const sum = this.points.reduce((a, b) => a + b, 0);
    (this.hudEl.querySelector('#rgD') as HTMLElement).textContent = `${RANGE.dists[Math.min(2, this.stage)]} m`;
    (this.hudEl.querySelector('#rgA') as HTMLElement).textContent = String(this.left);
    (this.hudEl.querySelector('#rgS') as HTMLElement).textContent = `${sum}/150`;
    (this.hudEl.querySelector('#rgT') as HTMLElement).textContent = String(Math.max(0, Math.ceil(STAGE_TIME - this.stageT)));
    const bb = this.hudEl.querySelector('#rgB') as HTMLElement;
    bb.style.width = this.breath + '%'; bb.style.background = this.breath < 25 ? '#ff3b2f' : '#4fb6ff';

    if (this.done && this.t - this.done > 1.8) {
      const score = Math.round(sum / 150 * 100);
      const res: Result = {
        score,
        title: score >= 90 ? 'Penembak tepat!' : score >= 60 ? 'Lulus menembak' : 'Perlu banyak latihan',
        lines: [`Jumlah: <b>${sum}/150</b> (${score}%)`, `25 m: ${tot(this.stagePts[0])} · 50 m: ${tot(this.stagePts[1])} · 100 m: ${tot(this.stagePts[2])}`],
        stats: { menembak: clamp(Math.round((score - 45) / 5), -4, 12), disiplin: 1 },
        energy: 10,
      };
      if (score >= 90) res.medal = 'Lencana Penembak Tepat';
      return res;
    }
    return null;
  }

  private fire(): void {
    const c = this.c;
    this.left--;
    c.sfx.shot();
    (this.flash.material as SpriteMaterial).opacity = 1; this.flash.material.rotation = Math.random() * 6;
    this.flashLight.intensity = 6;
    this.gun.position.z += 0.06;
    this.ray.setFromCamera(new Vector2(0, 0), c.camera);
    const dist = RANGE.dists[this.stage];
    const tg = c.camp.targets.filter(t => t.dist === dist);
    const hits = this.ray.intersectObjects(tg.map(t => t.mesh), false);
    let pts = 0, msg = 'Terlepas!';
    if (hits.length) {
      const h = hits[0], tgt = tg.find(t => t.mesh === h.object)!;
      const uv = h.uv!;
      const dpx = Math.hypot(uv.x - 0.5, uv.y - 0.5) * 256;
      if (tgt.x !== LANE_X) msg = 'Kena sasaran orang lain!';
      else {
        pts = dpx <= 120 ? Math.max(0, 11 - Math.ceil(Math.max(dpx, 0.01) / 12)) : 0;
        msg = pts >= 10 ? 'Tengah! 10' : pts > 0 ? `Kena ${pts}` : 'Tepi kertas';
        this.stagePts[this.stage].push(pts);
        this.drawSpot(uv.x, uv.y);
      }
      const hole = new Mesh(new CircleGeometry(0.012 + dist * 0.0001, 10), new MeshBasicMaterial({ color: 0x111111 }));
      const local = h.object.worldToLocal(h.point.clone());
      hole.position.set(local.x, local.y, 0.003);
      h.object.add(hole); this.holes.push(hole);
    } else this.stagePts[this.stage].push(0);
    this.points.push(pts);
    this.recoil = 0.035 + Math.random() * 0.01;
    this.breath = Math.max(0, this.breath - 8);
    c.toast(msg);
  }

  private drawSpot(u?: number, v?: number): void {
    const g = this.spot.getContext('2d')!;
    const S = 220, cx = 110;
    if (u === undefined) {
      g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, S, S);
      for (let k = 10; k >= 1; k--) {
        g.fillStyle = k <= 4 ? '#1a1a1a' : '#e8e2cf';
        g.beginPath(); g.arc(cx, cx, k * 10, 0, Math.PI * 2); g.fill();
        g.strokeStyle = k <= 4 ? '#e8e2cf' : '#1a1a1a'; g.lineWidth = 1; g.stroke();
      }
      g.fillStyle = '#333'; g.font = '700 14px Chakra Petch'; g.fillText(`Teropong · ${RANGE.dists[this.stage]} m`, 8, 18);
      return;
    }
    const x = cx + (u - 0.5) * 256 * (10 / 12), y = cx - (v! - 0.5) * 256 * (10 / 12);
    g.fillStyle = '#d11f1f'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
  }

  end(): void {
    const c = this.c;
    c.camera.remove(this.gun);
    for (const h of this.holes) h.parent?.remove(h);
    for (const t of c.camp.targets) t.mesh.visible = true;
    c.player.root.visible = true;
    c.input.onFire = null;
    c.camera.fov = 58; c.camera.updateProjectionMatrix();
  }
}

const tot = (a: number[]) => a.reduce((x, y) => x + y, 0);
