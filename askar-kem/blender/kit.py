"""Modelling helpers for the Askar assets. Coordinates are the GAME's: x right, y up, z forward (metres).
Every part joins one of a few materials, so a whole vehicle draws in about four calls:
  camo   the game's vehicle camouflage, tinted by vertex colour
  solid  plain paint / rubber / steel: the colour is in the vertex colours
  glass, lamp
  cat    civilian paint, tinted per vehicle in the game
Ambient occlusion is baked with Cycles into the vertex colours (that is what gives panels and gaps their depth)."""
import bpy, bmesh, math
from mathutils import Matrix, Vector

BLACK, STEEL, RUBBER, DARK = (.018, .018, .017), (.075, .08, .075), (.02, .02, .02), (.03, .034, .026)
OLIVE, CANVAS, RIM, WOOD = (.10, .125, .06), (.085, .10, .045), (.07, .085, .045), (.22, .13, .06)
RED, WHITE, ORANGE, BRASS, SAND, GREY = (.45, .02, .02), (.75, .75, .7), (.75, .2, .02), (.55, .38, .12), (.42, .34, .2), (.32, .32, .3)

TEX = ('dinding', 'simen', 'bata', 'genting', 'zink', 'jubin', 'kayu', 'paver', 'kain', 'papan')  # tiled textures (blender/tekstur.py), tinted by vertex colour
SHOW = dict(dinding=(1, 1, 1), simen=(.38, .37, .34), bata=(.4, .15, .08), genting=(.34, .1, .05), zink=(.7, .72, .73), jubin=(.8, .78, .74), kayu=(.28, .14, .06), paver=(.3, .24, .2), kain=(1, 1, 1), papan=(.1, .3, .18))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in TEX: bpy.data.materials.new(n).diffuse_color = (*SHOW[n], 1)
    for n in ('camo', 'solid', 'glass', 'lamp', 'cat'):
        m = bpy.data.materials.new(n)
        m.diffuse_color = {'camo': (.14, .18, .08, 1), 'solid': (.3, .3, .3, 1), 'glass': (.05, .1, .12, 1), 'lamp': (1, .95, .8, 1), 'cat': (.5, .05, .04, 1)}[n]

G2B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # game -> Blender axes

class Node:
    """one exported object (a body, a turret, a wheel ...) with its own pivot"""
    def __init__(self, name, pivot=(0, 0, 0), parent=None):
        self.name, self.pivot, self.parent, self.parts = name, Vector(pivot), parent, []

    def _add(self, bm, mat, col, bevel, seg, pos, rot, smooth):
        me = bpy.data.meshes.new(self.name)
        rx, ry, rz = rot
        M = Matrix.Translation(Vector(pos)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(ob)
        me.materials.append(bpy.data.materials[mat])
        if bevel:
            b = ob.modifiers.new('bevel', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(35); b.harden_normals = False
        dg = bpy.context.evaluated_depsgraph_get()
        out = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob)
        out.transform(G2B @ M)
        for p in out.polygons: p.use_smooth = smooth
        self.parts.append((out, col if mat == 'solid' or mat in TEX else (1, 1, 1)))
        return self

    def box(self, w, h, d, pos, mat='camo', col=(1, 1, 1), bevel=.025, seg=2, rot=(0, 0, 0), taper=None):
        """taper=(sx, sz): scale of the top face"""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            t = taper if taper and v.co.y > 0 else (1, 1)
            v.co = Vector((v.co.x * w * t[0], v.co.y * h, v.co.z * d * t[1]))
        return self._add(bm, mat, col, min(bevel, w * .4, h * .4, d * .4), seg, pos, rot, True)

    def cyl(self, r, l, pos, axis='x', mat='solid', col=STEEL, n=20, r2=None, bevel=.008, rot=(0, 0, 0)):
        bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=l)
        R = {'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'z': Matrix.Identity(4)}[axis]
        bm.transform(R)
        return self._add(bm, mat, col, min(bevel, r * .3, l * .3), 1, pos, rot, True)

    def hull(self, prof, width, mat='camo', col=(1, 1, 1), bevel=.04, pos=(0, 0, 0), rot=(0, 0, 0)):
        """side profile [(z, y, width scale)] stretched across x; the scale lets armour plates slope inwards"""
        bm = bmesh.new(); L, R = [], []
        for p in prof:
            z, y, s = p if len(p) == 3 else (*p, 1)
            L.append(bm.verts.new((-width / 2 * s, y, z))); R.append(bm.verts.new((width / 2 * s, y, z)))
        bm.faces.new(L); bm.faces.new(R[::-1])
        for i in range(len(prof)):
            j = (i + 1) % len(prof); bm.faces.new((L[i], L[j], R[j], R[i]))
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bmesh.ops.join_triangles(bm, faces=[f for f in bm.faces if len(f.verts) == 3], angle_face_threshold=.02, angle_shape_threshold=3.2)
        return self._add(bm, mat, col, bevel, 2, pos, rot, True)

    def lathe(self, prof, pos, axis='x', mat='solid', col=RUBBER, n=32, rot=(0, 0, 0), smooth=True):
        """profile [(radius, along)] spun around the axis"""
        bm = bmesh.new(); rings = []
        for r, a in prof:
            rings.append([bm.verts.new((r * math.cos(k / n * math.tau), r * math.sin(k / n * math.tau), a)) for k in range(n)] if r > 1e-4 else [bm.verts.new((0, 0, a))])
        for A, B in zip(rings, rings[1:]):
            for k in range(n):
                k2 = (k + 1) % n
                vs = [A[k % len(A)], A[k2 % len(A)], B[k2 % len(B)], B[k % len(B)]]
                u = list(dict.fromkeys(vs))
                if len(u) > 2: bm.faces.new(u)
        R = {'x': Matrix.Rotation(math.pi / 2, 4, 'Y'), 'y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'z': Matrix.Identity(4)}[axis]
        bm.transform(R)
        return self._add(bm, mat, col, 0, 1, pos, rot, smooth)

    def tube(self, pts, r, mat='solid', col=STEEL, n=8):
        for a, b in zip(pts, pts[1:]):
            a, b = Vector(a), Vector(b); d = b - a
            bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length)
            bm.transform(Matrix.Translation((a + b) / 2) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
            self._add(bm, mat, col, 0, 1, (0, 0, 0), (0, 0, 0), True)
        return self

    def mesh(self, verts, faces, mat='dinding', col=(1, 1, 1), pos=(0, 0, 0), rot=(0, 0, 0), bevel=0, smooth=False):
        bm = bmesh.new(); vs = [bm.verts.new(v) for v in verts]
        for f in faces: bm.faces.new([vs[i] for i in f])
        return self._add(bm, mat, col, bevel, 1, pos, rot, smooth)

    def ball(self, r, pos, mat='solid', col=WHITE, sc=(1, 1, 1), n=16, rot=(0, 0, 0)):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n // 2), radius=r); bm.transform(Matrix.Rotation(-math.pi / 2, 4, 'X'))
        for v in bm.verts: v.co = Vector((v.co.x * sc[0], v.co.y * sc[1], v.co.z * sc[2]))
        return self._add(bm, mat, col, 0, 1, pos, rot, True)

    def build(self):
        """join the parts, box-project the UVs in metres, and return the Blender object"""
        obs = []
        for me, col in self.parts:
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER')
            for i in range(len(a.data)): a.data[i].color = (*col, 1)
            uv = me.uv_layers.new(name='UVMap'); slope = me.materials[0].name in ('genting', 'zink'); lo = [min((v.co[k] for v in me.vertices), default=0) for k in range(3)]; hi = [max((v.co[k] for v in me.vertices), default=1) for k in range(3)]
            for p in me.polygons:
                if slope and .25 < p.normal.z < .995: # rows of tiles run level, courses run down the slope
                    h = Vector((p.normal.x, p.normal.y, 0)).normalized()
                    for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = ((c.y * h.x - c.x * h.y) * .28, -(c.x * h.x + c.y * h.y) / p.normal.z * .28)
                    continue
                if self.name.startswith('papan'): # sign boards show one whole picture
                    ax = max(range(3), key=lambda k: abs(p.normal[k])); a = 0 if ax != 0 else 1; sg = 1 if (ax == 1 and p.normal.y < 0) or (ax == 0 and p.normal.x > 0) else -1
                    for li in p.loop_indices: c = me.vertices[me.loops[li].vertex_index].co; q = (c[a] - lo[a]) / max(1e-4, hi[a] - lo[a]); uv.data[li].uv = (q if sg > 0 else 1 - q, (c.z - lo[2]) / max(1e-4, hi[2] - lo[2]))
                    continue
                ax = max(range(3), key=lambda k: abs(p.normal[k])); u, v = [(1, 2), (0, 2), (0, 1)][ax]
                for li in p.loop_indices:
                    c = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = (c[u] * .28, c[v] * .28)
            o = bpy.data.objects.new(self.name, me); bpy.context.collection.objects.link(o); obs.append(o)
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1: bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active; o.name = self.name
        # crisp creases, soft bevels
        m = o.modifiers.new('sharp', 'EDGE_SPLIT'); m.split_angle = math.radians(42)
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True
        for x in ('sharp', 'wn'): bpy.ops.object.modifier_apply(modifier=x)
        # move the origin to the pivot
        pv = G2B @ self.pivot; o.data.transform(Matrix.Translation(-pv)); o.location = pv
        self.ob = o
        return o

def split_long(o, L):
    """cut long edges, so baked shade stays near its corner"""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(5):
        es = [e for e in bm.edges if e.calc_length() > L]
        if not es: break
        bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free()

def bake_ao(obs, dist=1.1, strength=.85, samples=48, ground=True):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.render.threads_mode = 'AUTO'
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist
    gp = None
    if ground:
        bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); gp = bpy.context.object
    for o in obs:
        base = o.data.color_attributes['Col']; ao = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'CORNER')
        o.data.color_attributes.active_color = ao
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        base = o.data.color_attributes['Col']; ao = o.data.color_attributes['AO']
        # average the bake over the corners that share a vertex, to hide sampling noise
        acc = {}
        for l, d in zip(o.data.loops, ao.data): acc.setdefault(l.vertex_index, []).append(d.color[0])
        for i, l in enumerate(o.data.loops):
            k = 1 - strength * (1 - sum(acc[l.vertex_index]) / len(acc[l.vertex_index])); c = base.data[i].color
            base.data[i].color = (c[0] * k, c[1] * k, c[2] * k, 1)
        o.data.color_attributes.remove(o.data.color_attributes['AO'])
        o.data.color_attributes.active_color = o.data.color_attributes['Col']; o.data.color_attributes.render_color_index = 0
    if gp: bpy.data.objects.remove(gp)

def finish(name, nodes, out, split=0, **ao):
    obs = [n.build() for n in nodes]
    if split: [split_long(o, split) for o in obs if not o.name.startswith('papan')]
    bake_ao(obs, **ao)
    by = {n.name: n for n in nodes}
    for n in nodes:
        if n.parent:
            n.ob.parent = by[n.parent].ob; n.ob.location = (G2B @ n.pivot) - (G2B @ by[n.parent].pivot)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{out}/{name}.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_materials='EXPORT')
    tris = sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
    print(f'## {name}: {tris} tris, {len(obs)} nodes', flush=True)
