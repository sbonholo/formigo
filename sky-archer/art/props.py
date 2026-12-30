"""Scenery and small things: wall, ground, portal, chest, coin, power-ups, boulders, far castle, title."""
from bl import *
from bl import _h
def wall():
    reset(); W, H = 380, 232
    def f(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; hz = 18.; row = np.floor(z / hz); bx = 34.; ox = (row % 2) * 17; cx = np.floor((x + ox) / bx); j = _h(cx, row, cx * 0, 3); dx = np.abs((x + ox) - (cx + .5) * bx) - bx / 2 + .9; dz = np.abs(z - (row + .5) * hz) - hz / 2 + .9; b = np.hypot(np.maximum(dx + 2.2, 0), np.maximum(dz + 2.2, 0)) - 2.2; return np.maximum(np.maximum(b, np.maximum(-y - 9 - j * 3.2, y - 14)), np.maximum(np.maximum(-x, x - W), np.maximum(-z, z - H)))
    _hh = _h
    s = Shape(.6); s.fn(f, (W / 2, 0, H / 2), 1, '#8a7c70'); s.lo = np.array([0., -14, 0]); s.hi = np.array([W, 15., H + 18]); s.box((W / 2, 2, H / 2), (W / 2 - .5, 9, H / 2 - .5), 1, '#4a4038', k=.2); s.box((W / 2, 0, H - 3), (W / 2, 15, 4), 1.4, '#9a8c7e', k=.4)
    for x in range(0, W, 40): s.box((x + 16, -9, H + 9), (12, 4.6, 9), 1.6, '#94867a', k=.5)
    s.box((44, -6, 34), (30, 22, 46), 1, None, op='-', k=1).cap((44, -30, 78), (44, 10, 78), 30, 30, None, op='-', k=1)
    s.disp(lambda P, d: (fbm(P * .12, 4, 3) - .5) * 2.6 + np.clip(.32 - cell(P * .16, 4)[0], 0, 1) * 1.8)
    def col(P, C, N): row = np.floor(P[..., 2] / 18); cx = np.floor((P[..., 0] + (row % 2) * 17) / 34); j = _hh(cx, row, cx * 0, 3); up = np.clip((N[..., 2] - .3) * 2.5, 0, 1) * np.clip(fbm(P * .05, 3, 6) * 3 - 1.1, 0, 1); q = C * (.72 + .5 * j)[..., None] * (1 + .10 * (_hh(cx, row, cx * 0, 9) - .5))[..., None]; v = np.clip(fbm(P * [.035, .1, .02], 4, 9) * 3.4 - 1.75, 0, 1) * np.clip(1.1 - P[..., 2] / 150, 0, 1); q = q * (1 - .65 * v[..., None]) + rgb('#4a6a2c') * .65 * v[..., None]; return q * (1 - up[..., None]) + rgb('#64883a') * up[..., None]
    s.paint(col); add(s, mat('rock', bs=.5, bump=.6), 1.15); g = Shape(.5)
    for i in range(12): a0, a1 = math.pi * i / 12, math.pi * (i + 1) / 12; m = (a0 + a1) / 2; g.box((44 + math.cos(m) * 34, -13, 78 + math.sin(m) * 34), (4.6, 5, 4.2), 1.2, '#b0a292', k=.3, R=rot(0, 90 - math.degrees(m), 0))
    for z in range(6, 78, 12):
        for x in (10, 78): g.box((x, -13, z), (5 + (z // 12) % 2, 5, 5.6), 1.2, '#b0a292', k=.3)
    add(g, mat('rock', bs=.6), .8); p = Shape(.3)
    for x in range(20, 72, 8): p.cap((x, 1, 0), (x, 1, 106), 1.2, 1.2, '#fff')
    for z in range(12, 106, 14): p.cap((14, 0, z), (74, 0, z), 1.0, 1.0, '#fff')
    p.ell((44, 0, 60), (33, 6, 50), None, op='&') if 0 else None; add(p, mat('metal', '#4a4a54'), .7); d = Shape(); d.box((44, 9, 54), (32, 1, 56), .3, '#0a0708'); add(d, 'cloth', 1.5)
    for x in (192, 330):   # banners
        q = Shape(.3); q.fn(lambda P, x=x: np.maximum(np.maximum(np.abs(P[..., 1] + 15 + 1.2 * np.sin(P[..., 0] * .35) * np.clip((196 - P[..., 2]) / 60, 0, 1)) - .7, np.abs(P[..., 0] - x) - 15), np.maximum(P[..., 2] - 196, 104 + np.abs(P[..., 0] - x) * -.0 + (15 - np.abs(P[..., 0] - x)) * -.0 + (np.abs(P[..., 0] - x) * -.9 + 13.5) - P[..., 2])), (x, -15, 150), 50, '#a82420'); q.paint(lambda P, C, N, x=x: np.where(((np.abs(P[..., 0] - x) > 12.2) | (np.abs(np.hypot(P[..., 0] - x, P[..., 2] - 158) - 7.5) < 1.4) | ((np.abs(P[..., 0] - x) < 1.0) & (np.abs(P[..., 2] - 158) < 12)))[..., None], rgb('#f0c050'), C)); add(q, 'cloth', .7); q = Shape(.3); q.cap((x - 18, -15, 197), (x + 18, -15, 197), 1.5, 1.5, '#fff'); add(q, mat('gold', '#e0b050'), .5)
    for x in (130, 262): q = Shape(.4); q.cap((x, -15, 150), (x, -18, 162), 1.7, 3.0, '#fff').tor((x, -18, 162), 3.2, .8, '#fff').cap((x, -10, 150), (x, -15, 150), 1.5, 1.5, '#fff'); add(q, mat('metal', '#5a5058'), .4)
    shoot('wall', -6, W + 6, -2, H + 20, 3, 4)
def ground():
    reset(); from islands import blades; W = 640
    s = Shape(1); s.fn(lambda P: np.maximum(np.maximum(P[..., 2] + 3, np.abs(P[..., 1] - 20) - 46), np.maximum(-P[..., 0] - 12, P[..., 0] - W - 12)), (0, 0, 0), 1, '#8a6a50'); s.lo = np.array([-12., -34, -190]); s.hi = np.array([W + 12., 66, 0]); sc = .05
    s.disp(lambda P, d: np.clip((-P[..., 2] - 2) / 6, 0, 1) * (np.clip(.3 - (lambda t: t[1] - t[0])(cell(P * sc, 5)), 0, 1) * 11 + cell(P * sc, 5)[0] * 7 - 4 + (cell(P * .14, 8)[0] - .5) * 3 + (fbm(P * .2, 4, 5) - .5) * 4))
    def col(P, C, N): a, b, i = cell(P * sc, 5); t = np.clip(-P[..., 2] / 130, 0, 1)[..., None]; q = (rgb('#a07a58') * (1 - t) + rgb('#4a3848') * t) * (.75 + .5 * i)[..., None] * (1 - .5 * np.clip(1 - (b - a) / .1, 0, 1))[..., None]; up = (np.clip((N[..., 2] - .3) * 2.4, 0, 1) * np.clip(1 + P[..., 2] / 60, 0, 1))[..., None]; return q * (1 - up) + rgb('#5f8f34') * up
    s.paint(col); add(s, mat('rock'), 1.7); c = Shape(1); c.fn(lambda P: np.maximum(np.maximum(np.abs(P[..., 2] + 2.4) - 2.4 - 6 * np.clip(fbm(P * [.08, .08, 0], 3, 3) - .4, 0, 1) * (P[..., 2] < -2), np.abs(P[..., 1] - 18) - 50), np.maximum(-P[..., 0] - 12, P[..., 0] - W - 12)), (0, 0, 0), 1, '#4c7f26'); c.lo = np.array([-12., -34, -8]); c.hi = np.array([W + 12., 68, 1]); c.disp(lambda P, d: (fbm(P * .15, 3, 5) - .5) * 3); add(c, mat('cloth', var=.3), 1.6); G = ['#5f9a30', '#79b53a', '#94c944', '#4e8628', '#b4d85a']
    obj(*blades(90000, lambda r, n: (r.uniform(-12, W + 12, n), r.uniform(-34, 30, n)), 5.6, G, 5), mat('leaf'), False); r = np.random.default_rng(3); V = blades(26000, lambda r, n: (r.uniform(-12, W + 12, n), r.uniform(-35.5, -33, n)), 8, G, 7, .7, 1.2, lambda x, y: np.zeros_like(x) - .5); vv = V[0].reshape(-1, 5, 3); TT = np.array([0, 0, .5, .5, 1.])[None, :, None]; vv[:, :, 1:2] -= 3.4 * TT; vv[:, :, 2] = vv[:, :, 2] * (1 - TT[..., 0]) - 7 * TT[..., 0] ** 1.5 * (.4 + r.random((len(vv), 1))); obj(vv.reshape(-1, 3), V[1], V[2], mat('leaf'), False); s = Shape(.05)
    for i in range(70): x, y, z = r.uniform(0, W), r.uniform(-30, 25), 4.4 + r.random() * 2; s.ell((x, y, z), (1.15, 1.15, .6), ['#ffffff', '#ffe05a', '#ff8fb8', '#8fb0ff'][i % 4]).ell((x, y - .5, z + .35), .45, '#ffc23a')
    add(s, mat('smooth', r=.7), .4); shoot('ground', 0, W, -170, 12, 3, 9)
def portal():
    reset(); s = Shape(.6)
    for i in range(18): a = i / 18 * math.tau; R = 1.0 + (.10 if i % 3 == 0 else 0); s.box((math.cos(a) * 34, 0, math.sin(a) * 61), (7 * R, 7, 9.6 * R), 2, '#8a80b0', k=.4, R=rot(0, -math.degrees(math.atan2(math.sin(a) * 34, math.cos(a) * 61)), 0))
    s.box((0, 2, -64), (34, 11, 6), 2, '#7a70a0'); s.disp(lambda P, d: (fbm(P * .16, 4, 3) - .5) * 2.4 + np.clip(.3 - cell(P * .2, 4)[0], 0, 1) * 1.5); s.paint(lambda P, C, N: C * (.75 + .5 * fbm(P * .07, 3, 2))[..., None]); add(s, mat('rock', bs=.6), .6); g = Shape(.2)
    for i in range(18): a = i / 18 * math.tau; g.box((math.cos(a) * 34, -7.2, math.sin(a) * 61), (1.1, .8, 4), .4, '#b48aff' if i % 2 else '#7fd8ff', R=rot(0, -math.degrees(a) + 90 + (i * 37) % 50, 0))
    add(g, mat('glow', em=6), .35); shoot('portal', -48, 48, -74, 74, 4.5, 4)
def chest():
    for op in (0, 1):
        reset(); Rz = rot(0, 0, -28); T = lambda p: Rz @ np.array(p, float); s = Shape(.4); s.box(T((0, 0, 0)), (9.5, 14, 7.4), 1, '#8a5428', R=Rz).box(T((0, 0, 5)), (8, 12.4, 7), .8, None, op='-', k=.3, R=Rz) if op else s.box(T((0, 0, 0)), (9.5, 14, 7.4), 1, '#8a5428', R=Rz); s.disp(lambda P, d: .35 * (np.abs(((P[..., 2] / 3.4) % 1) - .5) > .44)); L = Shape(.4); hinge = np.array([-9.5, 0, 7.4]); Rl = rot(0, -62 if op else 0, 0); TL = lambda p: T(hinge + Rl @ (np.array(p, float) - hinge)); L.fn(lambda P: (lambda q: np.maximum(np.maximum(np.hypot(q[..., 0], (q[..., 2] - 7.4) * 1.25) - 9.5, np.abs(q[..., 1]) - 14), 7.4 - q[..., 2]))(((P @ Rz) - hinge) @ Rl + hinge), TL((0, 0, 11)), 17, '#9a6230'); m = mat('wood', gs=(1, .15, 1)); add(s, m, .3); add(L, m, .3); g = Shape(.3)
        for y in (-10.4, 0, 10.4): g.box(T((0, y, 0)), (9.9, 1.3, 7.8), .4, '#fff', R=Rz)
        for y in (-10.4, 0, 10.4): g.fn(lambda P, y=y: (lambda q: np.maximum(np.maximum(np.abs(np.hypot(q[..., 0], (q[..., 2] - 7.4) * 1.25) - 9.7) - .55, np.abs(q[..., 1] - y) - 1.3), 7.4 - q[..., 2]))(((P @ Rz) - hinge) @ Rl + hinge), TL((0, 0, 11)), 17, '#fff')
        if not op: g.box(T((10, 0, 6.4)), (1.1, 2.6, 3.0), .6, '#fff', R=Rz).ell(T((11.2, 0, 6.4)), .9, '#2a1a10', R=Rz)
        else: g.box(T((0, 0, 5)), (8.0, 12.4, 7), .8, None, op='-', k=.1, R=Rz)
        add(g, mat('gold', '#ffc840'), .22)
        if op: c = Shape(.1); r = np.random.default_rng(2); [c.ell(T((r.uniform(-6.5, 6.5), r.uniform(-11, 11), 5.6 + r.uniform(0, 3.4))), (2.2, 2.2, .7), '#fff', R=rot(r.uniform(-40, 40), r.uniform(-40, 40), 0)) for _ in range(46)]; add(c, mat('gold', '#ffd24a', em=.6), .25)
        else:
            w = Shape(.2)
            for y in (-1, 1): [w.path([T((-2, y * 14, 5)), T((-6 - i * 2, y * (19 + i * 1.6), 11 - i * 2.4)), T((-12 - i * 2.2, y * (25 + i * .6), 17 - i * 5))], [1.6, 2.0, .3], '#ffffff', flat=(1, 1, 1)) for i in range(4)]
            add(w, mat('fur', bump=.3), .3)
        shoot('chest%d' % op, -28, 28, -12, 28, 6, 14)
def small():
    reset(); s = Shape(.3); s.fn(lambda P: np.maximum(np.hypot(P[..., 0], P[..., 2]) - 10, np.abs(P[..., 1]) - 1.8) - .5, (0, 0, 0), 11, '#fff').fn(lambda P: np.maximum(np.maximum(np.hypot(P[..., 0], P[..., 2]) - 7.6, P[..., 1] + 1.5), -P[..., 1] - 4), (0, -3, 0), 8, None, op='-', k=.4); st = lambda P, R: np.maximum((lambda r, a: r * np.cos(np.abs((a / (TAU5) + .5) % 1 - .5) * TAU5 * 1.0 - .0) - R * (.42 + .58 * (1 - np.abs((a / TAU5 + .5) % 1 - .5) * 2)))(np.hypot(P[..., 0], P[..., 2]), np.arctan2(P[..., 0], P[..., 2])), np.abs(P[..., 1] + 1.7) - .9); TAU5 = math.tau / 5; s.fn(lambda P: st(P, 6.6), (0, -2, 0), 7, '#fff', k=.3); add(s, mat('gold', '#ffd040', r=.35, metal=.55, em=.30), .22); shoot('coin', -12, 12, -12, 12, 6, 0)
    def orb(col, f):
        reset(); f(); shoot(col, -13, 13, -13, 13, 6, 0)
    def heart(): s = Shape(3); [s.path([(y * 4.2, 0, 3.6), (y * 2.6, 0, -2), (0, 0, -8.4)], [5.2, 4.4, 1.2], '#ff3048', flat=(1, 1.5, 1)) for y in (-1, 1)]; add(s, mat('smooth', '#ff2c48', r=.12, em=.25), .25)
    def bolt(): s = Shape(.4); s.path([(4, 0, 11), (-4.4, 0, .4), (.6, 0, 1.2)], [2.2, 2.6, 2.4], '#ffd23a', flat=(1, 1.2, 1)).path([(1.2, 0, 1.6), (4.6, 0, 1.0), (-4, 0, -11)], [2.4, 2.4, .5], '#ffd23a', flat=(1, 1.2, 1)); add(s, mat('gold', '#ffd030', em=.4), .22)
    def trip():
        s = Shape(.3); [s.cap((-9 + abs(z) * .3, 0, z), (4, 0, z), .9, .9, '#9ff0ff').path([(2, 0, z + 2.6), (9 - abs(z) * .3, 0, z), (2, 0, z - 2.6)], [.6, 1.2, .6], '#9ff0ff') for z in (-6.4, 0, 6.4)]; add(s, mat('smooth', '#6fe0ff', r=.2, em=.5), .22)
    orb('p_heart', heart); orb('p_speed', bolt); orb('p_triple', trip); from creatures import rocky
    for ic in (0, 1): reset(); s = Shape(1); s.ell((0, 0, 0), 10.4, '#888'); rocky(s, ic, .13, 7, .4, .6); shoot('boulder%d' % ic, -14, 14, -14, 14, 6, 0)
def tuft():
    from islands import blades
    for n, G in (('tuft', ['#5f9a30', '#79b53a', '#94c944', '#4e8628', '#b4d85a']),):
        reset(); V = blades(900, lambda r, k: (r.normal(0, 9, k), r.uniform(-3, 1.5, k)), 5.4, G, 5, .6); obj(*V, mat('leaf'), False); shoot(n, -28, 28, -3, 11, 5, 9)
def castle():
    reset(); s = Shape(.4); g = Shape(.3); w = Shape(.1); C = '#fff4dc'; r = np.random.default_rng(2)
    def tower(x, y, z0, h, R): s.cap((x, y, z0), (x, y, z0 + h), R, R * .92, C).tor((x, y, z0 + h), R * 1.02, R * .16, '#ffffff').tor((x, y, z0 + h * .55), R * .97, R * .08, '#ffffff'); g.fn(lambda P: np.maximum((np.hypot(P[..., 0] - x, P[..., 1] - y) - R * 1.28 * np.clip(1 - (P[..., 2] - z0 - h) / (R * 3.2), 0, 1) ** 1.12) * .8, z0 + h - P[..., 2]), (x, y, z0 + h + R * 1.6), R * 2, '#fff'); g.cap((x, y, z0 + h + R * 3), (x, y, z0 + h + R * 3.8), .7, .2, '#fff'); [w.ell((x + math.sin(a) * R * .97, y - math.cos(a) * R * .97, z0 + h * q), (R * .13, R * .13, R * .26), '#4a5a9a') for a in (-.55, .15) for q in (.3, .75)]
    for x, y, h, R in [(-92, 0, 74, 13), (-60, 14, 118, 15), (-24, 6, 150, 17), (12, 0, 196, 22), (50, 12, 138, 16), (82, 2, 96, 14), (108, 10, 62, 11), (-42, -14, 78, 10), (34, -16, 84, 11)]: tower(x, y, 0, h, R)
    s.box((8, 6, 26), (104, 13, 30), 2, C); [s.box((x, -6, 59), (4, 3, 4), .8, C) for x in range(-92, 112, 13)]; s.box((10, -8, 18), (12, 8, 26), 1, None, op='-', k=.6); s.disp(lambda P, d: (fbm(P * .1, 3, 3) - .5) * 1.0 - .25 * (np.abs((P[..., 2] / 7) % 1 - .5) > .46)); add(s, mat('smooth', r=.6, var=.12), 1.05); add(g, mat('gold', '#f6bc3a'), .8); add(w, 'eye', .5); shoot('castle', -124, 128, -6, 282, 2.4, 3)
def logo():
    reset(); sc = bpy.context.scene; fnt = bpy.data.fonts.load(os.environ.get('LOGO_FONT', '/tmp/lilita.ttf'))
    def txt(t, x, m, m2, sz=100):
        for off, mm, ex, bv in ((0, m, 9, 2.6), (5.2, m2, 7, 2.2)):
            c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.font = fnt; c.size = sz; c.extrude = ex; c.bevel_depth = bv; c.bevel_resolution = 4; c.offset = off - bv * .4; c.space_character = 1.10; o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (x, 7 if off else 0, 0); c.materials.append(mm)
        bpy.context.view_layer.update(); return o.dimensions[0]
    def grad(cs, r, em):
        m = mat('smooth', cs[0], r=r, em=em)
        if DRY: return m
        nt = m.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = 70; cr = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Object'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], mr.inputs['Value']); nt.links.new(mr.outputs[0], cr.inputs[0]); e = cr.color_ramp; e.elements[0].color = (*rgb(cs[0]), 1); e.elements[1].color = (*rgb(cs[-1]), 1); [setattr(e.elements.new((i + 1) / (len(cs) - 1)), 'color', (*rgb(c), 1)) for i, c in enumerate(cs[1:-1])]; b = nt.nodes['Principled BSDF']; nt.links.new(cr.outputs[0], b.inputs['Base Color']); nt.links.new(cr.outputs[0], b.inputs['Emission Color']); b.inputs['Coat Weight'].default_value = .6; return m
    navy = mat('smooth', '#16205c', r=.35); G = grad(['#ff8a14', '#ffb524', '#ffe26a', '#fff3b0'], .3, .30); S = grad(['#7fb8f0', '#c4e4ff', '#ffffff', '#ffffff'], .3, .22); a = txt('SKY', 0, S, navy); b = txt('ARCHER', a + 14, G, navy); s = Shape(.4); W = a + 14 + b; z = -20; s.cap((22, -6, z), (W - 40, -6, z), 2.4, 2.4, '#e8b878'); add(s, mat('wood', gs=(.1, 1, 1)), .8); h = Shape(.3); h.fn(lambda P: np.maximum(np.abs(P[..., 2] - z) * .9 + (P[..., 0] - W + 4) * .42 + np.abs(P[..., 1] + 6) * 1.0, W - 40 + .45 * np.abs(P[..., 2] - z) - P[..., 0]), (W - 22, -6, z), 24, '#fff'); add(h, mat('metal', '#f0f6ff'), .5); f = Shape(.1)
    for sg in (-1, 1):
        for q in (0, 17): f.fn(lambda P, sg=sg, q=q: np.maximum.reduce([np.abs(P[..., 1] + 6) - 1, 1.5 - sg * (P[..., 2] - z), sg * (P[..., 2] - z) - 13, (P[..., 0] - 30 - q) + sg * (P[..., 2] - z) * .9, 17 + q - P[..., 0] - sg * (P[..., 2] - z) * .9]), (18 + q, -6, z), 18, '#ff5a48')
    add(f, mat('smooth', r=.5), .5); print('logo width', W); shoot('logo', -14, W + 10, -38, 84, 2.2, 3)
if __name__ == '__main__':
    for a in sys.argv[1].split(','): t = time.time(); globals()[a](); print(a, 'total %.0f' % (time.time() - t))
