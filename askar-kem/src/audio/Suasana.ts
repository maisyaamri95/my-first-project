// Ambience beds: looping layers plus things that happen now and then. Everything is synthesised here.
import type { Sfx } from './Sfx';
export type Suasana = 'dalam' | 'luar' | 'hutan' | 'bandar' | 'ramai' | 'laut' | 'sungai' | 'mamak' | 'pejabat' | 'bengkel' | 'hospital' | 'hangar' | 'kapal' | 'masjid' | 'bazar' | 'banjir' | 'api' | 'padang' | 'stadium' | 'kampung' | 'rumah' | 'dapur' | 'majlis' | 'lebuhraya' | 'kenderaan' | 'gua';
type Lapis = 'angin' | 'bilik' | 'riang' | 'trafik' | 'orang' | 'ombak' | 'arus' | 'enjin' | 'api' | 'goreng' | 'kipas';
interface Preset { l: Partial<Record<Lapis, number>>; e: [string, number, number, number][] }
/** event: [sound, shortest wait, longest wait, volume] */
const P: Record<Suasana, Preset> = {
  dalam: { l: { bilik: 0.6 }, e: [['jauh_pintu', 14, 40, 0.3]] },
  rumah: { l: { bilik: 0.35, kipas: 0.8 }, e: [['jauh_motor', 16, 40, 0.35], ['burung', 7, 18, 0.25], ['cicak', 18, 50, 0.6]] },
  dapur: { l: { bilik: 0.3, goreng: 0.7 }, e: [['pinggan', 5, 13, 0.4], ['burung', 9, 20, 0.2]] },
  luar: { l: { angin: 0.5 }, e: [['burung', 1.5, 6, 0.8], ['tekukur', 9, 26, 0.7], ['koel', 24, 60, 0.6]] },
  padang: { l: { angin: 0.6 }, e: [['burung', 2, 8, 0.7], ['jauh_kawad', 9, 24, 0.5], ['jauh_trak', 18, 45, 0.5]] },
  hutan: { l: { riang: 0.9, angin: 0.35 }, e: [['burung', 1.2, 5, 0.9], ['enggang', 22, 60, 0.7], ['siamang', 40, 95, 0.6], ['ranting', 5, 16, 0.6], ['katak', 8, 22, 0.4]] },
  kampung: { l: { angin: 0.4, riang: 0.15 }, e: [['burung', 2, 7, 0.8], ['ayam', 11, 30, 0.6], ['tekukur', 6, 18, 0.8], ['jauh_motor', 14, 36, 0.5]] },
  bandar: { l: { trafik: 0.9 }, e: [['jauh_motor', 3, 9, 0.7], ['jauh_hon', 9, 26, 0.5], ['burung', 9, 22, 0.3]] },
  lebuhraya: { l: { trafik: 1.3, angin: 0.4 }, e: [['lalu', 2, 6, 0.9], ['jauh_hon', 16, 40, 0.4]] },
  mamak: { l: { orang: 0.9, trafik: 0.4, goreng: 0.4, kipas: 0.4 }, e: [['pinggan', 1.6, 5, 0.6], ['tarik', 6, 16, 0.5], ['jauh_motor', 6, 18, 0.4], ['gelak', 6, 17, 0.5]] },
  bazar: { l: { orang: 1.2, goreng: 0.8, trafik: 0.25 }, e: [['pinggan', 3, 9, 0.35], ['gelak', 5, 14, 0.4], ['jauh_hon', 14, 36, 0.3]] },
  ramai: { l: { orang: 1 }, e: [['gelak', 4, 12, 0.5]] },
  majlis: { l: { orang: 0.55, bilik: 0.4 }, e: [['pinggan', 2, 7, 0.45], ['gelak', 7, 20, 0.35]] },
  stadium: { l: { orang: 1.3, angin: 0.3 }, e: [['sorak', 6, 16, 0.5], ['tepuk', 5, 15, 0.5]] },
  pejabat: { l: { bilik: 0.7 }, e: [['taip', 2, 7, 0.4], ['telefon_jauh', 16, 45, 0.3], ['kertas', 5, 14, 0.4]] },
  hospital: { l: { bilik: 0.7 }, e: [['monitor', 1.1, 1.3, 0.3], ['roda', 9, 26, 0.3], ['orang_batuk', 20, 50, 0.3]] },
  bengkel: { l: { bilik: 0.4, orang: 0.15 }, e: [['spana', 2, 7, 0.45], ['tukul', 5, 14, 0.4], ['pemampat', 14, 34, 0.5], ['radio', 18, 44, 0.3]] },
  hangar: { l: { bilik: 0.9, angin: 0.25 }, e: [['spana', 4, 11, 0.4], ['jauh_jet', 22, 60, 0.6], ['radio', 12, 30, 0.35]] },
  kapal: { l: { enjin: 0.7, ombak: 0.5 }, e: [['besi', 7, 20, 0.35], ['camar', 9, 28, 0.5], ['radio', 14, 34, 0.35]] },
  laut: { l: { ombak: 1, angin: 0.5 }, e: [['camar', 5, 17, 0.7], ['besi', 16, 40, 0.25]] },
  sungai: { l: { arus: 0.9, riang: 0.45 }, e: [['burung', 2, 7, 0.7], ['katak', 7, 20, 0.5], ['percik', 5, 14, 0.4]] },
  masjid: { l: { bilik: 0.35, kipas: 0.5 }, e: [['burung', 9, 22, 0.25]] },
  banjir: { l: { arus: 0.7, angin: 0.6 }, e: [['katak', 5, 15, 0.5], ['percik', 3, 9, 0.5], ['jauh_siren', 20, 50, 0.4]] },
  api: { l: { api: 1.1, orang: 0.25, angin: 0.3 }, e: [['retak', 1.2, 4, 0.8], ['jauh_siren', 12, 30, 0.5]] },
  kenderaan: { l: { bilik: 0.3 }, e: [] },
  gua: { l: { bilik: 0.8 }, e: [['titis', 1.2, 4, 0.6]] },
};
interface L { g: GainNode; hidup: AudioScheduledSourceNode[]; mod?: (t: number) => void }
export class Latar {
  private lap = new Map<Lapis, L>(); private kini: Suasana | null = null; private jam: number[] = []; malam = 0;
  /** rain on the outside and under a roof, wind of the weather */ private hujan: L | null = null; private bumbung: L | null = null; private hj = 0;
  constructor(private s: Sfx, private c: AudioContext, private out: AudioNode, private noise: AudioBuffer) {}
  set(id: Suasana | null): void { if (id === this.kini) return; this.kini = id; const p = id ? P[id] : null, now = this.c.currentTime; for (const [k, q] of this.lap) if (!p?.l[k]) { q.g.gain.setTargetAtTime(0, now, 0.5); setTimeout(() => { for (const n of q.hidup) try { n.stop(); } catch { /* already stopped */ } q.g.disconnect(); }, 2600); this.lap.delete(k); } if (p) { for (const [k, v] of Object.entries(p.l) as [Lapis, number][]) { let q = this.lap.get(k); if (!q) this.lap.set(k, q = this.buat(k)); q.g.gain.setTargetAtTime(v, now, 0.8); } this.jam = p.e.map(e => 0.5 + Math.random() * e[1]); } }
  get id() { return this.kini; }
  private bising(g: AudioNode, ty: BiquadFilterType, f: number, q: number, v: number, laju = 1): { f: BiquadFilterNode; g: GainNode; n: AudioBufferSourceNode } { const n = this.c.createBufferSource(), b = this.c.createBiquadFilter(), a = this.c.createGain(); n.buffer = this.noise; n.loop = true; n.playbackRate.value = laju; b.type = ty; b.frequency.value = f; b.Q.value = q; a.gain.value = v; n.connect(b); b.connect(a); a.connect(g); n.start(0, Math.random()); return { f: b, g: a, n }; }
  private buat(k: Lapis): L {
    const c = this.c, g = c.createGain(); g.gain.value = 0; g.connect(this.out); const hidup: AudioScheduledSourceNode[] = []; let mod: L['mod'];
    const osc = (ty: OscillatorType, f: number, v: number, to: AudioNode = g) => { const o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.value = f; a.gain.value = v; o.connect(a); a.connect(to); o.start(); hidup.push(o); return { o, a }; };
    switch (k) {
      case 'angin': { const a = this.bising(g, 'bandpass', 420, 0.5, 0.05), b = this.bising(g, 'lowpass', 240, 0.4, 0.07, 0.6); hidup.push(a.n, b.n); mod = t => { const v = 0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.17 + 1); a.g.gain.setTargetAtTime(0.02 + v * 0.06, c.currentTime, 0.3); a.f.frequency.setTargetAtTime(320 + v * 340, c.currentTime, 0.4); }; break; }
      case 'bilik': { const a = this.bising(g, 'lowpass', 190, 0.5, 0.06, 0.5); hidup.push(a.n); osc('sine', 100, 0.004); break; }
      case 'kipas': { const a = this.bising(g, 'bandpass', 300, 0.7, 0.05, 0.7); hidup.push(a.n); mod = t => a.g.gain.setTargetAtTime(0.036 + 0.014 * Math.sin(t * 13), c.currentTime, 0.02); break; }
      // cicadas: narrow bright noise that swells, plus a dry rattle
      case 'riang': { const a = this.bising(g, 'bandpass', 5200, 14, 0.16), b = this.bising(g, 'bandpass', 3900, 18, 0.1); hidup.push(a.n, b.n); const m = c.createOscillator(), mg = c.createGain(); m.type = 'square'; m.frequency.value = 96; mg.gain.value = 0.07; m.connect(mg); mg.connect(a.g.gain); m.start(); hidup.push(m); mod = t => { b.g.gain.setTargetAtTime(Math.max(0, Math.sin(t * 0.42)) * 0.14, c.currentTime, 0.4); mg.gain.setTargetAtTime(0.02 + Math.max(0, Math.sin(t * 0.23 + 2)) * 0.08, c.currentTime, 0.5); }; break; }
      case 'trafik': { const a = this.bising(g, 'lowpass', 260, 0.6, 0.1, 0.7), b = this.bising(g, 'bandpass', 900, 0.5, 0.012); hidup.push(a.n, b.n); mod = t => a.g.gain.setTargetAtTime(0.07 + 0.05 * Math.sin(t * 0.4) * Math.sin(t * 0.27), c.currentTime, 0.5); break; }
      // a room full of people: six voices made of a buzzing tone through moving vowel shapes
      case 'orang': { const V = Array.from({ length: 6 }, (_, i) => { const o = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner?.(); o.type = 'sawtooth'; o.frequency.value = i % 2 ? 190 : 110; f1.type = f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 8; a.gain.value = 0; o.connect(f1); o.connect(f2); f1.connect(a); f2.connect(a); if (p) { p.pan.value = i / 2.5 - 1; a.connect(p); p.connect(g); } else a.connect(g); o.start(); hidup.push(o); return { o, f1, f2, a, t: Math.random(), dasar: (i % 2 ? 185 : 105) * (0.9 + Math.random() * 0.25), cakap: 0 }; }); const n = this.bising(g, 'bandpass', 700, 0.6, 0.016); hidup.push(n.n); let lama = 0; mod = t => { const dt = Math.min(0.1, t - lama); lama = t; const now = c.currentTime; for (const v of V) { v.t -= dt; if (v.t > 0) continue; if (v.cakap <= 0) { v.cakap = Math.random() < 0.55 ? 4 + Math.random() * 11 : -1; if (v.cakap < 0) { v.t = 0.5 + Math.random() * 1.8; v.a.gain.setTargetAtTime(0, now, 0.05); v.cakap = 0; continue; } } v.cakap--; v.t = 0.11 + Math.random() * 0.15; const vow = [[720, 1200], [330, 2100], [420, 900], [560, 1750], [360, 780]][Math.floor(Math.random() * 5)]; v.f1.frequency.setTargetAtTime(vow[0], now, 0.03); v.f2.frequency.setTargetAtTime(vow[1], now, 0.03); v.o.frequency.setTargetAtTime(v.dasar * (0.88 + Math.random() * 0.3), now, 0.05); v.a.gain.setTargetAtTime(Math.random() < 0.2 ? 0 : 0.02 + Math.random() * 0.03, now, 0.025); } }; break; }
      case 'ombak': { const a = this.bising(g, 'lowpass', 520, 0.4, 0.1), b = this.bising(g, 'highpass', 2200, 0.3, 0.01); hidup.push(a.n, b.n); mod = t => { const w = Math.max(0, Math.sin(t * 0.62)) ** 1.6, w2 = Math.max(0, Math.sin(t * 0.43 + 2)) ** 2; a.g.gain.setTargetAtTime(0.03 + w * 0.12 + w2 * 0.06, c.currentTime, 0.2); b.g.gain.setTargetAtTime(0.004 + w * 0.03, c.currentTime, 0.25); }; break; }
      case 'arus': { const a = this.bising(g, 'bandpass', 780, 0.5, 0.1), b = this.bising(g, 'bandpass', 2300, 0.9, 0.04, 1.3); hidup.push(a.n, b.n); mod = t => { b.f.frequency.setTargetAtTime(1900 + Math.sin(t * 3.1) * 300 + Math.sin(t * 7.3) * 260, c.currentTime, 0.06); }; break; }
      case 'enjin': { osc('sawtooth', 38, 0.02); osc('triangle', 76, 0.03); const a = this.bising(g, 'lowpass', 180, 0.8, 0.09, 0.6); hidup.push(a.n); break; }
      case 'api': { const a = this.bising(g, 'lowpass', 420, 0.5, 0.13, 0.7), b = this.bising(g, 'bandpass', 1700, 0.4, 0.03); hidup.push(a.n, b.n); mod = t => { a.g.gain.setTargetAtTime(0.09 + Math.random() * 0.07, c.currentTime, 0.05); b.g.gain.setTargetAtTime(Math.random() < 0.3 ? 0.07 : 0.015, c.currentTime, 0.02); void t; }; break; }
      case 'goreng': { const a = this.bising(g, 'highpass', 4200, 0.4, 0.02); hidup.push(a.n); mod = () => a.g.gain.setTargetAtTime(0.012 + Math.random() * 0.022, c.currentTime, 0.04); break; }
    }
    return { g, hidup, mod };
  }
  /** weather: rain 0..1, thunder comes from Sfx.guruh; roof = the listener is under cover */
  cuaca(hujan: number, bumbung: boolean): void {
    if (Math.abs(hujan - this.hj) < 0.01 && !(hujan > 0.01)) return; this.hj = hujan; const c = this.c, now = c.currentTime;
    if (!this.hujan) { if (hujan < 0.02) return; const g = c.createGain(); g.gain.value = 0; g.connect(this.out); const a = this.bising(g, 'highpass', 1400, 0.3, 0.075), b = this.bising(g, 'bandpass', 480, 0.4, 0.07, 0.8); this.hujan = { g, hidup: [a.n, b.n] }; const r = c.createGain(); r.gain.value = 0; r.connect(this.out); const d = this.bising(r, 'bandpass', 950, 0.7, 0.13), e = this.bising(r, 'bandpass', 2600, 1.4, 0.05, 1.4); this.bumbung = { g: r, hidup: [d.n, e.n] }; }
    this.hujan.g.gain.setTargetAtTime(hujan * (bumbung ? 0.3 : 1), now, 0.4); this.bumbung!.g.gain.setTargetAtTime(bumbung ? hujan * 0.95 : 0, now, 0.4);
  }
  update(dt: number, t: number): void { for (const q of this.lap.values()) q.mod?.(t); const p = this.kini && P[this.kini]; if (!p) return; p.e.forEach((e, i) => { this.jam[i] -= dt; if (this.jam[i] > 0) return; this.jam[i] = e[1] + Math.random() * (e[2] - e[1]); let id = e[0]; if (this.malam > 0.5) { if (id === 'burung' || id === 'tekukur' || id === 'koel' || id === 'ayam') id = Math.random() < 0.7 ? 'cengkerik' : 'katak'; } const a = Math.random() * Math.PI * 2, d = 5 + Math.random() * 14; this.s.sekitar(id, Math.cos(a) * d, 1 + Math.random() * 4, Math.sin(a) * d, e[3]); }); }
}
