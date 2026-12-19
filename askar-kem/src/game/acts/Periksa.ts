import { BackSide, BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, PointLight } from 'three';
import { Activity, Ctx, Result, clamp, el } from '../Activity';
import { camoTex, wallTex } from '../../world/Textures';
import { CHAIN } from '../Career';
import { Soldier, SKINS } from '../../player/Soldier';

// Saturday barrack inspection: prepare your bed space before the RSM walks in, then he checks four things at random.
type Task = { id: string; label: string; secs: number; good: string; bad: string };
const TASKS: Task[] = [
  { id: 'katil', label: 'Kemas katil: cadar tegang, sudut 45°', secs: 5, good: 'Katil kemas, cadar tegang.', bad: 'Cadar berkedut! Tarik balik sampai tegang.' },
  { id: 'selimut', label: 'Lipat selimut ikut ukuran', secs: 4, good: 'Selimut berlipat segi empat tepat.', bad: 'Selimut macam bantal busuk. Lipat semula!' },
  { id: 'kasut', label: 'Gilap kasut but sampai berkilat', secs: 5, good: 'But berkilat, boleh cermin muka.', bad: 'But berdebu! Ini kasut askar ke kasut kebun?' },
  { id: 'loker', label: 'Susun loker ikut susunan standard', secs: 5, good: 'Loker tersusun ikut standard.', bad: 'Loker bersepah. Susun ikut gambar rajah!' },
  { id: 'celoreng', label: 'Seterika celoreng, lipatan tajam', secs: 4, good: 'Celoreng licin, lipatan tajam.', bad: 'Celoreng renyuk! Seterika semula.' },
  { id: 'lantai', label: 'Sapu & mop lantai bawah katil', secs: 4, good: 'Lantai bersih.', bad: 'Ada habuk bawah katil!' },
  { id: 'diri', label: 'Cukur muka & rapikan rambut', secs: 3, good: 'Penampilan diri kemas.', bad: 'Rambut panjang, misai tak dicukur. Gunting hari ini juga!' },
];
const PREP = 22;
const OX = 420, OZ = 420; // the room is built away from the camp

export class PeriksaAct implements Activity {
  readonly id = 'periksa' as const;
  readonly name = 'Pemeriksaan berek';
  ownsCamera = true;
  private room = new Group();
  private light = new PointLight(0xfff2dc, 14, 14, 1.4);
  private box!: HTMLElement;
  private t = 0;
  private doing: Task | null = null;
  private prog: Record<string, number> = {};
  private phase: 'prep' | 'check' | 'done' = 'prep';
  private checks: Task[] = [];
  private ci = 0;
  private ct = 0;
  private passed = 0;
  private notes: string[] = [];
  private vis: Record<string, { messy: Mesh; neat: Mesh }> = {};
  private boots: Mesh[] = [];
  private rsm: Soldier | null = null;

  constructor(private c: Ctx) {}

  private build(): void {
    const g = this.room; g.position.set(OX, 0, OZ);
    const wall = new MeshStandardMaterial({ map: wallTex('#ece4cc', '#3f6a46', false), side: BackSide, roughness: 0.9 });
    const roomM = new Mesh(new BoxGeometry(8, 3.4, 7), wall); roomM.position.y = 1.7; g.add(roomM);
    const floor = new Mesh(new PlaneGeometry(8, 7), new MeshStandardMaterial({ color: 0x8a7f6a, roughness: 0.5, metalness: 0.05 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; g.add(floor);
    const iron = new MeshStandardMaterial({ color: 0x2f3b2a, roughness: 0.5, metalness: 0.5 });
    // steel bed
    const frame = new Mesh(new BoxGeometry(0.95, 0.08, 2.0), iron); frame.position.set(-1.6, 0.45, 0); g.add(frame);
    for (const [x, z] of [[-2.05, -0.95], [-1.15, -0.95], [-2.05, 0.95], [-1.15, 0.95]]) { const leg = new Mesh(new CylinderGeometry(0.025, 0.025, 0.9, 6), iron); leg.position.set(x, 0.45, z); g.add(leg); }
    const mattress = new Mesh(new BoxGeometry(0.9, 0.14, 1.9), new MeshStandardMaterial({ color: 0x3e5a3a, roughness: 1 })); mattress.position.set(-1.6, 0.56, 0); g.add(mattress);
    const sheet = new MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.9 });
    const neatSheet = new Mesh(new BoxGeometry(0.92, 0.02, 1.9), sheet); neatSheet.position.set(-1.6, 0.64, 0); g.add(neatSheet);
    const messySheet = new Mesh(new BoxGeometry(0.9, 0.1, 1.2), sheet); messySheet.position.set(-1.55, 0.68, 0.2); messySheet.rotation.set(0.08, 0.3, 0.05); g.add(messySheet);
    this.vis.katil = { messy: messySheet, neat: neatSheet };
    const blanketM = new MeshStandardMaterial({ color: 0x4d5a3a, roughness: 1 });
    const neatB = new Mesh(new BoxGeometry(0.6, 0.18, 0.35), blanketM); neatB.position.set(-1.6, 0.74, -0.7); g.add(neatB);
    const messyB = new Mesh(new BoxGeometry(0.85, 0.08, 0.9), blanketM); messyB.position.set(-1.6, 0.7, 0.4); messyB.rotation.y = 0.5; g.add(messyB);
    this.vis.selimut = { messy: messyB, neat: neatB };
    // locker
    const lock = new Mesh(new BoxGeometry(0.9, 1.9, 0.55), iron); lock.position.set(-3.2, 0.95, -2.6); g.add(lock);
    const doorN = new Mesh(new BoxGeometry(0.88, 1.8, 0.03), new MeshStandardMaterial({ color: 0x3a4a33, roughness: 0.4, metalness: 0.5 })); doorN.position.set(-3.2, 0.95, -2.31); g.add(doorN);
    const doorO = doorN.clone(); doorO.position.set(-3.75, 0.95, -1.9); doorO.rotation.y = 1.4; g.add(doorO);
    const junk = new Mesh(new BoxGeometry(0.5, 0.3, 0.4), new MeshStandardMaterial({ color: 0x6b5a3a })); junk.position.set(-3.0, 0.15, -2.0); junk.rotation.y = 0.4; doorO.add(junk); junk.position.set(0.4, -0.8, 0.3);
    this.vis.loker = { messy: doorO, neat: doorN };
    // boots on the floor at the foot of the bed
    for (const x of [-1.75, -1.45]) {
      const b = new Mesh(new BoxGeometry(0.12, 0.22, 0.3), new MeshStandardMaterial({ color: 0x3a3530, roughness: 0.95, metalness: 0 }));
      b.position.set(x, 0.11, 1.25); g.add(b); this.boots.push(b);
    }
    // uniform hanging on the locker side
    const hang = new MeshStandardMaterial({ map: camoTex(), roughness: 1 });
    const neatU = new Mesh(new BoxGeometry(0.5, 0.7, 0.04), hang); neatU.position.set(-2.6, 1.3, -2.3); g.add(neatU);
    const messyU = new Mesh(new BoxGeometry(0.55, 0.12, 0.45), hang); messyU.position.set(-1.6, 0.72, 0.85); messyU.rotation.y = -0.4; g.add(messyU);
    this.vis.celoreng = { messy: messyU, neat: neatU };
    const dust = new Mesh(new PlaneGeometry(1.2, 1.0), new MeshStandardMaterial({ color: 0x5a4c3a, roughness: 1, transparent: true, opacity: 0.6 }));
    dust.rotation.x = -Math.PI / 2; dust.position.set(-1.6, 0.02, 0); g.add(dust);
    const clean = new Mesh(new PlaneGeometry(0.01, 0.01)); clean.visible = false; g.add(clean);
    this.vis.lantai = { messy: dust, neat: clean };
    // next bed (neighbour's, already neat) for depth
    const f2 = frame.clone(); f2.position.x = 1.6; g.add(f2);
    const m2 = mattress.clone(); m2.position.x = 1.6; g.add(m2);
    const s2 = neatSheet.clone(); s2.position.x = 1.6; g.add(s2);
    const b2 = neatB.clone(); b2.position.x = 1.6; g.add(b2);
    // RSM with his pace stick appears at the door during the check
    const rsm = new Soldier(this.c.scene, SKINS[2], 0x23381c);
    rsm.setTab(false); rsm.place(OX + 0.4, OZ + 2.6, Math.PI); rsm.pose = 'sedia'; rsm.root.visible = false;
    const stick = new Mesh(new CylinderGeometry(0.012, 0.012, 0.85, 6), new MeshStandardMaterial({ color: 0x6b3f1f, roughness: 0.4 }));
    stick.position.set(-0.32, 0.55, 0.1); stick.rotation.x = 0.5; rsm.root.add(stick);
    this.rsm = rsm;
    this.light.position.set(0, 3.1, 0); g.add(this.light);
    this.c.scene.add(g);
  }

  begin(): void {
    this.c.sfx.talk(this.c.save.gender === 'P' ? 'f_siap' : 'a_siap', 0.9);
    this.build();
    for (const t of TASKS) this.prog[t.id] = 0;
    this.apply();
    const c = this.c;
    c.player.root.visible = false;
    c.camera.position.set(OX + 2.6, 1.75, OZ + 2.7); c.camera.lookAt(OX - 0.9, 0.75, OZ - 0.4);
    this.box = el(`<div class="act-periksa card"></div>`);
    c.hud.appendChild(this.box);
    this.render();
    c.toast(`SMR ${CHAIN[4].name.split(' ')[0]} akan masuk dalam ${PREP} saat. Kemaskan ruang katil anda!`);
  }

  private apply(): void {
    for (const [id, v] of Object.entries(this.vis)) { const ok = this.prog[id] >= 1; v.messy.visible = !ok; v.neat.visible = ok || id === 'loker'; if (id === 'loker') v.neat.visible = ok; }
    const shine = this.prog.kasut >= 1;
    for (const b of this.boots) { const m = b.material as MeshStandardMaterial; m.color.setHex(shine ? 0x0c0c0c : 0x3a3530); m.roughness = shine ? 0.12 : 0.95; m.metalness = shine ? 0.3 : 0; }
  }

  private render(): void {
    if (this.phase === 'prep') {
      const left = Math.max(0, PREP - this.t);
      this.box.innerHTML = `<small class="kicker">Pemeriksaan Berek · Hari Sabtu</small><h3>Persiapan: ${left.toFixed(0)} saat lagi</h3>
        <p class="hint">Klik satu tugas dan tunggu ia siap. Masa tak cukup untuk semua, jadi pilih dengan bijak. SMR akan periksa 4 perkara secara rawak.</p>
        <div class="tasks">${TASKS.map((t, k) => {
          const p = this.prog[t.id];
          return `<button data-k="${k}" class="${p >= 1 ? 'ok' : this.doing === t ? 'on' : ''}"><span>${k + 1}. ${t.label} <em>${t.secs}s</em></span><i style="width:${Math.round(p * 100)}%"></i></button>`;
        }).join('')}</div>`;
      this.box.querySelectorAll<HTMLButtonElement>('[data-k]').forEach(b => b.onclick = () => this.pick(Number(b.dataset.k)));
    } else {
      this.box.innerHTML = `<small class="kicker">SMR sedang memeriksa</small><h3>"Berdiri tegak di hujung katil!"</h3>
        <ul class="notes">${this.notes.map(n => `<li>${n}</li>`).join('')}</ul>`;
    }
  }

  private pick(k: number): void {
    const t = TASKS[k];
    if (this.phase !== 'prep' || !t || this.prog[t.id] >= 1) return;
    this.doing = t; this.c.sfx.beep(); this.render();
  }

  update(dt: number): Result | null {
    const c = this.c;
    for (let k = 0; k < TASKS.length; k++) if (c.input.pressed('Digit' + (k + 1))) this.pick(k);
    if (this.phase === 'prep') {
      this.t += dt;
      if (this.doing) {
        this.prog[this.doing.id] = Math.min(1, this.prog[this.doing.id] + dt / this.doing.secs);
        if (this.prog[this.doing.id] >= 1) { c.sfx.ok(); this.doing = null; this.apply(); }
      }
      if (Math.floor(this.t * 4) !== Math.floor((this.t - dt) * 4)) this.render();
      if (this.t >= PREP) {
        this.phase = 'check'; this.doing = null;
        const pool = [...TASKS].sort(() => Math.random() - 0.5); this.checks = pool.slice(0, 4);
        c.sfx.whistle(); c.sfx.say('Bilik, sedia!');
        if (this.rsm) this.rsm.root.visible = true;
        this.notes = []; this.ct = 1.2; this.render();
      }
      return null;
    }
    if (this.phase === 'check') {
      this.ct -= dt;
      if (this.rsm) { const r = this.rsm, tz = OZ + 2.4 - Math.min(1, this.ci / 4) * 2.6, tx = OX - 0.5; r.move(dt, (tx - r.pos.x) * 0.6, (tz - r.pos.z) * 0.6, false, null); if (Math.abs(tz - r.pos.z) < 0.1) { r.targetHeading = -Math.PI / 2; r.turnToward(dt, 4); } r.sync(dt); }
      if (this.ct <= 0) {
        if (this.ci < this.checks.length) {
          const t = this.checks[this.ci++];
          const ok = this.prog[t.id] >= 1;
          if (ok) { this.passed++; c.sfx.ok(); } else c.sfx.bad();
          this.notes.push(`${ok ? '✓' : '✗'} ${ok ? t.good : t.bad}`);
          this.render(); this.ct = 1.6;
        } else { this.phase = 'done'; this.ct = 1.2; }
      }
      return null;
    }
    this.ct -= dt;
    if (this.ct > 0) return null;
    const score = Math.round(clamp(this.passed * 25, 0, 100));
    const verdict = score === 100 ? 'Ruang katil terbaik platun!' : score >= 75 ? 'Lulus pemeriksaan' : score >= 50 ? 'Lulus dengan teguran' : 'Gagal pemeriksaan: periksa semula petang ini';
    return {
      score, title: verdict, lines: this.notes,
      stats: { disiplin: Math.round((score - 50) / 8) },
      medal: score === 100 && Math.random() < 0.5 ? 'Berek Terkemas' : undefined,
      energy: 8,
    };
  }

  end(): void {
    this.c.scene.remove(this.room);
    if (this.rsm) this.c.scene.remove(this.rsm.root);
    this.c.player.root.visible = true;
  }
}
