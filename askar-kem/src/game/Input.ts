// Keyboard, mouse and touch input in one place.
export class Input {
  keys = new Set<string>();
  private edges: string[] = [];
  /** pointer position in -1..1 (x right, y up) */
  px = 0; py = 0;
  /** accumulated drag (pixels) since last read, for camera look */
  dragX = 0; dragY = 0;
  /** touch joystick vector, x right, y forward, length 0..1 */
  joyX = 0; joyY = 0;
  btn: Record<string, boolean> = {};
  touch = matchMedia('(pointer: coarse)').matches;
  /** a short tap or click on the picture this frame */
  klik = false;
  onFire: (() => void) | null = null;
  onWheel: ((d: number) => void) | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('keydown', e => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.edges.push(e.code);
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.btn = {}; });

    // mouse / touch on the 3D view: drag rotates the camera, click fires (range)
    let dragId = -1, lx = 0, ly = 0, moved = 0;
    canvas.addEventListener('pointerdown', e => {
      if (dragId !== -1) return;
      dragId = e.pointerId; lx = e.clientX; ly = e.clientY; moved = 0;
      canvas.setPointerCapture(e.pointerId);
      this.pointerAt(e);
    });
    canvas.addEventListener('pointermove', e => {
      this.pointerAt(e);
      if (e.pointerId !== dragId) return;
      this.dragX += e.clientX - lx; this.dragY += e.clientY - ly;
      moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly);
      lx = e.clientX; ly = e.clientY;
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== dragId) return;
      dragId = -1; if (moved < 8) this.klik = true;
      if (moved < 8 && e.button === 0 && !this.touch) this.onFire?.();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { this.onWheel?.(Math.sign(e.deltaY)); }, { passive: true });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }

  private pointerAt(e: PointerEvent): void {
    const r = this.canvas.getBoundingClientRect();
    this.px = (e.clientX - r.left) / r.width * 2 - 1;
    this.py = -((e.clientY - r.top) / r.height * 2 - 1);
  }

  /** key went down since the last call to edge() for that frame */
  pressed(code: string): boolean { return this.edges.includes(code); }
  endFrame(): void { this.edges.length = 0; this.dragX = this.dragY = 0; this.klik = false; }
  down(...codes: string[]): boolean { return codes.some(c => this.keys.has(c)); }

  /** movement intent: x right, y forward (keyboard WASD or touch joystick) */
  move(): { x: number; y: number } {
    let x = (this.down('KeyD') ? 1 : 0) - (this.down('KeyA') ? 1 : 0);
    let y = (this.down('KeyW') ? 1 : 0) - (this.down('KeyS') ? 1 : 0);
    if (this.joyX || this.joyY) { x = this.joyX; y = this.joyY; }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  run(): boolean { return this.down('ShiftLeft', 'ShiftRight') || !!this.btn.run; }

  /** wire a touch joystick (base element with a knob child) */
  joystick(base: HTMLElement, knob: HTMLElement): void {
    let id = -1, cx = 0, cy = 0;
    const R = 46;
    base.addEventListener('pointerdown', e => {
      id = e.pointerId; base.setPointerCapture(id);
      const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      mv(e);
    });
    const mv = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      this.joyX = dx / R; this.joyY = -dy / R;
    };
    base.addEventListener('pointermove', mv);
    const end = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; this.joyX = this.joyY = 0; knob.style.transform = ''; };
    base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  }

  hold(el: HTMLElement, name: string): void {
    el.addEventListener('pointerdown', e => { e.preventDefault(); this.btn[name] = true; el.setPointerCapture(e.pointerId); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { this.btn[name] = false; });
  }
}
