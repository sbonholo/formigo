"""Formigo store screenshots, step 1 of 2: real game frames. Serve www/ first: python3 -m http.server 9631 --bind 127.0.0.1 -d www
Then: python3 scripts/store_shots.py all   (grow + capture into $FORMIGO_SHOTS, default /tmp/formigo-shots), then python3 scripts/store_compose.py

How it works
- grow: plays one Free play colony in a small, cheap page (the game's own update() stepped quickly, seeded
  random), and saves the game's own localStorage at three moments: a morning (the boss fight is played from
  it), a big nest at midday (hero) and a rainy night (night).
- capture: for every device and language, loads those saves into a full-resolution page (the game reopens
  the colony by itself) and takes the six frames. Nothing is drawn on top of the game.
Seasonal decorations follow the real date (Christmas lights all December), so retake outside a season for an evergreen set.
The six scenes: 1 hero nest, 2 first minutes with a tip, 3 boss fight, 4 Jungle Map, 5 the eight ants, 6 rainy night.
"""
import json, os, sys, time
from playwright.sync_api import sync_playwright

URL = os.environ.get('FORMIGO_URL', 'http://127.0.0.1:9631/')
WORK = os.environ.get('FORMIGO_SHOTS', '/tmp/formigo-shots')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
ARGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
DEVICES = {  # name: (css width, css height, scale) -> exact store pixel sizes
    'iphone69': (440, 956, 3),   # 1320 x 2868
    'ipad13': (1032, 1376, 2),   # 2064 x 2752
    'play': (360, 640, 3),       # 1080 x 1920
    'feature': (1024, 500, 2),   # landscape frame behind the Google Play feature graphic
}
LANGS = {'en-US': 'en', 'pt-BR': 'pt'}
SETS = [('en-US', 'iphone69'), ('en-US', 'ipad13'), ('en-US', 'play'), ('pt-BR', 'iphone69'), ('pt-BR', 'ipad13')]
NEWS = '2026-12-art'
SEED = """(()=>{let s=%d;Math.random=function(){s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}})();"""
QUIET = "try{localStorage.setItem('formigo-music','off');localStorage.setItem('pedro-ant-kingdom-sound','off')}catch(e){}"
# Campaign progress shown on the Jungle Map (four jungles won, the fifth open, the last one locked)
CAMP_MID = {'stars': [3, 3, 2, 3, 0, 0], 'best': 0}
# Every jungle won: all eight ants are unlocked on the "Pick your ants" grid
CAMP_ALL = {'stars': [3, 3, 2, 3, 2, 1], 'best': 0}


# The game's frame loop is held until the scene is set up, so a loaded save is drawn exactly as it was saved
HOLD = """(()=>{const raf=window.requestAnimationFrame.bind(window);let q=[],held=true;window.requestAnimationFrame=cb=>held?(q.push(cb),0):raf(cb);
window.__go=()=>{held=false;const l=q;q=[];for(const cb of l)raf(cb)}})();"""


def launch(p):
    return p.chromium.launch(executable_path=CHROME, args=ARGS)


def page(b, dev, lang, state=None, reopen=None, scale=None, seed=None, extra=None):
    """A page at the device size with the game's own storage filled in before it boots."""
    w, h, sc = DEVICES[dev]
    cx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale or sc,
                       locale='pt-BR' if lang == 'pt' else 'en-US', has_touch=True, is_mobile=False)
    ls = dict(state or {})
    ls['formigo-lang'] = lang
    for k, v in (extra or {}).items():
        ls[k] = v if isinstance(v, str) else json.dumps(v)
    init = (SEED % seed if seed else '') + QUIET + HOLD + """(()=>{const ls=%s,ro=%s;try{if(sessionStorage.getItem('shots-init'))return;sessionStorage.setItem('shots-init','1');
      for(const k in ls){let v=ls[k];if(/^pedro-ant-kingdom-slot-/.test(k)){try{const d=JSON.parse(v);d.savedAt=Date.now();v=JSON.stringify(d)}catch(e){}}localStorage.setItem(k,v)}
      if(ro)sessionStorage.setItem('formigo-reopen',ro)}catch(e){}})();""" % (json.dumps(ls), json.dumps(reopen))
    cx.add_init_script(init)
    pg = cx.new_page()
    pg.errs = []
    pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.goto(URL)
    pg.wait_for_function("typeof S!=='undefined'&&typeof begin==='function'", timeout=60000, polling=100)
    pg.evaluate("""Promise.all(['400 20px "Bagel Fat One"','700 14px "Baloo 2"','800 14px "Baloo 2"'].map(f=>document.fonts.load(f))).then(()=>0)""")
    # The game lowers its canvas resolution when frames are slow. Software rendering is always slow, a real device is not.
    pg.evaluate("quality=()=>{};" + FREEZE + ";0")
    return cx, pg


def dump(pg):
    return json.loads(pg.evaluate("JSON.stringify(Object.fromEntries(Object.entries(localStorage)))"))


STEP = """(n)=>{for(let i=0;i<n;i++){update(.05);if(i%100===0){try{acceptVisitor()}catch(e){}if(!document.querySelector('#sheet').hidden)closeSheet()}}
 partyStop();document.querySelector('#toasts').innerHTML='';
 return {day:+(S.t/DAY).toFixed(2),tod:+(S.t%DAY).toFixed(1),n:K.n,w:K.w,s:K.s,q:K.q,food:S.food,cap:CAP.food,preds:S.preds.map(p=>p.type),rain:S.rain|0,winter:S.winter|0,ask:!document.querySelector('#ask').hidden}}"""


def grow():
    os.makedirs(WORK, exist_ok=True)
    base = os.path.join(WORK, 'base.json')
    with sync_playwright() as p:
        b = launch(p)
        if not os.path.exists(base):
            cx, pg = page(b, 'iphone69', 'en', {'pedro-ant-kingdom-meta': json.dumps({'tutDone': 1, 'news': NEWS})}, scale=1, seed=20261130)
            pg.wait_for_timeout(800)
            # A real new game from the start screen: Free play, Leafcutter Ant. update() is stepped by hand (the frame loop stays held).
            pg.evaluate("""()=>{document.querySelector('.mode[data-m="free"]').click();document.querySelector('#colName').value='Formigo';document.querySelector('#bStart').click()}""")
            while True:
                i = pg.evaluate(STEP, 1000)
                if i['day'] >= 8.3:
                    break
            print('base', i, flush=True)
            pg.evaluate("save(true)")
            json.dump(dump(pg), open(base, 'w'))
            cx.close()
        st = json.load(open(base))
        slot = [k for k in st if k.startswith('pedro-ant-kingdom-slot-')][0][len('pedro-ant-kingdom-slot-'):]
        cx, pg = page(b, 'iphone69', 'en', st, reopen=slot, scale=1, seed=11)
        pg.wait_for_function("started&&S&&S.phase==='colony'", timeout=60000, polling=100)

        def until(name, lo, hi, calm=True):
            # Stores full (the food counter then reads as a whole number), right time of day, no rain or winter
            while True:
                i = pg.evaluate(STEP, 20)
                if lo <= i['tod'] <= hi and i['food'] == i['cap'] and not i['rain'] and not i['winter'] and not (calm and i['preds']):
                    break
                if i['day'] > 20:
                    raise SystemExit(name + ': no good moment found: ' + json.dumps(i))
            print(name, i, flush=True)
            return i

        def keep(name):
            pg.evaluate("save(true)")
            json.dump(dump(pg), open(os.path.join(WORK, name + '.json'), 'w'))

        until('morning', 34, 50, calm=False); keep('morning')   # the boss fight is played from here in the capture
        until('hero', 56, 88); keep('hero')                     # a big nest around midday
        until('night', 124, 133)                                # night falls, then the game's own rain starts
        pg.evaluate("startRain();0")
        for k in range(600):
            i = pg.evaluate(STEP, 1)
            if k >= 70 and i['food'] == i['cap']:
                break
        else:
            raise SystemExit('night: the food counter never read cleanly in the rain')
        print('rain', i, flush=True)
        keep('night')
        print('errors', pg.errs)
        b.close()


# Boss fight, played live: wait for full stores (the food counter then reads as a whole number), let a giant tarantula walk in
# (spawned the way the game does it), send every soldier (what a tap on it does) and stop the clock in the middle of the fight.
BOSS_JS = """(maxTries)=>{for(let tries=0;tries<maxTries;tries++){let n=0;for(;n<3000;n++){update(.05);if(S.food===CAP.food&&S.upT<30&&!S.preds.length&&!(S.rain>0)&&light()>.72)break}
  spawnPred('tarantula');const t=S.preds[S.preds.length-1];rally(t);
  for(let m=0;m<1500&&S.preds.includes(t);m++){update(.05);if(!Number.isInteger(S.food)||t.hp>t.maxHp*.86||t.hp<t.maxHp*.3||light()<.6||S.preds[0]!==t)continue;
    if(Math.abs(t.x-EX())>430||(S.rival&&Math.abs(S.rival.x-t.x)<260)||(S.daughters||[]).some(d=>Math.abs(d.x-t.x)<170))continue;const near=S.ants.filter(a=>!a.team&&a.mode==='surface'&&Math.abs(a.x-t.x)<60).length;if(near<22)continue;
    FREEZE();return {tries,m,near,x:Math.round(t.x),ex:Math.round(EX()),hp:Math.round(t.hp),max:Math.round(t.maxHp),food:S.food,cap:CAP.food,tod:+(S.t%DAY).toFixed(1)}}
  for(let m=0;m<600&&S.preds.length;m++)update(.05)}return null}"""
# Stops the simulation without the game's own "Paused" banner; drawing goes on. Leftover party bits are cleared.
FREEZE = "window.FREEZE=()=>{update=()=>{};if(!document.querySelector('#sheet').hidden)closeSheet();paused=false;partyStop();ptClear();document.querySelector('#toasts').innerHTML=''}"

CLEAN = "#toasts,#toasts2,#party,#ask{display:none!important}"
# Camera per scene and device: [zoom, world x offset from the entrance, share of the screen height above the ground line]
CAM = {
    'hero': {'iphone69': [.86, 100, .2], 'ipad13': [1.45, 150, .19], 'play': [.74, 100, .25]},
    'first': {'iphone69': [2.3, 10, .3], 'ipad13': [3, 10, .31], 'play': [2, 10, .34]},
    'boss': {'iphone69': [2.2, 0, .6], 'ipad13': [3, 0, .6], 'play': [2, 0, .62]},
    'night': {'iphone69': [.95, 95, .3], 'ipad13': [1.5, 120, .27], 'play': [.8, 95, .32]},
}
LOOK = "([z,x,gy])=>{camFree=true;FOLLOW=null;cam.tz=cam.tx=cam.ty=null;cam.z=z;cam.x=x-innerWidth/z/2;cam.y=GY-innerHeight/z*gy;clampCam()}"


def settle(pg, ms=1500):
    """Release the frame loop, let a few frames draw, then clear any party pieces that started meanwhile."""
    pg.evaluate("__go();0")
    pg.wait_for_timeout(ms)
    pg.evaluate("partyStop();ptClear();0")
    pg.wait_for_timeout(250)


def colony(b, dev, lang, name, scale=None, seed=None):
    st = json.load(open(os.path.join(WORK, name + '.json')))
    slot = [k for k in st if k.startswith('pedro-ant-kingdom-slot-')][0][len('pedro-ant-kingdom-slot-'):]
    cx, pg = page(b, dev, lang, st, reopen=slot, scale=scale, seed=seed)
    pg.wait_for_function("started&&S&&S.phase==='colony'", timeout=60000, polling=100)
    pg.add_style_tag(content=CLEAN)
    return cx, pg


def look(pg, dev, scene, x="EX()"):
    z, dx, gy = CAM[scene][dev]
    pg.evaluate("(a)=>(%s)([a[0],%s+a[1],a[2]])" % (LOOK, x), [z, dx, gy])


def shot(pg, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pg.screenshot(path=path)
    if pg.errs:
        print('page errors', pg.errs)


def s_hero(b, dev, lang, out, scale=None):
    cx, pg = colony(b, dev, lang, 'hero', scale)
    pg.evaluate("FREEZE();document.querySelector('#status').style.visibility='hidden';hud()")
    look(pg, dev, 'hero')
    settle(pg)
    shot(pg, out); cx.close()


def s_first(b, dev, lang, out, scale=None):
    """A brand new colony, played from the start screen: the first workers have just hatched and step 2 of the tutorial is on screen."""
    for seed in (7, 8, 9, 10, 12):
        cx, pg = page(b, dev, lang, {'pedro-ant-kingdom-meta': json.dumps({'news': NEWS})}, scale=scale, seed=seed)
        pg.wait_for_timeout(600)
        pg.evaluate("""()=>{document.querySelector('.mode[data-m="free"]').click();document.querySelector('#bStart').click()}""")
        pg.add_style_tag(content=CLEAN)
        i = pg.evaluate("""()=>{let n=0;while(S.phase!=='colony'&&n<4000){update(.05);n++}for(let k=0;k<150;k++)update(.05);hud();
          return {n,w:K.w,tod:+(S.t%DAY).toFixed(1),rain:S.rain|0,preds:S.preds.length}}""")
        pg.wait_for_timeout(900)
        i['step'] = pg.evaluate('TutorialKit.step()')
        print('  first', seed, i, flush=True)
        if i['step'] == 2 and not i['rain'] and not i['preds']:
            break
        cx.close()
    else:
        raise SystemExit('first minutes: no clean start found')
    pg.evaluate("FREEZE();document.querySelector('#status').style.visibility='hidden'")
    look(pg, dev, 'first')
    settle(pg, 1200)
    shot(pg, out); cx.close()


def fight(b, dev, lang, scale=None):
    """Predators are not kept in saves, so the fight is played here (see BOSS_JS). A few seeds are tried so that the
    fight happens on the same morning the save was made (same day and colony size on every device)."""
    for seed in range(5, 17):
        cx, pg = colony(b, dev, lang, 'morning', scale, seed=seed)
        i = pg.evaluate(BOSS_JS, 1)
        print('  boss', dev, seed, i, flush=True)
        if i:
            pg.evaluate("hud()")
            return cx, pg
        cx.close()
    raise SystemExit('boss: no good fight found')


def s_boss(b, dev, lang, out, scale=None):
    cx, pg = fight(b, dev, lang, scale)
    look(pg, dev, 'boss', "S.preds.find(p=>p.type==='tarantula').x")
    settle(pg, 1200)
    shot(pg, out); cx.close()


def start_screen(b, dev, lang, camp, scale=None):
    cx, pg = page(b, dev, lang, {'pedro-ant-kingdom-meta': json.dumps({'tutDone': 1, 'news': NEWS}),
                                 'pedro-ant-kingdom-campaign': json.dumps(camp), 'pedro-ant-kingdom-mode': 'jungle'}, scale=scale)
    pg.wait_for_timeout(900)
    pg.add_style_tag(content=CLEAN)
    return cx, pg


def s_map(b, dev, lang, out, scale=None):
    cx, pg = start_screen(b, dev, lang, CAMP_MID, scale)
    pg.evaluate('__go();0')
    pg.evaluate("""()=>{const st=document.querySelector('#start'),h=[...document.querySelectorAll('.st-h')].find(e=>e.nextElementSibling&&e.nextElementSibling.id==='modes');
      st.scrollTop+=h.getBoundingClientRect().top-st.getBoundingClientRect().top-12}""")
    settle(pg, 900)
    shot(pg, out); cx.close()


def s_species(b, dev, lang, out, scale=None):
    """The eight ants: the "Pick your ants" grid, or on the small Play phone (one card per row) the Ant Book list."""
    cx, pg = start_screen(b, dev, lang, CAMP_ALL, scale)
    pg.evaluate('__go();0')
    if dev == 'play':
        pg.evaluate("antBook();0")
    else:
        pg.evaluate("""()=>{document.querySelector('.mode[data-m="free"]').click();const st=document.querySelector('#start'),h=document.querySelector('.sp-head');
          st.scrollTop+=h.getBoundingClientRect().top-st.getBoundingClientRect().top-12;
          /* a tall screen cannot scroll that far: start cleanly at the language row instead of cutting through a row */
          if(h.getBoundingClientRect().top>innerHeight*.2){const l=document.querySelector('#langs');st.scrollTop+=l.getBoundingClientRect().top-st.getBoundingClientRect().top-6}}""")
    settle(pg, 900)
    shot(pg, out); cx.close()


def s_night(b, dev, lang, out, scale=None):
    cx, pg = colony(b, dev, lang, 'night', scale)
    pg.evaluate("FREEZE();document.querySelector('#status').style.visibility='hidden';hud()")
    look(pg, dev, 'night')
    settle(pg)
    shot(pg, out); cx.close()


def s_feature(b, out):
    """The boss fight again, wide and without the buttons: the picture behind the wordmark on the Play feature graphic."""
    cx, pg = fight(b, 'feature', 'en')
    pg.add_style_tag(content="#top,#bar,#mini,#bPower,#bSeal,#tutorial-kit,#follow{display:none!important}")
    pg.evaluate("""()=>{const t=S.preds.find(p=>p.type==='tarantula'),z=2.3;camFree=true;cam.tz=cam.tx=cam.ty=null;cam.z=z;cam.x=t.x-innerWidth/z*.84;cam.y=GY-innerHeight/z*.74;clampCam()}""")
    settle(pg, 1200)
    shot(pg, out); cx.close()


SCENES = [s_hero, s_first, s_boss, s_map, s_species, s_night]


def capture(sets=None, only=None, scale=None, tag='', feature=False):
    with sync_playwright() as p:
        b = launch(p)
        for loc, dev in sets or SETS:
            for n, fn in enumerate(SCENES, 1):
                if only and n not in only:
                    continue
                t0 = time.time()
                out = os.path.join(WORK, 'raw', loc, f'{dev}-{n}{tag}.png')
                fn(b, dev, LANGS[loc], out, scale)
                print('shot', out, round(time.time() - t0, 1), 's', flush=True)
        if feature:
            s_feature(b, os.path.join(WORK, 'raw', 'en-US', 'feature.png'))
        b.close()


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd in ('grow', 'all'):
        grow()
    if cmd in ('capture', 'all'):
        capture(feature=True)
