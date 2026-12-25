"""Tropical trees: near models (bark tubes + leaf cards) as GLB, and a far-away picture of each one rendered with Cycles.
   python blender/pokok.py <raw glb dir> <tekstur dir> [preview.png]"""
import bpy, sys, os, math, numpy as np
from mathutils import Vector
out, tek = sys.argv[1:3]; os.makedirs(out, exist_ok=True); UP = np.array([0., 0, 1])
class T:
    def __init__(s, seed): s.r = np.random.default_rng(seed); s.V, s.F, s.UV, s.N, s.C, s.M = [], [], [], [], [], []
    def quad(s, p, uv, n, c, m):
        b = len(s.V); s.V += [tuple(q) for q in p]; s.F.append(tuple(range(b, b + len(p)))); s.UV += uv; s.N += [tuple(q) for q in n]; s.C += c if isinstance(c, list) else [c] * len(p); s.M.append(m)
    def tube(s, pts, rad, k=7, col=(1, 1, 1), vs=.35, u=1.):
        """bark along a polyline"""
        pts = [np.array(p, float) for p in pts]; rings = []; L = 0
        for i, p in enumerate(pts):
            d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a); L += np.linalg.norm(p - pts[i - 1]) if i else 0
            rings.append([(p + rad[i] * (math.cos(t) * a + math.sin(t) * b), math.cos(t) * a + math.sin(t) * b, L * vs) for t in np.linspace(0, math.tau, k + 1)])
        for A, B in zip(rings, rings[1:]):
            for j in range(k):
                q = [A[j], A[j + 1], B[j + 1], B[j]]; s.quad([x[0] for x in q], [(j / k * u, A[j][2]), ((j + 1) / k * u, A[j][2]), ((j + 1) / k * u, B[j][2]), (j / k * u, B[j][2])], [x[1] for x in q], col, 0)
    def card(s, c, size, cell, centre, up=.35, tilt=None, shade=None):
        """a leafy card; its normals point away from the crown centre, which lights the crown as one soft volume"""
        r = s.r; n = np.array(c) - centre; n = n / (np.linalg.norm(n) + 1e-6); f = n + r.normal(size=3) * .55; f[2] += .3; f /= np.linalg.norm(f); a = np.cross(f, r.normal(size=3)); a /= np.linalg.norm(a); b = np.cross(f, a); u0, v0 = (cell % 2) * .5, .5 - (cell // 2) * .5
        k = shade if shade is not None else 1; col = tuple(np.clip(np.array([1, 1, .96]) * k * (.86 + .28 * r.random()), 0, 1)); h = size / 2; nn = n * (1 - up) + UP * up; nn /= np.linalg.norm(nn)
        # a slightly cupped card: four corners pushed back
        P = [np.array(c) + a * x * h + b * y * h - f * h * .22 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; m = np.array(c) + f * h * .1; UVc = [(u0, v0), (u0 + .5, v0), (u0 + .5, v0 + .5), (u0, v0 + .5)]
        for i in range(4): j = (i + 1) % 4; s.quad([P[i], P[j], m], [UVc[i], UVc[j], (u0 + .25, v0 + .25)], [nn] * 3, col, 1)
    def frond(s, o, az, el, L, w, cell, droop, seg=5, fold=.35, shade=1., twist=0.):
        """an arching palm frond or banana leaf, folded along the midrib"""
        d = np.array([math.cos(az), math.sin(az), 0]); sd = np.array([-math.sin(az), math.cos(az), 0]); p = np.array(o, float); a = el; pts = []; u0, v0 = (cell % 2) * .5, .5 - (cell // 2) * .5
        for i in range(seg + 1):
            t = i / seg; f = d * math.cos(a) + UP * math.sin(a); n = -d * math.sin(a) + UP * math.cos(a); pts.append((p.copy(), n, t, sd * math.cos(twist * t) + n * math.sin(twist * t))); p = p + f * L / seg; a -= droop * (.4 + 1.2 * t) / seg * 1.6
        for (p0, n0, t0, s0), (p1, n1, t1, s1) in zip(pts, pts[1:]):
            for g in (-1, 1):
                e0, e1 = p0 + s0 * g * w / 2 - n0 * w * fold, p1 + s1 * g * w / 2 - n1 * w * fold; uu = u0 + .25 + g * .245; c0, c1 = [tuple([shade * (.72 + .3 * t)] * 3) for t in (t0, t1)]; nl0, nl1 = n0 * .8 + s0 * g * .35 + UP * .3, n1 * .8 + s1 * g * .35 + UP * .3
                s.quad([p0, e0, e1, p1], [(u0 + .25, v0 + t0 * .5), (uu, v0 + t0 * .5), (uu, v0 + t1 * .5), (u0 + .25, v0 + t1 * .5)], [n0 * .7 + UP * .5, nl0, nl1, n1 * .7 + UP * .5], [c0, c0, c1, c1], 1)
    def branch(s, p, d, L, r0, depth, tips, spread=.7, up=.12, kids=3, k=6, col=(1, 1, 1), wob=.12, shrink=.68):
        r = s.r; pts, rad = [np.array(p, float)], [r0]; d = np.array(d, float); d /= np.linalg.norm(d); n = 4
        for i in range(n): d = d + r.normal(size=3) * wob; d[2] += up; d /= np.linalg.norm(d); pts.append(pts[-1] + d * L / n); rad.append(r0 * (1 - .42 * (i + 1) / n))
        s.tube(pts, rad, max(3, k), col)
        if depth == 0: tips.append((pts[-1], d)); tips.append((pts[-2], d)); return
        for j in range(kids):
            a = j / kids * math.tau + r.random() * 1.2; q = np.cross(d, [0, 0, 1.] if abs(d[2]) < .95 else [1., 0, 0]); q /= np.linalg.norm(q); w = np.cross(d, q); nd = d * math.cos(spread) + (q * math.cos(a) + w * math.sin(a)) * math.sin(spread)
            s.branch(pts[-1] if j else pts[-1], nd, L * shrink * (.8 + .4 * r.random()), rad[-1] * .72, depth - 1, tips, spread, up, kids, k - 2, col, wob, shrink)
        if depth > 1: tips.append((pts[-1], d))
    def mesh(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata(s.V, [], s.F); uv = me.uv_layers.new(name='UVMap'); ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
        for i, l in enumerate(me.loops): uv.data[i].uv = s.UV[l.vertex_index]; ca.data[i].color = (*s.C[l.vertex_index], 1)
        for n in ('batang', 'daun'): me.materials.append(bpy.data.materials.get(n) or bpy.data.materials.new(n))
        for p, m in zip(me.polygons, s.M): p.material_index = m; p.use_smooth = True
        nn = np.array(s.N); nn /= np.linalg.norm(nn, axis=1, keepdims=True); me.normals_split_custom_set([tuple(nn[l.vertex_index]) for l in me.loops]); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
BK, PALE, GREY = (.26, .2, .14), (.5, .44, .35), (.36, .32, .26)
def crown(t, tips, cell, size, n, spread, centre, flat=1.):
    for p, d in tips:
        for _ in range(n):
            q = np.array(p) + t.r.normal(size=3) * spread * [1, 1, .55 * flat]; rad = np.linalg.norm((q - centre) * [1, 1, 1.4]); t.card(q, size * (.75 + .5 * t.r.random()), cell, centre, shade=np.clip(.6 + .06 * rad + .05 * (q[2] - centre[2]), .55, 1.05))
def hujan():
    t = T(4); tips = []; t.tube([(0, 0, -.2), (0, 0, .5), (.05, .05, 2.4), (.1, 0, 3.6)], [.66, .46, .38, .36], 10, BK)
    for j in range(7): a = j / 7 * math.tau + .3; t.branch((.1, 0, 3.3), (math.cos(a) * .8, math.sin(a) * .8, .85), 3.4, .2, 2, tips, .5, .05, 2, 6, BK, .1, .74)
    t.branch((.1, 0, 3.5), (0, 0, 1), 2.8, .2, 2, tips, .6, .05, 2, 6, BK, .1, .7)
    crown(t, tips, 0, 2.9, 2, .7, np.array([0, 0, 5.2]), .7); return t
def rimba_a():
    t = T(8); tips = []
    for j in range(6): # buttress roots
        a = j / 6 * math.tau; d = np.array([math.cos(a), math.sin(a), 0]); b = np.array([-d[1], d[0], 0]); 
        for g in (-1, 1): t.quad([d * .3 + b * g * .06 + UP * 2.6, d * .3 + b * g * .06, d * 1.5 + b * g * .03], [(0, .9), (0, 0), (.6, 0)], [b * g] * 3, PALE, 0)
    t.tube([(0, 0, -.2), (0, 0, 2), (.1, .1, 8), (0, .2, 15)], [.5, .4, .32, .26], 9, PALE)
    for j in range(5): a = j / 5 * math.tau; t.branch((0, .2, 13.6 + (j % 3) * .8), (math.cos(a), math.sin(a), .7), 3.0, .14, 2, tips, .6, .1, 2, 5, PALE, .12, .7)
    crown(t, tips, 1, 2.4, 2, .7, np.array([0, .2, 16.2])); return t
def rimba_b():
    t = T(15); tips = []; t.tube([(0, 0, -.2), (0, 0, 1), (.2, 0, 4), (.1, .3, 7)], [.3, .24, .2, .16], 7, BK)
    for j in range(7): a = j * 2.4; t.branch((.15, .15, 3.6 + j * .55), (math.cos(a), math.sin(a), .5), 2.2, .09, 1, tips, .7, .1, 3, 5, BK, .14, .7)
    crown(t, tips, 1, 2.0, 2, .6, np.array([0, .2, 6.2])); return t
def getah():
    t = T(21); tips = []; t.tube([(0, 0, -.2), (0, 0, 1), (.08, .05, 3.6)], [.2, .16, .14], 7, PALE)
    for j in range(3): a = j / 3 * math.tau; t.branch((.08, .05, 3.4), (math.cos(a) * .5, math.sin(a) * .5, 1), 2.8, .1, 2, tips, .42, .12, 2, 5, PALE, .1, .72)
    crown(t, tips, 1, 1.8, 4, .75, np.array([0, 0, 7.2])); return t
def sawit():
    t = T(33); H = 5.2; t.tube([(0, 0, -.2), (0, 0, .4), (0, 0, H * .6), (0, 0, H)], [.42, .34, .33, .4], 9, (.3, .24, .17))
    for k in range(90): # old frond bases spiral up the trunk
        z = .4 + k / 90 * (H - .4); a = k * 2.39996; d = np.array([math.cos(a), math.sin(a), 0]); b = np.array([-d[1], d[0], 0]); o = d * .3 + UP * z
        t.quad([o - b * .1, o + b * .1, o + d * .22 + UP * .3], [(0, 0), (.2, 0), (.1, .3)], [d + UP * .3] * 3, (.34, .27, .17) if k % 3 else (.22, .24, .13), 0)
    for k in range(34): f = k / 34; t.frond((0, 0, H + .15), k * 2.39996, 1.45 - 1.75 * f, 4.2 - .6 * (f < .2), 1.7, 2, 1.0 + .5 * f, 5, .2, 1 - .25 * f)
    return t
def kelapa():
    t = T(41); pts = [(math.sin(z / 9 * 1.5) * 1.3, 0, z) for z in np.linspace(-.2, 9.4, 9)]; t.tube(pts, [.26, .19, .16, .15, .145, .14, .135, .13, .16], 8, GREY, 1.2); top = np.array(pts[-1])
    for k in range(9): a = k * 2.4; o = top + np.array([math.cos(a) * .26, math.sin(a) * .26, -.22 - .1 * (k % 2)]); t.tube([o + UP * .13, o + UP * .05, o - UP * .07, o - UP * .13], [.02, .12, .11, .02], 6, (.33, .38, .12))
    for k in range(22): f = k / 22; t.frond(top + UP * .1, k * 2.39996, 1.35 - 1.7 * f, 3.6, 1.25, 2, 1.25, 5, .22, 1 - .2 * f, .25)
    return t
def pisang():
    t = T(52)
    for x, y, h, n in ((0, 0, 2.5, 8), (.8, .3, 1.9, 7), (-.4, .75, 1.4, 6)):
        t.tube([(x, y, -.1), (x, y, h * .5), (x + .03, y, h)], [.16, .13, .08], 7, (.42, .46, .22))
        for k in range(n): t.frond((x, y, h - .1), k * 2.39996 + x, 1.35 - .85 * k / n, 1.9 * (.75 + h / 9), .62, 3, .95 + .1 * k, 5, .16, 1 - .05 * k, .2 * (-1) ** k)
    return t
def buluh():
    t = T(63); tips = []
    for k in range(26):
        a, q = t.r.random() * math.tau, t.r.random() ** .6; b = np.array([math.cos(a), math.sin(a), 0]); H = 6 + 3 * t.r.random(); lean = .5 + 2.2 * q; pts = [b * q * .9 + b * lean * (max(z, 0) / H) ** 2.2 + UP * z for z in np.linspace(-.1, H, 5)]; t.tube(pts, [.05, .05, .045, .035, .012], 5, (.5, .52, .2) if k % 4 else (.62, .55, .26), 1.5)
        for z in (2, 3, 4): tips.append((pts[z], b)); tips.append(((pts[z] + pts[z - 1]) / 2, b))
    crown(t, tips, 0, 1.35, 1, .5, np.array([0, 0, 3.5])); return t
ALL = dict(hujan=hujan, rimba_a=rimba_a, rimba_b=rimba_b, getah=getah, sawit=sawit, kelapa=kelapa, pisang=pisang, buluh=buluh)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(n, img=None):
    m = bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
    if not img: nt.links.new(vc.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0]); return
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(img)); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(vc.outputs[0], mx.inputs[6]); nt.links.new(t.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], d.inputs[0])
    tr = nt.nodes.new('ShaderNodeBsdfTransparent'); ms = nt.nodes.new('ShaderNodeMixShader'); g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .45; nt.links.new(t.outputs[1], g.inputs[0]); nt.links.new(g.outputs[0], ms.inputs[0]); nt.links.new(tr.outputs[0], ms.inputs[1]); nt.links.new(d.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], o.inputs[0])
obs = {}; info = {}
for n, f in ALL.items():
    t = f(); ob = t.mesh(n); obs[n] = ob; v = np.array(t.V); size = max(v[:, 2].max(), 2 * np.abs(v[:, :2]).max()) * 1.03; info[n] = round(float(size), 2)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    for m in ('batang', 'daun'): bpy.data.materials[m].use_nodes = False
    bpy.ops.export_scene.gltf(filepath=f'{out}/pokok_{n}.glb', export_format='GLB', use_selection=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_materials='EXPORT'); print('##', n, sum(len(q) - 2 for q in t.F), 'tris', info[n])
for o in obs.values(): bpy.context.view_layer.objects.active = o; bpy.ops.mesh.customdata_custom_splitnormals_clear()
mat('batang'); mat('daun', f'{tek}/daun.webp')
sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 24; sc.cycles.max_bounces = 3; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.25
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.clip_end = 200; sc.render.resolution_x = sc.render.resolution_y = 512
from PIL import Image, ImageFilter
atlas = Image.new('RGBA', (2048, 1024))
for k, n in enumerate(ALL):
    for q, o in obs.items(): o.hide_render = q != n
    s = info[n]; cam.data.ortho_scale = s; cam.location = (0, -60, s / 2); cam.rotation_euler = (math.pi / 2, 0, 0); sc.render.filepath = f'{out}/_{n}.png'; bpy.ops.render.render(write_still=True); atlas.paste(Image.open(f'{out}/_{n}.png'), ((k % 4) * 512, (k // 4) * 512))
a = np.asarray(atlas).astype(float) / 255; rgb, al = a[..., :3] * a[..., 3:], a[..., 3:]; acc = rgb.copy(); wa = al.copy()
for r in (2, 5, 12, 30, 70):
    b = lambda z: np.asarray(Image.fromarray((np.clip(z, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
    bc, ba = b(rgb), b(al[..., 0])[..., None]; fill = (wa < .02) & (ba > .012); acc = np.where(fill, bc / np.maximum(ba, 1e-3), acc); wa = np.where(fill, 1, wa)
Image.fromarray((np.clip(np.concatenate([np.where(al > .02, a[..., :3], acc), al], -1), 0, 1) * 255).astype(np.uint8)).save(f'{tek}/jauh.webp', quality=82, alpha_quality=88, method=6, exact=True)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/world/pokokData.ts'), 'w').write('// written by blender/pokok.py: the width (= height) in metres of each far-away picture, in atlas order\nexport const POKOK = ' + str(info).replace("'", '') + ' as const;\n')
if len(sys.argv) > 3: atlas.resize((1600, 800)).save(sys.argv[3])
print('jauh', os.path.getsize(f'{tek}/jauh.webp') // 1024, 'KB')
