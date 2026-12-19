// Procedural sound effects with the Web Audio API (no audio files).
export class Sfx {
  ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;
  voice = true;
  private ambT = 0;

  start(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, len, len);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.7;
    if (m) speechSynthesis?.cancel();
  }

  private tone(freq: number, len: number, type: OscillatorType = 'sine', vol = 0.2, at = 0, slide = 0): void {
    const c = this.ctx; if (!c || !this.master) return;
    const t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + len + 0.05);
  }
  private burst(len: number, freq: number, q: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass'): void {
    const c = this.ctx; if (!c || !this.master || !this.noise) return;
    const t = c.currentTime + at;
    const s = c.createBufferSource(); s.buffer = this.noise;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
  }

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
    o.connect(g); g.connect(this.master); o.start(t); lfo.start(t); o.stop(t + len); lfo.stop(t + len);
  }
  shot(): void {
    this.burst(0.35, 1800, 0.6, 0.9);
    this.burst(0.6, 300, 0.8, 0.7, 0, 'lowpass');
    this.tone(90, 0.25, 'sine', 0.5, 0, -50);
    this.burst(1.2, 600, 0.4, 0.12, 0.12); // echo off the berm
  }
  step(run: boolean): void { this.burst(0.06, run ? 900 : 600, 1.2, run ? 0.09 : 0.05); }
  stamp(): void { this.burst(0.12, 400, 1, 0.35); this.tone(80, 0.12, 'sine', 0.25); }
  door(): void { this.burst(0.25, 300, 2, 0.2); this.tone(140, 0.2, 'triangle', 0.1, 0.05); }
  private eng: { o: OscillatorNode; o2: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null;
  /** continuous diesel hum while driving; load 0..1 raises pitch */
  drive(on: boolean, load: number, heavy: boolean): void {
    const c = this.ctx; if (!c || !this.master) return;
    if (on && !this.eng) {
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); o.start(); o2.start();
      this.eng = { o, o2, g, f };
    }
    if (!this.eng) return;
    const t = c.currentTime, base = heavy ? 34 : 48;
    this.eng.o.frequency.setTargetAtTime(base + load * (heavy ? 50 : 80), t, 0.1);
    this.eng.o2.frequency.setTargetAtTime((base + load * (heavy ? 50 : 80)) * 0.5, t, 0.1);
    this.eng.g.gain.setTargetAtTime(on ? 0.07 + load * 0.05 : 0, t, 0.15);
  }
  /** parade drum: bass on the left foot, snare otherwise */
  drum(bass: boolean): void { if (bass) { this.tone(70, 0.22, 'sine', 0.4, 0, -25); this.burst(0.08, 180, 1, 0.25); } else this.burst(0.11, 2200, 0.8, 0.22); }
  /** short band phrase (original) for the slow march */
  band(): void {
    const n = [523, 587, 659, 523, 784, 698, 659, 587];
    n.forEach((f, i) => { this.tone(f, 0.42, 'triangle', 0.06, i * 0.45); this.tone(f / 2, 0.42, 'sawtooth', 0.025, i * 0.45); });
  }
  cheer(): void { for (let i = 0; i < 6; i++) this.burst(0.5, 900 + i * 200, 0.6, 0.08, i * 0.05); }
  private hum: { o: OscillatorNode; g: GainNode; n: AudioBufferSourceNode; ng: GainNode } | null = null;
  /** aircraft drone / rushing wind loop, level 0..1 for each */
  air(engine: number, wind: number): void {
    const c = this.ctx; if (!c || !this.master || !this.noise) return;
    if (!this.hum && (engine > 0 || wind > 0)) {
      const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 62; g.gain.value = 0;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; o.connect(f); f.connect(g); g.connect(this.master); o.start();
      const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = 0.4;
      const ng = c.createGain(); ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(this.master); n.start();
      this.hum = { o, g, n, ng };
    }
    if (!this.hum) return;
    const t = c.currentTime;
    this.hum.g.gain.setTargetAtTime(engine * 0.09, t, 0.2);
    this.hum.ng.gain.setTargetAtTime(wind * 0.18, t, 0.2);
  }
  horn(): void { this.tone(415, 0.5, 'square', 0.12); this.tone(523, 0.5, 'square', 0.1); }
  engine(on: boolean): void { if (on) { this.burst(1.6, 120, 1, 0.25, 0, 'lowpass'); this.tone(55, 1.4, 'sawtooth', 0.05); } }
  /** short bugle call (original motif on the notes a bugle can play) */
  bugle(): void {
    const n = [392, 523, 659, 784, 659, 523, 659, 784, 1046];
    const d = [0.18, 0.18, 0.18, 0.5, 0.18, 0.18, 0.18, 0.4, 0.9];
    let at = 0;
    n.forEach((f, i) => { this.tone(f, d[i] + 0.05, 'sawtooth', 0.05, at); this.tone(f, d[i] + 0.05, 'triangle', 0.08, at); at += d[i]; });
  }
  /** ambience: birds in the day, crickets at night */
  ambient(dt: number, night: number, jungle: boolean): void {
    this.ambT -= dt;
    if (this.ambT > 0 || !this.ctx) return;
    this.ambT = 0.4 + Math.random() * (jungle ? 0.8 : 2.2);
    if (night > 0.5) { for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 300, 0.04, 'sine', 0.025, i * 0.07); }
    else {
      const f = 1800 + Math.random() * 1600;
      this.tone(f, 0.12, 'sine', 0.03, 0, Math.random() < 0.5 ? 600 : -500);
      if (jungle) this.tone(f * 0.7, 0.2, 'sine', 0.025, 0.15, 300);
    }
  }
  say(text: string, rate = 1.05): void {
    if (this.muted || !this.voice || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find(x => /^(ms|id)/i.test(x.lang));
      if (v) u.voice = v;
      u.lang = v?.lang || 'ms-MY'; u.rate = rate; u.pitch = 0.8; u.volume = 1;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch { /* speech not available */ }
  }
}
