# Render a hair mesh (npz: p/idx or v/t) on the head, each connected piece in
# its own colour, Workbench. usage: blender-python hair_view.py HAIR.npz BASE.npz OUT_PREFIX [tone]
import sys, numpy as np, bpy, math
hp, base, out = sys.argv[1:4]
mode = sys.argv[4] if len(sys.argv) > 4 else 'pieces'
d = np.load(hp)
V = d['p'] if 'p' in d.files else d['v']
F = d['idx'] if 'idx' in d.files else (d['f'] if 'f' in d.files else d['t'])
tone = d['t'] if 'p' in d.files else (d['tone'] if 'tone' in d.files else np.zeros(len(V)))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def mk(name, v, f, cols=None):
    me = bpy.data.meshes.new(name)
    vv = np.c_[v[:, 0], -v[:, 2], v[:, 1]]   # game (x,y up,z fwd) -> blender (x, -z, y)... z up
    me.from_pydata(vv.tolist(), [], np.asarray(f).tolist()); me.update()
    if cols is not None:
        ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
        ca.data.foreach_set('color', np.c_[cols, np.ones(len(cols))].astype(np.float32).ravel())
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob
b = np.load(base, allow_pickle=True)
keep = np.isin(b['reg'], ['head', 'neck', 'torso'])
loc = -np.ones(len(b['p']), int); loc[keep] = np.arange(keep.sum())
bf = b['faces'].astype(int); bf = bf[(loc[bf] >= 0).all(1)]
mk('body', b['p'][keep], loc[bf], np.tile([0.95, 0.78, 0.7], (keep.sum(), 1)))
N = len(V)
# connected pieces (union-find, no scipy inside Blender's python)
par = np.arange(N)
def find(a):
    while par[a] != a:
        par[a] = par[par[a]]; a = par[a]
    return a
for a, b_ in np.r_[F[:, [0, 1]], F[:, [1, 2]]]:
    ra, rb = find(a), find(b_)
    if ra != rb: par[ra] = rb
lab0 = np.array([find(i) for i in range(N)]); _, lab = np.unique(lab0, return_inverse=True); nc = lab.max() + 1
rng = np.random.default_rng(3)
if mode == 'pieces':
    pal = rng.uniform(0.15, 1.0, (nc, 3)); cols = pal[lab]
else:
    g = 0.35 + 0.65 * (tone + 0.3) / 0.6; cols = np.c_[g * 0.45, g * 0.4, g * 0.8]
mk('hair', V, F, cols)
sc = bpy.context.scene
mat = bpy.data.materials.new('vc'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = 'c'
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.6
for ob in sc.collection.objects:
    if ob.type == 'MESH':
        ob.data.materials.append(mat)
        for poly in ob.data.polygons: poly.use_smooth = True
for e_, rot in [(3.0, (0.7, 0.2, 0.5)), (1.2, (-0.6, 0, 2.6))]:
    l = bpy.data.lights.new('L', 'SUN'); l.energy = e_; lo = bpy.data.objects.new('L', l); sc.collection.objects.link(lo); lo.rotation_euler = rot
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.5, 0.5, 0.55, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'
sc.render.resolution_x = sc.render.resolution_y = 560
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 34
co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
target = np.array([0, 0, 6.0])
for name, az, el in [('front', 0, 20), ('q34', 45, 30), ('side', 90, 10), ('back', 180, 20), ('top', 0, 75)]:
    a, e_ = math.radians(az), math.radians(el)
    pos = target + 60 * np.array([math.sin(a) * math.cos(e_), -math.cos(a) * math.cos(e_), math.sin(e_)])
    co.location = pos.tolist()
    dvec = target - pos
    co.rotation_euler = (math.atan2(math.hypot(dvec[0], dvec[1]), -dvec[2]), 0, math.atan2(dvec[0], -dvec[1]) + math.pi)
    sc.render.filepath = f'{out}-{name}.png'
    bpy.ops.render.render(write_still=True)
