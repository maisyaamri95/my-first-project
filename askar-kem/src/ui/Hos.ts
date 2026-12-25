// What the panels and scenes need from the running game. main.ts fills this in at start-up.
import type { Save } from '../game/Career';
import type { Sfx } from '../audio/Sfx';
export interface Hos {
  readonly save: Save; sfx: Sfx;
  /** opens the panel; html is trusted markup, player text must go through esc() */
  modal(html: string, wire?: (root: HTMLElement) => void, besar?: boolean): void;
  tutup(): void; toast(m: string): void;
  /** writes the save and refreshes the HUD */
  tulis(): void;
  /** plays a scene; `selesai` runs after its result card */
  babak(id: string, o?: { minit?: number; item?: string; selesai?: (skor: number) => void }): void;
  /** true when the player can leave what they are doing (free roam, not driving, no mission) */
  bebas(): string | null;
}
export const hos = {} as Hos;
export const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const rm = (n: number) => 'RM' + (Math.round(n * 100) / 100).toLocaleString('en-MY', Number.isInteger(n) ? undefined : { minimumFractionDigits: 2 });
/** in-page yes/no (the browser's own confirm box is refused inside the published page) */
export function tanya(tajuk: string, teks: string, ya: string, fn: () => void, batal: () => void = () => hos.tutup(), bahaya = false): void {
  hos.modal(`<h2>${tajuk}</h2><p>${teks}</p><div class="btnrow"><button class="${bahaya ? 'red' : 'go2'}" id="tyYa">${ya}</button><button id="tyTak">Batal</button></div>`, r => { (r.querySelector('#tyYa') as HTMLElement).onclick = fn; (r.querySelector('#tyTak') as HTMLElement).onclick = batal; });
}
/** wires every [data-x] button in a panel to one handler */
export const klik = (r: HTMLElement, attr: string, fn: (v: string, b: HTMLButtonElement) => void) => r.querySelectorAll<HTMLButtonElement>(`[data-${attr}]`).forEach(b => { b.onclick = () => fn(b.dataset[attr]!, b); });
