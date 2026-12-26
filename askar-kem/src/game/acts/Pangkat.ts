import { CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';
import { Activity, Ctx, Result, clamp, el, padBtn } from '../Activity';
import { Soldier, SKINS } from '../../player/Soldier';
import { drawInsignia } from '../../ui/Insignia';
import { RANKS, beretOf } from '../Career';

// Majlis Pemakaian Pangkat: after passing the promotion board the player is called out of the
// rank, marches up to the Commanding Officer, halts on the mark, salutes, has the new rank
// slides put on, shakes hands, salutes again, turns right and marches back. All names fictional.

type Stage = 'brief' | 'panggil' | 'maju' | 'hormat1' | 'pasang' | 'salam' | 'hormat2' | 'pusing' | 'balik' | 'tamat';

export function slideTex(path: 'pegawai' | 'llp', rank: number): CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  drawInsignia(cv, path, rank);
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; return t;
}

export class PangkatAct implements Activity {
  readonly id = 'pangkat' as const;
  readonly name = 'Majlis Pemakaian Pangkat';
  ownsCamera = true;
  private stage: Stage = 'brief';
  private t = 0;
  private extra = new Group();
  private line: Soldier[] = [];
  private crowd: Soldier[] = [];
  private co!: Soldier;
  private rsm!: Soldier;
  private hintEl!: HTMLElement;
  private guide!: HTMLElement;
  private pend: string[] = [];
  private oldTex!: CanvasTexture;
  private newTex!: CanvasTexture;
  private camPos = new Vector3();
  private camLook = new Vector3();
  // scoring
  private answered = false;
  private haltD = -1;
  private sal1 = false;
  private sal2 = false;
  private shook = false;
  private turned = false;
  private fidget = 0;
  private said = false;
  private readonly PX = 35;
  private readonly LZ = 55;
  private readonly COZ = 63.5;

  constructor(private c: Ctx) {}

  private get first(): boolean { return this.c.save.rank === 1; }
  private get rankName(): string { return RANKS[this.c.save.path][this.c.save.rank].name; }

  begin(): void {
    const c = this.c, s = c.save;
    c.scene.add(this.extra);
    c.npcs.forEach(n => { n.root.visible = false; });
    const S = this.extra as unknown as import('three').Scene;
    c.player.setDress('istiadat'); c.player.rifle.visible = false;
    c.player.place(this.PX, this.LZ, 0); c.player.pose = 'sedia';
    this.oldTex = slideTex(s.path, s.rank - 1); this.newTex = slideTex(s.path, s.rank);
    c.player.setSlides(this.oldTex);
    // fellow promotees in the front rank and a second rank behind
    for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
      const x = 28.4 + i * 2.2; if (r === 0 && Math.abs(x - this.PX) < 0.5) continue;
      const so = new Soldier(S, SKINS[(i + r) % 3], beretOf(s)); so.setDress('istiadat'); so.place(x, this.LZ - r * 2.2, 0); so.pose = 'sedia';
      if ((i + r) % 5 === 2) so.setFemaleSoldier();
      this.line.push(so);
    }
    // Commanding Officer and the RSM with the tray of slides
    this.co = new Soldier(S, SKINS[1], 0x6a1a2a); this.co.setDress('istiadat'); this.co.place(this.PX, this.COZ, Math.PI); this.co.pose = 'sedia'; this.co.setTab(true);
    this.rsm = new Soldier(S, SKINS[2], beretOf(s)); this.rsm.setDress('istiadat'); this.rsm.place(this.PX + 1.6, this.COZ + 0.4, Math.PI); this.rsm.pose = 'sedia';
    // families watching from the side
    const fam: [number, number, number, number][] = [[0x8a2d5a, 0x2a2a3a, 0xe9d8c4, 1], [0x2d6a8a, 0x3a2a2a, 0x1d1d1d, 1], [0x3a7a3a, 0x2a2a2a, 0xffffff, 0.62], [0xc9a53a, 0x2a2a2a, 0xffffff, 0.6]];
    fam.forEach(([b, k, td, sc], i) => {
      const p = new Soldier(S, SKINS[i % 3]);
      if (sc === 1) p.setWoman(b, k, td); else { p.setDress('pt'); p.setKid(sc); }
      p.place(46 + i * 1.1, 58 + (i % 2) * 0.8, -Math.PI / 2); p.pose = 'bebas'; this.crowd.push(p);
    });
    // white halt mark in front of the CO
    const mark = new Mesh(new PlaneGeometry(0.9, 0.12), new MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.8 }));
    mark.rotation.x = -Math.PI / 2; mark.position.set(this.PX, 0.02, this.COZ - 1.75); this.extra.add(mark);

    this.hintEl = el(`<p class="hint big-hint">Majlis Pemakaian Pangkat <b>${this.rankName}</b>. Tunggu nama anda dipanggil.</p>`); c.hud.appendChild(this.hintEl);
    this.guide = el(`<div class="pjg" hidden style="position:fixed;left:50%;bottom:15%;transform:translateX(-50%);z-index:5"></div>`); c.hud.appendChild(this.guide);
    if (c.input.touch) {
      padBtn(c, 'SAYA!', () => this.pend.push('KeyE'));
      padBtn(c, 'MARA', () => this.pend.push('HoldW'), 'hot');
      padBtn(c, 'HENTI', () => this.pend.push('Space'));
      padBtn(c, 'HORMAT', () => this.pend.push('KeyH'));
      padBtn(c, 'KANAN', () => this.pend.push('KeyD'));
    }
    this.camPos.set(this.PX + 7, 2.4, this.LZ + 12); this.camLook.set(this.PX, 1.3, this.LZ + 3);
    c.sfx.say('Majlis pemakaian pangkat, sedia!');
  }

  private key(code: string): boolean {
    const i = this.pend.indexOf(code); if (i >= 0) { this.pend.splice(i, 1); return true; }
    return this.c.input.pressed(code);
  }
  private hint(h: string): void { this.hintEl.innerHTML = this.c.save.gender === 'P' ? h.replace(/\btuan\b/g, 'puan') : h; }
  private show(kind: 'go' | 'wait' | 'still', key: string, text: string): void {
    this.guide.hidden = false;
    this.guide.className = `pjg ${kind}`;
    const lbl = { go: 'SEKARANG', wait: 'TUNGGU', still: 'JANGAN BERGERAK' }[kind];
    this.guide.innerHTML = `<div class="pjg-t">${lbl}</div><div class="pjg-keys"><span class="lit"><kbd>${key}</kbd>${text}</span></div>`;
  }
  private next(st: Stage): void { this.stage = st; this.t = 0; }

  update(dt: number): Result | null {
    const c = this.c, inp = c.input, p = c.player;
    this.t += dt;
    const hold = inp.down('KeyW') || inp.down('ArrowUp') || inp.joyY < -0.4 || this.pend.includes('HoldW');
    const moveKeys = inp.pressed('KeyW') || inp.pressed('KeyA') || inp.pressed('KeyS');
    let vz = 0;
    const title = this.c.save.gender === 'P' ? 'puan' : 'tuan';

    switch (this.stage) {
      case 'brief':
        if (moveKeys) this.fidget++;
        if (this.t > 3.5) {
          this.next('panggil');
          const nm = `${this.rankName} ${c.save.name}`;
          c.sfx.say(nm); this.hint(`Juruacara: "<b>${nm}!</b>" Jawab dengan lantang.`);
          this.show('go', 'E', `Jawab "Saya, ${title}!"`);
        }
        break;
      case 'panggil':
        if (this.key('KeyE') || this.key('Enter')) {
          this.answered = this.t < 3; c.sfx.talk(c.save.gender === 'P' ? 'f_siap' : 'a_siap', 0.9);
          if (this.answered) c.sfx.ok();
          this.next('maju'); this.hint('Keluar dari barisan dan <b>mara</b> ke hadapan Pegawai Memerintah. Berhenti di <b>garisan putih</b>.');
          this.show('go', 'W', 'Tahan untuk mara · Space untuk henti di garisan');
        } else if (this.t > 4.5) {
          c.sfx.bad(); this.hint('Lambat menjawab! RSM memberi isyarat supaya anda keluar.');
          this.next('maju'); this.show('go', 'W', 'Tahan untuk mara · Space untuk henti di garisan');
        }
        break;
      case 'maju': {
        const d = this.COZ - p.pos.z;
        if (hold && d > 1.05) vz = 0.62;
        if (this.key('Space') || d <= 1.05) {
          this.haltD = d; p.speed = 0; c.sfx.stamp(1);
          const ok = d >= 1.4 && d <= 2.15;
          this.hint(ok ? 'Henti tepat di garisan. Kemas!' : d < 1.4 ? 'Terlalu dekat dengan Pegawai Memerintah!' : 'Berhenti terlalu jauh dari garisan.');
          if (ok) c.sfx.ok(); else c.sfx.bad();
          this.next('hormat1'); this.show('go', 'H', 'Beri tabik hormat');
        }
        break;
      }
      case 'hormat1':
        if (this.key('KeyH') || this.key('KeyE')) { this.sal1 = this.t < 3; p.pose = 'hormat'; c.sfx.stamp(1); if (this.sal1) c.sfx.ok(); }
        if (p.pose === 'hormat' && this.t > 1.2 || this.t > 3.5) {
          if (!this.sal1 && p.pose !== 'hormat') { c.sfx.bad(); this.hint('Anda terlupa memberi hormat!'); }
          p.pose = 'sedia'; this.co.pose = 'sedia';
          this.next('pasang'); this.hint('Pegawai Memerintah memakaikan pangkat baharu di bahu anda. <b>Berdiri tegak, jangan bergerak.</b>');
          this.show('still', '—', 'Berdiri tegak. Jangan tekan apa-apa');
        } else if (p.pose === 'hormat') this.co.pose = 'hormat';
        break;
      case 'pasang':
        if (moveKeys || this.key('KeyH') || this.key('Space')) { this.fidget++; c.sfx.bad(); c.toast('RSM: "Jangan bergerak!"'); }
        // the CO steps in, the RSM offers the tray
        this.walkTo(this.co, this.PX, p.pos.z + 0.75, dt, 0.5);
        this.walkTo(this.rsm, this.PX - 0.95, p.pos.z + 1.0, dt, 0.5);
        if (this.t > 1.6 && this.t < 3.6) this.co.pose = 'naik';
        if (this.t > 2.6 && !this.said) { this.said = true; p.setSlides(this.newTex); c.sfx.cash(); }
        if (this.t > 4.2) {
          this.co.pose = 'sedia';
          this.next('salam'); this.hint(`Pegawai Memerintah: "<b>Tahniah, ${this.rankName} ${c.save.name}.</b> Pikul amanah ini dengan baik." Beliau menghulurkan tangan.`);
          this.show('go', 'E', 'Berjabat tangan');
        }
        break;
      case 'salam':
        if (this.key('KeyE')) { this.shook = this.t < 3.5; if (this.shook) c.sfx.ok(); this.co.pose = 'bebas'; }
        if (this.shook && this.t > 1.2 || this.t > 4) {
          if (!this.shook) { c.sfx.bad(); this.hint('Tangan Pegawai Memerintah dibiarkan tergantung…'); }
          this.next('hormat2'); this.show('go', 'H', 'Undur selangkah dan beri tabik hormat');
          this.hint('Undur selangkah dan beri <b>tabik hormat</b> sekali lagi.');
        }
        break;
      case 'hormat2':
        this.walkTo(this.co, this.PX, this.COZ, dt, 0.5); this.walkTo(this.rsm, this.PX + 1.6, this.COZ + 0.4, dt, 0.5);
        this.co.targetHeading = Math.PI; this.co.turnToward(dt, 5);
        if (this.key('KeyH') || this.key('KeyE')) { this.sal2 = this.t < 3.5; p.pose = 'hormat'; this.co.pose = 'hormat'; c.sfx.stamp(1); if (this.sal2) c.sfx.ok(); }
        if (p.pose === 'hormat' && this.t > 1.4 || this.t > 4) {
          p.pose = 'sedia'; this.co.pose = 'sedia';
          if (!this.sal2) c.sfx.bad();
          c.sfx.say('Ke kanan'); setTimeout(() => c.sfx.say('pusing'), 1200);
          this.next('pusing'); this.hint('"Ke kanan… <b>PUSING!</b>"'); this.show('wait', 'D', 'Tunggu "PUSING", kemudian tekan D');
        }
        break;
      case 'pusing':
        if (this.t > 1.2 && this.guide.className.includes('wait')) this.show('go', 'D', 'Pusing kanan sekarang!');
        if (this.key('KeyD') || this.key('ArrowRight')) {
          this.turned = this.t > 1.0 && this.t < 3.5;
          if (this.turned) c.sfx.ok(); else c.sfx.bad();
          c.sfx.stamp(1); p.targetHeading = -Math.PI / 2; this.next('balik'); this.guide.hidden = true;
          this.hint('Kawad kembali ke barisan. Keluarga bersorak dari tepi padang!'); c.sfx.cheer();
        } else if (this.t > 4) { c.sfx.bad(); p.targetHeading = -Math.PI / 2; this.next('balik'); this.guide.hidden = true; }
        break;
      case 'balik': {
        p.turnToward(dt, 8);
        if (this.t > 0.6 && this.t < 4.5) { const at = this.walkTo(p, this.PX - 1.1, this.LZ + 2, dt, 0.7); if (at) p.targetHeading = 0; }
        if (this.t > 5) { p.targetHeading = 0; p.turnToward(dt, 8); }
        if (this.t > 6) this.next('tamat');
        break;
      }
      case 'tamat': {
        const halt = this.haltD >= 1.4 && this.haltD <= 2.15;
        const score = clamp(20 + (this.answered ? 12 : 0) + (halt ? 16 : this.haltD > 0 ? 6 : 0) + (this.sal1 ? 14 : 0) + (this.shook ? 10 : 0) + (this.sal2 ? 14 : 0) + (this.turned ? 14 : 0) - this.fidget * 6, 0, 100);
        const s = c.save;
        const cer = !this.first ? [] : s.path === 'pegawai'
          ? ['⚔️ <b>Istiadat Pentauliahan Pegawai</b>: ikrar taat setia kepada Raja dan Negara dilafazkan. Kini anda pegawai bertauliah.']
          : ['🎖 <b>Istiadat Tamat Latihan Asas</b>: ikrar taat setia dilafazkan, beret disarungkan, ibu bapa bersorak dari astaka.'];
        return {
          score,
          title: `Kini ${this.rankName}!`,
          lines: [
            ...cer,
            `Jawab panggilan: ${this.answered ? 'lantang dan pantas' : 'lambat'}`,
            `Henti di garisan: ${this.haltD < 0 ? '-' : halt ? 'tepat' : this.haltD < 1.4 ? 'terlalu dekat' : 'terlalu jauh'}`,
            `Tabik hormat: ${(this.sal1 ? 1 : 0) + (this.sal2 ? 1 : 0)}/2 · Jabat tangan: ${this.shook ? 'ya' : 'tidak'} · Pusing kanan: ${this.turned ? 'kemas' : 'salah masa'}`,
            `Bergerak semasa pangkat dipakaikan: ${this.fidget} kali`,
          ],
          stats: { disiplin: score >= 80 ? 2 : score >= 50 ? 1 : 0, kepimpinan: 1 },
          energy: 3,
        };
      }
    }

    // camera: wide from the families' side, close over the CO's shoulder while the slides go on
    const close = this.stage === 'pasang' || this.stage === 'salam' || this.stage === 'hormat1' && p.pos.z > this.COZ - 2.6;
    if (close) { this.camPos.lerp(new Vector3(this.PX + 1.7, 2.45, p.pos.z + 0.15), Math.min(1, dt * 2)); this.camLook.lerp(new Vector3(this.PX, 1.42, p.pos.z + 0.3), Math.min(1, dt * 3)); }
    else if (this.stage === 'maju') { this.camPos.lerp(new Vector3(this.PX + 5, 2.2, p.pos.z - 1.5), Math.min(1, dt * 2)); this.camLook.lerp(new Vector3(this.PX, 1.2, p.pos.z + 2.5), Math.min(1, dt * 3)); }
    else { this.camPos.lerp(new Vector3(this.PX + 7, 2.4, this.LZ + 12), Math.min(1, dt * 1.5)); this.camLook.lerp(new Vector3(this.PX, 1.3, (p.pos.z + this.COZ) / 2), Math.min(1, dt * 2)); }
    c.camera.position.copy(this.camPos); c.camera.lookAt(this.camLook);

    if (this.stage !== 'balik') { p.move(dt, 0, vz, false, null); if (vz) p.marching = true; }
    p.sync(dt);
    for (const s of this.line) { s.move(dt, 0, 0, false, null); s.sync(dt); }
    for (const s of this.crowd) { s.move(dt, 0, 0, false, null); s.sync(dt); }
    if (this.stage !== 'pasang' && this.stage !== 'hormat2') { this.co.move(dt, 0, 0, false, null); this.rsm.move(dt, 0, 0, false, null); }
    this.co.sync(dt); this.rsm.sync(dt);
    this.pend.length = 0;
    return null;
  }

  private walkTo(s: Soldier, x: number, z: number, dt: number, speed: number): boolean {
    const dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { s.move(dt, 0, 0, false, null); return true; }
    s.move(dt, dx / d * speed, dz / d * speed, false, null);
    return false;
  }

  end(): void {
    const c = this.c;
    c.player.setSlides(slideTex(this.c.save.path, this.c.save.rank)); c.player.marching = false;
    this.extra.traverse(o => { const m = o as Mesh; if (m.isMesh) m.geometry.dispose(); });
    this.extra.removeFromParent();
    this.oldTex.dispose(); this.newTex.dispose();
    c.npcs.forEach(n => { n.root.visible = true; });
  }
}
