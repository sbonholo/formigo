"""Archers and warriors: every look is sculpted once and rendered as separate parts the game moves on its own skeleton."""
from bl import *
P5 = 5  # pixels per game unit
B = dict(hood='#4f8f36', hood2='#21451a', tunic='#62963c', tunic2='#2f5a24', trim='#d9b45a', pants='#6a5038', boot='#4a3020', skin='#f0b98c', eye='#5a3a1a', brow='#5a3018', cape='#c8402c', glove='#7a4c2a', belt='#5a3418', head='hood', torso='tunic', foe=0)
LOOKS = {
 'ranger': {},
 'knight': dict(hood='#3a5ab0', hood2='#1a2650', tunic='#3f62bc', tunic2='#20346e', trim='#e8c25a', pants='#4a5060', boot='#2c303a', skin='#dba57e', cape='#2f5fd0', glove='#3a4258', head='knight', torso='plate', plume='#4d8bff', metal='#c4ccd8'),
 'ninja': dict(hood='#26262e', hood2='#0c0c12', tunic='#2c2c36', tunic2='#15151b', trim='#c41e2a', pants='#24242c', boot='#121216', skin='#dba57e', cape='#d02a34', glove='#1a1a20', belt='#b01c28', head='ninja', torso='wrap'),
 'viking': dict(hood='#8a6238', hood2='#46301a', tunic='#8a6840', tunic2='#4a341e', trim='#c9a050', pants='#5a4a3c', boot='#38281a', skin='#e8b48e', eye='#3a6a9a', brow='#b8541c', cape='#6b4a2a', glove='#6a4826', head='viking', torso='fur', beard='#d8702a', metal='#aab0b8'),
 'p2': dict(hood='#2f62b4', hood2='#142a58', tunic='#4a7ccc', tunic2='#22407c', trim='#ffd24a', pants='#3a3c4c', boot='#22242e', skin='#c98e6a', eye='#2a1a10', brow='#1e140c', cape='#ffc23a', glove='#33405e'),
 'bandit': dict(hood='#a05c34', hood2='#4c2814', tunic='#a86c40', tunic2='#5e3820', trim='#d9a441', pants='#5c5044', boot='#30261e', skin='#d89c74', eye='#a02818', brow='#2a180e', cape='#7a3c20', glove='#4a3422', head='mask', maskc='#3a2c2a', foe=1),
 'guard': dict(hood='#6f7f96', hood2='#2f3844', tunic='#4a6ea8', tunic2='#2a4068', trim='#cdd6e0', pants='#484c58', boot='#26282e', skin='#d8a078', eye='#a02818', brow='#30241c', cape='#355a9c', glove='#3a4250', head='kettle', torso='mail', metal='#aeb8c6', foe=1),
 'warrior': dict(hood='#4a4f58', hood2='#16181b', tunic='#8c2a26', tunic2='#4a1212', trim='#b8a070', pants='#34343a', boot='#1a1a1e', skin='#c79a78', cape='#6e1c1c', glove='#2a2a30', head='closed', torso='plate', metal='#6e7682', ec='#ff5a3a', foe=1),
 'master': dict(hood='#1c1a1e', hood2='#08070a', tunic='#2a2220', tunic2='#120e0e', trim='#e0b040', pants='#1c1a1e', boot='#0e0c0e', skin='#c08a68', cape='#8a1c1c', glove='#1a1614', head='kabuto', torso='plate', metal='#2e2a30', metal2='#e0b040', ec='#ffcf3a', foe=1),
 'boss': dict(hood='#2c2a30', hood2='#0a090c', tunic='#8c1a22', tunic2='#40090e', trim='#e0b85a', pants='#242228', boot='#121014', skin='#b8805f', cape='#a01820', glove='#1c1a1e', head='horned', torso='plate', metal='#4a464e', ec='#ff4a34', foe=1),
 'giant': dict(hood='#201c20', hood2='#050405', tunic='#5e0e14', tunic2='#260508', trim='#c4161f', pants='#1a161a', boot='#0a080a', skin='#a87458', cape='#6e0c14', glove='#141014', head='demon', torso='spikes', metal='#2c262c', ec='#ff3b2f', foe=1),
 'fire': dict(hood='#4a1e14', hood2='#1c0a06', tunic='#9a3414', tunic2='#3e1208', trim='#ffa03a', pants='#30201a', boot='#160e0a', skin='#c0805a', cape='#d8481a', glove='#2a1610', head='ember', torso='plate', metal='#3e2c28', ec='#ffb347', foe=1),
 'ice': dict(hood='#dcecf6', hood2='#8ab0c8', tunic='#5f98c4', tunic2='#2c5478', trim='#f4fbff', pants='#4a6076', boot='#dce8f0', skin='#e4bc9e', eye='#1e7ac0', brow='#c8d8e4', cape='#a8d4ec', glove='#f0f6fa', head='furhood', torso='furcoat', foe=1),
 'gold': dict(hood='#d8ac38', hood2='#7a5414', tunic='#f0e2b8', tunic2='#a8843c', trim='#ffd24a', pants='#6a5424', boot='#8a6418', skin='#dba57e', cape='#fff0c8', glove='#c89a30', head='winged', torso='plate', metal='#f2c24a', gold=1, ec='#ffffff', foe=1),
 'sky': dict(hood='#e8eef8', hood2='#8a9ab8', tunic='#3f66c8', tunic2='#1e3474', trim='#ffd24a', pants='#3c486c', boot='#20283c', skin='#dba57e', cape='#ffd24a', glove='#e0e6f0', head='winged', torso='plate', metal='#e6ecf6', ec='#8fd0ff', foe=1),
}
fold = lambda a, f, s=0: (lambda P, d: (fbm(P * f, 3, s) - .5) * a)
def armor(L): return mat('gold' if L.get('gold') else 'metal', L.get('metal'))

def eyes(T, R, L, shut=0, foe=0, glow=None, big=1.):
    e = Shape(.05); b = Shape(.4)
    if glow:
        g = Shape(.05)
        for y in (-3.2, 3.2): g.ell(T((9.3, y, 63.2)), (1.0, 1.9, 1.05), glow, R=R @ rot(-14 * np.sign(y), 0, 0))
        add(g, mat('glow', em=9), .15); return
    for y in (-3.5, 3.5):
        if shut: b.path([T((9.5, y - 1.9, 63.5)), T((9.9, y, 62.7)), T((9.5, y + 1.9, 63.5))], [.42, .5, .42], '#3a1c10'); continue
        e.ell(T((8.2, y, 63.4)), (1.5, 2.15, 2.75 * big), '#f4f6fa', R=R).ell(T((8.95, y * .92, 63.2)), (.95, 1.55, 2.0 * big), L['eye'], R=R).ell(T((9.4, y * .9, 63.1)), (.62, .85, 1.15 * big), '#0c0808', R=R).ell(T((9.95, y * .92 - .6, 64.1)), .48, '#ffffff')
    for y in (-3.5, 3.5):
        s = np.sign(y); up = .5 if shut else 0
        if foe: a, c = (9.4, y - s * 1.7, 65.9 + up), (8.8, y + s * 2.1, 67.7 + up)
        else: a, c = (9.4, y - s * 1.8, 67.6 + up), (8.7, y + s * 2.1, 67.0 + up)
        b.cap(T(a), T(c), .72, .5, L['brow'])
    if not shut: add(e, 'eye', .13)
    add(b, 'hair', .16)

def head(L, shut=0):
    Rz = rot(0, 0, -44); T = lambda p: Rz @ (np.array(p, float) - [0, 0, 62]) + [0, 0, 62]; k = L['head']; foe = L['foe']; h, hd = L['hood'], L['hood2']; ec = L.get('ec')
    f = Shape(1.4); sk = L['skin']; f.ell(T((.8, 0, 62.5)), (9.2, 8.3, 9.6), sk, R=Rz).ell(T((4, 0, 57)), (5.2, 5.4, 4), sk, k=2.5, R=Rz).cap(T((9.3, 0, 62.4)), T((10.8, 0, 60.4)), .75, 1.3, mixc(sk, '#e06a4a', .22), k=1.3).cap((0, 0, 50), (0, 0, 58), 4, 4, sk, k=1)
    for y in (-1, 1): f.ell(T((7.6, y * 4.6, 59)), (2.4, 2.2, 2), mixc(sk, '#ff6a50', .25), k=2, R=Rz)
    mo = mixc(sk, '#5a1410', .75)
    if shut: f.ell(T((9.0, 0, 56.8)), (.9, 1.5, 1.1), mo, k=.5, R=Rz)
    elif foe: f.cap(T((8.9, -2, 56.6)), T((8.9, 2, 56.6)), .45, .45, mo, k=.4)
    else: f.path([T((8.7, -2.1, 57.7)), T((9.1, 0, 56.9)), T((8.7, 2.1, 57.7))], [.35, .5, .35], mo, k=.4)
    if k not in ('closed', 'demon', 'kabuto', 'ember'): add(f, mat('skin'), .28)
    def hood(cloth='cloth', op=(10.5, 8.6, 10.2), tip=1, ocol=None):
        s = Shape(1.2); s.ell(T((-.5, 0, 64)), (12, 11, 12.3), h, R=Rz)
        if tip: s.path([T((-6, 0, 67)), T((-13, 0, 62)), T((-16.5, 0, 55))], [7, 4, 1.3], h, k=5)
        s.ell(T((-1, 0, 53)), (10.6, 10.2, 4.6), h, k=3, R=Rz).ell(T((.6, 0, 63.4)), (10.3, 9.5, 10.6), hd, k=.6, op='-', R=Rz).ell(T((12.2, 0, 62.8)), op, ocol or h, k=1.4, op='-', R=Rz).disp(fold(1.5, [.22, .22, .11], 3)); add(s, cloth, .3)
    def helm(z=63.5, rim=1.2, face=True, M=None, r=(11.6, 10.6, 12.2), nose=True):
        M = M or armor(L); s = Shape(.5); s.ell(T((0, 0, 63.6)), r, '#fff', R=Rz).ell(T((.2, 0, 63.2)), (r[0] - .9, r[1] - .9, r[2] - .9), '#fff', k=.3, op='-', R=Rz)
        s.fn(lambda P: P[..., 2] - z, (0, 0, 60), 1, op='-', k=.3)
        s.tor(T((0, 0, z + .4)), 11.0, rim, '#fff', R=Rz, sq=(1.04, .96), k=.4)
        if nose: s.box(T((11.3, 0, z - 2.4)), (.7, 1.0, 4), .4, '#fff', R=Rz)
        s.path([T((10.6, 0, z + 2)), T((6.5, 0, 73.2)), T((0, 0, 76)), T((-6.5, 0, 73.2)), T((-10.6, 0, z + 2))], [.9, 1.0, 1.1, 1.0, .9], '#fff', k=.4); add(s, M, .28)
        rv = Shape(.05)
        for a in range(0, 360, 36): rv.ell(T((11.9 * math.cos(math.radians(a)), 11.1 * math.sin(math.radians(a)), z + .4)), .62, '#fff')
        add(rv, mat('gold', L['trim']), .18)
    if k == 'hood': hood()
    elif k in ('mask', 'ninja'):
        hood(tip=k == 'mask', op=(10.5, 8.4, 9.6) if k == 'mask' else (9.6, 8.6, 5.2)); m = Shape(1); mc = L.get('maskc', L['hood'])
        m.ell(T((1.6, 0, 57.4)), (9.4, 8.7, 5.8), mc, R=Rz).ell(T((8.6, 0, 59.6)), (2.6, 2.8, 2.4), mc, k=2, R=Rz).disp(fold(1.0, [.2, .2, .5], 8)); add(m, 'cloth', .28)
        if k == 'ninja':
            b = Shape(.4); b.tor(T((0, 0, 68.6)), 11.3, 1.25, '#d02a34', R=Rz @ rot(0, -4, 0), sq=(1.02, .95)); b.path([T((-11, 0, 68.4)), T((-16, -1, 67)), T((-20, 0, 62))], [1.6, 1.3, .5], '#d02a34', flat=(1, 1, .7)).path([T((-11, 0, 68)), T((-15, 2, 64)), T((-17, 3, 58))], [1.4, 1.2, .5], '#b01c28', flat=(1, 1, .7)); add(b, 'cloth', .28); pl = Shape(.3); pl.box(T((11.4, 0, 69.2)), (.7, 4.2, 1.7), .5, '#fff', R=Rz); add(pl, mat('metal', '#c8d0da'), .2)
    elif k in ('kettle', 'knight', 'viking', 'horned', 'winged'):
        if k in ('kettle', 'horned'): # mail coif under the helmet
            s = Shape(1); s.ell(T((-.8, 0, 61)), (11, 10.2, 11), '#7a8492' if k == 'kettle' else hd, R=Rz).ell(T((-1, 0, 53)), (10.6, 10.2, 4.6), '#7a8492' if k == 'kettle' else hd, k=3, R=Rz).ell(T((12, 0, 61.6)), (10, 7.8, 8.4), None, k=1, op='-', R=Rz); add(s, mat('metal' if k == 'kettle' else 'cloth', r=.5, bump=1, bs=2.6), .3)
        else:
            s = Shape(1); s.ell(T((-2.2, 0, 61.5)), (9.8, 9.5, 9.6), {'viking': L.get('beard'), 'knight': '#4a2c18', 'winged': '#e8c878'}[k], R=Rz).ell(T((-4, 0, 55)), (7.6, 9, 6), {'viking': L.get('beard'), 'knight': '#4a2c18', 'winged': '#e8c878'}[k], k=3, R=Rz).ell(T((10, 0, 61.6)), (9, 8, 9), None, k=1, op='-', R=Rz).disp(fold(1.6, [.5, .5, .14], 5)); add(s, 'hair', .3)
        helm(65.4 if k != 'kettle' else 66)
        if k == 'kettle':
            s = Shape(.5); s.ell(T((0, 0, 66)), (15.5, 14.5, 2.0), '#fff', R=Rz).ell(T((0, 0, 64.4)), (14.6, 13.6, 1.8), '#fff', op='-', k=.3, R=Rz).ell(T((0, 0, 64)), (10.4, 9.6, 6), '#fff', op='-', k=.3, R=Rz); add(s, armor(L), .3)
        if k == 'knight':
            s = Shape(1.4); s.path([T((3, 0, 76.5)), T((-3, 0, 81)), T((-10, 0, 80)), T((-16, 0, 74)), T((-18, 0, 66))], [1.2, 2.8, 3.4, 2.8, .8], L['plume']).disp(fold(2.2, [.5, .5, .2], 9)); add(s, 'fur', .3); s = Shape(.4)
            for y in (-1, 1): s.ell(T((1, y * 10, 59.5)), (3.6, 1.2, 5), '#fff', R=Rz)
            add(s, armor(L), .28)
        if k in ('viking', 'horned'):
            s = Shape(1)
            for y in (-1, 1): s.path([T((1, y * 9.6, 70)), T((0, y * 15.5, 71.5)), T((1, y * 19, 77)), T((3, y * 18.6, 84))], [3.1, 2.7, 1.9, .3], ['#8a6a44', '#e8d8b4', '#fff6e0'] if k == 'viking' else ['#4a3a34', '#8a7a68', '#e8dcc8'])
            add(s, mat('bone', bs=.8), .28)
        if k == 'winged':
            s = Shape(.6)
            for y in (-1, 1):
                for i in range(4): s.path([T((2 - i * 1.2, y * 10.6, 67.5 - i * .6)), T((-4 - i * 1.6, y * 12.8, 75 - i * 2.0)), T((-9.5 - i * 1.8, y * 13.6, 82.5 - i * 4.2))], [1.5, 1.9, .5], '#ffffff', flat=(1, 1.0, 1), k=.5)
            add(s, mat('fur', bump=.3), .28)
        if k == 'viking' and not shut or k == 'viking':
            s = Shape(1.5); bd = L['beard']; s.ell(T((5.5, 0, 55)), (5.4, 6.6, 5.5), bd, R=Rz).cap(T((7.5, 0, 53)), T((8, 0, 45.5)), 4, 1.2, bd, k=3)
            for y in (-1, 1): s.path([T((10.2, y * .6, 59)), T((9.6, y * 3.6, 58)), T((8.2, y * 6, 55))], [1.3, 1.3, .6], bd, k=.7)
            s.ell(T((9.6, 0, 57)), (1.4, 1.7, .7), '#5a1a14', op='-', k=.4).disp(fold(2.0, [.6, .6, .16], 6)); add(s, 'hair', .28)
        if k == 'horned': # dark half mask
            s = Shape(.6); s.ell(T((1.4, 0, 57.0)), (9.6, 8.6, 5.6), '#fff', R=Rz).ell(T((8.6, 0, 58.6)), (2.6, 2.6, 2.6), '#fff', k=2, R=Rz); add(s, mat('leather', '#241c20'), .28)
    elif k in ('closed', 'demon', 'kabuto', 'ember'):
        d = Shape(1); d.ell(T((.5, 0, 63)), (9.6, 8.8, 10), '#060406', R=Rz).cap((0, 0, 50), (0, 0, 58), 5, 5, '#0a080a'); add(d, 'cloth', .4)
        if k == 'ember': hood(op=(10.5, 8.8, 9.0))
        if k in ('closed', 'demon', 'kabuto'):
            s = Shape(.8); s.ell(T((0, 0, 63.4)), (12, 11, 12.6), '#fff', R=Rz).ell(T((3.5, 0, 57.5)), (9.6, 8.6, 7.0), '#fff', k=2, R=Rz).ell(T((.3, 0, 62.6)), (10.9, 9.9, 11.4), '#fff', op='-', k=.4, R=Rz)
            s.box(T((12, 0, 63.2)), (4, 6.6, 1.35), .5, None, op='-', k=.4, R=Rz)
            if k == 'closed':
                for y in (-3.6, -1.2, 1.2, 3.6): s.box(T((13, y, 57.4)), (4, .45, 2.6), .2, None, op='-', k=.3, R=Rz)
                s.path([T((12.8, 0, 65)), T((7, 0, 74.4)), T((0, 0, 77)), T((-8, 0, 73)), T((-12, 0, 64))], [.9, 1.3, 1.5, 1.2, .8], '#fff', k=.4)
            if k == 'demon':
                for y in (-4.4, -1.5, 1.5, 4.4): s.cap(T((11.4 - abs(y) * .3, y, 59)), T((12.4 - abs(y) * .3, y, 54)), 1.0, .25, '#fff', k=.4)
            if k == 'kabuto': s.fn(lambda P: np.abs((((P - [0, 0, 63]) @ Rz)[..., 2] * .55) % 2 - 1) * .0 + 9, (0, 0, 63), 1)
            add(s, armor(L), .28)
        if k == 'closed':
            s = Shape(1.3); s.path([T((2, 0, 77.5)), T((-5, 0, 80)), T((-13, 0, 76)), T((-16, 0, 67))], [1.2, 2.4, 2.4, .6], '#b02a24').disp(fold(2, [.5, .5, .2], 4)); add(s, 'fur', .3)
        if k == 'demon':
            s = Shape(1)
            for y in (-1, 1): s.path([T((2, y * 9, 70)), T((3, y * 16, 75)), T((0, y * 20, 83)), T((-6, y * 18.5, 91))], [3.8, 3.2, 2.1, .3], ['#241c20', '#5a2a2a', '#c8281e'])
            s.path([T((11, 0, 71)), T((14, 0, 77)), T((12.5, 0, 82))], [1.8, 1.2, .2], '#5a2a2a'); add(s, mat('bone', bs=.8), .28)
        if k == 'kabuto':
            s = Shape(.5); g = mat('gold', L['metal2'])
            for y in (-1, 1): s.path([T((11.4, y * 1, 71)), T((13, y * 7, 77)), T((11, y * 12.5, 86))], [1.4, 1.3, .3], '#fff', flat=(1, 1, 1))
            s.ell(T((12, 0, 71.2)), (1, 2.4, 2.4), '#fff', R=Rz); add(s, g, .22)
            s = Shape(.4)
            def guard(P):
                q = (P - [0, 0, 62]) @ Rz; z = q[..., 2]; st = np.floor((4 - z) / 4.0); r = 11.6 + st * 1.5 + ((4 - z) / 4.0 - st) * 1.9; return np.maximum(np.abs(np.hypot(q[..., 0] + .6, q[..., 1]) - r) - .55, np.abs(z + 3.5) - 7.6) * .8
            s.fn(guard, T((0, 0, 58)), 17, '#fff'); s.ell(T((16, 0, 60)), (10.5, 9, 18), None, op='-', k=.6, R=Rz); add(s, armor(L), .3); s = Shape(.6); s.ell(T((8.6, 0, 56.4)), (4, 5.6, 4), '#9a1c1c', R=Rz).box(T((12.4, 0, 55.4)), (1.4, 2.6, .5), .3, None, op='-', k=.3, R=Rz); add(s, mat('leather', '#a02020', r=.35), .25)
    elif k == 'furhood':
        hood(op=(10.5, 8.2, 9.6)); s = Shape(1); s.tor(T((7.0, 0, 62.8)), 9.4, 2.7, '#ffffff', R=Rz @ rot(0, 80, 0), sq=(1.08, .92)).disp(lambda P, d: (fbm(P * .9, 4, 3) - .5) * 3.0); add(s, 'fur', .3)
        s = Shape(1); s.ell(T((1.8, 0, 57)), (9.0, 8.6, 5.4), '#3f78a8', R=Rz).ell(T((8.6, 0, 59.2)), (2.4, 2.6, 2.2), '#3f78a8', k=2, R=Rz).disp(fold(.9, [.2, .2, .5], 8)); add(s, 'cloth', .28)
    eyes(T, Rz, L, shut, foe, None if not ec or shut and 0 else ec if k in ('closed', 'demon', 'kabuto', 'ember', 'horned') or (k == 'winged' and 0) else None)

def helmet(plume):
    Rz = rot(0, 0, -44); T = lambda p: Rz @ (np.array(p, float) - [0, 0, 62]) + [0, 0, 62]; z = 66.6
    if plume: s = Shape(1.4); s.path([T((3, 0, 78.4)), T((-3, 0, 83)), T((-11, 0, 82)), T((-17, 0, 75)), T((-19, 0, 66))], [1.2, 2.8, 3.4, 2.8, .8], '#e2483d').disp(fold(2.2, [.5, .5, .2], 9)); add(s, 'fur', .3); return
    s = Shape(.5); r = (13.2, 12.2, 13.9); s.ell(T((0, 0, 63.8)), r, '#fff', R=Rz).fn(lambda P: P[..., 2] - z, (0, 0, 60), 1, op='-', k=.3).tor(T((0, 0, z + .4)), 12.8, 1.2, '#fff', R=Rz, sq=(1.03, .95), k=.4).box(T((13.2, 0, z - 2.4)), (.7, 1.0, 4), .4, '#fff', R=Rz).path([T((12, 0, z + 2)), T((7.5, 0, 75)), T((0, 0, 78)), T((-7.5, 0, 75)), T((-12, 0, z + 2))], [.9, 1.0, 1.1, 1.0, .9], '#fff', k=.4); add(s, mat('metal', '#c4ccd8'), .28); rv = Shape(.05); [rv.ell(T((13.9 * math.cos(math.radians(a)), 12.7 * math.sin(math.radians(a)), z + .4)), .62, '#fff') for a in range(0, 360, 36)]; add(rv, mat('gold', '#e0b85a'), .18)

def torso(L, over=None):
    Rz = rot(0, 0, -34); T = lambda p: Rz @ np.array(p, float); t = L['torso']; C, C2 = L['tunic'], L['tunic2']; plate = t in ('plate', 'spikes')
    if not over:
        s = Shape(2); s.ell(T((0, 0, 44.5)), (6.9, 9.6, 9.5), C, R=Rz).ell(T((0, 0, 32)), (6.2, 7.4, 8), C, k=4, R=Rz)
        def skirt(P):
            q = P @ Rz; z = P[..., 2]; r = np.interp(z, [14, 30], [1.0, .78]); a = np.arctan2(q[..., 1], q[..., 0]); w = 1 + .055 * np.sin(a * 9 + 2 * vnoise(P * .2, 4)) * np.clip((31 - z) / 12, 0, 1); e = np.hypot(q[..., 0] / 8.8, q[..., 1] / 10.4) - r * w; return np.maximum(e * 8.2, np.maximum(z - 32, 13.6 + 1.0 * np.sin(a * 9 + 1) * .4 - z))
        s.fn(skirt, (0, 0, 23), 13, C2 if plate else C, k=1.5); s.ell(T((0, 0, 9)), (7.4, 9, 9.5), C2, op='-', k=.6, R=Rz); s.disp(fold(1.3, [.16, .16, .3], 11))
        tr = rgb(L['trim'])
        s.paint(lambda P, C_, N: np.where((P[..., 2] < 16.2)[..., None], C_ * .3 + tr * .7, C_)); add(s, 'fur' if t in ('fur',) else 'cloth', .35)
        for y in (-1, 1): # sleeve caps
            q = Shape(1); q.ell(T((0, y * 9.4, 49.4)), (4.6, 4.2, 5), C if not plate else '#fff', R=Rz); add(q, armor(L) if plate else 'cloth', .3)
        bl = Shape(.4); bl.tor(T((0, 0, 29.4)), 7.25, 1.5, L['belt'], R=Rz, sq=(.93, 1.10)); bl.box(T((4.0, -7.0, 26.4)), (2.4, 1.7, 2.6), .9, L['belt'], R=Rz); add(bl, 'leather', .28)
        bk = Shape(.3); bk.box(T((7.9, 0, 29.4)), (.7, 2.5, 2.3), .5, '#fff', R=Rz).box(T((8.4, 0, 29.4)), (1.2, 1.3, 1.1), .3, None, op='-', k=.2, R=Rz); add(bk, mat('gold', L['trim']), .2)
        if t in ('tunic', 'wrap', 'mail', 'furcoat'): # neckline trim and lacing or crossed wrap
            q = Shape(.4)
            if t == 'wrap': q.path([T((2, -8.6, 51)), T((7.0, -3, 45)), T((6.6, 4, 34))], [1.2, 1.3, 1.0], C2).path([T((2, 8.6, 51)), T((7.2, 3, 45)), T((6.6, -4, 34))], [1.2, 1.3, 1.0], C2)
            elif t == 'tunic': q.path([T((6.7, -2.4, 51)), T((7.5, 0, 43)), T((6.7, 2.4, 51))], [.8, .7, .8], C2)
            if q.p: add(q, 'cloth', .28)
        if t == 'mail':
            q = Shape(1); q.ell(T((0, 0, 48.5)), (7.7, 10.6, 6.4), '#9aa4b2', R=Rz); add(q, mat('metal', r=.45, bump=1, bs=2.4), .3)
        if t in ('fur', 'furcoat'):
            q = Shape(1); fc = '#5a4028' if t == 'fur' else '#ffffff'; q.tor(T((0, 0, 51.4)), 7.6, 3.6, fc, R=Rz, sq=(.95, 1.2)).disp(lambda P, d: (fbm(P * .7, 4, 3) - .5) * 3.6)
            if t == 'furcoat': q.tor(T((0, 0, 15.6)), 8.4, 1.9, fc, R=Rz, sq=(.95, 1.14))
            add(q, 'fur', .3)
        qv = Shape(.6); a, b = T((-8.5, -5.5, 28)), T((-10.5, -1.5, 52)); qv.cap(a, b, 3.0, 3.8, '#7a4a26').cap(b - (b - a) * .02, b + (b - a) * .10, 2.9, 2.9, None, op='-', k=.2); add(qv, 'leather', .28); qt = Shape(.3)
        for u in (.12, .5, .9): c = a + (b - a) * u; qt.tor(c, 3.35 + .75 * u, .55, '#fff', R=rot(-8, -5, 0))
        add(qt, mat('gold', L['trim']), .22); fl = Shape(.1)
        for i, (dx, dy) in enumerate([(-1.7, -1), (1.2, -1.6), (.2, 1.4), (-1.4, 1.5)]):
            c = b + np.array([dx, dy, 0]); u = (b - a) / np.linalg.norm(b - a); fl.cap(c, c + u * 8.5, .42, .42, '#c99a66')
            for w in (0, 120, 240): dv = rot(0, 0, w) @ np.array([1.5, 0, 0]); fl.box(c + u * 5.6 + dv * .62, (.95, .22, 2.7), .18, L['cape'] if i % 2 else '#fff4dc', R=rot(-8, -5, 0) @ rot(0, 0, w), k=.05)
        add(fl, mat('smooth', r=.7), .2)
        st = Shape(.4); st.path([T((-3, -9.4, 50)), T((4.6, -7.2, 47)), T((7.4, -1, 41)), T((6.6, 5, 33.5))], [1.15, 1.2, 1.2, 1.1], L['belt']); 
        if not plate: add(st, 'leather', .28)
    if plate or over == 'plate':
        M = armor(L) if not over else mat('metal', '#c4ccd8'); g = mat('gold', L['trim'] if not over else '#e0b85a'); q = Shape(.8); q.ell(T((.4, 0, 45)), (8.3, 10.5, 9.4), '#fff', R=Rz).ell(T((1.0, 0, 36.4)), (7.2, 8.6, 5.8), '#fff', k=1.5, R=Rz).ell(T((0, 0, 54)), (6.4, 6.4, 4.4), None, op='-', k=.8, R=Rz).fn(lambda P: P[..., 2] - 31.6, (0, 0, 40), 1, op='-', k=.4)
        q.path([T((7.4, 0, 51)), T((8.9, 0, 44)), T((7.9, 0, 34))], [.7, 1.3, .5], '#fff', k=.8); add(q, M, .3); e = Shape(.3); e.tor(T((0.4, 0, 51.6)), 6.3, .8, '#fff', R=Rz, sq=(1, 1.05)); add(e, g, .22)
        for y in (-1, 1):
            q = Shape(.5)
            for i in range(3): q.ell(T((0, y * (10.0 + i * .5), 50.6 - i * 2.4)), (5.6 - i * .5, 4.4 - i * .3, 4.4 - i * .4), '#fff', R=Rz @ rot(-y * 22, 0, 0), k=.25)
            add(q, M, .28); e = Shape(.3); e.tor(T((0, y * 11.3, 49.2)), 4.9, .55, '#fff', R=Rz @ rot(-y * 28, 0, 0), sq=(1.05, .85)); add(e, g, .2)
        if t == 'spikes' and not over:
            q = Shape(.8)
            for y in (-1, 1):
                for dx, l in ((-3, 6), (1, 8), (4, 5)): q.cap(T((dx, y * 11, 53)), T((dx * 1.6, y * (13 + l * .5), 54 + l)), 1.8, .2, '#8a1a18')
            add(q, mat('bone', bs=.8), .28)
    if over == 'leather':
        q = Shape(.8); q.ell(T((.4, 0, 45)), (7.5, 9.7, 8.6), '#8a5a32', R=Rz).ell(T((1.2, 0, 36.6)), (6.4, 7.7, 5.4), '#8a5a32', k=1.5, R=Rz).ell(T((0, 0, 54)), (6.4, 6.6, 4.4), None, op='-', k=.8, R=Rz).fn(lambda P: P[..., 2] - 31.6, (0, 0, 40), 1, op='-', k=.4); add(q, mat('leather', '#8a5a32'), .3); e = Shape(.3); e.path([T((2, -9.6, 50)), T((7.6, -3.4, 43)), T((7.0, 3, 34))], [.9, 1, .9], '#4a2c16').path([T((2, 9.6, 50)), T((7.6, 3.4, 43)), T((7.0, -3, 34))], [.9, 1, .9], '#4a2c16'); add(e, 'leather', .25); r = Shape(.1)
        for p in ((7.9, -3.4, 43), (7.9, 3.4, 43), (8.3, 0, 40)): r.ell(T(p), .95, '#fff')
        add(r, mat('gold', '#e0b85a'), .16)

def cape(L):
    s = Shape(1.); C = rgb(L['cape'])
    def f(P):
        z = P[..., 2]; u = np.clip((52 - z) / 38, 0, 1); cx = -7 - 9 * u ** 1.25 + 2.2 * np.sin(u * 5); w = 7 + 6 * u; y = P[..., 1]; fo = 1.3 * u * np.sin(y * 1.05 + 1.3 + u * 2) + .7 * u * np.sin(y * 2.2); d = np.abs(P[..., 0] - cx - fo + .035 * y * y * (1 - u)) - .75; return np.maximum(np.maximum(d * .75, np.abs(y) - w), np.maximum(z - 52, 13 + 1.2 * np.sin(y * 1.1) - z))
    Rc = rot(0, 0, -40); s.fn(lambda P: f(P @ Rc), (-8, 5, 32), 24, L['cape']); s.disp(fold(.8, [.3, .3, .15], 5)); s.paint(lambda P, c, N: c * np.clip(1.06 - .5 * np.clip((28 - P[..., 2]) / 20, 0, 1), 0, 2)[..., None]); add(s, mat('cloth', trans=.2), .35)

def thigh(L):
    s = Shape(1); s.cap((0, 0, 1), (0, 0, -11.5), 4.5, 3.7, L['pants']).disp(fold(.5, [.2, .2, .4], 3)); add(s, 'cloth', .28)
def shin(L, over=None):
    arm = L['torso'] in ('plate', 'spikes') and not over
    if not over:
        s = Shape(1); b = L['boot']; s.cap((0, 0, 0), (0, 0, -9), 3.7, 3.1, b).ell((.5, 0, -11), (4, 3.6, 3), b, k=2).ell((4.0, 0, -12.2), (5.0, 3.5, 2.5), b, k=2).fn(lambda P: P[..., 2] + 14.2, (0, 0, 0), 1, op='-', k=.4); add(s, 'leather', .25); q = Shape(.4); q.tor((0, 0, -.8), 3.7, .9, mixc(b, '#ffffff', .18)); q.box((2.6, 0, -13.9), (6.2, 3.6, .8), .5, '#1c120c'); q.tor((0.2, 0, -8.6), 3.3, .55, L['belt']); add(q, 'leather', .25)
    if arm or over: M = armor(L) if not over else mat('metal', '#c4ccd8'); q = Shape(.6); q.cap((.9, 0, -1.5), (.7, 0, -8.5), 3.7, 3.1, '#fff').ell((2.6, 0, .4), (2.9, 3.4, 3.2), '#fff', k=.4).cap((4.4, 0, -2), (3.8, 0, -8), .5, .4, '#fff', k=.4); add(q, M, .25)
def arm(L, part, over=None):
    t = L['torso']; sl = L['tunic'] if t not in ('plate', 'spikes') else L['tunic2']; fur = t in ('furcoat',); M = armor(L) if not over else mat('metal' if over == 'steel' else 'leather', '#c4ccd8' if over == 'steel' else '#8a5a32')
    def hand(x): h = Shape(.8); g = L['glove'] if L['torso'] != 'fur' else L['skin']; h.ell((x, 0, 0), (3.2, 2.7, 2.9), g).ell((x + 1.6, -1.6, .4), (1.7, 1.2, 1.7), g).cap((x + .6, -1.9, 1.6), (x + 2.6, -2.2, 1.2), .9, .8, g); add(h, 'leather', .2)
    def brace(a, b): q = Shape(.4); q.cap((a, 0, 0), (b, 0, 0), 3.9, 3.3, '#fff', k=.3).fn(lambda P: np.maximum(a - 1 - P[..., 0], P[..., 0] - b - 1), (a, 0, 0), 1, op='&'); q.tor((a, 0, 0), 3.7, .75, '#fff', R=rot(0, 90, 0)); q.tor((b, 0, 0), 3.2, .65, '#fff', R=rot(0, 90, 0)); add(q, M if (over or t in ('plate', 'spikes')) else mat('leather', L['belt']), .22)
    if over: brace(*((12, 19) if part == 'bow' else (3, 9.5))); return
    s = Shape(1)
    if part == 'up': s.cap((0, 0, 0), (13, 0, 0), 4.1, 3.3, sl)
    elif part == 'fore': s.cap((0, 0, 0), (10, 0, 0), 3.3, 2.7, sl)
    else: s.path([(0, 0, 0), (11, 0, -.5), (21, 0, 0)], [4.1, 3.3, 2.7], sl)
    s.disp(fold(.8, [.42, .2, .2], 6)); add(s, 'cloth', .25)
    if part == 'fore': brace(3, 9.5); hand(13)
    if part == 'bow': brace(12, 19); hand(24)
    if fur and part != 'up': q = Shape(1); q.tor((10 if part == 'fore' else 20, 0, 0), 2.6, 1.6, '#ffffff', R=rot(0, 90, 0)).disp(lambda P, d: (fbm(P * .9, 4, 3) - .5) * 2); add(q, 'fur', .22)

PARTS = {'head': (lambda L: head(L), (-24, 22, 44, 94)), 'headx': (lambda L: head(L, 1), (-24, 22, 44, 94)), 'torso': (lambda L: torso(L), (-20, 16, 10, 64)), 'cape': (lambda L: cape(L), (-28, 4, 8, 56)), 'thigh': (lambda L: thigh(L), (-7, 7, -17, 7)), 'shin': (lambda L: shin(L), (-6, 11, -16, 6)), 'uarm': (lambda L: arm(L, 'up'), (-6, 18, -6, 6)), 'farm': (lambda L: arm(L, 'fore'), (-5, 18, -6, 6)), 'barm': (lambda L: arm(L, 'bow'), (-6, 29, -7, 7))}
OVER = {'o_helm': (lambda L: helmet(0), PARTS['head'][1]), 'o_plume': (lambda L: helmet(1), PARTS['head'][1]), 'o_leather': (lambda L: torso(L, 'leather'), PARTS['torso'][1]), 'o_plate': (lambda L: torso(L, 'plate'), PARTS['torso'][1]), 'o_shin': (lambda L: shin(L, 1), PARTS['shin'][1]), 'o_farm': (lambda L: arm(L, 'fore', 'leather'), PARTS['farm'][1]), 'o_barm': (lambda L: arm(L, 'bow', 'leather'), PARTS['barm'][1]), 'o_farm2': (lambda L: arm(L, 'fore', 'steel'), PARTS['farm'][1]), 'o_barm2': (lambda L: arm(L, 'bow', 'steel'), PARTS['barm'][1])}
def one(look, part):
    L = {**B, **LOOKS.get(look, {})}; f, bx = (PARTS if part in PARTS else OVER)[part]; reset(); f(L); shoot('h_%s_%s' % (look, part) if part in PARTS else 'h_' + part, *bx, P5, pitch=8 if part in ('head', 'headx', 'torso', 'cape', 'o_helm', 'o_plume', 'o_leather', 'o_plate') else 0)
if __name__ == '__main__':
    ls = sys.argv[1].split(','); ps = sys.argv[2].split(',') if len(sys.argv) > 2 else list(PARTS)
    for l in ls:
        for p in (OVER if l == 'over' else ps): one('ranger' if l == 'over' else l, p)
