"""Tree Topper store screenshots: captioned frames around real game captures.

Usage: python3 tools/store_compose.py RAW_DIR
RAW_DIR holds <device>-<scene>.png game frames (iphone69 1320x2868, ipad13 2064x2752, play 1080x1920).
Writes fastlane/screenshots/<locale>/ and fastlane/play/<locale>/images/phoneScreenshots/ (JPEG, RGB).
Each image is an HTML page drawn by Chromium with the game's own fonts; the game frame is never retouched.
"""
import os, re, sys, html
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
RAW = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tree-topper-raw'
FONTS = 'file://' + os.path.join(ROOT, 'www', 'fonts')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SCENES = ['hero', 'candy', 'boss', 'disco', 'storm', 'shop']
# One idea per caption. *word* is set in gold. The first image also gets a ribbon line.
CAP = {
    'en-US': (['Climb to the *shining star*', 'Hop, bounce and *double jump*', 'Beat the *Snow King*',
               '*12 magical* Christmas trees', 'Brave the *snowstorm*', 'Dress up your *elf*'], 'With Jingle Bells and more carols'),
    'pt-BR': (['Suba até a *estrela*', 'Pule, quique e dê *pulo duplo*', 'Vença o *Rei da Neve*',
               '*12 árvores* de Natal mágicas', 'Encare a *nevasca*', 'Vista o seu *duende*'], 'Com Jingle Bells e outras músicas de Natal'),
    'es-MX': (['Sube hasta la *estrella*', 'Salta, rebota y haz *doble salto*', 'Vence al *Rey de las Nieves*',
               '*12 árboles* navideños mágicos', 'Desafía la *tormenta de nieve*', 'Viste a tu *duende*'], 'Con Jingle Bells y más villancicos'),
}
# device: (width, height, caption area, caption px, ribbon px, frame side margin, bottom margin, radius)
DEV = {
    'iphone69': (1320, 2868, 560, 120, 46, 96, 90, 64),
    'ipad13': (2064, 2752, 520, 150, 56, 230, 90, 56),
    'play': (1080, 1920, 400, 86, 34, 120, 60, 40),
}
OUT = {
    'iphone69': 'fastlane/screenshots/{loc}/iphone69-{n}.jpg',
    'ipad13': 'fastlane/screenshots/{loc}/ipad13-{n}.jpg',
    'play': 'fastlane/play/{ploc}/images/phoneScreenshots/{n}.jpg',
}
PLAY_LOC = {'en-US': 'en-US', 'pt-BR': 'pt-BR', 'es-MX': 'es-419'}


def cap_html(t):
    return re.sub(r'\*(.+?)\*', r'<em>\1</em>', html.escape(t))


def page(dev, scene, text, ribbon, idx):
    W, H, CA, CS, RS, SIDE, BOT, RAD = DEV[dev]
    fh = H - CA - BOT
    fw = min(W - SIDE * 2, round(fh * W / H))  # same shape as the game frame: nothing cropped
    SIDE = (W - fw) // 2
    # snow and light bokeh, fixed per image so the set looks consistent
    import random
    r = random.Random(idx * 97 + len(dev))
    dots = ''.join(
        f'<i style="left:{r.random()*100:.1f}%;top:{r.random()*100:.1f}%;width:{s}px;height:{s}px;opacity:{r.uniform(.25,.8):.2f};background:{c}"></i>'
        for s, c in [(r.choice([6, 8, 10, 14, 22, 34]), r.choice(['#fff', '#fff', '#ffe7a3', '#ff9a9a', '#9fe0b0'])) for _ in range(70)])
    rib = f'<div class="rib">{html.escape(ribbon)}</div>' if ribbon else ''
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:B;src:url({FONTS}/berkshire-swash-latin-400-normal.woff2)}}
@font-face{{font-family:F;font-weight:700;src:url({FONTS}/fredoka-latin-700-normal.woff2)}}
html,body{{margin:0;width:{W}px;height:{H}px;overflow:hidden}}
body{{background:radial-gradient(120% 70% at 50% 0%,#7a1424 0%,#3c0c1b 38%,#0d1b2e 75%,#081221 100%);position:relative}}
.bk i{{position:absolute;border-radius:50%;filter:blur(1px)}}
.glow{{position:absolute;left:50%;top:{CA+fh*0.45}px;width:{fw*1.3}px;height:{fh*0.8}px;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(255,206,110,.35),rgba(255,206,110,0));}}
.cap{{position:absolute;left:{SIDE*0.6}px;right:{SIDE*0.6}px;top:0;height:{CA}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}}
h1{{margin:0;font:400 {CS}px/1.02 B,serif;color:#fff6e6;text-shadow:0 6px 30px rgba(0,0,0,.55)}}
h1 em{{font-style:normal;color:#f7c94b;text-shadow:0 0 34px rgba(247,201,75,.55),0 6px 30px rgba(0,0,0,.5)}}
.rib{{margin-top:{RS*0.55}px;font:700 {RS}px/1 F,sans-serif;color:#2a1600;background:linear-gradient(#ffe08a,#e8b33c);padding:{RS*0.42}px {RS*0.9}px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.35)}}
.frame{{position:absolute;left:{SIDE}px;top:{CA}px;width:{fw}px;height:{fh}px;border-radius:{RAD}px;overflow:hidden;
 box-shadow:0 0 0 {max(6,RAD//7)}px rgba(247,201,75,.9),0 0 0 {max(14,RAD//3)}px rgba(20,10,10,.6),0 40px 90px rgba(0,0,0,.6)}}
.frame img{{width:100%;height:100%;object-fit:cover;display:block}}
</style></head><body><div class="bk">{dots}</div><div class="glow"></div>
<div class="cap"><h1>{cap_html(text)}</h1>{rib}</div>
<div class="frame"><img src="file://{RAW}/{dev}-{scene}.png"></div></body></html>"""


def main():
    tmp = '/tmp/tt-compose'
    os.makedirs(tmp, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files'])
        for loc, (caps, ribbon) in CAP.items():
            for dev, (W, H, *_) in DEV.items():
                pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
                for i, scene in enumerate(SCENES):
                    src = f'{RAW}/{dev}-{scene}.png'
                    if not os.path.exists(src):
                        print('missing', src); continue
                    f = f'{tmp}/p.html'
                    open(f, 'w', encoding='utf-8').write(page(dev, scene, caps[i], ribbon if i == 0 else '', i))
                    pg.goto('file://' + f); pg.wait_for_timeout(400)
                    png = f'{tmp}/o.png'; pg.screenshot(path=png)
                    out = os.path.join(ROOT, OUT[dev].format(loc=loc, ploc=PLAY_LOC[loc], n=i + 1))
                    os.makedirs(os.path.dirname(out), exist_ok=True)
                    im = Image.open(png).convert('RGB')
                    assert im.size == (W, H), im.size
                    im.save(out, 'JPEG', quality=90)
                    print(out)
                pg.close()
        b.close()


if __name__ == '__main__':
    main()
