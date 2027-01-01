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
r(t,'<title>Sky Archer, a home for every game</title>\n<meta name="claude:search" content="A test copy of the arcade game Sky Archer as a home for several games. Each floating island is a game: Archer with the bow, Warrior with sword battles, Dragon with flights on a dragon that hatches from an egg and grows. A Grand Quest goes through all of them. One hero and one purse. Cartoon look, made for a phone held sideways. Includes a list of what is in, level jumps, and before and after pictures.">')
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
 <div class="hd"><div><h2>Pick a game, or play the quest</h2><div class="mut">Test copy. It keeps its own progress and touches nothing in the store app.</div></div><button class="x" id="abX" aria-label="Close"></button></div>
 <div class="bdy">
  <h3>Try any moment</h3><p>Each one starts with coins, upgrades, a sword and a dragon that fit.</p>
  <div class="jmp" id="jmp"></div>
  <h3>The islands</h3>
  <ul class="lst"><li><b>Archer:</b> the game people know, bow only, all its worlds. Today\'s players go on at their own level.</li><li><b>Warrior:</b> Bladeborn. Steer, dash, spin. Five battles in each of six lands, the fifth is a boss. It never ends.</li><li><b>Dragon:</b> Hatchfire. Hatch an egg, eat, grow, fly. One boss per flight. It never ends.</li><li><b>Champions:</b> Knockfall\'s island duels. The island is there, the game is not in yet.</li></ul>
  <h3>The Grand Quest</h3>
  <p>Sixty levels in six lands, with a story before each land. Each land has ten levels like these, and the dragon flies to the next one.</p>
  <div class="five">CELLS</div>
  <h3>What connects them</h3>
  <p>One hero with one look, and one purse. Coins from any game pay for everything. The sword, the squad and the dragon are the same on their island and in the quest. The first win of the day on each island pays a little extra.</p>
  <h3>Before and after</h3>
  <div class="ba">PICS</div>
 </div></div></div>
<div id="toast" hidden></div>'''
pics=[('b2','Before: the home screen'),('a4','After: one island for each game'),('a1','Warrior: the first battle'),('a5','Warrior: the Bandit King'),('a2','Dragon: the egg hatches'),('a3','Dragon: later his archer rides him'),('a8','Dragon: the Golden Dragon'),('a6','Warrior: the Frost Giant'),('a9','Grand Quest: a new land starts with its story'),('a7','Grand Quest: the last boss of Frostfang')]
cells=[('','target',1,'Bow'),('','target',2,'Bow'),('f','duel',3,'Sword'),('f','duel',4,'Sword'),('b','crown',5,'Bow boss'),('','target',6,'Bow'),('','target',7,'Bow'),('f','duel',8,'Sword'),('b','crown',9,'Sword boss'),('b','crown',10,'Last boss')]
about=about.replace('CELLS',''.join('<div class="%s"><i data-pic="%s" data-px="34"></i><span>%d</span>%s</div>'%c for c in cells))
about=about.replace('PICS',''.join('<figure><img loading="lazy" src="pics/%s.jpg" alt="%s"><figcaption>%s</figcaption></figure>'%(k,c,c) for k,c in pics))
for k,n in (('GFXb','target'),('GFXs','duel'),('GFXc','crown')): about=about.replace(k,'<i data-pic="%s" data-px="34"></i>'%n)
r('<div id="toast" hidden></div>',about)
r("\nstart();\n}","""
start();
/* test copy only: the card, and the level jumps */
{const ab=$('about'),J=[['new',0,'New player'],['home',30,'Home, well on the way'],['sword',1,'First battle'],['sword',5,'Bandit King'],['sword',10,'Iron Shogun'],['sword',15,'Frost Giant'],['sword',20,'Night Wizard'],['sword',25,'Magma Titan'],['sword',30,'Dragon King'],['dragon',1,'The egg hatches'],['dragon',3,'Night Reaper'],['dragon',5,'Golden Dragon'],['archer',10,'Archer, level 10'],['quest',1,'Quest: the start'],['quest',11,'Quest: first flight'],['quest',30,'Quest: Frost King'],['quest',60,'Quest: Sky King']];
$('abB').onclick=()=>{ab.hidden=false};$('abX').onclick=()=>{ab.hidden=true};
$('jmp').innerHTML=J.map(([g,l,n],i)=>'<button class="btn'+(i?' alt':'')+'" data-j="'+i+'">'+n+'</button>').join('');
$('jmp').onclick=e=>{const b=e.target.closest('button');if(!b)return;const [g,n]=J[+b.dataset.j],L=g==='sword'?n*2:g==='dragon'?n*5-4:n;save=JSON.parse(JSON.stringify(DEF));
 if(L){const u=save.up,q=(d,m)=>Math.min(m,Math.floor(L/d));save.seen={start:1,tut:1,merge:L>3?1:0};save.level=save.best=g==='archer'||g==='home'?L:Math.max(1,q(3,20));save.coins=L<4?120:L*120;u.dmg=q(3,12);u.rate=q(4,10);u.pow=q(5,10);u.sight=q(6,8);u.armor=q(4,10);u.multi=q(20,4);u.crit=q(8,10);u.regen=q(15,5);
  save.bow=Math.min(11,Math.floor(L/5));save.bows=Array.from({length:save.bow+1},(_,i)=>i);save.pets=['falcon','fox','owl'].slice(0,q(9,3));save.party=[...save.pets];save.game=GAMES[g]?g:'archer';
  const w=g==='sword'?n-1:q(2.5,26),d=g==='dragon'?n-1:g==='home'?2:q(10,5);save.bt=SF.fix({n:w+1,won:w,tut:w?1:0,sw:Array.from({length:7},(_,r)=>r===Math.min(5,Math.floor(w/5))?1:0)});save.dr=DF.fix(d||g!=='dragon'&&L>11?{n:g==='quest'?1:d+1,lv:g==='dragon'&&{3:6,5:12}[n]||Math.max(1,Math.min(14,d*2)),won:d,tut:1,hatched:1}:null);save.gq={l:g==='quest'?n:g==='home'?14:1,ch:g==='quest'?Math.ceil(n/10)-(n%10===1?1:0):g==='home'?2:0};
  if(g==='quest'&&n===1){save.level=save.best=3}if(g==='quest'&&n===11)save.dr=DF.fix(null);
  if(L>9){save.bt.slots=q(14,4)+1;Object.assign(save.bt.lv,{ar:1,kn:1});save.bt.team=L>25?{sq:1,ar:1,kn:1}:{sq:1,ar:1}}}
 fillQuests();store();PS=pst();ab.hidden=true;state='menu';scene();refreshStart();A();tab=GAMES[save.game].tab;if(GAMES[g])begin();else show('ovStart')}}
}""")
open(out+'/index.html','w').write(s)
# the pictures
if len(sys.argv)<3: sys.exit()
from PIL import Image
P=out+'/pics'
if not os.path.isdir(P): os.makedirs(P)
d=sys.argv[2]
for k,f in dict(b2='1-title-before',a4='8-title-wide-after',a1='2-first-2-after',a5='5-boss-king-after',a2='9-hatch-2-after',a3='10-31-choose-after',a8='10-51-boss-after',a6='5-boss-frost-after',a9='9-story-3-after',a7='6-quest-30-after').items():
    i=Image.open(f'{d}/{f}.jpg').convert('RGB');i.thumbnail((1000,1000));i.save(f'{P}/{k}.jpg',quality=84)
print(sum(len(f) for _,_,f in os.walk(out)),'files',round(sum(os.path.getsize(os.path.join(a,x)) for a,_,f in os.walk(out) for x in f)/1e6,1),'MB')
