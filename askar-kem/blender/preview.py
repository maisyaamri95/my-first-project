"""Renders a check image of each GLB with Cycles:  python preview.py <glb dir> <png dir> [name ...]"""
import bpy, sys, os, math
from mathutils import Vector
src, out = sys.argv[1:3]; names = sys.argv[3:] or sorted(f[:-4] for f in os.listdir(src) if f.endswith('.glb'))
os.makedirs(out, exist_ok=True)
for name in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f'{src}/{name}.glb')
    obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for m in bpy.data.materials:
        m.use_nodes = True; nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); k = m.name.split('.')[0]; k = 'papan' if k.startswith('papan') else k
        vc = nt.nodes.new('ShaderNodeVertexColor'); mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs[0].default_value = 1
        mix.inputs[7].default_value = {'camo': (.17, .2, .09, 1), 'glass': (.03, .06, .07, 1), 'cat': (.45, .04, .03, 1), 'lamp': (1, .95, .8, 1), 'simen': (.38, .37, .34, 1), 'bata': (.4, .15, .08, 1), 'genting': (.34, .1, .05, 1), 'zink': (.7, .72, .73, 1), 'jubin': (.8, .78, .74, 1), 'kayu': (.28, .14, .06, 1), 'paver': (.3, .24, .2, 1), 'papan': (.1, .3, .18, 1)}.get(k, (1, 1, 1, 1))
        for l in list(p.inputs['Base Color'].links): nt.links.remove(l)
        nt.links.new(vc.outputs[0], mix.inputs[6]); nt.links.new(mix.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = {'glass': .08, 'camo': .7}.get(k, .55)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo = Vector(map(min, zip(*pts))); hi = Vector(map(max, zip(*pts))); c = (lo + hi) / 2; R = (hi - lo).length / 2
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .74, .9, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.data.energy = 3.2; s.data.angle = .02; s.rotation_euler = (.75, .15, .9); sc.collection.objects.link(s)
    bpy.ops.mesh.primitive_plane_add(size=R * 40, location=(c.x, c.y, lo.z))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 60; cam.data.clip_start = R * .01
    d = Vector((.8, -1, .45)).normalized(); cam.location = c + d * R * 3.5; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x, sc.render.resolution_y = 720, 480; sc.render.filepath = f'{out}/{name}.png'; sc.view_settings.view_transform = 'AgX'
    bpy.ops.render.render(write_still=True)
