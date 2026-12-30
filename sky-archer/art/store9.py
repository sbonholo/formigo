"""Google Play art for the 9+ audience: icon and feature graphic with no characters, framed screenshots.
python3 store9.py <raw screenshots> <big renders of bow2, arrow, fletch at 20 px per unit> <out> [play images folder]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
raw, big, out = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__)); A = here + '/../www/art/'; os.makedirs(out, exist_ok=True)
F = os.environ.get('CINZEL', 'cinzel')  # folder with cinzel-700/800/900.ttf (SIL Open Font License, npm @fontsource/cinzel)
def font(n, s, w): return ImageFont.truetype(f'{F}/{n}-{w}.ttf', s)
U = 20
def drawn_bow():
    """bow at full draw, pointing right, on a clear 1400 px square, grip near the middle"""
    N = 1400; im = Image.new('RGBA', (N, N)); ox, oy = 800, 700; P = lambda x, z: (ox + x * U, oy - z * U)
    b = Image.open(big + '/bow2.png').convert('RGBA'); b = Image.merge('RGBA', [*ImageEnhance.Brightness(ImageEnhance.Contrast(b.convert('RGB')).enhance(1.1)).enhance(1.25).split(), b.split()[3]]); a = Image.open(big + '/arrow.png').convert('RGBA'); f = Image.open(big + '/fletch.png').convert('RGBA')
    f = Image.merge('RGBA', [c.point(lambda v, k=k: int(v * k)) for c, k in zip(f.split()[:3], (.62, .10, .09))] + [f.split()[3]])
    nock = -21; tips = [(-2, 20), (-2, -20)]
    s = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(s)
    for t in tips: d.line([P(*t), P(nock, 0)], fill=(255, 226, 160, 255), width=9)
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(10))); im.alpha_composite(s)
    im.alpha_composite(b, tuple(map(round, P(-11, 27))))
    dx = nock + 33.5
    for q in (a, f): im.alpha_composite(q, tuple(map(round, P(-37 + dx, 5))))
    return im
def cover(p, W, H, cx=.5, cy=.5):
    im = Image.open(p).convert('RGB'); k = max(W / im.width, H / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x = int((im.width - W) * cx); y = int((im.height - H) * cy); return im.crop((x, y, x + W, y + H))
def glow(im, c, r, col, a):
    g = Image.new('L', im.size); ImageDraw.Draw(g).ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=int(255 * a)); g = g.filter(ImageFilter.GaussianBlur(r * .45)); return ImageChops.screen(im, Image.merge('RGB', [g.point(lambda v, k=k: v * k // 255) for k in col]))
def vign(im, a=.6):
    W, H = im.size; m = Image.new('L', (W, H), int(255 * a)); ImageDraw.Draw(m).ellipse((-W * .12, -H * .12, W * 1.12, H * 1.12), fill=0); m = m.filter(ImageFilter.GaussianBlur(min(W, H) * .16)); im = im.copy(); im.paste((6, 4, 16), mask=m); return im
def shadow(im, sp, xy, blur, off):
    s = Image.new('L', im.size); s.paste(sp.split()[3], (xy[0] + off, xy[1] + off)); im.paste((4, 2, 10), mask=s.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * 7 // 10)); im.paste(sp, xy, sp)
BOW = drawn_bow()
def icon(N=1024):
    im = ImageEnhance.Contrast(cover(A + 'sky_storm.webp', N, N, .5, .6)).enhance(1.15); im = glow(im, (N * .5, N * .52), N * .3, (255, 176, 96), .95); im = vign(im)
    b = BOW.rotate(38, Image.BICUBIC, expand=True); b = b.crop(b.getbbox()); k = N * .86 / max(b.size); b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS)
    shadow(im, b, ((N - b.width) // 2, (N - b.height) // 2), 16, 12); return im
def title(d, x, y, t, f, anchor='mm', sw=3):
    d.text((x + 3, y + 5), t, font=f, fill=(6, 4, 14), anchor=anchor, stroke_width=sw + 2, stroke_fill=(6, 4, 14)); d.text((x, y), t, font=f, fill=(255, 236, 200), anchor=anchor)
def feature(W=1024, H=500):
    k = 2; W *= k; H *= k; im = vign(cover(A + 'sky_storm.webp', W, H, .5, .75), .5); im = glow(im, (W * .205, H * .5), H * .36, (255, 140, 60), .6)
    b = BOW.rotate(22, Image.BICUBIC, expand=True); b = b.crop(b.getbbox()); q = H * .8 / b.height; b = b.resize((round(b.width * q), round(b.height * q)), Image.LANCZOS); shadow(im, b, (round(W * .205 - b.width / 2), (H - b.height) // 2), 18, 14)
    d = ImageDraw.Draw(im); title(d, W * .7, H * .43, 'SKY ARCHER', font('cinzel', int(H * .15), 900)); title(d, W * .7, H * .62, 'MASTER THE BOW. READ THE WIND.', font('cinzel', int(H * .054), 700), sw=1); return im.resize((W // k, H // k), Image.LANCZOS)
SHOTS = [('volcano', 'FACE THE DRAGON'), ('l30', 'OUTSHOOT THE WARLORD'), ('ice', 'BRING DOWN THE FROST GIANT'), ('wall', 'STORM THE WALL'), ('dusk', 'READ THE WIND, MAKE THE SHOT'), ('shop', 'MASTER 12 BOWS')]
def shot(n, t, W=1920, H=1080):
    r = Image.open(f'{raw}/{n}-after.jpg').convert('RGB'); im = ImageEnhance.Brightness(r.resize((W, H)).filter(ImageFilter.GaussianBlur(60))).enhance(.28); top = 150; h = H - top - 40; w = round(h * r.width / r.height); x = (W - w) // 2; d = ImageDraw.Draw(im)
    d.rectangle((x - 3, top - 3, x + w + 2, top + h + 2), fill=(176, 134, 78)); im.paste(r.resize((w, h), Image.LANCZOS), (x, top)); title(d, W / 2, top / 2 + 2, t, font('cinzel', 74, 800), sw=1); return im
i = icon(); i.save(out + '/icon1024.png'); i.resize((512, 512), Image.LANCZOS).save(out + '/icon.png'); feature().save(out + '/featureGraphic.png')
for q, (n, t) in enumerate(SHOTS): shot(n, t).save(f'{out}/{q + 1}.jpg', quality=91)
