import { Activity, Ctx, Result, clamp, el } from '../Activity';
import { NAV_CPS, PLACES } from '../../world/Camp';

// Jungle land navigation: walk compass bearings from checkpoint to checkpoint
// (A, B, C) and back to the training gate. The map shows the checkpoints but not you.
const LIMIT = 300;

export const bearing = (dx: number, dz: number) => ((Math.atan2(dx, -dz) * 180 / Math.PI) + 360) % 360;

export class NavAct implements Activity {
  readonly id = 'navigasi' as const;
  readonly name = 'Navigasi hutan';
  ownsCamera = false;
  private leg = 0;           // 0..2 = going to A..C, 3 = back to the gate
  private t = 0;
  private from = { x: PLACES.hutan.x, z: PLACES.hutan.z };
  private walked = 0;
  private lx = 0; private lz = 0;
  private found: string[] = [];
  private hudEl!: HTMLElement;
  private comp!: HTMLCanvasElement;
  private mapEl!: HTMLElement;
  private digital = false;
  private doneT = 0;

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    c.player.place(PLACES.hutan.x - 1, PLACES.hutan.z, -Math.PI / 2);
    this.lx = c.player.pos.x; this.lz = c.player.pos.z;
    this.digital = c.save.owned.includes('kompas');
    this.hudEl = el(`<div class="act-nav">
      <canvas id="nvC" width="640" height="70"></canvas>
      <div class="row"><div class="pill"><small>Sasaran</small><b id="nvG">CP A</b></div><div class="pill"><small>Bearing</small><b id="nvB">0°</b></div><div class="pill"><small>Jarak leg</small><b id="nvL">0 m</b></div><div class="pill"><small>Langkah</small><b id="nvW">0 m</b></div><div class="pill"><small>Masa</small><b id="nvT">5:00</b></div></div>
      <p class="hint">${c.input.touch ? 'Ikut bearing pada kompas. Butang <b>PETA</b> untuk lihat peta.' : 'Ikut bearing pada kompas, kira langkah. <b>M</b> = peta. Bendera oren = CP.'}</p>
    </div>`);
    c.hud.appendChild(this.hudEl);
    this.comp = this.hudEl.querySelector('#nvC') as HTMLCanvasElement;
    this.mapEl = el(`<div class="navmap" hidden><canvas width="420" height="420"></canvas><small>Peta latihan · grid 50 m · utara ke atas</small></div>`);
    c.hud.appendChild(this.mapEl);
    this.drawMap();
    const b = document.createElement('button'); b.textContent = 'PETA';
    b.addEventListener('pointerdown', e => { e.preventDefault(); this.mapEl.hidden = !this.mapEl.hidden; });
    c.pad.appendChild(b);
    this.setLeg();
    c.toast('Navigasi bermula. Cari CP A, B, C, kemudian balik ke pintu hutan.');
  }

  private target(): { x: number; z: number; id: string } {
    return this.leg < 3 ? NAV_CPS[this.leg] : { x: PLACES.hutan.x, z: PLACES.hutan.z, id: 'Pintu' };
  }

  private setLeg(): void {
    const tg = this.target();
    const dx = tg.x - this.from.x, dz = tg.z - this.from.z;
    (this.hudEl.querySelector('#nvG') as HTMLElement).textContent = this.leg < 3 ? `CP ${tg.id}` : 'Pintu hutan';
    (this.hudEl.querySelector('#nvB') as HTMLElement).textContent = `${Math.round(bearing(dx, dz))}°`;
    (this.hudEl.querySelector('#nvL') as HTMLElement).textContent = `${Math.round(Math.hypot(dx, dz))} m`;
    this.walked = 0;
  }

  update(dt: number): Result | null {
    const c = this.c, p = c.player.pos;
    if (c.input.pressed('KeyM')) this.mapEl.hidden = !this.mapEl.hidden;
    if (!this.doneT) this.t += dt;
    this.walked += Math.hypot(p.x - this.lx, p.z - this.lz); this.lx = p.x; this.lz = p.z;
    const tg = this.target();
    const d = Math.hypot(tg.x - p.x, tg.z - p.z);
    if (!this.doneT && d < (this.leg < 3 ? 3 : 5)) {
      c.sfx.ok();
      if (this.leg < 3) { this.found.push(tg.id); c.toast(`CP ${tg.id} dijumpai! (${this.found.length}/3)`); }
      else { c.toast('Balik ke pintu hutan. Navigasi selesai!'); this.doneT = this.t; }
      this.from = { x: tg.x, z: tg.z };
      this.leg++;
      if (this.leg <= 3) this.setLeg();
    }
    if (!this.doneT && this.t >= LIMIT) { this.doneT = this.t; c.toast('Masa tamat! Kembali ke kem.'); }
    // HUD
    const h = bearing(Math.sin(c.player.heading), Math.cos(c.player.heading));
    this.drawCompass(h, bearing(tg.x - p.x, tg.z - p.z), d);
    (this.hudEl.querySelector('#nvW') as HTMLElement).textContent = `${Math.round(this.walked)} m`;
    const left = Math.max(0, LIMIT - this.t);
    (this.hudEl.querySelector('#nvT') as HTMLElement).textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    if (this.doneT && this.t - this.doneT >= 0) {
      const back = this.leg > 3;
      const score = Math.round(clamp(this.found.length * 22 + (back ? 12 : 0) + (back ? (1 - this.doneT / LIMIT) * 22 : 0), 0, 100));
      const res: Result = {
        score,
        title: back && this.found.length === 3 ? 'Navigasi berjaya!' : `${this.found.length}/3 CP dijumpai`,
        lines: [`CP dijumpai: ${this.found.join(', ') || 'tiada'}`, back ? `Masa: ${Math.floor(this.doneT / 60)}:${String(Math.floor(this.doneT % 60)).padStart(2, '0')}` : 'Tak sempat balik ke pintu hutan'],
        stats: { navigasi: Math.round((score - 40) / 5), kecergasan: 1 },
        energy: 25,
      };
      if (back && this.found.length === 3 && this.doneT < 160) res.medal = 'Lencana Navigator';
      return res;
    }
    return null;
  }

  private drawCompass(h: number, tb: number, dist: number): void {
    const g = this.comp.getContext('2d')!, W = 640, H = 70;
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(10,11,15,.75)'; g.beginPath(); g.roundRect(0, 0, W, H, 14); g.fill();
    const pxPerDeg = 4;
    g.textAlign = 'center';
    for (let a = -80; a <= 80; a += 5) {
      const deg = ((Math.round(h / 5) * 5 + a) % 360 + 360) % 360;
      const x = W / 2 + (deg - h + (deg - h > 180 ? -360 : deg - h < -180 ? 360 : 0)) * pxPerDeg;
      const major = deg % 45 === 0;
      g.strokeStyle = major ? '#fff' : '#8a8f9a'; g.lineWidth = major ? 2 : 1;
      g.beginPath(); g.moveTo(x, 8); g.lineTo(x, major ? 26 : 18); g.stroke();
      if (deg % 15 === 0) {
        const lab = ({ 0: 'U', 45: 'TL', 90: 'T', 135: 'TG', 180: 'S', 225: 'BD', 270: 'B', 315: 'BL' } as Record<number, string>)[deg];
        g.fillStyle = lab ? '#ffd21f' : '#c9ccd4'; g.font = `700 ${lab ? 18 : 13}px Chakra Petch`;
        g.fillText(lab ?? String(deg), x, 46);
      }
    }
    if (this.digital) {
      let d = tb - h; d = ((d + 540) % 360) - 180;
      const x = W / 2 + clamp(d, -78, 78) * pxPerDeg;
      g.fillStyle = '#3ee07a'; g.beginPath(); g.moveTo(x, 50); g.lineTo(x - 7, 64); g.lineTo(x + 7, 64); g.fill();
      g.font = '700 13px Chakra Petch'; g.fillText(`${Math.round(dist)} m`, x, 47 - 34);
    }
    g.fillStyle = '#ff3b2f'; g.fillRect(W / 2 - 1.5, 2, 3, 30);
    g.fillStyle = '#fff'; g.font = '700 15px Chakra Petch'; g.fillText(`${Math.round(h)}°`, W / 2, 66);
  }

  private drawMap(): void {
    const cv = this.mapEl.querySelector('canvas') as HTMLCanvasElement, g = cv.getContext('2d')!;
    const S = 420, x0 = -290, z0 = -180, sc = S / 360; // world box x -290..70, z -180..180
    const X = (x: number) => (x - x0) * sc, Z = (z: number) => (z - z0) * sc;
    g.fillStyle = '#e9e3c8'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#b9cf9a'; g.fillRect(0, 0, X(-112), S);
    g.strokeStyle = 'rgba(60,80,60,.35)'; g.lineWidth = 1;
    for (let v = -250; v <= 50; v += 50) { g.beginPath(); g.moveTo(X(v), 0); g.lineTo(X(v), S); g.stroke(); }
    for (let v = -150; v <= 150; v += 50) { g.beginPath(); g.moveTo(0, Z(v)); g.lineTo(S, Z(v)); g.stroke(); }
    g.strokeStyle = '#555'; g.lineWidth = 3; g.setLineDash([6, 4]);
    g.beginPath(); g.moveTo(X(-110), 0); g.lineTo(X(-110), S); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#7a6a50'; g.fillRect(X(-100), Z(-150), (50) * sc, 120 * sc);
    g.fillStyle = '#333'; g.font = '600 12px Barlow'; g.fillText('Lapang sasar', X(-98), Z(-60));
    g.fillText('KEM', X(-20), Z(40));
    g.fillStyle = '#1d4d2a'; g.beginPath(); g.arc(X(PLACES.hutan.x), Z(PLACES.hutan.z), 6, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = '700 12px Chakra Petch'; g.fillText('PINTU', X(PLACES.hutan.x) + 8, Z(PLACES.hutan.z) + 4);
    for (const cp of NAV_CPS) {
      g.strokeStyle = '#e06a12'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(X(cp.x), Z(cp.z) - 9); g.lineTo(X(cp.x) + 8, Z(cp.z) + 6); g.lineTo(X(cp.x) - 8, Z(cp.z) + 6); g.closePath(); g.stroke();
      g.fillStyle = '#e06a12'; g.font = '700 16px Chakra Petch'; g.fillText(cp.id, X(cp.x) + 11, Z(cp.z) + 4);
    }
    g.fillStyle = '#111'; g.font = '700 16px Chakra Petch'; g.fillText('U ↑', S - 40, 24);
  }

  end(): void { this.mapEl.remove(); }
}
