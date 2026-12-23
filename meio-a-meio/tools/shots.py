# Store screenshots: real frames of the game with a caption. Usage: python3 tools/shots.py  (needs playwright)
import asyncio,base64,os,re,json
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));G='file://'+R+'/www/index.html'
FACE=re.findall(r'@font-face\{[^}]*\}',open(R+'/www/index.html').read())[0]
CAP={'en':['Cut it exactly *in half*','The smaller piece *fights back*','Then it *spins*','Lights out. Cut from *memory*','Challenge a *friend*','Holiday Dinner *edition*'],'pt':['Corte exatamente *ao meio*','O menor pedaço *dá briga*','Depois, *gira*','Luz apagada. Corte *de memória*','Desafie um *amigo*','Edição *Ceia*']}
BG=['#e8264a','#a93f1c','#1c6fb8','#3a1547','#c62f49','#1f7a52']
DEV={'iphone69':(440,956,3,560,80,120,56),'ipad13':(1032,1376,2,430,84,140,48),'play':(360,640,3,380,56,92,40)}
LOC={'en':('en-US','en-US'),'pt':('pt-BR','pt-BR')}
async def main():
  async with async_playwright() as pw:
    b=await pw.chromium.launch()
    for lang,(loc,_) in LOC.items():
      for dev,(w,h,s,cap,bot,fs,rad) in DEV.items():
        async def game(date,store,hash=''):
          c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=s,locale=loc,timezone_id='America/Sao_Paulo',has_touch=dev!='x');p=await c.new_page()
          await p.add_init_script("if(!localStorage.meio)localStorage.meio="+json.dumps(json.dumps(dict(lang=lang,seen=1,mute=True,**store))))
          await p.clock.install(time=date);await p.goto(G+hash);await p.clock.resume();await p.wait_for_timeout(900);return c,p
        fr={}
        lay=lambda:(w*.12,w*.88)
        async def drag(p,y1,y2,up=True):
          a,z=lay();await p.mouse.move(a,y1);await p.mouse.down();await p.mouse.move(z,y2,steps=5)
          if up:await p.mouse.up();await p.wait_for_timeout(1700)
        D='2027-01-10T12:00:00-03:00';mid=h*.44
        c,p=await game(D,dict(best=11));await p.click('#bDaily');await p.wait_for_timeout(700);await drag(p,mid-h*.02,mid+h*.03,False);fr[1]=await p.screenshot();await p.mouse.up();await p.wait_for_timeout(1500);await p.click('#bNext')
        await p.wait_for_timeout(600);await drag(p,mid-h*.07,mid-h*.06);fr[2]=await p.screenshot();await p.click('#bNext')
        await p.wait_for_timeout(700);await drag(p,mid+h*.02,mid-h*.03,False);fr[3]=await p.screenshot();await p.mouse.up();await p.wait_for_timeout(1500);await p.click('#bNext')
        await p.wait_for_timeout(2900);await drag(p,mid-h*.01,mid+h*.02,False);fr[4]=await p.screenshot();await c.close()
        n=19;res=[dict(f=f,n=[a,z,d],s=1,a=v,p=max(0,round(100-5*abs(2*v-100)))) for f,a,z,d,v in((0,.98,.2,.01,50.4),(7,.3,.954,.02,48.6),(3,.99,.1,.02,51.1),(10,.96,.28,0,49.7),(14,.2,.98,-.1,52.2))]
        en=lambda v:'0123456789abcdefghijklmnopqrstuvwxyz'
        k='0123456789abcdefghijklmnopqrstuvwxyz';e=lambda v:k[int(v*10)//36]+k[int(v*10)%36]
        riv=''.join(e(v) for v in(53.1,49,46.2,50.8,47.5))
        c,p=await game(D,dict(d=dict(n=n,r=res),days=6,last=n,best=11),f'#v-{n}-{riv}');await p.click('#bDaily');await p.wait_for_timeout(500);fr[5]=await p.screenshot();await c.close()
        c,p=await game('2026-12-24T12:00:00-03:00',dict(days=2,last=1));fr[6]=await p.screenshot();await c.close()
        W,H=w*s,h*s;fh=H-cap-bot;fw=round(fh*W/H);c=await b.new_context(viewport={'width':W,'height':H});q=await c.new_page()
        for i in range(1,7):
          t=re.sub(r'\*(.+?)\*',r'<em>\1</em>',CAP[lang][i-1])
          await q.set_content(f'<style>{FACE}*{{box-sizing:border-box;margin:0}}body{{width:{W}px;height:{H}px;overflow:hidden;background:{BG[i-1]}}}h1{{font:400 {fs}px/1.08 "Titan One";color:#fff;height:{cap}px;padding:0 5%;display:flex;align-items:center;justify-content:center;text-align:center;-webkit-text-stroke:{fs*.17}px #2d1030;paint-order:stroke fill}}h1 span{{text-wrap:balance}}em{{font-style:normal;color:#ffd23c}}img{{display:block;margin:auto;width:{fw}px;height:{fh}px;border-radius:{rad}px;box-shadow:0 0 0 {W*.008}px #fff,0 0 0 {W*.015}px #2d1030}}</style><h1><span>{t}</span></h1><img src="data:image/png;base64,{base64.b64encode(fr[i]).decode()}">')
          await q.evaluate('document.fonts.ready');await q.wait_for_timeout(80)
          o=f'{R}/fastlane/play/{loc}/images/phoneScreenshots/{i}.jpg' if dev=='play' else f'{R}/fastlane/screenshots/{loc}/{dev}-{i}.jpg'
          os.makedirs(os.path.dirname(o),exist_ok=True);await q.screenshot(path=o,type='jpeg',quality=90)
        await c.close();print(lang,dev)
    await b.close()
asyncio.run(main())
