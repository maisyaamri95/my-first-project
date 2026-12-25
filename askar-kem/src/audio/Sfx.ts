// Sound: recorded voice lines and effects in public/audio (loaded at start),
// with procedural Web Audio sounds and speechSynthesis as the fallback.
import type { Surface } from '../world/Camp';
import { Muzik, type MuzikId } from './Muzik';
import { Latar, type Suasana } from './Suasana';
import { KESAN, Enjin, type JenisEnjin } from './Kesan';
import { UCAP } from './Ucap';
export type { Suasana } from './Suasana';
export type { MuzikId, MuzikId as Muzik } from './Muzik';

/** the independent volume controls */
export type Bas = 'muzik' | 'kesan' | 'suara' | 'suasana' | 'kenderaan';
export const SALURAN: Record<'utama' | Bas, string> = { utama: 'Utama', muzik: 'Muzik', kesan: 'Kesan bunyi', suara: 'Suara dan dialog', suasana: 'Suasana sekitar', kenderaan: 'Kenderaan' };
export type Isipadu = Record<'utama' | Bas, number>;
const ASAL: Isipadu = { utama: 0.8, muzik: 0.55, kesan: 0.9, suara: 1, suasana: 0.8, kenderaan: 0.8 };

const CLIPS = ['c_platun', 'e_sedia', 'c_senang', 'e_diri', 'c_kanan', 'c_kiri', 'c_belakang', 'e_pusing', 'c_hormat', 'e_hormat',
  'kawad_intro', 'bilik_sedia', 'cepat_jalan', 'perlahan_jalan', 'gerak', 'laju',
  'p_kanan', 'p_kiri', 'p_pusing', 'p_hormat', 'p_bahu', 'p_hormatpanji', 'p_senjata', 'p_pandang', 'p_ekanan', 'p_ehadapan',
  'muat', 'tembak', 'henti_tembak', 'para_berdiri', 'para_pergi', 'hafal', 'loceng',
  'henti_pas', 'silakan', 'polis_lesen', 'polis_laju', 'cheer', 'door', 'bugle',
  'b_tikam', 'b_puntung', 'b_cabut', 'u_mula', 'u_turun', 'u_tamat', 'u_bagus', 'u_lagi', 'r_beret', 'r_lambat', 'r_gerak',
  'a_pagi', 'a_petang', 'a_baik', 'a_siap', 'a_salam', 'a_makan', 'a_penat',
  'v_salam', 'v_bangga', 'v_teruskan', 'v_nama', 'v_surai', 'rd_1', 'rd_2', 'rd_3', 'rd_4',
  'uz_salam', 'uz_hadir', 'uz_solat', 'kt_masuk', 'kt_terima', 'kt_abang', 'k_ayah', 'k_askar',
  'm_pagi_p', 'm_petang_p', 'a_salam_k', 'f_pagi_t', 'f_petang_t', 'f_pagi_p', 'f_petang_p', 'f_baik', 'f_siap'] as const;
export type Clip = typeof CLIPS[number];
/** spoken text (normalised) -> clip; 'p:' marks the parade commander's voice */
const LINES: Record<string, Clip> = {
  'platun': 'c_platun', 'sedia': 'e_sedia', 'senang': 'c_senang', 'diri': 'e_diri', 'ke kanan': 'c_kanan', 'ke kiri': 'c_kiri',
  'ke belakang': 'c_belakang', 'pusing': 'e_pusing', 'hadapan beri': 'c_hormat', 'hormat': 'e_hormat',
  'platun bersedia untuk kawad': 'kawad_intro', 'bilik sedia': 'bilik_sedia', 'muat lima butir sedia': 'muat', 'tembak': 'tembak',
  'berhenti tembak': 'henti_tembak', 'berdiri kaitkan tali statik': 'para_berdiri', 'pergi': 'para_pergi', 'hafal nombor ini': 'hafal',
  'tekan loceng kalau mahu berhenti': 'loceng', 'cepat jalan': 'cepat_jalan', 'perlahan jalan': 'perlahan_jalan',
  'gerak gerak jangan berhenti': 'gerak', 'tikam': 'b_tikam', 'pukul puntung': 'b_puntung', 'cabut & undur': 'b_cabut', 'cabut dan undur': 'b_cabut',
  'satu minit mula': 'u_mula', 'tak kira turun penuh': 'u_turun', 'masa tamat': 'u_tamat', 'bagus teruskan': 'u_bagus', 'lagi lagi': 'u_lagi',
  'betulkan beret kamu': 'r_beret', 'kenapa lambat': 'r_lambat', 'cepat cepat gerak': 'r_gerak', 'lagi laju ayuh': 'laju', 'berhenti tunjukkan pas': 'henti_pas', 'baik silakan masuk': 'silakan',
  'p:perbarisan ke kanan': 'p_kanan', 'p:perbarisan ke kiri': 'p_kiri', 'p:pusing': 'p_pusing', 'p:perbarisan hormat': 'p_hormat',
  'p:perbarisan bahu': 'p_bahu', 'p:perbarisan hormat panji-panji': 'p_hormatpanji', 'p:senjata': 'p_senjata',
  'p:perbarisan pandang ke': 'p_pandang', 'p:kanan': 'p_ekanan', 'p:hadapan': 'p_ehadapan',
};
/** clips that are effects, not voices */
const BUNYI = new Set<string>(['cheer', 'door', 'bugle']);
const norm = (t: string) => t.toLowerCase().replace(/[…!.,?]/g, ' ').replace(/\s+/g, ' ').trim();

export class Sfx {
  ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private saluran = {} as Record<Bas, GainNode>; private gemaK: GainNode | null = null; private gemaS: GainNode | null = null; private hantarK: GainNode | null = null; private hantarS: GainNode | null = null;
  /** while set, every sound goes here instead (a point in space) */
  private keluar: AudioNode | null = null; private mz: Muzik | null = null; latar: Latar | null = null; vol: Isipadu = { ...ASAL };
  private jam = 0; private mzAsas: MuzikId | null = null; private mzBabak: MuzikId | null = null; private latarAsas: Suasana | null = null; private latarBabak: Suasana | null = null; private enjinK: Enjin | null = null; private ducT = 0;
  muted = false;
  voice = true;
  private clips = new Map<string, AudioBuffer>();
  private voiceSrc: AudioBufferSourceNode | null = null;

  constructor() { try { const v = JSON.parse(localStorage.getItem('askar_vol') ?? '{}'); for (const k of Object.keys(ASAL) as (keyof Isipadu)[]) if (typeof v[k] === 'number') this.vol[k] = Math.max(0, Math.min(1, v[k])); } catch { /* keep the defaults */ } }
  /** dry output for effects, or the point in space now in use */
  private get dry(): AudioNode { return this.keluar ?? this.saluran.kesan; }
  /** output with the outdoor echo */
  private get gema(): AudioNode { return this.keluar ?? this.gemaK ?? this.saluran.kesan; }
  setVol(k: keyof Isipadu, v: number): void { this.vol[k] = Math.max(0, Math.min(1, v)); try { localStorage.setItem('askar_vol', JSON.stringify(this.vol)); } catch { /* storage blocked */ } this.kemasVol(); }
  private kemasVol(): void { const c = this.ctx; if (!c || !this.master) return; const t = c.currentTime, q = (k: Bas) => this.vol[k] ** 1.6; this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol.utama ** 1.6 * 1.1, t, 0.03); for (const k of ['kesan', 'suara', 'kenderaan'] as Bas[]) this.saluran[k].gain.setTargetAtTime(q(k), t, 0.03); const d = this.ducT > 0; this.saluran.muzik.gain.setTargetAtTime(q('muzik') * (d ? 0.32 : 0.8), t, d ? 0.12 : 0.6); this.saluran.suasana.gain.setTargetAtTime(q('suasana') * (d ? 0.6 : 1), t, 0.25); this.hantarK?.gain.setTargetAtTime(q('kesan'), t, 0.05); this.hantarS?.gain.setTargetAtTime(q('suara'), t, 0.05); }
  /** someone speaks: music and surroundings step back */
  private rendah(s: number): void { const l = this.ducT; this.ducT = Math.max(this.ducT, s); if (l <= 0) this.kemasVol(); }
  /** once per frame: music, surroundings, listener position */
  kemas(dt: number, o: { x: number; y: number; z: number; fx: number; fz: number; hujan: number; teduh: boolean; malam: number }): void {
    this.jam += dt; const c = this.ctx; if (!c) return; if (this.ducT > 0) { this.ducT -= dt; if (this.ducT <= 0) this.kemasVol(); } this.mz?.update(); if (this.latar) { this.latar.malam = o.malam; this.latar.update(dt, this.jam); this.latar.cuaca(o.hujan, o.teduh); }
    const L = c.listener; this.telinga = o; if (L.positionX) { L.positionX.value = o.x; L.positionY.value = o.y; L.positionZ.value = o.z; L.forwardX.value = o.fx; L.forwardZ.value = o.fz; L.forwardY.value = 0; L.upY.value = 1; L.upX.value = 0; L.upZ.value = 0; } else { L.setPosition(o.x, o.y, o.z); L.setOrientation(o.fx, 0, o.fz, 0, 1, 0); }
  }
  private telinga = { x: 0, y: 0, z: 0, fx: 0, fz: 1 }; hrtf = true;
  private titik(x: number, y: number, z: number, ref: number, out: AudioNode): PannerNode { const p = this.ctx!.createPanner(); p.panningModel = this.hrtf ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.15; p.maxDistance = 220; if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); p.connect(out); return p; }
  /** play sounds from a place in the world: sfx.di(x, y, z, () => sfx.step(...)) */
  di(x: number, y: number, z: number, f: () => void, ref = 3, lama = 4.5): void { if (!this.ctx || !this.master || this.muted) return; if (Math.hypot(x - this.telinga.x, z - this.telinga.z) > 90) return; const p = this.titik(x, y, z, ref, this.saluran.kesan), l = this.keluar; this.keluar = p; try { f(); } finally { this.keluar = l; } setTimeout(() => p.disconnect(), lama * 1000); }
  /** ambience event around the listener */
  sekitar(id: string, dx: number, y: number, dz: number, v: number): void { if (!this.ctx || this.muted || !this.latar) return; const p = this.titik(this.telinga.x + dx, y, this.telinga.z + dz, 8, this.saluran.suasana), l = this.keluar; this.keluar = p; try { KESAN[id]?.(this, v); } finally { this.keluar = l; } setTimeout(() => p.disconnect(), 6500); }
  /** a named effect */
  fx(id: string, v = 1): void { if (this.muted || !this.ctx) return; const f = KESAN[id]; if (!f) throw new Error('bunyi ' + id); f(this, v); }
  fxDi(id: string, x: number, y: number, z: number, v = 1, ref = 3): void { this.di(x, y, z, () => this.fx(id, v), ref); }
  klik(): void { this.fx('klik'); }
  /** background music: null returns to the free-roam track set by muzikAsas */
  muzik(id: MuzikId | null): void { this.mzBabak = id; this.mz?.main(id ?? this.mzAsas); }
  muzikAsas(id: MuzikId | null): void { this.mzAsas = id; if (!this.mzBabak) this.mz?.main(id); }
  /** a short tune once, then silence */
  jingle(id: MuzikId): void { this.mz?.main(id, true); }
  get lagu(): MuzikId | null { return this.mz?.id ?? null; }
  suasana(id: Suasana | null): void { this.latarBabak = id; this.latar?.set(id ?? this.latarAsas); }
  suasanaAsas(id: Suasana | null): void { this.latarAsas = id; if (!this.latarBabak) this.latar?.set(id); }
  /** thunder after a flash: far = 0 overhead .. 1 distant */
  guruh(jauh: number): void { if (!this.ctx || this.muted) return; const at = 0.2 + jauh * 2.6, v = 1.1 - jauh * 0.65, l = this.keluar; this.keluar = this.saluran.suasana; if (jauh < 0.4) this.hit(0.16, 2100, 0.4, 0.7 * v, at, 'highpass'); this.thump(42, 1.4, 0.6 * v, at); for (let i = 0; i < 6; i++) this.hit(0.7 + Math.random() * 1.4, 90 + Math.random() * 130, 0.6, (0.75 - i * 0.09) * v, at + i * (0.22 + Math.random() * 0.3), 'lowpass', false, 0.08 + Math.random() * 0.12); this.keluar = l; }
  /** the engine of what you are riding; null stops it */
  enjin(j: JenisEnjin | null, rev = 0, beban = 0, vol = 1): void { const c = this.ctx; if (!c || !this.master) return; if (this.enjinK && this.enjinK.jenis !== j) { this.enjinK.mati(); this.enjinK = null; } if (!j) return; this.enjinK ??= new Enjin(c, j, this.saluran.kenderaan); this.enjinK.set(rev, beban, vol); }
  /** engines of other vehicles, placed in the world; returns a handle to move and stop */
  enjinDi(j: JenisEnjin): { set(x: number, y: number, z: number, rev: number, vol?: number): void; mati(): void } | null { const c = this.ctx; if (!c || !this.master) return null; const p = this.titik(0, 0, 0, 5, this.saluran.kenderaan), e = new Enjin(c, j, p); return { set: (x, y, z, rev, vol = 1) => { if (p.positionX) { const t = c.currentTime; p.positionX.setTargetAtTime(x, t, 0.05); p.positionY.setTargetAtTime(y, t, 0.05); p.positionZ.setTargetAtTime(z, t, 0.05); } else p.setPosition(x, y, z); e.set(rev, 0.4, vol); }, mati: () => { e.mati(); setTimeout(() => p.disconnect(), 1400); } }; }
  /** a line of dialogue: a recorded voice when the line starts with a phrase that was recorded, otherwise silent (the text is on screen) */
  ucap(teks: string, siapa: 'L' | 'P' | 'K' | 'corong' | 'arahan'): boolean {
    if (this.muted || !this.voice || !this.ctx) return false; const n = norm(teks); if (siapa === 'arahan') { const k = LINES[n]; if (k && this.clips.has(k)) { this.say(teks); return true; } } let best = ''; for (const f of Object.keys(UCAP)) if (f.length > best.length && (n === f || n.startsWith(f + ' ')) && UCAP[f][siapa === 'arahan' ? 'L' : siapa]) best = f; if (!best) return false; const pil = UCAP[best][siapa === 'arahan' ? 'L' : siapa]!, c = pil[Math.floor(Math.random() * pil.length)]; return this.talk(c as Clip, siapa === 'corong' ? 0.9 : 1, siapa === 'corong' || siapa === 'arahan');
  }

  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    // a gentle limiter so a gun or thunder never clips
    const had = this.ctx.createDynamicsCompressor(); had.threshold.value = -14; had.ratio.value = 6; had.attack.value = 0.004; had.release.value = 0.22; this.master.connect(had); had.connect(this.ctx.destination);
    for (const k of ['muzik', 'kesan', 'suara', 'suasana', 'kenderaan'] as Bas[]) { const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.master); this.saluran[k] = g; }
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, len);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // outdoor echo: a short slap off the buildings, then a soft tail
    const c = this.ctx, ir = c.createBuffer(2, Math.floor(c.sampleRate * 1.4), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const b = ir.getChannelData(ch);
      for (let i = 0; i < b.length; i++) {
        const t = i / c.sampleRate;
        b[i] = (Math.random() * 2 - 1) * Math.exp(-t * 4.5) * (t < 0.01 ? 0 : 0.5);
        if (Math.abs(t - 0.13 - ch * 0.02) < 0.004) b[i] += (Math.random() * 2 - 1) * 0.9;
      }
    }
    const conv = c.createConvolver(); conv.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.22; conv.connect(wet); wet.connect(this.master);
    this.gemaK = c.createGain(); this.gemaS = c.createGain(); this.hantarK = c.createGain(); this.hantarS = c.createGain(); this.gemaK.connect(this.saluran.kesan); this.gemaK.connect(this.hantarK); this.hantarK.connect(conv); this.gemaS.connect(this.saluran.suara); this.gemaS.connect(this.hantarS); this.hantarS.connect(conv);
    this.mz = new Muzik(c, this.saluran.muzik, this.noise); this.latar = new Latar(this, c, this.saluran.suasana, this.noise); this.kemasVol(); this.mz.main(this.mzBabak ?? this.mzAsas); this.latar.set(this.latarBabak ?? this.latarAsas);
    void this.loadClips();
  }
  private async loadClips(): Promise<void> {
    const c = this.ctx; if (!c) return;
    await Promise.all(CLIPS.map(async n => {
      try {
        const r = await fetch(`./audio/${n}.mp3`); if (!r.ok) return;
        this.clips.set(n, await c.decodeAudioData(await r.arrayBuffer()));
      } catch { /* missing or undecodable: keep the fallback */ }
    }));
  }
  has(n: Clip): boolean { return this.clips.has(n); }
  /** seconds the recorded version of a spoken line lasts (0 when it would use the speech engine) */
  lineLen(text: string): number {
    const panji = text.startsWith('p:'); const t = panji ? text.slice(2) : text;
    const clip = LINES[(panji ? 'p:' : '') + norm(t)];
    return clip ? this.clips.get(clip)?.duration ?? 0 : 0;
  }
  /** a character speaking close by: stops the previous line, no parade echo unless asked */
  talk(n: Clip, vol = 1, echo = false): boolean {
    if (this.muted || !this.voice) return false;
    const c = this.ctx, buf = this.clips.get(n); if (!c || !buf || !this.master) return false;
    try { this.voiceSrc?.stop(); } catch { /* already ended */ }
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; g.gain.value = vol;
    src.connect(g); g.connect(echo && this.gemaS ? this.gemaS : this.saluran.suara); src.start(); this.rendah(buf.duration);
    this.voiceSrc = src; return true;
  }
  /** play a recorded clip; false when it is not loaded (use a fallback) */
  play(n: Clip, vol = 1, rate = 1, at = 0, echo = true, max = 0): boolean {
    const c = this.ctx, buf = this.clips.get(n); if (!c || !buf || !this.master || this.muted) return false;
    const src = c.createBufferSource(), g = c.createGain(); src.buffer = buf; src.playbackRate.value = rate;
    const t = c.currentTime + at; g.gain.setValueAtTime(vol, t);
    src.connect(g); g.connect(BUNYI.has(n) ? (echo ? this.gema : this.dry) : echo && this.gemaS ? this.gemaS : this.saluran.suara); src.start(t); if (!BUNYI.has(n)) this.rendah(buf.duration + at);
    if (max > 0) { g.gain.setValueAtTime(vol, t + max - 0.6); g.gain.linearRampToValueAtTime(0, t + max); src.stop(t + max + 0.05); }
    return true;
  }
  setMuted(m: boolean): void {
    this.muted = m; this.kemasVol();
    if (m) speechSynthesis?.cancel();
  }

  tone(freq: number, len: number, type: OscillatorType = 'sine', vol = 0.2, at = 0, slide = 0): void {
    const c = this.ctx; if (!c || !this.master) return;
    const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + len + 0.05);
  }
  burst(len: number, freq: number, q: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass'): void {
    const c = this.ctx; if (!c || !this.master || !this.noise) return;
    const t = c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(this.dry); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
  }

  /** mud / water splash */
  splash(vol = 0.6): void { this.hit(0.35, 700, 0.7, vol, 0, 'lowpass'); this.hit(0.18, 2200, 1.2, vol * 0.4, 0.05); }
  /** body landing on the ground */
  land(): void { this.thump(70, 0.25, 0.5); this.hit(0.2, 500, 0.8, 0.35); }
  /** parachute flare: pop, then a long hiss */
  flare(): void { this.thump(180, 0.2, 0.4, 0, true); this.hit(4, 3000, 0.3, 0.12, 0.15, 'highpass', true, 0.4); }
  /** radio squelch + click */
  radio(): void { this.hit(0.25, 1800, 2, 0.25, 0, 'bandpass'); this.tone(1200, 0.05, 'square', 0.06, 0.27); }
  /** distant automatic fire */
  burstFire(n = 5): void { for (let i = 0; i < n; i++) { this.hit(0.05, 2800, 0.5, 0.6, i * 0.09, 'highpass'); this.hit(0.3, 800, 0.5, 0.5, i * 0.09 + 0.004, 'bandpass', true); } }
  beep(f = 880, len = 0.12): void { this.tone(f, len, 'square', 0.08); }
  ok(): void { this.tone(880, 0.09, 'triangle', 0.18); this.tone(1320, 0.12, 'triangle', 0.18, 0.08); }
  bad(): void { this.tone(220, 0.25, 'sawtooth', 0.12); }
  cash(): void { this.tone(1320, 0.1, 'triangle', 0.15); this.tone(1760, 0.15, 'triangle', 0.15, 0.09); }
  whistle(long = false): void {
    const c = this.ctx; if (!c || !this.master) return;
    const t = c.currentTime, len = long ? 0.9 : 0.35;
    const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain();
    o.frequency.value = 2700; lfo.frequency.value = 38; lg.gain.value = 120;
    lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.setValueAtTime(0.09, t + len - 0.05); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(this.dry); o.start(t); lfo.start(t); o.stop(t + len); lfo.stop(t + len);
  }
  /** filtered noise hit with its own gain, into the echo bus or dry */
  hit(len: number, freq: number, q: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass', echo = false, attack = 0.002): void {
    const c = this.ctx; if (!c || !this.master || !this.noise) return;
    const t = c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + len);
    s.connect(f); f.connect(g); g.connect(echo ? this.gema : this.dry); s.start(t, Math.random() * 0.8); s.stop(t + attack + len + 0.05);
  }
  thump(freq: number, len: number, vol: number, at = 0, echo = false): void {
    const c = this.ctx; if (!c || !this.master) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(freq * 1.6, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(echo ? this.gema : this.dry); o.start(t); o.stop(t + len + 0.02);
  }
  /** rifle: supersonic crack, muzzle boom, then the echo off the berm */
  shot(): void {
    this.hit(0.05, 3200, 0.5, 1.0, 0, 'highpass');
    this.hit(0.4, 900, 0.5, 0.9, 0.004, 'bandpass', true);
    this.hit(0.7, 260, 0.7, 0.8, 0.002, 'lowpass', true);
    this.thump(70, 0.35, 0.7, 0, true);
    this.hit(1.4, 500, 0.4, 0.14, 0.18, 'bandpass', true, 0.05);
    this.hit(1.8, 350, 0.4, 0.07, 0.55, 'lowpass', false, 0.1);
  }
  private stepN = 0;
  /** one boot footstep: heel strike, then the sole roll, coloured by the ground */
  step(run: boolean, surf: Surface = 'hard', vol = 1): void {
    const v = (run ? 1.35 : 1) * vol * (0.85 + Math.random() * 0.3), p = 0.9 + Math.random() * 0.2;
    this.stepN++;
    switch (surf) {
      case 'hard':
        this.thump(95 * p, 0.07, 0.22 * v);
        this.hit(0.035, 2600 * p, 1.4, 0.16 * v);
        this.hit(0.06, 1200 * p, 0.9, 0.09 * v, 0.03 + Math.random() * 0.02);
        break;
      case 'wood':
        this.thump(130 * p, 0.12, 0.25 * v);
        this.hit(0.05, 1700 * p, 2, 0.12 * v);
        this.hit(0.05, 900 * p, 2, 0.06 * v, 0.04);
        break;
      case 'gravel':
        this.thump(80 * p, 0.06, 0.12 * v);
        for (let i = 0; i < 7; i++) this.hit(0.02 + Math.random() * 0.02, 2500 + Math.random() * 3000, 3, (0.05 + Math.random() * 0.06) * v, Math.random() * 0.12);
        break;
      case 'jungle':
        this.thump(70 * p, 0.08, 0.14 * v);
        this.hit(0.16, 3500 * p, 0.6, 0.07 * v, 0, 'bandpass', false, 0.02);
        for (let i = 0; i < 3; i++) this.hit(0.015, 4500 + Math.random() * 2500, 4, 0.06 * v * Math.random(), 0.03 + Math.random() * 0.15);
        break;
      default: // grass
        this.thump(75 * p, 0.07, 0.12 * v);
        this.hit(0.12, 2800 * p, 0.5, 0.06 * v, 0, 'highpass', false, 0.015);
    }
    // webbing and kit rattle when running
    if (run && this.stepN % 2 === 0) { this.hit(0.03, 5200, 6, 0.025 * vol, 0.02); this.hit(0.03, 3900, 6, 0.02 * vol, 0.05); }
  }
  /** a single sharp boot stamp; squad = how many boots land together */
  stamp(squad = 1): void {
    const n = Math.max(1, Math.min(12, squad));
    for (let i = 0; i < n; i++) {
      const at = i === 0 ? 0 : (Math.random() - 0.4) * 0.03 + 0.012;
      const v = i === 0 ? 1 : 0.55;
      this.thump(85 + Math.random() * 20, 0.12, 0.3 * v, Math.max(0, at), true);
      this.hit(0.05, 2200 + Math.random() * 600, 1, 0.22 * v, Math.max(0, at), 'bandpass', true);
      this.hit(0.07, 700, 0.8, 0.12 * v, Math.max(0, at) + 0.005, 'bandpass', true);
    }
  }
  /** many boots marching a pace together (one footfall of the whole squad) */
  march(n: number, vol = 1): void {
    for (let i = 0; i < Math.min(14, n); i++) {
      const at = Math.random() * 0.05;
      this.thump(85 + Math.random() * 25, 0.06, 0.07 * vol, at, true);
      this.hit(0.04, 2000 + Math.random() * 1200, 1.2, 0.05 * vol, at, 'bandpass', true);
    }
  }
  door(): void { if (this.play('door', 0.8, 0.95 + Math.random() * 0.1, 0, false)) return; this.burst(0.25, 300, 2, 0.2); this.tone(140, 0.2, 'triangle', 0.1, 0.05); }
  private br: { n: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode; ph: number } | null = null;
  /** heavy breathing loop while exerting; level 0..1, rate = breaths per second */
  breath(level: number, rate = 0.7, dt = 0.016): void {
    const c = this.ctx; if (!c || !this.master || !this.noise) return;
    if (!this.br && level > 0.05) {
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.8;
      const g = c.createGain(); g.gain.value = 0; n.connect(f); f.connect(g); g.connect(this.saluran.kesan); n.start();
      this.br = { n, f, g, ph: 0 };
    }
    if (!this.br) return;
    const b = this.br; b.ph += dt * rate;
    const cyc = b.ph % 1, inhale = cyc < 0.42;
    const env = inhale ? Math.sin(cyc / 0.42 * Math.PI) * 0.6 : Math.sin((cyc - 0.42) / 0.58 * Math.PI);
    const t = c.currentTime;
    b.g.gain.setTargetAtTime(level * env * 0.09, t, 0.03);
    b.f.frequency.setTargetAtTime(inhale ? 1500 : 800, t, 0.05);
  }
  /** engine of a vehicle you drive; load 0..1 raises the revs */
  drive(on: boolean, load: number, heavy: boolean): void { this.enjin(on ? (heavy ? 'trak' : 'kereta') : null, load, load); }
  /** parade drum: bass on the left foot, snare otherwise */
  drum(bass: boolean): void { if (bass) { this.tone(70, 0.22, 'sine', 0.4, 0, -25); this.burst(0.08, 180, 1, 0.25); } else this.burst(0.11, 2200, 0.8, 0.22); }
  /** short band phrase (original) for the slow march */
  band(): void {
    const n = [523, 587, 659, 523, 784, 698, 659, 587];
    n.forEach((f, i) => { this.tone(f, 0.42, 'triangle', 0.06, i * 0.45); this.tone(f / 2, 0.42, 'sawtooth', 0.025, i * 0.45); });
  }
  cheer(): void { if (this.play('cheer', 0.9, 1, 0, false, 9)) return; for (let i = 0; i < 6; i++) this.burst(0.5, 900 + i * 200, 0.6, 0.08, i * 0.05); }
  private hum: { o: OscillatorNode; g: GainNode; n: AudioBufferSourceNode; ng: GainNode } | null = null;
  /** aircraft drone / rushing wind loop, level 0..1 for each */
  air(engine: number, wind: number): void {
    const c = this.ctx; if (!c || !this.master || !this.noise) return;
    if (!this.hum && (engine > 0 || wind > 0)) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 62; g.gain.value = 0;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; o.connect(f); f.connect(g); g.connect(this.saluran.kenderaan); o.start();
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = 0.4;
      const ng = c.createGain(); ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(this.saluran.suasana); n.start();
      this.hum = { o, g, n, ng };
    }
    if (!this.hum) return;
    const t = c.currentTime;
    this.hum.g.gain.setTargetAtTime(engine * 0.09, t, 0.2);
    this.hum.ng.gain.setTargetAtTime(wind * 0.18, t, 0.2);
  }
  /** camp air-raid style siren, one rise and fall (about 1.4 s) */
  siren(): void {
    const c = this.ctx; if (!c || !this.master) return;
    const t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o2.type = 'square';
    for (const [osc, m] of [[o, 1], [o2, 1.5]] as [OscillatorNode, number][]) {
      osc.frequency.setValueAtTime(380 * m, t); osc.frequency.linearRampToValueAtTime(820 * m, t + 0.7); osc.frequency.linearRampToValueAtTime(420 * m, t + 1.4);
    }
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.15); g.gain.setValueAtTime(0.07, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 1.45);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.gema); o.start(t); o2.start(t); o.stop(t + 1.5); o2.stop(t + 1.5);
  }
  horn(): void { this.tone(415, 0.5, 'square', 0.12); this.tone(523, 0.5, 'square', 0.1); }
  engine(on: boolean): void { if (on) { this.burst(1.6, 120, 1, 0.25, 0, 'lowpass'); this.tone(55, 1.4, 'sawtooth', 0.05); } }
  /** short bugle call (original motif on the notes a bugle can play) */
  bugle(long = false): void {
    if (long && this.play('bugle', 0.75, 1, 0, true)) return;
    if (!long && this.play('bugle', 0.75, 1, 0, true, 5)) return;
    const n = [392, 523, 659, 784, 659, 523, 659, 784, 1046];
    const d = [0.18, 0.18, 0.18, 0.5, 0.18, 0.18, 0.18, 0.4, 0.9];
    let at = 0;
    n.forEach((f, i) => { this.tone(f, d[i] + 0.05, 'sawtooth', 0.05, at); this.tone(f, d[i] + 0.05, 'triangle', 0.08, at); at += d[i]; });
  }
  /** a spoken line: the recorded voice when there is one, else the device's speech engine. 'p:' = parade commander */
  say(text: string, rate = 1.05): void {
    if (this.muted || !this.voice) return;
    const panji = text.startsWith('p:'); if (panji) text = text.slice(2);
    let key = (panji ? 'p:' : '') + norm(text);
    if (/^jarak \d+ meter/.test(key)) key = 'muat lima butir sedia';
    const clip = LINES[key] ?? (panji ? LINES[norm(text)] : undefined);
    if (clip && this.clips.has(clip)) {
      try { this.voiceSrc?.stop(); } catch { /* already ended */ }
      const c = this.ctx!, src = c.createBufferSource(), g = c.createGain();
      src.buffer = this.clips.get(clip)!; g.gain.value = panji ? 1.1 : 1;
      src.connect(g); g.connect(this.gemaS ?? this.saluran.suara); src.start(); this.rendah(src.buffer.duration);
      this.voiceSrc = src;
      return;
    }
    if (!('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find(x => /^(ms|id)/i.test(x.lang));
      if (v) u.voice = v;
      u.lang = v?.lang || 'ms-MY'; u.rate = rate; u.pitch = 0.8; u.volume = 1;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { /* speech not available */ }
  }
}
