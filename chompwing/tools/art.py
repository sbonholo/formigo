"""Makes www/art from the painted sheets of the web game (folder given as the first argument).
Own look for Chompwing: every sky graded again, autumn and witch islands, and only the sprites this game draws."""
import sys, json
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
A = json.load(open(SRC + 'atlas2.json')); SZ = json.load(open(SRC + 'size.json'))
def hsv(im):
    h = np.asarray(im.convert('RGB').convert('HSV')).astype(float) / 255
    return h[..., 0], h[..., 1], h[..., 2]
def rgb(h, s, v): return Image.fromarray((np.clip(np.stack([h % 1, s, v], -1), 0, 1) * 255).astype('uint8'), 'HSV').convert('RGB')
def mixh(h, a, b, to, soft=.04):
    """1 inside the hue band a..b, 0 outside, soft edges"""
    return np.clip((h - a) / soft + 1, 0, 1) * np.clip((b - h) / soft + 1, 0, 1)
def soft_light(im, top, mid, low, k):
    """a vertical wash of three colours laid over a picture"""
    a = np.asarray(im).astype(float) / 255; H = a.shape[0]; y = np.linspace(0, 1, H)[:, None, None]
    t, m, l = [np.array([int(c[i:i+2], 16) for i in (1, 3, 5)]) / 255 for c in (top, mid, low)]
    w = np.where(y < .5, t + (m - t) * y * 2, m + (l - m) * (y - .5) * 2)
    o = np.where(w < .5, 2 * a * w + a * a * (1 - 2 * w), 2 * a * (1 - w) + np.sqrt(a) * (2 * w - 1))
    return Image.fromarray((np.clip(a + (o - a) * k, 0, 1) * 255).astype('uint8'))
def save(im, n, q=84): im.save(OUT + n + '.webp', quality=q, method=6)
# ---- skies
def sky(n, shift, sat, wash, k, flip=True):
    im = Image.open(SRC + 'sky_' + n + '.webp').convert('RGB')
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    h, s, v = hsv(im); im = rgb(h + shift, np.clip(s * sat, 0, 1), v); save(soft_light(im, *wash, k), 'sky_' + n, 82)
sky('day', -.075, .95, ('#1fb7c9', '#ffe2b8', '#ffc9a8'), .55)
sky('sunset', .045, 1.0, ('#8a2b6a', '#ff8f4a', '#ffd27a'), .5)
sky('ice', .09, 1.05, ('#2b2f8f', '#7a8cff', '#cfe0ff'), .35)
sky('magic', -.33, .85, ('#06302e', '#2f9a78', '#9be0b0'), .4)
sky('volcano', -.03, 1.0, ('#3a0620', '#a01c3a', '#ff7a3a'), .35)
sky('castle', .0, 1.1, ('#7a4fd0', '#ffb0c8', '#ffe6c0'), .5)
# ---- islands: the green ones again with autumn and with witch leaves
g = Image.open(SRC + 'isl_g.webp').convert('RGBA'); al = g.getchannel('A'); h, s, v = hsv(g)
leaf = mixh(h, .17, .42, 0) * np.clip((s - .2) / .15, 0, 1)
def isle(n, to, sat, val, rock):
    hh = h * (1 - leaf) + (to + (h - .27) * .5) * leaf; ss = s * (1 + (sat - 1) * leaf); vv = v * (1 + (val - 1) * leaf)
    a = np.asarray(rgb(hh, np.clip(ss, 0, 1), vv)).astype(float); r = np.array(rock)[None, None, :]
    a = a * (1 - (1 - leaf)[..., None]) + a * r * (1 - leaf)[..., None]
    o = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGBA'); o.putalpha(al); save(o, n, 84)
isle('isl_g', .30, 1.0, 1.06, (1.06, .98, .9))
isle('isl_a', .085, 1.15, 1.45, (1.05, .92, .9)); isle('isl_m', .80, .85, 1.35, (.8, .82, 1.1))
for n, to in (('isl_a', 'a'), ('isl_m', 'm')):
    for i in range(4): A['isl_%s%d' % (to, i)] = [n] + A['isl_g%d' % i][1:]
    SZ[n] = SZ['isl_g']
# ---- the few loose things from the big figure sheet, on a small sheet of their own
hero = Image.open(SRC + 'hero.webp').convert('RGBA'); loose = [k for k in A if A[k][0] == 'hero' and k in ('coin', 'boulder0', 'boulder1', 'chest0', 'chest1', 'p_heart')]
loose.sort(key=lambda k: -A[k][4]); x = y = row = 0; W = 512; put = []
for k in loose:
    f = A[k]; w, hh = f[3], f[4]
    if x + w + 4 > W: x, y, row = 0, y + row + 4, 0
    put.append((k, x, y)); x += w + 4; row = max(row, hh)
S = Image.new('RGBA', (W, y + row))
for k, px, py in put:
    f = A[k]; S.paste(hero.crop((f[1], f[2], f[1] + f[3], f[2] + f[4])), (px, py)); A[k] = ['bits', px, py] + f[3:]
save(S, 'bits', 88); SZ['bits'] = list(S.size)
# ---- sheets used as they are
KEEP = ['dr_green', 'dr_sky', 'dr_violet', 'dr_dark', 'dr_white', 'dr_gold', 'icons', 'isl_c', 'isl_i', 'isl_l', 'mo_frost', 'mo_magma', 'pets1', 'pets2', 'pets3', 'pets4', 'portal',
        'puff1_a', 'puff1_l', 'puff2_a', 'puff2_l', 'puff3_a', 'puff3_l', 'mist_a', 'mist_l']
for n in KEEP: open(OUT + n + '.webp', 'wb').write(open(SRC + n + '.webp', 'rb').read())
ok = set(KEEP) | {'bits', 'isl_g', 'isl_a', 'isl_m'}
A = {k: f for k, f in A.items() if f[0] in ok}
open(OUT + '../atlas.js', 'w').write('/* made by tools/art.py: where each picture sits on its sheet */\nwindow.SKY_ART=' + json.dumps(A, separators=(',', ':')) + ';\nwindow.SKY_SIZE=' + json.dumps(SZ, separators=(',', ':')) + ';\n')
print(len(A), 'pictures')
