"""Frames the raw pictures of fights-g, -h and -i for both stores: the picture itself, blurred and dark, is the backdrop.
python3 store_hub.py <folder with the raw jpgs> <lilita.ttf> <out>      (lilita.ttf: www/art/lilita.woff2 turned into a ttf with fontTools)"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
src, font, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
PICK = {'iphone69': {}, 'ipad13': {}, 'play': {}}  # a better try of a moving scene for one size, for example {'battle': 'battle3'}
WORDS = [('home', 'Three games, one hero'), ('battle', 'Swing your sword'), ('dragon', 'Fly your own dragon'), ('archer', 'Pull back, aim and let go'), ('story', 'Take the Grand Quest'), ('volcano', 'Fight the big bosses'), ('ice', 'Bring your pets'), ('shop', 'Merge swords, build a squad')]
SIZE = {'iphone69': (2868, 1320), 'ipad13': (2752, 2064), 'play': (1920, 1080)}
def frame(raw, words, W, H):
    k = max(W / raw.width, H / raw.height); b = raw.resize((round(raw.width * k), round(raw.height * k)), Image.LANCZOS).crop((0, 0, W, H))
    im = ImageEnhance.Brightness(b.filter(ImageFilter.GaussianBlur(H // 18))).enhance(.36)
    top = int(H * .15); m = int(H * .035); h = H - top - m; w = round(h * raw.width / raw.height)
    if w > W - 2 * m: w = W - 2 * m; h = round(w * raw.height / raw.width)
    x = (W - w) // 2; y = top + (H - top - m - h) // 2; r = int(H * .025); e = max(3, H // 260)
    sh = Image.new('L', (W, H)); ImageDraw.Draw(sh).rounded_rectangle((x - e, y, x + w + e, y + h + 4 * e), r + e, fill=190); im.paste((4, 4, 14), mask=sh.filter(ImageFilter.GaussianBlur(H // 50)))
    d = ImageDraw.Draw(im); d.rounded_rectangle((x - e, y - e, x + w + e - 1, y + h + e - 1), r + e, fill=(226, 178, 92))
    mk = Image.new('L', (w * 2, h * 2)); ImageDraw.Draw(mk).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), r * 2, fill=255); im.paste(raw.resize((w, h), Image.LANCZOS), (x, y), mk.resize((w, h), Image.LANCZOS))
    f = ImageFont.truetype(font, int(H * .084)); q = H // 330; d.text((W / 2 + q, top / 2 + 2 * q), words, font=f, fill=(6, 4, 14), anchor='mm', stroke_width=q, stroke_fill=(6, 4, 14)); d.text((W / 2, top / 2), words, font=f, fill=(255, 240, 210), anchor='mm'); return im
for n, (W, H) in SIZE.items():
    for i, (k, t) in enumerate(WORDS):
        p = f'{src}/{n}-{PICK[n].get(k, k)}-after.jpg'
        if os.path.exists(p): frame(Image.open(p).convert('RGB'), t, W, H).save(f'{out}/{n}-{i + 1}.jpg', quality=90)
