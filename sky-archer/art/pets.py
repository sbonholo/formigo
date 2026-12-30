"""All the pets, by family. Units are the game's own pet units (about 28 long), rendered at 9 pixels per unit times size."""
from bl import *
from creatures import wing
TAU = math.tau
BIRD = {'sparrow': dict(b='#9a7048', w='#6a4a2e', be='#ecd8b0', sz=1), 'falcon': dict(b='#7c6e62', w='#4c4038', be='#f0ece0', sz=1.4), 'eagle': dict(b='#573c26', w='#3a2616', be='#6a4a34', sz=1.7, hd='#fbf8f0'), 'phoenix': dict(b='#ff7a1a', w='#e0401a', be='#ffd84a', sz=1.5, tip='#ffe060', crest=1, em=.5), 'thunder': dict(b='#5a4cc8', w='#30287c', be='#d8d0ff', sz=1.6, tip='#e8e0ff', crest=1, em=.35),
 'raven': dict(b='#24242e', w='#111118', be='#363642', sz=1.5), 'parrot': dict(b='#2cb250', w='#1f6fd0', be='#ffd83a', sz=1.3, hd='#e03a2a', tip='#ffd83a'), 'hummer': dict(b='#1cc0ae', w='#0c7a70', be='#d8fff4', sz=.85, tip='#7affea', bill=2), 'griffin': dict(b='#c8923a', w='#8a5a20', be='#f6ecd0', sz=2, hd='#fbf8f0', tip='#ffe08a', lion=1), 'stormcrow': dict(b='#1e2660', w='#0c1238', be='#5264c0', sz=1.7, tip='#8ab0ff', em=.3), 'sunbird': dict(b='#ffd040', w='#ff8a1a', be='#fff6d0', sz=2.3, hd='#fff2b0', tip='#fff6c0', crest=2, em=.7), 'phoenixk': dict(b='#ffb020', w='#ea4216', be='#fff2b8', sz=2, hd='#ffe880', tip='#ffe880', crest=2, em=.6)}
FA = [62, 32, 2, -26, -48]
def bird(k, fr):
    B = BIRD[k]; reset(); Rz = rot(0, 0, -30); T = lambda p: Rz @ np.array(p, float); em = B.get('em', 0); fur = lambda: mat('fur', em=em or None, bs=3.4, bump=.4) if em else mat('fur', bs=3.4, bump=.4)
    s = Shape(1.2); s.ell(T((0, 0, 0)), (8.4, 4.4, 4.7), B['b'], R=Rz @ rot(0, -10, 0)).cap(T((5, 0, 1.6)), T((8, 0, 3.4)), 3.3, 3.2, B['b'], k=1.5); hd = B.get('hd', B['b']); s.ell(T((8.2, 0, 3.6)), (3.7, 3.4, 3.5), hd, R=Rz); be = rgb(B['be'])
    s.paint(lambda P, C, N: C * (1 - np.clip((-N[..., 2] + .35 * (N @ (Rz @ np.array([1., 0, 0]))) - .15) * 4, 0, 1)[..., None] * ((P @ Rz)[..., 0] < 8)[..., None]) + be * (np.clip((-N[..., 2] + .35 * (N @ (Rz @ np.array([1., 0, 0]))) - .15) * 4, 0, 1)[..., None] * ((P @ Rz)[..., 0] < 8)[..., None])); s.disp(lambda P, d: (cell((P @ Rz) * [.55, .9, .9], 3)[0] - .5) * .7); add(s, fur(), .18)
    t = Shape(.3); w, tip = rgb(B['w']), rgb(B.get('tip', B['b'])); nt = 5; TL = 9 + 5 * (B.get('crest', 0) > 0) + 3 * (B.get('crest', 0) > 1)
    for i in range(nt): y = (i - 2) * .95; t.path([T((-6.5, y * .5, .5)), T((-6.5 - TL * .55, y * 1.2, .2 - abs(i - 2) * .3)), T((-6.5 - TL, y * 2.2, 1.0 + (i % 2) * .8 - abs(i - 2) * .5))], [1.3, 1.5, .5], [B['w'], B.get('tip', B['w'])], flat=(1, 1, 1.7))
    if B.get('lion'): t = Shape(.4); t.path([T((-7, 0, 0)), T((-12, 0, -1)), T((-16, 0, 3)), T((-17, 0, 7))], [1.2, .8, .7, .7], B['b']).ell(T((-17, 0, 8.4)), (1.7, 1.7, 2.4), B['w']); [t.path([T((-4, y * 3, -3)), T((-6, y * 3, -7)), T((-3.4, y * 3, -9.4))], [1.9, 1.2, 1.2], B['b']).path([T((4, y * 3, -3)), T((6, y * 3, -6.6)), T((8, y * 3, -7.6))], [1.5, 1.0, 1.0], '#e8b030') for y in (-1, 1)]
    add(t, fur(), .2); a = FA[fr]; V = Shape(.25)   # layered feathers on both wings
    for sd in (-1, 1):
        A = math.radians(a); Bb = math.radians(a + (-16 if fr < 2 else 14)); wr = 7.5
        def p3(u, v): i = min(u, wr); o = max(0, u - wr); return T((1.2 + v, sd * (2.6 + math.cos(A) * i + math.cos(Bb) * o), 1.6 + math.sin(A) * i + math.sin(Bb) * o))
        V.path([p3(0, 1), p3(4, 2.2), p3(wr, 2.6), p3(12, 1.6)], [1.6, 1.4, 1.1, .6], B['b'])
        for j in range(9): u = 1.5 + j * 1.6; L = 6.5 + 1.0 * j - max(0, j - 6) * .8; e = u + max(0, j - 3) * 1.15; V.path([p3(min(u, 12), 1.5), p3((u + e) / 2 + .3, 1.5 - L * .5), p3(e + .6, 1.8 - L)], [.9, 1.15, .35], [B['w'], B.get('tip', B['w'])], flat=(1, 1, 1.0), k=.1)
        for j in range(6): u = 1.2 + j * 1.6; V.path([p3(u, 2.0), p3(u + .5, -1.8)], [1.05, .75], B['b'], k=.1)
    add(V, fur() if em else mat('smooth', r=.7), .2); q = Shape(.5); bl = B.get('bill', 1); bc = '#f0a828' if k not in ('raven', 'stormcrow') else '#3a3a48'
    if bl == 2: q.cap(T((11, 0, 3.4)), T((19, 0, 2.8)), .6, .15, '#2a2a34')
    else: hook = k in ('falcon', 'eagle', 'griffin', 'phoenix', 'thunder', 'sunbird', 'phoenixk', 'parrot'); q.path([T((10.6, 0, 3.8)), T((13.4, 0, 3.4)), T((14.6, 0, 1.8 if hook else 2.9))], [1.5, 1.1, .2], bc).cap(T((10.8, 0, 2.4)), T((13, 0, 2.2)), 1.0, .3, bc)
    add(q, mat('smooth', r=.35), .15); e = Shape(.05)
    for y in (-1, 1): e.ell(T((9.9, y * 2.75, 4.5)), .95, '#120c0c' if k not in ('raven', 'stormcrow', 'thunder') else '#ffe060').ell(T((10.4, y * 3.25, 4.9)), .32, '#ffffff')
    add(e, 'eye', .1)
    if B.get('crest'):
        c = Shape(.2)
        for i in range(3 + B['crest']): c.path([T((7.6 - i, 0, 6.4)), T((5.4 - i * 1.6, 0, 9.6 - i * .5)), T((2.6 - i * 2.2, 0, 11.6 - i * 1.4))], [.7, .6, .15], [B['w'], B['tip']])
        add(c, fur(), .16)
    f = Shape(.3)
    if not B.get('lion'):
        for y in (-1, 1): f.cap(T((-2, y * 1.6, -3.6)), T((-4.6, y * 1.7, -5.6)), .6, .4, '#e0a030').cap(T((-4.6, y * 1.7, -5.6)), T((-6.6, y * 1.7, -5.2)), .45, .2, '#e0a030')
        add(f, mat('smooth', r=.5), .16)
    z = min(1.5, B['sz']); shoot('pet_%s_%d' % (k, fr), -24, 21, -20, 24, 6 * z, 8)

DRP = {'dragon': dict(a='#4fae4a', b='#1f5a28', w='#d0402a', be='#f0d078', ey='#ffd83a'), 'icedragon': dict(a='#a8e4fa', b='#3a80b8', w='#4a9ae8', be='#f4fcff', ey='#1a5ac0', ho='#ffffff'), 'thunderdrake': dict(a='#8a50d8', b='#3a1a78', w='#b890ff', be='#ffe880', ey='#ffe25a', ho='#ffe880'), 'frostwyrm': dict(a='#f0f8ff', b='#7ab4dc', w='#bfeaff', be='#ffffff', ey='#2a8aff', ho='#9fe0ff'), 'omega': dict(a='#3a1414', b='#0e0404', w='#ff4a1a', be='#ff9a20', ey='#ffe060', ho='#ffc060', em=1), 'skydragon': dict(a='#6a9aec', b='#24408c', w='#8ac0ff', be='#ffeab0', ey='#ffe25a')}
def pdragon(k, fr):
    D = DRP[k]; reset(); Rz = rot(0, 0, -34); T = lambda p: Rz @ np.array(p, float); a, b, be = rgb(D['a']), rgb(D['b']), rgb(D['be']); wing(D['w'], mixc(D['w'], D['b'], .6), mixc(D['b'], D['a'], .4), FA[fr], -14 if fr < 2 else 14, Rz, 1, (0, 2.4, 3), .27); wing(D['w'], mixc(D['w'], D['b'], .6), mixc(D['b'], D['a'], .4), FA[fr], -14 if fr < 2 else 14, Rz, -1, (0, -2.4, 3), .27)
    s = Shape(1.6); s.ell(T((-1, 0, 0)), (8.2, 5.2, 5.4), D['a'], R=Rz @ rot(0, -12, 0)).path([T(p) for p in [(-7, 0, -1), (-13, 0, -3), (-18.5, 1, -1.5), (-22, 1, 3)]], [3.4, 2.2, 1.4, .5], D['a']).path([T((5, 0, 2)), T((8, 0, 5))], [3.8, 3.4], D['a']).ell(T((10.5, 0, 7.4)), (5.2, 4.9, 4.7), D['a'], R=Rz).ell(T((14.4, 0, 5.8)), (3.6, 3.2, 2.7), D['a'], R=Rz)
    for y in (-1, 1): s.path([T((-3, y * 4, -3)), T((-1.4, y * 4.6, -6.4)), T((.6, y * 4.8, -7.2))], [2.2, 1.6, 1.5], D['a'], k=1).path([T((4, y * 3.8, -1.6)), T((6.2, y * 4.4, -4.4))], [1.5, 1.2], D['a'], k=1).ell(T((17, y * 1.3, 7.0)), .55, D['b'], op='-', k=.3)
    s.paint(lambda P, C, N: (lambda t, q: C * 0 + ((a * (1 - t) + b * t) * (1 - q) + be * q))(np.clip(N[..., 2] * .55 + .0, 0, .7)[..., None], np.clip((-N[..., 2] * .8 + .55 * (N @ (Rz @ np.array([1., 0, 0]))) - .42) * 4, 0, 1)[..., None] * ((P @ Rz)[..., 0] < 11.5)[..., None])); s.disp(lambda P, d: (cell(P * .8, 3)[0] - .5) * .32); add(s, mat('scale', ss=1.2, bump=.25), .2); e = Shape(.05)
    for y in (-1, 1): e.ell(T((13.2, y * 3.5, 8.8)), (1.5, 1.4, 1.9), '#ffffff', R=Rz).ell(T((14.0, y * 3.95, 8.7)), (1.0, .95, 1.4), D['ey'], R=Rz).ell(T((14.4, y * 4.3, 8.6)), (.55, .6, 1.0), '#100808', R=Rz).ell(T((14.6, y * 4.5, 9.4)), .36, '#ffffff')
    add(e, 'eye', .1); c = Shape(.3); ho = D.get('ho', '#f4ead0')
    for y in (-1, 1): c.path([T((9, y * 2.8, 11)), T((6.4, y * 3.8, 14)), T((3.4, y * 3.8, 15.6))], [1.15, .9, .12], ho)
    for i in range(6): x = [8, 4, 0, -4, -9, -14][i]; z = [9.6, 6.6, 5.4, 4.6, 1.6, -.6][i]; c.cap(T((x, 0, z)), T((x - 2, 0, z + 2.6 - i * .2)), .95, .1, D['w'])
    c.cap(T((-21.6, 1, 2.4)), T((-24, 1, 7)), 1.9, .1, D['w']); add(c, mat('smooth', r=.4, em=1.2 if D.get('em') else None), .16); shoot('pet_%s_%d' % (k, fr), -28, 22, -18, 30, 9, 8)

BT = {'bat': dict(a='#5a4668', b='#3a2c48', e='#ff5040', w='#7a4a70'), 'vampire': dict(a='#7a1830', b='#4a0c1c', e='#ffe040', w='#c02a40')}
def bat(k, fr):
    D = BT[k]; reset(); Rz = rot(0, 0, -50); T = lambda p: Rz @ np.array(p, float)
    for sd in (-1, 1): wing(D['w'], D['b'], D['b'], FA[fr], -12 if fr < 2 else 16, Rz, sd, (0, sd * 2, 1), .27)
    s = Shape(1); s.ell(T((0, 0, 0)), (4.6, 4.4, 5), D['a'], R=Rz).ell(T((4.4, 0, 3.4)), (3.9, 3.9, 3.7), D['a'], R=Rz)
    for y in (-1, 1): s.path([T((4, y * 2.2, 5.6)), T((3.4, y * 3.4, 9.4))], [1.6, .3], D['a']).ell(T((4.9, y * 3.0, 7.6)), (.8, .7, 1.3), '#e08a9a', k=.2, R=Rz)
    s.disp(lambda P, d: (fbm(P * .9, 3, 3) - .5) * .9); add(s, 'fur', .18); e = Shape(.05)
    for y in (-1, 1): e.ell(T((7.2, y * 1.7, 4.4)), 1.05, D['e']).ell(T((8.1, y * 1.85, 4.5)), .45, '#100808').cap(T((7.9, y * .8, 2.0)), T((8, y * .8, .6)), .4, .06, '#ffffff')
    add(e, 'eye', .09); shoot('pet_%s_%d' % (k, fr), -22, 20, -18, 24, 8, 8)
def bee(k, fr):
    a, b = ('#ffc42a', '#2a1c14') if k == 'bee' else ('#ff8420', '#241410'); reset(); Rz = rot(0, 0, -34); T = lambda p: Rz @ np.array(p, float); s = Shape(.8); s.ell(T((-3, 0, -.6)), (7, 4.7, 4.7), a, R=Rz @ rot(0, -14, 0)).ell(T((4.4, 0, 1)), (3.8, 3.7, 3.7), a, R=Rz).ell(T((9, 0, 1.4)), (3.2, 3.2, 3.2), a, R=Rz)
    A, Bk = rgb(a), rgb(b); s.paint(lambda P, C, N: np.where((((P @ Rz)[..., 0] < 1.5) & (np.sin((P @ Rz)[..., 0] * 1.35 + .4) > .1))[..., None], Bk, A)); s.disp(lambda P, d: (fbm(P * 1.1, 3, 3) - .5) * .8); add(s, 'fur', .17); q = Shape(.2); q.cap(T((-9.6, 0, -2.4)), T((-13, 0, -3.6)), .9, .05, b)
    for y in (-1, 1): q.path([T((10.6, y * 1.4, 3.8)), T((12.4, y * 2.2, 6.6)), T((14, y * 2.6, 6.8))], [.35, .3, .5], b); [q.path([T((x, y * 2.8, -2.4)), T((x + .6, y * 4, -5)), T((x - .6, y * 4, -6.6))], [.5, .4, .3], b) for x in (5.4, 3, .4)]
    add(q, 'leather', .14); e = Shape(.05)
    for y in (-1, 1): e.ell(T((10.6, y * 2.1, 2.0)), (1.3, 1.2, 1.7), '#1a0e0a', R=Rz).ell(T((11.4, y * 2.7, 2.9)), .4, '#ffffff')
    add(e, 'eye', .1); w = Shape(.1); an = [38, -8][fr]
    for y in (-1, 1):
        for x, L in ((3, 11), (.5, 8.5)): R = Rz @ rot(y * an, 0, y * (22 if x > 2 else 40)); w.ell(T((x, y * 1.6, 4)) + R @ np.array([-1.5, y * L * .55, 1.2]), (2.9, L * .56, .28), '#e8f4ff', R=R)
    add(w, mat('smooth', '#e4f0ff', r=.2, trans=.7), .2); shoot('pet_%s_%d' % (k, fr), -17, 18, -14, 20, 9, 8)
GH = {'ghost': dict(a='#ffffff', g='#cfe4ff'), 'spirit': dict(a='#bfeaff', g='#3a9aff'), 'shade': dict(a='#7a5ab8', g='#a060ff'), 'reaper': dict(a='#3a1420', g='#ff3a5a', reap=1)}
def ghost(k):
    D = GH[k]; reset(); Rz = rot(0, 0, -38); T = lambda p: Rz @ np.array(p, float); s = Shape(1.5); s.ell(T((0, 0, 3)), (8, 7.6, 8.4), D['a'], R=Rz).path([T((-1, 0, 0)), T((-3.6, 0, -6)), T((-9, 0, -10)), T((-14, 0, -9))], [7, 5, 2.6, .4], D['a'], k=3)
    for y in (-1, 1): s.path([T((3, y * 6.5, 0)), T((7, y * 8.4, 1.4))], [2.3, 1.7], D['a'])
    s.disp(lambda P, d: .35 * np.sin(P[..., 0] * 1.1 + P[..., 2] * .8)); re = D.get('reap')
    if re: s.ell(T((7.5, 0, 3.4)), (5.4, 5.2, 5.6), '#0a0406', op='-', k=.8, R=Rz)
    m = mat('smooth', r=.6, sss=.0 if re else .6, em=None if re else .22, var=.05) if not re else mat('cloth'); add(s, m, .22); e = Shape(.05)
    if re:
        sk = Shape(.6); sk.ell(T((3.4, 0, 3.6)), (4.8, 4.4, 5), '#f4ead8', R=Rz).ell(T((5.6, 0, .4)), (2.6, 2.6, 2), '#f4ead8', R=Rz); [sk.ell(T((7.4, y * 1.9, 4.2)), (1.7, 1.35, 1.6), '#0a0204', op='-', k=.2, R=Rz) for y in (-1, 1)]; add(sk, mat('bone', bs=1), .17); [e.ell(T((7.2, y * 1.9, 4.2)), .8, '#ff3a4a') for y in (-1, 1)]; add(e, mat('glow', em=8), .1)
        h = Shape(.3); h.cap(T((8, -9, -10)), T((5, -9, 17)), .7, .7, '#5a3a24'); add(h, 'wood', .2); h = Shape(.2); h.path([T((5, -9, 16)), T((11, -9, 17)), T((16, -9, 13)), T((18, -9, 8))], [1.2, 1.4, 1.0, .1], '#e0e8f4', flat=(1, 1, 1)); add(h, mat('metal'), .2)
    else:
        for y in (-1, 1): e.ell(T((7.0, y * 2.9, 4.4)), (1.1, 1.5, 2.3), '#141828' if k != 'shade' else '#ffffff', R=Rz).ell(T((8.0, y * 3.1, 5.4)), .45, '#ffffff' if k != 'shade' else '#c090ff')
        e.ell(T((8.0, 0, .8)), (.8, 1.5, 1.2), '#141828' if k != 'shade' else '#ffffff', R=Rz); add(e, 'eye', .1)
    shoot('pet_%s_0' % k, -18, 20, -16, 20, 9, 8)

FX = {'fox': dict(a='#f0802a', b='#fff4e4', t='#ffe8c8', l='#5a2a14', e='#2a1408', gl='#ff8a1f'), 'icewolf': dict(a='#c4dcec', b='#ffffff', t='#ffffff', l='#8aa8bc', e='#2a8ae0', wolf=1, ice=1), 'shadowwolf': dict(a='#5a4688', b='#8a74c0', t='#b08aff', l='#2c2048', e='#e8c0ff', wolf=1, glow=1), 'voidwolf': dict(a='#38205c', b='#6a3ab0', t='#d08aff', l='#180c30', e='#f0b0ff', wolf=1, glow=1, spk='#b060ff'), 'lion': dict(a='#f0b850', b='#ffeac0', t='#8a4a14', l='#d89a38', e='#3a2008', mane='#a85a1c'), 'kitsune': dict(a='#ffffff', b='#fff0f6', t='#ff6ab0', l='#ffd0e4', e='#d02a70', tails=7), 'starfox': dict(a='#fff4c8', b='#ffffff', t='#ffe060', l='#f0c860', e='#3a7aff', gl='#ffe890', star=1, em=.25)}
def fox(k):
    D = FX[k]; reset(); Rz = rot(0, 0, -34); T = lambda p: Rz @ np.array(p, float); w = D.get('wolf'); ln = k == 'lion'; m = lambda: mat('fur', bs=2.6, bump=.5, em=D.get('em')); s = Shape(1.3); s.ell(T((-1, 0, 9)), (8.6, 4.3, 4.7), D['a'], R=Rz).ell(T((5, 0, 9.6)), (4.6, 4.4, 5.2), D['a'], R=Rz).cap(T((6, 0, 11)), T((9.6, 0, 15)), 4.0, 3.8, D['a']).ell(T((10.4, 0, 16.4)), (4.9, 4.8, 4.5), D['a'], R=Rz).cap(T((13, 0, 15)), T((17.4, 0, 14.0)), 2.7, 1.5 if not ln else 2.4, D['a'], k=1.4)
    for y in (-1, 1):
        s.path([T((-6.4, y * 2.9, 8)), T((-8, y * 3.1, 4.6)), T((-6.8, y * 3.1, 1.2))], [2.9, 1.6, 1.4], [D['a'], D['l']]).path([T((5.6, y * 2.7, 7)), T((6.0, y * 2.8, 3.6)), T((6.2, y * 2.8, 1.2))], [2.2, 1.5, 1.4], [D['a'], D['l']]).ell(T((-5.8, y * 3.1, .9)), (2.0, 1.5, 1.1), D['l'], R=Rz, k=.6).ell(T((7.3, y * 2.8, .9)), (2.0, 1.5, 1.1), D['l'], R=Rz, k=.6)
        if ln: s.ell(T((8.6, y * 4.2, 20.6)), 1.9, D['a'], k=.6)
        else: s.path([T((9.2, y * 2.9, 19)), T((8.4, y * 3.9, 24.6 if not w else 23.6))], [2.0, .2], D['a'], k=.7)
    be = rgb(D['b']); s.paint(lambda P, C, N: (lambda q: C * (1 - q) + be * q)(np.clip((-N[..., 2] * .8 + .7 * (N @ (Rz @ np.array([1., 0, 0]))) - .30) * 3.2, 0, 1)[..., None] * ((P @ Rz)[..., 0] > 2)[..., None])); s.fn(lambda P: P[..., 2], (0, 0, 0), 1, op='-', k=.3); s.disp(lambda P, d: (fbm((P @ Rz) * [.45, 1.1, 1.1], 4, 3) - .5) * (.85 if w else .6)); add(s, m(), .2); t = Shape(1.0); n = D.get('tails', 1)
    if ln: t.path([T((-9, 0, 10)), T((-14, 0, 9)), T((-17, 0, 14))], [1.1, .8, .7], D['a']).ell(T((-17.4, 0, 16)), (1.9, 1.9, 2.7), D['t'])
    else:
        for i in range(n): f = (i - (n - 1) / 2) / max(1, n - 1) * 2 if n > 1 else 0; t.path([T((-8.4, f * 1.5, 10)), T((-13, f * 6, 12 + abs(f) * -1.5)), T((-16.4 - abs(f), f * 10, 17.5 - abs(f) * 2.5)), T((-15.4 - abs(f) * 2.4, f * 12, 23 - abs(f) * 4.5))], [1.7, 2.9 if n == 1 else 2.1, 2.7 if n == 1 else 2.0, .4], [D['a'], D['a'], D['t']], k=1.2)
    t.disp(lambda P, d: (fbm(P * [.9, .9, .4], 4, 3) - .5) * 1.7); add(t, m(), .22)
    if D.get('mane'): q = Shape(1); q.tor(T((8.4, 0, 15.6)), 5.0, 2.8, D['mane'], R=Rz @ rot(0, 74, 0), sq=(1.08, 1)).ell(T((6, 0, 11.4)), (4, 5, 4.6), D['mane'], R=Rz).disp(lambda P, d: (fbm(P * .8, 4, 3) - .5) * 3.0); add(q, 'fur', .24)
    if w: q = Shape(.8); q.path([T((6.6, 0, 19.6)), T((1, 0, 15.4)), T((-6, 0, 13.4))], [1.8, 2.3, 1.2], D['l'] if not D.get('ice') else '#ffffff').disp(lambda P, d: (fbm(P * 1.1, 4, 3) - .5) * 2.4); add(q, m(), .22)
    if D.get('spk') or D.get('ice'):
        q = Shape(.2)
        for i in range(6): x = 5 - i * 2.4; q.cap(T((x, 0, 13.4 - i * .1)), T((x - 1.6, 0, 18.0 - i * .4)), 1.0, .08, D.get('spk', '#a8e8ff'))
        add(q, mat('glow', em=2.2) if D.get('spk') else mat('ice', r=.06), .17)
    e = Shape(.05); e.ell(T((18.4, 0, 14.5)), (1.1, 1.3, 1.0), '#161010', R=Rz)
    for y in (-1, 1): e.ell(T((14.1, y * 2.7, 17.0)), (1.0, 1.0, 1.25), D['e'], R=Rz).ell(T((14.8, y * 2.95, 17.6)), .38, '#ffffff')
    add(e, mat('eye', em=1.5 if D.get('glow') else None), .1)
    if D.get('star'): q = Shape(.1); [q.ell(T(p), (.7, .7, .7), '#fffbe0') for p in [(-13, -4, 24), (-18, -2, 22), (-20, 0, 15), (2, -5, 14), (-4, -5, 11)]]; add(q, mat('glow', em=7), .15)
    shoot('pet_%s_0' % k, -23, 23, -2, 29, 9, 8)
def frog(k):
    a, b, be = ('#7ed048', '#2e7a22', '#e4f8b0') if k == 'frog' else ('#ff8a3a', '#a8320e', '#ffe4a8'); reset(); Rz = rot(0, 0, -38); T = lambda p: Rz @ np.array(p, float); s = Shape(1.6); s.ell(T((0, 0, 6)), (8.4, 7.6, 6), a, R=Rz).ell(T((4, 0, 8.4)), (6, 6.8, 4.4), a, R=Rz)
    for y in (-1, 1): s.ell(T((-5, y * 6.5, 4)), (5, 3, 4), a, R=Rz @ rot(0, -20, 0)).cap(T((-3, y * 8, 1.4)), T((3, y * 9.4, 1)), 1.6, 1.2, a, k=1).cap(T((5, y * 5.4, 4)), T((7.4, y * 6.8, 1)), 1.6, 1.3, a, k=1).ell(T((4.6, y * 4.0, 12)), 3.1, a, k=.8)
    s.ell(T((9.6, 0, 7.2)), (3, 6.2, .5), '#6a1a14', op='-', k=.4, R=Rz @ rot(0, -8, 0)); A, Bk, Be = rgb(a), rgb(b), rgb(be); s.paint(lambda P, C, N: (lambda q, sp: (C * (1 - sp) + Bk * sp) * (1 - q) + Be * q)(np.clip((-N[..., 2] * .8 + .8 * (N @ (Rz @ np.array([1., 0, 0]))) - .5) * 4, 0, 1)[..., None] * (P[..., 2] < 7.2)[..., None], ((cell(P * .28, 3)[0] < .34) & (N[..., 2] > -.2))[..., None] * .75)); s.fn(lambda P: P[..., 2], (0, 0, 0), 1, op='-', k=.3)
    if k == 'toad': s.disp(lambda P, d: -np.clip(.42 - cell(P * .55, 6)[0], 0, 1) * 2.6)
    add(s, mat('skin', r=.22, sss=.15), .2); e = Shape(.05)
    for y in (-1, 1): e.ell(T((6.0, y * 4.4, 12.6)), 2.35, '#fff6c8' if k == 'frog' else '#ffe060').ell(T((7.8, y * 4.8, 12.7)), (.8, 1.3, 1.0), '#120c08', R=Rz).ell(T((8.4, y * 5.1, 13.5)), .4, '#ffffff')
    add(e, 'eye', .12); shoot('pet_%s_0' % k, -15, 17, -2, 18, 9, 8)
GO = {'golem': dict(c0='#a8a094', c1='#4e4842', e='#ffb347', cr='#ffb347', ce=1.5), 'crystal': dict(c0='#c4f2ff', c1='#3a90bc', e='#ffffff', cr='#9ff0ff', ce=2, ice=1), 'lavagolem': dict(c0='#4a3a36', c1='#1e1414', e='#ffd040', cr='#ff5a14', ce=9), 'titan': dict(c0='#8a8a98', c1='#30303c', e='#ffe060', cr='#ffd23a', ce=5), 'ancient': dict(c0='#d8c08a', c1='#5a4822', e='#7fe8ff', cr='#4fe0ff', ce=6, moss=1)}
def golem(k):
    D = GO[k]; reset(); Rz = rot(0, 0, -34); T = lambda p: Rz @ np.array(p, float); c0, c1 = rgb(D['c0']), rgb(D['c1']); s = Shape(1.0); s.ell(T((0, 0, 17)), (8.4, 10.5, 8), '#888', R=Rz).ell(T((0, 0, 10)), (6.4, 7.6, 5), '#888', R=Rz).ell(T((4.4, 0, 27)), (6, 6, 5.4), '#888', R=Rz).cap(T((9, -3, 28.6)), T((9, 3, 28.6)), 1.8, 1.8, '#888')
    for y in (-1, 1): s.cap(T((0, y * 4.6, 8)), T((1, y * 5, 2.4)), 4, 4.4, '#888').ell(T((0, y * 11.5, 21)), (5.4, 4.8, 5.2), '#888', R=Rz).path([T((1, y * 13, 18)), T((4, y * 14, 11)), T((7, y * 13.4, 6.6))], [3.4, 3, 4], '#888'); s.ell(T((9.6, y * 2.4, 27.0)), (1.6, 1.4, 1.1), None, op='-', k=.3, R=Rz)
    s.fn(lambda P: P[..., 2], (0, 0, 0), 1, op='-', k=.4); sc = .22; s.disp(lambda P, d: np.clip(.24 - (lambda t: t[1] - t[0])(cell(P * sc, 5)), 0, 1) * 3.6 + (cell(P * .6, 8)[0] - .5) * .9 + (fbm(P * .7, 3, 5) - .5) * .8)
    def col(P, C, N): i = cell(P * sc, 5)[2]; t = np.clip(.5 - .5 * N[..., 2] + .25 * i, 0, 1)[..., None]; q = (c0 * (1 - t) + c1 * t) * (.8 + .4 * i)[..., None]; up = np.clip((N[..., 2] - .4) * 3, 0, 1)[..., None] * (1 if D.get('moss') else 0) * np.clip(fbm(P * .4, 3, 3) * 3 - 1, 0, 1)[..., None]; return q * (1 - up) + rgb('#6a9a34') * up
    s.paint(col); v, f, C = s.mesh(.32); m = mat('rock', bs=1) if not D.get('ice') else mat('ice', r=.12, bs=1); o = obj(v, f, C, m); from creatures import crackmat; crackmat(m, o, v, sc, 5, D['cr'], .08, D['ce'], .42); e = Shape(.05)
    for y in (-1, 1): e.ell(T((9.2, y * 2.4, 27.0)), (1.1, 1.15, .85), D['e'], R=Rz)
    add(e, mat('glow', em=6), .12)
    if D.get('ice'): q = Shape(.1); [q.cap(T(p), T((p[0] + d[0], p[1] + d[1], p[2] + d[2])), r_, .1, '#dffaff') for p, d, r_ in [((-3, -8, 24), (-3, -3, 10), 2.4), ((-4, -3, 24), (-3, -1, 13), 2.6), ((-3, 6, 24), (-3, 3, 10), 2.4), ((3, -2, 31), (-1, -1, 7), 1.6), ((3, 3, 31), (-1, 1, 6), 1.4)]]; add(q, mat('ice', r=.05), .25)
    if k == 'titan': q = Shape(.3); [q.path([T((3, y * 4, 31)), T((1, y * 8, 35)), T((4, y * 9.5, 40))], [1.8, 1.4, .15], '#e8d8b0') for y in (-1, 1)]; add(q, mat('bone', bs=1), .22)
    shoot('pet_%s_0' % k, -19, 21, -2, 42, 8, 8)
def turtle(k):
    dt = k == 'dturtle'; sk, sh = ('#8cb858', '#5a7a30') if not dt else ('#d8803a', '#a82c18'); reset(); Rz = rot(0, 0, -36); T = lambda p: Rz @ np.array(p, float); s = Shape(1.2); s.cap(T((8, 0, 4.6)), T((12.6, 0, 7)), 2.5, 2.6, sk).ell(T((14, 0, 7.8)), (3.8, 3.4, 3.3), sk, R=Rz).cap(T((-10, 0, 3)), T((-14, 0, 2)), 1.6, .3, sk)
    for y in (-1, 1): [s.cap(T((x, y * 6, 4)), T((x + 1, y * 7.6, 1.4)), 2.5, 2.4, sk) for x in (-6.5, 6)]
    s.fn(lambda P: P[..., 2], (0, 0, 0), 1, op='-', k=.3); s.disp(lambda P, d: (cell(P * .7, 3)[0] - .5) * .4); add(s, mat('scale', ss=1.1, bump=.25), .22); h = Shape(.6); h.ell(T((-.5, 0, 5)), (11.4, 9.6, 10), sh, R=Rz).fn(lambda P: P[..., 2] - 4.2, (0, 0, 4), 1, op='-', k=.8); S0 = rgb(sh); S1 = rgb('#c8d070' if not dt else '#ffa040')
    h.disp(lambda P, d: np.clip(.20 - (lambda t: t[1] - t[0])(cell((P @ Rz) * [.17, .17, .10] + 3.3, 8)), 0, 1) * 5); h.paint(lambda P, C, N: (lambda c: S0 * (.75 + .5 * c[2])[..., None] * (1 - .6 * np.clip(1 - (c[1] - c[0]) / .16, 0, 1))[..., None] + S1 * np.clip(.30 - c[0], 0, 1)[..., None] * 1.6)(cell((P @ Rz) * [.17, .17, .10] + 3.3, 8))); add(h, mat('smooth', r=.3, var=.1), .22); r = Shape(.4); r.tor(T((-.5, 0, 4.4)), 10.6, 1.3, '#e8d8a0' if not dt else '#5a1a10', R=Rz, sq=(1.05, .9)); add(r, mat('smooth', r=.4), .24)
    if dt: q = Shape(.2); [q.cap(T((x, y, z)), T((x - 1.6, y * 1.3, z + 5)), 1.5, .1, '#ffe0a0') for x, y, z in [(5, 0, 13), (0, 0, 14.6), (-5, 0, 13.4), (2.5, -5, 12), (-3, -5.4, 11.6), (2.5, 5, 12), (-3, 5.4, 11.6)]]; [q.path([T((12.6, y * 2, 10.4)), T((10.6, y * 2.8, 13.6))], [1, .1], '#ffe0a0') for y in (-1, 1)]; add(q, mat('bone', bs=1), .2)
    e = Shape(.05)
    for y in (-1, 1): e.ell(T((16, y * 2.3, 9)), 1.05, '#181008' if not dt else '#ffe040').ell(T((16.7, y * 2.6, 9.6)), .36, '#ffffff')
    add(e, 'eye', .1); shoot('pet_%s_0' % k, -17, 21, -2, 21, 9, 8)
def ant(k):
    q = k == 'queen'; reset(); Rz = rot(0, 0, -34); T = lambda p: Rz @ np.array(p, float); a, b = ('#a83a1c', '#5a180c') if q else ('#7a2a16', '#3a1008'); s = Shape(.7); z0 = 7.4
    if q: s.ell(T((-10.5, 0, z0 + .6)), (9.8, 7, 7), a, R=Rz)
    else: s.ell(T((-6.5, 0, z0 - .4)), (5.6, 4, 4), a, R=Rz)
    s.ell(T((-.6, 0, z0)), 1.7, a).ell(T((3, 0, z0 + .2)), (4.2, 3.0, 3.0), a, R=Rz).ell(T((9.4, 0, z0 + 2.2)), (4.0, 3.9, 3.5), a, R=Rz).cap(T((5.6, 0, z0 + .8)), T((7.4, 0, z0 + 1.6)), 1.3, 1.4, a)
    for y in (-1, 1): s.path([T((12, y * 1.5, z0 + .6)), T((14.6, y * 1.7, z0 - .2)), T((15.4, y * .4, z0 - .3))], [.9, .7, .15], b, k=.4)
    Bk = rgb(b); s.paint(lambda P, C, N: np.where((((P @ Rz)[..., 0] < -3.5) & (np.sin((P @ Rz)[..., 0] * 1.5) > .82))[..., None], Bk, C)); add(s, mat('smooth', r=.22, var=.1), .2); l = Shape(.2)
    for y in (-1, 1):
        for x, dx in ((1.2, -5), (3, .6), (5, 5.4)): l.path([T((x, y * 2, z0 - 1)), T((x + dx * .5, y * 6, z0 + 1.4)), T((x + dx, y * 8, .6)), T((x + dx * 1.25, y * 8.8, .3))], [.75, .6, .4, .4], b)
        l.path([T((11, y * 1.6, z0 + 5)), T((13, y * 3, z0 + 9)), T((17, y * 3.4, z0 + 9.6))], [.42, .36, .36], b)
    add(l, mat('smooth', r=.3), .18); e = Shape(.05)
    for y in (-1, 1): e.ell(T((11.4, y * 2.9, z0 + 3.6)), (1.0, .9, 1.35), '#140a08', R=Rz).ell(T((12.1, y * 3.3, z0 + 4.4)), .36, '#ffffff')
    add(e, 'eye', .1)
    if q: c = Shape(.3); c.tor(T((8.8, 0, z0 + 5.4)), 2.7, .6, '#fff', R=Rz); [c.cap(T((8.8 + math.cos(i * 1.257) * 2.7, math.sin(i * 1.257) * 2.7, z0 + 5.6)), T((8.8 + math.cos(i * 1.257) * 3.2, math.sin(i * 1.257) * 3.2, z0 + 9.2)), .8, .2, '#fff') for i in range(5)]; add(c, mat('gold', '#ffcf3a'), .15); w = Shape(.1); [w.ell(T((-5, y * 4, z0 + 5.4)), (8.5, 2.8, .3), '#fff', R=Rz @ rot(y * 24, 12, y * -14)) for y in (-1, 1)]; add(w, mat('smooth', '#e8f0ff', r=.2, trans=.7), .22)
    shoot('pet_%s_0' % k, -23, 20, -2, 21, 9, 8)
ALL = [('bird', k, f) for k in BIRD for f in range(5)] + [('pdragon', k, f) for k in DRP for f in range(5)] + [('bat', k, f) for k in BT for f in range(5)] + [('bee', k, f) for k in ('bee', 'hornet') for f in range(2)] + [('ghost', k) for k in GH] + [('fox', k) for k in FX] + [('frog', k) for k in ('frog', 'toad')] + [('golem', k) for k in GO] + [('turtle', k) for k in ('turtle', 'dturtle')] + [('ant', k) for k in ('queen', 'ant')] + [('owl', 'owl', f) for f in range(5)]
def owl(k, fr):
    reset(); Rz = rot(0, 0, -46); T = lambda p: Rz @ np.array(p, float); s = Shape(1.2); s.ell(T((0, 0, 0)), (7, 7, 9), '#8a6442', R=Rz).ell(T((2, 0, 7)), (6.6, 7.2, 6), '#8a6442', R=Rz)
    for y in (-1, 1): s.path([T((2, y * 4, 11)), T((2, y * 6, 16))], [2.2, .3], '#6a4a30').ell(T((6.4, y * 3, 7.6)), (2.4, 3.3, 3.4), '#f0dcb4', k=.4, R=Rz)
    be = rgb('#e8d0a0'); s.paint(lambda P, C, N: (lambda q: C * (1 - q) + be * (.75 + .35 * np.sin(P[..., 2] * 2.6 + np.sin(P[..., 1] * 2) * 1.2))[..., None] * q)(np.clip(((N @ (Rz @ np.array([1., 0, 0]))) - .35) * 4, 0, 1)[..., None] * (P[..., 2] < 3)[..., None])); s.disp(lambda P, d: (cell(P * [.7, .7, .5], 3)[0] - .5) * .9); add(s, 'fur', .22); V = Shape(.25); a = FA[fr]
    for sd in (-1, 1):
        A = math.radians(a); p3 = lambda u, v: T((v, sd * (5 + math.cos(A) * u), 2 + math.sin(A) * u))
        for j in range(8): u = 1 + j * 1.8; V.path([p3(u * .7, 1.5), p3(u, -2.5), p3(u + 1.6, -7 + abs(j - 4) * .5)], [1.3, 1.5, .5], ['#6a4a30', '#a88458'], k=.1)
    add(V, mat('smooth', r=.7), .22); e = Shape(.05)
    for y in (-1, 1): e.ell(T((8.0, y * 2.9, 7.8)), (1.2, 2.3, 2.4), '#ffc42a', R=Rz).ell(T((9.0, y * 2.8, 7.8)), (.6, 1.3, 1.4), '#140c08', R=Rz).ell(T((9.6, y * 2.8 - .6, 8.7)), .42, '#ffffff')
    e.cap(T((8.6, 0, 6.8)), T((10, 0, 4.6)), 1.1, .15, '#e09028'); add(e, 'eye', .11); shoot('pet_owl_%d' % fr, -20, 18, -14, 22, 8, 8)
if __name__ == '__main__':
    a, n = (int(x) for x in sys.argv[1].split('/')) if '/' in sys.argv[1] else (0, 1); pick = sys.argv[1].split(',') if '/' not in sys.argv[1] else None
    for i, j in enumerate(ALL):
        if (pick and (j[1] + ':' + str(j[2]) if len(j) > 2 else j[1]) in pick) or (not pick and i % n == a):
            try: globals()[j[0]](*j[1:])
            except Exception as ex: print('ERR', j, repr(ex)[:200], flush=True)
