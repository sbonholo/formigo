# a copy of the game to try before a release: the game as it is here, plus a card with the level plan, pictures and level jumps.
# python3 preview.py OUT [PICTURES]    PICTURES: a folder with the pictures of fights.test.mjs; without it the card shows none
import os,re,shutil,sys
src=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../www');out=sys.argv[1]
if not os.path.isdir(out): os.makedirs(out)
shutil.copytree(src,out,dirs_exist_ok=True)
s=open(src+'/index.html').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
t=re.search(r'<title>.*?</title>',s).group(0)
r(t,'<title>Sky Archer with swords and a dragon</title>\n<meta name="claude:search" content="A test copy of the arcade game Sky Archer that mixes archery levels with sword fights and dragon flights. Players pull a bow on floating islands, steer a hero who fights with sword and bow, and fly a dragon that hatches from an egg, eats its enemies and grows. Cartoon look, made for a phone held sideways. Includes a level plan and before and after pictures.">')
css='''<style>
#abB{pointer-events:auto;justify-self:start}
#about{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:max(10px,env(safe-area-inset-top,0px)) 12px;background:rgba(6,4,30,.84)}
#about[hidden]{display:none}#about .card{max-width:900px}
#about h3{font:400 20px/1.2 var(--t);color:var(--gold);margin:18px 0 8px}#about p{font-size:15px;margin:0 0 10px}
.ba{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ba figure{margin:0}.ba img{display:block;width:100%;border-radius:12px;border:2px solid rgba(255,226,160,.6)}.ba figcaption{font-size:13px;color:var(--mut);margin-top:4px}
.five{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:6px;margin:0 0 10px}.five div{display:grid;justify-items:center;gap:2px;text-align:center;padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.08);font:400 13px/1.2 var(--t)}.five .f{background:rgba(226,72,61,.34)}.five .b{background:rgba(255,207,74,.24)}.five .d{background:rgba(80,200,110,.32)}
.lst{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:6px 18px;font-size:14.5px;color:#dfe5ff;margin:0 0 6px;padding:0;list-style:none}.lst b{color:var(--gold);font-family:var(--t);font-weight:400}
@media(max-width:700px){.five{grid-template-columns:repeat(5,minmax(0,1fr))}}
.jmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px 10px}.jmp .btn{min-height:46px;font-size:15px}
</style>
</head>'''
r('</head>',css)
r('<div class="tl"><div class="pill coins"><i class="coin"></i><span id="tC">0</span></div><button class="shr" id="shareB">Share</button></div>','<div class="tl"><div class="pill coins"><i class="coin"></i><span id="tC">0</span></div><button class="shr" id="abB">What\'s new</button><button class="shr" id="shareB" style="display:none">Share</button></div>')
about='''<div id="about" hidden><div class="card wide">
 <div class="hd"><div><h2>Bow, sword and dragon</h2><div class="mut">Test copy. It keeps its own progress and touches nothing in the store app.</div></div><button class="x" id="abX" aria-label="Close"></button></div>
 <div class="bdy">
  <h3>Try a level</h3><p>Each one starts with coins, upgrades and a sword that fit that level.</p>
  <div class="jmp" id="jmp"></div>
  <h3>How the levels take turns</h3>
  <div class="five">CELLS</div>
  <p>Levels 1 and 2 are archery, so new players learn the bow first. The first sword fight is level 3. Behind the boss of level 10 waits an egg, and level 11 is the first dragon flight. From there on, most sets of ten levels look like the row above. Archery stays the most frequent. The Wall (61 to 80) stays as it was.</p>
  <ul class="lst"><li><b>1 to 10:</b> Greenwood, the Bandit King, the egg</li><li><b>11 to 20:</b> past Old Fang to Autumn Pass, the Iron Shogun</li><li><b>21 to 30:</b> past the Ice Dragon to Frostfang, the Frost Giant</li><li><b>31 to 40:</b> past the Night Reaper to Witchmoor, the Night Wizard</li><li><b>41 to 50:</b> past the Ember Dragon to Emberfall, the Magma Titan</li><li><b>51 to 60:</b> past the Golden Dragon to the Golden Citadel, the Dragon King</li></ul>
  <h3>Before and after</h3>
  <div class="ba">PICS</div>
  <h3>One archer, one purse</h3>
  <p>The same coins pay for everything. Bow, armor, pets and looks count in archery and in the sword fights. Fights give swords: merge two that are the same into a stronger one. The dragon grows one level with each flight, and coins feed him too, in the shop under Pets. From level 6 of his the archer rides on his back.</p>
 </div></div></div>
<div id="toast" hidden></div>'''
pics=[('b1','Before: level 3, archers again'),('a1','After: level 3, the first sword fight'),('a2','Level 11: the egg hatches'),('a3','Level 31: his archer rides him now'),('a7','Dragon fury'),('a8','Past the Golden Dragon, level 51'),('a5','Level 9: the Bandit King'),('a6','Level 29: the Frost Giant'),('b2','Before: the title'),('a4','After: the title shows the next five levels')]
cells=[('d','dragon',11,'Dragon'),('','target',12,'Bow'),('f','duel',13,'Sword'),('f','duel',14,'Sword'),('b','crown',15,'Bow boss'),('','target',16,'Bow'),('','target',17,'Bow'),('f','duel',18,'Sword'),('b','crown',19,'Sword boss'),('b','crown',20,'Bow boss')]
about=about.replace('CELLS',''.join('<div class="%s"><i data-pic="%s" data-px="34"></i><span>%d</span>%s</div>'%c for c in cells))
about=about.replace('PICS',''.join('<figure><img loading="lazy" src="pics/%s.jpg" alt="%s"><figcaption>%s</figcaption></figure>'%(k,c,c) for k,c in pics))
for k,n in (('GFXb','target'),('GFXs','duel'),('GFXc','crown')): about=about.replace(k,'<i data-pic="%s" data-px="34"></i>'%n)
r('<div id="toast" hidden></div>',about)
r("\nstart();\n}","""
start();
/* test copy only: the card, and the level jumps */
{const ab=$('about'),J=[[0,'New game'],[3,'First sword fight'],[11,'The egg, first flight'],[21,'Dragon flight'],[31,'Riding the dragon'],[51,'Golden Dragon'],[9,'Bandit King'],[19,'Iron Shogun'],[29,'Frost Giant'],[39,'Night Wizard'],[49,'Magma Titan'],[59,'Dragon King'],[10,'Archer boss']];
$('abB').onclick=()=>{ab.hidden=false};$('abX').onclick=()=>{ab.hidden=true};
$('jmp').innerHTML=J.map(([l,n])=>'<button class="btn'+(l?' alt':'')+'" data-l="'+l+'">'+(l?l+': ':'')+n+'</button>').join('');
$('jmp').onclick=e=>{const b=e.target.closest('button');if(!b)return;const L=+b.dataset.l;save=JSON.parse(JSON.stringify(DEF));
 if(L){const u=save.up,q=(d,m)=>Math.min(m,Math.floor(L/d));save.level=save.best=L;save.seen={start:1,tut:1,merge:L>3?1:0};save.coins=L<4?120:L*120;u.dmg=q(3,12);u.rate=q(4,10);u.pow=q(5,10);u.sight=q(6,8);u.armor=q(4,10);u.multi=q(20,4);u.crit=q(8,10);u.regen=q(15,5);
  save.bow=Math.min(11,Math.floor(L/5));save.bows=Array.from({length:save.bow+1},(_,i)=>i);save.pets=['falcon','fox','owl'].slice(0,q(9,3));save.party=[...save.pets];save.bt=SF.fix(undefined,L);save.dr=DF.fix(L>11?{lv:{21:3,31:6,51:12}[L]||Math.max(1,q(8,12)),won:Math.max(0,q(10,5)-1),tut:1,hatched:1}:null);if(L>3)save.bt.tut=1;
  if(L>15){save.bt.slots=q(14,4)+1;Object.assign(save.bt.lv,{ar:1,kn:1});save.bt.team=L>25?{sq:1,ar:1,kn:1}:{sq:1,ar:1}}}
 fillQuests();store();PS=pst();ab.hidden=true;state='menu';scene();refreshStart();A();if(L)go();else show('ovStart')}}
}""")
open(out+'/index.html','w').write(s)
# the pictures
if len(sys.argv)<3: sys.exit()
from PIL import Image
P=out+'/pics'
if not os.path.isdir(P): os.makedirs(P)
d=sys.argv[2]
for k,f in dict(b1='2-level3-before',a1='2-first-2-after',a2='9-hatch-2-after',a3='10-31-choose-after',a7='fury',a8='10-51-boss-after',a5='5-boss-king-after',a6='5-boss-frost-after',b2='1-title-before',a4='9-title-11-after').items():
    i=Image.open(f'{d}/{f}.jpg').convert('RGB');i.thumbnail((1000,1000));i.save(f'{P}/{k}.jpg',quality=84)
print(sum(len(f) for _,_,f in os.walk(out)),'files',round(sum(os.path.getsize(os.path.join(a,x)) for a,_,f in os.walk(out) for x in f)/1e6,1),'MB')
