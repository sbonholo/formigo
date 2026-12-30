"""Dragons, giants, wizards and every pet."""
from bl import *
DR = {'red': dict(g1='#c42c1c', g2='#5c0e0a', be='#f0b850', nk='#8c1a12', w='#d8381c', w2='#6a100c', sp='#3a0a08', ho='#f0e0c0', ey='#ffd83a'),
      'gold': dict(g1='#f0b832', g2='#8a5a10', be='#fff4c8', nk='#b87c18', w='#ffcf5a', w2='#a06a14', sp='#6a4208', ho='#ffffff', ey='#7fe8ff'),
      'sky': dict(g1='#5f94ee', g2='#1e3474', be='#ffe8a8', nk='#2c4c9c', w='#7fb4ff', w2='#26448c', sp='#142450', ho='#fff4d0', ey='#ffe25a')}
def wing(col, col2, bone, phi, lag, Rz, side=-1, S=(3, -5, 49), sc=1., prof=None):
    """bat-like wing: bones plus a sagging membrane; phi = flap angle, lag = how far the tip trails"""
    K = np.array(prof or [(0, 0), (17, -3), (36, 9), (86, 16), (80, -20), (62, -44), (38, -54), (5, -24)], float) * sc; a, b = math.radians(phi), math.radians(phi + lag); wr = 36 * sc
    def p3(q):
        q = np.atleast_2d(q); u, v = q[:, 0], q[:, 1]; i = np.minimum(u, wr); o = np.maximum(u - wr, 0); y = side * (math.cos(a) * i + math.cos(b) * o); z = math.sin(a) * i + math.sin(b) * o; return np.stack([v, y, z], 1)
    nrm = lambda o: np.array([0, -side * math.sin(b), math.cos(b)]) * o
    place = lambda P: (P + np.asarray(S)) @ Rz.T; B3 = [place(p3(k))[0] for k in K]; s = Shape(.8); r = [3.0 * sc ** .7, 2.5 * sc ** .7, 1.9 * sc ** .7, .5 * sc]
    s.path([B3[0], B3[1], B3[2]], r[:3], bone)
    for f in (3, 4, 5, 6): m = place(p3((K[2] * .5 + K[f] * .5)) + nrm(2.2 * sc))[0]; s.path([B3[2], m, B3[f]], [1.5 * sc ** .7, 1.05 * sc ** .7, .3 * sc], bone, k=.3)
    s.cap(B3[2], B3[2] + place(p3(K[2] + [2 * sc, 8 * sc]))[0] - B3[2], 1.2 * sc, .1, '#f0e4cc', k=.2); add(s, mat('leather', r=.45), max(.3, .42 * sc)); V = []; F = []; C = []; n = 14; c1, c2 = rgb(col), rgb(col2)
    secs = [(K[2], K[3], K[4]), (K[2], K[4], K[5]), (K[2], K[5], K[6]), None]
    for si, sec in enumerate(secs):
        base = len(V) and sum(len(v) for v in V) or 0; g = []; cc = []
        for i in range(n + 1):
            for j in range(n + 1):
                u, t = i / n, j / n
                if sec: o, e0, e1 = sec; scal = 1 - .20 * math.sin(math.pi * u); tip = e0 * (1 - u) + e1 * u; q = o + (tip - o) * t * scal; sag = -2.6 * sc * math.sin(math.pi * u) * t
                else: A = K[2] * (1 - t) + K[6] * t; Bq = (K[1] * (1 - u) * 1. + K[0] * u) if 0 else K[0] * (1 - t) + K[7] * t; q = A * (1 - u) + Bq * u; q = q + (np.array([0, 9 * sc]) * math.sin(math.pi * u) * t); sag = -3 * sc * math.sin(math.pi * u) * math.sin(math.pi * min(1, t * .9 + .1))
                g.append(place(p3(q) + nrm(sag))[0]); vein = .5 + .5 * math.sin(u * math.pi); f = min(1, t * 1.05); cc.append((c1 * (1 - f) + c2 * f) * (1.08 - .35 * vein * f) if 0 else c1 * (1 - .75 * f ** 1.6) + c2 * .75 * f ** 1.6)
        V.append(np.array(g)); C.append(np.array(cc)); F += [(base + i * (n + 1) + j, base + (i + 1) * (n + 1) + j, base + (i + 1) * (n + 1) + j + 1, base + i * (n + 1) + j + 1) for i in range(n) for j in range(n)]
    obj(np.concatenate(V), np.array(F), np.concatenate(C), mat('wing', bs=.35 / sc, bump=.3))
WP = [78, 60, 38, 12, -14, -34]  # wing angles, top to bottom; the game plays them there and back
def dragon(v, part, fr=0):
    V = DR[v]; reset(); Rz = rot(0, 0, -24); T = lambda p: Rz @ np.array(p, float); g1, g2 = rgb(V['g1']), rgb(V['g2'])
    def skin(P, C, N): # darker back, bright belly plates
        loc = P @ Rz; t = np.clip(.5 + .5 * N[..., 2] + .25 * fbm(P * .15, 3, 3), 0, 1)[..., None]; q = g1 * (1 - t * .55) + g2 * t * .55; b = np.clip((-N[..., 2] * 1.0 + N @ (Rz @ np.array([.55, 0, 0])) - .22) * 2.6 + .1, 0, 1)[..., None] * (C[..., :1] > .5); return np.where(C[..., 1:2] > .9, C, q * (1 - b) + rgb(V['be']) * b)
    MK = np.array([1., 0, 0])
    if part == 'wing': wing(V['w'], V['w2'], V['nk'], WP[fr], -16 if fr < 3 else 14, Rz, sc=1.32); shoot('dr_%s_w%d' % (v, fr), -80, 46, -34, 168, 3.2, 6); return
    if part == 'body':
        s = Shape(3); s.ell(T((0, 0, 40)), (21, 11.5, 13), MK, R=Rz @ rot(0, -8, 0)).ell(T((11, 0, 43)), (11.5, 10.5, 11.5), MK, k=5, R=Rz)
        s.path([T(p) for p in [(-14, 0, 39), (-28, 1, 34), (-42, 4, 33), (-55, 6, 38), (-66, 5, 47), (-74, 2, 56)]], [9.5, 6.4, 4.5, 3.2, 2.0, .8], MK, k=5).path([T(p) for p in [(12, 0, 46), (18, 0, 51)]], [8.5, 6.6], MK, k=5)
        for y in (-1, 1):
            s.ell(T((-10, y * 9, 33)), (8, 5, 9), MK, k=3, R=Rz @ rot(0, 25, 0)).path([T((-6, y * 10.5, 26)), T((-14, y * 11, 20)), T((-9, y * 11.5, 13.5)), T((-3, y * 11.8, 12.6))], [4.4, 2.9, 2.4, 2.2], MK, k=1.5).ell(T((13, y * 8.6, 38)), (5.5, 4, 7), MK, k=3, R=Rz).path([T((13, y * 10, 33)), T((9, y * 11, 26)), T((16, y * 11.4, 20)), T((20, y * 11.6, 19.5))], [3.6, 2.5, 2.0, 1.8], MK, k=1.4)
        s.disp(lambda P, d: (cell(P * [.55, .55, .55], 7)[0] - .5) * .42 + .55 * np.sin((P @ Rz)[..., 0] * 1.35 + 1) * np.clip(-((P @ Rz)[..., 2] - 33) / 6, 0, 1) * (np.abs((P @ Rz)[..., 0]) < 24)); s.paint(skin); add(s, mat('scale', ss=.62, bump=.3), .5); c = Shape(.4)
        for y in (-1, 1):
            for dx in (-2.2, 0, 2.2): c.cap(T((-2.5, y * 11.8 + dx, 12.8)), T((2.6, y * 12 + dx * 1.3, 10.6)), 1.15, .15, V['ho'], k=.1).cap(T((20.5, y * 11.6 + dx * .8, 19.5)), T((24.4, y * 11.8 + dx, 16.8)), .95, .12, V['ho'], k=.1)
        add(c, mat('bone', bs=.8), .3); q = Shape(.4)
        for i, (x, z, h) in enumerate([(17, 57.5, 6), (11, 55.6, 7.5), (4, 53.4, 8), (-3, 51.4, 7.6), (-10, 48.6, 7), (-17, 44.4, 6.2), (-24, 40.6, 5.4), (-32, 38.2, 4.6), (-41, 37.4, 4), (-50, 39.8, 3.4)]): y = [0, 0, 0, 0, 0, 0, .8, 1.6, 3.6, 5][i]; q.fn(lambda P, c=T((x, y, z - 1.5)), h=h: (np.maximum(np.maximum(np.abs(((P - c) @ Rz)[..., 1]) * 1.0 - 1.1 * np.clip(1 - ((P - c) @ Rz)[..., 2] / h, 0, 1), -((P - c) @ Rz)[..., 2] - 2), np.maximum(((P - c) @ Rz)[..., 0] * .9 + ((P - c) @ Rz)[..., 2] * .85 - 2.6, -((P - c) @ Rz)[..., 0] * .95 - ((P - c) @ Rz)[..., 2] * .12 - h * .55))) * .7, T((x - 1, y, z + 1)), h + 2, V['sp'], k=.05)
        q.cap(T((-73, 2.2, 54)), T((-81, 1, 74)), 2.6, .15, V['w'], k=.8).cap(T((-75.5, 2, 61)), T((-69, 2, 60.5)), 2.4, .15, V['w'], k=.8).cap(T((-75.5, 2, 61)), T((-84.5, 2, 57)), 2.4, .15, V['w'], k=.8).cap(T((-76, 2, 60)), T((-78.5, 1.6, 68)), 3.4, 1.6, V['w'], k=1.2); add(q, mat('leather', r=.5), .34); shoot("dr_%s_body" % v, -88, 32, 4, 78, 4.6, 6); return
    op = 1 if part == 'heado' else 0; s = Shape(1.8); s.path([T(p) for p in [(12, 0, 46), (20, 0, 53), (26, 0, 60), (31, 0, 62.5)]], [8.2, 6.3, 5.0, 4.8], MK, k=3).ell(T((35, 0, 61)), (7.6, 5.8, 5.4), MK, R=Rz).cap(T((38, 0, 60)), T((49, 0, 57.4)), 4.4, 3.1, MK, k=2.4)
    for y in (-1, 1): s.cap(T((34, y * 4.0, 65.2)), T((41, y * 3.6, 62.8)), 1.5, .8, MK, k=1.0).ell(T((49.6, y * 1.5, 59.6)), 1.25, MK, k=.8).ell(T((33.0, y * 4.6, 57.6)), (4.5, 2.6, 3.4), MK, k=1.5, R=Rz)
    ja = rot(0, 27 if op else 4, 0); J = lambda p: Rz @ (ja @ (np.array(p, float) - [34, 0, 57]) + [34, 0, 57]); s.cap(J((35, 0, 55.4)), J((46.5, 0, 54.4)), 3.0, 1.9, MK, k=1.2); s.ell(T((44, 0, 55.7 - op * 1.2)), (7.5, 3.0, .55 + op * 1.4), '#300806', op='-', k=.3, R=Rz @ rot(0, 9 if op else 6, 0))
    for y in (-1, 1): s.ell(T((38.4, y * 4.75, 62.0)), (1.7, 1.2, 1.35), '#1a0606', op='-', k=.4, R=Rz)
    s.disp(lambda P, d: (cell(P * .7, 7)[0] - .5) * .3 + .4 * np.sin((P @ Rz)[..., 2] * 1.5) * np.clip(-(P @ Rz)[..., 0] + 28, 0, 1) * (((P @ Rz)[..., 0] - ((P @ Rz)[..., 2] - 36)) > 3)); s.paint(skin); add(s, mat('scale', ss=.8, bump=.28), .32); e = Shape(.1)
    for y in (-1, 1): e.ell(T((38.4, y * 4.5, 62.1)), (1.7, 1.15, 1.35), V['ey'], R=Rz)
    add(e, mat('glow', em=3.2), .14); e = Shape(.1)
    for y in (-1, 1): e.ell(T((38.7, y * 5.1, 62.1)), (.42, .75, 1.25), '#140404', R=Rz)
    add(e, 'eye', .12); c = Shape(.5)
    for y in (-1, 1):
        c.path([T((32, y * 3.4, 65)), T((26, y * 5.6, 71)), T((18, y * 7.4, 74)), T((11, y * 7.6, 79))], [2.2, 1.8, 1.2, .15], V['ho'], k=.3).path([T((31, y * 5.2, 60)), T((26, y * 8.2, 61)), T((21, y * 9.2, 64))], [1.5, 1.0, .1], V['ho'], k=.3).path([T((33.5, y * 4.6, 55)), T((30, y * 6.4, 52)), T((27, y * 6.6, 51))], [1.3, .9, .1], V['ho'], k=.3)
        for i in range(6): x = 40.5 + i * 1.75; c.cap(T((x, y * (3.0 - i * .22), 57.2 - i * .22)), T((x + .2, y * (3.0 - i * .22), 54.9 - i * .2 + (i == 4) * -.7)), .55, .08, '#fffbe8', k=.05)
        for i in range(5): x = 39 + i * 1.75; c.cap(J((x, y * (2.2 - i * .16), 55.4)), J((x, y * (2.2 - i * .16), 57.6)), .45, .06, '#fffbe8', k=.05)
    c.cap(T((49.6, 0, 60)), T((50.4, 0, 63.4)), 1.0, .1, V['ho'], k=.2); add(c, mat('bone', bs=.8), .24); q = Shape(.3)
    for i, (x, z, h) in enumerate([(27, 65.4, 5.6), (22.6, 61.8, 6), (17.6, 57, 6)]): q.cap(T((x, 0, z)), T((x - 4.6, 0, z + h * .75)), 1.6, .15, V['sp'])
    add(q, mat('leather', r=.5), .3)
    if op: g = Shape(.5); g.ell(T((41, 0, 54.2)), (4.2, 1.9, 1.5), '#ff9a2a', R=Rz @ rot(0, 16, 0)); add(g, mat('glow', em=12), .25)
    shoot('dr_%s_%s' % (v, part), 2, 56, 34, 84, 5, 6)

def crackmat(m, o, v, sc, seed, col, w=.09, em=8, cut=.42):
    a, b, i = cell(v * sc, seed); e = np.clip(1 - (b - a) / w, 0, 1) * np.clip((fbm(v * sc * .6, 3, seed) - cut) * 8, 0, 1); c = rgb(col); at = o.data.color_attributes.new('E', 'FLOAT_COLOR', 'POINT'); E = np.hstack([e[:, None] * c + (e ** 4)[:, None] * np.array([.5, .35, .15]) * c.max(), np.ones((len(v), 1))]); at.data.foreach_set('color', E.astype(np.float32).ravel()); nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'E'; bs = nt.nodes['Principled BSDF']; nt.links.new(vc.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = em
def rocky(s, ice, sc=.085, seed=5, step=.8, amp=1.):
    c0, c1 = (rgb('#5a4844'), rgb('#231a1c')) if not ice else (rgb('#d4eefc'), rgb('#4f90c4'))
    s.disp(lambda P, d: amp * (np.clip(.26 - (lambda t: t[1] - t[0])(cell(P * sc, seed)), 0, 1) * 9 + (cell(P * sc * 2.6, seed + 3)[0] - .5) * 2.4 + (fbm(P * .3, 3, seed) - .5) * 2.2))
    def col(P, C, N): i = cell(P * sc, seed)[2]; t = np.clip(.5 - .5 * N[..., 2] + .25 * i, 0, 1)[..., None]; q = (c0 * (1 - t) + c1 * t) * (.75 + .5 * i)[..., None]; up = np.clip((N[..., 2] - .45) * 3, 0, 1)[..., None] * (1 if ice else 0); return q * (1 - up) + rgb('#ffffff') * up
    s.paint(col); v, f, C = s.mesh(step); m = mat('rock') if not ice else mat('ice', r=.25, sss=.5, bump=.4); o = obj(v, f, C, m)
    if not ice: crackmat(m, o, v, sc, seed, '#ff5a14', .11, 9, .40)
    else: crackmat(m, o, v, sc, seed, '#7fdcff', .05, 1.6, .45)
def monster(ice, part):
    reset(); n = 'frost' if ice else 'magma'; Rz = rot(0, 0, -30); T = lambda p: Rz @ np.array(p, float)
    if part == 'body':
        s = Shape(4); s.ell(T((0, 0, 82)), (25, 32, 25), '#888', R=Rz).ell(T((-3, 0, 52)), (20, 24, 17), '#888', k=7, R=Rz).ell(T((-13, 0, 100)), (17, 27, 15), '#888', k=6, R=Rz)
        for y in (-1, 1): s.path([T((-1, y * 13, 46)), T((3, y * 15, 24)), T((1, y * 15.5, 9))], [13, 11, 12], '#888', k=3).ell(T((6, y * 16, 5)), (14, 11, 7), '#888', k=2, R=Rz).ell(T((-1, y * 31, 99)), (15, 14, 14), '#888', k=2, R=Rz)
        s.fn(lambda P: P[..., 2], (0, 0, 0), 1, op='-', k=1); rocky(s, ice, step=.95); s = Shape(2); s.ell(T((20, 0, 113)), (15, 13, 14), '#888', R=Rz).ell(T((27, 0, 103)), (12, 11, 7.5), '#888', k=3, R=Rz).cap(T((29, -8, 119)), T((29, 8, 119)), 4.5, 4.5, '#888', k=2); s.ell(T((36, 0, 107)), (9, 8.5, 2.4), None, op='-', k=1, R=Rz)
        for y in (-1, 1): s.ell(T((33.5, y * 5.6, 114.5)), (4, 3.6, 2.6), None, op='-', k=1, R=Rz)
        rocky(s, ice, .13, 9, .6, .6); g = Shape(.2); ec = '#ffd040' if not ice else '#c8f6ff'
        for y in (-1, 1): g.ell(T((32.0, y * 5.6, 114.4)), (2.4, 2.9, 1.7), ec, R=Rz @ rot(-14 * y, 0, 0))
        g.ell(T((33, 0, 106.6)), (3.4, 6.6, 1.5), '#ff6a1a' if not ice else '#7fdcff', R=Rz); add(g, mat('glow', em=9 if not ice else 4), .3); t = Shape(.3)
        for i in range(6): y = -5.5 + i * 2.2; t.cap(T((37, y, 109)), T((38, y, 104.6 + (i % 2) * 1.6)), 1.1, .2, '#fff2d8' if not ice else '#ffffff', k=.1)
        add(t, mat('bone', bs=.6), .3); h = Shape(1)
        for y in (-1, 1): h.path([T((17, y * 10, 123)), T((14, y * 21, 131)), T((22, y * 28, 143)), T((31, y * 27, 152))], [5.2, 4.6, 3, .4], ['#3a2c2a', '#8a7260', '#f0dcb8'] if not ice else ['#9fd8f4', '#d8f2ff', '#ffffff'])
        add(h, mat('bone', bs=.4) if not ice else mat('ice', r=.08), .5); q = Shape(.5); r = np.random.default_rng(4)
        for i in range(13): y = r.uniform(-27, 27); x = r.uniform(-28, -8); L = r.uniform(12, 26); z = 104 - abs(y) * .30; q.cap(T((x, y, z)), T((x - 6, y * 1.25, z + L)), r.uniform(3, 5), .3, '#2c1e1e' if not ice else '#bfeaff')
        add(q, mat('rock', bump=.5) if not ice else mat('ice', r=.06), .6)
        if ice: b = Shape(1); [b.cap(T((30 - abs(y) * .5, y, 101)), T((31 - abs(y) * .4, y * .8, 84 + abs(y) * 1.2)), 2.7, .2, '#eefaff') for y in np.linspace(-9, 9, 8)]; add(b, mat('ice', r=.08), .5)
        else: b = Shape(1); b.ell(T((22, -3, 80)), (5, 6, 7), '#ffa030', R=Rz); add(b, mat('glow', em=10), .5)
        shoot('mo_%s_body' % n, -52, 52, -4, 160, 3.4, 6); return
    s = Shape(3); s.path([(0, 0, 0), (12, -4, -26), (20, -6, -48)], [11.5, 9.5, 11], '#888').ell((22, -7, -58), (13.5, 11, 12), '#888', k=3)
    for y in (-6, 0, 6): s.cap((29, y - 7, -60), (31, y - 7, -69), 4.2, 3.2, '#888', k=1)
    rocky(s, ice, step=.7); shoot('mo_%s_arm' % n, -18, 42, -80, 16, 3.4, 6)

WZ = {'n': dict(r='#5a30b0', r2='#2a1258', t='#f0c860', h='#6a3ac8', o='#c890ff', be='#f4f0e8'), 'a': dict(r='#2f72c8', r2='#123058', t='#f0e0a0', h='#3f86e0', o='#7fd0ff', be='#f8f8f8'), 'k': dict(r='#f4e4b8', r2='#a87a20', t='#ffd24a', h='#e8b030', o='#ffe070', be='#fffaf0')}
def wizard(v, part):
    W = WZ[v]; reset(); Rz = rot(0, 0, -36); T = lambda p: Rz @ np.array(p, float); R1, R2 = rgb(W['r']), rgb(W['r2'])
    if part == 'staff':
        s = Shape(.6); s.path([(0, 0, -44), (.6, 0, -10), (-.4, 0, 20), (0, 0, 36)], [1.1, 1.3, 1.25, 1.5], '#6a4424')
        for a in range(4): c, d = math.cos(a * 1.571 + .6), math.sin(a * 1.571 + .6); s.path([(0, 0, 34), (c * 4.6, d * 4.6, 38), (c * 5.0, d * 5.0, 44), (c * 2.2, d * 2.2, 50)], [1.2, 1.1, .9, .2], '#8a5c30' if v != 'k' else '#e8b030')
        add(s, mat('wood') if v != 'k' else mat('gold', '#f0c040'), .25); g = Shape(.2); g.ell((0, 0, 42.6), 3.9, W['o']); add(g, mat('glow', em=3.5), .25); q = Shape(.8); q.path([(-14, 5, 2), (-6, 1, -5), (-1, -1, -.5)], [4.6, 5.4, 4.8], W['r']).cap((-2, -1, -1), (0, -1, 0), 4.6, 4.9, W['t'], k=.4).disp(lambda P, d: (fbm(P * .3, 3, 4) - .5) * 1.1); add(q, 'cloth', .3); h = Shape(.6); h.ell((.2, -1.2, .6), (2.7, 2.6, 2.6), '#d8a47c').cap((1.6, -2.4, 1.6), (-1.8, -3.0, 1.6), .9, .8, '#d8a47c').cap((1.6, -2.4, -.4), (-1.8, -3.0, -.4), .9, .8, '#d8a47c'); add(h, mat('skin'), .2); shoot('wz_%s_staff' % v, -22, 10, -46, 54, 5, 6); return
    s = Shape(2)
    def robe(P): q = P @ Rz; z = q[..., 2]; r = np.interp(z, [-2, 12, 34, 54], [16.5, 13.0, 9.0, 7.4]); a = np.arctan2(q[..., 1], q[..., 0]); w = 1 + .085 * np.sin(a * 8 + 2.6 * vnoise(P * .12, 4)) * np.clip((38 - z) / 30, 0, 1); return np.maximum((np.hypot(q[..., 0], q[..., 1] * .92) - r * w) * .85, np.maximum(z - 55, -1 + 1.5 * np.sin(a * 5 + 1) - z))
    s.fn(robe, (0, 0, 26), 32, W['r']).ell(T((0, 0, -6)), (13, 14, 14), W['r2'], op='-', k=.8, R=Rz).disp(lambda P, d: (fbm(P * .16, 3, 4) - .5) * 1.4)
    s.paint(lambda P, C, N: np.where(((P[..., 2] < 4.2) | (np.abs(np.arctan2((P @ Rz)[..., 1], (P @ Rz)[..., 0])) < .10))[..., None], rgb(W['t']), C * (1.1 - .5 * np.clip((22 - P[..., 2]) / 24, 0, 1))[..., None])); add(s, 'cloth', .42); q = Shape(.4); q.tor(T((0, 0, 33)), 9.3, 1.2, '#fff', R=Rz, sq=(1.0, 1.08)).tor(T((0, 0, 53)), 7.6, 1.5, '#fff', R=Rz @ rot(0, 6, 0), sq=(1, 1.15))
    r = np.random.default_rng(3); 
    for i in range(16): a = r.uniform(-1.3, 1.3); z = r.uniform(8, 48); rr = np.interp(z, [-2, 12, 34, 54], [16.5, 13, 9, 7.4]); q.ell(T((math.cos(a) * rr * 1.02, math.sin(a) * rr * 1.07, z)), .85, '#fff', k=.1)
    add(q, mat('gold', W['t']), .24); q = Shape(1.2); q.path([T((-1, -8.5, 49)), T((-5, -13, 38)), T((2, -13.5, 31))], [4.4, 5.0, 5.2], W['r']).cap(T((2, -13.5, 31)), T((3.4, -13.6, 30)), 5.0, 5.2, W['t'], k=.4); add(q, 'cloth', .35); h = Shape(.6); h.ell(T((6.4, -13.6, 29)), 2.8, '#d8a47c').cap(T((7, -13.6, 29)), T((10, -13.6, 30)), 1.1, .7, '#d8a47c'); add(h, mat('skin'), .22)
    Rh = rot(0, 0, -44); H = lambda p: Rh @ (np.array(p, float) - [0, 0, 62]) + [0, 0, 62]; f = Shape(1.3); sk = '#e4b088'; f.ell(H((.8, 0, 62.5)), (8.8, 8, 9.4), sk, R=Rh).path([H((8.6, 0, 63.4)), H((11.8, 0, 60.6)), H((11.4, 0, 59.4))], [1.0, 1.9, 1.4], '#dc9470', k=1.2)
    for y in (-1, 1): f.ell(H((7.4, y * 4.4, 59.6)), (2.2, 2.2, 2), '#e8987c', k=2, R=Rh)
    add(f, mat('skin'), .28); b = Shape(1.6); bc = W['be']; b.ell(H((4.4, 0, 54)), (6, 7.6, 5.6), bc, R=Rh).path([H((7.6, 0, 52)), H((9, 0, 42)), H((7.5, 0, 31))], [5.6, 4.6, .8], bc, k=3).ell(H((-4.5, 0, 57)), (6.2, 9.2, 7.5), bc, k=2, R=Rh)
    for y in (-1, 1): b.path([H((10.4, y * .9, 58.6)), H((10.4, y * 4.4, 56.4)), H((9, y * 7.4, 51))], [1.6, 1.7, .5], bc, k=.6)
    b.disp(lambda P, d: (fbm(P * [.6, .6, .13], 4, 6) - .5) * 2.6); add(b, 'hair', .28); e = Shape(.1); g = Shape(.3)
    for y in (-3.3, 3.3): e.ell(H((8.0, y, 63.4)), (1.4, 1.9, 1.7), '#ffffff', R=Rh).ell(H((8.9, y * .95, 63.3)), (.75, 1.2, 1.3), {'n': '#a040ff', 'a': '#2a8ae0', 'k': '#e08a10'}[v], R=Rh).ell(H((9.4, y * .95, 63.3)), (.4, .6, .75), '#100810', R=Rh); g.path([H((9.4, y - 2.6, 66.4 + (.5 if y < 0 else -1.0))), H((10.2, y, 66.8)), H((9.0, y + 2.6, 66.4 + (-1.0 if y < 0 else .5)))], [.7, 1.1, .8], bc)
    add(e, 'eye', .13); add(g, 'hair', .2); t = Shape(1.0)
    if v != 'k':
        t.ell(H((-.5, 0, 69.4)), (17.5, 16, 1.9), W['h'], R=Rh @ rot(0, -7, 0)).path([H((-.5, 0, 69)), H((-1.5, 0, 80)), H((-5, 0, 92)), H((-13, 0, 101)), H((-21, 0, 100))], [10.4, 7.6, 4.6, 2.5, .6], W['h'], k=2.4).disp(lambda P, d: (fbm(P * .22, 3, 8) - .5) * 2.0 + .5 * np.sin(P[..., 2] * .9)); add(t, 'cloth', .34); q = Shape(.4); q.tor(H((-.8, 0, 72)), 10.4, 1.2, '#fff', R=Rh @ rot(0, -5, 0)).box(H((9.6, 0, 72)), (.8, 2.6, 2.4), .5, '#fff', R=Rh)
        for x, y, z in ((3.6, -7.2, 79), (5.4, 3, 83), (-1.5, -6.2, 88)): q.ell(H((x, y, z)), 1.15, '#fff')
        add(q, mat('gold', W['t']), .24)
    else:
        t.ell(H((-1.5, 0, 66)), (10, 9.4, 8.6), bc, R=Rh).ell(H((11, 0, 62)), (8, 9, 7), None, op='-', k=1, R=Rh).disp(lambda P, d: (fbm(P * [.6, .6, .16], 4, 6) - .5) * 1.8); add(t, 'hair', .3); q = Shape(.6); q.tor(H((-.5, 0, 72)), 9.4, 1.7, '#fff', R=Rh)
        for i in range(8): a = i * math.tau / 8; c, d = math.cos(a), math.sin(a); q.cap(H((-.5 + c * 9.4, d * 9.4, 72)), H((-.5 + c * 10.6, d * 10.6, 82 + (i == 0) * 3)), 2.1, .5, '#fff', k=1).ell(H((-.5 + c * 10.7, d * 10.7, 83 + (i == 0) * 3)), 1.25, '#fff')
        add(q, mat('gold', '#f6c63a'), .24); j = Shape(.1)
        for i in range(8): a = i * math.tau / 8; j.ell(H((-.5 + math.cos(a) * 11, math.sin(a) * 11, 73)), 1.5, ['#ff3a5a', '#3a9aff'][i % 2])
        add(j, mat('eye', r=.05), .2)
    shoot('wz_%s_body' % v, -30, 24, -4, 106, 5, 6)
if __name__ == '__main__':
    for a in sys.argv[1].split(','):
        k, *p = a.split(':'); t = time.time()
        if k == 'dr': dragon(p[0], p[1], int(p[2]) if len(p) > 2 else 0)
        elif k == 'drw': [dragon(p[0], 'wing', i) for i in range(6)]
        elif k == 'mo': monster(int(p[0]), p[1])
        elif k == 'wz': wizard(p[0], p[1])
        print(a, 'total %.0f' % (time.time() - t))
