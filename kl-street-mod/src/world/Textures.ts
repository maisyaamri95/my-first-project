import { CanvasTexture, RepeatWrapping, SRGBColorSpace, Texture } from 'three';

export function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  draw(el.getContext('2d')!);
  return el;
}

export function tex(el: HTMLCanvasElement, repeat = false): CanvasTexture {
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

const cache = new Map<string, Texture>();
export function cached(key: string, make: () => Texture): Texture {
  let t = cache.get(key);
  if (!t) { t = make(); cache.set(key, t); }
  return t;
}

// soft round glow, white; tint with material colour
export function glowTex(): Texture {
  return cached('glow', () => tex(canvas(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  })));
}

export function smokeTex(): Texture {
  return cached('smoke', () => tex(canvas(128, 128, c => {
    for (let i = 0; i < 14; i++) {
      const x = 40 + Math.random() * 48, y = 40 + Math.random() * 48, r = 20 + Math.random() * 26;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    }
  })));
}

export function carbonTex(): Texture {
  return cached('carbon', () => tex(canvas(64, 64, c => {
    c.fillStyle = '#111'; c.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
      c.fillStyle = ((x + y) / 8) % 2 ? '#2a2a2e' : '#1a1a1d';
      c.fillRect(x, y, 8, 4);
      c.fillStyle = ((x + y) / 8) % 2 ? '#1a1a1d' : '#2a2a2e';
      c.fillRect(x, y + 4, 8, 4);
    }
  }), true));
}

// Malaysian plate: black, white letters
export function plateTex(text: string): Texture {
  return cached('plate:' + text, () => tex(canvas(256, 64, c => {
    c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#555'; c.lineWidth = 4; c.strokeRect(2, 2, 252, 60);
    c.fillStyle = '#f4f4f4'; c.font = 'bold 40px Arial, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text.toUpperCase().slice(0, 9), 128, 34);
  })));
}

// Jalur Gemilang
export function flagTex(): Texture {
  return cached('flag', () => tex(canvas(560, 280, c => {
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#cc0001'; c.fillRect(0, i * 20, 560, 20); }
    c.fillStyle = '#010066'; c.fillRect(0, 0, 280, 160);
    c.fillStyle = '#ffcc00';
    c.beginPath(); c.arc(105, 80, 56, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#010066';
    c.beginPath(); c.arc(122, 80, 48, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffcc00';
    c.beginPath();
    for (let i = 0; i < 28; i++) {
      const r = i % 2 ? 20 : 46, a = -Math.PI / 2 + i * Math.PI / 14;
      c.lineTo(200 + Math.cos(a) * r, 80 + Math.sin(a) * r);
    }
    c.fill();
  })));
}

// dark soft rectangle for under-car ambient occlusion
export function aoTex(): Texture {
  return cached('ao', () => tex(canvas(128, 128, c => {
    c.filter = 'blur(14px)';
    c.fillStyle = 'rgba(0,0,0,.95)';
    c.fillRect(26, 22, 76, 84);
  })));
}
