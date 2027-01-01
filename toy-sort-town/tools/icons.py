"""Writes every icon and splash size from assets/ (icon, icon-back, icon-hero, splash), drawn by tools/icon.html.   python3 tools/icons.py"""
import glob, os
from PIL import Image, ImageDraw
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
icon, back, splash = (Image.open('assets/%s.png' % n).convert('RGB') for n in ('icon', 'icon-back', 'splash')); hero = Image.open('assets/icon-hero.png').convert('RGBA'); S = Image.LANCZOS
for f in glob.glob('android/app/src/main/res/mipmap-*/*.png'):
    n = Image.open(f).size[0]
    if f.endswith('_foreground.png'): im = hero.resize((n, n), S)
    elif f.endswith('_background.png'): im = back.resize((n, n), S)
    else: im = icon.resize((n, n), S).convert('RGBA')
    if f.endswith('_round.png'): m = Image.new('L', (n * 4, n * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, n * 4, n * 4), fill=255); im.putalpha(m.resize((n, n), S))
    im.save(f, optimize=True)
for f in glob.glob('android/app/src/main/res/drawable*/splash.png'):
    w, h = Image.open(f).size; k = max(w, h); im = splash.resize((k, k), S); im.crop(((k - w) // 2, (k - h) // 2, (k - w) // 2 + w, (k - h) // 2 + h)).save(f, optimize=True)
icon.save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
for f in glob.glob('ios/App/App/Assets.xcassets/Splash.imageset/*.png'): splash.save(f, optimize=True)
os.makedirs('fastlane/play/en-US/images', exist_ok=True); icon.resize((512, 512), S).save('fastlane/play/en-US/images/icon.png', optimize=True)
