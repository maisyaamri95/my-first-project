// Procedural car audio with the Web Audio API: no sound files.
// Engine = detuned saw/square oscillators at the firing frequency, through a
// waveshaper (more grit with louder exhausts) and a throttle-driven low-pass.
export class EngineAudio {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private engGain!: GainNode;
  private engFilter!: BiquadFilterNode;
  private shaper!: WaveShaperNode;
  private oscs: OscillatorNode[] = [];
  private mults: number[] = [];
  private whine!: OscillatorNode;
  private whineGain!: GainNode;
  private screechGain!: GainNode;
  private noise!: AudioBuffer;
  private lastThrottle = 0;
  private popCooldown = 0;
  muted = false;
  onPop: (() => void) | null = null;

  start(): void {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return; }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(ctx.destination);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.engFilter = ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engFilter.Q.value = 2;
    this.shaper = ctx.createWaveShaper();
    this.setGrit(0.3);
    this.engGain = ctx.createGain();
    this.engGain.gain.value = 0;
    const mix = ctx.createGain();
    mix.gain.value = 0.35;
    for (const [type, mult, det, g] of [['sawtooth', 1, 0, 0.5], ['square', 0.5, 4, 0.35], ['sawtooth', 2, -7, 0.22], ['triangle', 0.25, 0, 0.6]] as [OscillatorType, number, number, number][]) {
      const o = ctx.createOscillator();
      o.type = type; o.detune.value = det;
      o.frequency.value = 30 * mult;
      const og = ctx.createGain(); og.gain.value = g;
      o.connect(og); og.connect(mix);
      o.start();
      this.mults.push(mult);
      this.oscs.push(o);
    }
    mix.connect(this.shaper);
    this.shaper.connect(this.engFilter);
    this.engFilter.connect(this.engGain);
    this.engGain.connect(this.master);

    this.whine = ctx.createOscillator();
    this.whine.type = 'sine';
    this.whineGain = ctx.createGain();
    this.whineGain.gain.value = 0;
    this.whine.connect(this.whineGain); this.whineGain.connect(this.master);
    this.whine.start();

    const sn = ctx.createBufferSource();
    sn.buffer = this.noise; sn.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 4;
    this.screechGain = ctx.createGain(); this.screechGain.gain.value = 0;
    sn.connect(bp); bp.connect(this.screechGain); this.screechGain.connect(this.master);
    sn.start();
  }

  private setGrit(k: number): void {
    const n = 1024, curve = new Float32Array(n), amt = 2 + k * 30;
    for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; curve[i] = (1 + amt) * x / (1 + amt * Math.abs(x)); }
    this.shaper.curve = curve;
  }

  private exhaustKey = '';
  update(dt: number, rpm: number, throttle: number, boost: number, slip: number, exhaust: string, turbo: boolean, redline: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    if (exhaust !== this.exhaustKey) {
      this.exhaustKey = exhaust;
      this.setGrit(exhaust === 'straight' ? 1 : exhaust === 'sport' ? 0.55 : 0.2);
    }
    const loud = exhaust === 'straight' ? 1.45 : exhaust === 'sport' ? 1.2 : 1;
    const f = rpm / 60 * 2; // 4-cylinder firing frequency
    this.oscs.forEach((o, i) => o.frequency.setTargetAtTime(f * this.mults[i], t, 0.02));
    this.engFilter.frequency.setTargetAtTime(350 + throttle * 1800 * loud + rpm * 0.25, t, 0.05);
    const vol = this.muted ? 0 : (0.16 + throttle * 0.3) * loud * (0.7 + rpm / redline * 0.5);
    this.engGain.gain.setTargetAtTime(vol, t, 0.04);
    this.whine.frequency.setTargetAtTime(1800 + boost * 5500 + rpm * 0.4, t, 0.05);
    this.whineGain.gain.setTargetAtTime(this.muted || !turbo ? 0 : boost * 0.035 * (0.4 + throttle), t, 0.08);
    this.screechGain.gain.setTargetAtTime(this.muted ? 0 : Math.min(0.32, Math.max(0, slip - 0.12) * 0.9), t, 0.05);

    // throttle lift at high rpm: blow-off valve on turbo cars, pops on loud exhausts
    this.popCooldown -= dt;
    const lifted = this.lastThrottle > 0.6 && throttle < 0.2;
    if (lifted && rpm > redline * 0.55) {
      if (turbo && boost > 0.15) this.bov();
      if (exhaust !== 'stock') this.pops(exhaust === 'straight' ? 6 : 3);
    }
    if (exhaust === 'straight' && throttle < 0.1 && rpm > redline * 0.6 && this.popCooldown < 0 && Math.random() < dt * 4) {
      this.pop(t);
      this.popCooldown = 0.12;
    }
    this.lastThrottle = throttle;
  }

  shift(): void {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    this.engGain.gain.cancelScheduledValues(t);
    this.engGain.gain.setValueAtTime(this.engGain.gain.value, t);
    this.engGain.gain.linearRampToValueAtTime(0.05, t + 0.06);
  }

  // turbo "stututu": filtered noise chopped by a fast LFO
  bov(): void {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(2600, t); bp.frequency.exponentialRampToValueAtTime(900, t + 0.6);
    const chop = ctx.createGain(); chop.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.type = 'square';
    lfo.frequency.setValueAtTime(22, t); lfo.frequency.linearRampToValueAtTime(14, t + 0.6);
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.5;
    lfo.connect(lfoAmt); lfoAmt.connect(chop.gain);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.5, t); env.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(bp); bp.connect(chop); chop.connect(env); env.connect(this.master);
    src.start(t); src.stop(t + 0.75); lfo.start(t); lfo.stop(t + 0.75);
  }

  private pop(t: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    src.playbackRate.value = 0.6 + Math.random() * 0.4;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + Math.random() * 600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(lp); lp.connect(g); g.connect(this.master);
    src.start(t, Math.random()); src.stop(t + 0.1);
    this.onPop?.();
  }

  pops(n: number): void {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    let t = ctx.currentTime + 0.05;
    for (let i = 0; i < n; i++) { this.pop(t); t += 0.06 + Math.random() * 0.12; }
  }

  thud(power: number): void {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.min(1.2, power * 0.08), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    src.connect(lp); lp.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + 0.4);
  }

  horn(on: boolean): void {
    const ctx = this.ctx; if (!ctx) return;
    if (on && !this.hornNodes) {
      const g = ctx.createGain(); g.gain.value = this.muted ? 0 : 0.12;
      const os = [415, 520].map(f => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.connect(g); o.start(); return o; });
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000;
      g.connect(lp); lp.connect(this.master);
      this.hornNodes = { os, g };
    } else if (!on && this.hornNodes) {
      this.hornNodes.os.forEach(o => o.stop());
      this.hornNodes = null;
    }
  }
  private hornNodes: { os: OscillatorNode[]; g: GainNode } | null = null;

  beep(freq: number, len = 0.18): void {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + len);
  }

  cash(): void { this.beep(1320, 0.1); setTimeout(() => this.beep(1760, 0.15), 90); }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.05);
  }
}
