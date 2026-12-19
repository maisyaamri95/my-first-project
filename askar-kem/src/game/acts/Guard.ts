import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight, Vector3 } from 'three';
import { Activity, Ctx, Result, el, padBtn } from '../Activity';
import { truck } from '../../world/Camp';

// Gate guard duty: check each vehicle's pass against today's lists, then let it in or stop it.
type Kind = 'tentera' | 'pelawat' | 'bekalan';
interface Car { kind: Kind; valid: boolean; flaw: string; card: string; mesh: Group; z: number; state: 'in' | 'wait' | 'go' | 'back' | 'gone'; speed: number }

const NAMES = ['Ahmad Faizal bin Rahman', 'Lim Wei Jie', 'Suresh a/l Kumar', 'Nurul Aina binti Salleh', 'Mohd Hafiz bin Ismail', 'Tan Mei Ling', 'Rajesh a/l Muniandy', 'Siti Khadijah binti Omar', 'Wong Kar Fai', 'Azlan bin Hamid', 'Kavitha a/p Raman', 'Daniel Gomez', 'Farah Hanim binti Yusof', 'Chong Yi Xuan'];
const UNIT = 'Kem Latihan Bukit Gajah';
const WRONG_UNITS = ['Kem Sungai Batu', 'Kem Tanjung Rimba'];
const COMPANIES = ['Syarikat Ayam Segar Sdn Bhd', 'Bekalan Beras Utara', 'Roti Harian Enterprise', 'Gas Memasak Jaya'];
const TOTAL = 8;
const BASE = new Date(2027, 0, 4);

const dstr = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export class GuardAct implements Activity {
  readonly id = 'kawalan' as const;
  readonly name = 'Kawalan pintu';
  ownsCamera = true;
  private today = new Date(BASE);
  private visitors: string[] = [];
  private orders: string[] = [];
  private cars: Car[] = [];
  private cur = 0;
  private right = 0;
  private slow = 0;
  private waitT = 0;
  private hudEl!: HTMLElement;
  private boom = 0;
  private boomWant = 0;
  private lamp = new PointLight(0xfff0d0, 6, 10, 1.6);
  private decide: ((ok: boolean) => void) | null = null;
  private log: string[] = [];
  private finishT = 0;

  constructor(private c: Ctx) {}

  begin(): void {
    const c = this.c;
    this.today = new Date(BASE.getTime() + (c.save.day - 1) * 86400000);
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    this.visitors = names.slice(0, 3);
    this.orders = [`DO-${4000 + Math.floor(Math.random() * 900)}`, `DO-${5000 + Math.floor(Math.random() * 900)}`];
    const others = names.slice(3);
    for (let i = 0; i < TOTAL; i++) {
      const kind: Kind = i % 4 === 3 ? 'bekalan' : i % 3 === 1 ? 'pelawat' : 'tentera';
      const valid = Math.random() < 0.6;
      let card = '', flaw = '';
      if (kind === 'tentera') {
        const name = others[i % others.length];
        let unit = UNIT, exp = new Date(this.today.getTime() + (30 + Math.random() * 300) * 86400000);
        if (!valid) { if (Math.random() < 0.5) { unit = pick(WRONG_UNITS); flaw = 'Unit bukan kem ini'; } else { exp = new Date(this.today.getTime() - (2 + Math.random() * 60) * 86400000); flaw = 'Pas sudah tamat tempoh'; } }
        card = `<b>PAS ANGGOTA TENTERA</b><span>Nama</span><i>${name}</i><span>No. Tentera</span><i>${3000000 + Math.floor(Math.random() * 999999)}</i><span>Unit</span><i>${unit}</i><span>Tamat</span><i>${dstr(exp)}</i>`;
      } else if (kind === 'pelawat') {
        const name = valid ? this.visitors[i % 3] : others[(i + 5) % others.length];
        if (!valid) flaw = 'Nama tiada dalam senarai pelawat';
        card = `<b>KAD PELAWAT</b><span>Nama</span><i>${name}</i><span>No. KP</span><i>${880000 + Math.floor(Math.random() * 99999)}-14-${1000 + Math.floor(Math.random() * 8999)}</i><span>Tujuan</span><i>${pick(['Lawat anak', 'Mesyuarat', 'Hantar barang', 'Temuduga'])}</i>`;
      } else {
        const order = valid ? pick(this.orders) : `DO-${6000 + Math.floor(Math.random() * 900)}`;
        if (!valid) flaw = 'No. pesanan tiada dalam senarai';
        card = `<b>NOTA PENGHANTARAN</b><span>Syarikat</span><i>${pick(COMPANIES)}</i><span>No. pesanan</span><i>${order}</i><span>Barang</span><i>${pick(['Ayam 200 kg', 'Beras 50 kampit', 'Roti 300 buku', 'Gas 20 tong'])}</i>`;
      }
      const mesh = kind === 'bekalan' ? truck() : sedan(i);
      if (kind === 'bekalan') mesh.scale.setScalar(0.95);
      mesh.position.set(-2, 0, 190); mesh.rotation.y = Math.PI;
      mesh.visible = false;
      c.scene.add(mesh);
      this.cars.push({ kind, valid, flaw, card, mesh, z: 190, state: 'in', speed: 9 });
    }
    this.lamp.position.set(6.8, 2.6, 118); c.scene.add(this.lamp);
    c.player.root.visible = false;
    this.hudEl = el(`<div class="act-guard">
      <div class="side card"><small class="kicker">Tugas kawalan · ${dstr(this.today)}</small>
        <p><b>Peraturan</b><br>Anggota: unit <em>${UNIT}</em>, pas belum tamat.<br>Pelawat: nama mesti dalam senarai.<br>Lori: no. pesanan mesti dalam senarai.</p>
        <p><b>Pelawat hari ini</b><br>${this.visitors.join('<br>')}</p>
        <p><b>Penghantaran</b><br>${this.orders.join(' · ')}</p>
        <div class="row"><div class="pill"><small>Kenderaan</small><b id="gdN">1/${TOTAL}</b></div><div class="pill"><small>Betul</small><b id="gdS">0</b></div></div>
      </div>
      <div class="pass card" hidden><div class="pgrid" id="gdCard"></div>
        <div class="btnrow"><button class="go2" id="gdOk">BENARKAN (E)</button><button class="red" id="gdNo">TAHAN (Q)</button></div></div>
    </div>`);
    c.hud.appendChild(this.hudEl);
    (this.hudEl.querySelector('#gdOk') as HTMLElement).onclick = () => this.decide?.(true);
    (this.hudEl.querySelector('#gdNo') as HTMLElement).onclick = () => this.decide?.(false);
    if (c.input.touch) { padBtn(c, 'BENARKAN', () => this.decide?.(true), 'hot'); padBtn(c, 'TAHAN', () => this.decide?.(false)); }
    c.camera.position.set(6.4, 1.75, 117.6);
    c.camera.lookAt(-1.5, 1.1, 126);
    c.toast('Semak setiap pas. Benarkan atau tahan.');
    this.cars[0].mesh.visible = true;
  }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input;
    if (this.decide) { if (inp.pressed('KeyE')) this.decide(true); else if (inp.pressed('KeyQ')) this.decide(false); }
    this.boom += (this.boomWant - this.boom) * Math.min(1, dt * 3);
    c.camp.barrier.rotation.z = -this.boom * Math.PI / 2 * 0.95;
    for (const car of this.cars) {
      if (!car.mesh.visible) continue;
      if (car.state === 'in') {
        car.z -= car.speed * dt;
        if (car.z < 135) car.speed = Math.max(1.2, car.speed - 9 * dt);
        if (car.z <= 126.5) { car.z = 126.5; car.state = 'wait'; this.ask(car); }
      } else if (car.state === 'go') {
        car.speed = Math.min(8, car.speed + 4 * dt); car.z -= car.speed * dt;
        if (car.z < 70) { car.state = 'gone'; car.mesh.visible = false; }
      } else if (car.state === 'back') {
        car.speed = Math.min(6, car.speed + 3 * dt); car.z += car.speed * dt;
        car.mesh.rotation.y += (0 - car.mesh.rotation.y) * Math.min(1, dt * 1.5);
        if (car.z > 200) { car.state = 'gone'; car.mesh.visible = false; }
      } else if (car.state === 'wait') this.waitT += dt;
      car.mesh.position.set(car.state === 'back' ? -2 + Math.min(4, (car.z - 126.5) * 0.3) : -2, 0, car.z);
    }
    // next car once the lane is clear
    const active = this.cars[this.cur];
    if (active && (active.state === 'gone' || (active.state === 'back' && active.z > 140) || (active.state === 'go' && active.z < 112))) {
      if (active.state === 'go' && active.z < 112) this.boomWant = 0;
      this.cur++;
      if (this.cur < TOTAL) { this.cars[this.cur].mesh.visible = true; (this.hudEl.querySelector('#gdN') as HTMLElement).textContent = `${this.cur + 1}/${TOTAL}`; }
      else if (!this.finishT) this.finishT = 0.001;
    }
    if (this.finishT) {
      this.finishT += dt;
      if (this.finishT > 1.5) {
        const score = Math.round(this.right / TOTAL * 100 - this.slow * 3);
        return {
          score: Math.max(0, score),
          title: score >= 90 ? 'Pintu kem selamat!' : score >= 60 ? 'Tugas kawalan selesai' : 'Banyak kesilapan di pintu',
          lines: [`Keputusan betul: ${this.right}/${TOTAL}`, ...this.log.slice(-3)],
          stats: { disiplin: Math.round((score - 50) / 6), kepimpinan: score >= 100 ? 1 : 0 },
          energy: 15,
        };
      }
    }
    return null;
  }

  private ask(car: Car): void {
    const box = this.hudEl.querySelector('.pass') as HTMLElement;
    (this.hudEl.querySelector('#gdCard') as HTMLElement).innerHTML = car.card;
    box.hidden = false;
    this.waitT = 0;
    this.c.sfx.beep(660, 0.1); this.c.sfx.say('Berhenti! Tunjukkan pas.');
    this.decide = (ok: boolean) => {
      this.decide = null; box.hidden = true;
      const correct = ok === car.valid;
      if (ok) this.c.sfx.say('Baik, silakan masuk.');
      if (correct) { this.right++; this.c.sfx.ok(); this.c.toast(ok ? 'Betul, dibenarkan masuk.' : `Betul ditahan: ${car.flaw}.`); }
      else { this.c.sfx.bad(); this.c.toast(ok ? `Salah! ${car.flaw}.` : 'Salah! Pas itu sah.'); this.log.push(ok ? `Silap benarkan: ${car.flaw}` : 'Silap tahan pas yang sah'); }
      if (this.waitT > 20) this.slow++;
      (this.hudEl.querySelector('#gdS') as HTMLElement).textContent = String(this.right);
      if (ok) { this.boomWant = 1; car.state = 'go'; car.speed = 0; } else { car.state = 'back'; car.speed = 0; }
    };
  }

  end(): void {
    const c = this.c;
    for (const car of this.cars) c.scene.remove(car.mesh);
    c.scene.remove(this.lamp);
    c.camp.barrier.rotation.z = 0;
    c.player.root.visible = true;
  }
}

function sedan(i: number): Group {
  const g = new Group();
  const cols = [0xb8bcc2, 0x8e1b1b, 0x1d2a44, 0xeeeeee, 0x2a2a2a, 0x3b5d3a];
  const paint = new MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.35, metalness: 0.5 });
  const glass = new MeshStandardMaterial({ color: 0x1a2328, roughness: 0.1, metalness: 0.6 });
  const black = new MeshStandardMaterial({ color: 0x151515, roughness: 0.8 });
  const body = new Mesh(new BoxGeometry(1.75, 0.65, 4.3), paint); body.position.y = 0.6; body.castShadow = true; g.add(body);
  const cab = new Mesh(new BoxGeometry(1.55, 0.55, 2.2), glass); cab.position.set(0, 1.2, -0.2); g.add(cab);
  const roof = new Mesh(new BoxGeometry(1.5, 0.06, 1.8), paint); roof.position.set(0, 1.5, -0.25); g.add(roof);
  const wg = new CylinderGeometry(0.32, 0.32, 0.22, 14).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.82, 1.35], [0.82, 1.35], [-0.82, -1.35], [0.82, -1.35]]) { const w = new Mesh(wg, black); w.position.set(x, 0.32, z); g.add(w); }
  const lm = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d0, emissiveIntensity: 2 });
  for (const sx of [-0.6, 0.6]) { const l = new Mesh(new PlaneGeometry(0.35, 0.14), lm); l.position.set(sx, 0.7, 2.16); g.add(l); }
  return g;
}
export const _v = new Vector3();
