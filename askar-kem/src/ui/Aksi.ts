// Context action buttons: large, labelled, with an icon and a key. One is the main action (E), up to two more (F, G).
import { ikon } from './Ikon';
import type { Input } from '../game/Input';

export interface AksiDef { ikon: string; teks: string; fn?: () => void; /** reason it cannot be used now */ mati?: string; /** hold this many seconds */ tahan?: number; bahaya?: boolean }
/** key bindings; the settings panel can change them */
export const KEKUNCI: Record<'aksi' | 'aksi2' | 'aksi3' | 'kamera' | 'hormat' | 'jadual' | 'fail' | 'terus' | 'telefon' | 'anak', string> = { aksi: 'KeyE', aksi2: 'KeyF', aksi3: 'KeyG', kamera: 'KeyC', hormat: 'KeyH', jadual: 'KeyJ', fail: 'KeyP', terus: 'KeyT', telefon: 'KeyR', anak: 'KeyB' };
try { Object.assign(KEKUNCI, JSON.parse(localStorage.getItem('askar_kekunci') ?? '{}')); } catch { /* keep the defaults */ }
export const simpanKekunci = () => { try { localStorage.setItem('askar_kekunci', JSON.stringify(KEKUNCI)); } catch { /* storage blocked */ } };
export const namaKunci = (c: string) => c.replace(/^Key|^Digit/, '').replace('Space', 'Space').replace('Arrow', '');

export class Aksi {
  readonly el: HTMLElement; private list: AksiDef[] = []; private kunci = ''; private btn: HTMLButtonElement[] = []; private kuncian = 0; private isi = 0; private pegang = -1; private edge = false;
  /** the main button is held down right now (touch or mouse) */
  turun = false; onTolak: ((sebab: string) => void) | null = null; bunyi: (() => void) | null = null;
  constructor(induk: HTMLElement, private input: Input) { this.el = document.createElement('div'); this.el.className = 'aksi'; this.el.setAttribute('role', 'toolbar'); induk.appendChild(this.el); addEventListener('pointerup', this.lepas); addEventListener('pointercancel', this.lepas); addEventListener('blur', this.lepas); }
  private lepas = () => { this.turun = false; this.pegang = -1; this.isi = 0; for (const b of this.btn) { b.classList.remove('tekan'); b.style.setProperty('--p', '0'); } };
  /** show these actions; unchanged lists keep their elements, so a press is never lost */
  tunjuk(list: AksiDef[]): void {
    const k = list.map(a => a.ikon + a.teks + (a.mati ?? '') + (a.tahan ?? '')).join('|'); this.list = list; if (k === this.kunci) return; this.kunci = k; this.el.innerHTML = ''; this.btn = []; this.pegang = -1; this.isi = 0; this.turun = false;
    list.forEach((a, i) => {
      const b = document.createElement('button'), kc = [KEKUNCI.aksi, KEKUNCI.aksi2, KEKUNCI.aksi3][i]; b.type = 'button'; b.className = 'ak' + (i ? '' : ' utama') + (a.bahaya ? ' bahaya' : '') + (a.mati ? ' mati' : ''); b.setAttribute('aria-disabled', String(!!a.mati));
      b.innerHTML = `<i class="akp"></i><span class="aki">${ikon(a.ikon, i ? 20 : 24)}</span><span class="akt"></span><kbd>${namaKunci(kc)}</kbd>`; b.querySelector('.akt')!.textContent = a.teks;
      b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('tekan'); if (i === 0) { this.turun = true; this.edge = true; } this.mulaTekan(i); });
      b.addEventListener('click', e => { if ((e as MouseEvent).detail === 0) this.mulaTekan(i); }); // keyboard focus + Enter
      this.el.appendChild(b); this.btn.push(b);
    });
  }
  private mulaTekan(i: number): void {
    const a = this.list[i]; if (!a) return; const now = performance.now(); if (a.mati) { this.onTolak?.(a.mati); return; } if (a.tahan) { this.pegang = i; return; } if (now < this.kuncian) return; this.kuncian = now + 320; this.bunyi?.(); this.btn[i]?.classList.add('kena'); setTimeout(() => this.btn[i]?.classList.remove('kena'), 180); a.fn?.();
  }
  /** true once per press of the main button on screen */
  get tekan(): boolean { return this.edge; }
  update(dt: number): void {
    const ks = [KEKUNCI.aksi, KEKUNCI.aksi2, KEKUNCI.aksi3];
    this.list.forEach((a, i) => { if (this.input.pressed(ks[i])) { this.btn[i]?.classList.add('tekan'); setTimeout(() => this.btn[i]?.classList.remove('tekan'), 140); this.mulaTekan(i); } if (this.pegang === i && a.tahan && !this.turun && !this.input.down(ks[i])) { this.pegang = -1; this.isi = 0; this.btn[i]?.style.setProperty('--p', '0'); } });
    if (this.pegang >= 0) { const a = this.list[this.pegang]; this.isi += dt; this.btn[this.pegang]?.style.setProperty('--p', String(Math.min(1, this.isi / (a.tahan ?? 1)))); if (this.isi >= (a.tahan ?? 1)) { this.pegang = -1; this.isi = 0; this.kuncian = performance.now() + 320; this.bunyi?.(); a.fn?.(); } }
  }
  /** call at the end of the frame */
  habis(): void { this.edge = false; }
  kosong(): void { this.tunjuk([]); }
  dispose(): void { removeEventListener('pointerup', this.lepas); removeEventListener('pointercancel', this.lepas); removeEventListener('blur', this.lepas); this.el.remove(); }
}
