// Graphics presets. The choice is stored in `askar_q`; the old values 'hd' and 'lite' still work.
// kotak = half the width of the shadow area in metres (smaller = sharper); selang = redraw shadows every n frames
export type Mutu = 'rendah' | 'sederhana' | 'tinggi' | 'ultra';
export interface Preset { nama: string; px: number; bayang: number; ao: boolean; bloom: boolean; msaa: number; pokok: number; rumput: number; langkah: number; semak: number; hujan: number; npc: number; kotak: number; selang: number }
export const PRESET: Record<Mutu, Preset> = {
  rendah: { nama: 'Rendah', px: 1.5, bayang: 1024, ao: false, bloom: false, msaa: 0, pokok: 24, rumput: 15, langkah: 0.56, semak: 0.4, hujan: 1200, npc: 60, kotak: 38, selang: 2 },
  sederhana: { nama: 'Sederhana', px: 1.35, bayang: 1536, ao: false, bloom: true, msaa: 2, pokok: 36, rumput: 20, langkah: 0.62, semak: 0.65, hujan: 2600, npc: 90, kotak: 46, selang: 2 },
  tinggi: { nama: 'Tinggi', px: 1.6, bayang: 2048, ao: true, bloom: true, msaa: 4, pokok: 56, rumput: 30, langkah: 0.5, semak: 1, hujan: 5200, npc: 140, kotak: 60, selang: 1 },
  ultra: { nama: 'Ultra', px: 2, bayang: 4096, ao: true, bloom: true, msaa: 4, pokok: 90, rumput: 38, langkah: 0.44, semak: 1.3, hujan: 9000, npc: 200, kotak: 60, selang: 1 },
};
const isTouch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
function baca(): Mutu {
  let v: string | null = null; try { v = localStorage.getItem('askar_q'); } catch { /* storage blocked */ }
  if (v === 'lite') return 'rendah'; if (v === 'hd') return 'tinggi';
  // telefon dan tablet bermula di Rendah supaya lancar; pilihan yang disimpan pemain sentiasa diutamakan
  return v && v in PRESET ? v as Mutu : isTouch ? 'rendah' : 'tinggi';
}
export const grafik = { mutu: baca(), get p(): Preset { return PRESET[this.mutu]; } };
const hooks: (() => void)[] = [];
export const bilaMutu = (f: () => void) => { hooks.push(f); };
export function setMutu(m: Mutu): void { grafik.mutu = m; try { localStorage.setItem('askar_q', m); } catch { /* storage blocked */ } for (const f of hooks) f(); }
