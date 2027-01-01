"""Writes every icon and splash size from assets/icon.png, icon-hero.png, icon-back.png (1024) and assets/splash.png (2732).   python3 tools/icons.py"""
import glob, os
from PIL import Image
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
icon, splash = Image.open('assets/icon.png').convert('RGB'), Image.open('assets/splash.png').convert('RGB')
hero, back = Image.open('assets/icon-hero.png').convert('RGBA'), Image.open('assets/icon-back.png').convert('RGB')
DENS = {'ldpi': .75, 'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for f in glob.glob('android/app/src/main/res/mipmap-*/*.png'):
    k = DENS[os.path.basename(os.path.dirname(f)).split('-')[1]]; layer = f.endswith(('_foreground.png', '_background.png')); n = round((108 if layer else 48) * k)
    if f.endswith('_background.png'): im = back.resize((n, n), Image.LANCZOS)
    elif f.endswith('_foreground.png'):  # phones show the middle two thirds of this layer
        h = round(n * .72); im = Image.new('RGBA', (n, n), (0, 0, 0, 0)); im.paste(hero.resize((h, h), Image.LANCZOS), ((n - h) // 2, (n - h) // 2))
    else: im = icon.resize((n, n), Image.LANCZOS).convert('RGBA')
    if f.endswith('_round.png'):
        from PIL import ImageDraw
        m = Image.new('L', (n * 4, n * 4), 0); ImageDraw.Draw(m).ellipse((0, 0, n * 4, n * 4), fill=255); im.putalpha(m.resize((n, n), Image.LANCZOS))
    im.save(f, optimize=True)
for f in glob.glob('android/app/src/main/res/drawable*/splash.png'):
    w, h = Image.open(f).size; s = min(w, h) / 2732 * 1.5; im = splash.resize((round(2732 * s),) * 2, Image.LANCZOS)
    bg = Image.new('RGB', (w, h), splash.getpixel((4, 4))); bg.paste(im, ((w - im.width) // 2, (h - im.height) // 2)); bg.save(f, optimize=True)
icon.save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', optimize=True)
for f in glob.glob('ios/App/App/Assets.xcassets/Splash.imageset/*.png'): splash.save(f, optimize=True)
os.makedirs('fastlane/play/en-US/images', exist_ok=True); icon.resize((512, 512), Image.LANCZOS).save('fastlane/play/en-US/images/icon.png', optimize=True)
