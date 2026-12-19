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
export function cached<T extends Texture>(key: string, make: () => T): T {
  let t = cache.get(key) as T | undefined;
  if (!t) { t = make(); cache.set(key, t); }
  return t;
}

// seeded random so textures look the same every load
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function glowTex(): Texture {
  return cached('glow', () => tex(canvas(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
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

// generic woodland camouflage (green, brown, dark), tiles seamlessly
/** digital (pixel) woodland camouflage in the style of Malaysian field uniforms:
 *  khaki base, light green, dark olive, brown and black clusters on a 4 px grid. Tiles seamlessly. */
export function camoTex(): Texture {
  return cached('celoreng', () => {
    const t = tex(canvas(256, 256, c => {
      const N = 64, cell = 4, r = rng(11);
      // value noise on a coarse lattice, wrapped so the tile repeats
      const lat = (n: number) => { const a: number[] = []; for (let i = 0; i < n * n; i++) a.push(r()); return a; };
      const field = (n: number, seed: number[]) => (x: number, y: number) => {
        const fx = x / N * n, fy = y / N * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        const g = (i: number, j: number) => seed[((j % n + n) % n) * n + ((i % n + n) % n)];
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        return (g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy;
      };
      const layers = [
        { col: '#7d8a55', f: field(8, lat(8)), th: 0.42 },  // light green
        { col: '#4a5530', f: field(8, lat(8)), th: 0.55 },  // olive
        { col: '#5e4630', f: field(10, lat(10)), th: 0.62 }, // brown
        { col: '#1f211b', f: field(12, lat(12)), th: 0.7 },  // black
      ];
      c.fillStyle = '#a99d76'; c.fillRect(0, 0, 256, 256); // khaki base
      for (const L of layers) {
        c.fillStyle = L.col;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const v = L.f(x, y) + (r() - 0.5) * 0.16; // pixel jitter gives the digital edge
          if (v > L.th) c.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    }), true);
    t.repeat.set(1.2, 1.2);
    return t;
  });
}

/** large-blotch three-colour paint for vehicles and the towed gun */
export function vehCamoTex(): Texture {
  return cached('vehcamo', () => tex(canvas(512, 256, c => {
    const r = rng(5);
    c.fillStyle = '#4f5a35'; c.fillRect(0, 0, 512, 256);
    for (const [col, n] of [['#2c3020', 16], ['#5e4a32', 14]] as [string, number][]) {
      c.fillStyle = col;
      for (let k = 0; k < n; k++) {
        const x = r() * 512, y = r() * 256;
        c.beginPath();
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr = 22 + r() * 34; c.lineTo(x + Math.cos(a) * rr * 1.7, y + Math.sin(a) * rr); }
        c.closePath(); c.fill();
      }
    }
    for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.06})`; c.fillRect(r() * 512, r() * 256, 2, 2); }
  }), true));
}

// rendered plaster wall with louvred windows, for camp buildings
export function wallTex(color: string, trim: string, windows = true): Texture {
  return cached('wall:' + color + trim + windows, () => tex(canvas(512, 256, c => {
    c.fillStyle = color; c.fillRect(0, 0, 512, 256);
    const r = rng(3);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.05})`; c.fillRect(r() * 512, r() * 256, 2 + r() * 6, 2 + r() * 6); }
    c.fillStyle = trim; c.fillRect(0, 226, 512, 30); // dado band
    if (windows) {
      for (let k = 0; k < 4; k++) {
        const x = 24 + k * 128;
        c.fillStyle = '#2a2f33'; c.fillRect(x, 70, 80, 100);
        c.fillStyle = '#e8e6df'; c.fillRect(x - 4, 66, 88, 6); c.fillRect(x - 4, 168, 88, 6);
        for (let s = 0; s < 9; s++) { c.fillStyle = 'rgba(200,210,215,.55)'; c.fillRect(x + 4, 76 + s * 10, 72, 4); }
      }
    }
    // rain stains
    for (let i = 0; i < 20; i++) {
      const g = c.createLinearGradient(0, 0, 0, 80);
      g.addColorStop(0, 'rgba(60,60,50,.18)'); g.addColorStop(1, 'rgba(60,60,50,0)');
      c.fillStyle = g; c.fillRect(r() * 512, 0, 3 + r() * 8, 40 + r() * 60);
    }
  }), true));
}

// corrugated roof sheets
export function roofTex(color: string): Texture {
  return cached('roof:' + color, () => tex(canvas(256, 256, c => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      const g = c.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(0.5, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(255,255,255,.12)');
      c.fillStyle = g; c.fillRect(x, 0, 16, 256);
    }
    const r = rng(11);
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(90,50,20,${r() * 0.12})`; c.fillRect(r() * 256, r() * 256, 4 + r() * 20, 2 + r() * 10); }
  }), true));
}

export function grassTex(): Texture {
  return cached('grass', () => tex(canvas(256, 256, c => {
    c.fillStyle = '#4d6b2e'; c.fillRect(0, 0, 256, 256);
    const r = rng(5);
    for (let i = 0; i < 5000; i++) {
      const v = r();
      c.fillStyle = v < 0.5 ? `rgba(30,55,15,${0.25 + r() * 0.3})` : `rgba(120,150,60,${0.15 + r() * 0.25})`;
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 2 + r() * 3);
    }
  }), true));
}

export function asphaltTex(): Texture {
  return cached('asphalt', () => tex(canvas(256, 256, c => {
    c.fillStyle = '#4a4b4d'; c.fillRect(0, 0, 256, 256);
    const r = rng(9);
    for (let i = 0; i < 7000; i++) { const v = 40 + r() * 60; c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(r() * 256, r() * 256, 1, 1); }
    for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 14, r() * 3, 0, 7); c.fill(); }
  }), true));
}

export function dirtTex(): Texture {
  return cached('dirt', () => tex(canvas(256, 256, c => {
    c.fillStyle = '#8a6a44'; c.fillRect(0, 0, 256, 256);
    const r = rng(13);
    for (let i = 0; i < 4000; i++) { c.fillStyle = r() < 0.5 ? 'rgba(60,40,20,.3)' : 'rgba(170,140,100,.25)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3); }
  }), true));
}

// red running track with white lane lines (u along the track, v across)
export function trackTex(): Texture {
  return cached('track', () => tex(canvas(64, 256, c => {
    c.fillStyle = '#9c3b2a'; c.fillRect(0, 0, 64, 256);
    const r = rng(17);
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.15})`; c.fillRect(r() * 64, r() * 256, 1, 1); }
    c.fillStyle = '#f0ede6';
    for (let l = 0; l <= 4; l++) c.fillRect(0, 4 + l * 62, 64, 3);
  }), true));
}

// building sign board: white letters on green, yellow edge
export function signTex(text: string, sub = '', bg = '#1d4d2a'): Texture {
  return cached('sign:' + text + sub + bg, () => tex(canvas(1024, 192, c => {
    c.fillStyle = bg; c.fillRect(0, 0, 1024, 192);
    c.strokeStyle = '#e8c547'; c.lineWidth = 10; c.strokeRect(5, 5, 1014, 182);
    c.fillStyle = '#ffffff'; c.textAlign = 'center';
    c.font = `700 ${sub ? 84 : 100}px "Chakra Petch", Arial, sans-serif`;
    c.fillText(text, 512, sub ? 104 : 130);
    if (sub) { c.font = '600 40px Barlow, Arial, sans-serif'; c.fillStyle = '#e8c547'; c.fillText(sub, 512, 160); }
  })));
}

// round paper target: rings 1..10
export function targetTex(): Texture {
  return cached('target', () => tex(canvas(256, 256, c => {
    c.fillStyle = '#f1ebd8'; c.fillRect(0, 0, 256, 256);
    for (let k = 10; k >= 1; k--) {
      const r = k * 12;
      c.fillStyle = k <= 4 ? '#1a1a1a' : '#f1ebd8';
      c.beginPath(); c.arc(128, 128, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = k <= 4 ? '#f1ebd8' : '#1a1a1a'; c.lineWidth = 1.5; c.stroke();
    }
    c.fillStyle = '#c0392b'; c.beginPath(); c.arc(128, 128, 4, 0, 7); c.fill();
  })));
}
