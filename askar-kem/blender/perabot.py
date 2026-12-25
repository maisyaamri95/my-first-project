"""Furniture, street things, food and festival props.  python perabot.py <raw dir> [name ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from bangunan import papan, tingkap, pintu, PUTIH, CREAM, EMAS, HITAM, MERAH
STL, KY, KG = (.55, .56, .56), (.9, .75, .6), (.6, .5, .4)
def one(f):
    def g(): b = Node('badan'); N = [b]; f(b, N); return N
    g.__name__ = f.__name__; return g
def cawan(b, x, y, z, c=(.45, .2, .07)): b.lathe([(.0, 0), (.03, 0), (.036, .09), (.033, .09), (.031, .075), (0, .075)], (x, y, z), 'y', col=(.7, .75, .75), n=12); b.cyl(.03, .004, (x, y + .076, z), 'y', col=c, n=12, bevel=0)
def pinggan(b, x, y, z, r=.12, c=(.8, .8, .77)): b.lathe([(0, 0), (r * .6, 0), (r, .02), (r * .95, .024), (r * .58, .008), (0, .008)], (x, y, z), 'y', col=c, n=20)
def kerusi_(b, x, z, ry, c=(.5, .05, .03)): # plastic mamak chair
    cc, s = math.cos(ry), math.sin(ry); P = lambda a, u, d: (x + a * cc + d * s, u, z - a * s + d * cc); R = (0, ry, 0); b.box(.42, .035, .42, P(0, .44, 0), 'solid', c, bevel=.015, rot=R); [b.box(.045, .44, .045, P(a, .22, d), 'solid', c, bevel=.008, rot=R) for a in (-.18, .18) for d in (-.18, .18)]; [b.box(.05, .42, .03, P(a, .66, -.2), 'solid', c, bevel=.01, rot=R) for a in (-.17, 0, .17)]; b.box(.44, .09, .035, P(0, .87, -.21), 'solid', c, bevel=.015, rot=R)
@one
def meja_mamak(b, N):
    b.box(1.2, .04, .75, (0, .74, 0), 'solid', STL, bevel=.012); [b.tube([(x, .73, z), (x * 1.05, 0, z * 1.05)], .016, col=(.4, .4, .4), n=6) for x in (-.52, .52) for z in (-.3, .3)]; kerusi_(b, 0, .72, math.pi); kerusi_(b, 0, -.72, 0); cawan(b, .3, .76, .2); cawan(b, -.3, .76, -.2, (.25, .1, .03)); pinggan(b, 0, .76, .22); b.cyl(.09, .012, (0, .775, .22), 'y', col=(.62, .42, .16), n=14); pinggan(b, .05, .76, -.22); b.ball(.07, (.05, .79, -.22), 'solid', (.6, .4, .12), (1, .6, 1), 10); b.box(.1, .13, .06, (-.45, .82, 0), 'solid', (.6, .1, .05), bevel=.01); b.cyl(.025, .17, (-.45, .84, .1), 'y', col=(.3, .03, .02), n=10)
@one
def kerusi(b, N): kerusi_(b, 0, 0, 0, (.05, .16, .4))
@one
def kerusi_kayu(b, N): b.box(.44, .05, .44, (0, .45, 0), 'kayu', KY, bevel=.01); [b.box(.045, .9 if d < 0 else .44, .045, (a, .45 if d < 0 else .22, d), 'kayu', KG, bevel=.005) for a in (-.19, .19) for d in (-.19, .19)]; [b.box(.36, .06, .02, (0, y, -.19), 'kayu', KG, bevel=.004) for y in (.62, .74, .86)]
@one
def meja_makan(b, N): b.box(1.7, .05, .95, (0, .75, 0), 'kayu', KY, bevel=.015); [b.box(.07, .73, .07, (x, .365, z), 'kayu', KG, bevel=.008) for x in (-.76, .76) for z in (-.39, .39)]; b.box(1.5, .09, .03, (0, .68, .4), 'kayu', KG, bevel=0); b.box(1.5, .09, .03, (0, .68, -.4), 'kayu', KG, bevel=0)
@one
def hidangan(b, N):
    for x, z in ((-.55, .28), (.55, .28), (-.55, -.28), (.55, -.28), (0, .3)): pinggan(b, x, 0, z, .13); b.ball(.075, (x, .025, z), 'solid', (.8, .78, .7), (1, .5, 1), 12); cawan(b, x + .19, 0, z, (.6, .1, .12))
    for i, (x, c) in enumerate(((-.3, (.32, .1, .02)), (-.02, (.55, .35, .05)), (.26, (.1, .25, .05)))): b.lathe([(0, 0), (.08, 0), (.13, .06), (.125, .065), (.09, .03), (0, .03)], (x, 0, -.02), 'y', col=(.75, .75, .72), n=20); [b.ball(.035, (x + math.cos(a) * .05, .045, -.02 + math.sin(a) * .05), 'solid', c, n=8) for a in (0, 1.3, 2.5, 3.8, 5)]
@one
def raya(b, N): # ketupat, lemang, rendang, kuih in jars
    for i in range(7): x, z = -.45 + (i % 3) * .14 + .07 * (i // 3 % 2), -.1 + (i // 3) * .13; b.box(.09, .09, .09, (x, .055, z), 'solid', ((.45, .5, .12), (.55, .55, .18))[i % 2], bevel=.018, rot=(.6, .5 * i, .6)); b.tube([(x, .1, z), (x + .05, .14, z + .05)], .004, col=(.5, .55, .2), n=4)
    for i in range(3): b.cyl(.035, .4, (.05, .035 + (i == 2) * .06, -.12 + (i % 2) * .08 + (i == 2) * .04), 'x', col=(.35, .4, .12), n=12)
    b.lathe([(0, 0), (.1, 0), (.15, .07), (.145, .075), (.1, .035), (0, .035)], (.1, 0, .18), 'y', col=(.75, .75, .72), n=20); [b.ball(.04, (.1 + math.cos(a) * .06, .055, .18 + math.sin(a) * .06), 'solid', (.2, .07, .02), n=8) for a in range(6)]
    for i, c in enumerate(((.6, .4, .12), (.5, .25, .05), (.7, .55, .3))): b.cyl(.06, .14, (.42, .07, -.15 + i * .15), 'y', col=c, n=16); b.cyl(.062, .025, (.42, .15, -.15 + i * .15), 'y', col=(.5, .04, .03), n=16)
@one
def yeesang(b, N): pinggan(b, 0, 0, 0, .3, (.6, .05, .04)); [b.ball(.06, (math.cos(a) * .16, .03, math.sin(a) * .16), 'solid', c, (1, .5, 1), 10) for a, c in zip([k * .785 for k in range(8)], ((.7, .3, .05), (.8, .8, .7), (.1, .4, .08), (.6, .1, .2), (.8, .6, .1), (.75, .4, .3), (.3, .5, .1), (.8, .75, .6)))]; b.ball(.07, (0, .04, 0), 'solid', (.75, .3, .2), (1, .4, 1), 10); [(b.ball(.05, (x, .05, z), 'solid', (.8, .32, .02), n=12)) for x, z in ((.45, .1), (.53, .02), (.46, -.06), (-.45, .05), (-.52, -.05))]; b.lathe([(0, 0), (.1, 0), (.12, .1), (0, .1)], (-.45, 0, .22), 'y', col=(.55, .03, .02), n=16)
@one
def manisan(b, N): # Indian sweets and murukku on brass trays
    for x in (-.35, 0, .35): b.lathe([(0, 0), (.15, 0), (.16, .02), (.14, .012), (0, .012)], (x, 0, 0), 'y', col=EMAS, n=20)
    [b.ball(.035, (-.35 + math.cos(a) * r_, .04 + .05 * (r_ < .03), math.sin(a) * r_), 'solid', (.75, .4, .03), n=10) for a, r_ in ((0, .08), (1.05, .08), (2.1, .08), (3.1, .08), (4.2, .08), (5.2, .08), (0, .01))]; [b.box(.06, .03, .06, (.29 + (i % 3) * .06, .03 + (i // 6) * .03, -.05 + (i // 3 % 2) * .08), 'solid', ((.75, .7, .6), (.65, .3, .35), (.35, .5, .2))[i % 3], bevel=.006) for i in range(9)]; [b.lathe([(.035, -.008), (.05, 0), (.035, .008), (.02, 0), (.035, -.008)], (math.cos(a) * .07, .025 + .015 * i, math.sin(a) * .07), 'y', col=(.6, .35, .08), n=14) for i, a in enumerate((0, 1.2, 2.4, 3.6, 4.8))]
@one
def kek(b, N): b.cyl(.2, .14, (0, .07, 0), 'y', col=(.85, .75, .7), n=28, bevel=.02); b.cyl(.13, .1, (0, .19, 0), 'y', col=(.8, .4, .45), n=28, bevel=.02); [b.cyl(.006, .07, (math.cos(a) * .08, .275, math.sin(a) * .08), 'y', col=(.2, .4, .7), n=6, bevel=0) for a in range(6)]; [b.ball(.011, (math.cos(a) * .08, .32, math.sin(a) * .08), 'lamp', n=6) for a in range(6)]
@one
def gerai(b, N):
    """bazaar stall under a canopy"""
    [b.tube([(x, 0, z), (x, 2.3, z)], .025, col=(.6, .6, .6), n=6) for x in (-1.45, 1.45) for z in (-1.2, 1.2)]; b.mesh([(-1.6, 2.3, -1.35), (1.6, 2.3, -1.35), (1.6, 2.3, 1.35), (-1.6, 2.3, 1.35), (0, 3.1, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)][:4], 'cat'); [b.box(3.2 if z else .03, .28, .03 if z else 2.7, (x, 2.2, z), 'cat', bevel=0) for x, z in ((0, 1.35), (0, -1.35), (1.6, 0), (-1.6, 0))]
    b.box(2.8, .8, .8, (0, .4, .6), 'kain', (.75, .72, .66), bevel=.01); b.box(2.9, .04, .9, (0, .82, .6), 'solid', STL, bevel=.01)
    for i in range(5):
        x = -1.1 + i * .55; b.box(.46, .08, .6, (x, .88, .6), 'solid', STL, bevel=.02); c = ((.62, .36, .06), (.35, .1, .03), (.75, .6, .2), (.5, .12, .05), (.2, .32, .08))[i]; [b.ball(.055, (x - .13 + (k % 3) * .13, .94, .42 + (k // 3) * .12), 'solid', c, (1, .7, 1), 8) for k in range(12)]
    b.box(1.0, .5, .5, (.7, .3, -.7), 'solid', (.5, .06, .04), bevel=.03); b.cyl(.28, .5, (-.7, .75, -.7), 'y', col=(.75, .3, .35), n=18, r2=.3); b.box(.7, .5, .5, (-.7, .25, -.7), 'solid', (.1, .2, .5), bevel=.03); papan(N, 0, 2.6, .5, (0, 2.0, 1.4)); b.tube([(-.8, 2.2, .6), (-.8, 2.0, .6)], .01, col=HITAM, n=4); b.ball(.05, (-.8, 1.97, .6), 'lamp', n=8); b.ball(.05, (.8, 1.97, .6), 'lamp', n=8)
@one
def khemah(b, N):
    """6 m event canopy, white peak"""
    [b.tube([(x, 0, z), (x, 2.7, z)], .04, col=(.7, .7, .7), n=8) for x in (-2.95, 2.95) for z in (-2.95, 2.95)]; V, F, n = [(0, 5.2, 0)], [], 24
    for r in range(1, 6):
        for k in range(n): a = k / n * math.tau + math.pi / 4; q = max(abs(math.cos(a)), abs(math.sin(a))); t = r / 5; e = t * 3.1 / q; V.append((math.cos(a) * e, 2.7 + 2.5 * (1 - t) ** 2.1, math.sin(a) * e))
    F += [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)]; F += [(1 + (r - 1) * n + k, 1 + (r - 1) * n + (k + 1) % n, 1 + r * n + (k + 1) % n, 1 + r * n + k) for r in range(1, 5) for k in range(n)]; b.mesh(V, F, 'kain', (.9, .9, .87), smooth=True); b.mesh([(x, y - .03, z) for x, y, z in V], [f[::-1] for f in F], 'kain', (.7, .7, .66), smooth=True); [b.box(6.2 if z else .03, .3, .03 if z else 6.2, (x, 2.58, z), 'kain', (.9, .9, .87), bevel=0) for x, z in ((0, 3.1), (0, -3.1), (3.1, 0), (-3.1, 0))]
@one
def khemah_askar(b, N):
    W, D = 5., 7.; b.mesh([(-W / 2, 1.5, D / 2), (0, 2.9, D / 2), (0, 2.9, -D / 2), (-W / 2, 1.5, -D / 2), (W / 2, 1.5, D / 2), (W / 2, 1.5, -D / 2), (-W / 2 - .1, 0, D / 2), (-W / 2 - .1, 0, -D / 2), (W / 2 + .1, 0, D / 2), (W / 2 + .1, 0, -D / 2)], [(0, 1, 2, 3), (1, 4, 5, 2), (6, 0, 3, 7), (4, 8, 9, 5)], 'kain', (.12, .15, .07)); b.mesh([(-W / 2, 0, -D / 2), (W / 2, 0, -D / 2), (W / 2, 1.5, -D / 2), (0, 2.9, -D / 2), (-W / 2, 1.5, -D / 2)], [(0, 1, 2, 3, 4)], 'kain', (.11, .14, .065)); [b.mesh([(s * W / 2, 0, D / 2), (s * 1.0, 0, D / 2 + .15), (s * .7, 2.45, D / 2), (s * W / 2, 1.5, D / 2)], [(0, 1, 2, 3)], 'kain', (.11, .14, .065)) for s in (-1, 1)]; [b.tube([(s * W / 2, 1.5, z), (s * (W / 2 + 1.2), 0, z)], .012, col=(.5, .45, .3), n=4) for s in (-1, 1) for z in (-3.4, 0, 3.4)]; b.cyl(.04, 2.9, (0, 1.45, 3.3), 'y', 'kayu', KG, n=8); [b.box(.75, .4, 1.9, (s * 1.6, .25, z), 'solid', (.12, .14, .08), bevel=.03) for s in (-1, 1) for z in (-2, .6)]
@one
def pelamin(b, N):
    """wedding dais: gold arch, fabric back, flowers, two seats"""
    b.box(5, .3, 2.4, (0, .15, 0), 'kain', (.82, .75, .66), bevel=.03); b.box(4.6, 3.0, .1, (0, 1.8, -1.0), 'kain', (.80, .62, .60), bevel=.02); [b.box(.16, 3.0, .05, (-2.2 + i * .4, 1.8, -.93), 'kain', (.88, .78, .74), bevel=.02) for i in range(12)]; pts = [(math.cos(a) * 1.7, 1.5 + math.sin(a) * 1.6, -.8) for a in [math.pi * k / 14 for k in range(15)]]; b.tube([(1.7, .3, -.8)] + pts + [(-1.7, .3, -.8)], .06, col=EMAS, n=8)
    import random; r = random.Random(4)
    for (x, y, z) in pts + [(s * 1.7, h, -.75) for s in (-1, 1) for h in (.5, .9, 1.3)]: [b.ball(.09 + r.random() * .07, (x + r.uniform(-.16, .16), y + r.uniform(-.14, .14), z + r.uniform(0, .16)), 'solid', r.choice(((.8, .35, .4), (.85, .8, .75), (.7, .15, .25), (.15, .3, .1))), n=8) for _ in range(5)]
    for s in (-1, 1): b.box(.75, .22, .65, (s * .45, .5, -.25), 'kain', (.8, .74, .62), bevel=.05); b.box(.75, 1.0, .12, (s * .45, 1.0, -.6), 'kain', (.8, .74, .62), bevel=.06); [b.tube([(s * .45 + a * .37, .3, -.55), (s * .45 + a * .37, 1.6, -.6)], .03, col=EMAS, n=8) for a in (-1, 1)]; b.lathe([(.1, 0), (.03, .1), (.03, .7), (.14, .8), (.05, .84)], (s * 2.2, .3, .6), 'y', col=EMAS, n=14); [b.ball(.1, (s * 2.2 + r.uniform(-.14, .14), 1.2 + r.uniform(-.04, .16), .6 + r.uniform(-.14, .14)), 'solid', r.choice(((.85, .8, .75), (.8, .35, .4), (.15, .3, .1))), n=8) for _ in range(9)]
@one
def tanglung(b, N): R_ = (.6, .03, .02); b.lathe([(.06, -.2), (.1, -.19), (.22, -.09), (.25, 0), (.22, .09), (.1, .19), (.06, .2)], (0, -.35, 0), 'y', col=R_, n=16); [b.cyl(.09, .04, (0, y, 0), 'y', col=EMAS, n=14) for y in (-.14, -.56)]; b.cyl(.008, .16, (0, -.07, 0), 'y', col=EMAS, n=5); [b.cyl(.005, .26, (math.cos(a) * .03, -.7, math.sin(a) * .03), 'y', col=(.65, .1, .03), n=4, bevel=0) for a in range(6)]
@one
def pelita(b, N): b.lathe([(0, 0), (.05, 0), (.09, .03), (.1, .05), (.085, .045), (0, .035)], (0, 0, 0), 'y', col=(.35, .13, .05), n=18); b.lathe([(0, 0), (.012, .015), (.014, .03), (.006, .055), (0, .075)], (.07, .045, 0), 'y', 'lamp', n=8)
@one
def pelita_buluh(b, N): [b.cyl(.03, 1.3, (s * .5, .65, 0), 'y', col=(.4, .38, .12), n=8) for s in (-1, 1)]; [b.cyl(.025, 1.5, (0, y, 0), 'x', col=(.45, .4, .14), n=8) for y in (.7, 1.25)]; [(b.cyl(.035, .1, (x, y + .07, 0), 'y', col=(.5, .06, .03), n=10), b.lathe([(0, 0), (.014, .02), (.006, .06), (0, .08)], (x, y + .12, 0), 'y', 'lamp', n=8)) for y in (.7, 1.25) for x in (-.4, 0, .4)]
@one
def krismas(b, N):
    [b.lathe([(.95 - i * .16, 0), (.5 - i * .08, .35), (.05, .75)], (0, .45 + i * .42, 0), 'y', col=(.03, .13 + .02 * (i % 2), .05), n=14, smooth=False) for i in range(5)]; b.cyl(.1, .5, (0, .25, 0), 'y', 'kayu', KG, n=10); b.ball(.12, (0, 2.95, 0), 'lamp', n=6); k = 0
    for i in range(5):
        for j in range(8 - i): a = j / (8 - i) * math.tau + i; r_ = (.95 - i * .16) * .88; b.ball(.06, (math.cos(a) * r_, .5 + i * .42, math.sin(a) * r_), 'solid' if k % 3 else 'lamp', ((.6, .03, .03), EMAS, (.1, .2, .6))[k % 3], n=8); k += 1
    for x, z, c in ((.7, .6, (.6, .05, .05)), (-.6, .75, (.05, .3, .15)), (.1, .95, (.1, .15, .5))): b.box(.36, .28, .3, (x, .14, z), 'solid', c, bevel=.01); b.box(.38, .29, .05, (x, .145, z), 'solid', EMAS, bevel=0)
def singa():
    """lion dance: the head and a cloth body for the second dancer"""
    h = Node('kepala', (0, 1.55, .5)); N = [h]; R_, Y_ = (.65, .06, .03), (.8, .5, .04); h.ball(.42, (0, 1.6, .55), 'solid', R_, (1, .85, 1), 20); h.box(.62, .12, .4, (0, 1.42, .88), 'solid', Y_, bevel=.05); h.ball(.13, (0, 1.62, 1.0), 'solid', Y_, n=12); h.lathe([(.1, 0), (.06, .2), (0, .34)], (0, 1.93, .62), 'y', col=Y_, n=10); [h.box(.5, .05, .03, (0, 1.79 - k * .05, .96 - k * .01), 'solid', (.85, .82, .75), bevel=.01) for k in range(2)]
    for s in (-1, 1): h.ball(.13, (s * .2, 1.76, .88), 'solid', (.85, .85, .8), n=14); h.ball(.065, (s * .21, 1.77, .99), 'solid', HITAM, n=10); h.box(.2, .05, .06, (s * .2, 1.9, .92), 'kain', (.85, .8, .7), bevel=.02, rot=(0, 0, s * .3)); h.box(.2, .28, .05, (s * .47, 1.75, .5), 'solid', Y_, bevel=.03, rot=(0, s * .5, -s * .4))
    for k in range(18): a = -.4 + k / 17 * (math.pi + .8); h.ball(.07, (math.cos(a) * .44, 1.6 + math.sin(a) * .38, .3), 'kain', (.88, .85, .78), n=6)
    m = Node('mulut', (0, 1.38, .6)); m.box(.56, .08, .4, (0, 1.32, .84), 'solid', Y_, bevel=.04); m.box(.3, .02, .3, (0, 1.37, .86), 'solid', (.6, .08, .1), bevel=0); m.box(.5, .2, .03, (0, 1.2, 1.0), 'kain', (.88, .85, .78), bevel=.02); m.parent = 'kepala'; N.append(m); t = Node('badan_kain', (0, 1.3, .3)); V, F = [], []
    for i in range(9):
        for j in range(9): a = math.pi * j / 8; w = .42 + .06 * math.sin(i * 1.6); V.append((math.cos(a) * w, .95 + math.sin(a) * (.5 - .04 * i * .5), .35 - i * .24))
    for i in range(8):
        for j in range(8): q = i * 9 + j; F.append((q, q + 1, q + 10, q + 9))
    t.mesh(V, F, 'kain', (.62, .06, .03), smooth=True); t.mesh([(x * .98, y - .02, z) for x, y, z in V], [f[::-1] for f in F], 'kain', (.4, .05, .03), smooth=True)
    for i in range(0, 9, 2): t.tube([V[i * 9 + j] for j in range(9)], .045, 'kain', (.85, .6, .1) if i % 4 else (.88, .85, .78), 6)
    t.ball(.14, (0, 1.3, -1.7), 'kain', (.85, .6, .1), (.7, .7, 1.6), 10); N.append(t); return N
@one
def gong(b, N): [b.box(.08, 1.5, .08, (s * .75, .75, 0), 'kayu', (.7, .3, .2), bevel=.01) for s in (-1, 1)]; b.box(1.8, .09, .1, (0, 1.5, 0), 'kayu', (.7, .3, .2), bevel=.02); [b.box(.1, .06, .6, (s * .75, .03, 0), 'kayu', (.7, .3, .2), bevel=.01) for s in (-1, 1)]; [(b.lathe([(r_, 0), (r_ * .97, .1), (r_ * .35, .13), (r_ * .25, .2), (0, .21)], (x, y, -.05), 'z', col=(.45, .28, .07), n=28), b.tube([(x - r_ * .5, y + r_ * .8, 0), (x - r_ * .4, 1.48, 0)], .008, col=HITAM, n=4), b.tube([(x + r_ * .5, y + r_ * .8, 0), (x + r_ * .4, 1.48, 0)], .008, col=HITAM, n=4)) for x, y, r_ in ((-.32, .95, .3), (.4, 1.05, .22))]
@one
def kompang(b, N): b.lathe([(.15, 0), (.17, .07), (.155, .075), (.14, .005)], (0, 0, 0), 'z', 'kayu', (.8, .5, .3), n=24); b.cyl(.158, .008, (0, 0, .078), 'z', col=(.75, .68, .52), n=24, bevel=0)
@one
def dram(b, N): b.lathe([(.36, 0), (.43, .15), (.45, .35), (.43, .55), (.36, .7)], (0, .5, 0), 'y', col=(.55, .04, .03), n=28); [b.cyl(.375, .03, (0, y, 0), 'y', col=(.78, .72, .58), n=28) for y in (.5, 1.2)]; [b.ball(.02, (math.cos(a) * .385, y, math.sin(a) * .385), 'solid', EMAS, n=6) for a in [k * .393 for k in range(16)] for y in (.56, 1.14)]; [b.box(.06, .55, .06, (math.cos(a) * .32, .27, math.sin(a) * .32), 'kayu', (.8, .3, .2), bevel=.01, rot=(.2 * math.sin(a), 0, -.2 * math.cos(a))) for a in (.6, 2.2, 3.8, 5.4)]
@one
def katil(b, N): b.box(1.5, .3, 2.0, (0, .25, 0), 'kayu', KY, bevel=.02); b.box(1.45, .2, 1.95, (0, .48, 0), 'kain', (.8, .78, .74), bevel=.06); b.box(1.5, .12, 1.3, (0, .56, .32), 'kain', (.12, .25, .4), bevel=.05); b.box(1.5, .9, .07, (0, .55, -1.0), 'kayu', KG, bevel=.02); [b.box(.55, .13, .36, (s * .35, .63, -.72), 'kain', (.85, .84, .8), bevel=.06) for s in (-1, 1)]
@one
def katil_askar(b, N): [b.tube([(x, 0, z), (x, .95 if z < 0 else .75, z)], .025, col=(.15, .18, .1), n=8) for x in (-.42, .42) for z in (-.98, .98)]; [b.tube([(-.42, y, z), (.42, y, z)], .02, col=(.15, .18, .1), n=6) for y, z in ((.92, -.98), (.72, .98), (.42, -.98), (.42, .98))]; b.box(.84, .05, 1.96, (0, .4, 0), 'solid', (.15, .18, .1), bevel=0); b.box(.82, .14, 1.9, (0, .49, 0), 'kain', (.75, .74, .7), bevel=.04); b.box(.84, .04, 1.3, (0, .57, .3), 'kain', (.13, .17, .08), bevel=.015); b.box(.5, .1, .3, (0, .62, -.75), 'kain', (.8, .8, .76), bevel=.04)
@one
def katil_hospital(b, N): b.box(.9, .1, 2.0, (0, .6, 0), 'solid', (.7, .72, .72), bevel=.02); b.box(.86, .14, 1.4, (0, .72, .28), 'kain', (.82, .86, .86), bevel=.04); b.box(.86, .14, .75, (0, .88, -.68), 'kain', (.82, .86, .86), bevel=.04, rot=(-.5, 0, 0)); b.box(.55, .12, .32, (0, 1.05, -.86), 'kain', (.88, .88, .86), bevel=.05, rot=(-.5, 0, 0)); [(b.tube([(x, .6, z), (x, .1, z)], .025, col=STL, n=8), b.cyl(.06, .04, (x, .06, z), 'x', col=HITAM, n=12)) for x in (-.4, .4) for z in (-.85, .85)]; [b.tube([(s * .48, .95, -.3), (s * .48, .95, .6)], .015, col=STL, n=6) for s in (-1, 1)]; b.tube([(.75, 0, -.9), (.75, 1.9, -.9), (.9, 1.9, -.9)], .015, col=STL, n=6); b.box(.12, .2, .05, (.9, 1.75, -.9), 'solid', (.7, .8, .85), bevel=.02)
@one
def katil_bayi(b, N): b.box(.7, .08, 1.2, (0, .45, 0), 'kain', (.85, .8, .72), bevel=.03); [b.box(.05, 1.0, .05, (x, .5, z), 'kayu', (1.4, 1.2, .9), bevel=.01) for x in (-.35, .35) for z in (-.6, .6)]; [b.box(.02, .55, .02, (s * .35, .72, -.55 + k * .1), 'kayu', (1.4, 1.2, .9), bevel=0) for s in (-1, 1) for k in range(12)]; [b.box(.03, .04, 1.2, (s * .35, .99, 0), 'kayu', (1.4, 1.2, .9), bevel=.005) for s in (-1, 1)]; b.ball(.1, (0, .58, -.35), 'kain', (.55, .32, .2), n=12); b.box(.34, .14, .55, (0, .54, .05), 'kain', (.5, .7, .8), bevel=.06)
@one
def sofa(b, N): C = (.22, .26, .24); b.box(2.0, .28, .85, (0, .28, 0), 'kain', C, bevel=.05); b.box(2.0, .5, .22, (0, .62, -.34), 'kain', C, bevel=.08); [b.box(.2, .42, .85, (s * .92, .42, 0), 'kain', C, bevel=.07) for s in (-1, 1)]; [b.box(.78, .16, .62, (s * .4, .47, .08), 'kain', (.28, .33, .3), bevel=.06) for s in (-1, 1)]; [b.box(.36, .34, .12, (s * .6, .7, -.16), 'kain', (.65, .4, .1), bevel=.06, rot=(-.25, 0, .1 * s)) for s in (-1, 1)]
@one
def tv(b, N): b.box(1.6, .42, .4, (0, .21, 0), 'kayu', KG, bevel=.01); b.box(1.25, .72, .05, (0, .86, 0), 'solid', HITAM, bevel=.012); papan(N, 0, 1.2, .67, (0, .86, .03)); b.box(.4, .03, .22, (0, .44, 0), 'solid', HITAM, bevel=.01)
@one
def dapur(b, N): b.box(3.0, .86, .6, (0, .43, 0), 'dinding', (.75, .72, .62), bevel=.01); b.box(3.05, .05, .64, (0, .88, 0), 'jubin', (.35, .35, .36), bevel=.01); [b.box(.55, .7, .02, (-1.2 + i * .6, .42, .31), 'kayu', (1.2, 1.1, .9), bevel=.01) for i in range(5)]; b.box(.65, .03, .42, (.7, .92, 0), 'solid', (.05, .05, .05), bevel=.01); [b.cyl(.09, .02, (.55 + i * .3, .945, 0), 'y', col=(.25, .25, .25), n=16) for i in range(2)]; b.lathe([(0, 0), (.13, 0), (.19, .07), (.18, .075), (.12, .015), (0, .015)], (.55, .955, 0), 'y', col=(.08, .08, .08), n=20); b.cyl(.012, .22, (.55, 1.0, .28), 'z', col=(.2, .1, .05), n=6); b.cyl(.12, .16, (.85, 1.03, 0), 'y', col=STL, n=20); b.box(.6, .02, .4, (-.6, .91, 0), 'solid', STL, bevel=.005); b.tube([(-.6, .9, -.2), (-.6, 1.15, -.2), (-.6, 1.15, -.02)], .012, col=STL, n=6); b.box(3.0, .6, .34, (0, 1.85, -.13), 'kayu', (1.2, 1.1, .9), bevel=.01); b.cyl(.1, .22, (-1.2, 1.02, 0), 'y', col=(.7, .7, .68), n=16)
@one
def peti_ais(b, N): b.box(.68, 1.75, .66, (0, .88, 0), 'solid', (.55, .57, .58), bevel=.03); b.box(.69, .012, .03, (0, 1.2, .325), 'solid', HITAM, bevel=0); [b.box(.03, .3, .04, (.27, y, .35), 'solid', (.35, .36, .37), bevel=.01) for y in (.95, 1.42)]
@one
def almari(b, N): b.box(1.5, 2.0, .58, (0, 1.0, 0), 'kayu', KY, bevel=.015); [b.box(.7, 1.85, .02, (s * .36, 1.02, .3), 'kayu', (1.05, .9, .7), bevel=.008) for s in (-1, 1)]; [b.cyl(.012, .14, (s * .05, 1.05, .33), 'y', col=BRASS, n=8) for s in (-1, 1)]
@one
def bilik_air(b, N): b.box(.9, .1, .9, (0, .05, 0), 'jubin', bevel=.02); b.tube([(.4, 1.0, -.42), (.4, 2.1, -.42), (.4, 2.1, -.2)], .014, col=STL, n=6); b.cyl(.09, .03, (.4, 2.08, -.2), 'y', col=STL, n=16, rot=(.3, 0, 0)); b.lathe([(.18, 0), (.2, .3), (.24, .4), (.22, .42), (.17, .38), (0, .36)], (1.2, 0, -.1), 'y', col=PUTIH, n=20); b.box(.42, .36, .18, (1.2, .6, -.36), 'solid', PUTIH, bevel=.03); b.box(.55, .14, .42, (-.95, .85, -.25), 'solid', PUTIH, bevel=.05); b.cyl(.05, .8, (-.95, .4, -.3), 'y', col=PUTIH, n=12); b.box(.6, .8, .02, (-.95, 1.6, -.44), 'glass', bevel=.01)
@one
def meja_pejabat(b, N): b.box(1.5, .04, .75, (0, .74, 0), 'kayu', KY, bevel=.01); [b.box(.04, .72, .7, (s * .72, .36, 0), 'kayu', KG, bevel=0) for s in (-1, 1)]; b.box(.4, .5, .6, (.48, .45, 0), 'kayu', KG, bevel=.01); b.box(.52, .33, .03, (-.1, 1.05, -.2), 'solid', HITAM, bevel=.01); b.box(.05, .15, .05, (-.1, .83, -.2), 'solid', HITAM, bevel=0); b.box(.44, .02, .15, (-.1, .77, .08), 'solid', (.1, .1, .1), bevel=.005); [b.box(.24, .015 + .01 * i, .32, (.4, .77 + .015 * i, .1), 'solid', c, bevel=0, rot=(0, .1 * i, 0)) for i, c in enumerate(((.8, .8, .75), (.5, .4, .2), (.8, .8, .75)))]; cawan(b, -.5, .76, .1)
@one
def rak(b, N): [b.box(.04, 1.9, .4, (s * .9, .95, 0), 'solid', (.3, .32, .33), bevel=0) for s in (-1, 1)]; cs = ((.6, .1, .05), (.1, .3, .15), (.7, .5, .1), (.1, .2, .5), (.75, .72, .65), (.5, .25, .1)); [(b.box(1.8, .03, .4, (0, .25 + i * .42, 0), 'solid', (.4, .42, .43), bevel=0), [b.box(.16, .24 + .04 * ((i + j) % 3), .22, (-.8 + j * .2, .4 + i * .42, 0), 'solid', cs[(i * 2 + j) % 6], bevel=.01) for j in range(9)]) for i in range(4)]
@one
def kotak(b, N): b.box(.62, .44, .46, (0, .22, 0), 'solid', (.38, .25, .12), bevel=.01); b.box(.08, .445, .462, (0, .222, 0), 'solid', (.55, .42, .25), bevel=0); papan(N, 0, .3, .2, (.16, .24, .235))
@one
def guni(b, N): b.box(.6, .22, .4, (0, .11, 0), 'kain', (.62, .54, .38), bevel=.09); b.box(.1, .1, .28, (.3, .12, 0), 'kain', (.55, .47, .32), bevel=.03)
@one
def guni_pasir(b, N): b.box(.5, .17, .3, (0, .085, 0), 'kain', (.36, .30, .18), bevel=.07)
@one
def pengusung(b, N): [b.tube([(s * .27, .14, -1.1), (s * .27, .14, 1.1)], .02, col=(.45, .45, .42), n=8) for s in (-1, 1)]; b.box(.54, .025, 1.8, (0, .14, 0), 'kain', (.5, .18, .05), bevel=.008); [b.box(.5, .06, .03, (0, .06, z), 'solid', HITAM, bevel=.01) for z in (-.7, .7)]
@one
def kon(b, N): b.box(.38, .04, .38, (0, .02, 0), 'solid', HITAM, bevel=.01); b.lathe([(.14, 0), (.1, .22), (.1, .221), (.07, .42), (.03, .68), (0, .69)], (0, .04, 0), 'y', col=(.8, .2, .02), n=16); b.lathe([(.103, .24), (.075, .4)], (0, .04, 0), 'y', col=(.85, .85, .8), n=16)
@one
def lampu_isyarat(b, N):
    b.cyl(.07, 5.4, (0, 2.7, 0), 'y', col=(.6, .55, .05), n=10); b.tube([(0, 5.3, 0), (-2.6, 5.5, 0)], .05, col=(.6, .55, .05), n=8)
    for k, (x, y) in enumerate(((-2.6, 5.0), (0, 3.0))):
        b.box(.34, .95, .22, (x, y, .1), 'solid', HITAM, bevel=.03); b.box(.55, 1.15, .02, (x, y, 0), 'solid', HITAM, bevel=.02)
        for i, (nm, c) in enumerate((('merah', RED), ('kuning', (.8, .5, .03)), ('hijau', (.03, .5, .15)))): nd = Node(f'{nm}_{k}', (x, y + .3 - i * .3, .22), 'badan'); nd.cyl(.105, .03, (x, y + .3 - i * .3, .22), 'z', col=c, n=18); N.append(nd)
@one
def tiang_letrik(b, N): b.cyl(.14, 9, (0, 4.5, 0), 'y', 'simen', (1, .98, .92), n=12, r2=.1); [b.box(1.8, .1, .1, (0, y, 0), 'solid', (.3, .3, .28), bevel=0) for y in (8.6, 7.9)]; [b.cyl(.05, .16, (x, y + .13, 0), 'y', col=(.5, .2, .1), n=8) for x in (-.8, 0, .8) for y in (8.6, 7.9)]; b.box(.5, .7, .3, (.3, 5.6, 0), 'solid', (.45, .47, .46), bevel=.03)
@one
def lampu_jalan(b, N): b.cyl(.09, 7.5, (0, 3.75, 0), 'y', col=(.5, .51, .5), n=10, r2=.055); b.tube([(0, 7.4, 0), (.6, 7.8, 0), (1.7, 7.95, 0)], .04, col=(.5, .51, .5), n=8); b.box(.7, .1, .24, (1.9, 7.95, 0), 'solid', (.4, .41, .4), bevel=.03); b.box(.5, .02, .18, (1.92, 7.89, 0), 'lamp', bevel=0); b.box(.34, .3, .34, (0, .15, 0), 'simen', bevel=.02)
@one
def hentian(b, N): [b.tube([(x, 0, -.6), (x, 2.5, -.6)], .05, col=(.1, .25, .45), n=8) for x in (-1.8, 1.8)]; b.box(4.2, .1, 1.8, (0, 2.55, 0), 'solid', (.1, .25, .45), bevel=.03); b.box(3.4, 1.4, .04, (0, 1.4, -.62), 'glass', bevel=0); b.box(3.2, .06, .4, (0, .48, -.3), 'solid', STL, bevel=.02); [b.box(.06, .48, .3, (x, .24, -.3), 'solid', STL, bevel=0) for x in (-1.3, 1.3)]; papan(N, 0, 2.4, .34, (0, 2.75, .92)); b.box(2.5, .4, .05, (0, 2.75, .88), 'solid', (.05, .1, .2), bevel=0)
@one
def bangku(b, N): [b.box(1.6, .04, .11, (0, .45, -.14 + i * .13), 'kayu', KY, bevel=.008) for i in range(3)]; [b.box(1.6, .1, .035, (0, .65 + i * .14, -.24 - i * .03), 'kayu', KY, bevel=.008) for i in range(2)]; [b.box(.08, .44, .42, (s * .65, .22, 0), 'simen', bevel=.02) for s in (-1, 1)]
@one
def api(b, N): [b.cyl(.05, .8, (0, .08 + .03 * i, 0), 'x', 'kayu', (.4, .3, .2), n=8, rot=(0, i * 1.05, .12)) for i in range(3)]; [b.ball(.09, (math.cos(a) * .45, .05, math.sin(a) * .45), 'simen', (.7, .7, .7), (1, .7, 1), 7) for a in [k * .7 for k in range(9)]]; b.tube([(-.6, 0, 0), (-.6, .8, 0), (.6, .8, 0), (.6, 0, 0)], .018, col=(.2, .2, .2), n=6); b.lathe([(0, 0), (.14, .02), (.17, .12), (.16, .24)], (0, .42, 0), 'y', col=(.06, .06, .06), n=18)
@one
def periuk(b, N): b.lathe([(0, 0), (.3, 0), (.36, .1), (.37, .42), (.4, .43), (.355, .42), (.34, .1), (0, .05)], (0, .35, 0), 'y', col=STL, n=28); b.cyl(.34, .02, (0, .68, 0), 'y', col=(.45, .2, .05), n=24, bevel=0); b.lathe([(.3, 0), (.26, .3), (.24, .34)], (0, 0, 0), 'y', col=(.08, .08, .08), n=16); b.tube([(.1, .6, 0), (.35, 1.25, .1)], .018, 'kayu', KY, 6)
@one
def bakul(b, N): b.lathe([(0, 0), (.2, 0), (.27, .2), (.26, .2), (.19, .02), (0, .02)], (0, 0, 0), 'y', col=(.5, .34, .14), n=18); [b.ball(.06, (math.cos(a) * r_, .15 + .04 * (r_ < .05), math.sin(a) * r_), 'solid', c, n=8) for a, r_, c in ((0, .14, (.6, .1, .05)), (1, .14, (.7, .5, .08)), (2.1, .15, (.15, .35, .08)), (3.2, .14, (.6, .1, .05)), (4.2, .14, (.75, .4, .05)), (5.3, .15, (.2, .4, .1)), (0, .01, (.7, .55, .1)))]
@one
def beg(b, N): b.box(.62, .34, .32, (0, .19, 0), 'kain', (.1, .13, .06), bevel=.08); b.tube([(-.16, .34, .1), (-.12, .48, .05), (.12, .48, .05), (.16, .34, .1)], .014, col=HITAM, n=6)
@one
def karung_tinju(b, N): b.cyl(.2, 1.1, (0, 1.35, 0), 'y', col=(.4, .04, .03), n=22, bevel=.04); b.tube([(0, 1.9, 0), (0, 2.6, 0)], .012, col=STL, n=6); b.tube([(-.9, 0, 0), (-.9, 2.6, 0), (.9, 2.6, 0), (.9, 0, 0)], .05, col=(.2, .2, .2), n=8)
@one
def kawad_kerusi(b, N): [kerusi_(b, x, z, 0, (.75, .74, .7)) for x in (-1.1, -.55, 0, .55, 1.1) for z in (0, .9)]
@one
def sejadah(b, N): b.box(.7, .008, 1.15, (0, .004, 0), 'kain', (.25, .05, .06), bevel=0); b.box(.56, .009, 1.0, (0, .005, 0), 'kain', (.08, .22, .16), bevel=0); b.box(.4, .01, .6, (0, .006, -.1), 'kain', (.5, .36, .12), bevel=0)
@one
def bendera(b, N): b.cyl(.03, 3.2, (0, 1.6, 0), 'y', col=(.75, .75, .75), n=8); papan(N, 0, 1.3, .65, (.68, 2.8, 0)); n = Node('papan_1', (.68, 2.8, -.005), 'badan'); n.mesh([(-.65, -.325, 0), (.65, -.325, 0), (.65, .325, 0), (-.65, .325, 0)], [(3, 2, 1, 0)], 'papan', pos=(.68, 2.8, -.005)); N.append(n)
@one
def simulator(b, N): b.box(1.5, .3, 2.2, (0, .15, 0), 'solid', (.2, .22, .2), bevel=.04); b.box(.6, .16, .6, (0, .55, -.4), 'solid', HITAM, bevel=.05); b.box(.6, .8, .14, (0, .95, -.72), 'solid', HITAM, bevel=.05); b.box(1.4, .5, .4, (0, .75, .75), 'solid', (.2, .22, .2), bevel=.05); b.lathe([(.2, -.015), (.215, 0), (.2, .015), (.185, 0), (.2, -.015)], (0, 1.05, .4), 'z', col=HITAM, n=24, rot=(-.4, 0, 0)); b.box(1.7, .95, .06, (0, 1.6, 1.0), 'solid', HITAM, bevel=.02); papan(N, 0, 1.6, .86, (0, 1.6, .96), (0, math.pi, 0))
@one
def enjin(b, N): b.box(.9, .7, 1.2, (0, .95, 0), 'solid', (.2, .24, .22), bevel=.05); [b.cyl(.09, .3, (s * .3, 1.4, -.4 + i * .27), 'y', col=(.3, .3, .3), n=14) for s in (-1, 1) for i in range(4)]; b.cyl(.28, .08, (0, .95, .66), 'z', col=(.12, .12, .12), n=24); b.tube([(-.5, .9, -.5), (-.65, .7, 0), (-.5, .5, .5)], .05, col=(.35, .16, .06), n=8); [b.box(.08, .6, .08, (x, .3, z), 'solid', (.6, .4, .02), bevel=.01) for x in (-.5, .5) for z in (-.55, .55)]; b.box(1.1, .06, 1.2, (0, .57, 0), 'solid', (.6, .4, .02), bevel=.01)
@one
def radio(b, N): b.box(.42, .34, .3, (0, .17, 0), 'solid', (.13, .16, .08), bevel=.02); [b.cyl(.025, .03, (-.13 + i * .09, .24, .16), 'z', col=HITAM, n=12) for i in range(3)]; b.box(.16, .07, .01, (.1, .26, .152), 'lamp', bevel=0); b.box(.2, .1, .01, (-.06, .1, .152), 'solid', (.05, .05, .05), bevel=0); b.cyl(.006, 1.1, (.17, .85, -.1), 'y', col=HITAM, n=5, bevel=0); b.tube([(.21, .1, .1), (.32, .02, .15), (.38, .03, .3)], .01, col=HITAM, n=5); b.box(.05, .05, .2, (.4, .04, .38), 'solid', HITAM, bevel=.015)
@one
def jambatan(b, N): [b.box(.3, .5, 9, (s * 1.5, .6, 0), 'solid', (.13, .16, .09), bevel=.02) for s in (-1, 1)]; [b.box(3.2, .08, .7, (0, .88, -4 + i * .8), 'kayu', (.8, .7, .5), bevel=.01) for i in range(11)]; [b.tube([(s * 1.55, .85, -4.3 + i * 2.15), (s * 1.55, 1.8, -4.3 + i * 2.15)], .035, col=(.13, .16, .09), n=6) for s in (-1, 1) for i in range(5)]; [b.tube([(s * 1.55, 1.8, -4.3), (s * 1.55, 1.8, 4.3)], .03, col=(.13, .16, .09), n=6) for s in (-1, 1)]
@one
def tugu(b, N): b.box(6, .5, 6, (0, .25, 0), 'jubin', (.6, .55, .5), bevel=.03); b.box(3.6, 1.6, 3.6, (0, 1.2, 0), 'jubin', (.35, .33, .32), bevel=.04); b.box(1.4, 9, 1.4, (0, 6.2, 0), 'dinding', (.85, .83, .76), bevel=.06, taper=(.6, .6)); b.lathe([(.5, 0), (.7, .3), (.3, .7), (0, 1.1)], (0, 10.7, 0), 'y', col=EMAS, n=16); papan(N, 0, 2.6, .9, (0, 1.3, 1.82))
@one
def tingkap_m(b, N): tingkap(b, 0, 0, 0, 1.5, 1.25)
@one
def pintu_m(b, N): pintu(b, 0, 0, 1.0, 2.15)
def _all(): return {k: v for k, v in globals().items() if callable(v) and getattr(v, '__name__', '') == k and k in WANT}
WANT = 'meja_mamak kerusi kerusi_kayu meja_makan hidangan raya yeesang manisan kek gerai khemah khemah_askar pelamin tanglung pelita pelita_buluh krismas singa gong kompang dram katil katil_askar katil_hospital katil_bayi sofa tv dapur peti_ais almari bilik_air meja_pejabat rak kotak guni guni_pasir pengusung kon lampu_isyarat tiang_letrik lampu_jalan hentian bangku api periuk bakul beg karung_tinju kawad_kerusi sejadah bendera simulator enjin radio jambatan tugu tingkap_m pintu_m'.split()
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); A = {k: globals()[k] for k in WANT}
    if sys.argv[2:] == ['--list']: print(' '.join(WANT)); sys.exit()
    for name in sys.argv[2:] or A:
        reset(); big = name in ('khemah', 'khemah_askar', 'gerai', 'jambatan', 'tugu', 'lampu_isyarat', 'tiang_letrik', 'lampu_jalan'); small = name in ('hidangan', 'raya', 'yeesang', 'manisan', 'kek', 'pelita', 'kompang', 'tanglung')
        finish(name, A[name](), out, split=2.5 if big else 0, dist=1.0 if big else .06 if small else .35, strength=.7, samples=16, ground=name not in ('tanglung', 'kompang', 'tingkap_m'))
