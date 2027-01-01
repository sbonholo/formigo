"""Builds assets/icon.png, icon-hero.png and icon-back.png (1024) and splash.png from the hero drawn by test/icon.test.mjs.
   python3 tools/icon-art.py <hero.webp>   then: python3 tools/icons.py"""
import os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
hero = Image.open(sys.argv[1]).convert('RGBA').resize((1024, 1024), Image.LANCZOS)
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
N = 1024
def rad(cx, cy, r, a, b):
    g = Image.radial_gradient('L').resize((int(r * 2),) * 2, Image.BICUBIC); m = Image.new('L', (N, N), 255); m.paste(g, (int(cx - r), int(cy - r)))
    return Image.composite(Image.new('RGB', (N, N), b), Image.new('RGB', (N, N), a), m)
back = rad(430, 400, 1100, '#ff9fc0', '#e80d5c')
# soft sun rays from behind the frog
import math
rays = Image.new('L', (N * 2, N * 2), 0); d = ImageDraw.Draw(rays); c = (860, 860)
for i in range(14):
    a = i / 14 * math.tau + .1; w = .11
    d.polygon([c, (c[0] + 3000 * math.cos(a - w), c[1] + 3000 * math.sin(a - w)), (c[0] + 3000 * math.cos(a + w), c[1] + 3000 * math.sin(a + w))], fill=40)
back = Image.composite(Image.new('RGB', (N, N), '#ffffff'), back, rays.resize((N, N), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)))
def put(bg, h):
    al = h.getchannel('A'); sh = Image.new('L', al.size, 0); sh.paste(al, (14, 26)); sh = sh.filter(ImageFilter.GaussianBlur(26)).point(lambda v: v * .42)
    bg = bg.convert('RGB'); bg.paste(Image.new('RGB', bg.size, '#8a0d45'), (0, 0), sh)
    glow = ImageChops.subtract(al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(5)), al).point(lambda v: v * .55)
    bg.paste(Image.new('RGB', bg.size, '#fff3d8'), (0, 0), glow); bg.paste(h, (0, 0), h); return bg
icon = put(back, hero); icon.save('assets/icon.png', optimize=True); back.save('assets/icon-back.png', optimize=True); hero.save('assets/icon-hero.png', optimize=True)
n = 720; m = Image.new('L', (n * 2, n * 2), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 2 - 1, n * 2 - 1), 320, fill=255)
s = Image.new('RGB', (2732, 2732), '#5cc9df'); s.paste(icon.resize((n, n), Image.LANCZOS), ((2732 - n) // 2,) * 2, m.resize((n, n), Image.LANCZOS)); s.save('assets/splash.png', optimize=True)
