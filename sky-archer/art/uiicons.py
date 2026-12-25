"""Little 3D pictures for the menus and the round buttons."""
from bl import *
Rz = rot(0, 0, -26); T = lambda p: Rz @ np.array(p, float)
def fin(n, R=13): shoot('u_' + n, -R, R, -R, R, 6, 14)
def disc(s, r, h, y, col, k=.3): return s.fn(lambda P: (lambda q: np.hypot(np.maximum(np.hypot(q[..., 0], q[..., 2]) - r + .5, 0), np.maximum(np.abs(q[..., 1] - y) - h + .5, 0)) - .5)(P @ Rz), T((0, y, 0)), r + h, col, k=k)
def target():
    reset(); s = Shape(.1)
    for i, (r, c) in enumerate([(10.5, '#f4f0e6'), (8.2, '#e23a30'), (5.8, '#f4f0e6'), (3.4, '#e23a30'), (1.4, '#ffd24a')]): disc(s, r, 1.6, -i * .45, c, .05)
    add(s, mat('smooth', r=.45), .2); a = Shape(.2); a.cap(T((1, -3, 1)), T((9, -11, 9)), .7, .7, '#c08a50'); add(a, 'wood', .2); f = Shape(.1); [f.cap(T((7 + i, -9 - i, 7 + i)), T((9.5 + i, -11.5 - i + j, 9.5 + i - j)), .9, .5, '#5ab0ff') for i in (0, 1.4) for j in (-1.4, 1.4)]; add(f, mat('smooth', r=.6), .2); fin('target')
def star():
    reset(); s = Shape(1.2); P5 = [(math.sin(i * math.tau / 5) * 10.5, 0, math.cos(i * math.tau / 5) * 10.5) for i in range(5)]
    for p in P5: s.cap((0, 0, 0), T(p), 4.6, 1.1, '#fff')
    s.ell((0, 0, 0), (5, 4, 5), '#fff'); add(s, mat('gold', '#ffd030', r=.25, metal=.6, em=.3), .22); fin('star')
def trophy():
    reset(); s = Shape(.6); s.fn(lambda P: np.maximum(np.abs(np.hypot(P[..., 0], P[..., 1]) - (6.6 - .055 * np.clip(9 - P[..., 2], 0, 11) ** 2)) - .7, np.maximum(P[..., 2] - 10, -1.6 - P[..., 2])) * .8, (0, 0, 4), 10, '#fff').ell((0, 0, -1.2), (2.6, 2.6, 1.6), '#fff').cap((0, 0, -1), (0, 0, -6), 1.2, 1.6, '#fff').ell((0, 0, -7), (4.6, 4.6, 1.4), '#fff').tor((0, 0, 9.8), 6.6, .8, '#fff')
    for x in (-1, 1): s.path([(x * 6.2, 0, 8), (x * 10.6, 0, 7.4), (x * 9.8, 0, 2.8), (x * 4.6, 0, .4)], [.8, .9, .9, .7], '#fff')
    add(s, mat('gold', '#ffcc30', metal=.7, em=.18), .22); b = Shape(.4); b.box((0, 0, -10), (5.6, 5.6, 1.9), .6, '#6a3a20'); add(b, 'wood', .25); fin('trophy')
def medal():
    reset(); r = Shape(.2); [r.path([T((x * 7, 1, 12)), T((0, 0, 1))], [3, 3], c, flat=(1, 1.0, 1)) for x, c in ((-1, '#3a7af0'), (1, '#e2483d'))]; r.ell((0, 0, 4), (13, 1.2, 13), None, op='&') if 0 else None; add(r, 'cloth', .3); s = Shape(.3); disc(s, 7.6, 1.5, -2, '#fff').ell(T((0, -2, -4)), 1, '#fff'); s.p = []; s.fn(lambda P: (lambda q: np.maximum(np.hypot(q[..., 0], q[..., 2] + 4) - 7.6 - .5 * np.cos(np.arctan2(q[..., 0], q[..., 2] + 4) * 12), np.abs(q[..., 1] + 3.2) - 1.4) * .8)(P @ Rz), T((0, -3, -4)), 9, '#fff').tor(T((0, -4.6, -4)), 5.2, .6, '#fff', R=Rz @ rot(90, 0, 0)).ell(T((0, -4.4, -4)), (2.6, 1.6, 2.6), '#fff', R=Rz); add(s, mat('gold', '#ffcc30', metal=.6, em=.22), .22); fin('medal')
def scroll():
    reset(); s = Shape(.3); s.fn(lambda P: (lambda q: np.maximum(np.maximum(np.abs(q[..., 1] + .9 * np.sin(q[..., 2] * .35)) - .5, np.abs(q[..., 0]) - 7), np.abs(q[..., 2]) - 8.6))(P @ Rz), (0, 0, 0), 12, '#f8e6b8'); [s.cap(T((-8, 0, z)), T((8, 0, z)), 2.0, 2.0, '#f0d49a') for z in (9, -9)]; s.paint(lambda P, C, N: (lambda q: np.where(((np.abs((q[..., 2] + 6) % 3.4 - 1.7) < .42) & (np.abs(q[..., 0]) < 4.8 - 1.4 * (q[..., 2] < -4)) & (np.abs(q[..., 2]) < 6.6) & (N[..., 1] < -.4))[..., None], rgb('#7a4a24'), C))(P @ Rz)); add(s, mat('smooth', r=.8), .2); k = Shape(.2); [k.ell(T((x, 0, z)), 1.7, '#c8302a') for x in (-9, 9) for z in (-9, 9)]; add(k, mat('smooth', r=.3), .25); fin('scroll')
def wheel():
    reset(); s = Shape(.05); cs = ['#4d96ff', '#6bcb77', '#ffd93d', '#b983ff', '#4fd1c5', '#ff9f45', '#ff7eb6', '#ff6b6b']; disc(s, 9.6, 1.4, 0, '#fff'); s.paint(lambda P, C, N: (lambda q: np.stack([rgb(c) for c in cs])[(np.floor((np.arctan2(q[..., 0], q[..., 2]) / math.tau + .5) * 8).astype(int)) % 8])(P @ Rz)); add(s, mat('smooth', r=.35), .2); g = Shape(.2); g.tor((0, 0, 0), 9.9, 1.2, '#fff', R=Rz @ rot(90, 0, 0)); [g.ell(T((math.sin(i * math.tau / 8 + .4) * 9.9, -1.2, math.cos(i * math.tau / 8 + .4) * 9.9)), .8, '#fff') for i in range(8)]; g.ell(T((0, -1.4, 0)), 2.2, '#fff'); add(g, mat('gold', '#ffcc30', metal=.7, em=.15), .22); p = Shape(.2); p.cap(T((0, -2.4, 12)), T((0, -2.4, 7.4)), 2.2, .3, '#ff4a3a'); add(p, mat('smooth', r=.3), .2); fin('wheel')
def crown():
    reset(); s = Shape(.7); s.tor((0, 0, -5), 8.6, 1.7, '#fff', sq=(1, .9)); [s.cap((math.cos(a) * 8.4, math.sin(a) * 7.6, -5), (math.cos(a) * 9.8, math.sin(a) * 8.8, 5.6), 2.2, .7, '#fff').ell((math.cos(a) * 9.9, math.sin(a) * 8.9, 6.6), 1.4, '#fff') for a in [i * math.tau / 7 - math.pi / 2 for i in range(7)]]; add(s, mat('gold', '#ffcc30', metal=.7, em=.18), .22); j = Shape(.1); [j.ell((math.cos(a) * 10, math.sin(a) * 9, -5), 1.4, c) for a, c in zip([i * math.tau / 7 - math.pi / 2 for i in range(7)], ['#ff3a5a', '#3a9aff', '#4ad06a'] * 3)]; add(j, mat('eye', r=.05), .2); fin('crown')
def flame():
    for n, a, b, m in (('fire', '#ff5a14', '#ffe060', 2.0),):
        reset(); s = Shape(2.6); s.ell((0, 0, -5), (7.6, 5, 6.4), a).path([(1.5, 0, -2), (-3.6, 0, 4), (1.4, 0, 12)], [6, 4, .3], a).cap((5.4, 0, -4), (7.6, 0, 4), 3, .3, a).cap((-5.4, 0, -4), (-8, 0, 2.6), 3, .3, a); add(s, mat('glow', em=.9), .25); s = Shape(2); s.ell((0, -4.4, -6), (4.4, 2.4, 4.4), b).cap((.4, -4.4, -4), (0, -4.4, 4), 3, .3, b); add(s, mat('glow', em=1.4), .25); fin(n)
def snow():
    reset(); s = Shape(.6)
    for i in range(6): a = i * math.tau / 6; d = np.array([math.sin(a), 0, math.cos(a)]); s.cap((0, 0, 0), d * 11, 1.5, 1.1, '#dff6ff'); [s.cap(d * 6.4, d * 6.4 + np.array([math.sin(a + e), 0, math.cos(a + e)]) * 4.2, 1.0, .7, '#dff6ff') for e in (-.95, .95)]
    s.ell((0, -.6, 0), 3, '#ffffff'); add(s, mat('ice', r=.08, em=.35), .22); fin('ice')
def bomb():
    reset(); s = Shape(.6); s.ell((-1.4, 0, -2.4), 8.6, '#2c2c3a').cap((3.6, -1, 4), (5.4, -1.4, 6.6), 2.8, 2.6, '#3c3c4e'); add(s, mat('smooth', r=.18), .25); f = Shape(.2); f.path([(5.2, -1.4, 7), (8, -1.6, 10), (10.4, -1.6, 9.4)], [.7, .6, .5], '#e0c090'); add(f, 'cloth', .2); g = Shape(.1); g.ell((10.8, -1.8, 9.4), 1.6, '#ffc040'); [g.cap((10.8, -1.8, 9.4), (10.8 + math.cos(a) * 3.6, -1.8, 9.4 + math.sin(a) * 3.6), .6, .1, '#ffe080') for a in np.arange(6) * 1.047]; add(g, mat('glow', em=5), .18); fin('bomb')
def book():
    reset(); s = Shape(.4); s.box((0, 0, 0), (7.6, 2.6, 10), .8, '#2f5fc8', R=Rz); add(s, 'leather', .25); p = Shape(.2); p.box(T((.9, 0, 0)), (7.4, 1.9, 9.2), .3, '#fff4dc', R=Rz); add(p, mat('smooth', r=.8), .25); g = Shape(.2); g.box(T((0, -2.7, 0)), (3.4, .5, 4.4), .4, '#fff', R=Rz).box(T((-6, -2.7, 0)), (.7, .5, 9.6), .3, '#fff', R=Rz); [g.box(T((x, 0, z)), (1.3, 3.0, 1.3), .4, '#fff', R=Rz) for x in (7,) for z in (-9.2, 9.2)]; add(g, mat('gold', '#ffcc40', em=.1), .22); fin('book')
def duel():
    reset(); s = Shape(.3); g = Shape(.3)
    for x in (-1, 1): d = np.array([x, 0, 1.0]) / 1.414; n = np.array([-d[2], 0, d[0]]); o = np.array([0, x * 1.4, 0]); s.cap(-d * 4 + o, d * 12.4 + o, 1.7, .5, '#fff', flat=(1, 1.8, 1)); g.cap(-d * 5 - n * 4 + o, -d * 5 + n * 4 + o, 1, 1, '#fff').cap(-d * 5 + o, -d * 10 + o, 1.1, 1.1, '#6a3a20').ell(-d * 11 + o, 1.6, '#fff')
    add(s, mat('metal', '#eef4ff', em=.05), .2); add(g, mat('gold', '#ffc840', em=.1), .2); fin('duel')
def paw():
    reset(); s = Shape(1); s.ell((0, 0, -3.6), (6.4, 3.4, 5.4), '#ff9a4a'); [s.ell((x, 0, z), (2.4, 2.2, 3.1), '#ff9a4a', k=.2) for x, z in ((-7.4, 2.4), (-2.8, 7), (2.8, 7), (7.4, 2.4))]; add(s, mat('smooth', r=.3, em=.12), .25); fin('paw')
def up():
    reset(); s = Shape(.6); s.path([(-7.4, 0, .6), (0, 0, 8.6), (7.4, 0, .6)], [2.7, 2.7, 2.7], '#8af07a').cap((0, 0, 6), (0, 0, -9.6), 2.9, 2.9, '#8af07a'); add(s, mat('smooth', r=.25, em=.25), .25); fin('jump')
def clover():
    reset(); s = Shape(.8); [s.ell((math.sin(a) * 5, 0, math.cos(a) * 5 + 1.4), (4.4, 2, 4.4), '#4ec84a') for a in (0.785, 2.356, 3.927, 5.498)]; s.path([(0, 0, 0), (1, 0, -6), (3.4, 0, -10.6)], [1.1, .9, .7], '#3aa038'); add(s, mat('smooth', r=.3, em=.12), .25); fin('clover')
if __name__ == '__main__':
    for f in (target, star, trophy, medal, scroll, wheel, crown, flame, snow, bomb, book, duel, paw, up, clover):
        try: f()
        except Exception as e: print('ERR', f.__name__, repr(e)[:200])
