"""Puts the icon together: the hero drawn by tools/icon.html (the game's own orca, tools/icon.json) over a sunset and a wave.
python3 tools/icon-art.py <hero.png>   then   python3 tools/icons.py"""
import math, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import numpy as np
hero = Image.open(sys.argv[1]).convert('RGBA'); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); os.makedirs('assets', exist_ok=True)
S = 2048; yy, xx = np.mgrid[0:S, 0:S] / S
def hexa(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def sky(cx=.64, cy=.27):
    d = np.clip(np.hypot(xx - cx, (yy - cy)) / .95, 0, 1)[..., None]; c = [hexa('#ffd98a'), hexa('#ffab72'), hexa('#ff7f66'), hexa('#f2566a')]; st = [0, .3, .62, 1]; o = np.zeros((S, S, 3))
    for a, b, p, q in zip(c, c[1:], st, st[1:]): k = np.clip((d - p) / (q - p), 0, 1); o = np.where(d >= p, a + (b - a) * k, o)
    ray = (np.sin(np.arctan2(yy - cy, xx - cx) * 14) > 0)[..., None]; fade = np.clip((d - .12) * 3, 0, 1) * .11
    return Image.fromarray(np.clip(o + (255 - o) * ray * fade, 0, 255).astype('uint8')).convert('RGBA')
def wave(im, base, amp, ph, top, low, foam):
    y = lambda x: base + amp * math.sin(x * 7.2 + ph) + amp * .45 * math.sin(x * 15 + ph * 2)
    m = Image.new('L', (S, S), 0); d = ImageDraw.Draw(m); P = [(x, y(x / S) * S) for x in range(-8, S + 9, 8)]; d.polygon(P + [(S, S + 9), (0, S + 9)], fill=255)
    k = np.clip((yy - base + amp) / (1 - base + amp), 0, 1)[..., None]; g = Image.fromarray((hexa(top) + (hexa(low) - hexa(top)) * k).astype('uint8')); im.paste(g, (0, 0), m)
    l = Image.new('L', (S, S), 0); ImageDraw.Draw(l).line(P, fill=255, width=foam, joint='curve'); im.paste(Image.new('RGB', (S, S), '#f4ffff'), (0, 0), l)
    return im
hero = hero.resize((S, S), Image.LANCZOS)
def put(im, h):
    a = h.getchannel('A'); sh = Image.new('RGBA', (S, S), (122, 20, 60, 0)); sh.putalpha(ImageChops.offset(a, 14, 34).filter(ImageFilter.GaussianBlur(34)).point(lambda v: int(v * .38))); im.alpha_composite(sh); im.alpha_composite(h); return im
def out(im, n, mode='RGB'): im.convert(mode).resize((1024, 1024), Image.LANCZOS).save(f'assets/{n}.png', optimize=True)
back = wave(wave(sky(), .80, .022, .4, '#28c9cf', '#1095bb', 20), .88, .02, 2.6, '#4fe6de', '#12a9c8', 22)
full = wave(put(wave(sky(), .79, .022, .4, '#28c9cf', '#1095bb', 20), hero), .865, .022, 2.6, '#54ebe2', '#12a9c8', 24)
out(full, 'icon'); out(hero, 'icon-hero', 'RGBA'); out(back, 'icon-back')
# the opening screen: night sky colour all round, the same picture in a soft circle
T = 2732; sp = Image.new('RGB', (T, T), '#2a1b70'); n = 900; c = full.convert('RGB').resize((n, n), Image.LANCZOS); m = Image.new('L', (n * 2, n * 2), 0); ImageDraw.Draw(m).ellipse((0, 0, n * 2, n * 2), fill=255); sp.paste(c, ((T - n) // 2,) * 2, m.resize((n, n), Image.LANCZOS)); sp.save('assets/splash.png', optimize=True)
