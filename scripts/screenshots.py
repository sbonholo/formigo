"""Store screenshots for Formigo. Serve www/ on :8765 first: python3 -m http.server 8765 -d www"""
import os, sys
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(__file__), '..', 'store', 'screenshots')
DEVICES = {  # name: (css width, css height, scale) -> exact store pixel sizes
    'iphone-6.9': (440, 956, 3),     # 1320 x 2868
    'ipad-13': (1032, 1376, 2),      # 2064 x 2752
    'android-phone': (360, 780, 3),  # 1080 x 2340
}
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for name, (w, h, sc) in DEVICES.items():
        os.makedirs(os.path.join(OUT, name), exist_ok=True)
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=sc)
        pg.goto(URL); pg.wait_for_timeout(1500)
        pg.screenshot(path=os.path.join(OUT, name, '1-start.png'))
        # Free play, fast-forwarded only for the capture, then shot in daylight with overlays cleared
        pg.click('.mode[data-m="free"]'); pg.click('#bStart'); pg.wait_for_timeout(1000)
        pg.evaluate("S.speed=16")
        pg.wait_for_function("S.t>900 && (S.t%150)>62 && (S.t%150)<70", timeout=180000, polling=200)
        pg.evaluate("S.speed=1")
        pg.add_style_tag(content="#status,#toasts,#ask,#sheet{display:none!important}")
        clean = "0"
        pg.wait_for_timeout(400); pg.evaluate(clean); pg.wait_for_timeout(300)
        pg.screenshot(path=os.path.join(OUT, name, '2-colony.png'))
        pg.mouse.move(w/2, h*0.42)
        for _ in range(6):
            pg.mouse.wheel(0, -240); pg.wait_for_timeout(120)
        pg.wait_for_timeout(900)
        pg.screenshot(path=os.path.join(OUT, name, '3-view.png'))
        pg.close()
        print('saved', name)
    b.close()
