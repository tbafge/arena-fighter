# Blender: bake ambient occlusion of the hair (with the head/body as
# occluders) into a vertex colour, and save it. usage: python leaf_bake.py HAIR.npz BASE.npz OUT_AO.npy
import sys, numpy as np, bpy
hp, base, out = sys.argv[1:4]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
d = np.load(hp)
def mk(name, v, f):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(v).tolist(), [], np.asarray(f).tolist()); me.update()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    mat = bpy.data.materials.new(name + 'm'); mat.use_nodes = True; me.materials.append(mat)
    return ob
b = np.load(base, allow_pickle=True)
keep = np.isin(b['reg'], ['head', 'neck', 'torso', 'arm'])
loc = -np.ones(len(b['p']), int); loc[keep] = np.arange(keep.sum())
bf = b['faces'].astype(int); bf = bf[(loc[bf] >= 0).all(1)]
body = mk('body', b['p'][keep], loc[bf])
hair = mk('hair', d['v'], d['f'])
me = hair.data
ca = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
me.color_attributes.active_color = ca
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 96
w = bpy.data.worlds.new('W'); sc.world = w; w.light_settings.distance = 2.0
sc.render.bake.target = 'VERTEX_COLORS'
for o in sc.objects: o.select_set(False)
hair.select_set(True); bpy.context.view_layer.objects.active = hair
bpy.ops.object.bake(type='AO')
arr = np.zeros(len(me.vertices) * 4, np.float32)
me.color_attributes['ao'].data.foreach_get('color', arr)
ao = arr.reshape(-1, 4)[:, 0]
np.save(out, ao)
print('ao', ao.min(), ao.mean(), ao.max())
