# Shared Blender garment helpers (game units: x right, y up, z forward).
import math, numpy as np, bpy, bmesh
from mathutils import Vector, kdtree
scene = None; body_kd = None; BP = BN = None; pieces = []
def setup(_scene, _BP, _BN):
    global scene, body_kd, BP, BN, pieces
    scene, BP, BN = _scene, _BP, _BN; pieces.clear()
    body_kd = kdtree.KDTree(len(BP))
    for i, p in enumerate(BP):
        body_kd.insert(Vector(p), i)
    body_kd.balance()
def link(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.validate(); me.update()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    return ob


def evaluate(ob, drop=True):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    v = np.array([x.co[:] for x in me.vertices]); t = np.array([tri.vertices[:] for tri in me.loop_triangles], int)
    ev.to_mesh_clear()
    if drop:
        bpy.data.objects.remove(ob)
    return v, t


def tris_of(faces):
    out = []
    for f in faces:
        f = tuple(f)
        out += [(f[0], f[1], f[2])] + ([(f[0], f[2], f[3])] if len(f) == 4 else [])
    return np.array(out, int)


def add(v, t, part, region):
    v = np.asarray(v, float); t = np.asarray(t, int)
    pid = np.full(len(t), part) if np.isscalar(part) else np.asarray(part)
    reg = np.full(len(v), region, dtype=object) if isinstance(region, str) else np.asarray(region, dtype=object)
    pieces.append((v, t, pid, reg))


def body_push(v, margin):
    v = v.copy()
    for i in range(len(v)):
        _, j, _ = body_kd.find(Vector(v[i]))
        d = np.dot(v[i] - BP[j], BN[j])
        if d < margin:
            v[i] += (margin - d) * BN[j]
    return v


def ring_loft(rings, closed_ends=True):
    k = len(rings[0]); verts = np.vstack(rings); faces = []
    for r in range(len(rings) - 1):
        for i in range(k):
            a, b2 = r * k + i, r * k + (i + 1) % k
            faces.append((a, b2, b2 + k, a + k))
    if closed_ends:
        c0 = len(verts); verts = np.vstack([verts, rings[0].mean(0), rings[-1].mean(0)]); last = (len(rings) - 1) * k
        for i in range(k):
            faces.append((c0, (i + 1) % k, i)); faces.append((c0 + 1, last + i, last + (i + 1) % k))
    return verts, faces


def ellipse(cx, cy, cz, rx, rz, k=36, a0=0.0):
    a = a0 + np.linspace(0, 2 * np.pi, k, endpoint=False)
    return np.c_[cx + rx * np.sin(a), np.full(k, cy), cz + rz * np.cos(a)]


def tube(path, radius, k=6, closed=False):
    path = np.asarray(path, float)
    if closed:
        path = np.vstack([path, path[:1]])
    rings = []; up = np.array([0.0, 1.0, 0.0]); prev_u = None
    for i in range(len(path)):
        tng = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        if prev_u is None:
            ref = up if abs(np.dot(tng, up)) < 0.9 else np.array([1.0, 0, 0])
            u = np.cross(tng, ref)
        else:
            u = prev_u - np.dot(prev_u, tng) * tng      # parallel transport: no twisting
        u /= np.linalg.norm(u) + 1e-9; prev_u = u; w = np.cross(tng, u)
        a = np.linspace(0, 2 * np.pi, k, endpoint=False); r = radius if np.isscalar(radius) else radius[i]
        rings.append(path[i] + r * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w)))
    v, f = ring_loft(rings, closed_ends=True)
    return v, tris_of(f)


def sphere(center, radius, scale=(1, 1, 1), u=10, vv=8):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=vv, radius=radius)
    v = np.array([x.co[:] for x in bm.verts]) * scale + center; bm.faces.ensure_lookup_table()
    f = [tuple(x.index for x in fc.verts) for fc in bm.faces]; bm.free()
    return v, tris_of(f)


def boundary_loops(t):
    from collections import defaultdict
    cnt = defaultdict(int)
    for tri in t:
        for a, c in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])):
            cnt[(min(a, c), max(a, c))] += 1
    nbr = defaultdict(list)
    for (a, c), n in cnt.items():
        if n == 1:
            nbr[a].append(c); nbr[c].append(a)
    seen, loops = set(), []
    for s in list(nbr):
        if s in seen:
            continue
        loop, cur, prev = [s], s, None; seen.add(s)
        while True:
            nx = [x for x in nbr[cur] if x != prev and x not in seen]
            if not nx:
                break
            prev, cur = cur, nx[0]; seen.add(cur); loop.append(cur)
        if len(loop) > 6:
            loops.append(loop)
    return loops


def smooth_path(p, n=3):
    p = np.array(p, float)
    for _ in range(n):
        p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    return p




def gwn_cover(BPb, V, T):
    """generalised winding number of points against the garment triangles"""
    TA, TB, TC = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    res = np.zeros(len(BPb))
    for s0 in range(0, len(BPb), 64):
        x = BPb[s0:s0 + 64][:, None, :]; a_ = TA[None] - x; b_ = TB[None] - x; c_ = TC[None] - x
        la, lb, lc = [np.linalg.norm(v, axis=2) for v in (a_, b_, c_)]
        det = np.einsum('ijk,ijk->ij', a_, np.cross(b_, c_))
        den = la * lb * lc + np.einsum('ijk,ijk->ij', a_, b_) * lc + np.einsum('ijk,ijk->ij', b_, c_) * la + np.einsum('ijk,ijk->ij', c_, a_) * lb
        res[s0:s0 + 64] = np.abs((2 * np.arctan2(det, den)).sum(1) / (4 * np.pi))
    return res


def finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024, extra=None):
    """join pieces, unwrap, bake pos/id/normal/AO, export UV-split vertices"""
    V, T, PID, RG = [], [], [], []
    off = 0
    for v, t, pid, reg in pieces:
        V.append(v); T.append(t + off); PID.append(pid); RG.append(reg); off += len(v)
    V, T, PID, RG = np.vstack(V), np.vstack(T), np.concatenate(PID), np.concatenate(RG)
    print('modelled verts', len(V), 'tris', len(T))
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
    meb = bpy.data.meshes.new('Body'); meb.from_pydata(BP.tolist(), [], BF.tolist()); meb.update()
    for poly in meb.polygons:
        poly.use_smooth = True
    scene.collection.objects.link(bpy.data.objects.new('Body', meb))
    scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'; scene.render.bake.margin = 6
    world = bpy.data.worlds.new('W'); scene.world = world; world.light_settings.distance = 5.0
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

    def bake(name, kind, source=None, samples=1):
        img = bpy.data.images.new(name, TEX, TEX, float_buffer=True)
        img_node.image = img; nodes.active = img_node
        for l in list(emit.inputs[0].links):
            links.remove(l)
        if source is not None:
            links.new(source, emit.inputs[0])
        scene.cycles.samples = samples
        bpy.ops.object.select_all(action='DESELECT'); outfit.select_set(True); bpy.context.view_layer.objects.active = outfit
        bpy.ops.object.bake(type=kind, margin=6, use_clear=True)
        px = np.empty(TEX * TEX * 4, np.float32); img.pixels.foreach_get(px)
        return px.reshape(TEX, TEX, 4)[::-1]
    POS = bake('pos', 'EMIT', vm.outputs[0])
    pid_scale = nodes.new('ShaderNodeMath'); pid_scale.operation = 'DIVIDE'; pid_scale.inputs[1].default_value = 32.0
    links.new(att_n.outputs['Fac'], pid_scale.inputs[0])
    PIDI = bake('pid', 'EMIT', pid_scale.outputs[0])
    geo = nodes.new('ShaderNodeNewGeometry'); vm2 = nodes.new('ShaderNodeVectorMath'); vm2.operation = 'MULTIPLY_ADD'
    vm2.inputs[1].default_value = (0.5, 0.5, 0.5); vm2.inputs[2].default_value = (0.5, 0.5, 0.5)
    links.new(geo.outputs['Normal'], vm2.inputs[0])
    NRM = bake('nrm', 'EMIT', vm2.outputs[0])
    for l in list(emit.inputs[0].links):
        links.remove(l)
    dif = nodes.new('ShaderNodeBsdfDiffuse')
    for l in list(out.inputs['Surface'].links):
        links.remove(l)
    links.new(dif.outputs[0], out.inputs['Surface'])
    AO = bake('ao', 'AO', None, samples=48)
    np.savez_compressed(OUTDIR + '/bakes.npz', pos=POS.astype(np.float32), pid=PIDI[..., 0].astype(np.float16),
                        nrm=NRM[..., :3].astype(np.float16), ao=AO[..., 0].astype(np.float16), **(extra or {}))
    uvl = me.uv_layers.active.data
    loops = np.array([l.vertex_index for l in me.loops])
    uvs = np.empty(len(me.loops) * 2, np.float32); uvl.foreach_get('uv', uvs); uvs = uvs.reshape(-1, 2)
    key = np.c_[loops, np.round(uvs * 1e5).astype(np.int64)]
    uniq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    vidx = loops[first]
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    vn = np.zeros_like(V)
    for k_ in range(3):
        np.add.at(vn, T[:, k_], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
    uv = uvs[first].copy(); uv[:, 1] = 1 - uv[:, 1]
    tris = inv[np.array([p.loop_indices[:] for p in me.polygons])]
    code = np.zeros(len(uniq), int)
    for k_ in range(3):
        code[tris[:, k_]] = [PARTS[p][0] for p in PID]
    covered = covered_fn(V, T)
    np.savez(OUTDIR + '/garment.npz', v=V[vidx], n=vn[vidx], uv=uv, t=tris, code=code, r=RG[vidx], covered=covered)
    print('export verts', len(uniq), 'tris', len(tris))


# ---------------------------------------------------------------- shells ----
def make_shell(BF, REG, vmask, offset, relax_n=12, margin=None, rounds=4, hem=None, kill=None, subsurf=False, post=None):
    """Cloth shell from body faces: offset, relax (fills anatomy), straighten
    the openings, push back out. hem: list of (h, rx, rz, cz) rings to extrude
    from the bottom edge; kill(center)->bool removes faces (openings)."""
    margin = offset if margin is None else margin
    fm = vmask[BF].all(1); used = np.unique(BF[fm]); remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
    ob = link('Shell', BP[used] + BN[used] * offset, remap[BF[fm]])
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.08)

    def relax(n, f=0.5):
        inner = [x for x in bm.verts if not x.is_boundary]
        for _ in range(n):
            bmesh.ops.smooth_vert(bm, verts=inner, factor=f, use_axis_x=True, use_axis_y=True, use_axis_z=True)

    def straighten(n):
        bnd = [x for x in bm.verts if x.is_boundary]
        for _ in range(n):
            new = {}
            for x in bnd:
                nb = [e.other_vert(x) for e in x.link_edges if e.is_boundary]
                if len(nb) == 2:
                    new[x] = (x.co * 2 + nb[0].co + nb[1].co) / 4
            for x, c in new.items():
                x.co = c

    def push(m):
        for x in bm.verts:
            _, j, _ = body_kd.find(x.co); d = float(np.dot(np.array(x.co) - BP[j], BN[j]))
            if d < m:
                x.co += Vector(BN[j]) * (m - d)
    for _ in range(rounds):
        relax(relax_n); straighten(6); push(margin)
    if hem:
        bm.edges.ensure_lookup_table()
        edges = [e for e in bm.edges if e.is_boundary and all(-x.co.y > 38 for x in e.verts)]
        for hh, rx, rz, cz in hem:
            res = bmesh.ops.extrude_edge_only(bm, edges=edges)
            newv = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
            edges = [x for x in res['geom'] if isinstance(x, bmesh.types.BMEdge)]
            for x in newv:
                a = math.atan2(x.co.x, x.co.z - cz)
                x.co = Vector((rx * math.sin(a), -hh, cz + rz * math.cos(a)))
    if kill:
        bm.faces.ensure_lookup_table()
        dead = [f for f in bm.faces if kill(np.array(f.calc_center_median()))]
        bmesh.ops.delete(bm, geom=dead, context='FACES')
        for _ in range(2):
            straighten(8); relax(3, 0.3)
    if post:
        post(bm)
    bm.to_mesh(ob.data); bm.free()
    if subsurf:
        sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
    v, t = evaluate(ob)
    return body_push(v, margin * 0.95), t


def fitted_sleeve(v, t, s, REG, BH, h_end, margin=0.9, flare=0.0, N=18, P0=None):
    """Sleeve from the shell's armhole on side s to a cuff at height h_end,
    with rings fitted around the real arm (+margin, + flare toward the cuff)."""
    P0 = BP if P0 is None else P0
    loops = boundary_loops(t)
    side_loops = [L for L in loops if np.mean(v[L, 0]) * s > 6 and -v[L, 1].mean() < 30]
    if not side_loops:
        return None
    A = v[max(side_loops, key=len)]
    arm = (REG == 'arm') & (np.sign(P0[:, 0]) == s)
    hs = np.linspace(17, h_end, 6)
    cents, rads = [], []
    for hh in hs:
        q = BP[arm & (np.abs(BH - hh) < 1.2)]
        c = (q.min(0) + q.max(0)) / 2; r = (q.max(0) - q.min(0)) / 2
        cents.append(c); rads.append(r)
    cents = np.array(cents); rads = np.array(rads)
    d0 = cents[-1] - cents[0]; d0 /= np.linalg.norm(d0)
    u = np.cross(d0, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d0, u)
    c0 = A.mean(0)
    ang = np.arctan2((A - c0) @ w, (A - c0) @ u)
    order = np.argsort(ang); As = A[order]; angs = ang[order]
    target = np.linspace(-np.pi, np.pi, N, endpoint=False)
    first = np.array([As[np.argmin(np.abs(np.angle(np.exp(1j * (angs - ta)))))] for ta in target])
    rings = [first]
    for i, (c, r) in enumerate(zip(cents[1:], rads[1:])):
        k = (i + 1) / (len(cents) - 1)
        rr = max(r[0], r[2]) + margin + flare * k ** 1.5
        rings.append(c + rr * (np.outer(np.cos(target), u) + np.outer(np.sin(target), w)))
    sv, sf = ring_loft(rings, closed_ends=False)
    obs = link('Sleeve', sv, sf); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
    slv, slt = evaluate(obs)
    return body_push(slv, margin * 0.8), slt, rings[-1]


def loft_closed_remesh(rings_list, voxel=0.5, smooth=6, decimate=0.1, displace=0.0):
    """union of closed lofts -> voxel remesh -> smooth -> decimate"""
    pv_, pf_ = [], []
    for rings in rings_list:
        v_, f_ = ring_loft(rings)
        off = sum(len(x) for x in pv_); pv_.append(v_); pf_.extend([tuple(i + off for i in x) for x in f_])
    ob = link('Loft', np.vstack(pv_), pf_)
    rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = voxel
    sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.7; sm.iterations = smooth
    if displace:
        tex = bpy.data.textures.new('folds', 'CLOUDS'); tex.noise_scale = 6.5
        dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = displace; dp.mid_level = 0.5
    dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = decimate
    return evaluate(ob)


def foot_rings(s, ax, heel_top=-122.5, toe_len=11.6, sole=-132.0, scale=1.0):
    rings = []
    for z, top, half in ((-5.0, heel_top, 3.9), (-2.4, heel_top + 1.0, 4.3), (1.5, -124.0, 4.5), (5.5, -126.8, 4.5),
                         (9.0, -128.6, 4.0), (toe_len, -129.8, 2.9)):
        a = np.linspace(0, 2 * np.pi, 18, endpoint=False); cy, ry = (top + sole) / 2, abs((top - sole) / 2)
        rings.append(np.c_[s * ax + half * scale * np.cos(a), cy + ry * np.sin(a), np.full(18, z)])
    return rings
