"""Builds every Askar 3D asset. Run:  python assets.py <out dir> [name ...]   (python with the `bpy` wheel, or blender -b -P)"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def wheel(n, r, w, pos, col=RIM, lugs=18, nn=28):
    """off-road tyre with lugs, dished rim, hub and nuts"""
    x, y, z = pos; s = 1 if x > 0 else -1; hw = w / 2; rr = r * .6
    n.lathe([(rr, -hw * .8), (r * .8, -hw), (r * .94, -hw * .9), (r * .97, -hw * .6), (r * .97, hw * .6), (r * .94, hw * .9), (r * .8, hw), (rr, hw * .8)], pos, col=RUBBER, n=nn)
    for i in range(lugs):
        a = i / lugs * math.tau
        for k in (-1, 1):
            b = a + (math.pi / lugs if k > 0 else 0)
            n.box(hw * .85, r * .07, r * .17, (x + k * hw * .5, y + math.sin(b) * r * .975, z + math.cos(b) * r * .975), 'solid', RUBBER, bevel=0, rot=(-b + math.pi / 2, 0, 0))
    n.lathe([(rr, hw * .82 * s), (rr * .93, hw * .86 * s), (rr * .86, hw * .5 * s), (rr * .5, hw * .42 * s), (rr * .42, hw * .8 * s), (rr * .3, hw * .92 * s), (0, hw * .92 * s)], pos, col=col, n=20)
    n.lathe([(rr, -hw * .6 * s), (0, -hw * .6 * s)], pos, col=DARK, n=16)
    for i in range(8):
        a = i / 8 * math.tau; n.cyl(r * .035, .04, (x + s * hw * .52, y + math.sin(a) * rr * .68, z + math.cos(a) * rr * .68), 'x', n=6, bevel=0)

def wheels(nodes, body, r, w, zs, xs, **k):
    """each wheel is its own node, so the game can spin it"""
    for i, z in enumerate(zs):
        for x in (-xs, xs):
            nd = Node(f'roda_{i}_{"k" if x < 0 else "n"}', (x, r, z), body); wheel(nd, r, w, (x, r, z), **k); nodes.append(nd)

def lamps(b, hx, y, z, zb=None, r=.1):
    for s in (-1, 1):
        b.cyl(r * 1.25, .07, (s * hx, y, z), 'z', col=DARK, n=20); b.cyl(r, .03, (s * hx, y, z + .035), 'z', 'lamp', n=20, bevel=.004)
        b.box(.1, .06, .03, (s * (hx + r * 2.1), y, z), 'solid', ORANGE, bevel=.008)
        if zb is not None: b.box(.1, .2, .05, (s * hx, y, zb), 'solid', DARK, bevel=.01); b.box(.08, .08, .02, (s * hx, y + .045, zb - .025), 'solid', RED, bevel=.004)

def mirror(b, hx, y, z):
    for s in (-1, 1):
        b.tube([(s * hx, y - .15, z), (s * (hx + .24), y - .1, z + .06), (s * (hx + .24), y + .18, z + .06)], .012, col=BLACK, n=6)
        b.box(.05, .3, .18, (s * (hx + .26), y + .04, z + .05), 'solid', BLACK, bevel=.015)

def jerry(b, x, y, z, ry=0):
    b.box(.17, .44, .33, (x, y, z), 'solid', OLIVE, bevel=.03, rot=(0, ry, 0)); b.box(.03, .04, .2, (x, y + .25, z), 'solid', OLIVE, bevel=.01, rot=(0, ry, 0))
    b.box(.175, .3, .02, (x, y, z), 'solid', DARK, bevel=0, rot=(0, ry, 0))

def whip(b, x, y, z, h=2.2):
    b.cyl(.035, .14, (x, y + .07, z), 'y', col=BLACK, n=10); b.tube([(x, y + .1, z), (x, y + h * .5, z - .04), (x, y + h, z - .2)], .007, col=BLACK, n=5)

def bolts(b, pts, axis, r=.018):
    for p in pts: b.cyl(r, .02, p, axis, col=DARK, n=6, bevel=0)

def cable(b, x, y, z0, z1):
    b.tube([(x, y, z0), (x, y - .05, (z0 * 2 + z1) / 3), (x, y - .05, (z0 + z1 * 2) / 3), (x, y, z1)], .022, n=6)

def tools(b, x, y, z, s=1):
    """pioneer tools strapped to a flat side"""
    b.cyl(.018, 1.0, (x, y, z), 'z', col=WOOD, n=8); b.box(.03, .2, .24, (x, y, z + .55), 'solid', DARK, bevel=.01)
    b.cyl(.018, .8, (x, y - .16, z), 'z', col=WOOD, n=8); b.box(.04, .26, .06, (x, y - .16, z - .42), 'solid', DARK, bevel=.01)

def tracks(nodes, body, x, w, z0, z1, r, top, n_road, rr):
    """a track: links around a stadium path, road wheels, sprocket and idler; x is the half gauge"""
    for s in (-1, 1):
        cx = s * x; L = z1 - z0; per = 2 * L + 2 * math.pi * r; nl = int(per / .16)
        yc = r + .02
        for i in range(nl):
            d = i / nl * per
            if d < L: p, a = (z0 + d, 0), 0
            elif d < L + math.pi * r: t = (d - L) / r; p, a = (z1 + math.sin(t) * r, r - math.cos(t) * r), -t
            elif d < 2 * L + math.pi * r: p, a = (z1 - (d - L - math.pi * r), 2 * r), math.pi
            else: t = (d - 2 * L - math.pi * r) / r; p, a = (z0 - math.sin(t) * r, r + math.cos(t) * r), math.pi - t
            body.box(w, .045, .135, (cx, p[1] + .025, p[0]), 'solid', DARK, bevel=0, rot=(a, 0, 0))
            body.box(w * .3, .03, .05, (cx - s * 0 + w * .28, p[1] + .025 - .03 * math.cos(a), p[0] + .03 * math.sin(a)), 'solid', RUBBER, bevel=0, rot=(a, 0, 0))
        for i in range(n_road):
            z = z0 + .05 + (L - .1) * i / (n_road - 1)
            for k in (-1, 1):
                body.lathe([(0, -.05), (rr * .55, -.05), (rr * .75, -.02), (rr * .82, -.055), (rr, -.05), (rr, .05), (rr * .82, .055), (0, .05)], (cx + k * w * .24, rr + .06, z), col=RIM, n=18)
            body.cyl(rr * .28, w * .72, (cx, rr + .06, z), 'x', col=STEEL, n=12)
        for z in (z0, z1):
            for k in (-1, 1): body.lathe([(0, -.03), (r * .8, -.03), (r * .92, -.02), (r * .92, .02), (r * .8, .03), (0, .03)], (cx + k * w * .24, yc, z), col=RIM, n=16)
            body.cyl(r * .3, w * .8, (cx, yc, z), 'x', col=STEEL, n=12)

# ------------------------------------------------------------------ vehicles (facing +z)
def lori():
    b = Node('badan'); N = [b]
    b.box(.16, .24, 6.9, (-.45, .86, .45), 'solid', DARK); b.box(.16, .24, 6.9, (.45, .86, .45), 'solid', DARK)
    for z in (-2.6, -1, .6, 1.8): b.box(.8, .16, .14, (0, .86, z), 'solid', DARK)
    # cab: doors, window recesses, roof hatch
    b.hull([(1.95, 1.0), (3.6, 1.0), (3.72, 1.35), (3.72, 1.95), (3.52, 2.85, .93), (3.3, 2.98, .9), (2.05, 2.98, .9), (1.95, 2.85, .93)], 2.36, bevel=.06)
    b.box(1.86, .74, .03, (0, 2.42, 3.635), 'glass', bevel=.02, rot=(-.215, 0, 0)); b.box(.05, .78, .05, (0, 2.42, 3.65), 'camo', bevel=.01, rot=(-.215, 0, 0))
    for s in (-1, 1):
        b.box(.03, .62, .8, (s * 1.145, 2.42, 2.82), 'glass', bevel=.02, rot=(0, 0, s * .06))
        b.box(.03, .95, 1.0, (s * 1.185, 1.55, 2.8), bevel=.02); b.box(.05, .035, .16, (s * 1.21, 1.75, 2.45), 'solid', BLACK, bevel=.01)
        b.box(.4, .05, 1.0, (s * 1.02, 1.2, 3.0), 'solid', DARK, bevel=.02); b.box(.4, .3, .05, (s * 1.02, 1.05, 2.5), 'solid', DARK, bevel=.01)
        b.box(.34, .05, .3, (s * 1.12, .62, 2.35), 'solid', STEEL, bevel=.01)
        b.box(.02, .22, 1.3, (s * 1.0, 2.62, 3.66), 'solid', BLACK, bevel=0) if False else None
        b.tube([(s * .2, 2.12, 3.72), (s * .6, 2.5, 3.66)], .01, col=BLACK, n=5)
    b.cyl(.34, .06, (.35, 3.0, 2.7), 'y', 'camo', n=22)
    b.box(1.3, .55, .04, (0, 1.6, 3.73), 'solid', DARK, bevel=.02)
    for i in range(7): b.box(1.2, .025, .04, (0, 1.38 + i * .075, 3.76), 'solid', OLIVE, bevel=.005)
    b.box(2.42, .26, .2, (0, .98, 3.82), 'solid', DARK, bevel=.04)
    for s in (-1, 1): b.tube([(s * .55, .9, 3.93), (s * .55, .8, 4.02), (s * .4, .8, 4.02), (s * .4, .9, 3.93)], .02, n=6)
    lamps(b, .86, 1.5, 3.74, -2.9); mirror(b, 1.15, 2.35, 3.4)
    # load bed with drop sides, hoops and canvas
    b.box(2.42, .14, 4.7, (0, 1.12, -.52), 'solid', DARK)
    for s in (-1, 1):
        b.box(.06, .55, 4.7, (s * 1.2, 1.46, -.52))
        for i in range(6): b.box(.05, .56, .07, (s * 1.245, 1.46, -2.75 + i * .89), 'solid', OLIVE, bevel=.01)
        for i in range(5): b.box(.04, .05, .06, (s * 1.25, 1.7, -2.3 + i * .89), 'solid', DARK, bevel=.005)
        b.box(.5, .4, .9, (s * .98, .72, 1.05), 'solid', DARK, bevel=.04); b.box(.45, .45, .5, (s * .95, .72, .25), 'solid', OLIVE, bevel=.04)
        b.box(.38, .5, .03, (s * 1.0, .55, -3.0), 'solid', RUBBER, bevel=0)
        jerry(b, s * 1.32, 1.35, 1.72)
    b.box(2.42, .55, .06, (0, 1.46, -2.86)); b.box(2.3, .5, .05, (0, 1.46, 1.8))
    seg = 10; prof = []
    for i in range(seg + 1):
        a = math.pi * i / seg; prof.append((math.cos(a), math.sin(a)))
    bm = bmesh.new(); rows = []
    nz = 21
    for k in range(nz):
        z = -2.87 + 4.7 * k / (nz - 1); hoop = abs(((k / (nz - 1)) * 5 + .0) % 1 - .5) * 2; sag = .035 * (1 - hoop ** 2)
        ring = [(-1.23, 1.6)] + [(-c * (1.22 - .0) * (abs(c) ** -.55 if abs(c) > .2 else abs(c) / .2 * .2 ** -.55 / max(abs(c), 1e-6) * abs(c)) if abs(c) > 1e-6 else 0, 2.55 + .42 * s_ - sag) for c, s_ in prof] + [(1.23, 1.6)]
        rows.append([bm.verts.new((max(-1.24, min(1.24, x)) * (1 - sag * .5), y, z)) for x, y in ring])
    for A, B in zip(rows, rows[1:]):
        for i in range(len(A) - 1): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
    bm.faces.new(rows[-1]); bm.faces.new(rows[0][::-1])
    b._add(bm, 'solid', CANVAS, 0, 1, (0, 0, 0), (0, 0, 0), True)
    b.box(1.7, 1.2, .02, (0, 2.1, -2.885), 'solid', DARK, bevel=0)
    for s in (-1, 1): b.box(.3, 1.2, .05, (s * .9, 2.1, -2.9), 'solid', CANVAS, bevel=.02)
    for s in (-1, 1):
        for i in range(8): b.tube([(s * 1.245, 1.95, -2.7 + i * .62), (s * 1.25, 1.72, -2.62 + i * .62)], .008, col=SAND, n=4)
    whip(b, 1.0, 2.98, 2.2, 1.8)
    wheels(N, 'badan', .55, .4, (3.0, -.95, -2.25), 1.0)
    for z in (3.0, -.95, -2.25): b.cyl(.09, 1.8, (0, .55, z), 'x', col=DARK)
    b.lathe([(0, -.2), (.2, -.2), (.24, 0), (.2, .2), (0, .2)], (0, .55, -1.0), col=DARK, n=14)
    return N

def x4():
    b = Node('badan'); N = [b]
    b.hull([(-2.2, .62), (2.0, .62), (2.28, .8), (2.3, 1.1), (2.2, 1.2, .96), (.95, 1.3, .96), (.8, 1.28), (-2.2, 1.28)], 1.9, bevel=.05)
    b.box(1.35, .05, 1.0, (0, 1.27, 1.55), bevel=.03, rot=(.075, 0, 0))
    # windscreen frame, roll cage, seats
    for s in (-1, 1):
        b.tube([(s * .86, 1.28, .95), (s * .8, 1.98, .55)], .035, 'camo'); b.box(.02, .5, .02, (s * .8, 1.6, .7), 'solid', BLACK, bevel=0)
        b.tube([(s * .86, 1.28, -.55), (s * .82, 2.0, -.6), (s * .82, 2.0, .55)], .035, col=OLIVE); b.tube([(s * .82, 2.0, -.6), (s * .84, 1.28, -1.9)], .03, col=OLIVE)
        b.box(.5, .12, .5, (s * .42, 1.3, 0), 'solid', CANVAS, bevel=.04); b.box(.48, .55, .1, (s * .42, 1.6, -.27), 'solid', CANVAS, bevel=.04, rot=(-.15, 0, 0))
        b.box(.35, .1, 1.1, (s * .68, 1.42, -1.45), 'solid', CANVAS, bevel=.03)
        b.box(.04, .5, .85, (s * .955, .98, .1), bevel=.02); b.box(.04, .03, .12, (s * .98, 1.12, -.15), 'solid', BLACK, bevel=.005)
        for z in (1.45, -1.35): b.hull([(z - .62, .75), (z - .45, 1.08), (z + .45, 1.08), (z + .62, .75), (z + .56, .75), (z + .4, 1.02), (z - .4, 1.02), (z - .56, .75)], .42, pos=(s * .95, .02, 0), bevel=.01)
        jerry(b, s * .62, 1.0, -2.32, math.pi / 2)
    b.tube([(-.82, 2.0, .55), (.82, 2.0, .55)], .035, col=OLIVE); b.tube([(-.82, 2.0, -.6), (.82, 2.0, -.6)], .035, col=OLIVE)
    b.box(1.56, .6, .02, (0, 1.62, .76), 'glass', bevel=.01, rot=(-.52, 0, 0))
    b.box(1.7, .05, .7, (0, 2.03, -.02), 'solid', CANVAS, bevel=.02)
    b.cyl(.17, .03, (-.42, 1.55, .42), 'z', col=BLACK, n=20, rot=(-.5, 0, 0)); b.box(1.6, .22, .2, (0, 1.38, .72), 'solid', DARK, bevel=.04)
    for i in range(8): b.box(.05, .34, .04, (-.38 + i * .108, .95, 2.31), 'solid', BLACK, bevel=.01)
    b.box(2.0, .18, .16, (0, .66, 2.4), 'solid', DARK, bevel=.03); b.cyl(.09, .5, (0, .78, 2.44), 'x', n=16); b.box(.08, .1, .06, (0, .78, 2.54), 'solid', RED, bevel=.02)
    b.tube([(-.5, .7, 2.48), (-.5, 1.2, 2.44), (.5, 1.2, 2.44), (.5, .7, 2.48)], .025, col=BLACK)
    b.box(1.9, .14, .12, (0, .68, -2.28), 'solid', DARK, bevel=.03)
    lamps(b, .72, .98, 2.3, -2.24, .09); mirror(b, .9, 1.5, .85)
    b.cyl(.15, 1.5, (0, 1.4, -2.05), 'x', col=CANVAS, n=14); whip(b, .84, 1.28, -2.05, 2.1)
    s = Node('ganti', (0, 1.05, -2.45), 'badan'); N.append(s)
    b.tube([(-.4, 1.35, -2.12), (.4, 1.35, -2.12)], .03, col=OLIVE)
    s.lathe([(.25, -.1), (.36, -.13), (.42, -.08), (.42, .08), (.36, .13), (.25, .1)], (0, 1.02, -2.45), 'z', n=26); s.lathe([(.25, -.08), (.1, -.02), (0, -.02)], (0, 1.02, -2.45), 'z', col=RIM, n=20)
    # pintle-mounted machine gun
    b.cyl(.04, .9, (0, 1.7, -1.1), 'y', n=12); b.box(.12, .14, .5, (0, 2.2, -1.05), 'solid', BLACK, bevel=.02); b.cyl(.022, .9, (0, 2.22, -.4), 'z', col=BLACK, n=10); b.box(.16, .16, .2, (-.15, 2.18, -1.0), 'solid', OLIVE, bevel=.02)
    wheels(N, 'badan', .45, .32, (1.45, -1.35), .92, nn=26, lugs=16)
    for z in (1.45, -1.35): b.cyl(.06, 1.7, (0, .45, z), 'x', col=DARK)
    return N

def turret_small(t, y, z, w, gun_l, cal, name_l='laras'):
    t.hull([(z - 1.05, y), (z + .95, y), (z + 1.3, y + .22), (z + .95, y + .62, .82), (z - .95, y + .66, .82), (z - 1.12, y + .25)], w, bevel=.035)
    t.cyl(w * .42, .1, (0, y - .02, z), 'y', 'camo', n=30)
    for s in (-1, 1):
        t.cyl(.27, .09, (s * .38, y + .7, z - .35), 'y', 'camo', n=22); t.box(.12, .06, .05, (s * .38, y + .77, z - .35), 'solid', DARK, bevel=.01)
        for i in range(4): t.cyl(.045, .24, (s * (w * .47 + .03), y + .28 + (i % 2) * .13, z + .55 + (i // 2) * .13), 'z', col=DARK, n=10, rot=(-.4, s * .5, 0))
        for a in range(3): t.box(.13, .07, .06, (s * .38 + math.sin(a * .8 - .8) * .3, y + .7, z - .35 + math.cos(a * .8 - .8) * .3), 'glass', bevel=.01)
    t.box(.3, .3, .3, (.42, y + .82, z + .42), 'camo', bevel=.03); t.box(.2, .16, .02, (.42, y + .84, z + .58), 'glass', bevel=.005)
    t.box(w * .8, .32, .4, (0, y + .3, z - 1.3), 'solid', OLIVE, bevel=.04)
    whip(t, -w * .32, y + .62, z - .8, 2.0); whip(t, w * .32, y + .62, z - .8, 1.7)

def x8():
    b = Node('badan'); N = [b]
    b.hull([(-3.95, .95), (-3.7, .72), (3.0, .72), (3.75, 1.05), (4.1, 1.45), (3.9, 1.6), (2.35, 2.2, .84), (1.9, 2.3, .8), (-3.85, 2.3, .8), (-4.0, 1.55)], 2.7, bevel=.045)
    # upper hull sides are the wide belt; add appliqué plates, storage and hatches
    for s in (-1, 1):
        for i in range(5): b.box(.05, .42, 1.05, (s * 1.30, 1.72, -3.1 + i * 1.18), bevel=.015, rot=(0, 0, s * .30)); bolts(b, [(s * 1.345, 1.58, -3.5 + i * 1.18), (s * 1.345, 1.58, -2.72 + i * 1.18)], 'x')
        b.box(.3, .36, 1.4, (s * 1.32, 2.12, -2.9), 'solid', OLIVE, bevel=.04); tools(b, s * 1.42, 2.05, .9)
        for i in range(6): b.box(.16, .02, .5, (s * .55, 2.31, 1.75 - i * .0), 'solid', DARK, bevel=0)
        for z in (-2.2, -1.0): b.cyl(.32, .07, (s * .52, 2.33, z), 'y', 'camo', n=22); b.box(.1, .05, .14, (s * .52, 2.38, z + .3), 'solid', DARK, bevel=.01)
        b.tube([(s * .7, 1.62, 3.98), (s * .7, 1.9, 3.72), (s * .95, 1.9, 3.72), (s * .95, 1.62, 3.98)], .018, col=DARK, n=5)
        b.box(.5, .06, .2, (s * .9, 1.0, 3.86), 'solid', DARK, bevel=.02)
        b.cyl(.05, .3, (s * .6, 1.05, 3.95), 'z', col=STEEL, n=10)
    b.cyl(.3, .08, (-.55, 2.18, 2.45), 'y', 'camo', n=22, rot=(.38, 0, 0))
    for a in (-1, 0, 1): b.box(.18, .09, .07, (-.55 + a * .24, 2.16, 2.78 - abs(a) * .08), 'glass', bevel=.01, rot=(.38, a * .4, 0))
    b.box(1.0, .05, .9, (.45, 2.12, 2.65), 'solid', DARK, bevel=.01, rot=(.4, 0, 0))
    for i in range(8): b.box(.95, .03, .05, (.45, 2.28 - i * .044, 2.3 + i * .105), 'camo', bevel=.005, rot=(.1, 0, 0))
    b.box(1.65, 1.25, .1, (0, 1.45, -4.03), bevel=.03); b.box(.7, 1.0, .05, (0, 1.42, -4.1), bevel=.02); b.box(.05, .3, .05, (.25, 1.45, -4.15), 'solid', DARK, bevel=.01)
    b.box(2.0, .14, .1, (0, 1.5, 4.12), 'solid', DARK, bevel=.02); cable(b, -.0, 1.72, 3.3, 3.9)
    lamps(b, 1.02, 1.3, 4.0, -4.02); mirror(b, 1.12, 2.1, 2.7)
    jerry(b, -.95, 1.45, -4.2, math.pi / 2); jerry(b, .95, 1.45, -4.2, math.pi / 2)
    t = Node('turet', (0, 2.32, .2), 'badan'); N.append(t); turret_small(t, 2.36, .2, 1.75, 2.8, .05)
    g = Node('laras', (0, 2.72, 1.3), 'turet'); N.append(g)
    g.box(.42, .36, .4, (0, 2.72, 1.42), bevel=.05); g.cyl(.075, .9, (0, 2.72, 2.0), 'z', n=18); g.cyl(.042, 1.9, (0, 2.72, 3.1), 'z', n=16); g.cyl(.065, .28, (0, 2.72, 4.1), 'z', n=16); g.cyl(.022, .5, (.26, 2.68, 1.85), 'z', col=BLACK, n=10)
    wheels(N, 'badan', .6, .42, (2.75, 1.25, -1.15, -2.65), 1.14, nn=26, lugs=16)
    for z in (2.75, 1.25, -1.15, -2.65): b.cyl(.09, 2.0, (0, .6, z), 'x', col=DARK)
    return N

def trek():
    b = Node('badan'); N = [b]
    b.hull([(-2.65, .7), (-2.45, .5), (1.9, .5), (2.75, 1.05), (2.8, 1.3), (1.9, 1.85), (1.6, 1.92, .96), (-2.55, 1.92, .96)], 1.9, bevel=.04)
    b.hull([(-2.65, 1.05), (2.45, 1.05), (2.7, 1.25), (1.9, 1.86, .9), (-2.6, 1.9, .9)], 2.72, bevel=.04)
    tracks(N, b, 1.14, .38, -2.15, 2.05, .4, 0, 5, .3)
    for s in (-1, 1):
        for i in range(5): b.box(.05, .42, .92, (s * 1.375, .92, -2.0 + i * .97), bevel=.02); bolts(b, [(s * 1.405, 1.05, -2.35 + i * .97), (s * 1.405, 1.05, -1.68 + i * .97)], 'x')
        b.cyl(.28, .07, (s * .5, 1.95, -1.75), 'y', 'camo', n=20); b.box(.28, .3, .8, (s * 1.2, 2.03, -2.1), 'solid', OLIVE, bevel=.04)
    for i in range(6): b.box(.3, .06, .15, (-.85 + i * .34, 1.42, 2.62), 'solid', DARK, bevel=.01, rot=(-.95, 0, 0))
    b.box(1.5, 1.1, .1, (0, 1.2, -2.68), bevel=.03); tools(b, 1.3, 1.75, .4)
    lamps(b, .95, 1.5, 2.35, -2.68, .08)
    t = Node('turet', (0, 1.94, -.1), 'badan'); N.append(t); turret_small(t, 1.97, -.1, 1.45, 2, .04)
    g = Node('laras', (0, 2.3, 1.0), 'turet'); N.append(g); g.box(.36, .3, .34, (0, 2.3, 1.08), bevel=.04); g.cyl(.06, .6, (0, 2.3, 1.5), 'z', n=16); g.cyl(.035, 1.2, (0, 2.3, 2.3), 'z', n=14); g.cyl(.05, .2, (0, 2.3, 2.95), 'z', n=14)
    return N

def kebal():
    b = Node('badan'); N = [b]
    b.hull([(-3.55, .85), (-3.3, .55), (2.7, .55), (3.65, 1.05), (3.7, 1.22), (2.0, 1.55), (-3.6, 1.62)], 2.2, bevel=.04)
    b.hull([(-3.6, 1.15), (3.2, 1.15), (3.62, 1.24), (1.9, 1.56), (-3.6, 1.63)], 3.55, bevel=.04)
    tracks(N, b, 1.43, .58, -3.0, 2.85, .45, 0, 7, .34)
    for s in (-1, 1):
        for i in range(7): b.box(.07, .56, .9, (s * 1.80, .98, -3.0 + i * .96), bevel=.02); bolts(b, [(s * 1.84, 1.16, -3.3 + i * .96), (s * 1.84, 1.16, -2.72 + i * .96)], 'x', .022)
        b.box(.45, .28, 2.4, (s * 1.5, 1.78, -1.9), 'solid', OLIVE, bevel=.05); tools(b, s * 1.45, 1.68, .9); cable(b, s * 1.15, 1.72, 1.3, 2.5)
        b.cyl(.09, .2, (s * .7, .85, 3.62), 'z', n=12); b.tube([(s * .55, .85, 3.68), (s * .55, .7, 3.8), (s * .85, .7, 3.8), (s * .85, .85, 3.68)], .03)
    for i in range(12): b.box(2.3, .04, .07, (0, 1.66, -1.7 - i * .14), 'solid', DARK, bevel=.01, rot=(.4, 0, 0))
    b.cyl(.3, .08, (0, 1.52, 2.35), 'y', 'camo', n=22, rot=(.2, 0, 0))
    for a in (-1, 0, 1): b.box(.18, .08, .06, (a * .24, 1.5, 2.72 - abs(a) * .08), 'glass', bevel=.01, rot=(.2, a * .3, 0))
    for i in range(7): b.box(.34, .06, .17, (-1.1 + i * .37, .84, 3.52), 'solid', DARK, bevel=.01, rot=(-1.05 + math.pi / 2 * 0, 0, 0))
    lamps(b, 1.25, 1.42, 3.3, -3.62)
    for s in (-1, 1): b.cyl(.23, 1.1, (s * .75, 1.45, -3.85), 'x', col=OLIVE, n=20)
    t = Node('turet', (0, 1.66, -.3), 'badan'); N.append(t)
    t.hull([(-2.3, 1.72), (1.2, 1.72), (1.95, 1.95, .72), (1.15, 2.42, .74), (-.2, 2.5, .8), (-2.2, 2.44, .86), (-2.4, 2.0)], 2.75, bevel=.045)
    t.cyl(1.05, .12, (0, 1.68, -.3), 'y', 'camo', n=36)
    for s in (-1, 1):
        for i in range(3): t.box(.1, .5, .72, (s * 1.36, 2.05, .55 - i * .78), bevel=.025, rot=(0, 0, s * .16))
        for i in range(6): t.cyl(.05, .26, (s * 1.32, 2.2 + (i % 2) * .13, -1.35 - (i // 2) * .14), 'z', col=DARK, n=10, rot=(-.5, s * .7, 0))
        t.box(.03, .4, 1.3, (s * 1.28, 2.1, -2.0), 'solid', DARK, bevel=.01)
    t.cyl(.36, .22, (-.6, 2.56, -.35), 'y', 'camo', n=26); t.cyl(.3, .06, (-.6, 2.7, -.35), 'y', 'camo', n=22)
    t.cyl(.32, .1, (.6, 2.52, -.45), 'y', 'camo', n=24)
    for i in range(7): a = i / 7 * math.tau; t.box(.13, .1, .06, (-.6 + math.sin(a) * .34, 2.58, -.35 + math.cos(a) * .34), 'glass', bevel=.01, rot=(0, a, 0))
    t.box(.42, .34, .5, (.62, 2.6, .55), bevel=.04); t.box(.3, .18, .02, (.62, 2.62, .81), 'glass', bevel=.005); t.cyl(.12, .3, (-.05, 2.66, .05), 'y', 'camo', n=18); t.cyl(.09, .03, (-.05, 2.72, .18), 'z', 'glass', n=16)
    t.cyl(.05, .3, (-.6, 2.82, -.1), 'y', n=10); t.box(.1, .13, .5, (-.6, 2.98, .05), 'solid', BLACK, bevel=.02); t.cyl(.02, .95, (-.6, 3.0, .72), 'z', col=BLACK, n=10); t.box(.14, .16, .2, (-.75, 2.95, .1), 'solid', OLIVE, bevel=.02)
    # stowage basket behind the turret
    for y in (1.95, 2.18, 2.42): t.tube([(-1.2, y, -2.3), (-1.15, y, -3.0), (1.15, y, -3.0), (1.2, y, -2.3)], .018, col=DARK, n=6)
    for x in (-1.15, -.55, 0, .55, 1.15): t.tube([(x, 1.95, -3.0), (x, 2.42, -3.0)], .015, col=DARK, n=5)
    t.box(2.2, .03, .68, (0, 1.95, -2.66), 'solid', DARK, bevel=0); t.cyl(.17, 1.9, (0, 2.16, -2.6), 'x', col=CANVAS, n=14); t.box(.6, .3, .4, (.6, 2.13, -2.8), 'solid', OLIVE, bevel=.03)
    whip(t, -1.0, 2.44, -1.9, 2.4); whip(t, 1.0, 2.44, -1.9, 2.1)
    g = Node('laras', (0, 2.06, 1.6), 'turet'); N.append(g)
    g.box(.85, .5, .5, (0, 2.06, 1.62), bevel=.07); g.cyl(.17, .6, (0, 2.06, 2.05), 'z', 'camo', n=22, r2=.14); g.cyl(.11, 1.7, (0, 2.06, 3.1), 'z', 'camo', n=22)
    g.cyl(.16, .75, (0, 2.06, 4.1), 'z', 'camo', n=24, bevel=.03); g.cyl(.095, 1.9, (0, 2.06, 5.35), 'z', 'camo', n=22)
    for z in (2.6, 3.4, 4.7, 5.6): g.cyl(.118, .05, (0, 2.06, z), 'z', col=DARK, n=20)
    g.cyl(.075, .02, (0, 2.06, 6.305), 'z', col=BLACK, n=18, bevel=0); g.box(.06, .07, .12, (0, 2.18, 6.2), 'solid', DARK, bevel=.01)
    return N

def meriam():
    b = Node('badan'); N = [b]
    # split pole trail, saddle, shield
    b.cyl(.09, 1.7, (0, .55, .3), 'x', col=DARK); b.cyl(.55, .1, (0, .08, .2), 'y', col=OLIVE, n=30, bevel=.03)
    for s in (-1, 1):
        b.tube([(s * .35, .75, .2), (s * .42, .55, -1.2), (s * .12, .22, -3.0)], .075, 'camo', n=12); b.box(.12, .75, .5, (s * .3, .95, .25), bevel=.03, taper=(1, .6))
        b.box(.62, .85, .03, (s * .55, 1.12, .78), bevel=.01, rot=(-.12, s * .12, 0)); bolts(b, [(s * .32, .82, .82), (s * .8, .82, .8), (s * .32, 1.42, .76), (s * .8, 1.42, .74)], 'z')
        b.box(.5, .28, .03, (s * .5, .55, .8), bevel=.01)
    b.box(.7, .5, .06, (0, .16, -3.05), 'solid', DARK, bevel=.01, rot=(.2, 0, 0)); b.tube([(0, .25, -2.9), (0, .55, -3.25)], .03); b.cyl(.09, .05, (0, .58, -3.3), 'y', n=14)
    b.cyl(.13, .03, (-.5, 1.05, .05), 'x', n=20); b.tube([(-.52, 1.05, .05), (-.62, 1.12, .05)], .012, n=6); b.cyl(.1, .03, (.5, .95, -.05), 'x', n=20)
    b.box(.12, .3, .14, (-.42, 1.5, .1), 'solid', DARK, bevel=.02); b.cyl(.04, .1, (-.42, 1.62, .16), 'z', 'glass', n=12)
    wheels(N, 'badan', .52, .24, (.3,), .92, nn=26, lugs=16)
    g = Node('laras', (0, 1.15, .25), 'badan'); N.append(g)
    g.box(.34, .22, 2.0, (0, 1.05, .75), bevel=.03); g.cyl(.085, 1.9, (0, 1.33, .9), 'z', 'camo', n=18); g.box(.3, .34, .42, (0, 1.2, -.35), 'solid', STEEL, bevel=.03); g.box(.2, .1, .3, (.2, 1.2, -.35), 'solid', DARK, bevel=.02)
    g.cyl(.075, 3.3, (0, 1.2, 1.5), 'z', 'camo', n=20, r2=.06); g.box(.26, .18, .34, (0, 1.2, 3.2), 'solid', STEEL, bevel=.03)
    for z in (3.11, 3.2, 3.29): g.box(.28, .12, .035, (0, 1.2, z), 'solid', BLACK, bevel=0)
    g.cyl(.052, .01, (0, 1.2, 3.375), 'z', col=BLACK, n=16, bevel=0)
    for x in (1.35, 1.6):
        for y in (.17, .5): b.box(.22, .3, .8, (x, y, -1.2), 'solid', OLIVE, bevel=.02); b.box(.23, .04, .1, (x, y, -1.0), 'solid', DARK, bevel=.005)
    for i in range(3): b.cyl(.055, .55, (-1.35 + i * .13, .29, -1.3), 'y', col=BRASS, n=14); b.lathe([(.055, 0), (.052, .1), (.03, .22), (0, .27)], (-1.35 + i * .13, .56, -1.3), 'y', col=OLIVE, n=14)
    return N

def heli():
    b = Node('badan'); N = [b]
    P = [(-3.0, 1.9, .3, .32), (-2.4, 1.75, .85, .75), (-1.4, 1.62, 1.12, 1.0), (.8, 1.6, 1.15, 1.04), (1.6, 1.52, 1.1, 1.0), (2.3, 1.36, .92, .78), (2.85, 1.18, .55, .46), (3.05, 1.12, .12, .1)]
    bm = bmesh.new(); rings = []; n = 28
    for z, yc, hw, hh in P:
        ring = []
        for k in range(n):
            a = k / n * math.tau; c, s = math.cos(a), math.sin(a); e = .62
            ring.append(bm.verts.new((hw * math.copysign(abs(c) ** e, c), yc + hh * math.copysign(abs(s) ** e, s), z)))
        rings.append(ring)
    for A, B in zip(rings, rings[1:]):
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    b._add(bm, 'camo', (1, 1, 1), 0, 1, (0, 0, 0), (0, 0, 0), True)
    # cockpit glass, door windows, open cabin with bench
    for s in (-1, 1):
        b.box(.78, .72, .03, (s * .43, 2.06, 2.02), 'glass', bevel=.06, rot=(-.72, s * .16, 0)); b.box(.03, .62, .8, (s * 1.12, 2.0, 1.25), 'glass', bevel=.05, rot=(0, s * -.06, s * .07))
        b.box(.35, .28, .03, (s * .42, 1.12, 2.62), 'glass', bevel=.05, rot=(.35, s * .3, 0))
        b.box(.05, 1.3, 1.5, (s * 1.125, 1.55, -.2), 'solid', BLACK, bevel=.03); b.box(.06, 1.32, 1.2, (s * 1.19, 1.55, -1.6), bevel=.03); b.box(.02, .5, .6, (s * 1.225, 1.85, -1.6), 'glass', bevel=.03)
        b.box(.05, .04, 3.2, (s * 1.18, 2.27, -.7), 'solid', DARK, bevel=.01); b.box(.06, .4, 1.3, (s * 1.12, 1.15, -.2), 'solid', RED, bevel=.03)
        b.cyl(.06, 4.2, (s * 1.3, .1, .3), 'z', col=DARK, n=14); b.tube([(s * 1.3, .1, 2.4), (s * 1.3, .28, 2.75)], .06, col=DARK, n=12)
        for z in (-.9, 1.3): b.tube([(s * 1.3, .1, z), (s * .8, .72, z)], .045, col=DARK, n=10)
        b.cyl(.27, 1.5, (s * .5, 2.92, -.75), 'z', 'camo', n=22); b.cyl(.2, .1, (s * .5, 2.92, .02), 'z', col=BLACK, n=20); b.cyl(.16, .4, (s * .56, 2.95, -1.6), 'z', col=BLACK, n=18, rot=(0, s * .35, 0))
        b.box(1.1, .06, .5, (s * .75, 2.2, -6.9), bevel=.02)
    b.box(.9, .5, 2.6, (0, 2.78, -.75), bevel=.12, taper=(.7, .8)); b.box(.05, .7, .05, (0, 2.12, 2.0), 'camo', bevel=.01, rot=(-.72, 0, 0))
    b.lathe([(.55, 0), (.42, .8), (.28, 2.6), (.2, 5.0)], (0, 2.0, -2.5), 'z', 'camo', n=20, rot=(math.pi - .05, 0, 0))
    b.hull([(-7.3, 2.1), (-6.8, 2.1), (-7.6, 3.75), (-8.1, 3.75)], .14, bevel=.03); b.cyl(.05, .3, (.15, 3.5, -7.8), 'x', n=12); b.box(.1, .06, .1, (0, 3.8, -7.85), 'solid', RED, bevel=.02)
    b.cyl(.09, .7, (0, 3.35, -.4), 'y', n=14); b.cyl(.05, .1, (0, .5, .6), 'y', col=RED, n=12); b.tube([(.35, 1.1, 2.9), (.35, 1.05, 3.5)], .012, n=6)
    r = Node('rotor', (0, 3.72, -.4), 'badan'); N.append(r)
    r.cyl(.2, .16, (0, 3.72, -.4), 'y', col=DARK, n=20)
    for k in range(4):
        a = k * math.pi / 2; c, s = math.cos(a), math.sin(a)
        r.box(.12, .08, .9, (s * .5, 3.73, -.4 + c * .5), 'solid', STEEL, bevel=.02, rot=(0, a, 0)); r.box(.4, .035, 5.6, (s * 3.6, 3.74, -.4 + c * 3.6), 'solid', BLACK, bevel=.01, rot=(0, a, 0)); r.box(.4, .037, .3, (s * 6.4, 3.74, -.4 + c * 6.4), 'solid', (.6, .45, .05), bevel=.01, rot=(0, a, 0))
    e = Node('rotor_ekor', (.32, 3.5, -7.8), 'badan'); N.append(e)
    e.cyl(.08, .1, (.32, 3.5, -7.8), 'x', n=12)
    for k in range(4): a = k * math.pi / 2; e.box(.025, .8, .15, (.33, 3.5 + math.cos(a) * .48, -7.8 + math.sin(a) * .48), 'solid', BLACK, bevel=.005, rot=(a, 0, 0))
    return N

def roket():
    N = lori_base = lori(); b = N[0]
    # drop the canvas, hoops and bed clutter: keep parts that sit low or belong to the cab
    keep = []
    for me, col in b.parts:
        zs = [v.co.y * -1 for v in me.vertices]; ys = [v.co.z for v in me.vertices]
        if sum(zs) / len(zs) < 1.9 and max(ys) > 1.25 and sum(ys) / len(ys) > 1.2: continue
        keep.append((me, col))
    b.parts = keep
    b.box(2.3, .1, 4.6, (0, 1.22, -.52)); b.cyl(.7, .25, (0, 1.38, -1.3), 'y', col=OLIVE, n=28); b.box(.25, .7, .3, (-.7, 1.75, -1.8)); b.box(.25, .7, .3, (.7, 1.75, -1.8))
    for s in (-1, 1): b.tube([(s * .5, 1.45, -.6), (s * .5, 2.1, -.1)], .05); b.box(.3, .5, .3, (s * 1.05, .75, -3.1), 'solid', DARK, bevel=.03)
    p = Node('laras', (0, 2.0, -1.8), 'badan'); N.append(p)
    p.box(2.15, 1.05, .1, (0, 2.62, -2.7)); p.box(2.15, 1.05, .1, (0, 2.62, .7)); p.box(2.2, .1, 3.5, (0, 2.06, -1.0)); p.box(2.2, .06, 3.5, (0, 3.16, -1.0))
    for i in range(6):
        for j in range(3): p.cyl(.135, 3.7, (-.83 + i * .332, 2.29 + j * .335, -1.0), 'z', 'camo', n=14); p.cyl(.115, .02, (-.83 + i * .332, 2.29 + j * .335, .86), 'z', col=BLACK, n=14, bevel=0)
    return N

def ambulans():
    b = Node('badan'); N = [b]
    b.hull([(-2.2, .6), (2.0, .6), (2.28, .8), (2.3, 1.1), (2.2, 1.22, .96), (1.55, 1.34, .96), (1.1, 2.0, .9), (.55, 2.05, .9), (.55, 1.3), (-2.2, 1.0)], 1.95, bevel=.05)
    b.box(2.12, 1.45, 2.75, (0, 1.72, -.85), bevel=.08); b.box(2.0, .06, 2.6, (0, 2.46, -.85), bevel=.02)
    b.box(1.6, .62, .03, (0, 1.7, 1.38), 'glass', bevel=.03, rot=(-.6, 0, 0))
    for s in (-1, 1):
        b.box(.03, .45, .5, (s * .925, 1.68, .85), 'glass', bevel=.02, rot=(0, 0, s * .08)); b.box(.04, .55, .7, (s * .965, 1.0, .85), bevel=.02)
        b.box(.02, .9, .9, (s * 1.06, 1.78, -.85), 'solid', WHITE, bevel=0); b.box(.02, .66, .22, (s * 1.072, 1.78, -.85), 'solid', RED, bevel=0); b.box(.02, .22, .66, (s * 1.074, 1.78, -.85), 'solid', RED, bevel=0)
        for z in (1.45, -1.35): b.hull([(z - .62, .75), (z - .45, 1.08), (z + .45, 1.08), (z + .62, .75), (z + .56, .75), (z + .4, 1.02), (z - .4, 1.02), (z - .56, .75)], .42, pos=(s * .95, .02, 0), bevel=.01)
        b.box(.95, 1.2, .04, (s * .5, 1.72, -2.24), bevel=.02); b.box(.3, .3, .02, (s * .5, 2.0, -2.27), 'glass', bevel=.02); b.box(.04, .3, .04, (s * .08, 1.6, -2.28), 'solid', DARK, bevel=.01)
    b.box(.9, .1, .22, (0, 2.12, .8), 'solid', (.02, .08, .5), bevel=.03)
    for i in range(8): b.box(.05, .34, .04, (-.38 + i * .108, .95, 2.31), 'solid', BLACK, bevel=.01)
    b.box(2.0, .18, .16, (0, .66, 2.4), 'solid', DARK, bevel=.03); b.box(1.9, .1, .35, (0, .62, -2.35), 'solid', DARK, bevel=.02)
    lamps(b, .72, .98, 2.3, -2.24, .09); mirror(b, .92, 1.6, 1.15); whip(b, .8, 2.45, -1.9, 1.6)
    wheels(N, 'badan', .45, .32, (1.45, -1.35), .92, nn=26, lugs=16)
    return N

# ------------------------------------------------------------------ training equipment
def mortar():
    b = Node('badan'); N = [b]
    b.cyl(.26, .05, (0, .03, -.45), 'y', col=OLIVE, n=24, bevel=.015)
    for i in range(4): a = i * math.pi / 2; b.box(.04, .05, .24, (math.sin(a) * .13, .07, -.45 + math.cos(a) * .13), 'solid', DARK, bevel=.01, rot=(0, a, 0))
    for s in (-1, 1): b.tube([(0, .78, .12), (s * .38, .02, .42)], .022, col=OLIVE, n=10); b.cyl(.05, .02, (s * .38, .02, .42), 'y', col=DARK, n=12)
    b.tube([(-.2, .4, .26), (.2, .4, .26)], .01, n=6)
    g = Node('laras', (0, .1, -.45), 'badan'); N.append(g); T = -math.radians(62)
    d = lambda k: (0, .1 + math.sin(-T) * k, -.45 + math.cos(-T) * k)
    g.cyl(.05, 1.25, d(.62), 'z', col=(.05, .06, .035), n=22, rot=(T, 0, 0)); g.cyl(.06, .06, d(1.22), 'z', col=DARK, n=22, rot=(T, 0, 0)); g.cyl(.066, .07, d(.8), 'z', col=DARK, n=20, rot=(T, 0, 0)); g.cyl(.038, .01, d(1.255), 'z', col=BLACK, n=16, bevel=0, rot=(T, 0, 0))
    g.box(.07, .14, .07, (-.12, .85, 0), 'solid', DARK, bevel=.015)
    for i in range(4):
        x = .75 + i * .16; b.lathe([(0, 0), (.015, 0), (.02, .1), (.037, .17), (.04, .25), (.03, .34), (0, .4)], (x, 0, -.3), 'y', col=(.09, .11, .05), n=14)
        for k in range(4): a = k * math.pi / 2; b.box(.004, .08, .05, (x + math.cos(a) * .026, .05, -.3 + math.sin(a) * .026), 'solid', DARK, bevel=0, rot=(0, a, 0))
    b.box(.8, .28, .4, (1.0, .14, -.85), 'solid', OLIVE, bevel=.02); b.box(.82, .04, .06, (1.0, .22, -.85), 'solid', DARK, bevel=.005)
    return N

def bot():
    """8-man inflatable assault boat, bow at +z"""
    b = Node('badan'); N = [b]; OL = (.05, .06, .035)
    pts = [(-.78, .3, -2.4), (-.8, .3, 1.0), (-.68, .34, 1.7), (-.38, .44, 2.2), (0, .5, 2.4), (.38, .44, 2.2), (.68, .34, 1.7), (.8, .3, 1.0), (.78, .3, -2.4)]
    b.tube(pts, .25, col=OL, n=18)
    bm_pts = pts[1:-1]
    for p in bm_pts: b.lathe([(0, -.25), (.12, -.219), (.2, -.15), (.24, -.07), (.25, 0), (.24, .07), (.2, .15), (.12, .219), (0, .25)], p, 'x', col=OL, n=18)
    for s in (-1, 1):
        b.lathe([(.25, 0), (.2, .22), (.08, .42), (0, .46)], (s * .78, .3, -2.4), 'z', col=OL, n=18, rot=(math.pi, 0, 0))
        b.tube([(s * .92, .5, -2.2), (s * .95, .5, 1.0), (s * .8, .56, 1.75)], .012, col=SAND, n=6)
        for i in range(7): b.box(.09, .08, .1, (s * .93, .49, -2.1 + i * .5), 'solid', BLACK, bevel=.02)
        for z in (-1.9, -.8, .3): b.box(.03, .02, .5, (s * .78, .555, z), 'solid', DARK, bevel=.005)
    b.box(1.35, .06, 4.2, (0, .16, -.35), 'solid', DARK, bevel=.02); b.box(1.2, .4, .07, (0, .34, -2.35), 'solid', WOOD, bevel=.02)
    for z in (-1.35, -.1, 1.15): b.cyl(.15, 1.25, (0, .3, z), 'x', col=OL, n=16)
    b.box(.4, .12, .02, (0, .62, 2.55), 'solid', WHITE, bevel=0) if False else None
    b.tube([(0, .7, 2.3), (0, .55, 2.75), (0, .3, 2.62)], .015, col=SAND, n=6)
    d = Node('dayung', (0, 0, 0)); N.append(d)
    d.cyl(.018, 1.15, (0, -.2, 0), 'y', col=WOOD, n=10); d.box(.17, .48, .025, (0, -.95, 0), 'solid', OLIVE, bevel=.01, taper=(.75, 1)); d.box(.12, .03, .03, (0, .38, 0), 'solid', BLACK, bevel=.01)
    return N

def menara():
    """12 m abseil tower: concrete frame, timber climbing wall facing +z, platform, stairs, rails"""
    b = Node('badan'); N = [b]; W, D, H = 6, 4, 12; CON = (.38, .37, .34)
    for x in (-W / 2, W / 2):
        for z in (-D, 0): b.box(.4, H + 2.6, .4, (x, (H + 2.6) / 2, z), 'solid', CON, bevel=.03)
    for y in (4, 8, H):
        b.box(W + .4, .28, D + .4, (0, y, -D / 2), 'solid', CON, bevel=.03)
    for i in range(48): b.box(W - .4, .235, .07, (0, .13 + i * .25, .06), 'solid', (.24 + (i * 37 % 7) * .012, .145 + (i * 37 % 7) * .008, .07), bevel=.012)
    for x in (-2, 0, 2): b.box(.14, H, .05, (x, H / 2, .115), 'solid', (.13, .08, .04), bevel=.01)
    for i in range(3):
        for x in (-2, 0, 2):
            pass
    # top: gantry beam with anchor rings, rails
    b.box(W + 1, .35, .35, (0, H + 2.5, .1), 'solid', (.5, .1, .03), bevel=.03); b.box(W + .4, .12, D, (0, H + 2.75, -D / 2), 'solid', OLIVE, bevel=.02)
    for x in (-1.5, 0, 1.5):
        b.lathe([(.08, -.015), (.11, 0), (.08, .015), (.05, 0), (.08, -.015)], (x, H + 2.2, .15), 'x', n=16); b.box(.05, .14, .05, (x, H + 2.32, .15), 'solid', STEEL, bevel=.01)
    for y in (H + .6, H + 1.15):
        b.tube([(-W / 2, y, 0), (-W / 2, y, -D), (W / 2, y, -D), (W / 2, y, 0)], .03, col=(.6, .4, .03)); b.tube([(-W / 2, y, .0), (-2.3, y, .0)], .03, col=(.6, .4, .03)); b.tube([(2.3, y, 0), (W / 2, y, 0)], .03, col=(.6, .4, .03))
    # zig-zag stairs at the back
    for f in range(3):
        y0 = f * 4; s = 1 if f % 2 == 0 else -1
        for i in range(16): b.box(.95, .05, .3, (s * (-2.6 + i * .33), y0 + .25 + i * .25, -D - .8 - (f % 2) * .0), 'solid', STEEL, bevel=.005)
        for o in (-1.3, -.3): b.tube([(s * -2.8, y0 + .1, -D + o), (s * 2.6, y0 + 4.1, -D + o)], .05, col=OLIVE); b.tube([(s * -2.8, y0 + 1.1, -D + o), (s * 2.6, y0 + 5.1, -D + o)], .025, col=(.6, .4, .03))
    b.box(4.4, .35, 3.2, (0, .17, 1.9), 'solid', (.03, .06, .16), bevel=.08)  # landing mat
    for x in (-1.1, 1.1): b.box(.02, .36, 3.2, (x, .175, 1.9), 'solid', WHITE, bevel=0)
    return N

def senapang():
    """bullpup service rifle, muzzle at +z, same origin and length as the old one"""
    b = Node('badan'); N = [b]; PO = (.045, .052, .034)
    b.hull([(-.36, -.075), (-.35, .065), (-.12, .075), (.1, .07), (.3, .05), (.3, -.015), (.12, -.045), (-.05, -.055), (-.2, -.075)], .055, 'solid', PO, bevel=.012)
    b.box(.058, .15, .02, (0, -.005, -.365), 'solid', BLACK, bevel=.006)
    b.hull([(-.17, -.06), (-.105, -.055), (-.075, -.215), (-.135, -.225)], .032, 'solid', (.16, .16, .13), bevel=.006)
    b.hull([(.03, -.04), (.085, -.04), (.065, -.155), (.025, -.155)], .034, 'solid', PO, bevel=.01)
    b.tube([(0, -.05, .1), (0, -.085, .13), (0, -.085, .2), (0, -.03, .24)], .008, 'solid', PO, n=8); b.box(.008, .03, .012, (0, -.06, .13), 'solid', BLACK, bevel=0)
    b.hull([(.17, -.02), (.21, -.02), (.2, -.14), (.175, -.14)], .03, 'solid', PO, bevel=.008)
    b.cyl(.012, .3, (0, .03, .42), 'z', col=BLACK, n=16, bevel=.002); b.cyl(.019, .06, (0, .03, .3), 'z', col=BLACK, n=16); b.box(.02, .035, .05, (0, .045, .4), 'solid', BLACK, bevel=.005)
    b.cyl(.017, .05, (0, .03, .565), 'z', col=BLACK, n=16, bevel=.003)
    for i in range(3): b.cyl(.0185, .004, (0, .03, .55 + i * .013), 'z', col=STEEL, n=12, bevel=0)
    # sight bridge
    b.box(.028, .03, .24, (0, .09, .03), 'solid', PO, bevel=.006); b.box(.024, .045, .03, (0, .105, -.06), 'solid', PO, bevel=.005); b.box(.024, .045, .03, (0, .105, .12), 'solid', PO, bevel=.005)
    b.cyl(.024, .2, (0, .145, .02), 'z', col=BLACK, n=20); b.cyl(.03, .05, (0, .145, .13), 'z', col=BLACK, n=20); b.cyl(.026, .003, (0, .145, .157), 'z', 'glass', n=18, bevel=0); b.cyl(.028, .035, (0, .145, -.09), 'z', col=BLACK, n=20)
    for i in range(7): b.box(.022, .008, .009, (0, .064 + .004 - i * .0012, .16 + i * .02), 'solid', BLACK, bevel=0)
    b.box(.004, .035, .09, (.029, .02, -.13), 'solid', BLACK, bevel=0); b.box(.012, .012, .035, (.034, .05, .0), 'solid', STEEL, bevel=.003)
    b.tube([(.03, .0, .27), (.04, -.13, .14), (.045, -.19, -.05), (.04, -.13, -.24), (.03, 0, -.34)], .005, col=CANVAS, n=5)
    return N

def grenad():
    b = Node('badan'); C = (.03, .1, .28)  # blue body = practice grenade
    b.lathe([(0, -.045), (.02, -.043), (.03, -.03), (.033, 0), (.03, .026), (.018, .038), (.013, .045), (0, .045)], (0, 0, 0), 'y', col=C, n=22)
    b.cyl(.012, .03, (0, .055, 0), 'y', col=STEEL, n=14); b.hull([(0, .068), (.02, .066), (.04, .035), (.041, -.02), (.037, -.02), (.035, .032), (.016, .058), (0, .058)], .012, 'solid', STEEL, bevel=.001)
    b.lathe([(.012, -.0015), (.0135, 0), (.012, .0015), (.0105, 0), (.012, -.0015)], (.018, .058, -.008), 'x', col=STEEL, n=16)
    return [b]

# ------------------------------------------------------------------ civilian vehicles
CH = (.3, .3, .3)
def road_wheel(nd, r, w, pos, spokes=5, col=CH, disc=True):
    nd.lathe([(r * .72, -w * .42), (r * .82, -w * .5), (r * .95, -w * .42), (r, -w * .15), (r, w * .15), (r * .95, w * .42), (r * .82, w * .5), (r * .72, w * .42)], pos, col=RUBBER, n=30)
    nd.lathe([(r * .74, -w * .4), (r * .66, -w * .3), (r * .66, w * .3), (r * .74, w * (.4 if disc else .5))], pos, col=col, n=30)
    nd.cyl(r * .17, w * .9, pos, 'x', col=col, n=16)
    for i in range(spokes):
        a = i / spokes * math.tau
        nd.box(abs(w) * .34, r * .56, r * (.13 if disc else .24), (pos[0] + (0 if disc else w * .32), pos[1] + math.cos(a) * r * .42, pos[2] + math.sin(a) * r * .42), 'solid', col, bevel=.006, rot=(a, 0, 0))
    if disc: nd.cyl(r * .42, .006, (pos[0] + w * .52, pos[1], pos[2]), 'x', col=(.18, .18, .18), n=24, bevel=0)

def two_wheeler(kind):
    b = Node('badan'); N = [b]; sk = kind == 'skuter'; r = .235 if sk else .285; zf, zr = .64, -.62
    f = Node('stang', (0, .78, .43), 'badan'); N.append(f)
    # frame spine, swing arm, engine
    b.tube([(0, .72, .42), (0, .42, .12), (0, .36, -.2), (0, .62, -.6)], .035, col=BLACK, n=10)
    for s in (-1, 1):
        b.tube([(s * .085, r, zr), (s * .085, .36, -.2)], .02, col=DARK); b.tube([(s * .12, r + .02, zr + .02), (s * .12, .66, zr + .12)], .024, col=CH, n=10)
        for i in range(5): b.cyl(.036, .012, (s * .12, r + .09 + i * .05, zr + .035 + i * .012), 'y', col=RED if not sk else BLACK, n=12, bevel=0, rot=(-.25, 0, 0))
        b.cyl(.016, .1, (s * .21, .27, -.02), 'x', col=RUBBER, n=10); b.cyl(.013, .09, (s * .2, .33, -.34), 'x', col=RUBBER, n=10)
    if sk:
        b.box(.3, .06, .4, (0, .31, .08), 'solid', BLACK, bevel=.02)
        b.hull([(-.14, .32), (-.1, .7), (-.76, .78), (-.86, .66), (-.55, .42)], .32, 'cat', bevel=.05)
        b.hull([(-.12, .73), (-.02, .78), (-.3, .82), (-.8, .87), (-.82, .77)], .29, 'solid', BLACK, bevel=.035)
        b.hull([(.24, .3), (.34, .33), (.5, .86), (.4, .9)], .38, 'cat', bevel=.04); b.box(.24, .2, .3, (-.13, .3, -.5), 'solid', DARK, bevel=.04)
    else:
        b.box(.2, .2, .3, (0, .33, .02), 'solid', DARK, bevel=.03); b.cyl(.075, .24, (0, .36, .2), 'z', col=(.12, .12, .12), n=18)
        for i in range(6): b.cyl(.088, .008, (0, .36, .13 + i * .028), 'z', col=(.16, .16, .16), n=18, bevel=0)
        b.cyl(.085, .23, (0, .32, -.03), 'x', col=(.2, .2, .2), n=22, bevel=.015)
        b.hull([(-.12, .58), (.18, .56), (.36, .74), (.34, .82), (.1, .66), (-.2, .72)], .13, 'cat', bevel=.03)
        for s in (-1, 1): b.hull([(.2, .3), (.36, .34), (.47, .8), (.38, .86), (.3, .6)], .03, 'cat', pos=(s * .15, 0, 0), bevel=.012); b.hull([(-.18, .52), (-.1, .7), (-.84, .84), (-.86, .74), (-.5, .58)], .03, 'cat', pos=(s * .115, 0, 0), bevel=.012)
        b.hull([(-.1, .69), (.04, .74), (-.25, .77), (-.72, .86), (-.76, .8)], .24, 'solid', BLACK, bevel=.035)
        b.tube([(.1, .3, .2), (.13, .2, 0), (.14, .22, -.4)], .02, col=CH, n=10)
    b.cyl(.052, .42, (.15, .3, -.62), 'z', col=(.05, .05, .05), n=18, r2=.042, rot=(-.14, 0, 0)); b.box(.012, .06, .24, (.205, .31, -.6), 'solid', CH, bevel=.004)
    b.tube([(-.1, .84, -.5), (-.1, .9, -.86), (.1, .9, -.86), (.1, .84, -.5)], .014, col=CH, n=8)
    b.hull([(zr - .3, .52), (zr - .27, .56), (zr + .1, .6), (zr + .1, .57)], .17, 'solid', BLACK, bevel=.008); b.box(.16, .07, .05, (0, .78, -.87), 'solid', RED, bevel=.015); b.box(.2, .13, .01, (0, .6, -.92), 'solid', BLACK, bevel=.003)
    for s in (-1, 1): b.box(.07, .04, .04, (s * .14, .77, -.84), 'solid', ORANGE, bevel=.01)
    # steering assembly: fork, guard, lamp, bars, mirrors
    for s in (-1, 1):
        f.tube([(s * .085, r, zf), (s * .075, .8, .42)], .022, col=CH, n=10); f.tube([(0, .98, .37), (s * .17, 1.02, .34), (s * .33, .99, .24)], .013, col=BLACK, n=8)
        f.cyl(.019, .11, (s * .32, .992, .25), 'x', col=RUBBER, n=12, rot=(0, -s * .55, 0)); f.tube([(s * .23, 1.01, .33), (s * .27, 1.2, .3)], .007, col=BLACK, n=6); f.box(.11, .075, .02, (s * .29, 1.23, .29), 'solid', BLACK, bevel=.015)
        f.tube([(s * .22, 1.0, .36), (s * .35, .97, .32)], .006, col=CH, n=6); f.box(.06, .035, .05, (s * .15, .93, .46), 'solid', ORANGE, bevel=.012)
    f.hull([(.3, .92), (.36, 1.05), (.42, 1.04), (.52, .93), (.48, .82), (.38, .82)], .26, 'cat', bevel=.04); f.box(.16, .1, .03, (0, .92, .505), 'lamp', bevel=.02, rot=(-.35, 0, 0)); f.box(.13, .06, .02, (0, 1.045, .36), 'glass', bevel=.01, rot=(.6, 0, 0))
    f.hull([(zf - .24, r + .16), (zf - .1, r + .29), (zf + .1, r + .28), (zf + .27, r + .1), (zf + .25, r + .08), (zf + .08, r + .25), (zf - .08, r + .26), (zf - .22, r + .14)], .13, 'cat', bevel=.01)
    fr = Node('roda_0_n', (0, r, zf), 'stang'); road_wheel(fr, r, .085, (0, r, zf), 5); N.append(fr)
    rr = Node('roda_1_n', (0, r, zr), 'badan'); road_wheel(rr, r, .1, (0, r, zr), 5); N.append(rr)
    return N
def kapcai(): return two_wheeler('kapcai')
def skuter(): return two_wheeler('skuter')

def kereta():
    """a small generic hatchback, 3.9 m"""
    b = Node('badan'); N = [b]
    b.hull([(-1.9, .34), (1.86, .3), (1.95, .42), (1.93, .66), (1.78, .82), (.98, .96), (-1.86, .98), (-1.95, .8), (-1.95, .45)], 1.66, 'cat', bevel=.09)
    b.hull([(.98, .94), (.32, 1.43, .8), (.05, 1.49, .78), (-1.3, 1.47, .78), (-1.6, 1.4, .8), (-1.86, .95)], 1.6, 'cat', bevel=.06)
    b.box(1.22, .62, .03, (0, 1.2, .72), 'glass', bevel=.03, rot=(-.93, 0, 0)); b.box(1.2, .42, .03, (0, 1.22, -1.76), 'glass', bevel=.03, rot=(.5, 0, 0))
    for s in (-1, 1):
        b.hull([(.66, 1.0), (.22, 1.36), (-.42, 1.4), (-.42, 1.0)], .02, 'glass', pos=(s * .975, .03, 0), rot=(0, 0, s * .2), bevel=.012); b.hull([(-.5, 1.0), (-.5, 1.4), (-1.2, 1.38), (-1.45, 1.02)], .02, 'glass', pos=(s * .975, .03, 0), rot=(0, 0, s * .2), bevel=.012)
        for z in (.72, -.46, -1.4): b.box(.012, .5, .012, (s * .832, .68, z), 'solid', BLACK, bevel=0)
        for z in (-.28, -1.2): b.box(.03, .03, .16, (s * .85, .82, z), 'cat', bevel=.01)
        b.box(.05, .07, 2.2, (s * .8, .3, 0), 'solid', BLACK, bevel=.02); b.box(.18, .12, .1, (s * .92, 1.02, .66), 'cat', bevel=.035); b.box(.3, .15, .1, (s * .6, .7, 1.87), 'lamp', bevel=.04, rot=(0, s * .3, 0))
        b.box(.16, .28, .06, (s * .72, .78, -1.93), 'solid', RED, bevel=.03); b.box(.1, .07, .04, (s * .7, .42, 1.95), 'lamp', bevel=.02)
        for z in (1.22, -1.2): b.cyl(.36, .1, (s * .785, .32, z), 'x', col=BLACK, n=30, bevel=0)
    b.box(.9, .13, .05, (0, .5, 1.945), 'solid', BLACK, bevel=.02); b.box(.7, .05, .03, (0, .69, 1.93), 'solid', BLACK, bevel=.01); b.box(1.0, .1, .06, (0, .42, -1.95), 'solid', BLACK, bevel=.02)
    b.box(.48, .12, .012, (0, .36, 1.98), 'solid', BLACK, bevel=0); b.box(.48, .12, .012, (0, .62, -1.97), 'solid', BLACK, bevel=0); b.tube([(-.35, 1.0, .93), (.15, 1.06, .85)], .008, col=BLACK, n=5); b.tube([(0, 1.48, -1.2), (0, 1.68, -1.35)], .006, col=BLACK, n=5)
    for i, z in enumerate((1.22, -1.2)):
        for x in (-.77, .77):
            nd = Node(f'roda_{i}_{"k" if x < 0 else "n"}', (x, .3, z), 'badan'); road_wheel(nd, .3, .19 * (1 if x > 0 else -1), (x * 1.04, .3, z), 5, disc=False); N.append(nd)
    return N

ALL = dict(lori=lori, x4=x4, x8=x8, trek=trek, kebal=kebal, meriam=meriam, heli=heli, roket=roket, ambulans=ambulans, mortar=mortar, bot=bot, menara=menara, senapang=senapang, grenad=grenad, kapcai=kapcai, skuter=skuter, kereta=kereta)
AO = dict(kapcai=dict(dist=.3), skuter=dict(dist=.3), kereta=dict(dist=.6), senapang=dict(dist=.12, ground=False), grenad=dict(dist=.04, ground=False), mortar=dict(dist=.4), menara=dict(dist=2.0), bot=dict(dist=.7))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or ALL:
        reset(); finish(name, ALL[name](), out, **AO.get(name, {}))
