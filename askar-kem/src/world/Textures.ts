import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture } from 'three';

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

// corrugated roof sheets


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
    // shrink long titles so they always fit inside the border
    let fs = sub ? 84 : 100;
    do { c.font = `700 ${fs}px "Chakra Petch", Arial, sans-serif`; fs -= 4; } while (c.measureText(text).width > 960 && fs > 30);
    c.fillText(text, 512, sub ? 104 : 130);
    if (sub) {
      let ss = 40;
      do { c.font = `600 ${ss}px Barlow, Arial, sans-serif`; ss -= 2; } while (c.measureText(sub).width > 960 && ss > 18);
      c.fillStyle = '#e8c547'; c.fillText(sub, 512, 160);
    }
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

// ---------------------------------------------------------------- procedural helpers
/** tileable value noise, several octaves, values 0..1 */
export function noise2(size: number, base: number, octaves: number, seed: number): Float32Array {
  const out = new Float32Array(size * size), r = rng(seed);
  let amp = 1, tot = 0, n = base;
  for (let o = 0; o < octaves; o++) {
    const lat = new Float32Array(n * n); for (let i = 0; i < n * n; i++) lat[i] = r();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * n, fy = y / size * n, x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const g = (i: number, j: number) => lat[((j % n + n) % n) * n + ((i % n + n) % n)];
      out[y * size + x] += amp * ((g(x0, y0) * (1 - sx) + g(x0 + 1, y0) * sx) * (1 - sy) + (g(x0, y0 + 1) * (1 - sx) + g(x0 + 1, y0 + 1) * sx) * sy);
    }
    tot += amp; amp *= 0.5; n *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
/** tangent-space normal map from a height field (wraps at the edges) */
export function normalTex(h: Float32Array, w: number, hgt: number, strength: number, repeat = true): Texture {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt;
  const g = c.getContext('2d')!, img = g.createImageData(w, hgt);
  const at = (x: number, y: number) => h[((y + hgt) % hgt) * w + ((x + w) % w)];
  for (let y = 0; y < hgt; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
const hex = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

// ---------------------------------------------------------------- uniforms
/** digital celoreng matched to the fabric photo the player sent: green ground, sand, brown and a few
 *  navy pixels in ragged clusters, with the ripstop grid of the cloth */
export const camoTex = (): Texture => lorengTex('celoreng', ['#3d7448', '#cbbb98', '#654537', '#1e2342']);
/** the digital cloth pattern in any four colours: [ground, light, dark, accent] */
export function lorengTex(key: string, c4: [string, string, string, string]): Texture {
  return cached(key, () => {
    const S = 512, P = 4, N = S / P;
    const r = rng(7);
    // one field per colour; the fine octaves make the stepped, ragged digital edges
    const f = [noise2(N, 12, 4, 11), noise2(N, 14, 4, 23), noise2(N, 20, 3, 37)];
    const cut = (a: Float32Array | number[], share: number) => { const v = Array.from(a).sort((x, y) => x - y); return v[Math.floor(v.length * (1 - share))]; };
    // shares measured from the photo: sand ~40 %, brown ~20 %, navy ~4 %, green the rest
    const th = [cut(f[0], 0.4), cut(f[1], 0.24), cut(f[2], 0.05)];
    const [green, sand, brown, navy] = c4.map(hex);
    const cell: number[][] = [];
    for (let i = 0; i < N * N; i++) {
      const j = () => (r() - 0.5) * 0.1;
      let col = green;
      if (f[0][i] + j() > th[0]) col = sand;
      if (f[1][i] + j() > th[1]) col = brown;
      if (f[2][i] + j() > th[2] && col !== sand) col = navy;
      cell.push(col);
    }
    const t = tex(canvas(S, S, c => {
      const img = c.createImageData(S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const col = cell[((y / P) | 0) * N + ((x / P) | 0)];
        // ripstop: a slightly raised thread every 16 px both ways, plus fibre noise
        const grid = (x % 16 === 0 || y % 16 === 0) ? 10 : 0;
        const v = grid + ((x + y) % 3 === 0 ? -5 : 0) + (r() - 0.5) * 9;
        const i = (y * S + x) * 4;
        img.data[i] = Math.min(255, Math.max(0, col[0] + v)); img.data[i + 1] = Math.min(255, Math.max(0, col[1] + v)); img.data[i + 2] = Math.min(255, Math.max(0, col[2] + v)); img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }), true);
    t.repeat.set(1.3, 1.3);
    return t;
  });
}
/** cotton twill weave normal map shared by every uniform */
export function fabricNormal(): Texture {
  return cached('fabricN', () => {
    const S = 128, h = new Float32Array(S * S), r = rng(3);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = 0.5 + 0.5 * Math.sin((x + y) * Math.PI / 2) * 0.6 + 0.25 * Math.sin(x * Math.PI) + (r() - 0.5) * 0.3;
    const t = normalTex(h, S, S, 0.6); t.repeat.set(10, 10); return t;
  });
}
/** plain work dress (baju kerja): olive cotton with fading and a fine weave */
export function oliveTex(): Texture {
  return cached('olive', () => {
    const S = 256, n = noise2(S, 4, 4, 9), r = rng(4), b = hex('#4f5634');
    return tex(canvas(S, S, c => {
      const img = c.createImageData(S, S);
      for (let i = 0; i < S * S; i++) {
        const x = i % S, y = (i / S) | 0, v = (n[i] - 0.5) * 26 + ((x + y) % 3 === 0 ? -7 : 0) + (r() - 0.5) * 8;
        img.data[i * 4] = b[0] + v; img.data[i * 4 + 1] = b[1] + v; img.data[i * 4 + 2] = b[2] + v * 0.8; img.data[i * 4 + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }), true);
  });
}
/** wool felt (beret): grey-scale fibre noise used with the beret colour */
export function feltTex(): Texture {
  return cached('felt', () => {
    const S = 256, n = noise2(S, 16, 4, 77), r = rng(8);
    return tex(canvas(S, S, c => {
      const img = c.createImageData(S, S);
      for (let i = 0; i < S * S; i++) { const v = 205 + (n[i] - 0.5) * 70 + (r() - 0.5) * 40; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
      c.putImageData(img, 0, 0);
    }), true);
  });
}
export function feltNormal(): Texture {
  return cached('feltN', () => { const S = 128; const t = normalTex(noise2(S, 32, 3, 78), S, S, 3); t.repeat.set(3, 3); return t; });
}
/** skin: soft pores and blotches (grey-scale, multiplied by the skin colour) */
export function skinTex(): Texture {
  return cached('skin', () => {
    const S = 256, n = noise2(S, 8, 4, 31), r = rng(12);
    return tex(canvas(S, S, c => {
      const img = c.createImageData(S, S);
      for (let i = 0; i < S * S; i++) {
        const v = 236 + (n[i] - 0.5) * 34 + (r() < 0.04 ? -18 : 0);
        img.data[i * 4] = Math.min(255, v + 6); img.data[i * 4 + 1] = v - 2; img.data[i * 4 + 2] = v - 6; img.data[i * 4 + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }), true);
  });
}
export function skinNormal(): Texture {
  return cached('skinN', () => { const S = 128, r = rng(13), h = noise2(S, 24, 2, 14); for (let i = 0; i < h.length; i++) if (r() < 0.05) h[i] -= 0.4; const t = normalTex(h, S, S, 1.2); t.repeat.set(2, 2); return t; });
}
/** short military haircut: dark scalp showing through cropped hair */
export function hairTex(): Texture {
  return cached('hair', () => {
    const S = 128, r = rng(19);
    return tex(canvas(S, S, c => {
      c.fillStyle = '#2a211b'; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(8,6,5,${0.4 + r() * 0.5})`; c.fillRect(r() * S, r() * S, 1, 1 + r() * 2); }
    }), true);
  });
}

// ---------------------------------------------------------------- buildings
// rendered plaster wall with louvred windows, for camp buildings
export function wallTex(color: string, trim: string, windows = true): Texture {
  return cached('wall:' + color + trim + windows, () => {
    const W = 1024, H = 512, n = noise2(256, 8, 5, 3), r = rng(3);
    return tex(canvas(W, H, c => {
      c.fillStyle = color; c.fillRect(0, 0, W, H);
      // plaster: blotchy tone from noise
      const img = c.getImageData(0, 0, W, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = (n[(y % 256) * 256 + (x % 256)] - 0.5) * 30 + (r() - 0.5) * 8, i = (y * W + x) * 4;
        img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v;
      }
      c.putImageData(img, 0, 0);
      // damp and mould creeping up from the ground, above the dado
      const damp = c.createLinearGradient(0, H - 150, 0, H - 60);
      damp.addColorStop(0, 'rgba(70,75,50,0)'); damp.addColorStop(1, 'rgba(70,75,50,.35)');
      c.fillStyle = damp; c.fillRect(0, H - 150, W, 90);
      c.fillStyle = trim; c.fillRect(0, H - 60, W, 60); // dado band
      for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.12})`; c.fillRect(r() * W, H - 60 + r() * 60, 2 + r() * 10, 1 + r() * 4); }
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, H - 62, W, 3);
      if (windows) {
        for (let k = 0; k < 4; k++) {
          const x = 48 + k * 256, y0 = 130, ww = 160, wh = 200;
          // stain streak under each sill
          const g = c.createLinearGradient(0, y0 + wh, 0, y0 + wh + 120);
          g.addColorStop(0, 'rgba(50,48,40,.35)'); g.addColorStop(1, 'rgba(50,48,40,0)');
          c.fillStyle = g; c.fillRect(x + 10, y0 + wh, ww - 20, 120);
          c.fillStyle = '#1d2226'; c.fillRect(x, y0, ww, wh);
          // glass louvres catching the sky
          for (let sl = 0; sl < 13; sl++) {
            const ly = y0 + 8 + sl * 15, lg = c.createLinearGradient(0, ly, 0, ly + 10);
            lg.addColorStop(0, 'rgba(210,225,235,.85)'); lg.addColorStop(1, 'rgba(120,140,150,.55)');
            c.fillStyle = lg; c.fillRect(x + 8, ly, ww - 16, 9);
          }
          c.fillStyle = '#efece4'; c.fillRect(x - 8, y0 - 10, ww + 16, 12); c.fillRect(x - 10, y0 + wh, ww + 20, 14); c.fillRect(x + ww / 2 - 3, y0, 6, wh);
          c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 10, y0 + wh + 14, ww + 20, 4);
        }
      }
      // rain streaks from the eaves
      for (let i = 0; i < 40; i++) {
        const g = c.createLinearGradient(0, 0, 0, 140);
        g.addColorStop(0, 'rgba(60,60,50,.22)'); g.addColorStop(1, 'rgba(60,60,50,0)');
        c.fillStyle = g; c.fillRect(r() * W, 0, 2 + r() * 10, 60 + r() * 100);
      }
    }), true);
  });
}
export function plasterNormal(): Texture {
  return cached('plasterN', () => { const S = 256; return normalTex(noise2(S, 32, 4, 41), S, S, 2.5); });
}
// corrugated zinc roof sheets with rust runs
export function roofTex(color: string): Texture {
  return cached('roof:' + color, () => {
    const S = 512, n = noise2(128, 4, 4, 11), r = rng(11);
    return tex(canvas(S, S, c => {
      c.fillStyle = color; c.fillRect(0, 0, S, S);
      const img = c.getImageData(0, 0, S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = (n[((y >> 2) % 128) * 128 + ((x >> 2) % 128)] - 0.5) * 36, i = (y * S + x) * 4; img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v; }
      c.putImageData(img, 0, 0);
      for (let i = 0; i < 70; i++) {
        const x = r() * S, y = r() * S, g = c.createLinearGradient(0, y, 0, y + 60 + r() * 80);
        g.addColorStop(0, `rgba(120,60,25,${0.15 + r() * 0.25})`); g.addColorStop(1, 'rgba(120,60,25,0)');
        c.fillStyle = g; c.fillRect(x, y, 2 + r() * 5, 140);
      }
      for (let y = 0; y < S; y += 128) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y, S, 3); } // sheet overlaps
    }), true);
  });
}
export function roofNormal(): Texture {
  return cached('roofN', () => { const W = 256, H = 64, h = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) h[y * W + x] = Math.sin(x / W * Math.PI * 2 * 16) * 0.5 + 0.5; return normalTex(h, W, H, 3); });
}

// ---------------------------------------------------------------- ground
export function grassTex(): Texture {
  return cached('grass', () => {
    const S = 512, n = noise2(S, 4, 5, 5), r = rng(5);
    return tex(canvas(S, S, c => {
      const img = c.createImageData(S, S);
      const a = hex('#3f5c24'), b = hex('#6a8436'), d = hex('#8a8a4a');
      for (let i = 0; i < S * S; i++) {
        const v = n[i], dry = Math.max(0, v - 0.62) * 2.4;
        for (let k = 0; k < 3; k++) img.data[i * 4 + k] = a[k] + (b[k] - a[k]) * v + (d[k] - a[k]) * dry;
        img.data[i * 4 + 3] = 255;
      }
      c.putImageData(img, 0, 0);
      // individual blades: short strokes in mixed greens with a highlight tip
      for (let i = 0; i < 26000; i++) {
        const x = r() * S, y = r() * S, l = 3 + r() * 7, ang = -Math.PI / 2 + (r() - 0.5) * 0.9;
        const dark = r() < 0.5;
        c.strokeStyle = dark ? `rgba(28,48,14,${0.35 + r() * 0.3})` : `rgba(${110 + r() * 50},${140 + r() * 40},${50 + r() * 20},${0.3 + r() * 0.3})`;
        c.lineWidth = 0.8 + r() * 0.8;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l); c.stroke();
      }
      // clover and bare soil specks
      for (let i = 0; i < 500; i++) { c.fillStyle = r() < 0.6 ? 'rgba(70,100,40,.6)' : 'rgba(110,90,60,.5)'; c.beginPath(); c.arc(r() * S, r() * S, 1 + r() * 2.5, 0, 7); c.fill(); }
    }), true);
  });
}
export function grassNormal(): Texture {
  return cached('grassN', () => { const S = 256, h = noise2(S, 64, 2, 6); return normalTex(h, S, S, 2); });
}
/** a grass tuft card: alpha-cut blades for instanced clumps */
export function tuftTex(): Texture {
  return cached('tuft', () => {
    const r = rng(17), W = 256, H = 256;
    const t = tex(canvas(W, H, c => {
      // thin tapering blades, darker and denser at the root, some bent over, a few dry ones
      // blades bunch toward the middle of the card and fan outward, so no card edge or solid root strip shows
      for (let i = 0; i < 110; i++) {
        const off = ((r() + r() + r()) / 3 - 0.5) * 2; // -1..1, peaked at 0
        const x = W / 2 + off * W * 0.36, h = 70 + r() * 180, lean = off * 60 * (h / 250) + (r() - 0.5) * 30, w = 1.1 + r() * 1.8;
        const dry = r() < 0.12, g = c.createLinearGradient(0, H, 0, H - h);
        g.addColorStop(0, '#3d5a22'); g.addColorStop(0.45, dry ? '#7d7a3e' : '#46702a'); g.addColorStop(1, dry ? '#b8ad6a' : r() < 0.5 ? '#7fae45' : '#62913a');
        c.fillStyle = g; c.beginPath();
        c.moveTo(x - w, H);
        c.quadraticCurveTo(x - w * 0.5 + lean * 0.35, H - h * 0.55, x + lean, H - h);
        c.quadraticCurveTo(x + w * 0.5 + lean * 0.35, H - h * 0.55, x + w, H);
        c.fill();
      }
    }));
    return t;
  });
}

/** one fern frond on a tall card: a curved rachis with paired leaflets that shorten toward the tip */
export function fernTex(): Texture {
  return cached('fern', () => {
    const r = rng(31), W = 128, H = 512;
    return tex(canvas(W, H, c => {
      const cx = W / 2;
      c.strokeStyle = '#3a4f1c'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, H); c.quadraticCurveTo(cx + 6, H * 0.5, cx, 6); c.stroke();
      for (let y = H - 20; y > 10; y -= 9) {
        const f = y / H, len = 8 + 50 * Math.sin(Math.min(1, f * 1.15) * Math.PI * 0.95), x0 = cx + 6 * Math.sin((1 - f) * Math.PI) * 0.5;
        for (const sd of [-1, 1]) {
          const g = 90 + Math.floor(r() * 40);
          c.fillStyle = `rgb(${40 + Math.floor(r() * 25)},${g},${30 + Math.floor(r() * 20)})`;
          c.beginPath(); c.moveTo(x0, y);
          c.quadraticCurveTo(x0 + sd * len * 0.5, y - 9, x0 + sd * len, y - 4 - len * 0.12);
          c.quadraticCurveTo(x0 + sd * len * 0.5, y + 3, x0, y + 3); c.fill();
        }
      }
    }));
  });
}
/** a card of broad tropical leaves for understorey shrubs */
export function bushTex(): Texture {
  return cached('bush', () => {
    const r = rng(41), S = 256;
    return tex(canvas(S, S, c => {
      for (let i = 0; i < 46; i++) {
        const x = 30 + r() * 196, y = 40 + r() * 200, a = r() * Math.PI * 2, L = 26 + r() * 34, w = L * 0.36;
        c.save(); c.translate(x, y); c.rotate(a);
        const g = c.createLinearGradient(0, 0, L, 0); const d = r();
        g.addColorStop(0, d < 0.15 ? '#5d6b2a' : '#264a1a'); g.addColorStop(1, d < 0.15 ? '#8f8a3c' : r() < 0.5 ? '#4d8a2e' : '#3c7425');
        c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.5, -w, L, 0); c.quadraticCurveTo(L * 0.5, w, 0, 0); c.fill();
        c.strokeStyle = 'rgba(200,230,150,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.95, 0); c.stroke();
        c.restore();
      }
    }));
  });
}
/** jungle floor: dead leaves, twigs and bare soil */
export function litterTex(): Texture {
  return cached('litter', () => {
    const r = rng(51), S = 512;
    const t = tex(canvas(S, S, c => {
      c.fillStyle = '#4a3a26'; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 2600; i++) {
        const x = r() * S, y = r() * S, L = 4 + r() * 12, a = r() * Math.PI;
        const tone = r(); c.fillStyle = tone < 0.4 ? '#6b5233' : tone < 0.7 ? '#8a6a3c' : tone < 0.85 ? '#3b2d1c' : '#5b6a2c';
        c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, L, L * 0.4, 0, 0, Math.PI * 2); c.fill(); c.restore();
        // draw across the seams so it tiles
        if (x < 16 || y < 16) { c.save(); c.translate(x + S, y + S); c.rotate(a); c.beginPath(); c.ellipse(0, 0, L, L * 0.4, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      }
      c.strokeStyle = '#2e2216'; c.lineWidth = 1.5;
      for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, a = r() * Math.PI, L = 10 + r() * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); }
    }), true);
    t.repeat.set(60, 90);
    return t;
  });
}

// ------------------------------------------------------------------ textures baked in Blender (src/assets/tekstur)
const baked = new Map<string, Texture>();
export async function loadTekstur(files: Record<string, string>, progress: (k: number) => void): Promise<void> {
  const all = Object.entries(files); let n = 0; if (!all.length) progress(1);
  await Promise.all(all.map(async ([k, url]) => {
    const name = k.split('/').pop()!.replace(/\.\w+$/, ''), im = new Image(); im.src = url; await im.decode();
    const t = new Texture(im); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = /_(n|r|ao)$/.test(name) ? '' : SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; baked.set(name, t); progress(++n / all.length);
  }));
}
/** a baked texture; repeat makes an own copy that shares the image */
export function tekstur(name: string, repeat?: [number, number]): Texture { const t = baked.get(name); if (!t) throw new Error('tekstur ' + name); if (!repeat) return t; const c = t.clone(); c.repeat.set(...repeat); c.needsUpdate = true; return c; }
