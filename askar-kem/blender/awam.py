"""Civil vehicles and shelving: fire engine, patrol car, excavator, bus, store racks. Same kit and rules as assets.py.
   <blender python> blender/awam.py <out dir> [names]        then: node blender/pack.mjs <out dir>"""
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from assets import wheels, lamps, mirror, tracks, kereta, road_wheel, whip
BOMBA, PERAK, KUNING, BIRU, PUTIH = (.42, .012, .012), (.42, .44, .45), (.72, .46, .03), (.02, .05, .3), (.78, .78, .74)
S = 'solid'
def bomba():
    """fire engine, 7.4 m: crew cab, roller shutters, ladder, light bar, hose reel"""
    b = Node('badan'); N = [b]
    for s in (-1, 1): b.box(.14, .22, 6.8, (s * .42, .8, .2), S, DARK)
    b.hull([(1.0, .72), (3.55, .72), (3.68, 1.0), (3.7, 1.75), (3.52, 2.72, .95), (3.34, 2.86, .92), (1.0, 2.86, .92)], 2.36, S, BOMBA, .07)
    b.box(2.0, .86, .03, (0, 2.24, 3.61), 'glass', bevel=.03, rot=(-.18, 0, 0)); b.box(2.0, .5, .05, (0, 1.32, 3.69), S, PERAK, bevel=.03); b.box(1.5, .3, .06, (0, 1.34, 3.71), S, BLACK, bevel=.02); b.box(2.42, .34, .26, (0, .74, 3.72), S, PUTIH, bevel=.05)
    for s in (-1, 1):
        for z, d in ((2.95, .82), (1.72, .96)): b.box(.03, .72, d, (s * 1.13, 2.2, z), 'glass', bevel=.03, rot=(0, 0, s * .045)); b.box(.03, 1.0, d + .1, (s * 1.18, 1.26, z), S, BOMBA, bevel=.02); b.box(.05, .035, .16, (s * 1.21, 1.6, z - .3), S, BLACK, bevel=.01)
        b.box(.02, .14, 6.4, (s * 1.215, 1.12, .3), S, PUTIH, bevel=0); b.box(.022, .05, 6.4, (s * 1.217, 1.22, .3), S, KUNING, bevel=0); b.box(.4, .06, 1.9, (s * 1.0, .5, 2.2), S, STEEL, bevel=.02)
        for i, z in enumerate((-.25, -1.45, -2.65)):
            b.box(.05, 1.38, 1.08, (s * 1.19, 1.95 if i != 1 else 2.15, z), S, PERAK, bevel=.01)
            for k in range(11): b.box(.012, .012, 1.04, (s * 1.222, (1.33 if i != 1 else 1.53) + k * .125, z), S, STEEL, bevel=0)
            b.box(.03, .05, .3, (s * 1.23, (1.32 if i != 1 else 1.52), z), S, BLACK, bevel=.01)
        b.box(.36, .5, .03, (s * .98, .5, -3.05), S, RUBBER, bevel=0); b.tube([(s * 1.02, 2.98, .7), (s * 1.02, 2.98, -3.1)], .02, n=6)
        for z in (.7, -.6, -1.9, -3.1): b.tube([(s * 1.02, 2.82, z), (s * 1.02, 2.98, z)], .016, n=5)
    b.box(2.36, 1.9, 4.0, (0, 1.82, -1.3), S, BOMBA, bevel=.05); b.box(2.0, 1.3, .04, (0, 1.9, -3.31), S, PERAK, bevel=.02); b.box(2.4, .2, .3, (0, .72, -3.2), S, PUTIH, bevel=.03)
    for i in range(6): b.box(.2, .2, .012, (-1.0 + i * .4, .72, -3.356), S, BOMBA if i % 2 else KUNING, bevel=0)
    for x in (-.32, .32): b.box(.05, .07, 4.6, (x, 3.08, -.95), S, PERAK, bevel=.01)
    for i in range(14): b.cyl(.016, .62, (0, 3.08, -3.1 + i * .33), 'x', col=PERAK, n=6, bevel=0)
    b.lathe([(.12, -.24), (.34, -.24), (.34, -.2), (.2, -.18), (.2, .18), (.34, .2), (.34, .24), (.12, .24)], (.75, 3.1, .1), 'x', S, (.5, .08, .03), 20); b.lathe([(.2, -.17), (.3, -.17), (.3, .17), (.2, .17)], (.75, 3.1, .1), 'x', S, SAND, 18)
    b.box(1.7, .12, .3, (0, 2.95, 2.75), S, BLACK, bevel=.03); [b.box(.5, .15, .24, (s * .55, 3.05, 2.75), S, (.03, .08, .7), bevel=.05) for s in (-1, 1)]
    for s in (-1, 1): b.cyl(.07, .1, (s * .95, 2.98, -3.1), 'y', S, (.03, .08, .7), 12); b.cyl(.09, .16, (s * .6, .95, 3.86), 'z', S, PERAK, 14)
    b.box(.9, .75, .5, (0, 1.25, -3.2), S, STEEL, bevel=.02); [b.cyl(.09, .12, (x, 1.3, -3.48), 'z', S, BRASS, 14) for x in (-.28, 0, .28)]
    lamps(b, .92, 1.02, 3.86, -3.36); mirror(b, 1.16, 2.2, 3.35)
    wheels(N, 'badan', .5, .34, (2.75, -1.55), .98)
    for z in (2.75, -1.55): b.cyl(.09, 1.8, (0, .5, z), 'x', col=DARK)
    p = Node('papan_kiri', (-1.24, 1.9, 2.3), 'badan'); return N
def polis():
    """patrol car: the hatchback with stripes and a light bar"""
    N = kereta(); b = N[0]
    for s in (-1, 1): b.box(.012, .2, 3.1, (s * .845, .66, -.15), S, BIRU, bevel=0); b.box(.013, .05, 3.1, (s * .846, .8, -.15), S, KUNING, bevel=0)
    b.box(1.0, .07, .26, (0, 1.56, -.25), S, BLACK, bevel=.02); [b.box(.42, .11, .22, (s * .28, 1.63, -.25), S, (.02, .06, .7), bevel=.04) for s in (-1, 1)]; b.box(.12, .1, .2, (0, 1.63, -.25), S, PUTIH, bevel=.02); whip(b, .4, 1.46, -1.1, .9)
    return N
def jengkaut():
    """tracked excavator; the arm reaches forward"""
    b = Node('badan'); N = [b]; tracks(N, b, 1.05, .5, -1.35, 1.35, .36, .8, 5, .16)
    b.box(1.6, .3, 2.2, (0, .72, 0), S, DARK, bevel=.05); b.cyl(.62, .2, (0, .98, 0), 'y', col=DARK, n=24)
    K = (.75, .42, .02); b.box(2.3, .22, 3.1, (0, 1.18, -.35), S, K, bevel=.05); b.hull([(-1.9, 1.28), (-.55, 1.28), (-.55, 2.0), (-1.55, 2.0), (-1.9, 1.75)], 2.26, S, K, .07); b.box(1.9, .5, .04, (0, 1.6, -1.92), S, DARK, bevel=.02)
    b.hull([(-.4, 1.28), (1.05, 1.28), (1.1, 1.7), (.78, 2.75), (-.3, 2.75), (-.4, 2.5)], .98, S, K, .05, (-.62, 0, 0)); b.box(.84, .9, .03, (-.62, 2.2, .96), 'glass', bevel=.02, rot=(-.3, 0, 0)); [b.box(.02, .8, .9, (-.62 + s * .5, 2.2, .2), 'glass', bevel=.02) for s in (-1, 1)]
    a = Node('lengan', (.25, 1.5, .9), 'badan'); N.append(a)
    a.hull([(.8, 1.3), (1.05, 1.15), (2.6, 3.0), (4.3, 3.35), (4.35, 3.65), (2.5, 3.55)], .34, S, K, .03, (.25, 0, 0)); a.hull([(4.1, 3.75), (4.45, 3.65), (4.7, 1.3), (4.5, 1.2)], .26, S, K, .03, (.25, 0, 0))
    a.tube([(.25, 1.5, 1.5), (.25, 2.75, 2.7)], .06, col=PERAK, n=10); a.tube([(.25, 3.75, 2.9), (.25, 3.95, 4.0)], .05, col=PERAK, n=10)
    a.mesh([(-.2, 1.3, 4.4), (.7, 1.3, 4.4), (.7, 1.25, 5.0), (-.2, 1.25, 5.0), (-.2, .5, 4.2), (.7, .5, 4.2), (.7, .35, 4.9), (-.2, .35, 4.9)], [(0, 1, 5, 4), (4, 5, 6, 7), (0, 4, 7, 3), (1, 2, 6, 5)], S, STEEL, bevel=0); [a.box(.07, .16, .1, (-.12 + i * .185, .32, 4.96), S, PERAK, bevel=.01) for i in range(5)]
    return N
def bas():
    """town bus, 9 m"""
    b = Node('badan'); N = [b]
    b.hull([(-4.4, .5), (4.3, .5), (4.45, .8), (4.45, 1.5), (4.25, 2.85, .96), (4.05, 2.98, .93), (-4.3, 2.98, .93), (-4.45, 2.8, .96), (-4.45, .8)], 2.46, 'cat', bevel=.09)
    b.box(2.1, 1.15, .03, (0, 2.1, 4.36), 'glass', bevel=.05, rot=(-.15, 0, 0)); b.box(1.7, .24, .04, (0, 2.78, 4.26), S, BLACK, bevel=.02); b.box(1.9, .8, .03, (0, 2.2, -4.42), 'glass', bevel=.04)
    for s in (-1, 1):
        for i in range(6): b.box(.03, .86, 1.12, (s * 1.205, 2.14, -3.6 + i * 1.22), 'glass', bevel=.04, rot=(0, 0, s * .03))
        b.box(.02, .16, 8.5, (s * 1.236, 1.42, 0), S, PUTIH, bevel=0); b.box(.02, .05, 8.5, (s * 1.237, 1.28, 0), S, KUNING, bevel=0); b.box(.35, .16, .1, (s * .85, 1.0, 4.44), 'lamp', bevel=.04); b.box(.2, .4, .05, (s * .98, 1.1, -4.46), S, RED, bevel=.03)
    b.box(.04, 2.0, .95, (-1.215, 1.62, 3.62), 'glass', bevel=.02); b.box(2.4, .24, .16, (0, .55, 4.42), S, BLACK, bevel=.04); b.box(2.4, .24, .16, (0, .55, -4.42), S, BLACK, bevel=.04); b.box(1.4, .2, 1.8, (0, 3.06, -2), S, PUTIH, bevel=.06); mirror(b, 1.2, 2.2, 4.25)
    wheels(N, 'badan', .48, .28, (2.75, -2.6), 1.06)
    for z in (2.75, -2.6): b.cyl(.08, 1.9, (0, .48, z), 'x', col=DARK); [b.cyl(.56, .16, (s * 1.16, .5, z), 'x', col=BLACK, n=28, bevel=0) for s in (-1, 1)]
    return N
def rak_stor():
    """steel shelving with cartons, green crates and bins"""
    import random; r = random.Random(4); b = Node('badan')
    for s in (-1, 1):
        for z in (-.24, .24): b.box(.045, 2.1, .045, (s * .92, 1.05, z), S, (.09, .14, .2), bevel=0)
    for y in (.18, .78, 1.38, 2.0): b.box(1.9, .035, .54, (0, y, 0), S, (.3, .32, .33), bevel=0)
    for y in (.2, .8, 1.4):
        x = -.86
        while x < .78:
            w = r.choice((.3, .36, .42, .5)); w = min(w, .88 - x); h = r.uniform(.24, .46); k = r.random()
            if w > .2:
                c = (.36, .25, .14) if k < .5 else (.075, .1, .045) if k < .82 else (.2, .21, .2); b.box(w - .03, h, .44, (x + w / 2, y + h / 2, r.uniform(-.02, .02)), S, c, bevel=.008)
                if k < .5: b.box(.05, h + .002, .443, (x + w / 2, y + h / 2, 0), S, (.5, .4, .27), bevel=0)
                else: b.box(w - .02, .03, .45, (x + w / 2, y + h - .05, 0), S, tuple(v * .6 for v in c), bevel=0)
                b.box(.11, .07, .004, (x + w * .5, y + h * .45, .226), S, PUTIH, bevel=0)
            x += w
    return [b]
def rak_runcit():
    """grocery shelf: bottles, tins, packets and boxes, facing both sides"""
    import random; r = random.Random(7); b = Node('badan'); C = ((.6, .04, .03), (.05, .25, .1), (.75, .5, .05), (.04, .12, .45), (.75, .75, .7), (.55, .22, .05), (.4, .05, .25), (.05, .35, .4))
    b.box(1.9, 1.75, .05, (0, .9, 0), S, (.55, .56, .55), bevel=0); b.box(1.9, .14, .8, (0, .07, 0), S, (.2, .21, .22), bevel=0)
    for y in (.16, .6, 1.02, 1.42):
        b.box(1.9, .025, .78, (0, y, 0), S, (.62, .63, .62), bevel=0)
        for s in (-1, 1):
            b.box(1.9, .05, .01, (0, y, s * .392), S, (.75, .5, .04), bevel=0); x = -.92
            while x < .86:
                n = r.randint(3, 5); t = r.choice('bkp'); c = r.choice(C); w = r.choice((.07, .085, .1))
                for i in range(n):
                    if x > .9: break
                    if t == 'b': h = .27; b.cyl(w * .42, h * .72, (x + w / 2, y + .02 + h * .36, s * .3), 'y', S, c, 8, bevel=0); b.cyl(w * .16, h * .26, (x + w / 2, y + .02 + h * .84, s * .3), 'y', S, PUTIH, 6, bevel=0)
                    elif t == 'k': b.cyl(w * .46, .13, (x + w / 2, y + .08, s * .3), 'y', S, c, 10, bevel=0); b.cyl(w * .47, .05, (x + w / 2, y + .085, s * .3), 'y', S, PUTIH, 10, bevel=0)
                    else: b.box(w * .92, .24, .1, (x + w / 2, y + .135, s * .3), S, c, bevel=.004); b.box(w * .6, .07, .004, (x + w / 2, y + .16, s * .352), S, PUTIH, bevel=0)
                    x += w
                x += .02
    return [b]
ALL = dict(bomba=bomba, polis=polis, jengkaut=jengkaut, bas=bas, rak_stor=rak_stor, rak_runcit=rak_runcit)
AO = dict(polis=dict(dist=.6), rak_stor=dict(dist=.4), rak_runcit=dict(dist=.3))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or ALL:
        reset(); N = [n for n in ALL[name]() if n.parts]; finish(name, N, out, **AO.get(name, {}))
