"""The twelve bows, the arrow, the sword and the shields, each lying along +x with the grip at the origin."""
from bl import *
BW = [('wood', '#7a4a24', 0), ('hunter', '#9a5a28', 1), ('recurve', '#4a2a16', 2), ('long', '#a87440', 0), ('bone', '#efe6d0', 3), ('composite', '#2c2a2e', 2), ('iron', '#8e98a4', 4), ('elven', '#cfe0a8', 5), ('frost', '#a8e4fa', 6), ('fire', '#e2521c', 7), ('storm', '#7a68f0', 8), ('dragon', '#a8141c', 9)]
def bow(i):
    n, col, st = BW[i]; reset(); L = [21, 21.5, 20.5, 24.5, 21, 21, 21.5, 23, 22, 22.5, 22.5, 24][i]; rc = {0: 0, 1: 1.5, 2: 5.5, 3: 2, 4: 5, 5: 2.5, 6: 3, 7: 4, 8: 4, 9: 5}[st]; k = dict(wood='wood', hunter='wood', recurve='wood', long='wood', bone='bone', composite='leather', iron='metal', elven='wood', frost='ice', fire='smooth', storm='metal', dragon='scale')[n]
    s = Shape(.6)
    for sg in (-1, 1):
        P = []; R = []
        for q in range(9): u = q / 8; P.append((-7.5 * u ** 1.8 + (rc * max(0, u - .74) / .26 if rc else 0), 0, sg * L * u)); R.append(1.75 * (1 - .62 * u) + (.35 if st in (4, 9) else 0))
        s.path(P, R, [mixc(col, '#ffffff', .0 + .22 * (q > 5)) for q in range(8)], flat=(1.0, 1.0, 1), k=.4)
        if st == 9:
            for u in (.25, .45, .65): z = sg * L * u; x = -7.5 * u ** 1.8; s.cap((x + .5, 0, z), (x + 4.2 - 2 * u, 0, z + sg * 2.6), 1.0, .15, '#ffcf6a')
        if st == 5:
            for u in (.35, .6): z = sg * L * u; x = -7.5 * u ** 1.8; s.path([(x, 0, z), (x + 3.2, 0, z + sg * 1), (x + 4, 0, z + sg * 3.6)], [.8, .7, .2], '#f4ffd8')
        if st in (6, 7, 8):
            for u in (.3, .55, .8): z = sg * L * u; x = -7.5 * u ** 1.8; s.cap((x, 0, z), (x + 3.4 - u, 0, z + sg * 3.4), 1.25, .1, {6: '#ffffff', 7: '#ffd060', 8: '#e8e0ff'}[st])
        if st == 3: s.ell((-7.5 + rc, 0, sg * L), 1.7, '#fff8e8')
    add(s, mat(k, **({'gs': (1, 1, .1)} if k == 'wood' else {})), .17)
    if st in (1, 2, 5) or i in (3,):
        g = Shape(.2)
        for sg in (-1, 1):
            for u in (.22, .52, .9): g.tor((-7.5 * u ** 1.8 + (rc * max(0, u - .74) / .26), 0, sg * L * u), 1.75 * (1 - .55 * u) + .15, .42, '#fff')
        add(g, mat('gold', '#e8bc50'), .15)
    if st in (6, 7, 8, 9):
        g = Shape(.3); gc = {6: '#7fe0ff', 7: '#ffb030', 8: '#b8a0ff', 9: '#ff5a30'}[st]
        for sg in (-1, 1): g.ell((-.6, -1.4, sg * 5.6), 1.35, gc); 
        add(g, mat('glow', em=5), .15)
    h = Shape(.4); h.cap((0, 0, -3.6), (0, 0, 3.6), 2.0, 2.0, '#4a2c18' if st < 4 else '#2a1c20')
    for z in (-3.6, 3.6): h.tor((0, 0, z), 1.9, .5, '#7a5230')
    add(h, 'leather', .16); shoot('bow%d' % i, -11, 8, -27, 27, 6, 0)
def arrow():
    reset(); s = Shape(.2); s.cap((-33, 0, 0), (-6, 0, 0), .78, .78, '#c08a50'); add(s, mat('wood', gs=(.12, 1, 1)), .16); h = Shape(.15); h.fn(lambda P: np.maximum(np.abs(P[..., 2]) * .93 + (P[..., 0]) * .36 + np.abs(P[..., 1]) * 1.2, -8.6 - P[..., 0] + .5 * np.abs(P[..., 2])), (-4, 0, 0), 6, '#fff'); h.cap((-9.5, 0, 0), (-6.5, 0, 0), 1.15, 1.15, '#fff'); add(h, mat('metal', '#dfe6ee'), .13); shoot('arrow', -37, 2, -5, 5, 6, 0)
    reset(); f = Shape(.05)
    for sg in (-1, 1): f.fn(lambda P, sg=sg: np.maximum.reduce([np.abs(P[..., 1]) - .3, -sg * P[..., 2] + .5, sg * P[..., 2] - 3.9 + .0 * P[..., 0], P[..., 0] + 23.5 + sg * P[..., 2] * .9, -34.5 - P[..., 0] - sg * P[..., 2] * .1]), (-29, 0, 0), 7, '#ffffff')
    f.cap((-34.6, 0, 0), (-33, 0, 0), 1, 1, '#ffffff'); f.paint(lambda P, C, N: C * (.86 + .14 * np.sin((P[..., 0] + np.abs(P[..., 2]) * .9) * 5))[..., None]); add(f, mat('smooth', r=.8), .13); shoot('fletch', -37, 2, -5, 5, 6, 0)
def swords():
    for n, bc, g, L in (('sword', '#e8eef6', '#e0b85a', 27), ('sword2', '#fff0c8', '#e0b040', 33)):
        reset(); s = Shape(.3); s.fn(lambda P: np.maximum(np.abs(P[..., 2]) * .8 + np.abs(P[..., 1]) * 1.4 - np.interp(P[..., 0], [4, L - 6, L], [2.1, 1.8, .05]), np.maximum(4 - P[..., 0], P[..., 0] - L)), (L / 2, 0, 0), L / 2, '#fff'); add(s, mat('metal', bc), .16)
        h = Shape(.4); h.cap((4, 0, -5.4), (4, 0, 5.4), 1.1, 1.1, '#fff').ell((-5, 0, 0), 1.9, '#fff').ell((4, -1, 0), 1.6, '#fff'); add(h, mat('gold', g), .16); w = Shape(.3); w.cap((-4, 0, 0), (3, 0, 0), 1.25, 1.25, '#5a3018'); add(w, 'leather', .16); shoot(n, -8, 35, -8, 8, 6, 0)
def shields():
    Y = rot(0, 0, -50)
    def body(col, trim, em):
        def f(P, e=0): q = P @ Y; z = q[..., 2]; w = np.interp(z, [-16, -13, -6, 4, 14], [.2, 4.6, 9.6, 11, 11]) - e; return np.maximum(np.maximum(np.abs(q[..., 1]) - w, np.abs(z + 1 - e * 0) - 14.6 + e), np.abs(q[..., 0] + .035 * q[..., 1] ** 2) - 1.0) * .8
        s = Shape(.5); s.fn(lambda P: f(P), (0, 0, 0), 18, '#fff'); add(s, mat('metal', trim), .28); s = Shape(.5); s.fn(lambda P: f(P - Y @ np.array([.7, 0, 0]), 2.1), (0, 0, 0), 18, col); add(s, mat('leather', r=.4), .28); g = Shape(.5); em(g, lambda p: Y @ np.array(p, float)); add(g, mat('gold', '#f2c24a'), .22)
    def cross(g, T): g.cap(T((1.8, 0, -9)), T((1.8, 0, 9.5)), .95, .95, '#fff', flat=(1, 1, 1)).cap(T((1.4, -7, 3)), T((1.4, 7, 3)), .95, .95, '#fff').ell(T((2.2, 0, 3)), 2.3, '#fff')
    reset(); body('#2f62c8', '#dfe6ee', cross); shoot('shield', -13, 13, -18, 17, 6, 6)
    reset(); body('#9a2a24', '#8e98a4', lambda g, T: g.ell(T((2, 0, 2)), 3.4, '#fff')); shoot('shield2', -13, 13, -18, 17, 6, 6)
if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if a in ('all', 'bows'): [bow(i) for i in range(12)]
    if a in ('all', 'misc'): arrow(); swords(); shields()
