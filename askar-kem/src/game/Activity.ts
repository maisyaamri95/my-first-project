import type { PerspectiveCamera, Scene } from 'three';
import type { Soldier } from '../player/Soldier';
import type { Camp } from '../world/Camp';
import type { Sfx } from '../audio/Sfx';
import type { Input } from './Input';
import type { ActId, Save, Stat } from './Career';

export interface Ctx {
  scene: Scene;
  camera: PerspectiveCamera;
  player: Soldier;
  camp: Camp;
  sfx: Sfx;
  input: Input;
  save: Save;
  /** activity HUD container (cleared between activities) */
  hud: HTMLElement;
  /** bottom touch buttons container for this activity */
  pad: HTMLElement;
  toast(msg: string): void;
  npcs: Soldier[];
}

export interface Result {
  score: number;          // 0..100
  title: string;
  lines: string[];
  stats: Partial<Record<Stat, number>>;
  medal?: string;
  energy: number;         // energy cost
}

export interface Activity {
  readonly id: ActId;
  readonly name: string;
  /** soldier spot and heading to start from */
  begin(): void;
  /** returns a result once finished */
  update(dt: number): Result | null;
  end(): void;
  /** the camera is fully driven by the activity */
  ownsCamera: boolean;
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function el(html: string): HTMLElement {
  const d = document.createElement('div');
  d.innerHTML = html.trim();
  return d.firstElementChild as HTMLElement;
}

export function padBtn(ctx: Ctx, label: string, onDown: () => void, cls = ''): HTMLButtonElement {
  const b = document.createElement('button');
  b.textContent = label; b.className = cls;
  b.addEventListener('pointerdown', e => { e.preventDefault(); onDown(); });
  ctx.pad.appendChild(b);
  return b;
}
