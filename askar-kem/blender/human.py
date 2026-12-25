"""People for the game, built from the MakeHuman base mesh, targets and clothes (core assets, CC0).

  python human.py <makehuman-data 'public/data' dir> <targets.npz> <out dir> [preview dir]

Writes orang.bin (geometry) and orang.json (header). Every garment is refitted to each body, body
faces hidden by clothes are dropped, and weights are reduced to the game's 15 joints.
Axes match the game: x = the person's left, y up, z forward; metres."""
import json, os, sys, math
import numpy as np
import bpy

DATA, NPZ, OUT = sys.argv[1:4]; PREV = sys.argv[4] if len(sys.argv) > 4 else None
T = np.load(NPZ)
BONES = ['pelvis', 'torso', 'head', 'armR', 'foreR', 'handR', 'armL', 'foreL', 'handL', 'legR', 'shinR', 'footR', 'legL', 'shinL', 'footL']

# ------------------------------------------------------------------ source data
def split(d):
    f = d['faces']; i = 0; V, U, M = [], [], []
    while i < len(f):
        t = f[i]; i += 1; n = 4 if t & 1 else 3; v = f[i:i + n]; i += n; m = 0; u = None
        if t & 2: m = f[i]; i += 1
        if t & 4: i += 1
        if t & 8: u = f[i:i + n]; i += n
        if t & 16: i += 1
        if t & 32: i += n
        if t & 64: i += 1
        if t & 128: i += n
        V.append(v); U.append(u); M.append(m)
    return V, U, M

B = json.load(open(f'{DATA}/models/human_full_size.json'))
BV = np.array(B['vertices'], float).reshape(-1, 3); BF, BU, BM = split(B); BN = [m['DbgName'] for m in B['materials']]
BUV = np.array(B['uvs'][0], float).reshape(-1, 2)
JI = B['metadata']['joint_pos_idxs']; RAWB = [b['name'] for b in B['bones']]
SKI = np.array(B['skinIndices']).reshape(-1, 4); SKW = np.array(B['skinWeights'], float).reshape(-1, 4)

def group(n):
    n = n.replace('____head', '').replace('____tail', ''); s = n[-1] if n[-2:] in ('.L', '.R') else ''
    b = n[:-2] if s else n
    if b.startswith('finger') or b.startswith('metacarpal') or b == 'wrist': return 'hand' + s
    if b.startswith('lowerarm'): return 'fore' + s
    if b.startswith('upperarm'): return 'arm' + s
    if b.startswith('upperleg'): return 'leg' + s
    if b.startswith('lowerleg'): return 'shin' + s
    if b.startswith('foot') or b.startswith('toe'): return 'foot' + s
    if b in ('root', 'pelvis', 'spine05'): return 'pelvis'
    if b.startswith('spine') or b.startswith('clavicle') or b.startswith('shoulder') or b.startswith('breast') or b == 'neck01': return 'torso'
    return 'head'
GI = np.array([BONES.index(group(n)) for n in RAWB])
W15 = np.zeros((len(BV), 15))
for k in range(4): np.add.at(W15, (np.arange(len(BV)), GI[SKI[:, k]]), SKW[:, k])
s0 = W15.sum(1); W15[s0 > 0] /= s0[s0 > 0][:, None]

def smooth(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def tgt(name, w, out):
    k = f'targets/{name}'; i = T[k + '.index']; v = T[k + '.vector'].astype(float) * 1e-3; out[i] += v * w
def morph(spec):
    o = BV.copy()
    for k, w in spec.items(): tgt(k, w, o)
    return o

def curl(o):
    """relaxed fingers: bend every phalanx towards the palm"""
    o = o.copy()
    for s, sg in (('L', 1), ('R', -1)):
        head = lambda b: o0[JI[f'{b}.{s}____head']].mean(0)
        o0 = o.copy(); kn = head('finger2-1') - head('finger5-1'); kn /= np.linalg.norm(kn)
        chain = {f: [f'finger{f}-{k}' for k in (1, 2, 3)] for f in range(1, 6)}
        for f, ch in chain.items():
            ax = kn * sg * -1; ang = [.12, .16, .12] if f == 1 else [.3 + .05 * (f - 2), .36, .22]
            M = np.eye(4)
            for bi, bone in enumerate(ch):
                j = (M @ np.append(head(bone), 1))[:3]
                if f == 1:
                    d = head('finger1-2') - head('finger1-1'); d /= np.linalg.norm(d); ax2 = np.cross(d, np.array([0, -1, 0.])) ; ax2 /= np.linalg.norm(ax2)
                else: ax2 = ax
                c, sn = math.cos(ang[bi]), math.sin(ang[bi]); K = np.array([[0, -ax2[2], ax2[1]], [ax2[2], 0, -ax2[0]], [-ax2[1], ax2[0], 0]])
                R = np.eye(3) + sn * K + (1 - c) * K @ K; A = np.eye(4); A[:3, :3] = R; A[:3, 3] = j - R @ j; M = A @ M
                names = {i for i, n in enumerate(RAWB) if n.startswith(bone + '.' + s)}
                w = np.where(np.isin(SKI, list(names)), SKW, 0).sum(1)
                idx = np.nonzero(w > 0)[0]; p = np.c_[o0[idx], np.ones(len(idx))] @ M.T
                acc.setdefault(s, []).append((idx, w[idx], p[:, :3])) if False else None
                o[idx] += w[idx][:, None] * (p[:, :3] - o0[idx])
    return o

BODY = {  # macro shape of the three bodies
    'L': {'macrodetails/asian-male-young': .8, 'macrodetails/caucasian-male-young': .2, 'macrodetails/universal-male-young-averagemuscle-averageweight': .6, 'macrodetails/universal-male-young-maxmuscle-averageweight': .4},
    'P': {'macrodetails/asian-female-young': .8, 'macrodetails/caucasian-female-young': .2, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1},
    'K': {'macrodetails/asian-male-child': .85, 'macrodetails/caucasian-male-child': .15, 'macrodetails/universal-male-child-averagemuscle-averageweight': 1},
}
HIP = {'L': .965, 'P': .915, 'K': .61}
def lr(n, w): return {n.replace('*', 'l'): w, n.replace('*', 'r'): w}
SEX = {'L': 'male', 'P': 'female', 'K': 'male'}
def swap(k, a, b): # a macro swap expressed as a delta
    return {a: -1, b: 1}
def shapes(t):
    g = SEX[t]; age = 'child' if t == 'K' else 'young'; m = 'macrodetails/'
    sh = {
        'india': {f'{m}asian-{g}-{age}': -.8, f'{m}caucasian-{g}-{age}': .4, f'{m}african-{g}-{age}': .4},
        'cina': {f'{m}asian-{g}-{age}': .2, f'{m}caucasian-{g}-{age}': -.2, 'nose/nose-width3-decr': .25, **lr('eyes/*-eye-epicanthus-in', .5)},
        'bulat': {'head/head-round': .8, **lr('cheek/*-cheek-volume-incr', .7), 'chin/chin-width-incr': .3},
        'bujur': {'head/head-oval': .8, **lr('cheek/*-cheek-volume-decr', .6), 'chin/chin-height-incr': .4},
        'segi': {'head/head-square': .8, 'chin/chin-width-incr': .7, 'chin/chin-prominent-incr': .4},
        'hidung': {'nose/nose-scale-horiz-incr': .7, 'nose/nose-volume-incr': .6},
        'mancung': {'nose/nose-scale-horiz-decr': .5, 'nose/nose-point-up': .3, 'nose/nose-scale-depth-incr': .5},
        'mata': {**lr('eyes/*-eye-scale-incr', .6), **lr('eyes/*-eye-height2-incr', .4)},
        'bibir': {'mouth/mouth-lowerlip-volume-incr': .7, 'mouth/mouth-upperlip-volume-incr': .7, 'mouth/mouth-scale-horiz-incr': .3},
        'kelip': {'expression/units/asian/eye-left-closure': 1, 'expression/units/asian/eye-right-closure': 1},
        'cakap': {'expression/units/asian/mouth-open': .55},
        'senyum': {'expression/units/asian/mouth-corner-puller': .75, 'expression/units/asian/eye-left-slit': .25, 'expression/units/asian/eye-right-slit': .25},
        'kening': {'expression/units/asian/eyebrows-left-up': .8, 'expression/units/asian/eyebrows-right-up': .8},
    }
    if t != 'K':
        sh['tua'] = {f'{m}asian-{g}-young': -.8, f'{m}caucasian-{g}-young': -.2, f'{m}asian-{g}-old': .8, f'{m}caucasian-{g}-old': .2}
        sh['gemuk'] = {f'{m}universal-{g}-young-averagemuscle-averageweight': -.6, f'{m}universal-{g}-young-averagemuscle-maxweight': .6}
    return sh
FACE_ONLY = ['india', 'cina', 'bulat', 'bujur', 'segi', 'hidung', 'mancung', 'mata', 'bibir', 'tua']
EXPR = ['kelip', 'cakap', 'senyum', 'kening']

# ------------------------------------------------------------------ meshes: P = positions, F = faces, uv per corner, W = joint weights
class M:
    def __init__(s, name, P, F, FU, UV, W, tex, D=None): s.name, s.P, s.F, s.FU, s.UV, s.W, s.tex, s.D = name, P, F, FU, UV, W, tex, D or {}
    def keep(s, fn, name=None):
        k = [i for i, f in enumerate(s.F) if fn(f)]; return s.sub(k, name)
    def sub(s, k, name=None):
        F = [s.F[i] for i in k]; FU = [s.FU[i] for i in k]; used = sorted({v for f in F for v in f}); mp = {v: i for i, v in enumerate(used)}
        return M(name or s.name, s.P[used], [[mp[v] for v in f] for f in F], FU, s.UV, s.W[used], s.tex, {k2: d[used] for k2, d in s.D.items()})
    def clip(s, y0, name=None):
        """cut straight across at height y0, keeping what is above"""
        P = s.P.copy(); W = s.W.copy(); D = {k: d.copy() for k, d in s.D.items()}; up = P[:, 1] >= y0; nb = {}
        for f in s.F:
            for a, b in zip(f, f[1:] + f[:1]):
                for u, v in ((a, b), (b, a)):
                    if not up[u] and up[v] and (u not in nb or abs(P[v, 0] - P[u, 0]) < abs(P[nb[u], 0] - P[u, 0])): nb[u] = v
        k = [i for i, f in enumerate(s.F) if all(up[v] or v in nb for v in f) and any(up[v] for v in f)]
        for u, v in nb.items(): t = (y0 - s.P[u, 1]) / (s.P[v, 1] - s.P[u, 1]); P[u] = s.P[u] + (s.P[v] - s.P[u]) * t
        return M(s.name, P, s.F, s.FU, s.UV, W, s.tex, D).sub(k, name)
    def copy(s, name): return M(name, s.P.copy(), [list(f) for f in s.F], s.FU, s.UV, s.W.copy(), s.tex, {k: v.copy() for k, v in s.D.items()})
    def normals(s):
        n = np.zeros_like(s.P)
        for f in s.F:
            for a in range(1, len(f) - 1): c = np.cross(s.P[f[a]] - s.P[f[0]], s.P[f[a + 1]] - s.P[f[0]]); n[f[0]] += c; n[f[a]] += c; n[f[a + 1]] += c
        l = np.linalg.norm(n, axis=1); l[l == 0] = 1; return n / l[:, None]
    def parts(s):
        """connected components, biggest first"""
        p = list(range(len(s.P)))
        def r(a):
            while p[a] != a: p[a] = p[p[a]]; a = p[a]
            return a
        for f in s.F:
            for v in f[1:]: p[r(v)] = r(f[0])
        c = {}
        for i, f in enumerate(s.F): c.setdefault(r(f[0]), []).append(i)
        return sorted(c.values(), key=len, reverse=True)
def join(name, ms):
    P = np.concatenate([m.P for m in ms]); W = np.concatenate([m.W for m in ms]); F, FU, UV = [], [], []; o = 0; uo = 0
    for m in ms: F += [[v + o for v in f] for f in m.F]; FU += [[u + uo for u in f] for f in m.FU]; UV.append(m.UV); o += len(m.P); uo += len(m.UV)
    keys = set().union(*[m.D.keys() for m in ms])
    D = {k: np.concatenate([m.D.get(k, np.zeros_like(m.P)) for m in ms]) for k in keys}
    return M(name, P, F, FU, np.concatenate(UV), W, ms[0].tex, D)

class Person:
    def __init__(s, t):
        s.t = t; o = curl(morph(BODY[t])); hip = np.mean([o[JI[f'upperleg01.{q}____head']].mean(0)[1] for q in 'LR'])
        foot = o[:13380, 1].min(); s.k = (HIP[t] - .022) / (hip - foot); s.foot = foot
        s.o = s.fit(o); s.D = {}
        for n, sp in shapes(t).items():
            q = {k: BODY[t].get(k, 0) + w for k, w in sp.items()}; full = {**BODY[t], **q}
            d = s.fit(curl(morph(full))) - s.o
            if n in FACE_ONLY: # the head stays on its neck: take out the shift, fade to nothing at the collar
                nk = s.o[JI['neck02____head']].mean(0); ring = (abs(s.o[:, 1] - nk[1]) < .03) & (abs(s.o[:, 0]) < .08); d = (d - d[ring].mean(0)) * smooth((s.o[:, 1] - nk[1] + .045) / .07)[:, None]
            if n == 'gemuk': d[:, 1] *= smooth((s.o[:, 1] - s.o[JI['neck02____head']].mean(0)[1]) / .08); nk = abs(s.o[:, 1] - s.o[JI['neck02____head']].mean(0)[1]) < .02; hd = s.o[:, 1] > s.o[JI['neck02____head']].mean(0)[1]; d[hd, 1] -= d[(s.o[:, 1] > s.o[JI['neck02____head']].mean(0)[1] + .1), 1].mean()
            s.D[n] = d
        J = lambda b, e='head': s.o[JI[f'{b}____{e}']].mean(0)
        s.J = {'pelvis': np.array([0, HIP[t], J('upperleg01.L')[2]]), 'torso': np.array([0, HIP[t], J('upperleg01.L')[2]]), 'head': J('neck02')}
        for q in 'LR':
            s.J[f'arm{q}'] = J(f'upperarm01.{q}'); s.J[f'fore{q}'] = J(f'lowerarm01.{q}'); s.J[f'hand{q}'] = J(f'wrist.{q}')
            s.J[f'leg{q}'] = J(f'upperleg01.{q}'); s.J[f'shin{q}'] = J(f'lowerleg01.{q}'); s.J[f'foot{q}'] = J(f'foot.{q}')
        s.tip = {q: J(f'finger3-1.{q}') for q in 'LR'}
    def fit(s, o): v = (o - np.array([0, s.foot, 0])) * s.k; v[:, 1] += .022; return v
    def body(s, fn, name):
        k = [i for i, m in enumerate(BM) if BN[m] == 'body' and fn(BF[i])]
        return M(name, s.o, BF, BU, BUV, W15, 'kulit', s.D).sub(k, name)
    def wear(s, kind, name, tex, out=None):
        j = json.load(open(f'{DATA}/proxies/{kind}/{name}/{name}.json')); r = np.array(j['ref_vIdxs']).reshape(-1, 3); w = np.array(j['weights'], float).reshape(-1, 3); off = np.array(j['offsets'], float).reshape(-1, 3)
        fitp = lambda b: (b[r] * w[..., None]).sum(1) + off * s.k * (.8 if s.t == 'K' else 1)
        P = fitp(s.o); D = {n: fitp(s.o + d) - P for n, d in s.D.items()}
        F, U, _ = split(j); W = (W15[r] * np.clip(w, 0, 1)[..., None]).sum(1); W /= W.sum(1)[:, None]
        return M(out or name, P, F, U, np.array(j['uvs'][0], float).reshape(-1, 2), W, tex, D)

# ------------------------------------------------------------------ garments
def grid(name, rows, tex, W, close=True, holes=lambda i, j: False, uvs=(1, 1)):
    R, C = len(rows), len(rows[0]); P = np.array(rows).reshape(-1, 3); F, FU, UV = [], [], []
    for i in range(R):
        for j in range(C + 1): UV.append((j / C * uvs[0], 1 - i / (R - 1) * uvs[1]))
    for i in range(R - 1):
        for j in range(C if close else C - 1):
            if holes(i, j): continue
            a, b = i * C + j, i * C + (j + 1) % C; F.append([a, a + C, b + C, b]); u = i * (C + 1) + j; FU.append([u, u + C + 1, u + C + 2, u + 1])
    return M(name, P, F, FU, np.array(UV), W(P), tex)

def envelope(p, ys, C, cloud, pad, zc=0.0):
    """largest radius of the point cloud around the y axis for each height and direction"""
    out = []
    ang = np.arctan2(cloud[:, 0], cloud[:, 2] - zc); rad = np.hypot(cloud[:, 0], cloud[:, 2] - zc); h = (ys[0] - ys[-1]) / len(ys)
    for y in ys:
        near = abs(cloud[:, 1] - y) < h * 1.6; a, r = ang[near], rad[near]; row = []
        for j in range(C):
            th = j / C * math.tau; d = np.abs(np.arctan2(np.sin(a - th), np.cos(a - th))); m = d < .28; row.append((r[m] * np.cos(d[m])).max() + pad if m.any() else 0)
        out.append(row)
    return np.array(out)

def tudung(p, name, low, tucked):
    """headscarf: hugs the crown, frames the face, then drapes from the chin over the shoulders"""
    body = p.o[:13380]; w = W15[:13380]; pts = body[(w[:, 2] + w[:, 1] > .75)]; J = p.J['head']; eye = p.o[14598:14670].mean(0); top = pts[:, 1].max(); u = top - J[1]
    zc = (pts[pts[:, 1] > eye[1]][:, 2].max() + pts[pts[:, 1] > eye[1]][:, 2].min()) / 2 - .01; C = 40; R = 30
    ys = np.concatenate([top + .008 - (1 - np.cos(np.linspace(.0, math.pi / 2, 8))) * u * .3, np.linspace(top - u * .34, low, R - 8)])
    chin = eye[1] - u * .47; E = envelope(p, ys, C, pts, .009, zc); E = E + .016 * smooth((chin - .03 - ys) / .08)[:, None] * (0 if tucked else 1); half = u * .285
    E[0] = .004
    for i in range(1, 8): E[i] = np.maximum(E[i], E[min(8, len(E) - 1)] * math.sin(i / 8 * math.pi / 2) * .98)
    for _ in range(3): E[1:-1] = (E[1:-1] * 2 + E[:-2] + E[2:]) / 4; E = (E * 2 + np.roll(E, 1, 1) + np.roll(E, -1, 1)) / 4
    for i in range(1, R):
        if ys[i] < chin + .02 and not tucked:
            E[i] = np.maximum(E[i], E[i - 1] + .0025); th = np.arange(C) / C * math.tau; E[i] += .0035 * np.sin(th * 9 + i * .22) * smooth((chin - ys[i]) / .12)
    if tucked:
        neck = np.median(E[(ys < chin - .01)], axis=0) if (ys < chin - .01).any() else E[-1]
        for i in range(R):
            if ys[i] < chin - .005: E[i] = np.minimum(E[i], .083 + .02 * smooth((chin - ys[i]) / .1))
    rows = []
    fx = lambda y: half * math.sqrt(max(0, 1 - ((y - (eye[1] - u * .05)) / (u * .425)) ** 2))
    for i, y in enumerate(ys): rows.append([(E[i][j] * math.sin(j / C * math.tau), y, zc + E[i][j] * math.cos(j / C * math.tau)) for j in range(C)])
    A = np.array(rows)
    # snap the edge of the opening onto the face oval
    inside = lambda q: q[2] > zc and abs(q[0]) < fx(q[1])
    hole = lambda i, j: sum(inside(A[a][b % C]) for a, b in ((i, j), (i + 1, j), (i, j + 1), (i + 1, j + 1))) >= 2
    sn = A.copy()
    for i in range(R):
        for j in range(C):
            q = A[i][j]; f = fx(q[1])
            if q[2] > zc and f > 0 and abs(abs(q[0]) - f) < .016: sn[i][j][0] = math.copysign(f, q[0] or 1)
    def W(P):
        k = smooth((P[:, 1] - (J[1] - .005)) / .07); w = np.zeros((len(P), 15)); w[:, 2] = k; w[:, 1] = 1 - k; return w
    m = grid(name, sn.tolist(), 'kain', W, holes=hole, uvs=(4, 3)); m = m.sub(range(len(m.F)))
    return m

def tube(p, name, y0, y1, r0, r1, cloud, tex, flare=0, R=14, C=32, wave=.004, pad=.012, legs=1.0, top=None):
    """skirt-like cloth from height y0 down to y1 that clears the given body points"""
    ys = np.linspace(y0, y1, R); zc = p.J['pelvis'][2] + .005; E = envelope(p, ys, C, cloud, pad, zc)
    for i in range(1, R): E[i] = np.maximum(E[i], E[i - 1] * (1 + flare / R) - .001)
    if top is not None:
        top = np.maximum(top, np.median(top) * .97)
        for i in range(R): k = smooth(np.array(i / (R * .55))); E[i] = np.minimum(E[i], (top + .004) * (1 - k) + E[i] * k) if k < 1 else E[i]
    for _ in range(4): E = (E * 2 + np.roll(E, 1, 1) + np.roll(E, -1, 1)) / 4; E[1:-1] = (E[1:-1] * 2 + E[:-2] + E[2:]) / 4
    th = np.arange(C) / C * math.tau
    rows = [[((E[i][j] + wave * math.sin(th[j] * 7 + i * .1) * i / R) * math.sin(th[j]), ys[i], zc + (E[i][j] + wave * math.sin(th[j] * 7 + i * .1) * i / R) * math.cos(th[j])) for j in range(C)] for i in range(R)]
    hip, knee = p.J['pelvis'][1], p.J['shinL'][1]
    def W(P):
        w = np.zeros((len(P), 15)); side = smooth((P[:, 0] + .09) / .18); dn = smooth((hip + .02 - P[:, 1]) / .16) * legs; kn = smooth((knee + .07 - P[:, 1]) / .14)
        up = smooth((P[:, 1] - hip) / .16); w[:, 0] = (1 - dn) * (1 - up); w[:, 1] = (1 - dn) * up
        w[:, 12] = dn * (1 - kn) * side; w[:, 9] = dn * (1 - kn) * (1 - side); w[:, 13] = dn * kn * side; w[:, 10] = dn * kn * (1 - side); return w
    return grid(name, rows, tex, W, uvs=(3, 3))

def dominated(p, pts, floor=.35): return pts

def build(t):
    p = Person(t); o = p.o; H = W15; res = []
    colY = p.J['head'][1] - (.075 if t != 'K' else .05)
    isH = lambda f: all((H[v, 2] + H[v, 1] > .6 and o[v, 1] > colY + (.05 if o[v, 2] < -.01 else 0) * p.k / Person0k and abs(o[v, 0]) < (.105 if t != 'K' else .075)) for v in f)
    head = p.body(isH, 'kepala')
    # drop the inside of the mouth except a dark cavity? keep it: it shades itself
    res.append(head)
    dal = p.body(lambda f: all((H[v, 2] + H[v, 1] > .7 and colY - .2 * p.k / Person0k < o[v, 1] < colY + .045 * p.k / Person0k and abs(o[v, 0]) < .1 and o[v, 2] > -.02) for v in f), 'dalam'); dal.P += dal.normals() * .0035; dal.tex = 'dalam'; res.append(dal)
    hand = lambda q: (lambda f: all(H[v, BONES.index('hand' + q)] > .35 for v in f))
    res.append(join('tangan', [p.body(hand('R'), 'a'), p.body(hand('L'), 'b')]))
    arm = lambda q: (lambda f: all((H[v, BONES.index('fore' + q)] + H[v, BONES.index('hand' + q)] > .02 or (H[v, BONES.index('arm' + q)] > .5 and np.linalg.norm(o[v] - p.J['arm' + q]) > np.linalg.norm(p.J['fore' + q] - p.J['arm' + q]) * .42)) for v in f))
    res.append(join('lengan', [p.body(arm('R'), 'a'), p.body(arm('L'), 'b')]))
    kn = p.J['shinL'][1]
    leg = lambda f: all((sum(H[v, i] for i in (9, 10, 12, 13)) > .5 and p.J['footL'][1] - .02 < o[v, 1] < kn + (.2 if t != 'K' else .13)) for v in f)
    res.append(p.body(leg, 'betis'))
    # eyes, lashes and brows
    e = p.wear('eyes', 'Low-Poly', 'mata', 'mata'); res.append(e)
    br = [p.wear('eyebrows', {'L': 'eyebrow010', 'P': BROW_P, 'K': 'eyebrow011'}[t], 'kening', 'kening'), ]
    res += br; res.append(p.wear('eyelashes', 'eyelashes01' if False else 'Eyelashes01', 'bulu', 'bulu'))
    res.append(p.wear('teeth', 'Teeth_Shape01', 'gigi', 'gigi'))
    # hair
    for n, out in {'L': [('short04', 'rambut_a'), ('short01', 'rambut_b'), ('short02', 'rambut_c')], 'P': [('ponytail01', 'rambut_a'), ('bob02', 'rambut_b'), ('long01', 'rambut_c')], 'K': [('short02', 'rambut_a'), ('bob02', 'rambut_b')]}[t]: res.append(p.wear('hair', n, out, out))
    if t == 'L': res.append(p.wear('hair', 'Moustache', 'misai', 'misai'))
    # garments split from the clothing sets by height and connectivity
    waist = p.J['pelvis'][1] + .02
    def pieces(src, tex):
        g = p.wear('clothes', src, tex); return g, g.parts()
    g5, c5 = pieces('male_casualsuit05', 'jaket'); g3, c3 = pieces('male_casualsuit03', 'kemeja'); g6, c6 = pieces('male_casualsuit06', 'baju')
    info = lambda g, c: [(len(k), g.sub(k).P[:, 1].min(), g.sub(k).P[:, 1].max()) for k in c]
    print(t, 'jaket', info(g5, c5)[:8]); print(t, 'kemeja', info(g3, c3)[:6]); print(t, 'baju', info(g6, c6)[:6])
    def pick(g, c, top):
        ks = []
        for k in c:
            q = g.sub(k); mid = (q.P[:, 1].min() + q.P[:, 1].max()) / 2
            if (mid > waist) == top: ks += k
        return ks
    if t != 'P' or True:
        up = pick(g5, c5, True); m = g5.sub(up, 'jaket')
        comps = m.parts(); big = max(comps, key=lambda k: np.ptp(m.sub(k).P[:, 0]) * len(k)); m = m.sub([i for k in comps for i in k if k is big or m.sub(k).P[:, 1].max() < p.J['head'][1] + 1], 'jaket')
        res.append(m)
    kem = g3.sub(pick(g3, c3, True), 'kemeja'); res.append(kem); baju = g6.sub(pick(g6, c6, True), 'baju'); res.append(baju)
    if t == 'P': # a looser T-shirt
        adj = [set() for _ in baju.P]
        for f in baju.F:
            for a, b in zip(f, f[1:] + f[:1]): adj[a].add(b); adj[b].add(a)
        fr = smooth((baju.P[:, 2] - .03) / .05) * (baju.W[:, [3, 4, 6, 7]].sum(1) < .3)
        for _ in range(14): baju.P += (np.array([baju.P[list(a)].mean(0) if a else baju.P[i] for i, a in enumerate(adj)]) - baju.P) * (.6 * fr)[:, None]
        baju.P += baju.normals() * (.014 * fr)[:, None]
    g2, c2 = pieces('male_casualsuit02', 'kain'); kur = g2.sub(pick(g2, c2, True), 'x')
    sel = g3.sub(pick(g3, c3, False), 'seluar'); res.append(sel)
    # trousers bloused into boots, and shorts
    ank = p.J['footL'][1]; cut = ank + .17 * p.k / Person0k; b = sel.copy('seluar_but'); Pp = b.P
    b = b.clip(cut - .03, 'seluar_but')
    for s, q in ((-1, 'R'), (1, 'L')):
        c0 = p.J['foot' + q] * .55 + p.J['shin' + q] * .45; m_ = (np.sign(b.P[:, 0]) == s)
        y = b.P[:, 1]; lo = smooth((cut + .13 - y) / .13); puff = np.exp(-((y - cut - .045) / .035) ** 2) * .016; tight = smooth((cut + .02 - y) / .03)
        ax = p.J['foot' + q] + (p.J['shin' + q] - p.J['foot' + q]) * ((y - ank) / (kn - ank))[:, None]; d = b.P - ax; d[:, 1] = 0; r = np.linalg.norm(d, axis=1) + 1e-6; u_ = d / r[:, None]
        want = np.where(lo > 0, np.clip(r, 0, .078) + puff, r); want = want * (1 - tight) + .058 * tight; b.P[m_] += (u_ * ((want - r) * lo)[:, None])[m_]
    res.append(b)
    Sp = sel.P; sh = sel.clip(kn + (.09 if t != 'K' else .05), 'seluar_pendek')
    n = sh.normals(); f_ = smooth((p.J['pelvis'][1] - .02 - sh.P[:, 1]) / .2)[:, None]; sh.P += n * .012 * f_; res.append(sh)
    # boots and shoes
    bt = p.wear('clothes', 'WinterBoots', 'but', 'but'); Bp = bt.P; lim = np.quantile(Bp[:, 1], 1) - .045 * p.k / Person0k
    comps = bt.parts(); print(t, 'boot', [(len(k), round(bt.sub(k).P[:, 1].min(), 3), round(bt.sub(k).P[:, 1].max(), 3)) for k in comps[:8]])
    bt.P[:, 1] *= -1; bt = bt.clip(-lim, 'but'); bt.P[:, 1] *= -1; res.append(bt)
    res.append(p.wear('clothes', 'shoes02', 'kasut', 'kasut'))
    if t in 'PK':
        lowerT = o[:13380][(H[:13380][:, [0, 9, 10, 12, 13]].sum(1) > .5) & (o[:13380, 1] > ank)]
        kn_ = tube(p, 'kain', p.J['pelvis'][1] + .07, ank + .015, 0, 0, lowerT, 'kain', flare=.12, R=18, pad=.016); res.append(kn_)
        res.append(tudung(p, 'tudung', p.J['head'][1] - (.29 if t == 'P' else .19), False))
        res.append(tudung(p, 'tudung_askar', p.J['head'][1] - .075, True))
        res.append(p.wear('hair', 'long01', 'x', 'x').sub([0], 'x') if False else kurung(p, kur, np.r_[lowerT, kn_.P]))
    if t == 'L':
        lowerT = o[:13380][(H[:13380][:, [0, 9, 12]].sum(1) > .5)]
        res.append(tube(p, 'samping', p.J['pelvis'][1] + .1, kn + .06, 0, 0, np.r_[lowerT, sel.P[(sel.P[:, 1] > kn)]], 'kain', flare=.04, R=10, pad=.008, wave=.002))
        res.append(kurung(p, kur, np.r_[lowerT, sel.P[(sel.P[:, 1] > kn)]], 'baju_melayu', .19))
    return p, [m for m in res if m]

def kurung(p, shirt, lowerT, name='kurung', drop=.36):
    """baju kurung / baju Melayu: a loose long-sleeved top that falls straight to the thigh or knee"""
    m = shirt.copy('x'); hip = p.J['pelvis'][1]; y1 = hip + .06; Pp = m.P; m = m.clip(y1, 'x')
    n = m.normals(); arms = m.W[:, [3, 4, 6, 7]].sum(1); wide = np.zeros(len(m.P))
    for q in 'LR': wide += m.W[:, BONES.index('fore' + q)]
    m.P += n * (.006 + .016 * wide + .006 * (1 - arms))[:, None]; m.D = {k: d for k, d in m.D.items()}
    # smooth away the shirt's buttons and creases
    adj = [set() for _ in m.P]
    for f in m.F:
        for a, b in zip(f, f[1:] + f[:1]): adj[a].add(b); adj[b].add(a)
    for _ in range(3): m.P = m.P * .5 + .5 * np.array([m.P[list(a)].mean(0) if a else m.P[i] for i, a in enumerate(adj)])
    sk = tube(p, 'x', y1 + .05, hip - drop * p.k / Person0k, 0, 0, np.r_[lowerT, m.P[(m.P[:, 1] < y1 + .12) & (arms < .1)]], 'kain', flare=.16, R=16, pad=.03, top=envelope(p, np.linspace(y1 + .06, y1 + .03, 3), 32, m.P[arms < .1], .004, p.J['pelvis'][2] + .005)[1])
    sk.UV = np.array(FLAT) + (sk.UV - sk.UV.min(0)) / np.ptp(sk.UV, axis=0) * .02; m.tex = 'kain'; r = join(name, [m, sk]); return r

BROW_P = 'eyebrow001'
FLAT = (.012, .9)  # an empty, flat corner of the shirt's normal map
Person0k = None
Person0k = Person('L').k
ALL = {}; PEOPLE = {}
for t in 'LPK': PEOPLE[t], ms = build(t); ALL[t] = ms

# ------------------------------------------------------------------ blender: decimated copies for the distance, preview renders
def to_obj(m, off=(0, 0, 0), P=None):
    P = m.P if P is None else P; me = bpy.data.meshes.new(m.name); me.from_pydata([(p[0] + off[0], -p[2] + off[1], p[1] + off[2]) for p in P], [], m.F)
    l = me.uv_layers.new(); i = 0
    for u in m.FU:
        for k in u: l.data[i].uv = m.UV[k]; i += 1
    o = bpy.data.objects.new(m.name, me); bpy.context.scene.collection.objects.link(o); return o
def decimate(m, tris):
    n = sum(len(f) - 2 for f in m.F)
    if n <= tris * 1.15: return m
    o = to_obj(m); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris / n; d.use_collapse_triangulate = True
    dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); P = np.array([(v.co.x, v.co.z, -v.co.y) for v in me.vertices]); F = [list(f.vertices) for f in me.polygons]; UV = np.array([tuple(d_.uv) for d_ in me.uv_layers[0].data]); FU = [list(f.loop_indices) for f in me.polygons]
    near = np.array([np.argmin(((m.P - q) ** 2).sum(1)) for q in P]); r = M(m.name, P, F, FU, UV, m.W[near], m.tex, {k: d_[near] for k, d_ in m.D.items()})
    o.evaluated_get(dg).to_mesh_clear(); bpy.data.objects.remove(o); return r
bpy.ops.wm.read_factory_settings(use_empty=True)
NEAR = {'kepala': 5200, 'tangan': 1500, 'lengan': 2200, 'betis': 1000, 'jaket': 4200, 'kemeja': 3000, 'baju': 2200, 'seluar': 1500, 'seluar_but': 1500, 'seluar_pendek': 800, 'but': 1700, 'kasut': 1300, 'kurung': 2600, 'baju_melayu': 2600, 'gigi': 300, 'kening': 120, 'bulu': 240, 'rambut_a': 2200, 'rambut_b': 2200, 'rambut_c': 2200}
FAR = {'kepala': 620, 'tangan': 180, 'lengan': 300, 'betis': 160, 'jaket': 800, 'kemeja': 700, 'baju': 520, 'seluar': 360, 'seluar_but': 360, 'seluar_pendek': 220, 'but': 260, 'kasut': 220, 'kurung': 800, 'baju_melayu': 800, 'kain': 380, 'tudung': 520, 'tudung_askar': 420, 'samping': 200, 'rambut_a': 420, 'rambut_b': 420, 'rambut_c': 420}

# ------------------------------------------------------------------ pack
blob = bytearray(); head = {'bones': BONES, 'unit': 1 / 17000, 'orang': {}}
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o
def pack(m, morphs):
    # one vertex per (position, uv)
    key, V, idx = {}, [], []
    for f, u in zip(m.F, m.FU):
        c = []
        for v, w in zip(f, u):
            q = m.UV[w]; k = (v, round(q[0] * 8192), round(q[1] * 8192))
            if k not in key: key[k] = len(V); V.append((v, q))
            c.append(key[k])
        for a in range(1, len(c) - 1): idx += [c[0], c[a], c[a + 1]]
    vi = np.array([v for v, _ in V]); uv = np.array([q for _, q in V]); W = m.W[vi]; top = np.argsort(-W, axis=1)[:, :4]; ww = np.take_along_axis(W, top, 1); ww /= ww.sum(1)[:, None]
    q = np.round(ww * 255).astype(int); q[:, 0] += 255 - q.sum(1)
    e = {'n': len(V), 'm': int(vi.max()) + 1, 'i': len(idx), 'tex': m.tex, 'uv0': [float(uv.min()), float(np.ptp(uv)) or 1]}
    e['p'] = put(np.round(m.P * 17000).astype('<i2')); e['w'] = put(vi.astype('<u2')); e['uv'] = put(np.round((uv - e['uv0'][0]) / e['uv0'][1] * 65535).astype('<u2'))
    e['j'] = put(top.astype('u1')); e['k'] = put(q.astype('u1')); e['x'] = put(np.array(idx, '<u2')); e['d'] = {}
    for k in morphs:
        if k not in m.D: continue
        d = m.D[k]; nz = np.nonzero(np.abs(d).max(1) > .00025)[0]
        if not len(nz): continue
        e['d'][k] = [put(nz.astype('<u2')), put(np.round(d[nz] * 17000).astype('<i2')), len(nz)]
    return e
FACEP = {'kepala', 'mata', 'kening', 'bulu', 'gigi', 'misai', 'rambut_a', 'rambut_b', 'rambut_c'}
for t in 'LPK':
    p = PEOPLE[t]; o = {'joints': {k: [round(float(x), 5) for x in v] for k, v in p.J.items()}, 'tip': {k: [round(float(x), 5) for x in v] for k, v in p.tip.items()}, 'near': {}, 'far': {}}
    hd = next(m for m in ALL[t] if m.name == 'kepala'); up = hd.P[hd.P[:, 1] > p.J['head'][1] + .08]; o['head'] = {'top': float(up[:, 1].max()), 'min': [float(x) for x in up.min(0)], 'max': [float(x) for x in up.max(0)], 'eye': [float(x) for x in p.o[14598:14670].mean(0)]}
    for m in ALL[t]:
        a = decimate(m, NEAR.get(m.name, 99999)); mo = (FACE_ONLY + EXPR + ['gemuk']) if m.name in FACEP else ['gemuk']
        o['near'][m.name] = pack(a, mo); m.near = a
        if m.name in FAR: m.far = decimate(m, FAR[m.name]); o['far'][m.name] = pack(m.far, (FACE_ONLY if m.name in FACEP else []) + ['gemuk'])
    head['orang'][t] = o
    print(t, 'height', round(o['head']['top'], 3), {m.name: (sum(len(f) - 2 for f in m.near.F)) for m in ALL[t]})
os.makedirs(OUT, exist_ok=True); open(f'{OUT}/orang.bin', 'wb').write(blob); json.dump(head, open(f'{OUT}/orang.json', 'w'), separators=(',', ':')); print('bytes', len(blob), os.path.getsize(f'{OUT}/orang.json'))

if PREV:
    sc = bpy.context.scene; COL = {'kulit': (.62, .4, .28), 'jaket': (.16, .2, .1), 'kemeja': (.5, .55, .7), 'baju': (.75, .75, .72), 'but': (.02, .02, .02), 'kasut': (.1, .1, .11), 'kain': (.35, .08, .2), 'mata': (.9, .9, .9), 'gigi': (.9, .88, .8)}
    def mt(tex, colour=None):
        m = bpy.data.materials.new(tex); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .7; b.inputs['Base Color'].default_value = (*(colour or COL.get(tex, (.03, .025, .02))), 1); return m
    looks = [('L', ['kepala', 'tangan', 'dalam', 'jaket', 'seluar_but', 'but', 'mata', 'kening'], 'near'), ('L', ['kepala', 'lengan', 'betis', 'baju', 'seluar_pendek', 'kasut', 'mata', 'rambut_a', 'kening'], 'near'), ('L', ['kepala', 'tangan', 'kemeja', 'seluar', 'kasut', 'mata', 'rambut_b', 'kening', 'misai'], 'near'), ('L', ['kepala', 'tangan', 'baju_melayu', 'samping', 'seluar', 'kasut', 'mata', 'rambut_a', 'kening'], 'near'),
             ('P', ['kepala', 'tangan', 'kurung', 'kain', 'tudung', 'kasut', 'mata', 'kening'], 'near'), ('P', ['kepala', 'tangan', 'jaket', 'seluar_but', 'but', 'tudung_askar', 'mata', 'kening'], 'near'), ('P', ['kepala', 'lengan', 'baju', 'seluar', 'kasut', 'rambut_a', 'mata', 'kening'], 'near'), ('K', ['kepala', 'lengan', 'baju', 'seluar', 'kasut', 'rambut_a', 'mata', 'kening'], 'near'), ('K', ['kepala', 'tangan', 'kurung', 'kain', 'tudung', 'kasut', 'mata', 'kening'], 'near'), ('L', ['kepala', 'tangan', 'jaket', 'seluar_but', 'but'], 'far'), ('P', ['kepala', 'tangan', 'kurung', 'kain', 'tudung', 'kasut'], 'far')]
    for i, (t, names, lod) in enumerate(looks):
        for m in ALL[t]:
            if m.name in names:
                q = getattr(m, lod, m.near); ob = to_obj(q, (i * 1.05, 0, 0)); ob.data.shade_smooth(); ob.data.materials.append(mt(m.tex, (.06, .07, .1) if m.name.startswith('seluar') and names[2] != 'jaket' else COL['jaket'] if m.name == 'seluar_but' else None))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.7, .78, .85, 1)
    s = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); s.data.energy = 3; s.rotation_euler = (.8, .2, .5); sc.collection.objects.link(s)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); sc.camera = c; c.data.type = 'ORTHO'; sc.render.engine = 'CYCLES'; sc.cycles.samples = 16; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'
    c.rotation_euler = (math.pi / 2, 0, 0); c.location = (5.25, -8, .92); c.data.ortho_scale = 11.8; sc.render.resolution_x = 2000; sc.render.resolution_y = 340; sc.render.filepath = f'{PREV}/badan.png'; bpy.ops.render.render(write_still=True)
    c.location = (1.6, -8, 1.62); c.data.ortho_scale = 4.4; sc.render.resolution_y = 260; c.location = (1.6, -8, 1.6); sc.render.filepath = f'{PREV}/muka1.png'; bpy.ops.render.render(write_still=True)
    c.location = (5.8, -8, 1.45); sc.render.filepath = f'{PREV}/muka2.png'; bpy.ops.render.render(write_still=True)
