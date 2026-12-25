"""Tileable PBR textures (colour, normal, roughness) and the tropical leaf atlas, all made from noise and shapes here.
   python blender/tekstur.py <out dir>        numpy + Pillow only; writes webp files into src/assets/tekstur"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]; os.makedirs(out, exist_ok=True); N = 512
def fbm(seed, beta=2.0, lo=1, hi=999, ax=1, ay=1, n=N):
    """noise with a 1/f^beta spectrum: periodic by construction, so every texture tiles"""
    r = np.random.default_rng(seed); fy, fx = np.meshgrid(np.fft.fftfreq(n) * n * ay, np.fft.fftfreq(n) * n * ax, indexing='ij'); f = np.hypot(fx, fy); f[0, 0] = 1
    a = f ** (-beta / 2) * ((f >= lo) & (f <= hi)); a[0, 0] = 0
    h = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * a).real; h -= h.min(); return h / h.max()
def st(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): k = np.asarray(k)[..., None] if np.ndim(k) == 2 else k; return np.asarray(a, float) * (1 - k) + np.asarray(b, float) * k
def normal(h, s, n=N):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    v = np.stack([-dx, dy, np.ones_like(h)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); return v * .5 + .5
def save(name, col, h, s, rough, q=80):
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    im(col).save(f'{out}/{name}.webp', quality=q, method=6); im(normal(h, s)).save(f'{out}/{name}_n.webp', quality=q, method=6); im(rough).resize((256, 256)).save(f'{out}/{name}_r.webp', quality=70, method=6)
Y, X = np.mgrid[0:N, 0:N] / N
rgb = lambda c: np.array([(c >> 16 & 255), (c >> 8 & 255), (c & 255)]) / 255.
ones = np.ones((N, N, 3)); fine = fbm(1, .3, 40); mid = fbm(2, 1.6, 4); big = fbm(3, 2.6, 1, 40); streak = fbm(4, 1.5, 1, 999, 1, 9)

# painted plaster: near white (tinted by vertex colour), roller texture, faint rain streaks, hairline cracks
crack = st(1 - abs(fbm(5, 2.2, 3) - .5) * 60, .2, 1) * st(big, .6, .8)
save('dinding', ones * (.93 + .05 * (fine - .5) - .11 * st(streak, .5, .9) * st(mid, .35, .8) - .16 * crack)[..., None] * mix([1, 1, 1], [.95, .93, .86], st(big, .4, .9)), fine * .5 + mid * .7 - crack * .6, 1.6, .78 + .16 * mid)
# concrete
pore = st(fbm(6, .6, 30), .76, .84)
save('simen', mix(rgb(0xa9a69d), rgb(0x7f7c73), st(mid * .6 + big * .5, .3, .85)) * (1 - .35 * pore)[..., None] * (.94 + .12 * fine)[..., None], mid + fine * .4 - pore * .7, 2.4, .82 + .14 * mid)
# bricks 8 x 16 with mortar
def bond(nx, ny, gap, off=.5):
    r = np.floor(Y * ny); x = X * nx + (r % 2) * off; c = np.floor(x) % nx; u, v = x % 1, (Y * ny) % 1
    d = np.minimum(np.minimum(u, 1 - u) / nx, np.minimum(v, 1 - v) / ny); idr = np.random.default_rng(9).random((ny, nx + 1)); return st(d, gap * .5, gap * 1.4), idr[r.astype(int), c.astype(int)], u, v
b, i, *_ = bond(4, 12, .007)
save('bata', mix(rgb(0xb9b0a2), mix(rgb(0x8c3f2a), rgb(0xb4613f), i) * (.8 + .4 * mid)[..., None], b), b * 1.2 + mid * .3 + fine * .2, 3.2, .9 - .1 * b)
# clay roof tiles: rows of curved tiles, mossy lower edges
r = np.floor(Y * 8); u = (X * 8 + (r % 2) * .5) % 1; v = (Y * 8) % 1; idt = np.random.default_rng(3).random((8, 9))[r.astype(int), np.floor(X * 8 + (r % 2) * .5).astype(int)]
h = np.sin(u * math.pi) ** .7 * .55 + v * .6; edge = st(v, .9, 1.0) + st(abs(u - .5), .44, .5)
save('genting', mix(mix(rgb(0x8f3d25), rgb(0xb65a38), idt), rgb(0x4e4a38), st(mid, .52, .8) * .6) * (1 - .55 * np.clip(edge, 0, 1))[..., None] * (.86 + .28 * fine)[..., None], h, 5, .72 + .2 * mid)
# corrugated zinc: neutral (tinted), rust runs
w = np.sin(X * math.tau * 14) * .5 + .5; rust = st(streak * .7 + mid * .5, .62, .88)
save('zink', mix(np.array([.86, .88, .89]) * (.9 + .12 * w)[..., None], rgb(0x8a5534), rust * .75) * (.95 + .08 * fine)[..., None], w + .1 * mid, 7, .42 + .4 * rust + .08 * mid)
# floor tiles 4 x 4, neutral
b, i, *_ = bond(4, 4, .006, 0)
save('jubin', mix(np.array([.55, .53, .5]), ones * (.86 + .06 * i + .07 * mid)[..., None] * [1, .985, .955], b), b, 2, .62 - .36 * b + .08 * mid)
# timber planks, neutral brown
r = np.floor(Y * 5); i = np.random.default_rng(9).random(5)[r.astype(int)]; v = (Y * 5) % 1; b = st(np.minimum(v, 1 - v) / 5, .0008, .0032); u = (X + np.random.default_rng(4).random(5)[r.astype(int)]) % 1; b = b * (.55 + .45 * st(np.minimum(u, 1 - u), .0006, .002)); grain = fbm(11, 1.1, 2, 999, 1, 22); knot = fbm(15, 2.0, 2, 60, 1, 5)
save('kayu', mix(rgb(0x4a3322), mix(rgb(0x8d6a49), rgb(0xb89469), st(grain * .62 + knot * .3 + i * .22, .25, .9)), b) * (.93 + .12 * fine)[..., None], b * .7 + grain * .35, 1.8, .5 + .2 * grain)
# smooth painted wall for clean rooms, and beach sand
save('cat', ones * (.955 + .03 * (fine - .5) + .02 * (big - .5))[..., None], fine * .5 + mid * .15, .7, .62 + .08 * mid)
rip = np.sin((Y + .035 * (fbm(41, 2.2, 1, 30) - .5) * 4) * math.tau * 11 + fbm(42, 2.0, 2) * 5) * .5 + .5; grit = fbm(43, .1, 80)
save('pasir', mix(rgb(0xb9a67f), rgb(0xe2d3ae), st(rip * .35 + mid * .45 + big * .3, .2, .9)) * (.86 + .24 * grit)[..., None], rip * .55 + grit * .3 + mid * .4, 2.6, .94 - .06 * mid)
# asphalt: aggregate, worn patches, tar lines
agg = fbm(12, .05, 90); wear = .25 + .3 * st(big * .3 + mid * .7, .3, .8); tar = st(1 - abs(fbm(13, 2.6, 2) - .5) * 80, .3, 1) * st(fbm(14, 2.4, 1), .55, .7)
save('asfalt', (mix([.255, .255, .26], [.40, .395, .38], wear * .7) * (.72 + .56 * agg)[..., None]) * (1 - .55 * tar)[..., None], agg * .8 + mid * .3 - tar * .4, 2.6, .92 - .18 * wear - .3 * tar)
# interlocking pavers
b, i, *_ = bond(6, 12, .005)
save('paver', mix(rgb(0x4d4841), mix(rgb(0x9b8f80), rgb(0xb4836a), st(i, .55, .75)) * (.8 + .35 * mid)[..., None], b), b + fine * .25, 2.6, .86 + 0 * mid)
# grass, wet earth and forest floor: thousands of short strokes, wrapped around the edges
def strokes(n, l, wd, cols, seed, base, blur=0, curl=0):
    r = np.random.default_rng(seed); S = 2; im = Image.new('RGB', (N * S, N * S), base); hh = Image.new('L', (N * S, N * S), 40); d, dh = ImageDraw.Draw(im), ImageDraw.Draw(hh)
    for k in range(n):
        x, y, a, L = r.random() * N * S, r.random() * N * S, r.random() * math.tau, l * S * (.5 + r.random()); c = cols[r.integers(len(cols))]; f = .55 + .6 * k / n * (.75 + .5 * r.random()); c = tuple(int(min(255, q * f)) for q in c); hv = int(60 + 190 * k / n)
        for ox in (-N * S, 0, N * S):
            for oy in (-N * S, 0, N * S):
                if -L < x + ox < N * S + L and -L < y + oy < N * S + L:
                    p = [(x + ox, y + oy), (x + ox + math.cos(a) * L * .5, y + oy + math.sin(a) * L * .5), (x + ox + math.cos(a + curl) * L, y + oy + math.sin(a + curl) * L)]
                    d.line(p, fill=c, width=max(1, int(wd * S)), joint='curve'); dh.line(p, fill=hv, width=max(1, int(wd * S)))
    im = im.resize((N, N), Image.LANCZOS); hh = hh.resize((N, N), Image.LANCZOS); return np.asarray(im) / 255., np.asarray(hh.filter(ImageFilter.GaussianBlur(.7))) / 255.
g, gh = strokes(26000, 13, 1.3, [(92, 128, 48), (108, 140, 54), (78, 112, 42), (128, 146, 66), (150, 146, 84)], 5, (48, 62, 26), curl=.4)
save('rumput', g * (.86 + .28 * big)[..., None], gh, 3.4, .9 + 0 * mid)
clod = fbm(20, 1.9, 5); peb = st(fbm(21, .9, 14), .7, .78)
save('tanah', mix(mix(rgb(0x67503c), rgb(0x8f755a), st(clod, .3, .8)), rgb(0xa39a8b), peb * .6) * (.86 + .26 * fine)[..., None], clod * 1.4 + peb * .7 + fine * .2, 5, .95 - .25 * st(1 - clod, .55, .8))
f, fh = strokes(5200, 24, 7, [(104, 80, 50), (122, 96, 60), (80, 60, 41), (136, 110, 70), (80, 78, 44), (92, 70, 46), (98, 82, 58)], 8, (42, 33, 22), curl=.7)
save('hutan', f * (.8 + .35 * mid)[..., None], fh, 4.6, .88 + .1 * mid)
ridge = fbm(33, 1.3, 3, 999, 1, 5); lich = st(fbm(34, 2.2, 3), .62, .8)
save('kulit', mix(ones * (.42 + .75 * st(ridge, .25, .8))[..., None], np.array([.82, .9, .74]), lich * .45) * (.9 + .2 * fine)[..., None], ridge * 1.5 + fine * .15, 4.5, .95 + 0 * mid)
# water: normal only
wv = fbm(30, 2.1, 3, 60) + .4 * fbm(31, 1.6, 12, 120); Image.fromarray((normal(wv, 5) * 255).astype(np.uint8)).save(f'{out}/air_n.webp', quality=84, method=6)

# ---------- leaf atlas, 2 x 2 cells of 512: 0 feathery rain-tree spray, 1 broad leaves, 2 palm frond, 3 banana leaf ----------
A = 512; SS = 3
def cell(draw):
    im = Image.new('RGBA', (A * SS, A * SS), (0, 0, 0, 0)); draw(ImageDraw.Draw(im), np.random.default_rng(77)); return im.resize((A, A), Image.LANCZOS)
def leaf(d, x, y, a, L, w, c, vein=True, k=.42):
    p1, p2 = [], []
    for t in np.linspace(0, 1, 9):
        ww = w * math.sin(math.pi * min(1, t ** k if k < 1 else t)) ** .8 if t < 1 else 0; cx, cy = x + math.cos(a) * L * t, y + math.sin(a) * L * t; p1.append((cx - math.sin(a) * ww, cy + math.cos(a) * ww)); p2.append((cx + math.sin(a) * ww, cy - math.cos(a) * ww))
    d.polygon(p1 + p2[::-1], fill=c); 
    if vein: d.polygon(p1, fill=tuple(int(q * .84) for q in c[:3]) + (255,)); d.line([(x, y), (x + math.cos(a) * L * .94, y + math.sin(a) * L * .94)], fill=tuple(min(255, int(q * 1.25)) for q in c[:3]) + (255,), width=max(1, int(w * .16)))
def green(r, a=(58, 88, 30), b=(112, 142, 52)): t = r.random(); return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
def spray(n, twigs, L, w, a=(58, 88, 30), b=(112, 142, 52)):
    def f(d, r):
        c = A * SS / 2
        for k in range(twigs):
            an = k / twigs * math.tau + r.random() * .5; R = c * (.62 + .3 * r.random()); pts = [(c, c)]
            for s in range(1, 6): pts.append((c + math.cos(an + .05 * s) * R * s / 5, c + math.sin(an + .05 * s) * R * s / 5))
            d.line(pts, fill=(84, 66, 42, 255), width=5)
        items = []
        for k in range(n):
            an = r.integers(twigs) / twigs * math.tau + r.normal() * .22; q = r.random() ** .6 * .82; items.append((c + math.cos(an) * c * q, c + math.sin(an) * c * q, an + r.normal() * .9))
        for x, y, an in items: leaf(d, x, y, an, L * SS * (.7 + .6 * r.random()), w * SS * (.7 + .5 * r.random()), green(r, a, b), w > 5)
    return f
def frond(d, r):
    m = A * SS; mid_ = m / 2; d.line([(mid_, m), (mid_, m * .02)], fill=(142, 142, 72, 255), width=16)
    for k in range(96):
        t = k / 96; y = m * (1 - t * .97) - 6; L = m * .47 * (math.sin(math.pi * (t * .86 + .1)) ** .6)
        for s in (-1, 1): leaf(d, mid_, y, -math.pi / 2 + s * (1.12 - .75 * t + r.normal() * .05), L * (.9 + .14 * r.random()), 11 * (1 - .35 * t), green(r, (52, 84, 28), (110, 140, 56)), True, 1)
def banana(d, r):
    m = A * SS; c = m / 2
    def half(s):
        y = m * .985
        while y > m * .03:
            t = 1 - y / m; h_ = m * (.03 + .05 * r.random()); wd = m * .43 * math.sin(math.pi * min(1, (t * .93 + .07))) ** .5; sh = m * .09; g = green(r, (74, 112, 34), (116, 154, 58))
            d.polygon([(c, y), (c + s * wd, y - sh), (c + s * wd * .99, y - sh - h_ * .92), (c, y - h_)], fill=g)
            for q in range(4): yy = y - h_ * q / 4; d.line([(c, yy), (c + s * wd * .97, yy - sh)], fill=tuple(int(v * .9) for v in g[:3]) + (255,), width=3)
            y -= h_
    half(1); half(-1); d.line([(c, m), (c, m * .04)], fill=(176, 184, 104, 255), width=20)
cells = [cell(spray(1900, 9, 17, 4.2)), cell(spray(330, 8, 58, 14, (46, 82, 30), (104, 140, 54))), cell(frond), cell(banana)]
atlas = Image.new('RGBA', (A * 2, A * 2)); [atlas.paste(c, ((k % 2) * A, (k // 2) * A)) for k, c in enumerate(cells)]
# bleed the leaf colour into the empty area so edges do not darken in the mip-maps
a = np.asarray(atlas).astype(float) / 255; rgb_, al = a[..., :3] * a[..., 3:], a[..., 3:]
acc, wa = rgb_.copy(), al.copy()
for rad in (2, 5, 12, 30, 70):
    f_ = lambda z: np.asarray(Image.fromarray((np.clip(z, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(rad))).astype(float) / 255
    bc, ba = f_(rgb_), f_(al[..., 0])[..., None]; fill = (wa < .02) & (ba > .012); acc = np.where(fill, bc / np.maximum(ba, 1e-3), acc); wa = np.where(fill, 1, wa)
col = np.where(al > .02, a[..., :3], acc); Image.fromarray((np.clip(np.concatenate([col, al], -1), 0, 1) * 255).astype(np.uint8)).save(f'{out}/daun.webp', quality=82, alpha_quality=90, method=6, exact=True)
print({f: os.path.getsize(f'{out}/{f}') // 1024 for f in sorted(os.listdir(out))}, sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
