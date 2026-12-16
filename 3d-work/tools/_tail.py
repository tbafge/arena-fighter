# ======================================================== join + UV unwrap ==
V, T, PID, RG = [], [], [], []
off = 0
for v, t, pid, reg in pieces:
    V.append(v); T.append(t + off); PID.append(pid); RG.append(reg); off += len(v)
V, T, PID, RG = np.vstack(V), np.vstack(T), np.concatenate(PID), np.concatenate(RG)
print('modelled verts', len(V), 'tris', len(T))
from collections import Counter
print('verts per part', sorted(Counter({PARTS[k][1]: 0 for k in PARTS}).items()))
me = bpy.data.meshes.new('Outfit'); me.from_pydata(V.tolist(), [], T.tolist()); me.update()
for poly in me.polygons:
    poly.use_smooth = True
att = me.attributes.new('pid', 'INT', 'FACE'); att.data.foreach_set('value', PID.astype(np.int32))
outfit = bpy.data.objects.new('Outfit', me); scene.collection.objects.link(outfit)
bpy.context.view_layer.objects.active = outfit; outfit.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.0025, area_weight=1.0)
bpy.ops.uv.pack_islands(margin=0.002)
bpy.ops.object.mode_set(mode='OBJECT')

# body as an AO occluder
fm = np.ones(len(BF), bool)
meb = bpy.data.meshes.new('Body'); meb.from_pydata(BP.tolist(), [], BF.tolist()); meb.update()
for poly in meb.polygons:
    poly.use_smooth = True
bodyob = bpy.data.objects.new('Body', meb); scene.collection.objects.link(bodyob)

# ============================================================== bakes ==
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'
scene.render.bake.margin = 6
world = bpy.data.worlds.new('W'); scene.world = world
world.light_settings.distance = 5.0
mat = bpy.data.materials.new('Bake'); mat.use_nodes = True
nt = mat.node_tree; nodes = nt.nodes; links = nt.links
for n_ in list(nodes):
    nodes.remove(n_)
out = nodes.new('ShaderNodeOutputMaterial'); emit = nodes.new('ShaderNodeEmission')
tc = nodes.new('ShaderNodeTexCoord'); att_n = nodes.new('ShaderNodeAttribute'); att_n.attribute_name = 'pid'; att_n.attribute_type = 'GEOMETRY'
vm = nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'
vm.inputs[1].default_value = (1 / 256, 1 / 256, 1 / 256); vm.inputs[2].default_value = (0.5, 0.5, 0.5)
links.new(tc.outputs['Object'], vm.inputs[0])
img_node = nodes.new('ShaderNodeTexImage'); nodes.active = img_node
links.new(emit.outputs[0], out.inputs['Surface'])
outfit.data.materials.append(mat)


def bake(name, kind, source=None, samples=1, float_buffer=True):
    img = bpy.data.images.new(name, TEX, TEX, float_buffer=float_buffer)
    img_node.image = img; nodes.active = img_node
    for l in list(emit.inputs[0].links):
        links.remove(l)
    if source is not None:
        links.new(source, emit.inputs[0])
    scene.cycles.samples = samples
    bpy.ops.object.select_all(action='DESELECT'); outfit.select_set(True); bpy.context.view_layer.objects.active = outfit
    bpy.ops.object.bake(type=kind, margin=6, use_clear=True)
    px = np.empty(TEX * TEX * 4, np.float32); img.pixels.foreach_get(px)
    return px.reshape(TEX, TEX, 4)[::-1]     # top row first


POS = bake('pos', 'EMIT', vm.outputs[0])
pid_scale = nodes.new('ShaderNodeMath'); pid_scale.operation = 'DIVIDE'; pid_scale.inputs[1].default_value = 32.0
links.new(att_n.outputs['Fac'], pid_scale.inputs[0])
PIDI = bake('pid', 'EMIT', pid_scale.outputs[0])
# object-space normal through the same emission path
geo = nodes.new('ShaderNodeNewGeometry'); vm2 = nodes.new('ShaderNodeVectorMath'); vm2.operation = 'MULTIPLY_ADD'
vm2.inputs[1].default_value = (0.5, 0.5, 0.5); vm2.inputs[2].default_value = (0.5, 0.5, 0.5)
links.new(geo.outputs['Normal'], vm2.inputs[0])
NRM = bake('nrm', 'EMIT', vm2.outputs[0])
# ambient occlusion against garment + body
for l in list(emit.inputs[0].links):
    links.remove(l)
dif = nodes.new('ShaderNodeBsdfDiffuse')
for l in list(out.inputs['Surface'].links):
    links.remove(l)
links.new(dif.outputs[0], out.inputs['Surface'])
AO = bake('ao', 'AO', None, samples=48)
print('baked')

# bakes are painted by tang_paint.py (plain numpy), so the texture can be
# iterated without re-baking
np.savez_compressed(OUTDIR + '/bakes.npz', pos=POS.astype(np.float32), pid=PIDI[..., 0].astype(np.float16),
                    nrm=NRM[..., :3].astype(np.float16), ao=AO[..., 0].astype(np.float16),
                    prof=np.array(prof), hem_h=hem_h)
# ================================================= export with UV splits ==
uvl = me.uv_layers.active.data
loops = np.array([l.vertex_index for l in me.loops])
uvs = np.empty(len(me.loops) * 2, np.float32); uvl.foreach_get('uv', uvs); uvs = uvs.reshape(-1, 2)
key = np.c_[loops, np.round(uvs * 1e5).astype(np.int64)]
uniq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
NV = len(uniq)
vidx = loops[first]
pos = V[vidx]
# smooth vertex normals from the modelled mesh (welded by vertex, not by uv)
fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
vn = np.zeros_like(V)
for k_ in range(3):
    np.add.at(vn, T[:, k_], fn)
vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
nrm = vn[vidx]
uv = uvs[first].copy(); uv[:, 1] = 1 - uv[:, 1]            # image rows are top-first
tri_loops = np.array([p.loop_indices[:] for p in me.polygons])
tris = inv[tri_loops]
code = np.zeros(NV, int)
for k_ in range(3):
    code[tris[:, k_]] = [PARTS[p][0] for p in PID]
region = RG[vidx]
covered = (REG == 'torso') | (REG == 'leg') | neck_cover | ((REG == 'neck') & (BH > 1.6))
np.savez(OUTDIR + '/tang_v2.npz', v=pos, n=nrm, uv=uv, t=tris, code=code, r=region, covered=covered)
print('export verts', NV, 'tris', len(tris))
