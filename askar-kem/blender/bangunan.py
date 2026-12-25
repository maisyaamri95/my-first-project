"""Malaysian buildings. Front faces +z, floor at y = 0, origin at the middle of the plan.  python bangunan.py <raw dir> [name ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
CREAM, PUTIH, KUNING, HIJAU, BIRU, MERAH, KELABU, PEACH = (.80, .72, .52), (.86, .85, .80), (.82, .60, .22), (.24, .42, .28), (.30, .46, .62), (.42, .07, .05), (.42, .42, .41), (.84, .55, .38)
HITAM, EMAS, PERANG, TILE = (.03, .03, .03), (.62, .40, .08), (.16, .08, .04), (.95, .93, .88)
def papan(N, i, w, h, pos, rot=(0, 0, 0), parent='badan'):
    n = Node(f'papan_{i}', pos, parent); n.mesh([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], 'papan', pos=pos, rot=rot); N.append(n)
def tingkap(b, x, y, z, w=1.4, h=1.2, ry=0, fr=(.75, .75, .72), naco=True, jeriji=False):
    """window: frame, sill, glass and louvre blades. ry turns it to the other walls"""
    c, s = math.cos(ry), math.sin(ry); P = lambda a, u, d: (x + a * c + d * s, y + u, z - a * s + d * c); R = (0, ry, 0)
    b.box(w, h, .03, P(0, 0, .015), 'glass', bevel=0, rot=R)
    for a in (-w / 2, 0, w / 2): b.box(.06, h, .09, P(a, 0, .045), 'solid', fr, bevel=0, rot=R)
    for u in (-h / 2, h / 2): b.box(w + .06, .06, .09, P(0, u, .045), 'solid', fr, bevel=0, rot=R)
    b.box(w + .3, .07, .2, P(0, -h / 2 - .06, .1), 'simen', (1, 1, 1), bevel=.01, rot=R)
    if naco:
        for k in range(int(h / .17)): b.box(w - .1, .012, .1, P(0, -h / 2 + .12 + k * .17, .06), 'solid', (.32, .40, .40), bevel=0, rot=(.0, ry, 0))
    if jeriji:
        for k in range(1, int(w / .16)): b.box(.016, h, .016, P(-w / 2 + k * .16, 0, .11), 'solid', HITAM, bevel=0, rot=R)
def pintu(b, x, z, w=.95, h=2.1, ry=0, col=(.22, .11, .05), y=0):
    c, s = math.cos(ry), math.sin(ry); P = lambda a, u, d: (x + a * c + d * s, y + u, z - a * s + d * c); R = (0, ry, 0)
    b.box(w, h, .06, P(0, h / 2, .03), 'kayu', tuple(q * 3 for q in col), bevel=.006, rot=R)
    for a in (-w / 2 - .04, w / 2 + .04): b.box(.08, h + .08, .1, P(a, h / 2 + .04, .04), 'solid', (.6, .6, .56), bevel=0, rot=R)
    b.box(w + .16, .08, .1, P(0, h + .04, .04), 'solid', (.6, .6, .56), bevel=0, rot=R); b.ball(.035, P(w * .38, 1.0, .09), 'solid', BRASS, n=8)
def pelana(b, w, d, y, h, mat='genting', col=(1, 1, 1), over=.6, along='x', pos=(0, 0), gable=('dinding', CREAM)):
    """gable roof; ridge along x or z"""
    W, D = (w, d) if along == 'x' else (d, w); a, e = W / 2 + over, D / 2 + over; dy = h * over / (D / 2); T = .1
    V = [(-a, y - dy, e), (a, y - dy, e), (a, y + h, 0), (-a, y + h, 0), (-a, y - dy, -e), (a, y - dy, -e)]; r = (0, 0 if along == 'x' else math.pi / 2, 0); P = (pos[0], 0, pos[1])
    b.mesh([*V, *[(x, q - T, z) for x, q, z in V]], [(0, 1, 2, 3), (3, 2, 5, 4), (7, 6, 9, 8), (8, 9, 10, 11), (0, 6, 7, 1), (4, 5, 11, 10), (0, 3, 9, 6), (3, 4, 10, 9), (1, 7, 8, 2), (2, 8, 11, 5)], mat, col, P, r)
    b.box(2 * a, .12, .3, (P[0], y + h + .02, P[2]), mat, col, bevel=.03, rot=r)
    if gable:
        for s in (-1, 1): b.mesh([(s * (W / 2 - .1), y - .05, D / 2), (s * (W / 2 - .1), y - .05, -D / 2), (s * (W / 2 - .1), y + h - .1, 0)], [(0, 1, 2)], gable[0], gable[1], P, r)
def limas(b, w, d, y, h, mat='genting', col=(1, 1, 1), over=.7, pos=(0, 0), ridge=None):
    """hip roof with fascia and gutter"""
    a, e = w / 2 + over, d / 2 + over; r = max(0, (w - d) / 2) if ridge is None else ridge; q = max(0, (d - w) / 2) if ridge is None else 0; P = (pos[0], 0, pos[1])
    b.mesh([(-a, y, e), (a, y, e), (a, y, -e), (-a, y, -e), (-r, y + h, q), (r, y + h, q), (r, y + h, -q), (-r, y + h, -q)], [(0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (3, 0, 4, 7)] + ([(4, 5, 6, 7)] if r and q else []), mat, col, P)
    b.mesh([(-a, y, e), (a, y, e), (a, y, -e), (-a, y, -e)], [(3, 2, 1, 0)], 'dinding', PUTIH, P)
    for s in (-1, 1): b.box(2 * a, .2, .06, (P[0], y - .06, P[2] + s * e), 'solid', (.7, .7, .66), bevel=0); b.box(.06, .2, 2 * e, (P[0] + s * a, y - .06, P[2]), 'solid', (.7, .7, .66), bevel=0)
def aircond(b, x, y, z, ry=0): b.box(.8, .56, .3, (x, y, z), 'solid', (.7, .7, .67), bevel=.02, rot=(0, ry, 0)); b.cyl(.2, .02, (x + .16 * math.sin(ry), y, z + .16 * math.cos(ry)), 'z', col=(.12, .12, .12), n=16, rot=(0, ry, 0))
def longkang(b, w, z, x=0): b.box(w, .03, .5, (x, .015, z), 'simen', (.5, .5, .5), bevel=0); [b.box(.03, .02, .4, (x - w / 2 + .1 + k * .3, .04, z), 'solid', DARK, bevel=0) for k in range(int(w / .3))]

def kedai():
    """three two-storey shoplots with a five-foot way"""
    b = Node('badan'); N = [b]; U, D = 6.0, 13.0
    for k, col in enumerate((CREAM, (.62, .74, .70), PEACH)):
        x = (k - 1) * U; b.box(U, .2, D, (x, .1, 0), 'jubin', (.8, .62, .5), bevel=0); b.box(U - .02, 3.4, D - 2.6, (x, 1.9, -1.3), 'dinding', col, bevel=0); b.box(U - .02, 3.5, D, (x, 5.35, 0), 'dinding', col, bevel=0); b.box(U, .5, D + .1, (x, 7.3, 0), 'dinding', PUTIH, bevel=.02)
        for s in (-1, 1): b.box(.4, 3.4, .4, (x + s * (U / 2 - .2), 1.9, D / 2 - .25), 'dinding', PUTIH, bevel=.02); b.box(.5, .3, .5, (x + s * (U / 2 - .2), .35, D / 2 - .25), 'jubin', (.3, .3, .3), bevel=0)
        # shopfront: half-open roller shutter, glass, lit interior
        z = D / 2 - 2.58; b.box(U - .9, 2.7, .06, (x, 1.55, z), 'solid', (.05, .05, .05), bevel=0); b.box(U - .9, .5, .3, (x, 3.05, z + .1), 'solid', (.35, .37, .38), bevel=.02)
        for q in range(5): b.box(U - .95, .1, .05, (x, 2.75 - q * .12, z + .1), 'zink', (.8, .82, .84), bevel=0)
        b.box((U - .9) * .46, 2.0, .04, (x - (U - .9) * .25, 1.25, z + .06), 'glass', bevel=0); b.box((U - .9) * .3, 2.0, .04, (x + (U - .9) * .32, 1.25, z + .06), 'glass', bevel=0)
        for q in (-1.45, 1.45): tingkap(b, x + q, 5.3, D / 2, 1.7, 1.5)
        b.box(U - .3, .12, .7, (x, 6.4, D / 2 + .3), 'simen', bevel=.01); aircond(b, x + 2.1, 4.1, D / 2 + .2); papan(N, k, U - .7, .95, (x, 4.02, D / 2 + .06)); b.box(U - .6, 1.05, .1, (x, 4.02, D / 2), 'solid', (.1, .1, .1), bevel=.01)
        tingkap(b, x - 1.3, 5.3, -D / 2, 1.4, 1.1, math.pi); pintu(b, x + 1.4, -D / 2, ry=math.pi); aircond(b, x + 1.4, 4.4, -D / 2 - .2, math.pi)
    b.box(U * 3 - .5, .15, D - .4, (0, 7.55, 0), 'simen', bevel=0); b.box(1.6, 1.3, 1.6, (-6, 8.2, -3), 'solid', (.1, .2, .35), bevel=.1); b.cyl(.6, 1.2, (5, 8.2, -3), 'y', col=(.55, .55, .5), n=20); longkang(b, 18, D / 2 + .5); b.tube([(9.05, .2, -6), (9.05, 7.4, -6)], .06, col=(.6, .6, .58)); return N
def mamak():
    """open-air mamak restaurant: zinc roof on posts, kitchen at the back, roti counter in front"""
    b = Node('badan'); N = [b]; W, D = 14., 13.
    b.box(W, .16, D, (0, .08, 0), 'jubin', (.72, .5, .4), bevel=0); b.box(W, 3.6, 4.2, (0, 1.9, -D / 2 + 2.1), 'dinding', (.86, .80, .60), bevel=0); pelana(b, W, D, 3.75, 1.5, 'zink', (.42, .16, .12), .9, 'x', gable=('zink', (.5, .2, .15)))
    for x in (-W / 2 + .3, 0, W / 2 - .3):
        for z in (D / 2 - .3, D / 2 - 5.2): b.box(.22, 3.6, .22, (x, 1.9, z), 'dinding', (.24, .42, .28), bevel=.01)
    b.box(W + .1, .9, .1, (0, 3.35, D / 2 + .1), 'solid', (.08, .22, .12), bevel=.01); papan(N, 0, 9, .8, (0, 3.35, D / 2 + .17))
    z = -D / 2 + 4.25; b.box(6.4, 1.5, .1, (-2.6, 2.0, z), 'solid', (.03, .03, .03), bevel=0); papan(N, 1, 6.0, .8, (-2.6, 3.0, z + .08)); pintu(b, 5.4, z, col=(.3, .3, .28)); tingkap(b, 3.2, 1.9, z, 1.3, 1.1)
    # stainless counter, roti griddle, tea urns, curry trays behind glass
    S_ = (.55, .56, .56); b.box(6.6, .9, .8, (-2.6, .6, z + .9), 'solid', S_, bevel=.02); b.cyl(.42, .05, (-4.9, 1.08, z + .9), 'y', col=(.05, .05, .05), n=28); b.box(2.4, .5, .5, (-1.2, 1.32, z + .8), 'glass', bevel=.01)
    for i, c in enumerate(((.55, .22, .03), (.5, .06, .03), (.6, .4, .1), (.2, .3, .08), (.45, .15, .05))): b.box(.4, .06, .36, (-2.2 + i * .48, 1.1, z + .82), 'solid', S_, bevel=.01); b.box(.35, .03, .3, (-2.2 + i * .48, 1.13, z + .82), 'solid', c, bevel=.01)
    for x in (.35, .75): b.cyl(.15, .5, (x, 1.32, z + .85), 'y', col=S_, n=20); b.cyl(.03, .1, (x, 1.18, z + 1.03), 'z', col=BRASS, n=8)
    for x in (-3.5, 3.5): b.cyl(.04, .5, (x, 3.9, 1.6), 'y', col=(.7, .7, .7), n=8); [b.box(1.1, .02, .16, (x + math.cos(a) * .6, 3.62, 1.6 + math.sin(a) * .6), 'solid', (.6, .6, .58), bevel=0, rot=(.1, -a, 0)) for a in (0, 2.09, 4.19)]
    b.box(1.5, .85, .08, (5, 2.9, z + .1), 'solid', (.02, .02, .02), bevel=.02); papan(N, 2, 1.4, .78, (5, 2.9, z + .15)); longkang(b, W, D / 2 + .5)
    for x in (-5, -1.7, 1.7, 5): b.box(1.2, .05, .12, (x, 3.6, 3), 'lamp', bevel=.01)
    return N
def petrol():
    b = Node('badan'); N = [b]; b.box(24, .08, 20, (0, .04, 0), 'simen', (1.1, 1.1, 1.1), bevel=0); G = (.02, .26, .16)
    b.box(17, .9, 11, (0, 5.4, 2), 'solid', (.8, .8, .78), bevel=.05); b.box(17.1, .5, 11.1, (0, 5.4, 2), 'solid', G, bevel=.03); papan(N, 0, 5, .8, (0, 5.4, 7.6))
    for x in (-5, 5):
        b.box(.5, 5, .5, (x, 2.5, 2), 'solid', (.75, .75, .73), bevel=.03)
        for z in (-.6, 4.6):
            b.box(1.2, .2, 2.6, (x, .15, z), 'simen', bevel=.03); b.box(.55, 1.75, 1.0, (x, 1.1, z), 'solid', (.8, .8, .78), bevel=.05); b.box(.57, .35, .8, (x, 1.65, z), 'solid', HITAM, bevel=.02); b.box(.58, .3, 1.02, (x, 1.0, z), 'solid', G, bevel=.02)
            for s in (-1, 1): b.box(.08, .28, .1, (x + s * .33, 1.15, z + .25), 'solid', (.6, .35, .02), bevel=.02); b.tube([(x + s * .33, 1.1, z + .25), (x + s * .5, .5, z + .35), (x + s * .3, .45, z + .45)], .02, col=HITAM, n=6)
        for z in (0, 4): b.box(1.4, .06, .5, (x * .55, 4.93, z), 'lamp', bevel=0)
    b.box(12, 3.4, 5, (0, 1.75, -7), 'dinding', PUTIH, bevel=.02); b.box(12.4, .5, 5.4, (0, 3.6, -7), 'solid', G, bevel=.03); b.box(8, 2.3, .06, (-1.4, 1.35, -4.48), 'glass', bevel=0); papan(N, 1, 4, .42, (0, 3.6, -4.28))
    for x in (-5.4, -3.4, -1.4, .6, 2.6): b.box(.07, 2.3, .1, (x, 1.35, -4.46), 'solid', (.7, .7, .7), bevel=0)
    b.box(.9, 6, .4, (-11, 3, 9), 'solid', (.8, .8, .78), bevel=.05); papan(N, 2, 1.5, 2.6, (-11, 5.2, 9.22)); b.box(1.7, 2.8, .36, (-11, 5.2, 9), 'solid', G, bevel=.04); return N
def teres():
    """two mirrored single-storey terrace houses with car porches and gates"""
    b = Node('badan'); N = [b]; U = 7.
    for k, (col, gc) in enumerate(((CREAM, HITAM), ((.60, .70, .74), (.3, .02, .02)))):
        x = (k - .5) * U; m = -1 if k else 1; b.box(U, .18, 16, (x, .09, 0), 'jubin', (.72, .6, .5), bevel=0); b.box(U, 3.2, 10, (x, 1.75, -3), 'dinding', col, bevel=0)
        b.box(3.3, .16, 5.4, (x - m * 1.7, 3.1, 4.6), 'dinding', PUTIH, bevel=.02); b.box(3.4, .4, .16, (x - m * 1.7, 3.15, 7.3), 'dinding', PUTIH, bevel=.02)
        for q in (-3.2, -.2): b.box(.26, 3, .26, (x - m * (1.7 + 1.5) if q < -1 else x - m * .25, 1.6, 7.1), 'dinding', PUTIH, bevel=.02)
        tingkap(b, x - m * 1.9, 1.75, 2.0, 1.9, 1.3, jeriji=True); pintu(b, x + m * .2, 2.0, 1.0); tingkap(b, x + m * 2.1, 1.75, 2.0, 1.7, 1.3, jeriji=True)
        for q in (-1.8, 1.8): tingkap(b, x + q, 1.9, -8, 1.3, 1.0, math.pi)
        b.box(.14, 1.5, 5.8, (0 if k else -U + .07, .8, 5), 'dinding', col, bevel=.01); b.box(.14, 1.5, 5.8, (U - .07, .8, 5), 'dinding', col, bevel=.01) if k else None; b.box(1.6, 1.3, .16, (x + m * 2.6, .75, 7.9), 'dinding', col, bevel=.01); b.box(.4, 1.6, .4, (x + m * 1.7, .9, 7.9), 'dinding', PUTIH, bevel=.02)
        for q in range(17): b.box(.03, 1.35, .03, (x - m * (3.3 - q * .29), .85, 7.9), 'solid', gc, bevel=0)
        for y in (.3, .9, 1.5): b.box(4.8, .05, .04, (x - m * 1.0, y, 7.9), 'solid', gc, bevel=0)
        b.box(.3, .26, .2, (x + m * 1.7, 1.25, 8.1), 'solid', (.5, .03, .03), bevel=.02); papan(N, k, .34, .24, (x + m * 1.7, 1.62, 8.11)); aircond(b, x + m * 3.0, 2.7, 2.2)
        for i in range(3): b.cyl(.2, .3, (x + m * (2.0 + i * .5), .34, 7.3), 'y', col=(.35, .12, .06), n=12, r2=.15); b.ball(.32, (x + m * (2.0 + i * .5), .78, 7.3), 'solid', (.07 + .03 * i, .2, .05), n=8)
    pelana(b, U * 2, 10, 3.35, 1.9, 'genting', (1, 1, 1), .5, 'x', (0, -3)); longkang(b, U * 2, 8.4); b.box(.5, .4, .4, (0, 4.9, -4), 'solid', (.6, .6, .58), bevel=.03); return N
def kampung():
    """timber house on posts, with a serambi, louvred shutters and a concrete stair"""
    b = Node('badan'); N = [b]; W, D, F = 9., 7., 1.3; WD = (1.05, .85, .6)
    for x in (-W / 2 + .2, -1.5, 1.5, W / 2 - .2):
        for z in (-D / 2 + .2, 0, D / 2 - .2, D / 2 + 1.9): b.box(.18, F, .18, (x, F / 2, z), 'kayu', (.7, .6, .5), bevel=.01); b.box(.4, .2, .4, (x, .1, z), 'simen', bevel=.02, taper=(.7, .7))
    b.box(W, .14, D + 2.2, (0, F, 1.1), 'kayu', (.8, .7, .6), bevel=.01); b.box(W - .1, 2.7, D - .1, (0, F + 1.4, 0), 'kayu', WD, bevel=0)
    for x in (-W / 2, W / 2): b.box(.12, 2.7, .12, (x, F + 1.4, D / 2), 'kayu', (.5, .4, .3), bevel=0); b.box(.12, 2.4, .12, (x * .98, F + 1.2, D / 2 + 2.1), 'kayu', (.5, .4, .3), bevel=0)
    for x in (-1.2, 1.2): b.box(.12, 2.4, .12, (x, F + 1.2, D / 2 + 2.1), 'kayu', (.5, .4, .3), bevel=0)
    for a, c in ((-W / 2, -1.2), (1.2, W / 2)):
        b.box(c - a, .07, .07, ((a + c) / 2, F + .95, D / 2 + 2.1), 'kayu', (.6, .3, .1), bevel=0)
        for i in range(int((c - a) / .16)): b.box(.05, .86, .04, (a + .1 + i * .16, F + .5, D / 2 + 2.1), 'kayu', (1.3, 1.1, .7), bevel=0)
    pelana(b, W, D, F + 2.75, 2.3, 'zink', (.62, .24, .18), .9, 'x', gable=('kayu', WD)); b.mesh([(-W / 2 - .6, F + 2.85, D / 2 + .1), (W / 2 + .6, F + 2.85, D / 2 + .1), (W / 2 + .6, F + 2.25, D / 2 + 2.9), (-W / 2 - .6, F + 2.25, D / 2 + 2.9)], [(0, 3, 2, 1)], 'zink', (.62, .24, .18))
    b.mesh([(-W / 2 - .6, F + 2.8, D / 2 + .1), (W / 2 + .6, F + 2.8, D / 2 + .1), (W / 2 + .6, F + 2.2, D / 2 + 2.9), (-W / 2 - .6, F + 2.2, D / 2 + 2.9)], [(0, 1, 2, 3)], 'kayu', (.6, .5, .4))
    pintu(b, 0, D / 2 - .05, 1.1, 2.0, col=(.1, .2, .16), y=F + .07)
    for x in (-3, 3):
        b.box(1.2, 1.3, .06, (x, F + 1.35, D / 2 - .03), 'solid', (.02, .02, .02), bevel=0)
        for s in (-1, 1): b.box(.58, 1.3, .05, (x + s * .85, F + 1.35, D / 2 + .15), 'kayu', (.6, 1.1, .9), bevel=.01, rot=(0, s * .5, 0))
    for sx in (-1, 1):
        for z in (-1.8, 1.6): tingkap(b, sx * (W / 2 - .05), F + 1.4, z, 1.2, 1.2, sx * math.pi / 2, (.7, .7, .64))
    for i in range(6): b.box(1.7, .22, .32, (0, F - .1 - i * .22, D / 2 + 2.35 + i * .3), 'simen', (1.1, 1.1, 1.08), bevel=.01)
    b.cyl(.35, .7, (3.7, .35, D / 2 + 2.8), 'y', col=(.35, .15, .08), n=18, r2=.28); return N
def flat():
    """five-storey quarters with open corridors"""
    b = Node('badan'); N = [b]; W, D, H = 30., 9., 3.0; b.box(W, .3, D + 2, (0, .15, 0), 'simen', bevel=0)
    for f in range(5):
        y = .3 + f * H; b.box(W, H - .2, D - 1.6, (0, y + H / 2, -.8), 'dinding', CREAM, bevel=0); b.box(W + .3, .22, D + .3, (0, y + H, 0), 'dinding', PUTIH, bevel=0); b.box(W, .95, .12, (0, y + .6, D / 2), 'dinding', (.30, .46, .62) if f % 2 else (.80, .72, .52), bevel=0)
        for k in range(5):
            x = -12 + k * 6; pintu(b, x - 1.6, D / 2 - 1.6, y=y, col=(.28, .13, .06)); tingkap(b, x + .9, y + 1.65, D / 2 - 1.6, 1.6, 1.1); tingkap(b, x - 1.3, y + 1.6, -D / 2, 1.5, 1.2, math.pi, naco=False); tingkap(b, x + 1.5, y + 1.6, -D / 2, 1.1, 1.0, math.pi, naco=False)
            if (f + k) % 3: aircond(b, x + 2.6, y + 1.2, -D / 2 - .2, math.pi)
            if (f * 2 + k) % 4 == 0: [b.box(.5, .7, .02, (x + 1.2 + i * .55, y + .75, D / 2 + .1), 'kain', c, bevel=0) for i, c in enumerate(((.5, .08, .06), (.75, .75, .7), (.1, .2, .5)))]
        for k in range(6): b.box(.28, H, .28, (-15 + k * 6, y + H / 2, D / 2), 'dinding', PUTIH, bevel=0)
    b.box(3.4, 5 * H + 1.4, 3.4, (W / 2 + 1.6, 7.8, 0), 'dinding', (.30, .46, .62), bevel=0); papan(N, 0, 3, 1.0, (W / 2 + 1.6, 13, 1.74)); limas(b, W, D, 5 * H + .5, 1.6, 'zink', (.5, .2, .16)); return N
def awam():
    """single-storey public building with a columned walkway: clinic, school, police station, hall"""
    b = Node('badan'); N = [b]; W, D = 22., 9.; b.box(W + .6, .3, D + 2.6, (0, .15, .9), 'jubin', (.8, .7, .6), bevel=0); b.box(W, 3.3, D, (0, 1.95, 0), 'dinding', PUTIH, bevel=0); b.box(W + .04, .9, D + .04, (0, .75, 0), 'dinding', (.42, .58, .66), bevel=0)
    for k in range(7): b.box(.26, 3.1, .26, (-W / 2 + .2 + k * (W - .4) / 6, 1.85, D / 2 + 1.9), 'dinding', PUTIH, bevel=.02)
    pintu(b, 0, D / 2, 1.8, 2.3, y=.3, col=(.2, .28, .3)); [tingkap(b, x, 1.95, D / 2, 2.0, 1.3) for x in (-8.6, -5.6, -2.8, 2.8, 5.6, 8.6)]; [tingkap(b, x, 1.95, -D / 2, 2.0, 1.3, math.pi) for x in (-8, -4, 0, 4, 8)]; limas(b, W, D + 3, 3.55, 2.6, 'genting', (1, 1, 1), .8, (0, .9)); b.box(6, 1.0, .12, (0, 3.45, D / 2 + 2.95), 'solid', (.05, .1, .2), bevel=.01); papan(N, 0, 5.8, .9, (0, 3.45, D / 2 + 3.03))
    for i in range(2): b.box(3, .15, .5, (0, .22 - i * .15, D / 2 + 2.5 + i * .4), 'simen', bevel=0)
    aircond(b, 10, 2.8, -D / 2 - .2, math.pi); longkang(b, W + 2, D / 2 + 3.4); return N
def mall():
    b = Node('badan'); N = [b]; W, D = 44., 22.; b.box(W, .2, D + 8, (0, .1, 3), 'paver', bevel=0); b.box(W, 12, D, (0, 6.2, 0), 'dinding', (.80, .79, .76), bevel=.05); b.box(18, 11, 2, (0, 5.7, D / 2 + .6), 'glass', bevel=.05); b.box(20, .7, 6, (0, 4.4, D / 2 + 3), 'solid', (.7, .7, .7), bevel=.1)
    for x in range(-8, 9, 2): b.box(.1, 11, .1, (x, 5.7, D / 2 + 1.65), 'solid', (.6, .6, .6), bevel=0)
    for y in (1.2, 3.4, 5.6, 7.8, 10): b.box(18, .1, .1, (0, y, D / 2 + 1.65), 'solid', (.6, .6, .6), bevel=0)
    for x in (-8, 8): b.cyl(.3, 4, (x, 2.2, D / 2 + 5.4), 'y', col=(.7, .7, .7), n=18)
    b.box(22, 2.2, .5, (0, 12.6, D / 2 + 1), 'solid', (.35, .03, .08), bevel=.06); papan(N, 0, 20, 1.8, (0, 12.6, D / 2 + 1.28))
    for s in (-1, 1): b.box(9, 5, .3, (s * 15.5, 7, D / 2 + .15), 'solid', (.1, .1, .1), bevel=.03); papan(N, 1 if s < 0 else 2, 8.6, 4.6, (s * 15.5, 7, D / 2 + .33)); b.box(11, 2.6, .1, (s * 15.5, 1.7, D / 2 + .05), 'glass', bevel=0); b.box(12, .3, 1.6, (s * 15.5, 3.4, D / 2 + .8), 'solid', (.35, .03, .08), bevel=.03)
    [aircond(b, x, 12.7, -4) for x in range(-18, 19, 6)]; return N
def masjid():
    b = Node('badan'); N = [b]; W = 14.; C = (.88, .87, .80); BL = (.05, .22, .34); b.box(W + 7, .4, W + 7, (0, .2, 0), 'jubin', bevel=.02); b.box(W, 5, W, (0, 2.9, 0), 'dinding', C, bevel=.02); b.box(W + .6, .5, W + .6, (0, 5.5, 0), 'dinding', PUTIH, bevel=.04); b.cyl(4.2, 1.4, (0, 6.3, 0), 'y', 'dinding', PUTIH, n=24)
    b.lathe([(4.0, 0), (4.5, .8), (4.4, 1.9), (3.6, 3.2), (2.1, 4.3), (.8, 5.0), (.2, 5.5), (.06, 6.2), (0, 6.6)], (0, 7, 0), 'y', col=BL, n=32); b.cyl(.05, 1, (0, 13.8, 0), 'y', col=EMAS); b.lathe([(0, 0), (.2, .1), (.28, .25), (.2, .4), (0, .5)], (0, 13.4, 0), 'y', col=EMAS, n=12)
    for sx in (-1, 1):
        for sz in (-1, 1): b.cyl(1, .6, (sx * 5.9, 6, sz * 5.9), 'y', 'dinding', PUTIH, n=18); b.lathe([(1.0, 0), (1.15, .3), (.9, .9), (.3, 1.4), (.04, 1.8), (0, 2)], (sx * 5.9, 6.3, sz * 5.9), 'y', col=BL, n=18)
    for ry in (0, math.pi / 2, math.pi, -math.pi / 2): # arched verandah on every side
        c, s = math.cos(ry), math.sin(ry)
        for a in range(-3, 4): b.box(.35, 3.6, .35, ((a * 2.8) * c + 9.4 * s, 2.2, -(a * 2.8) * s + 9.4 * c), 'dinding', PUTIH, bevel=.03, rot=(0, ry, 0))
        for a in range(-3, 3): x = a * 2.8 + 1.4; pts = [(-1.4, 4.0), (-1.2, 3.2), (-.95, 3.55), (-.5, 3.9), (0, 4.1), (.5, 3.9), (.95, 3.55), (1.2, 3.2), (1.4, 4.0), (1.4, 4.4), (-1.4, 4.4)]; b.mesh([(q, y, .1) for q, y in pts], [(10, 0, 4), (10, 4, 9), (4, 8, 9), (0, 1, 2), (0, 2, 3), (0, 3, 4), (8, 4, 5), (8, 5, 6), (8, 6, 7)], 'dinding', PUTIH, (x * c + 9.4 * s, 0, -x * s + 9.4 * c), (0, ry, 0))
        b.box(19.6 if abs(c) > .5 else 13.4, .25, 3, (8.2 * s, 4.5, 8.2 * c), 'dinding', PUTIH, bevel=.03, rot=(0, ry, 0)); [tingkap(b, x * c + 7 * s, 2.3, -x * s + 7 * c, 1.4, 2.4, ry, EMAS, False) for x in (-4.4, 4.4)]
    pintu(b, 0, 7, 2.4, 2.9, y=.4, col=(.18, .09, .04)); b.box(1.8, 14, 1.8, (-9.4, 7, -9.4), 'dinding', C, bevel=.05); b.box(2.6, .4, 2.6, (-9.4, 11, -9.4), 'dinding', PUTIH, bevel=.05); b.lathe([(.9, 0), (1.05, .4), (.8, 1.1), (.2, 1.8), (.04, 2.6), (0, 2.8)], (-9.4, 14, -9.4), 'y', col=BL, n=18); papan(N, 0, 4, .7, (0, 5.0, 9.72)); return N
def kuil():
    """Hindu temple: gopuram tower over the gate, striped wall, small vimanam"""
    b = Node('badan'); N = [b]; pal = [(.7, .25, .05), (.1, .35, .5), (.65, .45, .08), (.5, .08, .2), (.15, .4, .2), (.8, .75, .65)]; b.box(15, .4, 16, (0, .2, -3), 'jubin', (.9, .6, .5), bevel=.02)
    for k in range(20): b.box(.5, 2.4, .3, (-7.2 + k * .5 + (4.7 if k > 9 else 0), 1.4, 5), 'dinding', (.85, .8, .75) if k % 2 else (.6, .08, .06), bevel=0)
    for s in (-1, 1): b.box(1.7, 4, 2.4, (s * 1.9, 2.4, 5), 'dinding', (.85, .72, .45), bevel=.03)
    b.box(5.6, .4, 2.8, (0, 4.4, 5), 'dinding', (.7, .25, .05), bevel=.05); y, w, d = 4.6, 5.0, 2.4
    for t in range(6):
        h = 1.25 - t * .1; b.box(w, h * .7, d, (0, y + h * .35, 5), 'dinding', pal[t % 6], bevel=.03); b.box(w + .3, h * .16, d + .3, (0, y + h * .8, 5), 'dinding', pal[(t + 2) % 6], bevel=.04); n = max(3, 7 - t)
        for i in range(n): # niches with little figures
            x = -w / 2 + (i + .5) * w / n; c = pal[(i + t + 1) % 6]
            for sz in (-1, 1): b.cyl(.13, .42, (x, y + .3, 5 + sz * (d / 2 + .06)), 'y', col=c, n=8, r2=.09); b.ball(.1, (x, y + .6, 5 + sz * (d / 2 + .06)), 'solid', pal[(i + 3) % 6], n=8); b.lathe([(.12, 0), (.05, .1), (0, .2)], (x, y + .66, 5 + sz * (d / 2 + .06)), 'y', col=EMAS, n=8)
        y += h * .92; w *= .84; d *= .86
    b.cyl(.55, w, (0, y + .4, 5), 'x', 'dinding', pal[2], n=20); [b.lathe([(.16, 0), (.2, .12), (.08, .24), (.1, .36), (0, .6)], (x, y + .85, 5), 'y', col=EMAS, n=10) for x in (-.8, -.4, 0, .4, .8)]
    b.box(9, 3.6, 8, (0, 2.2, -5), 'dinding', (.84, .70, .42), bevel=.02); b.box(10, .4, 9, (0, 4.2, -5), 'dinding', (.1, .35, .5), bevel=.05); pintu(b, 0, -1, 1.8, 2.5, y=.4, col=(.2, .08, .03)); [b.cyl(.25, 3.2, (x, 2, -.4), 'y', 'dinding', pal[3], n=14) for x in (-4, -2, 2, 4)]
    y, w = 4.4, 3.0
    for t in range(4): b.box(w, .6, w, (0, y + .3, -6), 'dinding', pal[(t + 3) % 6], bevel=.06); y += .62; w *= .76
    b.lathe([(1.0, 0), (1.05, .4), (.6, .9), (.15, 1.2), (.1, 1.5), (0, 1.8)], (0, y, -6), 'y', col=pal[2], n=16); papan(N, 0, 3, .5, (0, 4.0, 6.24)); return N
def tokong():
    """Chinese temple: red columns, upswept green tile roof, incense urn"""
    b = Node('badan'); N = [b]; R_ = (.5, .04, .03); b.box(15, .5, 13, (0, .25, 0), 'jubin', (.8, .6, .5), bevel=.02); b.box(12, 3.8, 7, (0, 2.4, -1.5), 'dinding', (.72, .14, .09), bevel=.02)
    for x in (-5.6, -2.4, 2.4, 5.6): b.cyl(.24, 3.8, (x, 2.4, 3.6), 'y', col=R_, n=18); b.cyl(.34, .3, (x, .65, 3.6), 'y', 'simen', n=18); [b.lathe([(.18, 0), (.32, .15), (.32, .35), (.18, .5)], (x + .0, 3.3, 4.1), 'y', col=(.6, .03, .02), n=12)]
    def atap(w, d, y, h, z):
        nx, nz = 14, 6
        for sz in (-1, 1):
            V, F = [], []
            for i in range(nx + 1):
                u = -1 + 2 * i / nx
                for j in range(nz + 1): v = j / nz; V.append((u * w / 2 * (1 + .06 * v), y + h * (1 - v) ** 1.5 + .75 * abs(u) ** 5 * (.35 + v) , z + sz * v * d / 2))
            for i in range(nx):
                for j in range(nz): a = i * (nz + 1) + j; F.append((a, a + nz + 1, a + nz + 2, a + 1))
            b.mesh(V, F, 'genting', (.18, 1.1, .75)); b.mesh([(x, q - .08, r) for x, q, r in V], [f[::-1] for f in F], 'kayu', (1.6, .4, .3))
        P = [(u * w / 2, y + h + .12 + .75 * .35 * abs(u) ** 5 + .3 * abs(u) ** 8, z) for u in [k / 8 - 1 for k in range(17)]]; b.tube(P, .13, col=(.65, .45, .1), n=8)
    atap(15.5, 11, 4.5, 1.7, 0); b.box(8, 1, 4, (0, 6.3, 0), 'dinding', (.72, .14, .09), bevel=.02); atap(10.5, 6.5, 6.9, 1.4, 0); b.ball(.35, (0, 8.75, 0), 'solid', EMAS)
    for s in (-1, 1): b.tube([(s * .6, 8.5, 0), (s * 1.2, 8.95, 0), (s * 1.8, 8.65, 0), (s * 2.5, 9.0, 0), (s * 3.0, 9.3, .1)], .13, col=(.1, .4, .2), n=8); b.cyl(1.0, .05, (s * 4, 2.6, 2.06), 'z', col=EMAS, n=24)
    b.box(2.6, 3, .1, (0, 2.0, 2.02), 'solid', (.03, .01, .01), bevel=0); [b.box(1.2, 2.9, .08, (s * 1.7, 1.95, 2.3), 'solid', R_, bevel=.02, rot=(0, s * .9, 0)) for s in (-1, 1)]; b.lathe([(.3, 0), (.55, .25), (.6, .55), (.5, .75), (.6, .85)], (0, .8, 5.6), 'y', col=(.35, .25, .08), n=20); [b.cyl(.012, .5, (-.2 + i * .08, 1.75, 5.6), 'y', col=(.5, .05, .03), n=5, bevel=0) for i in range(6)]; [b.box(.12, .6, .12, (math.cos(a) * .4, .7, 5.6 + math.sin(a) * .4), 'solid', (.35, .25, .08), bevel=.01) for a in (.5, 2.6, 4.7)]
    papan(N, 0, 3.6, .8, (0, 4.05, 2.3)); return N
def gereja():
    b = Node('badan'); N = [b]; C = (.86, .85, .8); b.box(10, .4, 20, (0, .2, 0), 'jubin', bevel=.02); b.box(9, 5, 18, (0, 2.9, 0), 'dinding', C, bevel=.02); pelana(b, 9, 18, 5.4, 3.4, 'genting', (1, .8, .7), .6, 'z', gable=('dinding', C)); b.box(3.2, 11, 3.2, (0, 5.9, 9.6), 'dinding', C, bevel=.03); b.mesh([(-1.9, 11.4, -1.9), (1.9, 11.4, -1.9), (1.9, 11.4, 1.9), (-1.9, 11.4, 1.9), (0, 15, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], 'genting', (1, .8, .7), (0, 0, 9.6)); b.box(.14, 1.6, .14, (0, 15.6, 9.6), 'solid', (.75, .7, .5), bevel=.01); b.box(.9, .14, .14, (0, 15.8, 9.6), 'solid', (.75, .7, .5), bevel=.01); pintu(b, 0, 11.2, 1.8, 2.7, y=.4)
    for s in (-1, 1): [(tingkap(b, s * 4.5, 2.9, z, 1.1, 2.4, s * math.pi / 2, PUTIH, False)) for z in (-6.5, -3, .5, 4)]
    b.cyl(.8, .1, (0, 7.2, 11.2), 'z', 'glass', n=24); papan(N, 0, 2.8, .5, (0, 4.1, 11.24)); return N
def rumah_panjang():
    """Iban longhouse: long ruai verandah on tall posts, notched-log stair"""
    b = Node('badan'); N = [b]; W, D, F = 34., 11., 2.2
    for k in range(12):
        x = -W / 2 + .4 + k * (W - .8) / 11
        for z in (-5, -1.5, 1.6, 4.8): b.cyl(.16, F + (3 if z == 1.6 else 0), (x, (F + (3 if z == 1.6 else 0)) / 2, z), 'y', 'kayu', (.7, .6, .5), n=8, bevel=0)
    b.box(W, .16, D, (0, F, 0), 'kayu', (1.1, 1, .8), bevel=0); b.box(W, 2.7, 6, (0, F + 1.4, -2.4), 'kayu', (.95, .8, .6), bevel=0); pelana(b, W, D, F + 2.9, 3, 'zink', (.55, .5, .44), .8, 'x', gable=('kayu', (.9, .75, .5)))
    for k in range(8): pintu(b, -14.8 + k * 4.2, .6, .9, 1.95, y=F + .08, col=((.3, .08, .04), (.1, .2, .16), (.12, .14, .3))[k % 3]); b.box(1.1, .9, .05, (-13 + k * 4.2, F + 1.5, .62), 'solid', (.03, .03, .03), bevel=0)
    for s in (-1, 1): b.box((W - 3) / 2, .08, .08, (s * (W + 3) / 4, F + 1, 5.4), 'kayu', (.8, .7, .5), bevel=0); [b.box(.06, .95, .05, (s * (1.6 + i * .5), F + .5, 5.4), 'kayu', (1.2, 1, .7), bevel=0) for i in range(31)]
    for k in range(5): b.lathe([(.16, 0), (.26, .2), (.28, .45), (.2, .62), (.14, .7), (.18, .78)], (-15 + k * .7, F + .1, 1.2), 'y', col=((.12, .07, .03), (.2, .14, .06))[k % 2], n=16)
    for k in range(6): b.lathe([(.34, 0), (.3, .06), (.12, .08), (0, .14)], (6 + k * .8, F + 1.6, .72), 'z', col=(.4, .26, .06), n=18)
    for i in range(9): b.box(1.5, .1, .28, (0, F - .1 - i * .24, 5.7 + i * .28), 'kayu', (.8, .65, .45), bevel=.01)
    papan(N, 0, 5, .8, (0, F + 3.0, 6.3)); return N
def rumah_kd():
    """Kadazandusun-style bamboo house with a tall thatched roof"""
    b = Node('badan'); N = [b]; W, D, F = 10., 7., 1.4; T_ = (.42, .30, .14)
    for x in (-4.6, -1.6, 1.6, 4.6):
        for z in (-3.2, 0, 3.2, 5.2): b.cyl(.13, F, (x, F / 2, z), 'y', 'kayu', (.8, .7, .5), n=8, bevel=0)
    b.box(W, .12, D + 2.2, (0, F, 1.1), 'kayu', (1.5, 1.35, .85), bevel=0)
    for k in range(50): x = -W / 2 + .1 + k * .2; [b.cyl(.1, 2.2, (x, F + 1.15, z), 'y', col=((.50, .38, .14), (.44, .34, .13), (.56, .43, .18))[k % 3], n=6, bevel=0) for z in ((-3.4, 3.4) if abs(x) > .7 else (-3.4,))]
    for k in range(34): z = -D / 2 + .1 + k * .2; [b.cyl(.1, 2.2, (s * 4.95, F + 1.15, z), 'y', col=((.50, .38, .14), (.56, .43, .18))[k % 2], n=6, bevel=0) for s in (-1, 1)]
    for t in range(6): # layered thatch
        a = t / 6; w, d = W / 2 + 1.1 - a * .5, (D / 2 + 1.6) * (1 - a); y = F + 1.9 + a * 4.4
        for s in (-1, 1): b.mesh([(-w, y, s * (d + .25)), (w, y, s * (d + .25)), (w - .1, y + 1.0, s * max(0, d - 1.05)), (-w + .1, y + 1.0, s * max(0, d - 1.05))], [(0, 1, 2, 3)], 'solid', tuple(q * (.8 + .25 * (t % 2)) for q in T_)); b.box(2 * w, .08, .12, (0, y, s * (d + .22)), 'solid', tuple(q * .6 for q in T_), bevel=0)
    for s in (-1, 1): b.mesh([(s * 4.95, F + 2.2, 3.4), (s * 4.95, F + 2.2, -3.4), (s * 4.95, F + 6.2, 0)], [(0, 1, 2)], 'solid', (.46, .35, .14))
    [b.box(.05, .8, .05, (x, F + .45, 5.3), 'solid', (.5, .38, .14), bevel=0) for x in [-4.9 + i * .35 for i in range(29)] if abs(x) > .8]; [b.box(4.1, .07, .07, (s * 2.95, F + .85, 5.3), 'solid', (.5, .38, .14), bevel=0) for s in (-1, 1)]; [b.box(1.4, .1, .28, (0, F - .1 - i * .24, 5.5 + i * .28), 'kayu', (1.2, 1, .6), bevel=.01) for i in range(6)]; return N
def hangar():
    b = Node('badan'); N = [b]; W, D = 34., 26.; b.box(W + 20, .06, D + 40, (0, .03, 14), 'simen', (1.1, 1.1, 1.1), bevel=0); n = 14; P = [(math.cos(math.pi * k / n) * W / 2, 5 + math.sin(math.pi * k / n) * 6.5) for k in range(n + 1)]
    for (x0, y0), (x1, y1) in zip(P, P[1:]): b.mesh([(x0, y0, D / 2), (x1, y1, D / 2), (x1, y1, -D / 2), (x0, y0, -D / 2)], [(0, 1, 2, 3)], 'zink', (.75, .8, .85)); b.mesh([(x0 * .985, y0 - .12, D / 2), (x1 * .985, y1 - .12, D / 2), (x1 * .985, y1 - .12, -D / 2), (x0 * .985, y0 - .12, -D / 2)], [(3, 2, 1, 0)], 'zink', (.55, .57, .58)); [b.tube([(x0 * .96, y0 - .4, z), (x1 * .96, y1 - .4, z)], .09, col=(.3, .32, .33), n=6) for z in (-12, -6, 0, 6, 12)]
    for s in (-1, 1): b.box(.3, 5, D, (s * W / 2, 2.5, 0), 'zink', (.75, .8, .85), bevel=0); b.box(6, 9, .3, (s * 15.6, 4.5, D / 2 + .3), 'zink', (.4, .48, .56), bevel=.02)
    b.mesh([(x, y, -D / 2) for x, y in P] + [(-W / 2, 0, -D / 2), (W / 2, 0, -D / 2)], [tuple(range(n + 1)) + (n + 1, n + 2)], 'zink', (.7, .74, .78)); papan(N, 0, 12, 1.4, (0, 10.2, D / 2 + .1)); [b.box(2.2, .1, .5, (x, 8, z), 'lamp', bevel=0) for x in (-7, 0, 7) for z in (-7, 3)]; [b.box(1.6, 1.0, .7, (s * 14, .5, z), 'solid', c, bevel=.04) for s, z, c in ((-1, -8, (.45, .03, .02)), (-1, -5, (.05, .15, .4)), (1, -9, (.5, .35, .03)))]; return N
def pesawat():
    """a generic twin-engined transport aircraft, 21 m"""
    b = Node('badan'); N = [b]; G = (.30, .33, .35); prof = [(0, 9.6), (.5, 9.3), (.95, 8.6), (1.3, 7.4), (1.42, 5.6), (1.42, -2), (1.25, -4.5), (.8, -7.5), (.35, -9.6), (0, -9.9)]
    b.lathe([(r, z) for r, z in prof], (0, 2.5, 0), 'z', col=G, n=28); b.box(1.7, .5, .8, (0, 3.35, 8.1), 'glass', bevel=.12, rot=(.55, 0, 0)); b.mesh([(-10.6, 4.02, .3), (0, 3.95, .1), (10.6, 4.02, .3), (10.6, 4.02, 1.5), (0, 3.95, 2.6), (-10.6, 4.02, 1.5), (-10.6, 4.1, .9), (0, 4.25, 1.4), (10.6, 4.1, .9)], [(0, 1, 7, 6), (1, 2, 8, 7), (6, 7, 4, 5), (7, 8, 3, 4), (5, 4, 1, 0), (4, 3, 2, 1), (0, 6, 5), (2, 3, 8)], 'solid', G)
    b.mesh([(-.12, 3.2, -6.4), (.12, 3.2, -6.4), (.06, 6.6, -9.4), (-.06, 6.6, -9.4), (-.1, 3.1, -9.6), (.1, 3.1, -9.6), (.05, 6.6, -10.4), (-.05, 6.6, -10.4)], [(0, 1, 2, 3), (4, 7, 6, 5), (1, 5, 6, 2), (0, 3, 7, 4), (3, 2, 6, 7)], 'solid', G); b.box(7.4, .12, 1.5, (0, 6.4, -9.8), 'solid', G, bevel=.05)
    for s in (-1, 1):
        b.lathe([(0, 1.7), (.35, 1.5), (.5, .9), (.52, -.6), (.3, -1.7), (0, -1.8)], (s * 3.6, 3.75, 2.2), 'z', col=(.24, .27, .29), n=18); b.box(.35, .8, 2.4, (s * 1.45, 1.2, 0), 'solid', G, bevel=.15); [b.cyl(.42, .28, (s * 1.45, .42, z), 'x', col=RUBBER, n=20) for z in (-.5, .5)]; [b.cyl(.18, .02, (s * 1.41, 2.9, z), 'x', 'glass', n=14) for z in (5.5, 4, 2.5, -1, -2.4)]
        p = Node(f'kipas_{"k" if s < 0 else "n"}', (s * 3.6, 3.75, 4.0), 'badan'); p.lathe([(0, .35), (.12, .2), (.16, 0)], (s * 3.6, 3.75, 3.9), 'z', col=(.05, .05, .05), n=12); [p.box(.2, 1.35, .04, (s * 3.6 + math.sin(a) * .75, 3.75 + math.cos(a) * .75, 4.0), 'solid', (.05, .05, .05), bevel=.01, rot=(0, .35, 0) if 0 else (0, 0, -a)) for a in (0, 1.571, 3.142, 4.712)]; N.append(p)
    b.cyl(.36, .2, (0, .36, 7.4), 'x', col=RUBBER, n=18); b.box(.16, 1.0, .16, (0, 1.0, 7.4), 'solid', STEEL, bevel=.02); b.box(.05, 1.8, .9, (-1.4, 2.6, 6.4), 'solid', (.2, .22, .24), bevel=.02); papan(N, 0, 2.6, .5, (-1.44, 3.1, -2.6), (0, -math.pi / 2, 0)); return N
def kapal():
    """a fictional 40 m patrol vessel; the deck is at y = 0"""
    b = Node('badan'); N = [b]; G = (.34, .37, .39); L, B = 40., 7.6; n = 14; V, F = [], []
    for i in range(n + 1):
        t = i / n; z = -L / 2 + L * t; w = B / 2 * (1 - max(0, (t - .55) / .45) ** 2.2); sh = 1.5 * max(0, (t - .5) / .5) ** 2; V += [(-w, sh, z), (-w * .8, -2.4, z - 1.6 * t), (w * .8, -2.4, z - 1.6 * t), (w, sh, z)]
    for i in range(n): a = i * 4; F += [(a, a + 4, a + 5, a + 1), (a + 1, a + 5, a + 6, a + 2), (a + 2, a + 6, a + 7, a + 3), (a + 3, a + 7, a + 4, a)]
    b.mesh(V, F + [(0, 1, 2, 3)], 'solid', G); D_ = (.16, .19, .18); b.box(6.6, .05, 22, (0, .03, -8.5), 'solid', D_, bevel=0)
    b.box(5.2, 2.6, 12, (0, 1.3, 0), 'solid', G, bevel=.12, taper=(.92, .96)); b.box(4.6, 2.3, 5.4, (0, 3.7, 2.2), 'solid', G, bevel=.12, taper=(.9, .85)); b.box(4.5, .75, .1, (0, 4.1, 4.75), 'glass', bevel=.02, rot=(-.1, 0, 0)); [b.box(.1, .75, 3.6, (s * 2.2, 4.1, 2.6), 'glass', bevel=.02, rot=(0, 0, s * .1)) for s in (-1, 1)]
    b.box(.5, 4.5, .5, (0, 7, .6), 'solid', G, bevel=.05, taper=(.5, .5)); b.box(2.6, .3, .3, (0, 8.2, .6), 'solid', (.6, .6, .6), bevel=.05); b.ball(.5, (0, 6.2, 1.9), 'solid', PUTIH); b.lathe([(.9, 0), (1.0, .5), (.8, 1.0), (.3, 1.2), (0, 1.25)], (0, 1.2, 11.4), 'y', col=G, n=18); b.cyl(.07, 2.6, (0, 2.0, 13), 'z', col=(.1, .1, .1), n=10); b.cyl(.9, .8, (0, .9, 11.4), 'y', col=G, n=18)
    b.box(2.2, 2.2, 2.2, (0, 3.6, -3.4), 'solid', G, bevel=.15); [b.cyl(.3, .8, (x, 5, -3.6), 'y', col=(.04, .04, .04), n=14) for x in (-.5, .5)]
    for s in (-1, 1):
        P = []
        for i in range(24): t = i / 23; z = -L / 2 + .4 + (L - 1.6) * t; w = B / 2 * (1 - max(0, (t - .55) / .45) ** 2.2) - .12; sh = 1.5 * max(0, (t - .5) / .5) ** 2; P.append((s * max(.1, w), sh, z)); b.cyl(.025, 1.0, (s * max(.1, w), sh + .5, z), 'y', col=(.6, .6, .6), n=5, bevel=0)
        for h in (.5, 1.0): b.tube([(x, y + h, z) for x, y, z in P], .015, col=(.6, .6, .6), n=4)
        [b.cyl(.42, .12, (s * 2.72, 1.6, z), 'x', col=(.75, .2, .02), n=20, bevel=.04) for z in (-4, 3)]; b.cyl(.3, 1.2, (s * 2.6, .5, -10), 'z', col=PUTIH, n=16); papan(N, 0 if s < 0 else 1, 4, 1.3, (s * 2.35, .45, 15.6), (0, s * 1.2, 0))
    b.box(.95, 1.9, .06, (1.2, 1.0, -5.85), 'solid', (.2, .22, .23), bevel=.03); b.box(2.4, .5, 1.6, (0, .3, -14), 'solid', (.25, .28, .29), bevel=.05); return N
def jeti():
    b = Node('badan'); N = [b]; b.box(8, .5, 60, (0, -.25, 0), 'simen', bevel=.02); [b.cyl(.4, 5, (x, -3, z), 'y', 'simen', (.7, .7, .65), n=12) for x in (-3, 3) for z in range(-27, 28, 9)]
    for z in range(-24, 25, 12): [b.lathe([(.22, 0), (.18, .12), (.16, .3), (.26, .42), (.2, .52), (0, .54)], (s * 3.5, 0, z), 'y', col=(.05, .05, .05), n=14) for s in (-1, 1)]; b.cyl(.06, 5, (0, 2.5, z + 5), 'y', col=(.5, .5, .5), n=8); b.box(1.4, .08, .3, (0, 5, z + 5), 'lamp', bevel=0)
    for z in range(-28, 29, 7): [b.cyl(.5, .3, (s * 4.15, -.5, z), 'x', col=RUBBER, n=18, bevel=.06) for s in (-1, 1)]
    return N
def pentas():
    """covered grandstand / stage for parades and shows"""
    b = Node('badan'); N = [b]; b.box(16, 1.1, 8, (0, .55, 0), 'jubin', (.8, .75, .7), bevel=.02); b.box(16, 4.6, .2, (0, 3.4, -3.9), 'dinding', PUTIH, bevel=.01); papan(N, 0, 12, 2.6, (0, 3.7, -3.76)); b.mesh([(-9, 6.2, 5), (9, 6.2, 5), (9, 5.4, -4.6), (-9, 5.4, -4.6), (-9, 6.0, 5), (9, 6.0, 5), (9, 5.2, -4.6), (-9, 5.2, -4.6)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (2, 6, 7, 3), (1, 5, 6, 2), (3, 7, 4, 0)], 'zink', (.9, .9, .9)); [b.cyl(.12, 5.4, (x, 2.9, z), 'y', col=(.7, .7, .7), n=10) for x in (-7.8, 7.8) for z in (3.7, -3.7)]; [b.box(3, .22, .34, (0, .9 - i * .22, 4.2 + i * .3), 'simen', bevel=0) for i in range(4)]; return N
def tol():
    b = Node('badan'); N = [b]; b.box(30, 1, 9, (0, 6, 0), 'solid', (.1, .22, .4), bevel=.08); papan(N, 0, 14, .9, (0, 6, 4.56))
    for k in range(6):
        x = -13.5 + k * 5.4; b.box(1.5, .25, 14, (x, .12, 0), 'simen', bevel=.03); b.box(1.2, 2.5, 2.6, (x, 1.5, 0), 'dinding', PUTIH, bevel=.03); b.box(1.24, .9, 2.0, (x, 1.9, 0), 'glass', bevel=.02); b.box(.4, 5.5, .4, (x, 2.8, -2.4), 'solid', (.7, .7, .7), bevel=.02); b.box(1.4, .5, .12, (x + 2.7, 5.2, 4.5), 'solid', (.02, .02, .02), bevel=.02); b.box(.5, .3, .05, (x + 2.7, 5.2, 4.58), 'solid', (.05, .6, .1) if k % 3 else (.7, .05, .03), bevel=0); [b.box(.3, .5, .1, (x + s * .5, .5, 6.9), 'solid', (.7, .5, .02), bevel=.02) for s in (-1, 1)]
    return N
ALL = dict(kedai=kedai, mamak=mamak, petrol=petrol, teres=teres, kampung=kampung, flat=flat, awam=awam, mall=mall, masjid=masjid, kuil=kuil, tokong=tokong, gereja=gereja, rumah_panjang=rumah_panjang, rumah_kd=rumah_kd, hangar=hangar, pesawat=pesawat, kapal=kapal, jeti=jeti, pentas=pentas, tol=tol)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or ALL: reset(); finish(name, ALL[name](), out, split=3.0, dist=1.6, strength=.7, samples=20)
