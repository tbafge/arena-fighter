# Blender preview of base body vs morph. usage: bvenv/bin/python body_preview.py base0.npz morph.npz out.png
import sys, math, numpy as np, bpy
base, morph, outp = sys.argv[-3:]
b = np.load(base, allow_pickle=True); m = np.load(morph)
P0, F, REG = b['p'], b['faces'].astype(int), b['reg']
keep = ~np.isin(REG, ['leg'])
fm = keep[F].all(1)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
mat = bpy.data.materials.new('skin'); mat.use_nodes = True
bs = mat.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value = (0.9, 0.66, 0.55, 1); bs.inputs['Roughness'].default_value = 0.55
root = bpy.data.objects.new('Root', None); sc.collection.objects.link(root); root.rotation_euler = (math.pi / 2, 0, 0)
for i, P in enumerate((P0, m['p'])):
    me = bpy.data.meshes.new(f'b{i}'); me.from_pydata((P + [i * 60 - 30, 0, 0]).tolist(), [], F[fm].tolist()); me.update()
    me.materials.append(mat)
    for poly in me.polygons: poly.use_smooth = True
    ob = bpy.data.objects.new(f'b{i}', me); sc.collection.objects.link(ob); ob.parent = root
cam = bpy.data.cameras.new('C'); cam.type = 'ORTHO'; cam.ortho_scale = 120
co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co
for e, r in ((3.0, (0.8, 0.1, 0.5)), (1.0, (1.1, 0, -2.3))):
    l = bpy.data.lights.new('L', 'SUN'); l.energy = e; lo = bpy.data.objects.new('L', l); sc.collection.objects.link(lo); lo.rotation_euler = r
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.3, 0.32, 0.38, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24
sc.render.resolution_x, sc.render.resolution_y = 900, 760
import os; stem, ext = os.path.splitext(outp)
for i, yaw in enumerate((0, 35, 180)):
    a = math.radians(yaw); co.location = (300 * math.sin(a), -300 * math.cos(a), -2); co.rotation_euler = (math.pi / 2, 0, a)
    sc.render.filepath = f'{stem}-{i}{ext}'; bpy.ops.render.render(write_still=True)
