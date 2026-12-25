"""Trims, inks and packs the rendered sprites into www/art/*.webp and writes www/art/art.js (frames)."""
import glob, json, os, sys, numpy as np
from PIL import Image, ImageFilter
A = os.environ.get('ART', '/tmp'); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'art'); os.makedirs(OUT, exist_ok=True)
INK = (20, 10, 38)
def load(n, d): im = Image.open(f'{A}/art_{d}/{n}.png').convert('RGBA'); return im, json.load(open(f'{A}/art_{d}/{n}.json'))
def ink(im, r, a=.86):
    """a thin dark edge so figures read against any sky on a small screen"""
    if not r: return im
    p = int(np.ceil(r)) + 2; big = Image.new('RGBA', (im.width + 2 * p, im.height + 2 * p)); big.paste(im, (p, p)); al = big.getchannel('A'); d = al
    for _ in range(int(round(r))): d = d.filter(ImageFilter.MaxFilter(3))
    d = d.filter(ImageFilter.GaussianBlur(max(.6, r * .28))); base = Image.new('RGBA', big.size, INK + (0,)); base.putalpha(d.point(lambda v: int(v * a))); base.alpha_composite(big); return base, p
def bleed(im):
    """colour under transparent pixels follows the nearest edge, so scaling never shows a dark or light fringe"""
    a = np.asarray(im).astype(np.float32); rgb, al = a[..., :3].copy(), a[..., 3:] / 255; src = Image.fromarray((np.concatenate([rgb * al, al * 255], -1)).clip(0, 255).astype(np.uint8), 'RGBA').filter(ImageFilter.BoxBlur(3)); b = np.asarray(src).astype(np.float32); fill = b[..., :3] / np.maximum(b[..., 3:] / 255, 1e-3); out = np.where(al > 0, rgb, fill.clip(0, 255)); return Image.fromarray(np.concatenate([out, a[..., 3:]], -1).astype(np.uint8), 'RGBA')
def sprite(n, d, r=0, scale=1., fn=None):
    im, (x0, x1, z0, z1, ppu) = load(n, d)
    if fn: im = fn(im)
    if scale != 1: im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    k = im.width / (x1 - x0); ox, oy = x0, -z1
    if r: im, p = ink(im, r * k); ox -= p / k; oy -= p / k
    bb = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox() or (0, 0, 1, 1); im = im.crop(bb); ox += bb[0] / k; oy += bb[1] / k; return bleed(im), ox, oy, k
FR = {}; SZ = {}
ex = lambda ns, d: [n for n in ns if os.path.exists(f'{A}/art_{d}/{n}.png')]
def pack(sheet, items, W=2048, q=82, pad=4):
    """items: name -> (image, ox, oy, pixels per unit)"""
    al = lambda v: (v + 3) // 4 * 4; o = sorted(items, key=lambda n: -items[n][0].height); x = y = pad; row = 0; pos = {}
    for n in o:
        im = items[n][0]
        if x + im.width + pad > W: x = pad; y = al(y + row + pad); row = 0
        pos[n] = (x, y); row = max(row, im.height); x = al(x + im.width + pad)
    H = al(y + row + pad); uw = al(max(pos[n][0] + items[n][0].width for n in o) + pad); S = Image.new('RGBA', (uw, H))
    for n in o: S.paste(items[n][0], pos[n]); im, ox, oy, k = items[n]; FR[n] = [sheet, *pos[n], im.width, im.height, round(ox, 2), round(oy, 2), round(k, 3)]
    SZ[sheet] = list(S.size); S.save(f'{OUT}/{sheet}.webp', quality=q, method=6, alpha_quality=90, exact=True); print(sheet, S.size, os.path.getsize(f'{OUT}/{sheet}.webp') // 1024, 'KB', len(o))
def deep(im): a = np.asarray(im).astype(np.float32) / 255; a[..., :3] = a[..., :3] ** [2.1, 1.75, 1.35]; return Image.fromarray((a * 255).astype(np.uint8), 'RGBA')
def fade(im): a = np.asarray(im).astype(np.float32); h = a.shape[0]; bb = im.getchannel('A').getbbox(); y = np.arange(h)[:, None]; a[..., 3] *= np.clip((bb[3] - y) / (.45 * (bb[3] - bb[1])), 0, 1); return Image.fromarray(a.astype(np.uint8), 'RGBA')
def haze(w, h, p, seed):
    """soft noise from -1 to 1 that repeats sideways"""
    r = np.random.default_rng(seed); fx = np.fft.fftfreq(w)[None] * w; fy = np.fft.fftfreq(h)[:, None] * h; f = np.hypot(fx, fy * w / h * .5); f[0, 0] = 1; v = np.real(np.fft.ifft2((r.normal(size=(h, w)) + 1j * r.normal(size=(h, w))) * f ** -p * (f > 2.5))); return np.clip(v / (2.2 * v.std()), -1, 1)
def dark(im): a = np.asarray(im).astype(np.float32); a[..., :3] = a[..., :3] * [.42, .38, .52]; return Image.fromarray(a.astype(np.uint8), 'RGBA')
def far(im): a = np.asarray(deep(im)).astype(np.float32); a[..., :3] = a[..., :3] * [.62, .68, .78]; return Image.fromarray(a.astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    P = ['head', 'headx', 'torso', 'cape', 'thigh', 'shin', 'uarm', 'farm', 'barm']; H = lambda ls, ps=P: {f'{l}_{p}': sprite(f'h_{l}_{p}', 'h', .42) for l in ls for p in ps if os.path.exists(f'{A}/art_h/h_{l}_{p}.png')}
    only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; go = lambda s: not only or s in only; J = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'frames.json')
    if only and os.path.exists(J): d = json.load(open(J)); FR.update(d['f']); SZ.update(d['s'])
    if go('hero'):
        t = H(['ranger', 'knight', 'ninja', 'viking', 'p2']); t.update({n[2:]: sprite(n, 'h', .42) for n in ['h_o_leather', 'h_o_plate', 'h_o_shin', 'h_o_farm', 'h_o_barm', 'h_o_farm2', 'h_o_barm2', 'h_o_helm', 'h_o_plume']}); t.update({f'bow{i}': sprite(f'bow{i}', 'h', .38) for i in range(12)}); t.update({n: sprite(n, 'h', .4) for n in ('arrow', 'fletch', 'sword', 'sword2', 'shield', 'shield2')}); t.update({n: sprite(n, 'x', .5) for n in ex(('coin', 'p_heart', 'p_speed', 'p_triple', 'chest0', 'chest1', 'boulder0', 'boulder1'), 'x')}); t.update({n: sprite(n, 'x', fn=fade) for n in ex(['tuft'], 'x')}); pack('hero', t, 1536)
    if go('foes'): pack('foes', H(['bandit', 'guard', 'boss', 'giant', 'warrior', 'master'], [p for p in P if p != 'headx']), 1280)
    if go('foes2'): pack('foes2', H(['fire', 'ice', 'gold', 'sky'], [p for p in P if p != 'headx']), 1280)
    for s, l in (('isl_g', 'g0 g1 g2 g3'), ('isl_l', 'l0 l1 l2'), ('isl_i', 'i0 i1 i2'), ('isl_c', 'c0 c1 c2')):
        if go(s): t = {f'isl_{n}': sprite(f'isl_{n}', 'i', scale=.86) for n in l.split()}; t.update({n: sprite(n, 'x') for n in ex(['castle'], 'x') if s == 'isl_c'}); pack(s, t, 1600, 80)
    if go('portal'): pack('portal', {'isl_gp': sprite('isl_gp', 'i'), 'portal': sprite('portal', 'x', .5)}, 1700, 80)
    if go('wall'): pack('wall', {'wall': sprite('wall', 'x'), 'ground': sprite('ground', 'x', scale=.8)}, 1600, 80)
    for v in ('red', 'gold', 'sky'):
        if go('dr_' + v): t = {f'dr_{v}_{p}': sprite(f'dr_{v}_{p}', 'c', .5) for p in ('body', 'head', 'heado')}; [t.update({f'dr_{v}_w{i}': sprite(f'dr_{v}_w{i}', 'c', .5), f'dr_{v}_f{i}': sprite(f'dr_{v}_w{i}', 'c', .5, .5, dark)}) for i in range(6)]; pack('dr_' + v, t, 1280, 80)
    for n in ('magma', 'frost'):
        if go('mo_' + n): pack('mo_' + n, {f'mo_{n}_body': sprite(f'mo_{n}_body', 'c', .7, fn=deep if n == 'frost' else None), f'mo_{n}_arm': sprite(f'mo_{n}_arm', 'c', .7, fn=deep if n == 'frost' else None), f'mo_{n}_far': sprite(f'mo_{n}_arm', 'c', .7, .6, (lambda im: far(im)) if n == 'frost' else dark)}, 700, 82)
    if go('wz'): pack('wz', {f'wz_{v}_{p}': sprite(f'wz_{v}_{p}', 'c', .55) for v in 'nak' for p in ('body', 'staff')}, 1024)
    pets = sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{A}/art_p/pet_*_*.png')); BIG = {'dragon', 'icedragon', 'thunderdrake', 'frostwyrm', 'omega', 'skydragon', 'bat', 'vampire'}; GR = {'fox', 'icewolf', 'shadowwolf', 'voidwolf', 'lion', 'kitsune', 'starfox', 'frog', 'toad', 'golem', 'crystal', 'lavagolem', 'titan', 'ancient', 'turtle', 'dturtle', 'queen', 'ant', 'ghost', 'spirit', 'shade', 'reaper', 'bee', 'hornet'}; kind = lambda n: n.split('_')[1]
    if go('pets1'): pack('pets1', {n: sprite(n, 'p', .45) for n in pets if kind(n) not in BIG | GR}, 2048, 80)
    if go('pets2'): pack('pets2', {n: sprite(n, 'p', .45) for n in pets if kind(n) in BIG}, 2048, 80)
    if go('pets3'): pack('pets3', {n: sprite(n, 'p', .45) for n in pets if kind(n) in GR}, 1536, 80)
    if go('icons'): # square pictures for the shop and the badges
        t = {}
        def ic(n, src, d, rot=0):
            im = Image.open(f'{A}/art_{d}/{src}.png').convert('RGBA'); im = im.rotate(rot, expand=True, resample=Image.BICUBIC) if rot else im; im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()); k = 104 / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); c = Image.new('RGBA', (112, 112)); c.alpha_composite(im, ((112 - im.width) // 2, (112 - im.height) // 2)); t['ic_' + n] = (bleed(ink(c, 2, .8)[0].crop((4, 4, 116, 116))), 0, 0, 1)
        for i in range(12): ic(f'bow{i}', f'bow{i}', 'h', -45)
        im = Image.open(f'{A}/art_h/arrow.png').convert('RGBA'); f = Image.open(f'{A}/art_h/fletch.png').convert('RGBA'); a = np.asarray(f).astype(np.float32); a[..., :3] *= [1, .45, .35]; im.alpha_composite(Image.fromarray(a.astype(np.uint8), 'RGBA')) if im.size == f.size else None; im.save(f'{A}/art_h/_arrow.png'); ic('arrow', '_arrow', 'h', 45)
        for n in pets:
            if n.endswith('_1') and kind(n) not in ('bee', 'hornet') or n.endswith('_0') and kind(n) in GR: ic(kind(n), n, 'p')
        for l in ('ranger', 'knight', 'ninja', 'viking', 'bandit', 'guard', 'boss', 'giant', 'master'): ic(l, f'h_{l}_head', 'h')
        for a, b, d in (('bossp', 'h_boss_head', 'h'), ('giantp', 'h_giant_head', 'h'), ('masterp', 'h_master_head', 'h'), ('dragonp', 'dr_red_head', 'c'), ('monsterp', 'mo_magma_body', 'c'), ('frostp', 'mo_frost_body', 'c'), ('shield', 'shield', 'h'), ('sword', 'sword', 'h'), ('speed', 'p_speed', 'x'), ('bolt', 'p_speed', 'x'), ('heart', 'p_heart', 'x'), ('triple', 'p_triple', 'x'), ('coin', 'coin', 'x'), ('chest', 'chest0', 'x'), ('chesto', 'chest1', 'x')):
            if ex([b], d): ic(a, b, d)
        for f in sorted(glob.glob(f'{A}/art_x/u_*.png')): n = os.path.basename(f)[:-4]; ic(n[2:], n, 'x')
        for a, v in (('wizardp', 'n'), ('kingp', 'k'), ('ally', 'a')): im = Image.open(f'{A}/art_c/wz_{v}_body.png').convert('RGBA'); im.crop((0, 0, im.width, int(im.height * .62))).save(f'{A}/art_c/_{a}.png'); ic(a, f'_{a}', 'c')
        pack('icons', t, 1200, 82, 4)
    if go('skies'): # sky.cpp writes plain pictures; clouds carry light in red and shape in blue
        for n in 'dawn day sunset dusk night storm magic wall volcano ice castle portal gold'.split():
            f = f'{A}/skies/{n}.ppm'
            if os.path.exists(f): Image.open(f).save(f'{OUT}/sky_{n}.webp', quality=80, method=6); print(n, os.path.getsize(f'{OUT}/sky_{n}.webp') // 1024, 'KB')
        for n in ('puff1', 'puff2', 'puff3', 'mist'):
            f = f'{A}/skies/{n}.ppm'
            if not os.path.exists(f): continue
            a = np.asarray(Image.open(f)).astype(np.float32); al = a[..., 2]; h, w = al.shape; Y = np.linspace(0, 1, h)[:, None]; N = haze(w, h, 2.1, len(n) + ord(n[-1])); M = haze(w, h, 1.5, 7)
            if n == 'mist': al = 235 * np.clip((Y - .52 + .2 * N) * 1.9, 0, 1) ** 1.25; li = 190 + 65 * N - 40 * (Y - .4)
            else:
                X = np.abs(np.linspace(-1, 1, w))[None]; B = lambda r: np.asarray(Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32); al = np.clip((.45 * B(3) + .55 * B(12)) / 255 * 1.7 - .42 + .42 * N + .16 * M, 0, 1) * 245 * np.clip((1 - X) * 8, 0, 1); m = a[..., 2] > 40; lo, hi = np.percentile(a[..., 0][m], [6, 97]); li = np.where(m, np.clip((a[..., 0] - lo) / (hi - lo), 0, 1), .6); li = np.asarray(Image.fromarray((li * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32); ys = np.where(m.any(1))[0]; li = li * .6 + 255 * .5 * np.clip(1 - (np.arange(h)[:, None] - ys[0]) / (ys[-1] - ys[0]), 0, 1)
            e = 1; a = np.dstack([li, li, li])
            for k, v in (('a', al * e), ('l', al * e * np.clip(a[..., 0] / 255, 0, 1))): im = Image.new('RGBA', (w, h), (255, 255, 255, 0)); im.putalpha(Image.fromarray(v.clip(0, 255).astype(np.uint8))); im = im.resize((w * 3 // 4, h * 3 // 4), Image.LANCZOS); im.save(f'{OUT}/{n}_{k}.webp', quality=70, method=6, alpha_quality=70)
        if ex(['logo'], 'x'): im = Image.open(f'{A}/art_x/logo.png').convert('RGBA'); im = ink(im, 3, .8)[0]; im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()); im = im.resize((1100, round(im.height * 1100 / im.width)), Image.LANCZOS); bleed(im).save(f'{OUT}/logo.webp', quality=88, method=6, exact=True); print('logo', im.size)
        if ex(['coin'], 'x'): im = Image.open(f'{A}/art_x/coin.png').convert('RGBA'); im = im.crop(im.getchannel('A').getbbox()).resize((72, 72), Image.LANCZOS); bleed(im).save(f'{OUT}/coin.webp', quality=88, exact=True)
    json.dump({'f': FR, 's': SZ}, open(J, 'w')); open(f'{OUT}/art.js', 'w').write('/* sprite frames: [sheet, x, y, w, h, left, top, pixels per game unit]. Written by art/atlas.py */\nwindow.SKY_ART=' + json.dumps(FR, separators=(',', ':')) + ';\nwindow.SKY_SIZE=' + json.dumps(SZ, separators=(',', ':')) + ';\n')
