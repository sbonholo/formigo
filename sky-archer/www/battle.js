/* Warrior: sword fights on solid ground, a game of its own on the home screen and a part of the Grand Quest. They come from Pedro's game
   Bladeborn, which grew out of Sky Archer: same hero, same drawing kit (gfx.js), same enemies, plus a sword up close, three big moves and a squad.
   The hero fights on his own. The player steers him (drag anywhere) and picks the moment for Dash, Spin and Rain.

     const B=Battle(env)         env is what the main game shares: see "env" at the bottom of this comment
     B.nth(n)                    battle n of the Warrior game: five in each land, the fifth is its boss, and after six lands they come again, harder
     B.at(L), B.info(L)          is level L of the Grand Quest a sword fight, and which one
     B.start(q)                  builds the fight that nth or info gave       B.update(dt), B.draw(c)
     B.down/move/up(e)           a finger on the canvas         B.dash() B.spin() B.rain()
     B.fix(raw, level)           a clean copy of the saved part (save.bt), also for saves from before the sword fights

   env: save() PS() view()->{w,h,dpr,sl,st} bow() pets() drawPet() A() (audio) font touch() on() hud(), toughness(T) and pay(T) of an
   archery level, label(q), and what happens: coin(n) kill(enemy) won({clean}) lost() over(won) slow()
   Everything that draws uses the game's own pictures; the only new ones are art/props.webp (trees, grass, a castle) and art/swords.webp. */
const Battle=env=>{
'use strict';
const TAU=Math.PI*2,K=.72 /* how flat the ground looks: 1 would be seen from straight above */,
 clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],hyp=Math.hypot,
 hash=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=((h^(h>>>13))*1274126177)|0;return((h^(h>>>16))>>>0)/4294967296};

/* ---------- swords: two of the same kind merge into the next one ---------- */
const RANK=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Divine'],RCOL=['#c9d1e6','#6ee07a','#58b4ff','#c58aff','#ffc43a','#ff5a6e','#7ffcff'],
 SWORD=['Iron Sword','Jade Edge','Frostbrand','Voidfang','Sunblade','Dragonheart','Starbreaker'],
 SWORDD=['A trusty blade.','Sharper and stronger.','Wider slashes.','The third swing throws a sword wave.','A bigger sword wave.','The third swing calls lightning.','Lightning hits twice as many enemies.'],
 POWER=1.28; /* each rank hits this much harder */
const swordMul=r=>Math.pow(POWER,r),best=()=>{const s=env.save().bt.sw;for(let r=6;r>0;r--)if(s[r])return r;return 0};

/* ---------- the six lands ---------- */
const LANDS=[
 {k:'greenwood',n:'Greenwood',sky:'day',tint:'#ffffff',g:['#a5dc64','#4c9a38'],hz:'#d8f0ff',hill:['#9fd0e0','#79b88a'],tuft:0,tree:'tree0',c:['#ffffff','#a9c4e6'],fc:'#ff6a4a',boss:'king',
  e:[['bandit','bandit',5,0],['wolf','shadowwolf',3,1],['archer','bandit',2.5,2],['brute','giant',1.2,3]]},
 {k:'autumn',n:'Autumn Pass',sky:'sunset',tint:'#ffe9de',g:['#e2b45c','#a9682c'],hz:'#ffd9c4',hill:['#c98aa8','#b8705a'],tuft:1,tree:'tree1',c:['#ffe3d2','#b879b4'],fc:'#ff6a4a',boss:'shogun',
  e:[['bandit','bandit',4,0],['archer','warrior',3,0],['shield','warrior',3,1],['ninja','master',2,2],['brute','giant',1.6,3]]},
 {k:'frost',n:'Frostfang',sky:'ice',tint:'#deeeff',g:['#eef8ff','#9cc6e8'],hz:'#cfeeff',hill:['#4f8fb4','#7fb4d6'],tuft:2,tree:'pine',c:['#d8f2ff','#4a86ad'],fc:'#7fdcff',boss:'frost',
  e:[['bandit','ice',4,0],['wolf','icewolf',3,0],['archer','ice',3,0],['golem','crystal',1.6,1],['shield','warrior',2,2]]},
 {k:'witch',n:'Witchmoor',sky:'magic',tint:'#e6d6ff',g:['#8a66c8','#40286e'],hz:'#d2b0ff',hill:['#6a3fb0','#55329a'],tuft:3,tree:'tree3',c:['#ecd0ff','#7a48b8'],fc:'#c07aff',boss:'wizard',
  e:[['ghost','shade',4,0],['wolf','voidwolf',3,0],['mage','n',2,1],['ninja','master',2.5,1],['golem','ancient',1.5,2]]},
 {k:'ember',n:'Emberfall',sky:'volcano',tint:'#ffdcc6',g:['#6a4238','#2a1618'],hz:'#ff8a4a',hill:['#5a1a10','#3a1410'],tuft:4,tree:null,c:['#a03c1c','#3a120c'],fc:'#ff7a2a',boss:'magma',
  e:[['bandit','fire',4,0],['archer','fire',3,0],['brute','giant',2.5,0],['golem','lavagolem',2,1],['mage','n',2,2]]},
 {k:'citadel',n:'Golden Citadel',sky:'castle',tint:'#ffffff',g:['#efe2a4','#b89c58'],hz:'#fff6dc',hill:['#b9a8dc','#d8c890'],tuft:5,tree:'tree5',c:['#fffaf0','#c3b0dc'],fc:'#ffd45a',boss:'dragon',
  e:[['shield','gold',4,0],['archer','sky',3,0],['ninja','master',2.5,0],['brute','boss',2.5,1],['mage','n',2,1],['golem','titan',1.5,2]]}];
/* enemies. hp and d are shares of a plain fight: 9 is one plain sword hit, 120 is the hero's health (see start) */
const FOE={
 bandit:{ai:'melee',hp:34,d:7,sp:66,cost:1,coin:1},archer:{ai:'bow',hp:26,d:7,sp:56,cost:1.5,coin:1,wind:.8,cd:2.3},shield:{ai:'melee',hp:62,d:9,sp:52,cost:2.4,coin:2,shield:1},
 brute:{ai:'melee',hp:150,d:18,sp:44,cost:4.5,coin:4,s:.95,big:1,wind:.75,cd:2.2,reach:46,armor:1,r:17},ninja:{ai:'melee',hp:44,d:11,sp:120,cost:2.6,coin:2,wind:.24,cd:1.2,hop:1},
 wolf:{ai:'pet',hp:22,d:6,sp:128,cost:1,coin:1,s:1.1,ht:34,cd:1.5},ghost:{ai:'pet',hp:30,d:8,sp:72,cost:1.6,coin:1,s:1.1,tk:'ghost',fly:1,ht:44},
 golem:{ai:'golem',hp:170,d:15,sp:30,cost:4.5,coin:4,s:1.4,armor:1,r:20,ht:72},mage:{ai:'mage',hp:46,d:11,sp:46,cost:3,coin:3,s:.66,ht:76}},
 BOSS={
 king:{n:'The Bandit King',kind:'human',look:'boss',s:1.12,hp:520,d:11,p:['slam','summon','charge'],ht:110},
 shogun:{n:'The Iron Shogun',kind:'human',look:'master',s:1.1,hp:680,d:9,sp:80,p:['charge','fan','slam','charge'],ht:108},
 frost:{n:'The Frost Giant',kind:'mon',ice:1,s:.78,hp:900,d:9,sp:42,r:30,p:['rocks','slam','breath'],ht:128},
 wizard:{n:'The Night Wizard',kind:'wiz',s:.92,hp:820,d:8,sp:60,p:['blink','ring','summon','rocks'],ht:104},
 magma:{n:'The Magma Titan',kind:'mon',s:.88,hp:1150,d:9,sp:44,r:32,p:['rocks','breath','slam','summon'],ht:144},
 dragon:{n:'The Dragon King',kind:'dragon',s:.95,hp:1300,d:9,sp:70,r:34,p:['fly','fan','slam','summon'],ht:92}};
/* the squad: helpers who fight beside the hero */
const ALLY={
 sq:{n:'Swordsman',d:'Fights beside you.',ic:'guard',ai:'melee',look:'p2',hp:85,dm:7,cost:0},
 ar:{n:'Archer',d:'Shoots from far away.',ic:'ranger',ai:'bow',look:'p2',hp:55,dm:7,cost:400,wind:.6,cd:1.5},
 kn:{n:'Knight',d:'Tough. Enemies attack him first.',ic:'knight',ai:'melee',look:'knight',hp:190,dm:8,cost:1500,shield:1,taunt:1},
 bz:{n:'Berserker',d:'Huge swings that send enemies flying.',ic:'viking',ai:'melee',look:'viking',hp:120,dm:16,cost:4000,big:1,wind:.4,cd:1.5,reach:42},
 li:{n:'War Lion',d:'Fast. Leaps onto enemies.',ic:'lion',ai:'pet',pet:'lion',hp:130,dm:12,sp:190,cost:9000,s:1.15,ht:38,cd:1.1},
 nj:{n:'Shadow',d:'Hunts archers and wizards.',ic:'ninja',ai:'melee',look:'ninja',hp:85,dm:14,sp:200,cost:16000,hop:1,pri:1,wind:.15,cd:.8},
 mg:{n:'Battle Mage',d:'Calls lightning on groups.',ic:'ally',ai:'mage',wiz:'a',hp:75,dm:18,cost:28000,s:.66,ht:76}},
 SLOTC=[0,0,1000,5000,15000,40000],LVMAX=10;
const allyPow=k=>1+.22*((env.save().bt.lv[k]||1)-1),allyCost=k=>{const l=env.save().bt.lv[k]||0;return l?Math.round((250+ALLY[k].cost*.35)*Math.pow(1.55,l-1)):ALLY[k].cost};

/* ---------- which fight. land 0 to 5, step 0 to 4 in that land (4 is the boss), lap how often the six lands are done, T the archery level it is as tough and pays as much as ---------- */
const mk=(land,step,lap,o)=>Object.assign({land,step,lap,W:LANDS[land],boss:step===4,name:LANDS[land].n,who:step===4?BOSS[LANDS[land].boss].n:''},o);
const nth=n=>{const j=n-1;return mk(Math.floor(j/5)%6,j%5,Math.floor(j/30),{n,waves:n<3?2:3,T:3+j*2})};
/* the Grand Quest: of every five levels the third and the fourth, and the ninth of each ten is the boss of that land */
const at=L=>L>0&&(L%5===3||L%5===4);
const info=L=>mk(Math.floor((L-1)/10)%6,L%10===9?4:Math.max(0,[3,4,8].indexOf(L%10)),Math.floor((L-1)/60),{L,waves:L%10===9&&L>10?3:2,T:L});

/* ---------- the saved part: save.bt ---------- */
const num=(v,d,a,b)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):d};
function fix(raw,level){const b=raw&&typeof raw==='object'?raw:{},o={n:Math.floor(num(b.n,1,1,1e6)),sw:Array(7).fill(0),lv:{},team:{},slots:0,ad:1,bosses:[],won:0,tut:0};
 for(let r=0;r<7;r++)o.sw[r]=Math.floor(num((b.sw||[])[r],0,0,999));
 for(const k in ALLY){const l=Math.floor(num((b.lv||{})[k],0,0,LVMAX));if(l)o.lv[k]=l}
 if(!o.lv.sq)o.lv.sq=1;
 o.slots=Math.floor(num(b.slots,1,1,5));let n=0;for(const k in ALLY){const t=Math.floor(num((b.team||{})[k],0,0,5));if(t&&o.lv[k]&&n<o.slots){o.team[k]=Math.min(t,o.slots-n);n+=o.team[k]}}
 if(!raw)o.team={sq:1};
 o.ad=num(b.ad,1,.6,3);o.won=Math.floor(num(b.won,0,0,1e6));o.tut=b.tut?1:0;o.bosses=Array.isArray(b.bosses)?LANDS.map(q=>q.boss).filter(k=>b.bosses.includes(k)):[];
 /* a save from before the sword fights: everybody starts with the plain sword, somebody who knows the sky well with the next one */
 if(!o.sw.some(v=>v))o.sw[level>20?1:0]=1;
 return o}
const dropRank=i=>Math.min(3,Math.floor(i/8));
const canMerge=()=>env.save().bt.sw.some((n,r)=>r<6&&n>1);

/* ---------- sound: Pedro's sounds, played through the game's own audio ---------- */
let bus=null,nz=null;const last={};
function snd(k,p){const a=env.A();if(!a||a.state!=='running')return;const t=a.currentTime;if(last[k]&&t-last[k]<({hit:.05,kill:.045,zap:.09,slash:.07,arrow:.06,thud:.05,clang:.08,coin:.05}[k]||.03))return;last[k]=t;p=p||0;
 if(!bus||bus.context!==a){bus=a.createGain();bus.gain.value=.5;bus.connect(a.destination);nz=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=nz.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const O=(f,d,ty,v,f2,w)=>{const o=a.createOscillator(),g=a.createGain(),s=t+(w||0);o.type=ty;o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(1e-4,s);g.gain.linearRampToValueAtTime(v,s+.005);g.gain.exponentialRampToValueAtTime(8e-4,s+d);o.connect(g).connect(bus);o.start(s);o.stop(s+d+.02)},
  N=(d,v,f,q,f2,w)=>{const s=a.createBufferSource(),b=a.createBiquadFilter(),g=a.createGain(),z=t+(w||0);s.buffer=nz;s.loop=true;b.type='bandpass';b.frequency.setValueAtTime(f,z);if(f2)b.frequency.exponentialRampToValueAtTime(f2,z+d);b.Q.value=q;g.gain.setValueAtTime(v,z);g.gain.exponentialRampToValueAtTime(8e-4,z+d);s.connect(b).connect(g).connect(bus);s.start(z,Math.random()*.9);s.stop(z+d+.02)},
  m=n=>440*Math.pow(2,(n-69)/12),run=(l,b,d,ty,v,gap)=>l.forEach((n,i)=>O(m(b+n),d,ty,v,0,i*gap));
 switch(k){
  case'hit':O(320,.06,'square',.05,160);break;case'kill':O(300+p*22,.13,'triangle',.2,90);N(.12,.16,1400,.8,400);break;
  case'coin':O(988,.07,'square',.05);O(1319,.18,'square',.05,0,.06);break;case'swoop':N(.32,.5,500,1.2,2600);O(180,.3,'sine',.2,520);break;
  case'hurt':O(210,.25,'sawtooth',.2,70);N(.18,.3,600,.8,200);break;case'level':run([0,4,7,12],72,.3,'triangle',.18,.07);break;
  case'roar':O(95,.9,'sawtooth',.34,50);O(143,.8,'sawtooth',.2,66);N(.9,.5,700,.6,220);break;case'zap':N(.12,.35,3800,2,1200);O(1500,.1,'sawtooth',.06,200);break;
  case'nova':O(900,.4,'sine',.14,2200);N(.4,.2,5200,1,2600);break;case'boom':O(120,.45,'sine',.5,36);N(.4,.5,700,.6,90);break;
  case'warn':O(330,.16,'square',.09);O(330,.16,'square',.09,0,.24);break;case'heart':run([0,5,9,12],67,.22,'square',.06,.06);break;
  case'win':run([0,4,7,12,7,12,16],64,.4,'triangle',.2,.12);break;case'lose':run([7,3,0,-5],60,.5,'triangle',.18,.2);break;
  case'slash':N(.13,.34,2600,1.1,700);break;case'slash3':N(.22,.45,2200,.9,420);O(150,.2,'sine',.25,60,.08);break;
  case'clang':O(1850,.12,'square',.09,1500);O(2780,.16,'square',.06);N(.05,.3,5200,2);break;case'arrow':N(.1,.2,1500,1.4,500);O(520,.09,'triangle',.12,240);break;
  case'thud':O(130,.11,'sine',.32,55);N(.05,.2,900,1,300);break;case'spin':N(.5,.32,600,1.2,3000);break;
  case'merge':run([0,4,7,12,16],62+p*2,.28,'triangle',.2,.06);N(.3,.18,5200,1,2200,.1);break;
  case'horn':O(196,.5,'sawtooth',.14);O(294,.6,'sawtooth',.12,0,.22);O(147,.6,'sawtooth',.09,0,.22);break;case'dash':O(700,.1,'sine',.08,900);break;
  case'chomp':O(170+p*14,.09,'square',.17,70);N(.07,.4,2200,1.5,700,.02);O(520+p*40,.12,'triangle',.16,880+p*40,.05);break;case'shot':N(.16,.13,900,1,300);O(240,.1,'sine',.08,120);break;
  case'gem':O(m(76+[0,2,4,7,9,12,14,16][p%8]),.12,'sine',.1);break;case'grow':O(70,1.1,'sawtooth',.34,170);O(105,1.1,'sawtooth',.25,240);N(1.1,.5,400,.7,1500);run([0,4,7,12,16],60,.7,'triangle',.16,.09)}}

/* ---------- the view: x runs along the land, z is how far down the screen, h is height above the ground ---------- */
let cw=800,ch=390,dpr=1,Z=1,VW=520,VH=296,ZD=260,G0=0,T=0;
const cam={x:0,sh:0},Y=(z,h)=>G0+z*K-(h||0);
function fit(){const v=env.view();cw=v.w;ch=v.h;dpr=v.dpr;const tall=ch>cw*1.05;Z=tall?cw/356:Math.min(ch/296,cw/520);VW=cw/Z;VH=ch/Z;const low=tall?VH*.17:8;ZD=clamp((VH*.58-low)/K,150,400);G0=VH/2-low-ZD*K}
const seen=e=>Math.abs(e.x-cam.x)<VW/2+6,inX=x=>clamp(x,i.lock-VW/2+72,i.lock+VW/2-72),far=e=>Math.abs(e.x-cam.x)>VW/2+40;

/* ---------- the fight ---------- */
let i=null,P=null,slowT=0,slowK=1,stop=0,fine=1,slowN=0,seenAt=0;
const SP={get sword(){return i.S*swordMul(P?P.sr:0)},get bow(){return i.S*.67*(1+.06*(P?P.sr:0))}};
function body(team,type,o){const e=Object.assign({team,type,x:0,z:0,h:0,vh:0,kx:0,kz:0,face:team?-1:1,hp:10,d:1,sp:60,r:13,s:.6,T:R(0,9),cd:R(.4,1.3),cdT:1.5,wind:.42,reach:30,st:'',t:0,fl:0,stun:0,ht:58,zo:R(-9,9),
  a:{x:0,y:0,face:1,ang:0,big:.6,draw:0,nock:1,rec:0,flinch:0,jy:0,off:R(0,9),rot:0,spin:0,walkT:0,swing:0,dead:false,deadT:0}},o);
 e.max=e.hp;e.a.big=e.s;if(e.look){e.ht=84*e.s;e.o=Object.assign({look:e.look,sword:e.ai!=='bow',shield:!!e.shield,sw:e.bigs?'sword2':null,bow:1,fl:team?'#ff9a8a':'#8fd0ff',wind:20},e.o)}return e}
function hero(){const sr=best(),b=env.bow();return body(0,'hero',{ai:'hero',look:env.save().skin||'ranger',s:.84,hp:i.H,x:90,z:ZD/2,r:14,sr,atk:null,ci:0,ct:0,bowT:0,dashT:0,dcd:0,spinT:0,scd:0,rainT:0,rcd:0,inv:1,slashT:0,trail:[],hurt:0,
  o:{player:true,ar:env.save().up.armor,sw:'sw'+sr,sglow:sr?RCOL[sr]:null,trail:sr?GFX.rgb(RCOL[sr]):null,bow:env.save().bow,glow:b.glow||null,fl:b.fl}})}
function helper(k,slot){const q=ALLY[k],p=allyPow(k),e=body(0,k,{ai:q.ai,look:q.look,pet:q.pet,wiz:q.wiz,s:q.s||.68,hp:q.hp*p*i.H/120,d:q.dm*p*i.S/9,sp:q.sp||135,shield:q.shield,bigs:q.big,taunt:q.taunt,hop:q.hop,pri:q.pri,reach:q.reach||30,wind:q.wind||.25,cdT:q.cd||1.05,slot,ally:1});if(q.ht)e.ht=q.ht;return e}
function foe(k,look,x,z){const q=FOE[k],e=body(1,k,{ai:q.ai,hp:q.hp*i.hm,d:q.d*i.dm,sp:q.sp*R(.9,1.1),s:q.s||.68,r:q.r||14,reach:q.reach||32,wind:q.wind||.42,cdT:q.cd||1.5,armor:q.armor,shield:q.shield,bigs:q.big,hop:q.hop,fly:q.fly,tk:q.tk,coin:q.coin,x,z,
  look:q.ai==='melee'||q.ai==='bow'?look:null,pet:q.ai==='pet'||q.ai==='golem'?look:null,wiz:q.ai==='mage'?look:null});if(q.ht)e.ht=q.ht;if(e.fly)e.h=18;i.ents.push(e);return e}
/* i.i is how many fights this hero has won, in either game: what he finds and how strong they are follow it */
function start(q,opt){const S=env.save(),PS=env.PS(),bt=S.bt;fit();slowT=stop=0;slowK=1;stick=null;keys={};
 i={q,i:bt.won,W:q.W,ents:[],A:[],E:[],sh:[],zones:[],fx:[],num:[],arcs:[],drops:[],dying:[],dec:[],kills:0,coins:0,wi:-1,phase:'walk',lock:0,wq:[],wt:0,t:0,boss:null,waves:q.waves,minX:0,maxX:0,time:0,banT:0,hint:'',
  S:PS.dmg*.4,H:PS.hp,end:0,tut:!bt.tut||(opt&&opt.hints)};
 i.cent=[440,980,1520].slice(0,i.waves);
 /* how tough: the archers of this level set the base, this player's own strength sets the scale, and the fights learn from wins and losses */
 {const hits=clamp(env.toughness(q.T)/(PS.dmg*3.2),.85,1.5),f=Math.min(i.i,60),hard=S.hard?1.5:1;i.hm=i.S/9*hits*(1+.05*f)*bt.ad*hard;i.dm=PS.hp/120*(1+.022*f)*Math.sqrt(bt.ad)*(S.hard?1.35:1);
  if(i.i===0){i.hm*=.7;i.dm*=.6}else if(!q.boss&&i.i>3)i.dm*=1.3;else if(q.boss&&i.i>3)i.hm*=.9
  i.pay=env.pay(q.T)*(q.boss?1.7:1);i.unit=i.pay*.5/(i.waves*(7+q.land*1.5))}
 i.maxX=i.cent[0]+VW/2+60;P=hero();i.ents.push(P);i.squad=[];let n=0;
 for(const k in bt.team)for(let j=0;j<bt.team[k];j++){const e=helper(k,n++);e.x=P.x-40-(n>>1)*30;e.z=clamp(P.z+(n%2?1:-1)*(30+(n>>1)*10),10,ZD-10);i.squad.push(e);i.ents.push(e)}
 i.pets=env.pets().map((p,j)=>Object.assign(p,{px:P.x-20-j*26,pz:P.z+(j%2?34:-30),cd:1.5+j,hop:0}));
 cam.x=VW/2;cam.sh=0;cam.was=P.x;say((q.boss?'Boss fight: ':'Sword fight: ')+q.name,env.label(q));return i}
/* sheets this fight shows */
function art(q){const s=new Set(['hero','icons','foes','foes2','pets3','swords','props','wall','wz','puff1_a','puff1_l','puff2_a','puff2_l']),l=(k)=>{const f=GFX.F['pet_'+k+'_0'];if(f)s.add(f[0])};
 for(const e of q.W.e)if(FOE[e[0]].ai==='pet'||FOE[e[0]].ai==='golem')l(e[1]);if(q.boss&&q.W.boss==='frost')s.add('mo_frost');if(q.boss&&q.W.boss==='magma')s.add('mo_magma');if(q.boss&&q.W.boss==='dragon')s.add('dr_red');return[...s]}
function say(a,b){i.ban=a;i.ban2=b||'';i.banT=2.3;i.banHot=!!i.boss||/boss/i.test(a+b)}

/* waves */
function wave(w){const last=w===i.waves-1,boss=last&&i.q.boss;i.wi=w;i.phase='fight';i.lock=i.cent[w];i.minX=i.lock-VW/2-60;i.maxX=i.lock+VW/2+115;i.wq=[];i.wt=0;
 let r=5.5+i.q.land*1.5+i.q.step+(w+3-i.waves)*1.6,t=.3,n=0;if(i.i===0)r=4+w*2;else r+=Math.min(4,i.q.lap*1.5);if(boss){r*=.4;i.wq.push({t:1.4,boss:1})}
 const pool=i.W.e.filter(e=>e[3]<=i.q.step||i.q.lap>0);
 while(r>.4&&n<20){const fit=pool.filter(e=>FOE[e[0]].cost<=r+.6);if(!fit.length)break;let u=fit.reduce((a,e)=>a+e[2],0)*Math.random(),e=fit[0];for(const q of fit)if((u-=q[2])<=0){e=q;break}r-=FOE[e[0]].cost;i.wq.push({t,e});t+=n<4?.35:.9;n++}
 i.wq.sort((a,b)=>a.t-b.t);say(boss?i.q.who:last?'Last wave':'Wave '+(w+1),boss?'Boss!':'');snd(boss?'roar':'horn');
 for(const e of i.squad)if(e.dead){Object.assign(e,{dead:false,hp:e.max*.6,h:0,vh:0,air:0,stun:0,kx:0,st:'',tg:null,x:P.x-VW/2-R(20,60),z:R(20,ZD-20)});Object.assign(e.a,{dead:false,rot:0,deadT:0});i.dying=i.dying.filter(q=>q.e!==e);i.ents.push(e)}else e.hp=Math.min(e.max,e.hp+e.max*.25);env.hud()}
function waves(dt){if(i.phase==='walk'){if(P.x>i.cent[i.wi+1]-170)wave(i.wi+1);return}if(i.phase!=='fight')return;i.wt+=dt;
 while(i.wq.length&&i.wq[0].t<=i.wt&&i.E.length<8+i.q.land){const q=i.wq.shift(),x=i.lock+(Math.random()<.72?1:-1)*(VW/2+40+R(0,50));if(q.boss)bossIn();else i.E.push(foe(q.e[0],q.e[1],x,R(16,ZD-16)));env.hud()}
 if(!i.wq.length&&!i.E.length&&!i.ents.some(e=>e.team&&!e.dead)){if(i.wi===i.waves-1)win();else{i.phase='walk';i.maxX=i.cent[i.wi+1]+VW/2+60;P.hp=Math.min(P.max,P.hp+P.max*.18);snd('level');env.hud()}}}
function bossIn(){const B=BOSS[i.W.boss],e=body(1,'boss',{ai:'boss',B,boss:1,hp:B.hp*i.hm,d:B.d*i.dm,sp:B.sp||58,s:B.s,r:B.r||20,reach:50,wind:.5,cdT:1.5,armor:1,bigs:1,x:i.lock+VW/2+90,z:ZD/2,pt:2.4,pi:0,coin:24,fly:B.kind==='dragon',look:B.kind==='human'?B.look:null,o:{sw:'sw5',sglow:'#ff5a3a',trail:'255,120,90'}});
 e.ht=B.ht;i.boss=e;i.ents.push(e);i.E.push(e);shake(8);env.hud()}
const count=()=>i?i.E.filter(e=>!e.dead).length+i.wq.length:0;

/* ---------- puffs, sparks and numbers (cartoon only, as in the rest of the game) ---------- */
const calm=()=>env.save().rm;
function puff(x,y,vx,vy,t,r,c,g){if(i.fx.length<180*fine)i.fx.push({x,y,vx,vy,t,m:t,r,c,g:g||0})}
function burst(x,y,c,n,sp){n=Math.ceil(n*fine*(calm()?.5:1));for(let j=0;j<n;j++){const a=R(0,TAU),v=R(.3,1)*(sp||170);puff(x,y,Math.cos(a)*v,Math.sin(a)*v*.8,R(.18,.4),R(5,10),c,300)}}
function dust(x,z,n){for(let j=0;j<n*fine;j++)puff(x+R(-8,8),Y(z)-2,R(-50,50),R(-40,-8),R(.3,.6),R(8,16),'#e8dcc0',-20)}
function ring(x,z,r,c,w,t){i.arcs.push({k:'ring',x,z,r,c,w:w||6,t:t||.35,m:t||.35})}
function word(x,y,v,c,big){if(i.num.length>30)i.num.shift();i.num.push({x:x+R(-8,8),y,v,c:c||'#fff',t:.7,b:big?1.5:1})}
const shake=v=>{if(!calm())cam.sh=Math.min(12,Math.max(cam.sh,v))};
function zap(x,z,c){const y=Y(z,20),p=[[x+R(-50,50),y-360]];for(let j=1;j<7;j++)p.push([mix(p[0][0],x,j/7)+R(-14,14),mix(p[0][1],y,j/7)]);p.push([x,y]);i.arcs.push({k:'zap',p,c,t:.24,m:.24})}
const slashArc=(e,n,r,c)=>i.arcs.push({k:'sl',e,i:n,r,c,face:e.face,t:.17,m:.17});

/* ---------- hits ---------- */
function hurt(e,d,o){o=o||{};if(e.dead||(e===P&&(P.inv>0||P.dashT>0||P.won)))return 0;
 if(e.shield&&o.arrow&&e.st!=='hit'&&o.vx*e.face<0&&Math.random()<.8){snd('clang');burst(e.x+e.face*10,Y(e.z,34),'#ffffff',5);word(e.x,Y(e.z,e.ht),'Blocked!','#9fd0ff');return-1}
 let crit=0;if(o.src===P&&Math.random()<.06+.05*env.save().up.crit){d*=2;crit=1}if(e.st==='tired')d*=1.5;if(!e.team&&e!==P)d*=.75;if(e===P)d*=1-env.PS().block;
 d*=R(.92,1.08);e.hp-=d;e.fl=.14;
 if(!e.boss){e.kx+=(o.kx||0)*(e.armor?.25:1);if(o.up&&!e.armor&&!e.fly&&e!==P){e.vh=o.up;e.h=Math.max(e.h,.1);e.air=1}
  if(o.sword&&!e.armor&&e!==P){e.stun=Math.max(e.stun,.26);if(e.st==='wind'||e.st==='draw'){e.st='';e.a.swing=0;e.a.draw=0;e.cd=.5}}}
 if(e.team){word(e.x,Y(e.z,e.h+e.ht)-4,Math.max(1,Math.round(d)),crit?'#ffe14a':o.c||'#fff',crit||o.heavy);burst(e.x,Y(e.z,e.h+e.ht*.55),o.c||'#fff3c0',o.heavy?9:4)}
 if(!o.q)snd(o.sword?'thud':'hit');
 if(e===P){P.inv=.55;i.hurtT=T;P.hurt++;shake(6);snd('hurt');word(P.x,Y(P.z,P.ht),'-'+Math.max(1,Math.round(d)),'#ff8577',1)}
 if(e.hp<=0)down(e,o);return 1}
function strike(e,len,wide,d,o){let n=0;o.src=e;for(const q of e.team?i.A:i.E){const dx=(q.x-e.x)*e.face;if(dx>-14&&dx<len+q.r&&Math.abs(q.z-e.z)<wide+q.r*.4&&q.h<64&&hurt(q,d,o)>0)n++}return n}
function down(e,o){e.dead=true;e.a.dead=true;i.dying.push({e,t:0,vx:(o.kx||0)*.8+(e.team?R(40,90):-60)*(o.kx<0?-1:1)*(e.boss?0:1),w:R(4,7)*(Math.random()<.5?-1:1)});if(!e.boss){e.vh=R(150,230);e.h=Math.max(e.h,.1)}
 if(e===P)return lose();if(!e.team)return;i.kills++;snd('kill',i.kills%12);env.kill(e);env.hud();
 const n=Math.min(5,e.coin+1),v=e.coin*i.unit;for(let j=0;j<n;j++)i.drops.push({k:'coin',x:e.x,z:e.z,h:20,vx:R(-80,80),vz:R(-50,50),vh:R(150,260),v:v/n,t:0});
 if(Math.random()<.07&&P.hp<P.max)i.drops.push({k:'heart',x:e.x,z:e.z,h:20,vx:R(-40,40),vz:R(-30,30),vh:200,t:0});
 if(e.boss){i.boss=null;if(!calm()){slowT=1.4;slowK=.25}shake(12);snd('boom');i.wq=[];for(const q of i.E)if(q!==e&&!q.dead){q.hp=0;down(q,{})}
  for(let j=0;j<4;j++){ring(e.x,e.z,90+j*60,i.W.fc,12,.5+j*.12);burst(e.x+R(-30,30),Y(e.z,R(20,90)),pick(['#ffd45a','#ff8a3a','#fff3c0']),14,320)}}}
/* a marked spot on the ground: it fills up, then it lands. Step out of it. */
const zone=o=>i.zones.push(Object.assign({t:0,dl:0,m:.9,r:40,k:'slam',team:1,d:0},o));
function shot(e,tx,tz,d,v,o){const a=Math.atan2(tz-e.z,tx-e.x)+(o.da||0);i.sh.push({team:e.team,own:e,x:e.x+Math.cos(a)*16,z:e.z,h:34*e.s/.6,vx:Math.cos(a)*v,vz:Math.sin(a)*v,d,k:o.k||'arrow',t:o.t||1.3,pierce:o.pierce||0,hit:new Set(),c:o.c||'#ff9a8a'})}
const orb=(e,a,v)=>i.sh.push({team:1,own:e,x:e.x,z:e.z,h:e.B&&e.B.kind!=='human'?50:34,vx:Math.cos(a)*v,vz:Math.sin(a)*v,d:e.d*.8,k:'orb',t:4.5,pierce:0,hit:new Set(),c:i.W.fc});

/* ---------- how everyone else thinks ---------- */
function walk(e,x,z,v,dt){const dx=x-e.x,dz=z-e.z,l=hyp(dx,dz);if(l<4){e.a.walkT=0;e.mv=0;return l}const k=Math.min(1,v*dt/l);e.x+=dx*k;e.z+=dz*k;e.a.walkT+=dt*v/115;e.mv=1;return l}
const halt=e=>{e.a.walkT=0;e.mv=0};
function follow(e,dt){const n=e.slot,f=P.face,x=P.x-f*(44+(n>>1)*32),z=clamp(P.z+(n%2?1:-1)*(30+(n>>1)*12),10,ZD-10),l=hyp(x-e.x,z-e.z);e.a.draw=0;if(l>26){e.face=x>e.x?1:-1;walk(e,x,z,e.sp*(l>160?1.6:1),dt)}else{halt(e);e.face=f}}
function target(e){let b=null,bd=1e9;for(const q of e.team?i.A:i.E){let d=Math.abs(q.x-e.x)+Math.abs(q.z-e.z)*1.5;if(q.taunt)d*=.5;if(e.pri&&(q.ai==='bow'||q.ai==='mage'))d*=.35;if(Math.abs(q.x-cam.x)>VW/2+20)d+=900;if(d<bd){bd=d;b=q}}return b}
const lost=(e,g)=>!g||(!e.team&&far(g)),idle=(e,dt)=>{if(e.team)halt(e);else follow(e,dt)};
const AI={
 melee(e,dt,g){const a=e.a;
  if(e.st==='wind'){e.t-=dt;a.swing=1e-4;a.walkT=0;if(e.t<=0){e.st='hit';e.t=0;e.did=0;if(seen(e))snd('slash')}return}
  if(e.st==='hit'){e.t+=dt;const k=e.t/.2;a.swing=1e-4+.2999*Math.min(1,k);
   if(!e.did&&k>.45){e.did=1;strike(e,e.reach+10,22,e.d,{kx:e.face*(e.bigs?230:60),up:e.bigs?150:0,heavy:e.bigs,sword:!e.team});slashArc(e,0,e.reach+(e.bigs?26:14),e.team?'255,120,100':'150,200,255');if(e.bigs){dust(e.x+e.face*30,e.z,5);if(seen(e))shake(3)}}
   if(k>1.7){e.st='';a.swing=0;e.cd=e.cdT*R(.8,1.25)}return}
  if(e.st==='hop'){e.t-=dt;e.x+=e.hx*430*dt;e.z+=clamp(e.hz-e.z,-1,1)*120*dt;if(Math.random()<.6)puff(e.x,Y(e.z,e.h+30),0,0,.25,16,e.team?'#3a2a50':'#9ad0ff');if(e.t<=0){e.st='wind';e.t=.1}return}
  if(lost(e,g))return idle(e,dt);const dx=g.x-e.x,f=dx>0?1:-1,l=Math.abs(dx);e.face=f;
  if(l<e.reach+g.r+4&&Math.abs(g.z-e.z)<17){halt(e);if(e.cd<=0){e.st='wind';e.t=e.wind}return}
  if(e.hop&&e.cd<=0&&l<210&&l>80){e.st='hop';e.t=(l-40)/430;e.hx=f;e.hz=g.z;e.vh=150;e.h=.1;if(seen(e))snd('dash');return}
  walk(e,g.x-f*(e.reach*.7+g.r),g.z+e.zo,e.sp,dt)},
 bow(e,dt,g){const a=e.a;a.rec=Math.max(0,a.rec-dt);if(lost(e,g)){a.draw=0;e.st='';return idle(e,dt)}const dx=g.x-e.x,dz=g.z-e.z,l=Math.abs(dx);e.face=dx>0?1:-1;a.ang=Math.atan2(dz*K-(g.h-e.h)*.6,dx);
  if(e.st==='draw'){halt(e);e.t-=dt;a.draw=clamp(1-e.t/e.wind,0,1);a.nock=1;if(e.t<=0){e.st='';a.draw=0;a.nock=0;a.rec=.18;e.cd=e.cdT*R(.85,1.2);shot(e,g.x,g.z,e.d,e.team?250:520,{c:e.team?'#ff9a8a':'#8fd0ff',t:e.team?2.4:1.2});if(seen(e))snd('arrow')}return}
  a.nock=e.cd<.6?1:0;const keep=e.team?230:190;
  if(l>keep+70||Math.abs(dz)>70||!seen(e))walk(e,e.team?inX(g.x-e.face*keep):g.x-e.face*keep,clamp(g.z+e.zo*3,10,ZD-10),e.sp,dt);
  else if(l<keep-100&&(!e.team||seen({x:e.x-e.face*60})))walk(e,e.x-e.face*40,e.z,e.sp*.8,dt);else{halt(e);if(e.cd<=0){e.st='draw';e.t=e.wind}}},
 pet(e,dt,g){
  if(e.st==='leap'){e.t-=dt;e.x+=e.lx*dt;e.z+=e.lz*dt;e.mv=1;if(!e.did&&g&&!g.dead&&Math.abs(g.x-e.x)<g.r+e.r+8&&Math.abs(g.z-e.z)<20){e.did=1;hurt(g,e.d,{kx:Math.sign(e.lx)*70,src:e,sword:!e.team})}if(e.t<=0&&e.h<=0){e.st='';e.cd=e.cdT*R(.8,1.3)}return}
  if(lost(e,g)){if(e.team)e.mv=0;else follow(e,dt);return}const dx=g.x-e.x,dz=g.z-e.z,l=hyp(dx,dz)||1;e.face=dx>0?1:-1;
  if(e.fly){const k=Math.sin(e.T*2.4)*.8;walk(e,g.x-dz/l*30*k,g.z+dx/l*30*k,e.sp,dt);if(l<g.r+e.r+6&&e.cd<=0){e.cd=1.1;hurt(g,e.d,{src:e})}return}
  if(l<120&&e.cd<=0&&Math.abs(dz)<46){e.st='leap';e.t=.36;e.did=0;e.lx=dx/l*310;e.lz=dz/l*310;e.vh=150;e.h=.1;if(seen(e))snd('dash')}
  else if(l>70||e.cd<=0)walk(e,g.x-e.face*44,g.z,e.sp,dt);else walk(e,e.x-e.face*30,clamp(e.z+(e.zo>0?24:-24),8,ZD-8),e.sp*.45,dt)},
 golem(e,dt,g){e.mv=0;if(e.cast>0)e.cast-=dt;if(!g)return;const dx=g.x-e.x,l=Math.abs(dx);e.face=dx>0?1:-1;if(l>250||!seen(e)){walk(e,inX(g.x-e.face*200),g.z,e.sp,dt);return}
  if(e.cd<=0){e.cd=e.cdT*2.2;e.cast=.5;if(l<70&&Math.abs(g.z-e.z)<40)zone({x:e.x+e.face*40,z:e.z,r:58,m:.7,d:e.d*1.2,up:150});else zone({x:g.x+R(-20,20),z:g.z+R(-14,14),r:42,m:1,d:e.d,k:'rock',ice:e.pet==='crystal',up:120});snd('warn')}},
 mage(e,dt,g){if(e.cast>0)e.cast-=dt;if(lost(e,g)){if(!e.team)follow(e,dt);return}const dx=g.x-e.x,l=Math.abs(dx),keep=e.team?260:200;e.face=dx>0?1:-1;
  if(l>keep+60||!seen(e))walk(e,e.team?inX(g.x-e.face*keep):g.x-e.face*keep,g.z+e.zo*3,e.sp,dt);else if(l<keep-120&&(!e.team||seen({x:e.x-e.face*60})))walk(e,e.x-e.face*40,e.z,e.sp*.8,dt);
  else{e.a.walkT=0;if(e.cd<=0){e.cd=e.cdT*(e.team?2.2:2.6);e.cast=.6;zone(e.team?{x:g.x,z:g.z,r:46,m:1.05,d:e.d,k:'bolt',c:'192,122,255'}:{x:g.x,z:g.z,r:64,m:.6,d:e.d*1.6,k:'bolt',team:0,c:'120,190,255',src:e});if(seen(e))snd('nova')}}},
 boss(e,dt,g){const B=e.B;if(e.st==='pat')return pattern(e,dt);if(e.st==='tired'){e.t-=dt;e.cast=0;if(e.t<=0)e.st='';return}
  e.pt-=dt;e.cast=0;if(e.pt<=0&&g&&e.st===''&&seen(e)){e.st='pat';e.pk=B.p[e.pi++%B.p.length];e.t=0;e.pn=0;e.pt=e.hp<e.max*.5?2.1:3.1;e.face=g.x>e.x?1:-1;return}
  if(B.kind==='human')return AI.melee(e,dt,g);if(!g)return;const dx=g.x-e.x,l=Math.abs(dx),keep=B.kind==='wiz'?240:B.kind==='dragon'?170:120;e.face=dx>0?1:-1;
  if(l>keep+30||Math.abs(g.z-e.z)>50||!seen(e))walk(e,inX(g.x-e.face*keep),g.z,e.sp*(seen(e)?1:2),dt);else if(l<keep-70&&seen({x:e.x-e.face*70}))walk(e,e.x-e.face*40,e.z,e.sp*.7,dt);else halt(e)}};
/* the bosses' moves; every one shows itself before it lands */
function pattern(e,dt){const B=e.B,was=e.t,t=e.t+=dt,a=e.a,mad=e.hp<e.max*.5,on=v=>was<v&&t>=v,man=B.kind==='human';let len=1;e.cast=1;halt(e);e.atkT='';
 switch(e.pk){
 case'slam':if(!was){zone({x:e.x+e.face*(man?60:85),z:e.z,r:man?82:104,m:.85,d:e.d*1.5,up:170,ice:B.ice});snd('warn')}if(man){a.swing=t<.6?1e-4:1e-4+.2999*clamp((t-.6)*5,0,1);if(on(.42)){e.vh=200;e.h=.1}}e.atkT='rock';if(on(.86))shake(9);len=1.35;break;
 case'charge':if(!was){e.cdir=P.x>e.x?1:-1;e.face=e.cdir;zone({k:'line',x:e.x,z:e.z,len:560,dir:e.cdir,hw:30,m:.75});snd('warn');e.chit=new Set()}
  if(t<.75){a.swing=1e-4;e.x-=e.cdir*30*dt}else if(t<1.4){e.x=clamp(e.x+e.cdir*820*dt,i.minX+30,i.maxX-30);a.swing=.15;a.walkT+=dt*4;puff(e.x-e.cdir*20,Y(e.z,R(10,70)),0,0,.3,22,i.W.fc);for(const q of i.A)if(!e.chit.has(q)&&Math.abs(q.x-e.x)<q.r+e.r+16&&Math.abs(q.z-e.z)<34){e.chit.add(q);hurt(q,e.d*1.4,{kx:e.cdir*260,up:150,src:e})}}else a.swing=0;len=1.8;break;
 case'summon':if(on(.4)){snd('horn');const q=i.W.e[0];for(let j=0;j<(mad?4:3);j++){const n=foe(q[0],q[1],e.x+R(-90,90),clamp(e.z+R(-80,80),12,ZD-12));burst(n.x,Y(n.z,30),i.W.fc,6)}env.hud()}len=.9;break;
 case'rocks':{const n=mad?7:5,wz=B.kind==='wiz';while(e.pn<n&&t>.35+e.pn*.26){const q=e.pn%2&&i.A.length?pick(i.A):P;zone({x:q.x+R(-40,40),z:clamp(q.z+R(-30,30),10,ZD-10),r:46,m:.95,d:e.d*1.2,k:wz?'bolt':'rock',c:wz?'192,122,255':null,ice:B.ice,up:120});e.pn++}e.atkT='rock';len=.85+n*.26;break}
 case'ring':if(on(.5)||(mad&&on(1))){snd('nova');const o=t>.8?.26:0;for(let j=0;j<12;j++)orb(e,j/12*TAU+o,150)}len=mad?1.5:1.1;break;
 case'fan':if(on(.45)||on(.9)){snd('arrow');const o=Math.atan2(P.z-e.z,P.x-e.x);for(let j=-2;j<=2;j++)orb(e,o+j*.22,230)}if(man)a.swing=1e-4;len=1.3;break;
 case'blink':if(on(.3)){burst(e.x,Y(e.z,50),i.W.fc,16,260);e.x=clamp(i.lock+R(-1,1)*(VW/2-60),i.minX+40,i.maxX-40);e.z=R(30,ZD-30);burst(e.x,Y(e.z,50),i.W.fc,16,260);snd('nova')}if(on(.75))for(let j=0;j<8;j++)orb(e,j/8*TAU,170);len=1.15;break;
 case'breath':{if(!was){e.ba=Math.atan2(P.z-e.z,P.x-e.x);e.face=Math.cos(e.ba)>=0?1:-1;snd('roar')}const n=mad?10:8;while(e.pn<n&&t>.3+e.pn*.09){const l=70+e.pn*54;zone({x:e.x+Math.cos(e.ba)*l,z:clamp(e.z+Math.sin(e.ba)*l,6,ZD-6),r:40,m:.62,d:e.d*1.1,k:'fire',ice:B.ice});e.pn++}e.atkT='breath';len=1.7;break}
 case'fly':if(t<.7)e.h=mix(0,150,GFX.sm(t/.7));else if(t<4.3){const u=(t-.7)/1.8,n=u|0,k=u-n;if(e.pn<=n&&n<2){e.pn=n+1;e.fz=clamp(P.z,20,ZD-20);e.fd=n?-1:1;snd('roar');const x0=i.lock-e.fd*(VW/2+40);for(let j=0;j<11;j++)zone({x:x0+e.fd*(60+j*VW/11),z:e.fz+R(-8,8),r:42,dl:.25+j*.11,m:.7,d:e.d*1.2,k:'fire'})}
   if(n<2){e.face=e.fd;e.x=i.lock-e.fd*(VW/2+60)+e.fd*(VW+120)*k;e.z=clamp(e.fz-30,8,ZD);e.h=150}}
  else if(t<5){e.x+=(i.lock-e.x)*3*dt;e.h=mix(150,0,GFX.sm((t-4.3)/.7))}else{e.h=0;e.st='tired';e.t=3.4;e.cast=0;shake(8);snd('boom');ring(e.x,e.z,120,'#ffb46a',10,.5);dust(e.x,e.z,10);say('It is tired!','Attack now');return}len=9}
 if(t>=len){e.st='';a.swing=0;e.cast=0;e.atkT=''}}
function live(e,dt){e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.cd-=dt;if(e.kx||e.kz){e.x+=e.kx*dt;e.z+=e.kz*dt;const k=Math.pow(.004,dt);e.kx*=k;e.kz*=k;if(Math.abs(e.kx)<3)e.kx=0;if(Math.abs(e.kz)<3)e.kz=0}
 if(!e.fly&&(e.h>0||e.vh>0)){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;if(e.air){e.air=0;dust(e.x,e.z,4);e.stun=Math.max(e.stun,.3)}}}
 if(e.stun>0){e.stun-=dt;halt(e);return}
 if(!e.air){e.tt=(e.tt||0)-dt;if(e.tt<=0||!e.tg||e.tg.dead){e.tt=.35;e.tg=target(e)}AI[e.ai](e,dt,e.tg)}}

/* ---------- the player's hands ---------- */
const mv={x:0,y:0};let stick=null,keys={};
function steer(){const k=(a,b)=>keys[a]||keys[b]?1:0;let x=k('arrowright','d')-k('arrowleft','a'),y=k('arrowdown','s')-k('arrowup','w');if(x||y){const l=hyp(x,y);x/=l;y/=l}else if(stick){x=stick.x;y=stick.y}mv.x=x;mv.y=y;if(i&&hyp(x,y)>.3)i.moved=(i.moved||0)+1}
function pdown(e){if(stick)return false;stick={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0};return true}
function pmove(e){if(!stick||stick.id!==e.pointerId)return;let x=e.clientX-stick.ox,y=e.clientY-stick.oy,l=hyp(x,y);if(l>58){stick.ox+=x/l*(l-58);stick.oy+=y/l*(l-58);x=x/l*58;y=y/l*58;l=58}const k=l<6?0:Math.min(1,l/40)/(l||1);stick.x=x*k;stick.y=y*k}
function pup(e){if(stick&&(!e||stick.id===e.pointerId))stick=null}
const ready=()=>i&&P&&!P.won&&!P.dead&&i.phase!=='lost';
function dash(){if(!ready()||P.dcd>0)return;let x=mv.x,y=mv.y;if(hyp(x,y)<.2){x=P.face;y=0}const l=hyp(x,y);P.dx=x/l;P.dz=y/l;if(Math.abs(P.dx)>.15)P.face=P.dx>0?1:-1;P.dashT=.24;P.dcd=P.dmax=1.6*i.cdr;P.dhit=new Set();P.atk=null;P.a.swing=.15;P.bowT=0;i.used=1;snd('swoop');dust(P.x,P.z,5)}
function spin(){if(!ready()||P.scd>0)return;P.spinT=1.2;P.scd=P.smax=8*i.cdr;P.stk=0;P.atk=null;P.bowT=0;i.big=1;snd('spin')}
function rain(){if(!ready()||P.rcd>0)return;P.rcd=P.rmax=10*i.cdr;P.rainT=.5;P.atk=null;P.vh=200;P.h=.1;P.inv=Math.max(P.inv,.6);i.big=1;let x=0,z=0,n=0;for(const e of i.E)if(seen(e)){x+=e.x;z+=e.z;n++}if(n){x/=n;z/=n}else{x=P.x+P.face*170;z=P.z}
 const r=95+P.sr*6,m=14+P.sr*2;for(let j=0;j<m;j++){const a=R(0,TAU),q=Math.sqrt(Math.random())*r;zone({x:x+Math.cos(a)*q,z:clamp(z+Math.sin(a)*q*.7,4,ZD-4),r:36,dl:.4+j*.075,m:.3,d:SP.bow*1.5,k:'arw',team:0})}if(x<P.x-10)P.face=-1;else if(x>P.x+10)P.face=1;snd('arrow');snd('swoop')}
function heroUpd(dt){const a=P.a;P.T+=dt;P.inv-=dt;P.fl=Math.max(0,P.fl-dt);P.dcd-=dt;P.scd-=dt;P.rcd-=dt;P.ct-=dt;P.slashT-=dt;a.rec=Math.max(0,a.rec-dt);
 if(P.h>0||P.vh>0){P.vh-=640*dt;P.h+=P.vh*dt;if(P.h<=0){P.h=0;P.vh=0;dust(P.x,P.z,4)}}P.x+=P.kx*dt;P.z+=P.kz*dt;{const k=Math.pow(.004,dt);P.kx*=k;P.kz*=k}
 for(const q of P.trail)q.t-=dt;while(P.trail.length&&P.trail[0].t<=0)P.trail.shift();
 const mx=mv.x,mz=mv.y,go=hyp(mx,mz)>.15,r=P.sr,col=RCOL[r],up=env.save().up;
 if(up.regen)P.hp=Math.min(P.max,P.hp+P.max*.006*up.regen*dt);
 if(P.won){a.walkT=0;a.swing=1e-4;P.swm=1;if(P.h<=0&&!P.vh){P.vh=170;P.h=.1}return}
 if(P.dashT>0){P.dashT-=dt;P.x+=P.dx*650*dt;P.z+=P.dz*650*dt*.75;a.spin=(1-Math.max(0,P.dashT)/.24)*TAU*P.face;P.swm=1;P.trail.push({x:P.x,z:P.z,sp:a.spin,f:P.face,t:.22});
  for(const e of i.E)if(!P.dhit.has(e)&&Math.abs(e.x-P.x)<e.r+28&&Math.abs(e.z-P.z)<26&&e.h<64){P.dhit.add(e);hurt(e,SP.sword*1.3,{kx:P.dx*140,src:P,sword:1,c:col});freeze(.03)}if(P.dashT<=0){a.spin=0;a.swing=0;P.inv=Math.max(P.inv,.15)}return}
 if(P.rainT>0){P.rainT-=dt;P.swm=0;a.ang=P.face>0?-1.25:Math.PI+1.25;a.draw=clamp(1-P.rainT/.5,0,1)*.9+.1;a.nock=1;if(P.rainT<=0){a.rec=.18;a.draw=0;for(let j=0;j<5;j++)puff(P.x+P.face*10,Y(P.z,P.h+60),P.face*R(40,140),R(-900,-600),.35,10,'#ffe9b0')}return}
 const v=i.run*(P.spinT>0?1.12:P.atk?.5:P.bowT>0?.8:1);if(go){P.x+=mx*v*dt;P.z+=mz*v*dt*.8;a.walkT+=dt*v/118}else a.walkT=0;
 if(P.spinT>0){P.spinT-=dt;P.swm=1;P.face=Math.floor(P.spinT/.08)%2?1:-1;a.swing=.14;P.stk-=dt;
  if(P.stk<=0){P.stk=.14;let n=0;for(const e of i.E){const dx=e.x-P.x,dz=(e.z-P.z)*1.5;if(dx*dx+dz*dz<(82+e.r)**2&&e.h<64&&hurt(e,SP.sword*.6,{kx:dx/(hyp(dx,dz)||1)*90,src:P,sword:1,c:col,q:1})>0)n++}if(n){snd('thud');shake(2)}snd('slash');dust(P.x+R(-40,40),P.z+R(-20,20),1)}
  if(P.spinT<=0){a.swing=0;if(go&&Math.abs(mx)>.2)P.face=mx>0?1:-1}return}
 const reach=44+(r>=2?9:0);let near=null,nd=1e9,aim=null,ad=1e9;
 for(const e of i.E){const dx=Math.abs(e.x-P.x),dz=Math.abs(e.z-P.z);if(e.h<64&&dx<reach+e.r+8&&dz<27+e.r*.4&&dx<nd){nd=dx;near=e}const d=dx+dz*1.4;if(d<ad&&seen(e)){ad=d;aim=e}}
 if(P.atk){const q=P.atk;q.t+=dt;const k=q.t/q.d;P.swm=1;a.swing=q.i===0?1e-4+.2999*clamp(k*1.6,0,1):q.i===1?.3-.2999*clamp(k*1.6,0,1):k<.42?1e-4:1e-4+.2999*clamp((k-.42)*3.6,0,1);
  if(!q.hit&&k>=(q.i===2?.56:.3)){q.hit=1;const end=q.i===2,n=strike(P,reach+(end?20:0),end?36:27,SP.sword*[1,1.1,2.1][q.i],{kx:P.face*[90,110,250][q.i],up:end?200:0,sword:1,heavy:end,c:col});slashArc(P,q.i,reach+(end?30:12),P.o.trail||'225,240,255');
   if(end){ring(P.x+P.face*30,P.z,70,col,8,.3);dust(P.x+P.face*30,P.z,7);shake(n?7:3);if(n)freeze(.075);
    if(r>=3)i.sh.push({team:0,own:P,x:P.x+P.face*20,z:P.z,h:0,vx:P.face*540,vz:0,d:SP.sword*1.2,k:'wave',t:.6,pierce:99,hit:new Set(),c:col,hw:r>=4?46:30});
    if(r>=5){const l=i.E.filter(e=>Math.abs(e.x-P.x)<300).sort((p,q)=>Math.abs(p.x-P.x)-Math.abs(q.x-P.x)).slice(0,r>=6?6:3);for(const e of l){zap(e.x,e.z,col);hurt(e,SP.sword*1.4,{src:P,c:col,q:1})}if(l.length)snd('zap')}}
   else if(n){freeze(.035);shake(2.5)}}
  if(k>=1){P.atk=null;a.swing=0;P.ct=.6;P.slashT=.45}}
 else if(near){P.face=near.x>P.x?1:-1;const n=P.ct>0?(P.ci+1)%3:0;P.ci=n;P.atk={i:n,t:0,d:[.25,.25,.42][n],hit:0};P.bowT=0;a.draw=0;if(n===2&&P.h<=0){P.vh=185;P.h=.1}P.kx+=P.face*(n===2?150:60);snd(n===2?'slash3':'slash');P.swm=1}
 else if(aim){P.swm=P.slashT>0;P.face=aim.x>P.x?1:-1;a.ang=Math.atan2((aim.z-P.z)*K-(aim.h+aim.ht*.4-P.h-36)*.9,aim.x-P.x);a.nock=1;P.bowT+=dt/((go?.5:.4)*i.load);a.draw=Math.min(1,P.bowT);
  if(P.bowT>=1&&!P.swm){P.bowT=0;a.draw=0;a.rec=.18;const n=Math.min(3,1+Math.floor(up.multi/2));for(let j=0;j<n;j++)shot(P,aim.x,aim.z,SP.bow*(n>1?.75:1),740,{da:(j-(n-1)/2)*.09,pierce:Math.min(2,up.pierce),c:P.o.glow||P.o.fl||'#8fd0ff',t:.9});snd('arrow')}}
 else{P.swm=P.slashT>0;P.bowT=Math.max(0,P.bowT-dt*3);a.draw=P.bowT;if(go&&Math.abs(mx)>.2)P.face=mx>0?1:-1;a.ang=P.face>0?0:Math.PI}}
const freeze=t=>{if(!calm())stop=Math.max(stop,t)};
/* the pets from the archery levels come along and throw what they always throw */
function petsUpd(dt){const S=env.save();i.pets.forEach((p,j)=>{const tx=P.x-P.face*(30+j*24),tz=clamp(P.z+(j%2?36:-32),8,ZD-4),dx=tx-p.px,dz=tz-p.pz,l=hyp(dx,dz);p.move=l>14;if(p.move){const k=Math.min(1,dt*(l>150?6:3.2));p.px+=dx*k;p.pz+=dz*k}p.face=i.E.length&&p.aim?(p.aim.x>p.px?1:-1):P.face;
  p.cd-=dt;if(p.cd<=0&&i.phase==='fight'){const l=i.E.filter(e=>seen(e)&&!e.dead);if(!l.length){p.cd=.4;return}const g=p.aim=pick(l);p.cd=p.ev*.75;const n=Math.min(3,p.n);for(let q=0;q<n;q++)i.sh.push({team:0,own:p,x:p.px,z:p.pz,h:p.fly?52:26,vx:0,vz:0,d:p.dmg*(1+.15*S.up.petpow),k:'pet',g,t:1.6,pierce:0,hit:new Set(),c:p.col,r:p.r,da:(q-(n-1)/2)*.35});snd('dash')}})}

/* ---------- one step ---------- */
function update(dt0){if(!i)return;let dt=dt0;if(slowT>0){slowT-=dt;dt*=slowK}if(stop>0){stop-=dt0;dt*=.08}
 T+=dt;i.t+=dt;i.banT-=dt0;fit();steer();
 if(i.end>0&&(i.end-=dt0)<=0){const ok=i.phase==='won';stick=null;env.over(ok);return}
 if(i.phase==='lost'){effects(dt);return}
 if(i.phase!=='won')i.time+=dt;
 {const PS=env.PS();i.load=clamp(PS.reload/1.45,.3,1);i.cdr=.55+.45*i.load;i.run=168}
 {const x=clamp(P.x+(i.phase==='walk'?70:P.face*26),Math.max(i.minX+VW/2,VW/2),Math.max(i.maxX-VW/2,VW/2));cam.x+=(x-cam.x)*(1-Math.pow(.006,dt))}
 i.A=i.ents.filter(e=>!e.team&&!e.dead);i.E=i.ents.filter(e=>e.team&&!e.dead);heroUpd(dt);for(const e of i.ents)if(e!==P&&!e.dead)live(e,dt);if(i.phase==='lost')return;petsUpd(dt);waves(dt);
 const L=i.ents;for(let a=0;a<L.length;a++){const p=L[a];if(p.dead||(p.h>8&&!p.fly))continue;for(let b=a+1;b<L.length;b++){const q=L[b];if(q.dead||(q.h>8&&!q.fly))continue;if((p===P||q===P)&&P.dashT>0)continue;const dx=p.x-q.x,dz=(p.z-q.z)*1.7,l=hyp(dx,dz)||1,m=(p.r+q.r)*.92;
   if(l<m){const k=(m-l)/l*.5,w=p===P||p.boss?(q.boss?.5:.12):q===P||q.boss?.88:.5;p.x+=dx*k*w;p.z+=dz/1.7*k*w;q.x-=dx*k*(1-w);q.z-=dz/1.7*k*(1-w)}}}
 for(const e of L){e.z=clamp(e.z,6,ZD-6);if(e===P)e.x=clamp(e.x,Math.max(i.minX,cam.x-VW/2)+14,Math.min(i.maxX,cam.x+VW/2+(i.phase==='walk'?200:0))-14);else if(e.team)e.x=clamp(e.x,i.minX-140,i.maxX+140);else if(i.phase==='fight')e.x=clamp(e.x,i.minX+50,i.maxX-50)}
 i.ents=L.filter(e=>!e.dead);
 for(const s of i.sh){s.t-=dt;
  if(s.k==='pet'){const g=s.g;if(g.dead){s.t=0;continue}const dx=g.x-s.x,dz=g.z-s.z,l=hyp(dx,dz)||1,a=Math.atan2(dz,dx)+(s.da||0)*Math.min(1,l/120);s.vx=Math.cos(a)*420;s.vz=Math.sin(a)*420;s.h+=(g.h+g.ht*.4-s.h)*Math.min(1,dt*5)}
  s.x+=s.vx*dt;s.z+=s.vz*dt;if(s.z<-10||s.z>ZD+20)s.t=0;
  for(const e of s.team?i.A:i.E)if(!s.hit.has(e)&&!e.dead&&Math.abs(e.x-s.x)<e.r+8&&Math.abs(e.z-s.z)<(s.hw||15)+e.r*.35&&(e.h<70||e.boss)){s.hit.add(e);const k=hurt(e,s.d,{arrow:s.k==='arrow',vx:s.vx,kx:Math.sign(s.vx)*(s.k==='wave'?120:35),src:s.own,c:s.team?null:s.c,q:s.k!=='arrow'});if(k&&s.k==='arrow'&&seen(e))snd('thud');if(k<0||s.pierce--<=0){s.t=0;break}}}
 i.sh=i.sh.filter(s=>s.t>0);
 for(const z of i.zones){if(z.dl>0){z.dl-=dt;continue}z.t+=dt;if(z.t<z.m||z.done)continue;z.done=1;if(z.k==='line')continue;const col=z.ice?'#9fe4ff':z.c?'rgb('+z.c+')':z.team?i.W.fc:'#ffffff';
  if(z.k==='arw'){i.dec.push({x:z.x,z:z.z,t:1.6,c:P.o.fl||'#fff3d6'});burst(z.x,Y(z.z,4),'#ffe9b0',3,120)}
  else{if(seen(z)){snd(z.k==='bolt'?'zap':'boom');shake(z.r>70?8:3)}ring(z.x,z.z,z.r*1.1,col,9,.35);if(z.k==='bolt')zap(z.x,z.z,col);if(z.k==='fire')i.arcs.push({k:'flame',x:z.x,z:z.z,ice:z.ice,t:.5,m:.5});else dust(z.x,z.z,6)}
  for(const e of z.team?i.A:i.E){const a=(e.x-z.x)/(z.r+e.r*.5),b=(e.z-z.z)/(z.r+e.r*.5);if(a*a+b*b<1&&(e.h<30||z.k==='arw'))hurt(e,z.d,{up:z.up,kx:Math.sign(e.x-z.x)*60,src:z.team?null:z.src||P,c:z.team?null:'#ffe9b0',q:1})}}
 i.zones=i.zones.filter(z=>z.t<z.m+.05);
 for(const d of i.drops){d.t+=dt;if(d.t<.55){d.vh-=640*dt;d.h+=d.vh*dt;if(d.h<0){d.h=0;d.vh*=-.4}d.x+=d.vx*dt;d.z=clamp(d.z+d.vz*dt,4,ZD-4);continue}
  const dx=P.x-d.x,dz=P.z-d.z,l=hyp(dx,dz)||1,v=Math.min(l,(260+(d.t-.55)*900)*dt);d.x+=dx/l*v;d.z+=dz/l*v;d.h+=(26-d.h)*.2;if(l<18){d.t=99;if(d.k==='coin')pay(d.v);else{P.hp=Math.min(P.max,P.hp+P.max*.25);word(P.x,Y(P.z,P.ht),'+Health','#8ff07a',1);snd('heart')}}}
 i.drops=i.drops.filter(d=>d.t<90);effects(dt);hints(dt);
 /* an old phone: fewer puffs and a slightly smaller picture when it stays under 24 frames a second */
 {const q=performance.now(),d=q-seenAt;seenAt=q;if(d>42&&d<250){if(++slowN>45){fine=Math.max(.4,fine*.8);slowN=0;env.slow()}}else if(slowN>0)slowN--}}
function pay(v){i.cf=(i.cf||0)+v;const n=Math.floor(i.cf);if(!n)return;i.cf-=n;i.coins+=n;env.coin(n);snd('coin')}
function effects(dt){for(const f of i.fx){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=1-3*dt;f.vy=f.vy*(1-3*dt)+f.g*dt}i.fx=i.fx.filter(f=>f.t>0);for(const n of i.num){n.t-=dt;n.y-=40*dt}i.num=i.num.filter(n=>n.t>0);for(const a of i.arcs)a.t-=dt;i.arcs=i.arcs.filter(a=>a.t>0);for(const d of i.dec)d.t-=dt;i.dec=i.dec.filter(d=>d.t>0);
 for(const q of i.dying){const e=q.e;q.t+=dt;e.T+=dt;e.fl=Math.max(0,e.fl-dt);e.x+=q.vx*dt;if(e.h>0||e.vh>0){e.vh-=640*dt;e.h+=e.vh*dt;if(e.h<=0){e.h=0;e.vh=0;q.vx*=.3;dust(e.x,e.z,4)}}e.a.rot=clamp(e.a.rot+q.w*dt,-1.6,1.6);e.a.deadT=q.t}i.dying=i.dying.filter(q=>q.t<(q.e.boss?1.8:.95))}
/* three hints in the first sword fight, each until it is done */
function hints(dt){if(!i.tut)return;const touch=env.touch();let h='';if((i.moved||0)<40)h=touch?'Drag anywhere to move. Your hero fights on his own.':'Move with the arrow keys or drag. Your hero fights on his own.';
 else if(i.phase==='fight'){i.ht=(i.ht||0)+dt;if(i.ht<5)h='Close: he uses the sword. Far: he uses the bow.';else if(!i.used)h=touch?'Tap Dash to roll out of danger.':'Press Space to dash out of danger.';else if(!i.big)h=touch?'Spin and Rain are your big moves. Try one!':'Q is Spin and E is Rain, your big moves. Try one!'}
 i.hint=h}
function win(){if(i.phase==='won')return;i.phase='won';i.end=2.3;P.won=1;P.inv=99;if(!calm()){slowT=1.2;slowK=.4}snd('win');say('Victory!',i.q.boss?i.q.who+' is beaten':i.q.name);for(const d of i.drops)if(d.k==='coin')pay(d.v);i.drops=[];
 const bt=env.save().bt,f=P.hp/P.max;bt.won++;bt.tut=1;bt.ad=clamp(bt.ad*(f>.7&&i.time<50?1.1:f>.5?1.05:f<.25?.96:1),.6,3);
 /* what the hero finds */
 const give=[];const n=i.i===0?1:Math.random()<.35?2:1;for(let j=0;j<n;j++)give.push(Math.min(5,dropRank(i.i)+(i.q.boss&&!j?1:0)));i.sold=0;if(bt.sw[6]){i.sold=give.reduce((a,r)=>a+Math.round(60*Math.pow(2,r)),0);i.loot=[]}else{for(const r of give)bt.sw[r]++;i.loot=give}
 if(i.q.boss&&!bt.bosses.includes(i.W.boss))bt.bosses.push(i.W.boss);i.bonus=Math.round(i.pay*.6);env.coin(i.bonus+i.sold);i.coins+=i.bonus+i.sold;env.won({clean:!P.hurt});env.hud()}
function lose(){i.phase='lost';i.end=1.6;if(!calm()){slowT=1.3;slowK=.3}snd('lose');const bt=env.save().bt;bt.ad=Math.max(.6,bt.ad*.84);env.lost()}
function merge(r){const s=env.save().bt.sw;if(r>5||s[r]<2)return false;s[r]-=2;s[r+1]++;snd('merge',r);return true}
function mergeAll(){let n=0;for(let r=0;r<6;r++)while(merge(r))n++;return n}

/* ---------- drawing ---------- */
let c=null;const ground=(dx,dy)=>c.setTransform(dpr*Z,0,0,dpr*Z,dpr*(cw/2+(dx||0)),dpr*(ch/2+(dy||0)));
function land(W,x,end,sx,sy){c.setTransform(dpr,0,0,dpr,0,0);const hy=ch/2+G0*Z,im=GFX.sky(W.sky);
 if(im){const h=Math.max(hy/.66,cw/1.7778*1.02),w=h*1.7778,y=hy-.68*h;let u=-(x*.05*Z%(w*2));if(u>0)u-=w*2;for(let j=0;j<5;j++,u+=w){if(u>cw||u+w<0)continue;if(j%2){c.save();c.translate(u+w,0);c.scale(-1,1);c.drawImage(im,0,y,w+1,h);c.restore()}else c.drawImage(im,u,y,w+1,h)}}
 else{c.fillStyle='#6a8ad8';c.fillRect(0,0,cw,ch)}
 ground(sx,sy);GFX.px=dpr*Z;
 for(let v=0;v<3;v++){const p=GFX.puff(1+v%2,W.c[0],W.c[1]);if(p){const l=VW+500,u=((v*.37-(x*.08+T*5)/l)%1+1)%1*l-l/2,w=300+v*70;c.globalAlpha=.85;c.drawImage(p,u-w/2,G0-150-v*34,w,w/2)}}c.globalAlpha=1;
 for(const [v,a,b,col] of [[.1,38,30,W.hill[0]],[.24,24,9,W.hill[1]]]){c.beginPath();c.moveTo(-VW/2-20,G0+6);for(let u=-VW/2-20;u<=VW/2+24;u+=18){const q=u+x*v;c.lineTo(u,G0-b-a*(.5+.5*Math.sin(q*.0052+v*40))-a*.35*Math.sin(q*.013+1.7))}c.lineTo(VW/2+24,G0+6);c.fillStyle=col;c.fill()}
 if(W.sky==='castle'){c.globalAlpha=.9;GFX.at(c,'castle2',VW*.22-x*.12%VW,G0-6,0,1.25);c.globalAlpha=1}
 const hz=GFX.rgb(W.hz),band=(y0,y1,a0,a1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'rgba('+hz+','+a0+')');g.addColorStop(1,'rgba('+hz+','+a1+')');c.fillStyle=g;c.fillRect(-VW/2-20,y0,VW+40,y1-y0)};band(G0-70,G0+2,0,.75);
 c.translate(-x,0);const X=x-VW/2-20,H=VH/2-G0+20;let g=c.createLinearGradient(0,G0,0,G0+H);g.addColorStop(0,W.g[0]);g.addColorStop(1,W.g[1]);c.fillStyle=g;c.fillRect(X,G0-1,VW+40,H);
 g=c.createLinearGradient(0,G0-1,0,G0+30);g.addColorStop(0,'rgba('+hz+',.6)');g.addColorStop(1,'rgba('+hz+',0)');c.fillStyle=g;c.fillRect(X,G0-1,VW+40,31);
 GFX.at(c,'wall',end,G0+5,0,.82);
 if(W.tree){const z=W.tree==='pine'?3.3:2.5;for(const [row,gap,k,al,dy] of [[0,96,.62,.8,-7],[1,132,1,1,4]]){c.globalAlpha=al;for(let n=Math.floor((X-80)/gap);n*gap<X+VW+140;n++){const q=hash(n,row*7+W.tuft);if(q>.72)continue;const u=n*gap+q*60;if(u>end-40&&u<end+340)continue;const s=z*k*(.85+hash(n,9)*.35);GFX.at(c,W.tree,u,G0+dy,0,q>.36?s:-s,s)}}c.globalAlpha=1}
 const rows=Math.ceil(H/38),FL={0:['#ffffff','#ffd9f0','#fff3a0'],1:['#fff3a0','#ffb46a','#ffffff'],3:['#ff9af0','#b8f0ff','#ffffff'],5:['#ffffff','#ffb4c8','#b8d8ff']}[W.tuft],dot=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.fill()},egg=(x,y,a,b)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fill()};
 for(let v=0;v<rows;v++)for(let n=Math.floor(X/66);n*66<X+VW+60;n++){const q=hash(n,v+W.tuft*31),u=n*66+hash(n,v+50)*52,y=G0+8+v*38+hash(n+9,v)*26;
  if(q<.46){const s=.55+hash(v,n)*.55+v*.04;GFX.at(c,'tuft'+W.tuft,u,y,0,q<.21?s:-s,s)}
  else if(q<.56)GFX.soft(c,u,y,46,13,W.g[1],.5);
  else if(q<.62&&W.tuft===4)GFX.light(c,u,y,34,'#ff6a1a',.5+.2*Math.sin(T*2+n));
  else if(q<.7&&FL){const m=2+(q*90|0)%3;for(let j=0;j<m;j++){const a=u+hash(n+j,v)*26-13,b=y+hash(v+j,n)*12-6;c.fillStyle='rgba(20,30,20,.35)';dot(a,b+1,2.6);c.fillStyle=FL[(n+j&7)%3];dot(a,b,2.2);c.fillStyle='#ffd23a';dot(a,b,.8)}}
  else if(q<.78){c.fillStyle='rgba(20,20,40,.28)';egg(u+1,y+2,7,3);c.fillStyle=W.tuft===4?'#4a3a40':'#b9b4c0';egg(u,y,6,3.6);c.fillStyle='rgba(255,255,255,.45)';egg(u-1.5,y-1.2,3,1.3)}}}
function front(W,x,sx,sy){ground(sx,sy);for(let n=Math.floor((x*1.3-VW/2-120)/190);n*190<x*1.3+VW/2+120;n++){const q=hash(n,91);if(q<=.6)GFX.at(c,'tuft'+W.tuft,n*190+q*90-x*1.3,VH/2+9+q*8,0,q>.3?2.3:-2.3,2.3)}}
function figure(e){const a=e.a,y=Y(e.z,e.h),y0=Y(e.z);GFX.px=dpr*Z;
 if(e.look){a.x=e.x;a.y=y;a.jy=-e.h;a.face=e.face;a.flinch=e.fl;a.big=e.s;const o=e.o;o.T=e.T;if(e.ai==='hero'){o.sword=!!e.swm;o.ready=a.draw>.8&&!e.swm}GFX.human(c,a,o);if(e.team&&e.st==='wind')GFX.light(c,e.x,y-82*e.s,15+4*Math.sin(T*30),'#ff3a2a',.95);return}
 if(e.pet){const up=e.h>3||e.fly;if(up)GFX.soft(c,e.x,y0+1,15*e.s,4*e.s,'#140a28',.4);const p={x:e.x,y:y-(e.tk==='ghost'?14*e.s:0)},o={k:e.pet,tk:e.tk||'x',T:e.T,s:e.s,face:e.face,move:e.mv&&!up,noShadow:up||e.dead};if(e.dead){c.save();c.translate(p.x,p.y-14);c.rotate(a.rot);c.translate(-p.x,-p.y+14)}GFX.pet(c,p,o);
  if(e.fl>0&&!e.dead){const q=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=q*.7;o.noShadow=1;GFX.pet(c,p,o);c.globalAlpha=q;c.globalCompositeOperation='source-over'}if(e.dead)c.restore();if(e.cast>0)GFX.light(c,e.x,y-50*e.s,40,i.W.fc,.6);return}
 Object.assign(a,{x:e.x,y,big:e.s,face:e.face,cast:e.cast>0?1:0,flinch:e.fl});const B=e.B;
 if(e.wiz||B.kind==='wiz'){a.king=false;a.ally=e.wiz==='a';GFX.wizard(c,a,{T:e.T})}
 else if(B.kind==='mon'){a.ice=B.ice;a.atkT=e.atkT==='rock'?'rock':'';GFX.monster(c,a,{T:e.T})}
 else{GFX.soft(c,e.x,y0+2,62*e.s*(1-e.h/420),13*e.s,'#140a28',.5);if(!e.dead)a.rot=e.st==='tired'?.1*e.face:0;GFX.dragon(c,a,{T:e.T,v:'red',sp:e.h>20?1.2:e.st==='tired'?.25:.6,fire:'#ff8a1f'})}}
function life(e){const w=e.team?26:20,x=e.x-w/2,y=Y(e.z,e.h+e.ht)-7;c.fillStyle='rgba(10,12,40,.75)';c.fillRect(x-1,y-1,w+2,5);c.fillStyle=e.team?'#ff5a4a':'#6fe05a';c.fillRect(x,y,w*clamp(e.hp/e.max,0,1),3)}
function heroFx(back){const y=Y(P.z,P.h);if(back){c.strokeStyle='rgba(255,220,110,'+(.55+.2*Math.sin(T*5))+')';c.lineWidth=2;c.beginPath();c.ellipse(P.x,Y(P.z)+1,19,6.5,0,0,TAU);c.stroke();const a=P.a,sp=a.spin,f=P.face,x=P.x,z=P.z;for(const q of P.trail){c.globalAlpha=q.t/.22*.38;P.x=q.x;P.z=q.z;a.spin=q.sp;P.face=q.f;figure(P)}c.globalAlpha=1;P.x=x;P.z=z;a.spin=sp;P.face=f;return}
 if(P.spinT>0){const col=P.o.trail||'225,240,255';c.save();c.translate(P.x,y-34);c.lineCap='round';for(const o of [0,Math.PI]){const a=T*15+o;for(let j=0;j<9;j++){c.beginPath();c.ellipse(0,0,84,25,0,a+j*.2,a+(j+1.15)*.2);c.lineWidth=1+j*1.7;c.strokeStyle='rgba('+col+','+(.1+j*.1)+')';c.stroke()}c.beginPath();c.ellipse(0,0,84,25,0,a+1.1,a+1.95);c.lineWidth=3.5;c.strokeStyle='rgba(255,255,255,.95)';c.stroke()}c.restore()}}
const BALL={};
function ball(x,y,r,col){let o=BALL[col];if(!o){o=BALL[col]=GFX.cvsOf(80,80);const g=o.getContext('2d'),d=GFX.rgb(col).split(',').map(v=>+v*.42|0),q=g.createRadialGradient(36,36,2,40,40,37);q.addColorStop(0,'#ffffff');q.addColorStop(.3,'#fffbe0');q.addColorStop(.52,col);q.addColorStop(.82,col);q.addColorStop(.9,'rgb('+d+')');q.addColorStop(.95,'rgba('+d+',.9)');q.addColorStop(1,'rgba('+d+',0)');g.fillStyle=q;g.fillRect(0,0,80,80)}c.drawImage(o,x-r,y-r,r*2,r*2)}
function arrowAt(x,y,a,col,cut){c.save();c.translate(x,y);c.scale(.72,.72);GFX.arrow(c,0,0,a,col,cut);c.restore()}
function shotDraw(s){const y=Y(s.z,s.h);
 if(s.k==='arrow'){GFX.soft(c,s.x,Y(s.z)+1,9,2.5,'#140a28',.35);if(!s.team)GFX.light(c,s.x,y,13,s.c,.75);arrowAt(s.x,y,Math.atan2(s.vz*K,s.vx),s.c)}
 else if(s.k==='pet'){GFX.light(c,s.x,y,(s.r||5)*3.4,s.c,1);GFX.light(c,s.x,y,(s.r||5)*1.4,'#ffffff',1)}
 else if(s.k==='orb'){GFX.soft(c,s.x,Y(s.z)+1,10,3,'#140a28',.4);GFX.soft(c,s.x,y,17,17,s.c,.8);ball(s.x,y,9.5,s.c)}
 else{c.save();c.translate(s.x,Y(s.z)-30);c.scale(s.vx>0?1:-1,1);c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,s.t/.2);c.lineCap='round';for(const [w,col] of [[15,s.c],[5,'#ffffff']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(-26,0,34,s.hw*1.25,0,-1.15,1.15);c.stroke()}c.restore()}}
function zoneDraw(z){if(z.dl>0)return;const k=Math.min(1,z.t/z.m),y=Y(z.z),col=z.ice?'120,210,255':z.c||'255,64,44';
 if(z.k==='line'){const x=z.dir>0?z.x:z.x-z.len;c.fillStyle='rgba(255,60,40,'+(.16+.22*k)+')';c.fillRect(x,y-z.hw*K,z.len,z.hw*2*K);c.strokeStyle='rgba(255,90,60,.9)';c.lineWidth=2;c.strokeRect(x,y-z.hw*K,z.len,z.hw*2*K);return}
 if(z.k==='arw'){if(!z.done){const h=(1-k)*320;arrowAt(z.x+h*.22,y-h,1.79,P.o.fl||'#fff3d6')}return}if(z.done||!z.team)return;
 c.beginPath();c.ellipse(z.x,y,z.r,z.r*K,0,0,TAU);c.fillStyle='rgba('+col+',.17)';c.fill();c.lineWidth=2.2;c.strokeStyle='rgba('+col+',.95)';c.stroke();c.beginPath();c.ellipse(z.x,y,z.r*k,z.r*K*k,0,0,TAU);c.fillStyle='rgba('+col+',.3)';c.fill();
 if(z.k==='rock'){const h=(1-k)*380;GFX.at(c,'boulder'+(z.ice?1:0),z.x+h*.2,y-h-12,T*6,1.5)}}
function arcDraw(a){const k=a.t/a.m;
 if(a.k==='ring'){c.globalAlpha=k;c.strokeStyle=a.c;c.lineWidth=a.w*k;c.beginPath();const r=a.r*(1-.65*k*k);c.ellipse(a.x,Y(a.z),r,r*K,0,0,TAU);c.stroke();c.globalAlpha=1}
 else if(a.k==='zap'){c.lineCap=c.lineJoin='round';for(const [w,col] of [[9,'rgba(50,20,100,.7)'],[6,a.c],[2.2,'#fff']]){c.globalAlpha=k;c.lineWidth=w*k;c.strokeStyle=col;c.beginPath();a.p.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}c.globalAlpha=1}
 else if(a.k==='flame')GFX.flame(c,a.x,Y(a.z),18+70*k,T,a.ice);
 else{const e=a.e,r=a.r,[u,v]=a.i===1?[1.15,-2]:a.i===2?[-2.5,1.35]:[-2.05,1.05],n=11,ccw=v<u;c.save();c.translate(e.x+a.face*4,Y(e.z,e.h)-52*e.s);c.scale(a.face,.94);c.lineCap='butt';for(let j=0;j<n;j++){const p=j/n,q=Math.min(1,(j+1.2)/n);c.beginPath();c.arc(0,0,r*(1-.1*k),mix(u,v,p),mix(u,v,q),ccw);c.lineWidth=1+r*.34*Math.sin(Math.PI*(j+.5)/n)*(.5+.5*k);c.strokeStyle='rgba('+a.c+','+k*(.2+.8*p)+')';c.stroke()}
  c.beginPath();c.arc(0,0,r*(1-.1*k)+2,mix(u,v,.25),v,ccw);c.lineWidth=2.6*k;c.strokeStyle='rgba(255,255,255,'+k+')';c.stroke();c.restore()}}
function draw(ctx){if(!i)return;c=ctx;c.save();const tint=GFX.tint;GFX.tint=i.W.tint;cam.sh*=.87;const s=cam.sh>.3?cam.sh:0,sx=R(-1,1)*s,sy=R(-1,1)*s;
 land(i.W,cam.x,i.cent[i.waves-1]+VW/2-190,sx,sy);for(const z of i.zones)zoneDraw(z);for(const a of i.arcs)if(a.k==='ring')arcDraw(a);
 for(const d of i.dec){c.globalAlpha=Math.min(1,d.t*2);arrowAt(d.x,Y(d.z),1.79,d.c,8)}c.globalAlpha=1;
 const q=[];for(const e of i.ents)q.push([e.z,0,e]);for(const e of i.dying)q.push([e.e.z,3,e]);for(const e of i.sh)q.push([e.z,1,e]);for(const e of i.drops)q.push([e.z,2,e]);for(const e of i.pets)q.push([e.pz,4,e]);q.sort((a,b)=>a[0]-b[0]);
 for(const [,k,e] of q){if(k===0){if(Math.abs(e.x-cam.x)>VW/2+90)continue;if(e===P){heroFx(1);if(!(P.inv>0&&P.dashT<=0&&!P.won&&i.hurtT&&T-i.hurtT<.55&&(T*20|0)%2&&!calm()))figure(P);heroFx(0)}else{if(!e.team){c.strokeStyle='rgba(120,200,255,.6)';c.lineWidth=1.6;c.beginPath();c.ellipse(e.x,Y(e.z)+1,14,4.6,0,0,TAU);c.stroke()}figure(e);if(!e.boss)life(e)}}
  else if(k===1)shotDraw(e);else if(k===2){const y=Y(e.z,e.h);GFX.soft(c,e.x,Y(e.z)+1,7,2,'#140a28',.35);c.save();c.translate(e.x,y);if(e.k==='coin'){c.scale(.5*(Math.cos(T*9+e.x)||.1),.5);GFX.spr(c,'coin')}else{c.scale(.62,.62);GFX.spr(c,'p_heart')}c.restore()}
  else if(k===4)env.drawPet(e,e.px,Y(e.pz),T);
  else{const d=e.e;c.globalAlpha=clamp(((d.boss?1.8:.95)-e.t)*3,0,1);figure(d);c.globalAlpha=1}}
 for(const a of i.arcs)if(a.k!=='ring')arcDraw(a);
 for(const f of i.fx){const k=f.t/f.m,r=f.r*(.5+.6*k);c.globalAlpha=k*.9;c.drawImage(GFX.blob(f.c),f.x-r,f.y-r,r*2,r*2)}c.globalAlpha=1;c.textAlign='center';c.lineJoin='round';
 for(const n of i.num){c.globalAlpha=Math.min(1,n.t*3);c.font=(12+Math.max(0,n.t-.55)*46)*n.b+'px '+env.font;c.lineWidth=3.2;c.strokeStyle='#1a0c38';c.strokeText(n.v,n.x,n.y);c.fillStyle=n.c;c.fillText(n.v,n.x,n.y)}c.globalAlpha=1;
 front(i.W,cam.x,sx,sy);c.setTransform(dpr,0,0,dpr,0,0);{const g=c.createLinearGradient(0,ch*.7,0,ch);g.addColorStop(0,'rgba(10,8,40,0)');g.addColorStop(1,'rgba(10,8,40,.32)');c.fillStyle=g;c.fillRect(0,ch*.7,cw,ch*.3)}
 if(P.hp<P.max*.3&&i.phase==='fight'){const g=c.createRadialGradient(cw/2,ch/2,ch*.35,cw/2,ch/2,Math.max(cw,ch)*.6);g.addColorStop(0,'rgba(220,30,30,0)');g.addColorStop(1,'rgba(220,30,30,'+(.22+.1*Math.sin(T*6))+')');c.fillStyle=g;c.fillRect(0,0,cw,ch)}
 panel();GFX.tint=tint;c.restore()}
/* on top: the two life bars, the banner, the way on, the hints and the stick under the thumb */
function pill(x,y,w,h,k,col,txt){const rr=(x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};rr(x-2.5,y-2.5,w+5,h+5,(h+5)/2);c.fillStyle='rgba(16,12,58,.86)';c.fill();c.strokeStyle='rgba(255,220,140,.8)';c.lineWidth=2;c.stroke();if(k>0){c.save();rr(x,y,w,h,h/2);c.clip();const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.fillRect(x,y,w*k,h);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(x,y+1,w*k,h*.3);c.restore()}
 c.textAlign='center';c.textBaseline='middle';c.font=Math.round(h*.86)+'px '+env.font;c.lineWidth=3.5;c.strokeStyle='#141a4e';c.lineJoin='round';c.strokeText(txt,x+w/2,y+h/2+1);c.fillStyle='#fff';c.fillText(txt,x+w/2,y+h/2+1);c.textBaseline='alphabetic'}
function panel(){const v=env.view(),u=clamp(Math.min(cw/844,ch/390),.8,1.6),x=Math.max(14,v.sl)+2,slim=cw<=620,y=v.st+(slim?112:ch>=700&&cw>=1000?78:56),hp=clamp(P.hp/P.max,0,1);pill(x,y,170*u,15*u,hp,hp<.3?['#ff9a86','#e2321f']:['#b6f58a','#3fae3a'],Math.max(0,Math.ceil(P.hp)).toLocaleString());
 if(i.boss){const w=Math.min(300*u,cw*.4);pill((cw-w)/2,y+(slim?25:0),w,15*u,clamp(i.boss.hp/i.boss.max,0,1),['#ff9a86','#c8281a'],i.boss.B.n)}
 banner(i,slim);
 if(i.phase==='walk'&&i.t>.6){const x=cw-Math.max(46,v.sl+30)+8*Math.sin(T*6);tri(x,ch*.5,1,'#ffe27a',1.5*u);tri(x-26*u,ch*.5,1,'#ffe27a',1.5*u)}
 if(i.boss&&!seen(i.boss)){const d=i.boss.x>cam.x?1:-1;tri(cw/2+d*(cw/2-34),ch*.45,d,'#ff6a5a',1+.12*Math.sin(T*8))}
 thumb(i.tut&&(i.moved||0)<40&&i.phase!=='won',T)}
const tri=(x,y,d,col,z)=>{c.save();c.translate(x,y);c.scale(d*z,z);c.beginPath();c.moveTo(16,0);c.lineTo(-12,-14);c.lineTo(-5,0);c.lineTo(-12,14);c.closePath();c.lineWidth=5;c.strokeStyle='#1a0c38';c.stroke();c.fillStyle=col;c.fill();c.restore()};
/* the words in the middle of the picture: q0.ban, and q0.ban2 under it. flight.js uses this one and the thumb too */
function banner(q0,slim){const v=env.view();
 const fs=Math.round(clamp(cw/21,22,40)),by=v.st+Math.max(slim?190:108,ch*.3);c.textAlign='center';c.lineJoin='round';const say=(t,y,z,col)=>{c.font=z+'px '+env.font;c.lineWidth=Math.max(4,z*.17);c.strokeStyle='#141a4e';c.strokeText(t,cw/2,y);c.fillStyle=col;c.fillText(t,cw/2,y)};
 if(q0.banT>0&&q0.ban){const a=clamp(q0.banT*1.6,0,1),w=Math.min(cw,fs*19),x0=(cw-w)/2,g=c.createLinearGradient(x0,0,x0+w,0),h=fs*(q0.ban2?2.3:1.6),q=q0.banHot?'120,16,20':'18,20,86';g.addColorStop(0,'rgba('+q+',0)');g.addColorStop(.25,'rgba('+q+',.78)');g.addColorStop(.75,'rgba('+q+',.78)');g.addColorStop(1,'rgba('+q+',0)');c.globalAlpha=a;c.fillStyle=g;c.fillRect(x0,by-fs*1.08,w,h);say(q0.ban,by,fs,q0.banHot?'#ffd0b8':'#ffffff');if(q0.ban2)say(q0.ban2,by+fs*.82,Math.round(fs*.6),'#ffe27a');c.globalAlpha=1}}
function thumb(ghost,T){
 if(stick){c.globalAlpha=.4;c.lineWidth=3;c.strokeStyle='#fff';c.beginPath();c.arc(stick.ox,stick.oy,46,0,TAU);c.stroke();c.globalAlpha=.65;c.fillStyle='#fff';c.beginPath();c.arc(stick.ox+stick.x*40,stick.oy+stick.y*40,19,0,TAU);c.fill();c.globalAlpha=1}
 else if(ghost){/* a ghost thumb shows the drag */const x=Math.max(120,cw*.2),yy=ch*.66,k=T%2.4,m=GFX.sm(clamp((k-.4)/.8,0,1))*(k<2?1:0);c.globalAlpha=.75;c.lineWidth=3;c.strokeStyle='#fff';c.setLineDash([3,8]);c.beginPath();c.arc(x,yy,46,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle='#fff';c.beginPath();c.arc(x+40*m,yy,19,0,TAU);c.fill();tri(x+84,yy,1,'#fff',.9);c.globalAlpha=1}}

addEventListener('keydown',e=>{if(!env.on())return;const k=e.key.toLowerCase();keys[k]=1;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(e.repeat||!env.fights())return;if(k===' ')dash();else if(k==='q'||k==='j')spin();else if(k==='e'||k==='k')rain()});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});addEventListener('blur',()=>{keys={};stick=null});
const lend=f=>(cx,...a)=>{c=cx;fit();f(...a)};
return{at,info,nth,fix,start,art,update,draw,pill:lend(pill),banner:lend(banner),thumb:lend(thumb),ball(cx,...a){c=cx;ball(...a)},vec(){steer();return mv},dash,spin,rain,down:pdown,move:pmove,up:pup,count,best,swordMul,canMerge,merge,mergeAll,allyCost,allyPow,snd,LANDS,BOSS,ALLY,SLOTC,LVMAX,RANK,RCOL,SWORD,SWORDD,
 get G(){return i},get P(){return P},get stick(){return stick},set joy(v){stick=v},release(){stick=null;keys={}},cool(){return P?{dash:clamp(P.dcd/(P.dmax||1),0,1),spin:clamp(P.scd/(P.smax||1),0,1),rain:clamp(P.rcd/(P.rmax||1),0,1)}:{}}}};
