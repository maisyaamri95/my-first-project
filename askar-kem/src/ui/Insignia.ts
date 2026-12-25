import type { Path } from '../game/Career';

// Generic rank slides: pips and an emblem for officers, chevrons for other ranks.
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 9, rr = i % 2 ? r * 0.5 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}
function emblem(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  // simple crown shape
  g.beginPath();
  g.moveTo(x - s, y + s * 0.6); g.lineTo(x - s, y - s * 0.2); g.lineTo(x - s * 0.5, y + s * 0.15); g.lineTo(x, y - s * 0.7);
  g.lineTo(x + s * 0.5, y + s * 0.15); g.lineTo(x + s, y - s * 0.2); g.lineTo(x + s, y + s * 0.6); g.closePath(); g.fill();
  g.fillRect(x - s, y + s * 0.7, s * 2, s * 0.25);
}
function chevron(g: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  g.beginPath();
  g.moveTo(x - w, y); g.lineTo(x, y + w * 0.55); g.lineTo(x + w, y);
  g.lineTo(x + w, y + w * 0.28); g.lineTo(x, y + w * 0.83); g.lineTo(x - w, y + w * 0.28); g.closePath(); g.fill();
}

export function drawInsignia(cv: HTMLCanvasElement, path: Path, rank: number): void {
  const g = cv.getContext('2d')!, W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#2f3b22'; g.beginPath(); g.roundRect(W * 0.22, 2, W * 0.56, H - 4, 8); g.fill();
  g.strokeStyle = '#1b2414'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#e8c547';
  const cx = W / 2;
  if (path === 'pegawai') {
    if (rank === 0) { g.fillStyle = '#f2f0e8'; g.fillRect(W * 0.22, H * 0.72, W * 0.56, H * 0.1); return; }
    if (rank <= 3) for (let i = 0; i < rank; i++) star(g, cx, H * 0.78 - i * H * 0.26, W * 0.13);
    else if (rank <= 6) { emblem(g, cx, H * 0.7, W * 0.14); for (let i = 0; i < rank - 4; i++) star(g, cx, H * 0.4 - i * H * 0.24, W * 0.11); }
    else {
      // generals: a red slide, crossed sword and baton, and one to four stars
      g.fillStyle = '#6a1a1e'; g.beginPath(); g.roundRect(W * 0.22, 2, W * 0.56, H - 4, 8); g.fill();
      g.strokeStyle = '#e8c547'; g.lineWidth = W * 0.035; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - W * 0.13, H * 0.92); g.lineTo(cx + W * 0.13, H * 0.66); g.moveTo(cx + W * 0.13, H * 0.92); g.lineTo(cx - W * 0.13, H * 0.66); g.stroke();
      g.fillStyle = '#e8c547';
      for (let i = 0; i < rank - 6; i++) star(g, cx, H * 0.54 - i * H * 0.15, W * 0.085);
    }
  } else {
    if (rank <= 1) { g.fillStyle = '#c9ccd4'; g.font = `700 ${Math.round(W * 0.14)}px Chakra Petch`; g.textAlign = 'center'; g.fillText(rank ? 'PBT' : 'RKT', cx, H * 0.56); return; }
    if (rank === 6) { emblem(g, cx, H * 0.48, W * 0.16); return; }
    if (rank === 7) { g.strokeStyle = '#e8c547'; g.lineWidth = W * 0.03; g.beginPath(); g.arc(cx, H * 0.5, W * 0.2, 0, Math.PI * 2); g.stroke(); emblem(g, cx, H * 0.5, W * 0.12); return; }
    const n = Math.min(3, rank - 1);
    for (let i = 0; i < n; i++) chevron(g, cx, H * 0.3 + i * H * 0.2, W * 0.22);
    if (rank === 5) emblem(g, cx, H * 0.13, W * 0.08);
  }
}
