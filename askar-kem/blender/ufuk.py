"""A tiling strip of distant rainforest edge, put together from the pictures of our own trees (src/assets/tekstur/jauh.webp).
   python blender/ufuk.py <tekstur dir>        writes ufuk.webp (2048 x 256, transparent sky)"""
import sys, numpy as np
from PIL import Image
d = sys.argv[1]; a = Image.open(f'{d}/jauh.webp').convert('RGBA'); w, h = a.width // 4, a.height // 2; W, H = 2048, 256
T = []
for i in range(8):
    t = a.crop((i % 4 * w, i // 4 * h, i % 4 * w + w, i // 4 * h + h)); bb = t.getchannel('A').getbbox(); T.append(t.crop(bb) if bb else None)
r = np.random.default_rng(5); out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); use = [i for i, t in enumerate(T) if t is not None]
for row in range(5):
    k = row / 4; n = 34 - row * 2
    for j in range(n):
        i = r.choice(use, p=np.array([1 if q < 4 else .8 for q in use]) / sum(1 if q < 4 else .8 for q in use)); t = T[i]; hh = int(H * (1.02 - .42 * k) * r.uniform(.62, .98)); ww = max(4, int(t.width * hh / t.height)); ww = min(ww, 210); q = t.resize((ww, hh), Image.LANCZOS)
        if r.random() < .5: q = q.transpose(Image.FLIP_LEFT_RIGHT)
        c = np.asarray(q).astype(float); haze = np.array([150, 172, 176]); m = .42 * (1 - k); lit = r.uniform(.72, 1.02) * (.8 + .25 * k); c[..., :3] = c[..., :3] * lit * (1 - m) + haze * m * .72; q = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGBA'); x = int((j + r.random()) * W / n); y = H - hh + int(6 * (1 - k))
        for ox in (-W, 0, W): out.alpha_composite(q, (max(0, x + ox), y), (max(0, -(x + ox)), 0)) if -ww < x + ox < W else None
# dark undergrowth closes the foot
c = np.asarray(out).astype(float); al = c[..., 3:] / 255; yy = np.linspace(0, 1, H)[:, None, None]; xx = np.arange(W)[None, :, None] / W * 6.2832; bush = .62 + .03 * np.sin(xx * 23) + .025 * np.sin(xx * 57 + 1) + .015 * np.sin(xx * 131 + 2); foot = np.clip((yy - bush) / .05, 0, 1); n = np.random.default_rng(2).random((H, W, 1)) * 18; dark = np.array([44, 58, 30]) + n
rgbv = np.where(al > .02, c[..., :3], dark); shade = 1 - .5 * np.clip((yy - .45) / .5, 0, 1); rgbv = rgbv * shade; A = np.maximum(c[..., 3:], foot * 255)
Image.fromarray(np.concatenate([np.clip(rgbv, 0, 255), A], -1).astype(np.uint8), 'RGBA').save(f'{d}/ufuk.webp', quality=84, method=6, alpha_quality=80)
