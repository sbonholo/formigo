"""Formigo store screenshots, step 2 of 2: captions + framed game frames -> the exact store files (run store_shots.py first).
Usage: python3 scripts/store_compose.py   (reads $FORMIGO_SHOTS/raw, writes fastlane/screenshots, fastlane/play and store/)

Each image is a small HTML page drawn by Chromium with the game's own fonts (www/fonts), colours (the :root palette in
www/index.html) and mascot, then saved as JPEG quality 90 (RGB, no alpha). The game frame is shown whole, never retouched.
"""
import os, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
WORK = os.environ.get('FORMIGO_SHOTS', '/tmp/formigo-shots')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
FONTS = 'file://' + os.path.join(ROOT, 'www', 'fonts')

# One idea per caption, 3 to 6 words. *word* is set in amber.
CAPTIONS = {
    'en-US': ['Grow a *thriving* ant colony', 'It all starts with *one queen*', 'Defend your nest from *giants*',
              'Six jungles, *bosses* and stars', 'Choose from *eight* real species', 'Night falls, the nest *glows*'],
    'pt-BR': ['Crie uma colônia *cheia de vida*', 'Tudo começa com *uma rainha*', 'Defenda o ninho dos *gigantes*',
              'Seis selvas, *chefes* e estrelas', 'Escolha entre *oito* espécies reais', 'Cai a noite, o ninho *brilha*'],
}
# device: (width, height, caption block height, bottom margin, caption size, frame radius, caption scale beside the wordmark) in output pixels
SIZES = {
    'iphone69': (1320, 2868, 620, 76, 138, 44, .86),
    'ipad13': (2064, 2752, 500, 84, 172, 44, .74),
    'play': (1080, 1920, 420, 54, 104, 36, .86),
}
# (locale, device) -> output path pattern
OUT = {
    ('en-US', 'iphone69'): 'fastlane/screenshots/en-US/iphone69-{n}.jpg',
    ('en-US', 'ipad13'): 'fastlane/screenshots/en-US/ipad13-{n}.jpg',
    ('pt-BR', 'iphone69'): 'fastlane/screenshots/pt-BR/iphone69-{n}.jpg',
    ('pt-BR', 'ipad13'): 'fastlane/screenshots/pt-BR/ipad13-{n}.jpg',
    ('en-US', 'play'): 'fastlane/play/en-US/images/phoneScreenshots/{n}.jpg',
}


def mascot():
    html = open(os.path.join(ROOT, 'www', 'index.html'), encoding='utf-8').read()
    m = re.search(r'<symbol id="mascot" viewBox="0 0 64 64">(.*?)</symbol>', html, re.S)
    return '<svg viewBox="0 0 64 64">' + m.group(1) + '</svg>'


CSS = """
@font-face{font-family:"Bagel Fat One";src:url(%(f)s/bagel-fat-one-latin-400-normal.woff2) format("woff2")}
@font-face{font-family:"Baloo 2";src:url(%(f)s/baloo-2-latin-800-normal.woff2) format("woff2");font-weight:800}
*{box-sizing:border-box}html,body{margin:0;width:%(w)dpx;height:%(h)dpx;overflow:hidden}
/* The game's own palette: moss, panel green, leaf, amber, sauva red, barro brown, ink */
body{position:relative;background:#102a1c;font-family:"Bagel Fat One","Baloo 2",sans-serif;color:#f6efdc}
.sky{position:absolute;inset:0;background:radial-gradient(120%% 46%% at 82%% -6%%,rgba(245,190,60,.42),rgba(245,190,60,0) 60%%),linear-gradient(180deg,#2f7a4b 0%%,#1f5a3a 24%%,#173826 56%%,#102a1c 100%%)}
.leaf{position:absolute;border-radius:4%% 96%% 6%% 94%%;background:linear-gradient(135deg,rgba(140,198,63,.34),rgba(140,198,63,.06))}
.l1{width:46%%;aspect-ratio:1.9;left:-17%%;top:%(l1)dpx;transform:rotate(24deg)}
.l2{width:40%%;aspect-ratio:1.9;right:-16%%;top:%(l2)dpx;transform:rotate(152deg)}
.l3{width:34%%;aspect-ratio:1.9;left:-14%%;top:%(l3)dpx;transform:rotate(-18deg);opacity:.7}
.soil{position:absolute;left:0;right:0;bottom:0;height:%(soil)dpx;background:linear-gradient(180deg,#7a4d2e,#6e4326 40%%,#4d2e19);border-top:%(grass)dpx solid #8cc63f;box-shadow:0 -%(grass)dpx 0 #3f6e1f}
header{position:absolute;left:0;right:0;top:0;height:%(cap)dpx;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:%(padt)dpx %(padx)dpx 0;text-align:center}
h1{margin:0;font-weight:400;font-size:%(fs)dpx;line-height:1.04;letter-spacing:-.005em;text-wrap:balance;text-shadow:0 %(sh)dpx 0 #0a1811,0 %(sh2)dpx %(sh3)dpx rgba(0,0,0,.45)}
h1 em{font-style:normal;color:#f5be3c}
.brand{display:flex;align-items:center;gap:.12em;font-size:%(bs)dpx;line-height:.9;color:#d2452e;margin-bottom:%(bm)dpx}
.brand svg{width:.86em;height:.86em;flex:none;filter:drop-shadow(0 .06em .12em rgba(0,0,0,.45))}
.brand span{text-shadow:-.03em 0 0 #fff3dc,.03em 0 0 #fff3dc,0 -.03em 0 #fff3dc,0 .03em 0 #fff3dc,-.02em -.02em 0 #fff3dc,.02em -.02em 0 #fff3dc,-.02em .02em 0 #fff3dc,.02em .02em 0 #fff3dc,0 .065em 0 #5c1a0e,-.02em .055em 0 #5c1a0e,.02em .055em 0 #5c1a0e,0 .11em .24em rgba(0,0,0,.5)}
figure{position:absolute;margin:0;left:%(fx)dpx;top:%(cap)dpx;width:%(fw)dpx;height:%(fh)dpx;border-radius:%(r)dpx;overflow:hidden;background:#102a1c;
 box-shadow:0 0 0 %(b)dpx #f6efdc,0 0 0 %(b2)dpx #0a1811,0 %(s1)dpx %(s2)dpx rgba(0,0,0,.55)}
figure img{display:block;width:100%%;height:100%%}
"""


def page_html(dev, caption, raw, first):
    w, h, cap, bot, fs, r, bk = SIZES[dev]
    fh = h - cap - bot
    fw = round(fh * w / h)
    u = w / 100
    brand = first
    css = CSS % dict(f=FONTS, w=w, h=h, cap=cap, fs=round(fs * (bk if brand else 1)), fx=(w - fw) // 2, fw=fw, fh=fh, r=r,
                     b=round(u * .55), b2=round(u * .85), s1=round(u * 1.6), s2=round(u * 4.5), soil=round(h * .17), grass=round(u * .7),
                     padt=round(cap * .06), padx=round(u * 6), sh=round(u * .45), sh2=round(u * 1.1), sh3=round(u * 2.6),
                     bs=round(fs * bk * 1.2), bm=round(fs * .14), l1=round(h * .2), l2=round(h * .47), l3=round(h * .66))
    cap_html = re.sub(r'\*(.+?)\*', r'<em>\1</em>', caption)
    head = ('<div class="brand">%s<span>Formigo</span></div>' % mascot() if brand else '') + '<h1>%s</h1>' % cap_html
    return ('<!doctype html><meta charset="utf-8"><style>%s</style><div class="sky"></div><i class="leaf l1"></i><i class="leaf l2"></i><i class="leaf l3"></i>'
            '<div class="soil"></div><header>%s</header><figure><img src="file://%s"></figure>') % (css, head, raw)


FEATURE = """<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Bagel Fat One";src:url(%(f)s/bagel-fat-one-latin-400-normal.woff2) format("woff2")}
html,body{margin:0;width:1024px;height:500px;overflow:hidden;background:#102a1c}
.shot{position:absolute;inset:0;background:url("file://%(raw)s") %(pos)s/%(size)s no-repeat}
.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgba(16,42,28,.88) 0%%,rgba(16,42,28,.7) 34%%,rgba(16,42,28,.2) 58%%,rgba(16,42,28,0) 72%%)}
.brand{position:absolute;left:46px;top:0;bottom:92px;display:flex;align-items:center;gap:.12em;font:400 124px/.9 "Bagel Fat One";color:#d2452e}
.brand svg{width:.86em;height:.86em;flex:none;filter:drop-shadow(0 .06em .12em rgba(0,0,0,.45))}
.brand span{text-shadow:-.03em 0 0 #fff3dc,.03em 0 0 #fff3dc,0 -.03em 0 #fff3dc,0 .03em 0 #fff3dc,-.02em -.02em 0 #fff3dc,.02em -.02em 0 #fff3dc,-.02em .02em 0 #fff3dc,.02em .02em 0 #fff3dc,0 .065em 0 #5c1a0e,-.02em .055em 0 #5c1a0e,.02em .055em 0 #5c1a0e,0 .11em .24em rgba(0,0,0,.5)}
</style><div class="shot"></div><div class="shade"></div><div class="brand">%(m)s<span>Formigo</span></div>"""


def render(pg, html, w, h, out):
    tmp = os.path.join(WORK, 'compose.html')
    open(tmp, 'w', encoding='utf-8').write(html)
    pg.set_viewport_size({'width': w, 'height': h})
    pg.goto('file://' + tmp)
    pg.evaluate("document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode())).then(()=>0))")
    pg.wait_for_timeout(150)
    png = os.path.join(WORK, 'compose.png')
    pg.screenshot(path=png)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = Image.open(png).convert('RGB')
    assert im.size == (w, h), (im.size, w, h)
    if out.endswith('.png'):
        im.save(out, optimize=True)
    else:
        im.save(out, 'JPEG', quality=90, optimize=True, subsampling=1)
    return im.size


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files'])
        pg = b.new_context(device_scale_factor=1).new_page()
        for (loc, dev), pat in OUT.items():
            w, h = SIZES[dev][:2]
            for n in range(1, 7):
                raw = os.path.join(WORK, 'raw', loc, f'{dev}-{n}.png')
                out = os.path.join(ROOT, pat.format(n=n))
                render(pg, page_html(dev, CAPTIONS[loc][n - 1], raw, n == 1), w, h, out)
                print(os.path.relpath(out, ROOT), os.path.getsize(out) // 1024, 'KB', flush=True)
        # Google Play feature graphic: the wordmark over the boss fight (iPad frame), no small text
        raw = os.path.join(WORK, 'raw', 'en-US', 'feature.png')
        html = FEATURE % dict(f=FONTS, raw=raw, m=mascot(), pos='right 46%', size='cover')
        for out in ('fastlane/play/en-US/images/featureGraphic.png', 'store/google-feature-graphic.png'):
            render(pg, html, 1024, 500, os.path.join(ROOT, out))
            print(out, flush=True)
        b.close()


if __name__ == '__main__':
    main()
