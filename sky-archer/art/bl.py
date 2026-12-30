"""Sky Archer art kit: sculpts shapes as distance fields, meshes them and renders sprites with Blender's Cycles.
Free tools only (pip: bpy, scikit-image, pillow). Units are game units; x = forward, z = up, -y = towards the player."""
import bpy, math, os, sys, time, numpy as np
from skimage.measure import marching_cubes
from mathutils import Vector
OUT = os.environ.get('ART_OUT', '/tmp/art'); os.makedirs(OUT, exist_ok=True)
SPP = int(os.environ.get('SPP', '48')); DRY = os.environ.get('DRY')  # DRY=1 only writes each sprite's frame (json), nothing is sculpted or rendered

def rgb(h):
    if not isinstance(h, str): return np.array(h[:3], float)
    h = h.lstrip('#'); h = ''.join(c * 2 for c in h) if len(h) == 3 else h
    v = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
def mixc(a, b, t): return rgb(a) * (1 - t) + rgb(b) * t
def rot(rx=0, ry=0, rz=0):
    a, b, c = np.radians([rx, ry, rz]); X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return Z @ Y @ X

# ---- noise -----------------------------------------------------------------------------------------------------
def _h(i, j, k, s=0):
    n = (i.astype(np.int64) * 374761393 + j.astype(np.int64) * 668265263 + k.astype(np.int64) * 1440662683 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 16777215.
def vnoise(P, s=0):
    F = np.floor(P); f = P - F; u = f * f * (3 - 2 * f); i, j, k = F[..., 0], F[..., 1], F[..., 2]; r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + _h(i + a, j + b, k + c, s) * (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
    return r
def fbm(P, o=4, s=0):
    r = 0; a = .5; P = np.asarray(P, float)
    for q in range(o): r = r + a * vnoise(P, s + q * 17); P = P * 2.03 + 11.3; a *= .5
    return r / (1 - .5 ** o)
def cell(P, s=0):
    """distance to nearest and second nearest feature point, and the id of the nearest"""
    F = np.floor(P); d1 = np.full(P.shape[:-1], 9.); d2 = d1.copy(); idn = np.zeros(P.shape[:-1])
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for c in (-1, 0, 1):
                G = F + [a, b, c]; h = [_h(G[..., 0], G[..., 1], G[..., 2], s + q) for q in (1, 2, 3)]
                d = np.sqrt((G[..., 0] + h[0] - P[..., 0]) ** 2 + (G[..., 1] + h[1] - P[..., 1]) ** 2 + (G[..., 2] + h[2] - P[..., 2]) ** 2)
                m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idn = np.where(m, h[0], idn); d1 = np.where(m, d, d1)
    return d1, d2, idn

# ---- distance field shapes ---------------------------------------------------------------------------------------
class Shape:
    def __init__(s, k=1.): s.p = []; s.k = k; s.mods = []; s.lo = np.full(3, 1e9); s.hi = -s.lo; s.colf = []
    def _add(s, f, col, k, op, c, r):
        s.p.append((f, None if col is None else rgb(col), s.k if k is None else k, op))
        if op == '+': s.lo = np.minimum(s.lo, np.asarray(c) - r); s.hi = np.maximum(s.hi, np.asarray(c) + r)
        return s
    def ell(s, c, r, col='#888', k=None, op='+', R=None):
        c = np.asarray(c, float); r = np.asarray([r] * 3 if np.isscalar(r) else r, float)
        def f(P):
            q = P - c
            if R is not None: q = q @ R
            a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / r ** 2, axis=-1); return a * (a - 1) / np.maximum(b, 1e-6)
        return s._add(f, col, k, op, c, max(r))
    def cap(s, a, b, r1, r2=None, col='#888', k=None, op='+', flat=None):
        a = np.asarray(a, float); b = np.asarray(b, float); r2 = r1 if r2 is None else r2; ab = b - a; L = max(1e-9, ab @ ab)
        def f(P):
            t = np.clip((P - a) @ ab / L, 0, 1); q = P - a - t[..., None] * ab
            if flat is not None: q = q * np.asarray(flat)
            return np.linalg.norm(q, axis=-1) - (r1 + (r2 - r1) * t)
        return s._add(f, col, k, op, (a + b) / 2, math.sqrt(L) / 2 + max(r1, r2) + .5)
    def path(s, pts, rs, col='#888', k=None, op='+', flat=None):
        cols = col if isinstance(col, list) else [col] * (len(pts) - 1)
        for i in range(len(pts) - 1): s.cap(pts[i], pts[i + 1], rs[i], rs[i + 1], cols[i], k, op, flat)
        return s
    def box(s, c, h, r=.3, col='#888', k=None, op='+', R=None):
        c = np.asarray(c, float); h = np.asarray(h, float) - r
        def f(P):
            q = P - c
            if R is not None: q = q @ R
            q = np.abs(q) - h; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
        return s._add(f, col, k, op, c, float(np.linalg.norm(h + r)))
    def tor(s, c, R0, r, col='#888', k=None, op='+', R=None, sq=(1, 1)):
        c = np.asarray(c, float)
        def f(P):
            q = P - c
            if R is not None: q = q @ R
            return np.hypot(np.hypot(q[..., 0] / sq[0], q[..., 1] / sq[1]) - R0, q[..., 2]) - r
        return s._add(f, col, k, op, c, R0 * max(sq) + r)
    def fn(s, f, c, r, col='#888', k=None, op='+'): return s._add(f, col, k, op, np.asarray(c, float), np.asarray(r, float))
    def disp(s, f): s.mods.append(f); return s
    def paint(s, f): s.colf.append(f); return s   # f(P, C, N) -> C
    def ev(s, P, col=False):
        d = np.full(P.shape[:-1], 1e6); C = np.zeros(P.shape) if col else None
        for f, cl, k, op in s.p:
            e = f(P)
            if op == '+':
                h = np.clip(.5 + .5 * (d - e) / max(k, 1e-6), 0, 1); d = d * (1 - h) + e * h - k * h * (1 - h)
                if col: C = C * (1 - h[..., None]) + cl * h[..., None]
            elif op == '-':
                h = np.clip(.5 - .5 * (d + e) / max(k, 1e-6), 0, 1); d = d * (1 - h) - e * h + k * h * (1 - h)
                if col and cl is not None: C = C * (1 - h[..., None]) + cl * h[..., None]
            elif op == '&': d = np.maximum(d, e)
        for m in s.mods: d = d + m(P, d)
        return (d, C) if col else d
    def mesh(s, step=.3, pad=1.5, smooth=True):
        if DRY: return np.eye(3), np.array([[0, 1, 2]]), np.ones((3, 3))
        lo = s.lo - pad; hi = s.hi + pad; n = np.maximum(8, np.ceil((hi - lo) / step).astype(int)); B = 12
        nb = np.ceil((n + 1) / B).astype(int); full = nb * B + 1; vol = np.full(full, 9.)
        ax = [lo[i] + step * np.arange(full[i]) for i in range(3)]
        ctr = np.stack(np.meshgrid(*[lo[i] + step * (np.arange(nb[i]) + .5) * B for i in range(3)], indexing='ij'), -1)
        dc = s.ev(ctr.reshape(-1, 3)).reshape(ctr.shape[:3]); near = np.argwhere(np.abs(dc) < step * B * 1.15 + pad)
        vol[:] = 9.; 
        for a, b, c in np.argwhere(dc <= -(step * B * 1.15 + pad)): vol[a * B:(a + 1) * B + 1, b * B:(b + 1) * B + 1, c * B:(c + 1) * B + 1] = -9.
        G = lambda a, b, c: np.stack(np.meshgrid(ax[0][a * B:(a + 1) * B + 1], ax[1][b * B:(b + 1) * B + 1], ax[2][c * B:(c + 1) * B + 1], indexing='ij'), -1)
        for q in range(0, len(near), 48):
            ch = near[q:q + 48]; P = np.stack([G(*t) for t in ch]); D = s.ev(P.reshape(-1, 3)).reshape(P.shape[:-1])
            for t, dd in zip(ch, D): a, b, c = t; vol[a * B:(a + 1) * B + 1, b * B:(b + 1) * B + 1, c * B:(c + 1) * B + 1] = dd
        v, f, nn, _ = marching_cubes(vol, 0); v = v * step + lo; N = np.zeros_like(v); C = np.zeros_like(v)
        for q in range(0, len(v), 200000):
            P = v[q:q + 200000]; d, cc = s.ev(P, True); e = step * .7; g = np.stack([s.ev(P + np.eye(3)[i] * e) - s.ev(P - np.eye(3)[i] * e) for i in range(3)], -1); g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9
            for h in s.colf: cc = h(P, cc, g)
            C[q:q + 200000] = cc
        return v, f[:, ::-1], np.clip(C, 0, 1)

# ---- Blender scene -----------------------------------------------------------------------------------------------
def reset(light='char'):
    if DRY: return
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.device = 'CPU'; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
    cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 5; cy.diffuse_bounces = 3; cy.glossy_bounces = 2; cy.transmission_bounces = 3; cy.transparent_max_bounces = 8; cy.caustics_reflective = False; cy.caustics_refractive = False
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.use_persistent_data = False
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputWorld'); bg = nt.nodes.new('ShaderNodeBackground'); tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); cr = nt.nodes.new('ShaderNodeValToRGB')
    mr.inputs['From Min'].default_value = -1; nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], o.inputs[0])
    e = cr.color_ramp; e.elements[0].position = 0; e.elements[0].color = (.20, .13, .20, 1); e.elements[1].position = 1; e.elements[1].color = (.62, .78, 1.0, 1); m = e.elements.new(.5); m.color = (.62, .58, .62, 1); bg.inputs[1].default_value = .75
    def sun(d, col, st, ang=8):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = st; l.color = col; l.angle = math.radians(ang); ob = bpy.data.objects.new('s', l); sc.collection.objects.link(ob); ob.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
    sun((.32, .62, -.78), (1, .93, .80), 3.6, 6)       # warm key: above, in front, from the left
    sun((-.75, -.72, -.25), (.70, .85, 1.0), 2.6, 12)  # cool rim from behind on the right
    sun((.9, -.55, -.35), (1, .80, .62), 1.3, 12)      # warm rim from behind on the left
    return sc

def mat(kind, col=None, **kw):
    if DRY: return _Any()
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'C'; csrc = at.outputs[0]
    if col is not None: c = nt.nodes.new('ShaderNodeRGB'); c.outputs[0].default_value = (*rgb(col), 1); csrc = c.outputs[0]
    P = dict(cloth=dict(r=.86, bump=.25, bs=2.2, sheen=.35, var=.18), leather=dict(r=.55, bump=.35, bs=1.4, var=.25), skin=dict(r=.48, sss=.22, bump=.04, bs=3, var=.04), metal=dict(r=.30, metal=1, bump=.10, bs=.9, var=.12), gold=dict(r=.26, metal=1, bump=.06, bs=1, var=.1),
             hair=dict(r=.6, bump=.5, bs=3, var=.2), wood=dict(r=.55, bump=.4, bs=1.6, var=.3, grain=1), bone=dict(r=.45, bump=.2, bs=1.2, var=.2, sss=.1), scale=dict(r=.38, scales=1, bump=.5, bs=.55, var=.2), rock=dict(r=.92, bump=.7, bs=.35, var=.28), ice=dict(r=.12, sss=.5, bump=.25, bs=.3, var=.1), fur=dict(r=.9, bump=.6, bs=2.6, var=.25, sheen=.6), eye=dict(r=.08, bump=0, bs=1, var=0), smooth=dict(r=.4, bump=.0, bs=1, var=.0), glow=dict(r=.5, bump=0, bs=1, var=0, em=4), leaf=dict(r=.6, bump=.1, bs=1, var=.1, trans=.25), wing=dict(r=.45, bump=.25, bs=.5, var=.2, trans=.45))[kind]; P = {**P, **kw}
    b.inputs['Roughness'].default_value = P['r']; b.inputs['Metallic'].default_value = P.get('metal', 0)
    if P.get('sss'): b.inputs['Subsurface Weight'].default_value = P['sss']; b.inputs['Subsurface Radius'].default_value = (1.2, .5, .3) if kind == 'skin' else (.6, .9, 1.2); b.inputs['Subsurface Scale'].default_value = 1.0
    if P.get('sheen'): b.inputs['Sheen Weight'].default_value = P['sheen']
    if P.get('trans'):
        b.inputs['Transmission Weight'].default_value = 0; tr = nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = P['trans']; nt.links.new(csrc, tr.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs[0])
    tc = nt.nodes.new('ShaderNodeTexCoord'); co = tc.outputs['Object']
    if P.get('grain'): mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = P.get('gs', (1, 1, .12)); nt.links.new(co, mp.inputs[0]); co = mp.outputs[0]
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = P['bs']; n.inputs['Detail'].default_value = 6; n.inputs['Roughness'].default_value = .65; nt.links.new(co, n.inputs['Vector']); hgt = n.outputs[0]
    if P.get('scales'):
        v = nt.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = P.get('ss', .75); v.feature = 'F1'; nt.links.new(tc.outputs['Object'], v.inputs['Vector']); iv = nt.nodes.new('ShaderNodeMath'); iv.operation = 'SUBTRACT'; iv.inputs[0].default_value = 1; nt.links.new(v.outputs['Distance'], iv.inputs[1]); ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = 1.6; nt.links.new(iv.outputs[0], ad.inputs[0]); nt.links.new(n.outputs[0], ad.inputs[2]); hgt = ad.outputs[0]
    if P['bump'] > 0:
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1, P['bump']); bp.inputs['Distance'].default_value = P.get('bd', .8); nt.links.new(hgt, bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    if P['var'] > 0:   # value variation: lighter and darker patches keep large areas from looking like plastic
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - P['var'] * 1.4; mr.inputs['To Max'].default_value = 1 + P['var'] * .8; nt.links.new(hgt if not P.get('scales') else n.outputs[0], mr.inputs[0]); mu = nt.nodes.new('ShaderNodeVectorMath'); mu.operation = 'SCALE'; nt.links.new(csrc, mu.inputs[0]); nt.links.new(mr.outputs[0], mu.inputs['Scale']); nt.links.new(mu.outputs[0], b.inputs['Base Color'])
    else: nt.links.new(csrc, b.inputs['Base Color'])
    if P.get('em'): nt.links.new(csrc, b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = P['em']
    return m

class _Any:
    def __getattr__(s, k): return s
    def __getitem__(s, k): return s
    def __setitem__(s, k, v): pass
    def __setattr__(s, k, v): pass
    def __call__(s, *a, **k): return s
def obj(v, f, C, m, smooth=True):
    if DRY: return _Any()
    me = bpy.data.meshes.new('m'); f = np.asarray(f); v = np.asarray(v, np.float32)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); k = f.shape[1]; me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(f), k, np.int32))
    if smooth: me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
    if C is not None:
        a = me.color_attributes.new('C', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([C, np.ones((len(C), 1))]).astype(np.float32).ravel())
    me.update(calc_edges=True); me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(o); return o
def add(shape, m, step=.3):
    if DRY: return
    v, f, C = shape.mesh(step); return obj(v, f, C, m if not isinstance(m, str) else mat(m))

def shoot(name, x0, x1, z0, z1, ppu=5, pitch=8, yaw=0, spp=None):
    """orthographic picture of the box [x0,x1] x [z0,z1] at ppu pixels per game unit"""
    ppu *= float(os.environ.get('K', 1)); import json; json.dump([x0, x1, z0, z1, ppu], open(os.path.join(OUT, name + '.json'), 'w'))
    if DRY: return
    sc = bpy.context.scene; W = int(round((x1 - x0) * ppu)); H = int(round((z1 - z0) * ppu)); cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.type = 'ORTHO'; cd.ortho_scale = max(x1 - x0, z1 - z0); cd.clip_end = 5000
    sc.render.resolution_x = W; sc.render.resolution_y = H; sc.render.resolution_percentage = 100; p = math.radians(pitch); D = 600; cx = (x0 + x1) / 2; cz = (z0 + z1) / 2
    cam.rotation_euler = (math.pi / 2 - p, 0, 0); up = np.array([0, math.sin(p), math.cos(p)]); fw = np.array([0, math.cos(p), -math.sin(p)]); c = np.array([cx, 0, 0]) + up * cz - fw * D; cam.location = c
    if spp: sc.cycles.samples = spp
    sc.render.filepath = os.path.join(OUT, name + '.png'); t = time.time(); so = os.dup(1); dn = os.open(os.devnull, 1); os.dup2(dn, 1)
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(so, 1); os.close(dn); os.close(so)
    bpy.data.objects.remove(cam); print('%s %dx%d %.1fs' % (name, W, H, time.time() - t), flush=True)
