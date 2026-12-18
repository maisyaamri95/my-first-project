import { Vector3 } from 'three';
import {
  CarSpec, Tuning, torqueAt, redlineOf, massOf, gripOf, rollFactor, brakeForce,
} from './TuningData';

export interface DriveInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (right) .. 1 (left)
  handbrake: boolean;
  shiftUp: boolean;
  shiftDown: boolean;
}

const G = 9.81;
const IDLE = 900;

// Arcade-leaning bicycle model with tyre slip angles, a friction limit per
// axle, a gearbox, and spring-damper body roll / pitch / bounce for visuals.
// Frame: x forward, y left, positive yaw = turning left.
export class CarPhysics {
  pos = new Vector3();
  heading = 0;
  vx = 0;
  vy = 0;
  yawRate = 0;
  steerAngle = 0;
  rpm = IDLE;
  gear = 1;
  reverse = false;
  shiftTimer = 0;
  wheelSpin = 0; // accumulated wheel rotation (rad)
  throttle = 0;
  boost = 0;
  slipRear = 0;
  slipFront = 0;
  wheelspin = 0;
  latAcc = 0;
  roll = 0; rollV = 0;
  pitch = 0; pitchV = 0;
  bounce = 0; bounceV = 0;
  surfaceGrip = 1;
  surfaceDrag = 0;
  frozen = false;
  lastShift = 0; // +1 / -1 for audio
  limiter = false;

  constructor(public spec: CarSpec, public tune: Tuning) {}

  get speed(): number { return Math.hypot(this.vx, this.vy); }
  get kmh(): number { return Math.abs(this.vx) * 3.6; }

  place(x: number, z: number, heading: number): void {
    this.pos.set(x, 0, z);
    this.heading = heading;
    this.vx = this.vy = this.yawRate = 0;
    this.gear = 1;
    this.rpm = IDLE;
    this.reverse = false;
  }

  step(dt: number, inp: DriveInput): void {
    const spec = this.spec, t = this.tune;
    const m = massOf(spec, t);
    const L = spec.wb, a = L * 0.46, b = L - a; // CoG a bit forward
    const Iz = m * (a * a + b * b) * 0.85;
    const rw = spec.rw;
    const grip = gripOf(t);
    const rl = redlineOf(spec, t);
    const ratios = spec.gears;
    this.lastShift = 0;

    if (this.frozen) inp = { throttle: inp.throttle, brake: 1, steer: 0, handbrake: false, shiftUp: false, shiftDown: false };

    // ---- steering (less lock at speed) ----
    const maxSteer = 0.62 / (1 + Math.abs(this.vx) / 20);
    const target = inp.steer * maxSteer;
    this.steerAngle += (target - this.steerAngle) * Math.min(1, dt * 9);
    const d = this.steerAngle;

    // ---- forward / reverse selection ----
    let throttle = inp.throttle, brake = inp.brake;
    if (!this.reverse && this.vx < 0.6 && brake > 0.1 && throttle < 0.05) this.reverse = true;
    if (this.reverse && throttle > 0.05 && this.vx > -0.6) this.reverse = false;
    if (this.reverse) { const th = brake; brake = throttle; throttle = th; }
    if (this.frozen) { brake = 1; }
    this.throttle = throttle;

    // ---- gearbox ----
    this.shiftTimer = Math.max(0, this.shiftTimer - dt);
    const ratio = this.reverse ? 3.2 : ratios[this.gear - 1];
    const fd = t.finalDrive;
    const wheelRpm = Math.abs(this.vx) / rw * 60 / (2 * Math.PI);
    let target_rpm = wheelRpm * ratio * fd;
    // clutch slip in first / reverse so the car can pull away
    if (this.gear === 1 || this.reverse) target_rpm = Math.max(target_rpm, IDLE + throttle * 3000);
    target_rpm = Math.max(IDLE, target_rpm);
    if (this.frozen) target_rpm = IDLE + throttle * (rl - IDLE);
    this.rpm += (target_rpm - this.rpm) * Math.min(1, dt * 12);
    this.limiter = this.rpm >= rl;
    if (this.rpm > rl + 150) this.rpm = rl + 150;

    if (!this.reverse && this.shiftTimer <= 0) {
      if (t.manual) {
        if (inp.shiftUp && this.gear < ratios.length) { this.gear++; this.shiftTimer = 0.18; this.lastShift = 1; }
        if (inp.shiftDown && this.gear > 1) { this.gear--; this.shiftTimer = 0.18; this.lastShift = -1; }
      } else {
        if (this.rpm > rl - 200 && this.gear < ratios.length && throttle > 0.3) { this.gear++; this.shiftTimer = 0.28; this.lastShift = 1; }
        else if (this.gear > 1) {
          const down = wheelRpm * ratios[this.gear - 2] * fd;
          if (down < rl * 0.62 && this.rpm < rl * 0.45) { this.gear--; this.shiftTimer = 0.2; this.lastShift = -1; }
        }
      }
    }

    // ---- engine force ----
    const eng = torqueAt(spec, t, Math.max(this.rpm, 1000));
    this.boost += ((throttle > 0.4 ? eng.boost : 0) - this.boost) * Math.min(1, dt * 3);
    let drive = 0;
    if (this.shiftTimer <= 0 && !this.limiter) {
      drive = throttle * eng.torque * ratio * fd * 0.85 / rw;
      if (this.reverse) drive = -drive * 0.6;
    }
    if (this.frozen) drive = 0;

    // ---- axle loads with weight transfer ----
    const ax0 = drive / m;
    const transfer = Math.max(-0.2, Math.min(0.2, ax0 * 0.5 / (G * L)));
    const Nf = m * G * (b / L - transfer), Nr = m * G * (a / L + transfer);
    const muSurf = this.surfaceGrip;
    const downforce = t.wing ? Math.min(0.12, Math.abs(this.vx) / 40 * 0.12) : 0;
    let muF = (grip.front + downforce * 0.6) * muSurf;
    let muR = (grip.rear + downforce) * muSurf;

    // traction limit on the driven axle
    const Ndriven = spec.drive === 'FWD' ? Nf : Nr;
    const muDriven = spec.drive === 'FWD' ? muF : muR;
    const maxTrac = muDriven * Ndriven * 1.05;
    this.wheelspin = 0;
    if (Math.abs(drive) > maxTrac) {
      this.wheelspin = Math.min(1, (Math.abs(drive) - maxTrac) / maxTrac);
      drive = Math.sign(drive) * maxTrac;
    }
    // RWD: using traction for drive leaves less for cornering (power oversteer)
    if (spec.drive === 'RWD') muR *= 1 - 0.55 * Math.min(1, Math.abs(drive) / maxTrac) * Math.min(1, throttle * 1.2) - 0.25 * this.wheelspin;
    if (inp.handbrake) muR *= 0.42;

    // ---- longitudinal resistances ----
    let bForce = brakeForce(t, m) * brake + (inp.handbrake ? m * 3.5 : 0);
    const drag = (spec.cd + (t.wing ? 0.04 : 0)) * this.vx * Math.abs(this.vx);
    const roll = m * G * 0.015 * Math.sign(this.vx) * Math.min(1, Math.abs(this.vx));
    const off = this.surfaceDrag * this.vx;

    // ---- integrate in sub-steps ----
    const steps = 4, h = dt / steps;
    const Cf = m * G * 9, Cr = m * G * 10;
    let latAcc = 0, slipF = 0, slipR = 0;
    for (let i = 0; i < steps; i++) {
      const vxs = Math.max(Math.abs(this.vx), 2.5);
      const sgn = this.vx >= 0 ? 1 : -1;
      const af = Math.atan2(this.vy + a * this.yawRate, vxs) - d * sgn;
      const ar = Math.atan2(this.vy - b * this.yawRate, vxs);
      const Ff = Math.max(-muF * Nf, Math.min(muF * Nf, -Cf * af));
      const Fr = Math.max(-muR * Nr, Math.min(muR * Nr, -Cr * ar));
      slipF = af; slipR = ar;
      // brakes can't push the car backwards
      const bMax = Math.abs(this.vx) * m / h;
      const fb = -Math.sign(this.vx) * Math.min(bForce, bMax);
      const Fx = drive + fb - drag - roll - off - Ff * Math.sin(d);
      const Fy = Ff * Math.cos(d) + Fr;
      latAcc = Fy / m;
      this.vx += (Fx / m + this.yawRate * this.vy) * h;
      this.vy += (Fy / m - this.yawRate * this.vx) * h;
      this.yawRate += (a * Ff * Math.cos(d) - b * Fr) / Iz * h;
      // low-speed: blend to a kinematic model so it doesn't jitter
      const blend = Math.max(0, 1 - Math.abs(this.vx) / 3);
      if (blend > 0) {
        this.vy *= 1 - Math.min(1, h * 12 * blend);
        const kin = this.vx * Math.tan(d) / L;
        this.yawRate += (kin - this.yawRate) * Math.min(1, h * 15 * blend);
      }
      // arcade stability: pull yaw toward what the steering asks for, weaker
      // while the handbrake is on and on drift tyres so slides can be held
      if (Math.abs(this.vx) > 3) {
        const lim = ((muF + muR) / 2) * G / Math.abs(this.vx) * 1.15;
        const want = Math.max(-lim, Math.min(lim, this.vx * Math.tan(d) / L));
        const k = inp.handbrake ? 0.4 : t.tire === 'drift' ? 1.6 : 2.6;
        this.yawRate += (want - this.yawRate) * Math.min(1, h * k);
        if (!inp.handbrake) this.vy *= 1 - h * (t.tire === 'drift' ? 0.35 : 0.8);
      }
      this.yawRate = Math.max(-3, Math.min(3, this.yawRate));
    }
    if (throttle < 0.05 && Math.abs(this.vx) < 0.3 && brake > 0) this.vx = 0;
    this.latAcc = latAcc;
    this.slipFront = Math.abs(slipF);
    this.slipRear = Math.abs(slipR) * Math.min(1, Math.abs(this.vx) / 6);

    // ---- move ----
    this.heading += this.yawRate * dt;
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    // forward = (sin h, cos h), left = (cos h, -sin h)
    this.pos.x += (s * this.vx + c * this.vy) * dt;
    this.pos.z += (c * this.vx - s * this.vy) * dt;

    this.wheelSpin += (this.vx / rw) * dt * (1 + this.wheelspin * 1.5);

    // ---- body motion (visual) ----
    const rf = rollFactor(t);
    const rollT = Math.max(-0.12, Math.min(0.12, latAcc * 0.011 * rf));
    this.rollV += ((rollT - this.roll) * 120 * (1.2 - rf * 0.4) - this.rollV * 12) * dt;
    this.roll += this.rollV * dt;
    const axAcc = (drive - bForce * Math.sign(this.vx) * (Math.abs(this.vx) > 0.5 ? 1 : 0)) / m;
    const pitchT = Math.max(-0.07, Math.min(0.07, -axAcc * 0.006 * rf));
    this.pitchV += ((pitchT - this.pitch) * 100 - this.pitchV * 11) * dt;
    this.pitch += this.pitchV * dt;
    this.bounceV += (-this.bounce * 160 * (1.3 - rf * 0.5) - this.bounceV * 9) * dt;
    this.bounce += this.bounceV * dt;
  }

  kick(amount: number): void { this.bounceV += amount; }

  // world-space velocity
  velocity(out: { x: number; z: number }): void {
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    out.x = s * this.vx + c * this.vy;
    out.z = c * this.vx - s * this.vy;
  }
  setVelocity(x: number, z: number): void {
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    this.vx = s * x + c * z;
    this.vy = c * x - s * z;
  }
  // bounce off a surface with outward normal (nx, nz)
  hit(nx: number, nz: number, restitution = 0.25): number {
    const v = { x: 0, z: 0 };
    this.velocity(v);
    const vn = v.x * nx + v.z * nz;
    if (vn >= 0) return 0;
    v.x -= (1 + restitution) * vn * nx;
    v.z -= (1 + restitution) * vn * nz;
    v.x *= 0.85; v.z *= 0.85;
    this.setVelocity(v.x, v.z);
    this.yawRate *= 0.5;
    return -vn;
  }
}
