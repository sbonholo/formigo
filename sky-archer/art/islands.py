"""Floating islands. Gameplay shape kept: flat top at z=0, sides to z=-44, then a point down to about -115."""
from bl import *
KIND = {
 'grass': dict(rock=['#b08d6c', '#7d6152', '#4a3a48'], top='#5f9a30', top2='#a4cc4a'),
 'lava': dict(rock=['#4a3c3e', '#2c2226', '#1a1216'], top='#2c2428', top2='#4a3a3a'),
 'ice': dict(rock=['#cfe8f6', '#7fb4d8', '#3f6ea4'], top='#f6fbff', top2='#ffffff'),
 'castle': dict(rock=['#efe2c8', '#c8b294', '#8a7890'], top='#f4ead2', top2='#fff8e8'),
}
def blades(n, area, h, cols, seed=1, w=.55, lean=.5, zf=None):
    """a carpet of single grass blades"""
    r = np.random.default_rng(seed); x, y = area(r, n); n = len(x); z = zf(x, y) if zf else np.zeros(n); hh = h * (.45 + .75 * r.random(n)) * (1 + .6 * (r.random(n) < .08)); a = r.random(n) * math.tau; l = lean * hh * r.random(n); d = np.stack([np.cos(a), np.sin(a)], 1); b = r.random(n) * math.tau; s = np.stack([np.cos(b), np.sin(b)], 1) * w * (.6 + .8 * r.random(n))[:, None]
    base = np.stack([x, y, z], 1); v = np.zeros((n, 5, 3)); up = lambda t: np.concatenate([d * (l * t * t)[:, None], (hh * t)[:, None]], 1); S = np.concatenate([s, np.zeros((n, 1))], 1)
    v[:, 0] = base - S; v[:, 1] = base + S; v[:, 2] = base + up(np.full(n, .55)) - S * .7; v[:, 3] = base + up(np.full(n, .55)) + S * .7; v[:, 4] = base + up(np.full(n, 1.)); v[:, :2, 2] -= .8
    k = np.arange(n)[:, None] * 5; f = np.concatenate([k + [0, 1, 3], k + [0, 3, 2], k + [2, 3, 4]]); C = np.array([rgb(c) for c in cols])[r.integers(0, len(cols), n)] * (.75 + .5 * r.random((n, 1))); CC = np.repeat(C[:, None], 5, 1) * np.array([.45, .45, .9, .9, 1.25])[None, :, None]; return v.reshape(-1, 3), f, np.clip(CC.reshape(-1, 3), 0, 1)
def leaves(ctr, n, R, cols, seed=2, sz=1.5, flat=1.):
    r = np.random.default_rng(seed); d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); rad = (.72 + .32 * r.random(n))[:, None]; p = np.asarray(ctr) + d * rad * np.asarray(R); t = np.cross(d, r.normal(size=(n, 3))); t /= np.linalg.norm(t, axis=1, keepdims=True); b = np.cross(d, t); t = t + d * .5 * (r.random((n, 1)) - .2); s = sz * (.7 + .6 * r.random((n, 1))); v = np.stack([p - t * s, p - b * s * .5 + d * .2, p + t * s, p + b * s * .5 + d * .2], 1); k = np.arange(n)[:, None] * 4; f = np.concatenate([k + [0, 1, 2], k + [0, 2, 3]]); C = np.array([rgb(c) for c in cols])[r.integers(0, len(cols), n)] * (.6 + .55 * (d[:, 2:3] * .5 + .5) + .15 * r.random((n, 1))); return v.reshape(-1, 3), f, np.clip(np.repeat(C, 4, 0), 0, 1)
def tree(x, y, h, seed, kind='oak'):
    r = np.random.default_rng(seed)
    if kind == 'pine':
        s = Shape(.6); s.cap((x, y, -2), (x, y, h * .9), h * .045, h * .02, '#5a3c28'); add(s, 'wood', .4)
        for i in range(6): u = i / 5; V = leaves((x, y, h * (.24 + .72 * u)), int(520 * (1.1 - u)), (h * .30 * (1.08 - u), h * .30 * (1.08 - u), h * .10), ['#e8f4fc', '#cfe4f0', '#4f7f74', '#3c6a62'], seed + i, h * .035); obj(*V, mat('leaf'), False)
        return
    s = Shape(1.2); t = np.array([x, y, -2.]); top = np.array([x + r.uniform(-.12, .12) * h, y, h * .6]); s.path([t, (t + top) / 2 + [r.uniform(-.05, .05) * h, 0, 0], top], [h * .085, h * .055, h * .04], '#6a4a34')
    for i in range(3): a = i * 2.1 + r.random(); s.cap(top - [0, 0, h * .14 * i * .6], top + np.array([math.cos(a) * h * .24, math.sin(a) * h * .16, h * .16]), h * .032, h * .015, '#6a4a34')
    s.disp(lambda P, d: (fbm(P * [.7, .7, .2], 3, 2) - .5) * h * .03); add(s, 'wood', .4)
    for i in range(6): a = i * 1.05 + r.random() * .6; q = .24 * h * (i > 0); c = top + np.array([math.cos(a) * q, math.sin(a) * q * .7, h * (.17 + .10 * r.random() + (.12 if i == 0 else 0))]); k = Shape(1); R = h * (.15 + .05 * r.random()); k.ell(c, (R, R, R * .8), '#33601f'); add(k, mat('leaf', bump=0), .8); obj(*leaves(c, 620, (R * 1.18, R * 1.18, R * .95), ['#5c9a2e', '#79b83c', '#9ed24c', '#4a8426'], seed + 10 + i, h * .034), mat('leaf'), False)
def bush(x, y, R, seed, cols=('#5c9a2e', '#79b83c', '#a4d650', '#467e26'), fl=None):
    k = Shape(1); k.ell((x, y, R * .45), (R * .95, R * .85, R * .7), '#33601f'); add(k, mat('leaf', bump=0), .6); obj(*leaves((x, y, R * .45), int(90 * R), (R * 1.1, R, R * .85), list(cols), seed, .95), mat('leaf'), False)
    if fl:
        r = np.random.default_rng(seed); s = Shape(.1)
        for i in range(7): a = r.random() * 3.1 + 3.2; e = r.random() * 1.2; s.ell((x + math.cos(a) * R * 1.05 * math.cos(e), y + math.sin(a) * R * math.cos(e), R * .45 + math.sin(e) * R * .85), .85, fl)
        add(s, mat('smooth', r=.7), .25)
def rockmesh(w, kind, seed, dep=None, step=None, depth=72):
    K = KIND[kind]; hw = w / 2; dy = dep or min(26, w * .19); r = np.random.default_rng(seed); s = Shape(1); c0, c1, c2 = [rgb(q) for q in K['rock']]; off = seed * 7.13; lobes = [(r.uniform(-.55, .55), r.uniform(.55, 1.), r.uniform(.16, .30)) for _ in range(4)] + [(r.uniform(-.12, .12), 1.12, .34)]
    def f(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]; u = np.clip(-(z + 34) / (depth + 8), 0, 1.3); base = np.interp(-z, [0, 6, 22, 44], [1.0, .985, .955, .90]); prof = np.zeros_like(x) + 9.
        for lx, lh, lw in lobes: # several hanging spurs instead of one wedge
            uu = np.clip(-(z + 34) / (depth * lh + 14), 0, 1.4); rad = np.clip(1 - uu ** 1.15, 0, 1) ** .72 * (lw + (1.0 - lw) * np.clip(1 - uu * 1.5, 0, 1)); cx = lx * np.clip(uu * 1.3, 0, 1); q = np.hypot(x / hw - cx, y / dy * (.95)) - rad * base; q = np.where(uu >= 1, 1., q); prof = np.minimum(prof, q)
        top = np.hypot(x / hw, y / dy) - base; d = np.where(z > -34, np.minimum(top, prof), prof) * min(hw, dy * 1.6) * .8; return np.maximum(d, z + 1.5)
    s.fn(f, (0, 0, -60), max(hw, 66), '#888')
    sc = {'castle': .055, 'ice': .05}.get(kind, .062)
    def chip(P, d):
        Q = P * [1, 1, .75] + off; a, b, _ = cell(Q * sc, seed); a2, b2, _ = cell(Q * sc * 2.4, seed + 5); m = np.clip((-P[..., 2] - 1) / 6, 0, 1); st = np.sin((P[..., 2] + 6 * fbm(P * .03, 2, seed)) * .42) * .7
        return m * (np.clip(.30 - (b - a), 0, 1) * 9 + a * 5 - 3.4 + np.clip(.22 - (b2 - a2), 0, 1) * 3.6 + (a2 - .5) * 2.2 + (fbm(P * .22, 4, seed) - .5) * 3.0 + st)
    s.disp(chip)
    def col(P, C, N):
        z = -P[..., 2]; t = np.clip(z / 46, 0, 1)[..., None]; t2 = np.clip((z - 46) / 60, 0, 1)[..., None]; q = c0 * (1 - t) + c1 * t; q = q * (1 - t2) + c2 * t2; a, b, i = cell((P * [1, 1, .75] + off) * sc, seed); q = q * (.78 + .44 * i)[..., None] * (1 - .55 * np.clip(1 - (b - a) / .10, 0, 1))[..., None]; band = np.sin((P[..., 2] + 7 * fbm(P * .03, 2, 9)) * .30); q = q * (1 + .10 * band)[..., None]
        if kind == 'grass': up = np.clip((N[..., 2] - .35) * 2.4, 0, 1)[..., None] * np.clip(fbm(P * .12, 3, 4) * 2 - .55, 0, 1)[..., None]; q = q * (1 - up) + rgb('#5f8f34') * up
        if kind == 'ice': up = np.clip((N[..., 2] - .25) * 2.6, 0, 1)[..., None]; q = q * (1 - up) + rgb('#ffffff') * up
        return q
    s.paint(col); v, fc, C = s.mesh(step or max(.75, w / 190)); return v, fc, C, hw, dy, r
def island(name, w, kind, seed, deco=1, x0=None):
    reset(); v, fc, C, hw, dy, r = rockmesh(w, kind, seed); K = KIND[kind]; m = mat('rock') if kind != 'ice' else mat('ice', r=.3, bump=.35); o = obj(v, fc, C, m)
    if kind == 'lava': # glowing cracks
        a, b, i = cell((v * [1, 1, .75] + seed * 7.13) * .062, seed); e = np.clip(1 - (b - a) / .085, 0, 1) * (fbm(v * .035, 3, seed) > .46) * np.clip((-v[:, 2] - 2) / 6, 0, 1); a = o.data.color_attributes.new('E', 'FLOAT_COLOR', 'POINT'); E = np.stack([e, e * e * .62 + .02 * e, e ** 4 * .25, e], 1); a.data.foreach_set('color', E.astype(np.float32).ravel()); nt = m.node_tree; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'E'; bs = nt.nodes['Principled BSDF']; nt.links.new(vc.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 7
    ed = lambda x, y: np.hypot(x / hw, y / dy); area = lambda r, n: (lambda x, y: (x[ed(x, y) < 1.0 + .012 * r.random(n)], y[ed(x, y) < 1.0 + .012 * r.random(n)]) if 0 else (lambda k: (x[k], y[k]))(ed(x, y) < 1.005))(r.uniform(-hw, hw, n), r.uniform(-dy, dy, n)); n = int(w * dy * 4)
    cap = Shape(1.)
    if kind == 'grass':
        cap.fn(lambda P: np.maximum((np.hypot(P[..., 0] / (hw + 1.6), P[..., 1] / (dy + 1.6)) - 1) * dy * .8, np.abs(P[..., 2] + 3.2 - 1.2) - 2.2 - 3.4 * np.clip(fbm(P * [.11, .11, 0] + seed, 3, 3) - .35, 0, 1) * 2 * (P[..., 2] < -2)), (0, 0, -4), hw + 6, '#4c7f26'); cap.disp(lambda P, d: (fbm(P * .2, 3, 5) - .5) * 2.4); add(cap, mat('cloth', var=.3), max(.7, w / 200)); G = ['#5f9a30', '#79b53a', '#94c944', '#4e8628', '#b4d85a']; obj(*blades(n, area, 5.2, G, seed, zf=lambda x, y: np.zeros_like(x)), mat('leaf'), False)
        def rim(r, n): a = r.uniform(0, math.tau, n); q = 1.0 + .03 * r.random(n); return np.cos(a) * hw * q, np.sin(a) * dy * q
        V = blades(int(w * 26), rim, 8.0, G, seed + 1, .7, 1.4, lambda x, y: np.zeros_like(x) - .5); vv = V[0].reshape(-1, 5, 3); ce = vv[:, 0:1, :2].copy(); dr = ce / (np.linalg.norm(ce / [hw, dy], axis=2, keepdims=True) + 1e-6) / [hw, dy] / 1; dn = np.linalg.norm(dr, axis=2, keepdims=True); dr = dr / (dn + 1e-6); T = np.array([0, 0, .5, .5, 1.])[None, :, None]; vv[:, :, :2] += dr * 3.6 * T; vv[:, :, 2] = vv[:, :, 2] * (1 - T[..., 0] * 1.0) - 6.5 * T[..., 0] ** 1.5 * (.4 + r.random((len(vv), 1))); obj(vv.reshape(-1, 3), V[1], V[2], mat('leaf'), False) # grass that hangs over the edge
        s = Shape(.05); fcs = ['#ffffff', '#ffe05a', '#ff8fb8', '#8fb0ff']
        for i in range(int(w / 7)): a = r.random() * math.tau; q = .35 + .6 * r.random(); x, y, z = math.cos(a) * hw * q, math.sin(a) * dy * q, 4.2 + r.random() * 2.2; s.ell((x, y, z), (1.05, 1.05, .6), fcs[i % 4]).ell((x, y - .5, z + .35), .42, '#ffc23a')
        add(s, mat('smooth', r=.7), .3)
        for i in range(int(3 + w / 26)): # vines
            a = r.uniform(3.5, 5.9); x, y = math.cos(a) * hw * .97, math.sin(a) * dy * 1.02; L = r.uniform(18, 52); p = [np.array([x, y - 1, -2.])]
            for j in range(7): p.append(p[-1] + [r.uniform(-1.6, 1.6), -.4 if j < 2 else .5, -L / 7])
            s = Shape(.3); s.path(p, np.linspace(.7, .3, 8), '#4a6a2a'); add(s, 'cloth', .4); q = np.concatenate([a_ + (b_ - a_) * np.linspace(0, 1, 7)[:, None] for a_, b_ in zip(p[:-1], p[1:])]); LV = leaves((0, 0, 0), len(q) * 3, (1.2, 1.2, 1.2), ['#5c9a2e', '#7ab83c', '#4a8426'], seed + i, 1.5); LV[0].reshape(-1, 4, 3)[:] += np.repeat(q, 3, 0)[:, None]; obj(*LV, mat('leaf'), False)
        if deco:
            bush(-hw * .80, dy * .30, min(9, w * .06), seed + 3, fl='#ff7fa8'); bush(hw * .82, dy * .25, min(8, w * .055), seed + 4, fl='#ffe27a')
            if deco > 1: tree(hw * .62 * (1 if seed % 2 else -1), dy * .62, 46, seed + 5)
        for i in range(int(2 + w / 40)): a = r.random() * math.tau; q = .8 + .12 * r.random(); s = Shape(.5); R = r.uniform(1.8, 3.8); s.ell((math.cos(a) * hw * q, math.sin(a) * dy * q, .6), (R * 1.2, R, R * .85), '#9a9088').disp(lambda P, d: (cell(P * .35, 3)[0] - .5) * 1.4); add(s, 'rock', .4)
    elif kind == 'ice':
        cap.fn(lambda P: np.maximum((np.hypot(P[..., 0] / (hw + 2.2), P[..., 1] / (dy + 2.2)) - 1) * dy * .8, np.abs(P[..., 2] + 2.4) - 3.0 - 5 * np.clip(fbm(P * [.09, .09, 0] + seed, 3, 3) - .38, 0, 1) * 2 * (P[..., 2] < -2)), (0, 0, -4), hw + 8, '#f4faff', k=2); cap.disp(lambda P, d: (fbm(P * .10, 3, 5) - .5) * 3.0); add(cap, mat('ice', '#f8fcff', r=.7, sss=.6, bump=.15), max(.7, w / 200)); s = Shape(.5)
        for i in range(int(w / 5)): a = r.uniform(3.2, 6.2); x, y = math.cos(a) * hw * 1.0, math.sin(a) * dy * 1.03; L = r.uniform(6, 24); s.cap((x, y, -4), (x, y, -6 - L), r.uniform(1.3, 2.4), .12, '#dff4ff', k=1)
        add(s, mat('ice', '#d8f0ff', r=.05), .4); s = Shape(.2)
        for sx in (-1, 1):
            for i in range(4): L = r.uniform(7, 17); x = sx * hw * r.uniform(.72, .92); y = dy * r.uniform(.05, .55); s.path([(x, y, -2), (x + r.uniform(-3, 5) * sx, y, L * .8), (x + r.uniform(-3, 6) * sx, y, L)], [2.4, 2.0, .2], '#8fdcff')
        add(s, mat('ice', '#9fe2ff', r=.06, sss=.6), .4)
        if deco > 1: tree(hw * .6, dy * .55, 40, seed + 5, 'pine')
    elif kind == 'lava':
        cap.fn(lambda P: np.maximum((np.hypot(P[..., 0] / (hw + .8), P[..., 1] / (dy + .8)) - 1) * dy * .8, np.abs(P[..., 2] + 2.6) - 2.6), (0, 0, -3), hw + 4, '#3a2e30'); cap.disp(lambda P, d: (cell(P * .10 + seed, 3)[0] - .45) * 3.4 + (fbm(P * .3, 3, 5) - .5) * 1.4); add(cap, mat('rock', '#4a3a3c'), max(.7, w / 200)); s = Shape(.6)
        for sx in (-1, 1):
            for i in range(5): L = r.uniform(6, 20); x = sx * hw * r.uniform(.70, .96); y = dy * r.uniform(-.1, .6); s.cap((x, y, -3), (x + sx * r.uniform(0, 5), y, L), r.uniform(2.4, 4.4), .4, '#2e2226')
        s.disp(lambda P, d: (cell(P * .25, 3)[0] - .5) * 1.6); add(s, 'rock', .5); g = Shape(.5)
        for i in range(int(w / 16)): a = r.random() * math.tau; q = r.uniform(.3, .93); g.ell((math.cos(a) * hw * q, math.sin(a) * dy * q, -.1), (r.uniform(1, 3.4), r.uniform(.8, 1.6), .7), '#ff8a20')
        add(g, mat('glow', em=6), .4)
    else:
        cap.fn(lambda P: np.maximum((np.hypot(P[..., 0] / (hw + 2), P[..., 1] / (dy + 2)) - 1) * dy * .8, np.abs(P[..., 2] + 3.4) - 3.4), (0, 0, -4), hw + 4, '#f8efdc'); cap.disp(lambda P, d: -np.clip(.06 - np.abs((np.arctan2(P[..., 1] / dy, P[..., 0] / hw) * 8 / math.pi) % 1 - .5), 0, 1) * 12); add(cap, mat('smooth', '#f6ecd6', r=.35, var=.1), max(.6, w / 220)); s = Shape(.3); s.tor((0, 0, -6.4), 1, .026 * 30 / 30, '#fff') if 0 else None
        for z, rr in ((-6.6, 1.3), (-.6, .9)): s.fn(lambda P, z=z, rr=rr: np.hypot((np.hypot(P[..., 0] / (hw + 2.4), P[..., 1] / (dy + 2.4)) - 1) * dy * .9, P[..., 2] - z) - rr, (0, 0, z), hw + 5, '#fff')
        add(s, mat('gold', '#f0c050'), max(.4, w / 300))
        for sx in (-1, 1): # little columns with golden caps
            x = sx * hw * .84; y = dy * .28; s = Shape(.3); s.cap((x, y, -1), (x, y, 17), 2.5, 2.1, '#fffaf0'); s.box((x, y, 1), (3.8, 3.8, 1.4), .5, '#fffaf0'); s.box((x, y, 17.6), (3.6, 3.6, 1.2), .5, '#fffaf0'); s.disp(lambda P, d, x=x, y=y: -.35 * np.clip(np.cos(np.arctan2(P[..., 1] - y, P[..., 0] - x) * 10), 0, 1) * ((P[..., 2] > 3) & (P[..., 2] < 16))); add(s, mat('smooth', '#fff6e4', r=.4, var=.08), .3); s = Shape(.3); s.ell((x, y, 21.4), 3.0, '#fff'); add(s, mat('gold', '#f2c24a'), .3)
        for i in range(int(3 + w / 30)): a = r.uniform(3.5, 5.9); x, y = math.cos(a) * hw, math.sin(a) * dy * 1.02; q = leaves((x, y - 1, -9 - r.random() * 8), 110, (4.5, 2, 8), ['#6fae4a', '#8cc85a', '#5a9640', '#ffb0c8'], seed + i, 1.5); obj(*q, mat('leaf'), False)
    top = {1: 28, 2: 62}.get(deco, 24); shoot(name, -hw - 16, hw + 16, -126, top, 4 if w < 260 else 3, 9)
if __name__ == '__main__':
    J = {'g0': (150, 'grass', 11, 2), 'g1': (116, 'grass', 24, 1), 'g2': (116, 'grass', 37, 1), 'g3': (180, 'grass', 42, 1), 'l0': (150, 'lava', 13, 1), 'l1': (116, 'lava', 25, 1), 'l2': (180, 'lava', 31, 1), 'i0': (150, 'ice', 15, 2), 'i1': (116, 'ice', 27, 1), 'i2': (205, 'ice', 33, 1), 'c0': (150, 'castle', 17, 1), 'c1': (116, 'castle', 29, 1), 'c2': (200, 'castle', 35, 1), 'gp': (520, 'grass', 51, 2)}
    for a in sys.argv[1].split(','): w, k, sd, dc = J[a]; t = time.time(); island('isl_' + a, w, k, sd, dc); print(a, 'total %.0f' % (time.time() - t))
