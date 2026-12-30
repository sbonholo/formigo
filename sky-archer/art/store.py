"""Frames the raw pictures of store.test.mjs for the store pages.   python3 store.py <folder with raw jpgs> <out folder> [font.ttf]"""
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out = sys.argv[1:3]; font = sys.argv[3] if len(sys.argv) > 3 else 'lilita.ttf'; os.makedirs(out, exist_ok=True)
WORDS = ['Archery duels in the sky', 'Drag back, aim and let it fly', 'Climb higher, face more archers', 'Pets fight by your side', 'Collect 12 bows', 'Take on dragons and bosses']
SIZE = {'iphone69': (2868, 1320), 'ipad13': (2752, 2064), 'play': (1920, 1080)}
def frame(raw, words, W, H):
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    for y in range(H): k = y / H; d.line([(0, y), (W, y)], fill=tuple(int(a + (b - a) * k) for a, b in zip((44, 66, 170), (12, 16, 60))))
    top = int(H * .165); m = int(H * .035); h = H - top - m; w = round(h * raw.width / raw.height)
    if w > W - 2 * m: w = W - 2 * m; h = round(w * raw.height / raw.width)
    x = (W - w) // 2; y = top + (H - top - m - h) // 2; r = int(H * .03); b = max(4, H // 170)
    sh = Image.new('L', (W, H)); ImageDraw.Draw(sh).rounded_rectangle((x - b, y, x + w + b, y + h + 3 * b), r + b, fill=170); im.paste((4, 6, 30), mask=sh.filter(ImageFilter.GaussianBlur(H // 60))); d = ImageDraw.Draw(im)
    d.rounded_rectangle((x - b, y - b, x + w + b, y + h + b), r + b, fill=(255, 201, 74)); mk = Image.new('L', (w, h)); ImageDraw.Draw(mk).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255); im.paste(raw.resize((w, h), Image.LANCZOS), (x, y), mk)
    f = ImageFont.truetype(font, int(H * .085)); d.text((W / 2 + b, top / 2 + b * 1.5), words, font=f, fill=(8, 12, 50), anchor='mm'); d.text((W / 2, top / 2), words, font=f, fill='#fff', anchor='mm', stroke_width=b // 2, stroke_fill=(20, 28, 92)); return im
for n, (W, H) in SIZE.items():
    for i, t in enumerate(WORDS):
        p = f'{src}/{n}-{i + 1}-after.jpg'
        if os.path.exists(p): frame(Image.open(p).convert('RGB'), t, W, H).save(f'{out}/{n}-{i + 1}.jpg', quality=90)
