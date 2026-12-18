import {
  AdditiveBlending, BoxGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, Shape, ShapeGeometry, Vector2, Vector3,
} from 'three';
import { CarModel } from '../vehicle/CarModel';
import { CARS, carById, defaultTuning, Tuning } from '../vehicle/TuningData';
import { Track, World } from '../world/MapBuilder';

// Malaysia drives on the left: traffic going along the track (+1) keeps to
// d > 0, traffic coming the other way (-1) keeps to d < 0.
export const LANES = [1.75, 5.25];

export class AICar {
  pos = new Vector3();
  heading = 0;
  spin = 0;
  targetD: number;
  cruise: number;
  sTotal = 0; // unwrapped distance, rivals only
  finishTime = 0;
  constructor(public model: CarModel, public s: number, public d: number, public dir: 1 | -1, public speed: number, public name = '') {
    this.targetD = d;
    this.cruise = speed;
  }
  place(track: Track): void {
    track.posAt(this.s, this.d, this.pos);
    this.heading = track.headingAt(this.s) + (this.dir < 0 ? Math.PI : 0) + (this.targetD - this.d) * 0.06 * this.dir;
    this.model.root.position.copy(this.pos);
    this.model.root.rotation.y = this.heading;
    this.model.pose(0, this.spin, 0, 0, 0);
  }
}

export interface PlayerInfo { s: number; d: number; along: number; pos: Vector3 }

const wrapGap = (x: number, L: number) => ((x % L) + L) % L;

export class Traffic {
  cars: AICar[] = [];
  constructor(scene: Scene, private track: Track, count = 12) {
    const paints = ['#f2f2f2', '#c0c4c8', '#1d3f8f', '#7a0c0c', '#111214', '#2c7a3f', '#d9d2b8', '#4d4f55'];
    for (let i = 0; i < count; i++) {
      const spec = CARS[i % 3];
      const t: Tuning = { ...defaultTuning(spec), paint: paints[i % paints.length] };
      const model = new CarModel(spec, t, false);
      scene.add(model.root);
      const dir: 1 | -1 = i % 2 ? 1 : -1;
      const lane = Math.floor(i / 2) % 2;
      const sp = lane === 0 ? 27 + Math.random() * 2 : 21 + Math.random() * 2;
      const car = new AICar(model, (i / count) * track.L, dir * LANES[lane], dir, sp);
      this.cars.push(car);
    }
  }

  update(dt: number, player: PlayerInfo, others: AICar[]): void {
    const L = this.track.L;
    const all = [...this.cars, ...others];
    for (const c of this.cars) {
      let target = c.cruise;
      for (const o of all) {
        if (o === c || o.dir !== c.dir || Math.abs(o.d - c.d) > 2) continue;
        const gap = wrapGap((o.s - c.s) * c.dir, L);
        if (gap < 16) target = Math.min(target, gap < 8 ? 0 : o.speed);
      }
      const pg = wrapGap((player.s - c.s) * c.dir, L);
      if (pg < 18 && Math.abs(player.d - c.d) < 2.3) target = Math.min(target, pg < 8 ? 0 : Math.max(0, player.along * c.dir));
      c.speed += Math.max(-9 * dt, Math.min(2.5 * dt, target - c.speed));
      c.s = wrapGap(c.s + c.dir * c.speed * dt, L);
      c.d += (c.targetD - c.d) * Math.min(1, dt * 1.5);
      c.spin += c.speed / c.model.spec.rw * dt;
      c.place(this.track);
    }
  }
}

type RaceState = 'idle' | 'countdown' | 'racing' | 'done';
export interface RaceResult { place: number; reward: number; time: number; order: string[] }

export class RaceSystem {
  state: RaceState = 'idle';
  rivals: AICar[] = [];
  laps = 2;
  cps = 8;
  cpIndex = 0;
  lap = 0;
  timer = 0;
  countdown = 0;
  playerTime = 0;
  lapStart = 0;
  bestLap = 0;
  finishedOrder: string[] = [];
  private gates: Group[] = [];
  arrow: Group;
  private doneTimer = 0;
  private s0: number;
  private track: Track;
  onBeep: ((f: number) => void) | null = null;

  constructor(scene: Scene, private world: World) {
    this.track = world.track;
    this.s0 = world.raceS;
    const mk = (id: string, paint: string, extra: Partial<Tuning>, name: string) => {
      const spec = carById(id);
      const t: Tuning = { ...defaultTuning(spec), paint, ...extra };
      const m = new CarModel(spec, t, true);
      m.root.visible = false;
      scene.add(m.root);
      return new AICar(m, 0, LANES[0], 1, 0, name);
    };
    this.rivals = [
      mk('merbok', '#ffd400', { rim: 'spoke6', rimColor: '#1a1a1c', wing: true, rideHeight: -0.05, plate: 'JHR 88' }, 'Ajai'),
      mk('rimau', '#16a34a', { rim: 'mesh', rimColor: '#c9a227', lip: true, skirts: true, rideHeight: -0.07, plate: 'PKN 4321' }, 'Kumar'),
    ];
    this.rivals[0].cruise = 49; this.rivals[1].cruise = 51;

    const gateMat = new MeshBasicMaterial({ color: 0x29e0ff, transparent: true, opacity: 0.18, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
    const postMat = new MeshBasicMaterial({ color: 0x29e0ff });
    const hw = world.halfW;
    for (let k = 1; k <= this.cps; k++) {
      const s = this.s0 + k * this.track.L / this.cps;
      const g = new Group();
      g.position.copy(this.track.posAt(s, 0, new Vector3()));
      g.rotation.y = this.track.headingAt(s);
      const wall = new Mesh(new PlaneGeometry(hw * 2 + 2, 6), gateMat);
      wall.position.y = 3; g.add(wall);
      for (const sx of [1, -1]) { const p = new Mesh(new BoxGeometry(0.5, 6.5, 0.5), postMat); p.position.set(sx * (hw + 1), 3.25, 0); g.add(p); }
      const top = new Mesh(new BoxGeometry(hw * 2 + 2.5, 0.4, 0.4), postMat); top.position.y = 6.4; g.add(top);
      g.visible = false;
      scene.add(g);
      this.gates.push(g);
    }

    // flat chevron floating over the car, tip toward the next gate
    this.arrow = new Group();
    const shape = new Shape([
      new Vector2(0, 1.1), new Vector2(0.85, 0.05), new Vector2(0.3, 0.05), new Vector2(0.3, -0.8),
      new Vector2(-0.3, -0.8), new Vector2(-0.3, 0.05), new Vector2(-0.85, 0.05),
    ]);
    const ag = new ShapeGeometry(shape).rotateX(Math.PI / 2);
    const am = new MeshBasicMaterial({ color: 0xffd21f, side: DoubleSide, transparent: true, opacity: 0.92, depthTest: false });
    const head = new Mesh(ag, am);
    head.rotation.x = -0.75; // tip up so the chase camera sees its face
    head.renderOrder = 10;
    this.arrow.add(head);
    this.arrow.visible = false;
    scene.add(this.arrow);
  }

  get active(): boolean { return this.state === 'countdown' || this.state === 'racing'; }

  // put cars on the grid; caller places the player at the returned spot
  start(traffic: Traffic): { x: number; z: number; h: number } {
    const tr = this.track, L = tr.L;
    this.state = 'countdown';
    this.countdown = 3.99;
    this.cpIndex = 0; this.lap = 0; this.timer = 0; this.playerTime = 0; this.lapStart = 0; this.bestLap = 0;
    this.finishedOrder = []; this.doneTimer = 0;
    const grid: [number, number][] = [[16, LANES[0]], [8, 3.5]];
    this.rivals.forEach((r, i) => {
      r.s = tr.wrap(this.s0 + grid[i][0]); r.sTotal = this.s0 + grid[i][0];
      r.d = r.targetD = grid[i][1]; r.speed = 0; r.finishTime = 0;
      r.model.root.visible = true;
      r.place(tr);
    });
    for (const c of traffic.cars) {
      const g = wrapGap(c.s - this.s0, L);
      if (g < 220 || g > L - 40) c.s = tr.wrap(c.s + 300 * (c.dir > 0 ? 1 : -1) + (c.dir > 0 ? 0 : 0));
    }
    this.showGate();
    const p = tr.posAt(this.s0 + 16, LANES[1], new Vector3());
    return { x: p.x, z: p.z, h: tr.headingAt(this.s0 + 16) };
  }

  cancel(): void {
    this.state = 'idle';
    this.gates.forEach(g => g.visible = false);
    this.arrow.visible = false;
    this.rivals.forEach(r => r.model.root.visible = false);
  }

  private showGate(): void {
    this.gates.forEach((g, i) => g.visible = this.state === 'racing' || this.state === 'countdown' ? i === this.cpIndex : false);
  }

  progressPlayer(ps: number): number {
    return this.lap * this.track.L + this.cpIndex * (this.track.L / this.cps) + Math.min(this.track.L / this.cps, wrapGap(ps - (this.s0 + this.cpIndex * this.track.L / this.cps), this.track.L));
  }

  position(ps: number): number {
    const me = this.progressPlayer(ps);
    let place = 1;
    for (const r of this.rivals) {
      if (r.finishTime && (!this.playerTime || r.finishTime < this.playerTime)) place++;
      else if (!r.finishTime && !this.playerTime && r.sTotal - this.s0 > me) place++;
    }
    return place;
  }

  // returns a result when the race is over
  update(dt: number, player: PlayerInfo, traffic: AICar[]): RaceResult | null {
    if (this.state === 'idle') return null;
    const tr = this.track, L = tr.L;
    if (this.state === 'countdown') {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      const after = Math.ceil(this.countdown);
      if (after !== before) this.onBeep?.(after > 0 ? 660 : 1320);
      if (this.countdown <= 0) { this.state = 'racing'; this.showGate(); }
    } else {
      this.timer += dt;
    }

    // rivals
    for (const r of this.rivals) {
      if (this.state === 'countdown') { r.place(tr); continue; }
      const raced = r.sTotal - this.s0;
      const done = raced >= this.laps * L;
      if (done && !r.finishTime) { r.finishTime = this.timer; this.finishedOrder.push(r.name); }
      let target = done ? 12 : r.cruise;
      if (!done) {
        // rubber band
        const gap = raced - this.progressPlayer(player.s);
        if (gap < -60) target *= 1.12; else if (gap > 140) target *= 0.92;
        let k = 0;
        for (const a of [12, 28, 48, 70]) k = Math.max(k, tr.curvAt(r.s + a));
        target = Math.min(target, Math.sqrt(10 / Math.max(k, 1e-4)));
      }
      // traffic / player / other rival in my lane ahead
      const blockers = [...traffic.filter(o => o.dir === 1), ...this.rivals.filter(o => o !== r)];
      const blocked = (d: number, from: number, to: number) => {
        for (const o of blockers) {
          if (Math.abs(o.d - d) > 2.2) continue;
          const g = wrapGap(o.s - r.s, L);
          const gg = g > L / 2 ? g - L : g;
          if (gg > from && gg < to) return o;
        }
        const pg = wrapGap(player.s - r.s, L), pgg = pg > L / 2 ? pg - L : pg;
        if (Math.abs(player.d - d) < 2.4 && pgg > from && pgg < to) return { speed: Math.max(0, player.along) } as AICar;
        return null;
      };
      const ahead = blocked(r.targetD, 0, 30);
      if (ahead && ahead.speed < target) {
        const other = r.targetD > 3.5 ? LANES[0] : LANES[1];
        if (!blocked(other, -9, 26)) r.targetD = other;
        else target = Math.min(target, ahead.speed);
      }
      r.speed += Math.max(-10 * dt, Math.min(4.2 * dt * (r.speed < 20 ? 1.3 : 1), target - r.speed));
      r.s = tr.wrap(r.s + r.speed * dt);
      r.sTotal += r.speed * dt;
      r.d += (r.targetD - r.d) * Math.min(1, dt * 2.2);
      r.spin += r.speed / r.model.spec.rw * dt;
      r.place(tr);
    }

    // player checkpoints
    if (this.state === 'racing') {
      const cpS = this.s0 + (this.cpIndex + 1) * L / this.cps;
      if (wrapGap(player.s - cpS, L) < 30 && Math.abs(player.d) < 14) {
        this.cpIndex++;
        this.onBeep?.(990);
        if (this.cpIndex >= this.cps) {
          this.cpIndex = 0;
          this.lap++;
          const lt = this.timer - this.lapStart;
          this.bestLap = this.bestLap ? Math.min(this.bestLap, lt) : lt;
          this.lapStart = this.timer;
          if (this.lap >= this.laps) {
            this.playerTime = this.timer;
            this.finishedOrder.push('Anda');
            this.state = 'done';
            this.doneTimer = 0;
          }
        }
        this.showGate();
      }
      // arrow toward next gate
      const next = tr.posAt(this.s0 + (this.cpIndex + 1) * L / this.cps, 0, new Vector3());
      this.arrow.visible = true;
      const ay = Math.atan2(next.x - player.pos.x, next.z - player.pos.z);
      this.arrow.position.set(player.pos.x + Math.sin(ay) * 4, 2.1 + Math.sin(this.timer * 4) * 0.08, player.pos.z + Math.cos(ay) * 4);
      this.arrow.rotation.y = ay;
    }

    if (this.state === 'done') {
      this.arrow.visible = false;
      this.gates.forEach(g => g.visible = false);
      this.doneTimer += dt;
      const allIn = this.rivals.every(r => r.finishTime);
      if (allIn || this.doneTimer > 12) {
        const rest = this.rivals.filter(r => !r.finishTime).sort((a, b) => b.sTotal - a.sTotal).map(r => r.name);
        const order = [...this.finishedOrder, ...rest];
        const place = order.indexOf('Anda') + 1;
        const reward = [2500, 1200, 500][place - 1] ?? 0;
        const res = { place, reward, time: this.playerTime, order };
        this.state = 'idle';
        setTimeout(() => this.rivals.forEach(r => r.model.root.visible = false), 4000);
        return res;
      }
    }
    return null;
  }

  // distance in metres to the start trigger (for the prompt)
  nearStart(p: Vector3): boolean {
    return p.distanceTo(this.world.raceTrigger) < 10;
  }
}

export function fmtTime(t: number): string {
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}
