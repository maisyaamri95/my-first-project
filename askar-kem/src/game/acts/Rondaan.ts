import { CylinderGeometry, Mesh, MeshBasicMaterial, PointLight, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { PLACES } from '../../world/Camp';
import { Soldier, SKINS } from '../../player/Soldier';
import { bearing } from './Nav';

// Rondaan malam (night patrol) in the jungle west of the camp: walk the route by
// compass, spot the hidden OPFOR with the night-vision goggles, freeze under flares,
// and don't run near the enemy (noise). Six minutes, back to the jungle gate.

const LIMIT = 360;
const ROUTE = [
  { id: 'R1', x: -142, z: 48 },
  { id: 'R2', x: -196, z: 22 },
  { id: 'R3', x: -204, z: -42 },
  { id: 'R4', x: -150, z: -58 },
];
const NVG_FILTER = 'grayscale(1) sepia(1) hue-rotate(58deg) saturate(3.5) brightness(2.7) contrast(1.15)';

interface Foe { s: Soldier; spotted: boolean; hit: boolean }

export class RondaanAct implements Activity {
  readonly id = 'rondaan' as const;
  readonly name = 'Rondaan malam';
  ownsCamera = false;
  private leg = 0;
  private t = 0;
  private nvg = false;
  private battery = 100;
  private foes: Foe[] = [];
  private marks: Mesh[] = [];
  private flareT = 30;
  private flare = 0;            // seconds left of a burning flare
  private flareCaught = false;
  private flaresOk = 0; private flaresBad = 0;
  private ambush = 0;
  private spotted = 0;
  private lookFoe: Foe | null = null;
  private doneT = 0;
  private light = new PointLight(0xfff4dc, 0, 140, 1.4);
  private hudEl!: HTMLElement;
  private ov!: HTMLElement;
  private pendE = false;
  private dir = new Vector3();

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.player.place(PLACES.hutan.x - 1.5, PLACES.hutan.z, -Math.PI / 2);
    // OPFOR hidden off each of the first three legs
    const pts = [{ x: PLACES.hutan.x, z: PLACES.hutan.z }, ...ROUTE];
    for (let i = 0; i < 3; i++) {
      const a = pts[i + 1], b = pts[i + 2] ?? pts[0];
      const f = 0.3 + Math.random() * 0.4, side = Math.random() < 0.5 ? -1 : 1;
      const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz);
      const off = 7 + Math.random() * 6;
      const s = new Soldier(c.scene, SKINS[2], 0x111111);
      s.setDress('hutan'); s.pose = 'sedia';
      const x = a.x + dx * f + (-dz / L) * off * side, z = a.z + dz * f + (dx / L) * off * side;
      s.place(x, z, Math.atan2(a.x - x, a.z - z));
      s.sync(0);
      this.foes.push({ s, spotted: false, hit: false });
    }
    // dim chemlights at the route points
    const glow = new MeshBasicMaterial({ color: 0x5cff7a });
    for (const r of ROUTE) { const m = new Mesh(new CylinderGeometry(0.03, 0.03, 0.18, 6), glow); m.position.set(r.x, 0.6, r.z); c.scene.add(m); this.marks.push(m); }
    c.scene.add(this.light);
    this.hudEl = el(`<div class="act-run">
      <div class="pill big"><small>Ke</small><b id="rnG">R1</b></div>
      <div class="pill big"><small>Bearing</small><b id="rnB">0°</b></div>
      <div class="pill big"><small>Jarak</small><b id="rnD">0 m</b></div>
      <div class="pill big"><small>Musuh</small><b id="rnE">0/3</b></div>
      <div class="pill big"><small>Masa</small><b id="rnT">6:00</b></div>
      <div class="bar-l"><small>Bateri NVG</small><div class="bar"><i id="rnN"></i></div></div>
      <p class="hint" id="rnH">${c.input.touch ? 'Butang <b>NVG</b> pasang cermin mata malam. Jalan perlahan. <b>LAPOR</b> bila nampak musuh.' : '<b>N</b> = cermin mata malam. Jalan perlahan (jangan Shift dekat musuh). <b>E</b> lapor musuh.'}</p>
    </div>`);
    c.hud.appendChild(this.hudEl);
    this.ov = el('<div class="nvg-ov" hidden></div>');
    document.body.appendChild(this.ov);
    if (c.input.touch) {
      padBtn(c, 'NVG', () => this.toggleNvg(), 'sm');
      padBtn(c, 'LAPOR', () => { this.pendE = true; }, 'sm');
    }
    c.sfx.radio();
    c.toast('Rondaan malam: R1 → R4, balik ke pintu hutan. Ada 3 musuh bersembunyi.');
  }

  private toggleNvg(): void {
    if (!this.nvg && this.battery <= 0) { this.c.toast('Bateri NVG habis!'); return; }
    this.nvg = !this.nvg;
    this.c.sfx.beep(this.nvg ? 1600 : 900, 0.06);
    this.applyNvg();
  }
  private applyNvg(): void {
    const cv = document.querySelector('canvas') as HTMLCanvasElement | null;
    if (cv) cv.style.filter = this.nvg ? NVG_FILTER : '';
    this.ov.hidden = !this.nvg;
  }
  private hint(h: string): void { (this.hudEl.querySelector('#rnH') as HTMLElement).innerHTML = h; }

  private target(): { x: number; z: number; id: string } {
    return this.leg < ROUTE.length ? ROUTE[this.leg] : { x: PLACES.hutan.x, z: PLACES.hutan.z, id: 'Pintu' };
  }

  update(dt: number): Result | null {
    const c = this.c, p = c.player.pos, inp = c.input;
    if (inp.pressed('KeyN')) this.toggleNvg();
    const pressE = inp.pressed('KeyE') || this.pendE; this.pendE = false;
    if (!this.doneT) this.t += dt;
    for (const f of this.foes) f.s.sync(dt);
    if (this.nvg) { this.battery = Math.max(0, this.battery - dt * 1.1); if (this.battery <= 0) { this.nvg = false; this.applyNvg(); c.toast('Bateri NVG habis. Teruskan dengan mata kasar.'); } }

    // route
    const tg = this.target(), d = Math.hypot(tg.x - p.x, tg.z - p.z);
    if (!this.doneT && d < (this.leg < ROUTE.length ? 3.5 : 5)) {
      c.sfx.radio();
      if (this.leg < ROUTE.length) { c.toast(`${tg.id} dicapai. "Sunray, ini Hotel Dua, di ${tg.id}, tiada kontak."`); this.marks[this.leg].visible = false; }
      else { c.toast('Kembali di pintu hutan. Rondaan selesai.'); this.doneT = this.t; }
      this.leg++;
    }

    // spotting: what the camera faces, within sight range (much longer with NVG)
    c.camera.getWorldDirection(this.dir);
    const moving = Math.abs(c.player.speed) > 0.5, running = Math.abs(c.player.speed) > 3.2;
    this.lookFoe = null;
    for (const f of this.foes) {
      if (f.spotted || f.hit) continue;
      const fx = f.s.pos.x - p.x, fz = f.s.pos.z - p.z, fd = Math.hypot(fx, fz);
      const range = this.nvg ? 40 : 13;
      const dot = (fx * this.dir.x + fz * this.dir.z) / (fd * Math.hypot(this.dir.x, this.dir.z) || 1);
      if (fd < range && dot > Math.cos(0.38)) this.lookFoe = f;
      const heard = running && fd < 24;
      if (fd < 6.5 || heard) {
        f.hit = true; this.ambush++;
        c.sfx.burstFire(6); c.sfx.bad();
        c.toast(heard ? 'Musuh terdengar tapak kaki anda berlari! Diserang hendap! Markah -15' : 'Terlalu dekat tanpa nampak musuh. Diserang hendap! Markah -15');
      }
    }
    if (this.lookFoe && pressE) {
      this.lookFoe.spotted = true; this.spotted++;
      c.sfx.radio(); c.sfx.ok();
      c.toast(`"Kontak! Seorang musuh, ${Math.round(bearing(this.lookFoe.s.pos.x - p.x, this.lookFoe.s.pos.z - p.z))}°, ${Math.round(Math.hypot(this.lookFoe.s.pos.x - p.x, this.lookFoe.s.pos.z - p.z))} meter." Dilaporkan.`);
      this.lookFoe = null;
    } else if (pressE) c.toast('Tiada apa-apa di situ. Jangan buat bunyi.');

    // parachute flares: freeze until they burn out
    this.flareT -= dt;
    if (this.flareT <= 0 && !this.doneT && this.flare <= 0) {
      this.flare = 6; this.flareCaught = false; this.flareT = 38 + Math.random() * 22;
      c.sfx.flare(); this.hint('<b style="color:#ffd21f">FLARE!</b> Berhenti serta-merta, jangan bergerak sampai padam!');
    }
    if (this.flare > 0) {
      this.flare -= dt;
      const k = this.flare > 5.4 ? (6 - this.flare) / 0.6 : Math.min(1, this.flare / 1.5);
      this.light.position.set(p.x + 12, 30 + this.flare * 2, p.z - 8);
      this.light.intensity = k * 2600;
      if (this.flare < 5.2 && moving && !this.flareCaught) { this.flareCaught = true; this.flaresBad++; c.sfx.bad(); c.sfx.burstFire(3); c.toast('Anda bergerak dalam cahaya flare! Kedudukan terbongkar.'); }
      if (this.flare <= 0) { this.light.intensity = 0; if (!this.flareCaught) { this.flaresOk++; c.sfx.ok(); } this.hint(this.lookFoe ? '' : 'Teruskan rondaan. Senyap.'); }
    }
    if (this.lookFoe && this.flare <= 0) this.hint(`<b style="color:#3ee07a">Ada pergerakan di depan!</b> ${inp.touch ? 'Ketik <b>LAPOR</b>' : 'Tekan <b>E</b>'} untuk lapor kontak.`);

    if (!this.doneT && this.t >= LIMIT) { this.doneT = this.t; c.toast('Masa rondaan tamat. Kembali ke pangkalan.'); }

    // HUD
    const q = (id: string) => this.hudEl.querySelector(id) as HTMLElement;
    q('#rnG').textContent = tg.id;
    q('#rnB').textContent = `${Math.round(bearing(tg.x - p.x, tg.z - p.z))}°`;
    q('#rnD').textContent = `${Math.round(d)} m`;
    q('#rnE').textContent = `${this.spotted}/3`;
    const left = Math.max(0, LIMIT - this.t);
    q('#rnT').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    const nb = q('#rnN'); nb.style.width = this.battery + '%'; nb.style.background = this.battery < 20 ? '#ff3b2f' : '#3ee07a';

    if (this.doneT && this.t - this.doneT >= 0) return this.finish();
    return null;
  }

  private finish(): Result {
    const back = this.leg > ROUTE.length;
    const pts = Math.min(this.leg, ROUTE.length) * 9 + (back ? 12 : 0) + this.spotted * 12 + this.flaresOk * 4 - this.flaresBad * 6 - this.ambush * 15;
    const score = Math.round(clamp(pts, 0, 100));
    const clean = back && this.spotted === 3 && this.ambush === 0 && this.flaresBad === 0;
    return {
      score,
      title: clean ? 'Rondaan sempurna!' : back ? 'Rondaan selesai' : 'Rondaan tidak lengkap',
      lines: [
        `Titik rondaan: ${Math.min(this.leg, ROUTE.length)}/${ROUTE.length}${back ? ', balik ke pangkalan' : ', tak sempat balik'}`,
        `Musuh dikesan: ${this.spotted}/3 · diserang hendap: ${this.ambush} kali`,
        `Flare: ${this.flaresOk} kali kaku dengan betul, ${this.flaresBad} kali terbongkar`,
        clean ? 'Senyap, sabar dan tajam mata. Komander platun berpuas hati.' : 'Tip: jalan perlahan, pasang NVG di kawasan mencurigakan, jimat bateri.',
      ],
      stats: { navigasi: back ? 2 : 0, disiplin: this.flaresBad ? -1 : 2, kepimpinan: this.spotted >= 2 ? 1 : 0, kecergasan: 1 },
      energy: 25,
      medal: clean ? 'Lencana Rondaan Malam' : undefined,
    };
  }

  end(): void {
    this.nvg = false; this.applyNvg(); this.ov.remove();
    this.c.scene.remove(this.light);
    for (const m of this.marks) this.c.scene.remove(m);
    for (const f of this.foes) f.s.dispose();
  }
}
