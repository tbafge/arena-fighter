# Blender beauty render of the textured Tang Vest v2 on the sculpted body.
import sys, math, os, numpy as np, bpy
from PIL import Image
import json
D, BASE, MORPH, OUT, CODES, PAL = sys.argv[-6:]
d = np.load(D + '/garment.npz', allow_pickle=True); b = np.load(BASE, allow_pickle=True); m = np.load(MORPH)
# dye the atlas the way the game shader does, with a sample palette
atlas = np.asarray(Image.open(D + '/atlas.jpg')).astype(np.float32) / 255
part = np.asarray(Image.open(D + '/parts.png')).astype(int) // 8
code = {int(k_): v_ for k_, v_ in json.loads(CODES).items()}
hexc = lambda h_: tuple(int(h_[i:i + 2], 16) / 255 for i in (1, 3, 5))
pal = {int(k_): hexc(v_) for k_, v_ in json.loads(PAL).items()}
trim = np.array([0.85, 0.66, 0.26])
tint = np.zeros_like(atlas)
for p, c in code.items():
    tint[part == p] = pal[c]
val = atlas.max(-1); r, g, bb = atlas[..., 0], atlas[..., 1], atlas[..., 2]
sm = lambda a, b_, x: np.clip((x - a) / (b_ - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b_ - a), 0, 1))
gold = sm(.06, .2, r - bb) * sm(.28, .5, val) * sm(.46, .74, g / np.maximum(r, .01))
mask = (1 - sm(.6, .82, val)) * (1 - gold)
relief = np.clip((val - .24) * 1.15, -.22, .32)
dyed = tint * (.86 + .95 * relief)[..., None] + (.035 + .2 * np.maximum(relief, 0))[..., None]
col = atlas * 1.05 * (1 - mask[..., None]) + dyed * mask[..., None]
col = col * (1 - gold[..., None]) + (trim * (.55 + val * .95)[..., None] + atlas * .08) * gold[..., None]
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(D + '/preview_atlas.png')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
root = bpy.data.objects.new('Root', None); sc.collection.objects.link(root); root.rotation_euler = (math.pi / 2, 0, 0)
img = bpy.data.images.load(D + '/preview_atlas.png')
mat = bpy.data.materials.new('cloth'); mat.use_nodes = True; nt = mat.node_tree
bs = nt.nodes['Principled BSDF']; tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = img
nt.links.new(tx.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 0.75
V, T, UV = d['v'], d['t'], d['uv']
me = bpy.data.meshes.new('Tang'); me.from_pydata(V.tolist(), [], T.tolist()); me.update()
uvl = me.uv_layers.new(name='UV')
li = np.array([l.vertex_index for l in me.loops]); u = UV[li].copy(); u[:, 1] = 1 - u[:, 1]
uvl.data.foreach_set('uv', u.astype(np.float32).ravel())
me.materials.append(mat)
for p in me.polygons: p.use_smooth = True
ob = bpy.data.objects.new('Tang', me); sc.collection.objects.link(ob); ob.parent = root
vis = ~d['covered']; F = b['faces'].astype(int); fm = vis[F].all(1)
skin = bpy.data.materials.new('skin'); skin.use_nodes = True
skin.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.92, 0.68, 0.56, 1)
mb = bpy.data.meshes.new('Body'); mb.from_pydata(m['p'].tolist(), [], F[fm].tolist()); mb.update(); mb.materials.append(skin)
for p in mb.polygons: p.use_smooth = True
bo = bpy.data.objects.new('Body', mb); sc.collection.objects.link(bo); bo.parent = root
ZOOM = float(os.environ.get('ZOOM', 1)); CY = float(os.environ.get('CY', 62))
cam = bpy.data.cameras.new('C'); cam.type = 'ORTHO'; cam.ortho_scale = 160 / ZOOM
co = bpy.data.objects.new('C', cam); sc.collection.objects.link(co); sc.camera = co
for e, rot in ((3.2, (0.85, 0.15, 0.55)), (1.1, (1.2, 0, -2.4))):
    l = bpy.data.lights.new('L', 'SUN'); l.energy = e; lo = bpy.data.objects.new('L', l); sc.collection.objects.link(lo); lo.rotation_euler = rot
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.33, 0.35, 0.41, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.render.resolution_x, sc.render.resolution_y = 560, 900
stem, ext = os.path.splitext(OUT)
for i, yaw in enumerate((0, 35, 90, 180)):
    a = math.radians(yaw); co.location = (300 * math.sin(a), -300 * math.cos(a), -CY); co.rotation_euler = (math.pi / 2, 0, a)
    sc.render.filepath = f'{stem}-{i}{ext}'; bpy.ops.render.render(write_still=True)
