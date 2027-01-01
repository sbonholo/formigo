/* Dragon: flights over the clouds, a game of its own on the home screen and the way from land to land in the Grand Quest. They come from Pedro's game Hatchfire: hatch tiny, eat everything, grow huge.
   The first time there is an egg. The dragon that hatches from it is the same one in both games: he breathes fire on his own, the player
   steers him (drag anywhere) and picks the moment for Swoop (dive at foes and eat them) and Fury (a river of fire).

     const F=Flight(env,kit)     env is what the main game shares, the same one as in battle.js; kit is battle.js itself (sounds, bars, thumb)
     F.nth(n)                    flight n of the Dragon game   F.at(L), F.info(L) is level L of the Grand Quest a flight, and which one
     F.start(q)                  builds the flight that nth or info gave             F.update(dt), F.draw(c)
     F.swoop() F.fury()          the two buttons                F.fix(raw) a clean copy of the saved part (save.dr)
     F.feed()                    one level for the dragon, paid with the same coins as everything else

   The foes are all creatures: nobody feeds people to a dragon here. New art: only art/dr_green.webp, the green body and heads (by Pedro's recolor.py); the wings are those of the red dragon. */
const Flight=(env,kit)=>{
'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,R=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],hyp=Math.hypot,snd=kit.snd,
 turn=(from,to)=>((to-from+Math.PI*3)%TAU+TAU)%TAU-Math.PI,
 rng=s=>{s=(s*1664525+1013904223)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const NAME='Moss',FIRE='#ff8a1f',LVMAX=20;
/* how big he is at each level of his. s size, r body, m where the mouth is, z how far back the picture steps */
const STAGE=[{l:1,n:'Hatchling',s:1.05,r:12,m:22,z:1},{l:3,n:'Fledgling',s:1.45,r:14,m:30,z:1.03},{l:6,n:'Young dragon',s:.82,r:17,m:52,z:1.1},{l:10,n:'Great dragon',s:1.02,r:20,m:66,z:1.2},{l:15,n:'Sky legend',s:1.24,r:23,m:81,z:1.3}];
const stage=l=>{let s=0;while(s<4&&l>=STAGE[s+1].l)s++;return s};

/* ---------- which flight: in the Grand Quest the first level of every land after the first ---------- */
const at=L=>L>10&&L%10===1;
/* foes of each land. k picture, tk kind, then hp, speed, hit, food, body, size and how they think */
const FOES={
 bat:{k:'bat',tk:'bat',hp:11,sp:84,d:7,xp:1,r:15,s:.84,ai:'chase'},vampire:{k:'vampire',tk:'bat',hp:18,sp:96,d:8,xp:1,r:16,s:.92,ai:'chase'},
 hornet:{k:'hornet',tk:'bee',hp:16,sp:70,d:9,xp:1.5,r:16,s:.98,ai:'dive'},crow:{k:'raven',tk:'x',hp:22,sp:76,d:9,xp:2,r:18,s:.74,ai:'dive'},stormcrow:{k:'stormcrow',tk:'x',hp:26,sp:86,d:10,xp:2,r:19,s:.78,ai:'dive'},
 spirit:{k:'spirit',tk:'ghost',hp:22,sp:62,d:8,xp:1.5,r:18,s:1,ai:'wave'},shade:{k:'shade',tk:'ghost',hp:26,sp:70,d:9,xp:2,r:18,s:1.05,ai:'wave'},
 frostwyrm:{k:'frostwyrm',tk:'dragon',hp:34,sp:72,d:9,xp:3,r:20,s:1,ai:'shoot',c:'#7fd8ff'},omega:{k:'omega',tk:'dragon',hp:36,sp:76,d:9,xp:3,r:20,s:1.02,ai:'shoot',c:'#ff7a2a'},skydragon:{k:'skydragon',tk:'dragon',hp:38,sp:80,d:9,xp:3,r:20,s:1.02,ai:'shoot',c:'#6aa8ff'},
 spit:{tk:'x',hp:26,sp:0,d:8,xp:3,r:20,s:1,ai:'spit'}};
const WAY={1:{ty:0,hz:'#d58fb4',e:[['bat',5],['hornet',3],['crow',2],['spit',1.4]],spit:['frog','#9be05a',1.15],boss:'fang'},
 2:{ty:2,hz:'#3f7ea6',e:[['bat',3],['spirit',4],['frostwyrm',2],['spit',1.6]],spit:['crystal','#7fd8ff',1],boss:'ice'},
 3:{ty:0,hz:'#7a45b8',e:[['shade',4],['vampire',4],['crow',3],['spit',1.4]],spit:['toad','#c07aff',1.15],boss:'reaper'},
 4:{ty:1,hz:'#7a2a12',e:[['vampire',5],['hornet',3],['omega',2.4],['spit',1.6]],spit:['lavagolem','#ff7a2a',1],boss:'ember'},
 5:{ty:3,hz:'#c9b9e6',e:[['hornet',4],['stormcrow',4],['skydragon',2.4],['spit',1.6]],spit:['titan','#ffd45a',1],boss:'gold'}};
const BOSS={
 fang:{n:'Old Fang',hp:620,r:42,k:'vampire',tk:'bat',s:2.7,c:'#ff5a6a',p:['charge','ring','call','charge'],call:'bat'},
 ice:{n:'The Ice Dragon',hp:780,r:50,dr:'sky',s:1.15,c:'#7fdcff',p:['breath','charge','fan','charge']},
 reaper:{n:'The Night Reaper',hp:900,r:46,k:'reaper',tk:'ghost',s:2.8,c:'#c07aff',p:['spiral','blink','call','charge','blink'],call:'shade'},
 ember:{n:'The Ember Dragon',hp:1000,r:54,dr:'red',s:1.25,c:'#ff7a2a',p:['breath','ring','charge','fan']},
 gold:{n:'The Golden Dragon',hp:1100,r:58,dr:'gold',s:1.35,c:'#ffd45a',p:['breath','charge','spiral','fan','charge']},
 queen:{n:'Queen Stinger',hp:1050,r:42,k:'queen',tk:'x',s:2.3,c:'#ffc43a',p:['fan','charge','call','ring'],call:'hornet'}};
/* i how far along, land where he flies to, T the archery level it pays as much as */
const mk=(i,land,o)=>{const w=WAY[land]||WAY[1],b=i>5&&i%4===2?'queen':w.boss;return Object.assign({i,land,W:kit.LANDS[land],way:w,boss:b,who:BOSS[b].n,name:kit.LANDS[land].n},o)};
const nth=n=>mk(n-1,1+(n-1)%5,{n,T:8+(n-1)*4}),info=L=>mk((L-11)/10|0,Math.floor((L-1)/10)%6,{L,T:L});
/* the saved part: lv his level, won flights won, ad how hard it is for this player, tut whether the hints are done */
function fix(raw){const b=raw&&typeof raw==='object'?raw:{},n=(v,d,a,z)=>{v=+v;return Number.isFinite(v)?clamp(v,a,z):d};return{n:Math.floor(n(b.n,1,1,1e6)),lv:Math.floor(n(b.lv,1,1,LVMAX)),won:Math.floor(n(b.won,0,0,1e6)),ad:n(b.ad,1,.6,2.6),tut:b.tut?1:0,hatched:b.hatched?1:0}}
const cost=()=>Math.round(250*Math.pow(1.27,env.save().dr.lv-1)/10)*10;
function feed(){const S=env.save(),c=cost();if(S.dr.lv>=LVMAX||S.coins<c)return false;S.coins-=c;S.dr.lv++;snd('chomp');snd('level');return true}

/* ---------- the view: the sky has no ground, x and y are simply places in it ---------- */
let cw=800,ch=390,dpr=1,U=1,VW=800,VH=400,zoom=1,T=0;const cam={x:0,y:0,sh:0};
function fit(){const v=env.view();cw=v.w;ch=v.h;dpr=v.dpr;U=Math.sqrt(cw*ch/(236000*zoom*zoom));VW=cw/U;VH=ch/U}
const TOP=-400,LOW=380,ISL=430;

/* ---------- the flight ---------- */
let i=null,P=null,slowT=0,slowK=1,stop=0,fine=1,slowN=0,seenAt=0;
const dmg=()=>10*(1+.13*(P.lv-1))*(1+.14*i.gs),rank=k=>i.pw[k]||0;
const POW={twin:{n:'Twin fire',i:'fire'},orbit:{n:'Fire ring',i:'star'},bolt:{n:'Lightning',i:'bolt'},nova:{n:'Frost burst',i:'ice'},bite:{n:'Big bite',i:'dragonp'},heart:{n:'Big heart',i:'heart'}};
const NEED=[9,17,27,1e9],LEN=()=>i.q.i?42:36;
function start(q,opt){const S=env.save(),d=S.dr,s=stage(d.lv),first=!d.hatched;zoom=STAGE[s].z;slowT=stop=0;slowK=1;kit.release();
 const own=1+.19*Math.min(16,d.won);/* foes grow with the flights he has won, so a newborn dragon always starts easy */
 i={q,W:q.W,t:0,ft:0,time:0,phase:first?'hatch':'fly',foes:[],sh:[],es:[],gems:[],drops:[],fx:[],num:[],arcs:[],dying:[],isl:new Map(),boss:null,spawnT:1.2,swarmT:15,bigT:22,kills:0,eaten:0,coins:0,pay:env.pay(q.T),hm:own*d.ad,bm:own*Math.pow(d.ad,.35),dm:(1+.15*Math.min(16,d.won))*Math.sqrt(d.ad),gs:0,gx:0,pw:{},cd:{},gates:null,hint:'',tut:!d.tut||!!(opt&&opt.hints),ban:'',ban2:'',banT:0};
 const max=Math.round(100*(1+.08*(d.lv-1)));P={lv:d.lv,st:s,x:30,y:first?36:-6,vx:0,vy:0,face:1,tilt:0,hp:max,max,sw:0,swcd:0,fury:0,beam:0,ba:0,inv:1.5,T:0,cast:0,fl:0,grow:0,sid:0,or:0,orb:[]};
 cam.x=first?0:60;cam.y=first?20:0;cam.sh=0;fit();FAR={};if(!first)say('To '+q.name+'!',q.who+' is on the way');env.hud()}
function art(q){const s=new Set(['hero','icons','pets1','pets2','pets3','dr_green','dr_red',GFX.ISH[q.way.ty],'puff1_a','puff1_l','puff2_a','puff2_l','puff3_a','puff3_l']),b=BOSS[q.boss];if(b.dr)s.add('dr_'+b.dr);return[...s]}
const say=(a,b,hot)=>{i.ban=a;i.ban2=b||'';i.banT=2.3;i.banHot=!!hot};

/* ---------- puffs, rings and numbers ---------- */
const calm=()=>env.save().rm,shake=v=>{if(!calm())cam.sh=Math.min(13,Math.max(cam.sh,v))};
function puff(x,y,vx,vy,t,r,c){if(i.fx.length<170*fine)i.fx.push({x,y,vx,vy,t,m:t,r,c})}
function burst(x,y,c,n,sp,r,t){n=Math.ceil(n*fine*(calm()?.5:1));for(let j=0;j<n;j++){const a=R(0,TAU),v=R(.25,1)*sp;puff(x,y,Math.cos(a)*v,Math.sin(a)*v,R(.5,1)*(t||.5),R(.5,1)*r,c)}}
const ring=(x,y,r,c,w,t)=>i.arcs.push({ring:1,x,y,r,c,w:w||8,t:t||.4,m:t||.4});
function word(x,y,v,c,big){if(!big&&i.crowd>2&&hyp(x-P.x,y-P.y)<80)return;if(i.num.length>26)i.num.shift();i.num.push({x:x+R(-8,8),y,v,c:c||'#fff',t:.7,b:big?1.5:1})}
function zap(x0,y0,x1,y1,c){const p=[[x0,y0]];for(let j=1;j<8;j++)p.push([mix(x0,x1,j/8)+R(-16,16),mix(y0,y1,j/8)+R(-10,10)]);p.push([x1,y1]);i.arcs.push({p,c,t:.22,m:.22})}

/* ---------- hits ---------- */
function hit(e,d,o){if(e.dead||e.safe>0)return;o=o||{};d*=R(.9,1.1);if(Math.random()<.06)d*=2;e.hp-=d;e.fl=.13;if(o.slow)e.slow=Math.max(e.slow||0,o.slow*(e.boss?.3:1));if(o.kx&&!e.boss&&e.sp){e.kx+=o.kx;e.ky+=o.ky}
 word(e.x,e.y-e.r-6,Math.round(d),o.c,o.big);if(!o.q)snd('hit');if(e.boss&&P.beam<=0)P.fury=Math.min(100,P.fury+d/e.max*150);if(e.hp<=0)die(e,o)}
function die(e,o){e.dead=true;i.kills++;snd('kill',Math.min(i.kills%13,12));burst(e.x,e.y,e.big?'#ffd45a':'#ffb46a',e.big?20:7,e.big?240:150,e.big?15:10);i.dying.push({e,t:.55,m:.55,vx:(o.kx||0)*.6+R(-40,40),vy:-130,a:0,w:R(-7,7)});if(i.dying.length>14)i.dying.shift();if(e.q){e.q.foe=null;e.q.dead=T}env.kill(e);
 if(o.eat){i.eaten++;P.hp=Math.min(P.max,P.hp+P.max*.022);snd('chomp',Math.min(i.eaten%10,10));if(!calm())stop=Math.max(stop,.03);word(e.x,e.y-26,pick(['Chomp!','Yum!','Crunch!','Gulp!']),'#8ff07a',1);P.cast=.2;env.hud()}
 if(e.boss)return bossDown(e);if(P.beam<=0)P.fury=Math.min(100,P.fury+3.4);
 const n=e.big?5:1,x=e.xp*(o.eat?1.5:1);for(let j=0;j<n;j++)gem(e.x+R(-10,10)*n*.6,e.y+R(-10,10)*n*.6,x/n);
 if(e.big){drop('chest',e.x,e.y)}else if(Math.random()<.3)drop('coin',e.x,e.y,.018);if(!e.big&&Math.random()<(P.hp<P.max*.4?.1:.025))drop('heart',e.x,e.y)}
function gem(x,y,v){if(i.gems.length>70){i.gems[Math.random()*70|0].v+=v;return}i.gems.push({x,y,v,vx:R(-50,50),vy:R(-90,-20),t:R(0,6),p:0,q:0})}
/* v of a coin: a share of what the level pays */
function drop(k,x,y,v){if(i.drops.length<60)i.drops.push({k,x,y,v:v||0,vx:R(-60,60),vy:R(-130,-50),t:0,p:0,q:0})}
function pay(v){i.cf=(i.cf||0)+v*i.pay;const n=Math.floor(i.cf);if(!n)return;i.cf-=n;i.coins+=n;env.coin(n);snd('coin')}
function hurt(d){if(P.inv>0||P.sw>0||P.beam>0||P.grow>0||i.gates||(i.phase!=='fly'&&i.phase!=='boss'))return;d*=i.dm*(i.tut&&i.q.i===0?.6:1);P.hp-=d;P.inv=.75;P.fl=.2;P.hurt=1;shake(7);snd('hurt');word(P.x,P.y-34,'-'+Math.round(d),'#ff8577',1);if(P.hp<=0)lose()}
function blast(x,y,r,d,o){for(const e of i.foes)if(!e.dead&&hyp(e.x-x,e.y-y)<r+e.r){const a=Math.atan2(e.y-y,e.x-x);hit(e,d,Object.assign({q:1,kx:Math.cos(a)*180,ky:Math.sin(a)*180},o))}}

/* ---------- growing: eat, fill the blue bar, then fly into one of two powers ---------- */
function food(v){i.gx+=v;if(i.gx<NEED[i.gs]||i.gates||i.phase==='won')return;i.gx=0;i.gs++;P.grow=.9;P.inv=2;const was=P.max;P.max=Math.round(P.max*1.1);P.hp=Math.min(P.max,P.hp+P.max-was+P.max*.25);snd('grow');shake(10);i.es=[];blast(P.x,P.y,230,dmg()*2);ring(P.x,P.y,250,FIRE,22,.7);ring(P.x,P.y,160,'#fff3c0',12,.5);burst(P.x,P.y,FIRE,26,320,18,.8);
 const ks=Object.keys(POW).filter(k=>rank(k)<2),a=ks.splice(Math.random()*ks.length|0,1)[0],b=ks.splice(Math.random()*ks.length|0,1)[0],y=clamp(P.y-6,TOP+70,LOW-70);i.gates={t:0,a:[{k:a,x:P.x-118,y},{k:b,x:P.x+118,y}]}}
function gates(dt){const g=i.gates;if(!g)return;g.t+=dt;if(P.grow>0)return;let q=g.a.find(z=>hyp(z.x-P.x,z.y-P.y)<36+STAGE[P.st].r);if(!q&&g.t>6)q=g.a[Math.abs(g.a[0].x-P.x)<Math.abs(g.a[1].x-P.x)?0:1];if(!q)return;
 i.gates=null;i.chosen=1;i.pw[q.k]=rank(q.k)+1;if(q.k==='heart'){P.max=Math.round(P.max*1.3);P.hp=P.max}P.inv=Math.max(P.inv,1);say(POW[q.k].n+(rank(q.k)>1?' 2':'')+'!','');i.banT=1.4;snd('level');ring(q.x,q.y,120,'#ffe27a',14,.5);burst(q.x,q.y,'#ffe27a',16,240,14,.6)}

/* ---------- islands: made from the place he flies to, so they are always there again ---------- */
function island(n){let q=i.isl.get(n);if(q)return q;const r=rng(n*7919+(i.q.i+1)*104729+17),w=[116,116,150,180][r()*4|0];q={i:n,x:n*ISL+r()*150,y:-150+r()*400,w,ty:i.q.way.ty,seed:r()*1e6|0,ph:r()*9,foe:null,dead:0};if(n===0){q.x=0;q.y=66;q.w=180;q.home=1}
 else if(r()<.42)q.chest={o:0};else if(r()<.45){const m=5+(r()*3|0);for(let k=0;k<m;k++)drop('coin',0,0,.012),Object.assign(i.drops[i.drops.length-1],{x:q.x+ISL*.5+(k-m/2)*30,y:clamp(q.y-150-Math.sin(k/(m-1)*Math.PI)*60,TOP+20,LOW-20),vx:0,vy:0,t:9,st:1})}i.isl.set(n,q);return q}
const iy=q=>q.y+Math.sin(T*.8+q.ph)*4;
function freeIsland(){const c=Math.round(P.x/ISL),l=[];for(let n=c-2;n<=c+2;n++){const q=island(n);if(!q.home&&!q.foe&&Math.abs(q.x-P.x)<1000&&(Math.abs(q.x-cam.x)>VW/2-50||T-q.dead>9))l.push(q)}return l.length?pick(l):null}

/* ---------- foes come from the edges, mostly from ahead ---------- */
function edge(){const a=R(0,TAU),x=VW/2+50,y=VH/2+50;let dx=Math.cos(a)*x*1.5,dy=Math.sin(a)*y*1.5;dx=clamp(dx,-x,x);dy=clamp(dy,-y,y);if(Math.abs(dx)<x&&Math.abs(dy)<y)dx=x*Math.sign(dx||1);return[cam.x+dx,clamp(cam.y+dy,TOP-30,LOW+40)]}
function foe(k,x,y,big){const f=FOES[k];let q=null;if(!f.sp){q=freeIsland();if(!q)return foe(i.q.way.e[0][0],x,y,big);x=q.x;y=q.y}
 const m=i.hm*(big?6:1),e={k:f.k,ai:f.ai,tk:f.tk,x,y,hp:f.hp*m,max:f.hp*m,sp:f.sp*R(.9,1.12),d:f.d*(big?1.4:1),xp:f.xp*(big?6:1),r:f.r*(big?1.8:1),s:f.s*(big?1.8:1),c:f.c,face:1,T:R(0,9),t:R(.5,2),fl:0,big:!!big,kx:0,ky:0,m:0};
 if(q){q.foe=e;e.q=q;e.dx=R(-.2,.2)*q.w;const z=i.q.way.spit;e.k=z[0];e.c=z[1];e.s=z[2]*(big?1.6:1);e.puff=0}i.foes.push(e);return e}
function wpick(l){let s=l.reduce((a,b)=>a+b[1],0)*Math.random();for(const q of l)if((s-=q[1])<=0)return q[0];return l[0][0]}
function direct(dt){const n=i.foes.length,E=i.q.way.e;
 if(i.phase==='fly'){i.ft+=dt;const cap=Math.min(24,9+i.q.i*1.5+i.ft*.28);i.spawnT-=dt;if(i.spawnT<=0){i.spawnT=Math.max(.3,.85-i.q.i*.06-i.ft*.011);if(n<cap){let k=wpick(E.filter((e,j)=>j===0||i.ft>j*6));if(FOES[k].ai==='shoot'&&i.foes.filter(e=>e.ai==='shoot').length>=2+Math.min(3,i.q.i))k=E[0][0];foe(k,...edge())}}
  i.swarmT-=dt;if(i.swarmT<=0){i.swarmT=16;const c=6+Math.min(5,i.q.i),s=Math.random()<.5?-1:1;for(let j=0;j<c&&i.foes.length<28;j++)foe(E[0][0],cam.x+s*(VW/2+60+(j%3)*44),clamp(P.y+(j-c/2)*36,TOP,LOW))}
  i.bigT-=dt;if(i.bigT<=0){i.bigT=99;foe(E[0][0],...edge(),true)}
  if(i.ft>=LEN()&&!i.gates)bossIn()}
 else if(i.phase==='boss'){i.spawnT-=dt;if(i.spawnT<=0){i.spawnT=1.8;if(n<7)foe(E[0][0],...edge())}}}

/* ---------- the one who guards the way ---------- */
function bossIn(){const b=BOSS[i.q.boss];i.phase='boss';for(const e of i.foes)if(!e.dead&&!e.big){e.dead=true;burst(e.x,e.y,'#ffffff',4,90,8);gem(e.x,e.y,e.xp*.5);if(e.q)e.q.foe=null}i.es=[];const s=P.face||1;
 const e={boss:1,B:b,k:b.k,tk:b.tk,x:P.x+s*(VW/2+130),y:clamp(P.y-40,-200,200),hp:b.hp*i.bm,max:b.hp*i.bm,sp:70,d:13,r:b.r,s:b.s,xp:0,face:-s,T:0,t:1.6,fl:0,kx:0,ky:0,pi:0,act:null,at:0,rot:0,cast:0,safe:1.2};i.boss=e;i.foes.push(e);say(b.n,'guards the way',1);snd('roar');shake(10);env.hud()}
function bossDown(e){i.boss=null;if(!calm()){slowT=1.3;slowK=.25}shake(16);snd('boom');snd('win');i.es=[];for(const f of i.foes)if(!f.dead){f.dead=true;burst(f.x,f.y,'#ffffff',4,90,8)}for(let j=0;j<4;j++){burst(e.x+R(-50,50),e.y+R(-50,50),pick(['#ffd45a','#ff8a3a','#fff3c0']),14,400,22,1.1);ring(e.x,e.y,120+j*80,e.B.c,20,.5+j*.15)}for(let j=0;j<14;j++)drop('coin',e.x+R(-60,60),e.y+R(-60,60),.012);win()}
function shot(x,y,a,s,c,r,k,d){if(i.es.length<130)i.es.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:r||7,c,k:k||'orb',t:7,d:d||8,a})}
function bossAI(e,dt){const b=e.B,dx=P.x-e.x,dy=P.y-e.y,an=Math.atan2(dy,dx),mad=e.hp<e.max*.5,sp=1+(mad?.25:0),c=b.c;e.safe=Math.max(0,e.safe-dt);
 if(!e.act||e.act.k!=='charge'||e.at<.7)e.face=dx>0?1:-1;
 if(!e.act){/* drift near the player, then choose */const tx=P.x-e.face*215,ty=P.y-50+Math.sin(e.T*1.3)*60;e.x+=clamp(tx-e.x,-1,1)*95*sp*dt*Math.min(1,Math.abs(tx-e.x)/40);e.y+=clamp(ty-e.y,-1,1)*70*dt*Math.min(1,Math.abs(ty-e.y)/40);e.rot*=.9;e.cast=0;if((e.t-=dt*sp)<=0){e.act={k:b.p[e.pi++%b.p.length],n:0,a:an};e.at=0;if(e.act.k==='charge')snd('warn')}return}
 const a=e.act;e.at+=dt;const t=e.at,mx=e.x+e.face*e.r*.8,my=e.y-(b.dr?10:0),aim=()=>Math.atan2(P.y-my,P.x-mx);let end=0;e.cast=.2;
 const every=(d,n,f)=>{while(a.n<n&&t>.45+a.n*d){f(a.n);a.n++}end=.45+n*d+.35};
 switch(a.k){
 case'charge':if(t<.7){e.x-=Math.cos(a.a)*50*dt;e.y-=Math.sin(a.a)*50*dt;if(t<.45)a.a=an}else if(t<1.3){e.x+=Math.cos(a.a)*700*dt;e.y=clamp(e.y+Math.sin(a.a)*700*dt,TOP+40,LOW-50);e.rot=clamp(Math.sin(a.a),-.5,.5)*e.face;if(Math.random()<.7)puff(e.x+R(-30,30),e.y+R(-30,30),0,0,.4,26,c)}else e.rot*=.85;end=1.8;break;
 case'ring':every(.6/sp,mad?3:2,n=>{snd('nova');for(let j=0;j<12;j++)shot(e.x,my,j/12*TAU+n*.26,125+n*20,c,8)});break;
 case'fan':every(.45/sp,mad?4:3,()=>{snd('shot');for(let j=-2;j<=2;j++)shot(mx,my,aim()+j*.22,205,c,7)});break;
 case'spiral':every(.1,mad?32:25,n=>{if(n%3===0)snd('shot');for(let j=0;j<2;j++)shot(e.x,my,n*.29+j*Math.PI,140,c,7)});break;
 case'breath':every(.07,mad?28:22,n=>{if(n%4===0)snd('shot');const w=aim();a.b=a.b==null?w:a.b+clamp(turn(a.b,w),-.045,.045);shot(mx,my,a.b+R(-.13,.13),R(200,255),c,R(8,12),'fire')});break;
 case'call':every(.14,mad?8:6,()=>{if(i.foes.length<20)foe(b.call,e.x+R(-60,60),e.y+R(-60,60));burst(e.x,e.y,c,3,120,12)});break;
 case'blink':if(t>.4&&!a.n){a.n=1;burst(e.x,e.y,c,22,260,20);const q=R(0,TAU);e.x=P.x+Math.cos(q)*215;e.y=clamp(P.y+Math.sin(q)*160,-330,300);burst(e.x,e.y,c,22,260,20);snd('nova')}if(t>.95&&a.n===1){a.n=2;for(let j=0;j<14;j++)shot(e.x,e.y,j/14*TAU,160,c,8);snd('shot')}end=1.3}
 if(end&&t>end){e.act=null;e.t=mad?.8:1.25}}

/* ---------- how the others think ---------- */
function think(e,dt){e.T+=dt;e.fl=Math.max(0,e.fl-dt);let k=1;if(e.slow>0){e.slow-=dt;k=.45}if(e.boss)return bossAI(e,dt*(k<1?.75:1));const dx=P.x-e.x,dy=P.y-e.y,D=hyp(dx,dy)||1,ux=dx/D,uy=dy/D;e.t-=dt*k;
 if(e.sp){e.x+=e.kx*dt;e.y+=e.ky*dt;const f=Math.pow(.003,dt);e.kx*=f;e.ky*=f}const mv=(x,y,s)=>{e.x+=x*s*k*dt;e.y+=y*s*k*dt};
 switch(e.ai){
 case'chase':mv(ux,uy,e.sp);break;
 case'wave':{const w=Math.sin(e.T*2.6)*1.1;mv(ux-uy*w,uy+ux*w,e.sp);break}
 case'dive':if(e.m===0){mv(ux,uy,D>210?e.sp*1.3:e.sp*.35);if(D<290&&e.t<=0){e.m=1;e.t=.55;e.a=Math.atan2(dy,dx)}}else if(e.m===1){e.a=Math.atan2(dy,dx);if(e.t<=0){e.m=2;e.t=.6;snd('dash')}}else{mv(Math.cos(e.a),Math.sin(e.a),400);if(e.t<=0){e.m=0;e.t=R(1.3,2.6)}}break;
 case'shoot':if(D>235)mv(ux,uy,e.sp);else if(D<150)mv(-ux,-uy,e.sp*.8);else mv(-uy*.7,ux*.7,e.sp*.7);if(e.t<=0&&D<430){e.t=R(2.2,3.2);e.cast=.3;shot(e.x+ux*20,e.y,Math.atan2(dy,dx),175,e.c,8,'fire');snd('shot')}break;
 /* sits on an island, puffs up for half a second, then spits */
 case'spit':e.x=e.q.x+e.dx;e.y=iy(e.q)-18*e.s;if(D<480){e.puff=clamp(1-e.t/.55,0,1);if(e.t<=0){e.t=R(2.1,3);const a=Math.atan2(dy+8,dx);shot(e.x+Math.cos(a)*16,e.y-8+Math.sin(a)*16,a,230,e.c,7);burst(e.x,e.y-8,e.c,3,90,8);snd('arrow')}}else{e.puff=0;e.t=Math.max(e.t,1)}}
 if(Math.abs(dx)>8)e.face=dx>0?1:-1;
 if(e.sp&&D>Math.max(VW,VH)*.5+330){const [x,y]=edge();e.x=x;e.y=y}else if(!e.sp&&D>1300){e.dead=true;e.gone=1;e.q.foe=null}}
/* they may touch him but never sit on top of him, and they keep a little room between them (found in the Hatchfire work) */
function room(dt){const F=i.foes,rad=STAGE[P.st].r;let n=0;for(const e of F){if(e.dead||e.boss||!e.sp)continue;const dx=e.x-P.x,dy=e.y-P.y,D=hyp(dx,dy)||1,m=e.r*.82+rad*.8-1;if(D<95+rad)n++;if(P.sw<=0&&D<m){const k=(m-D)/D;e.x+=(dx||.1)*k;e.y+=dy*k}}i.crowd=(i.crowd||0)+(n-(i.crowd||0))*Math.min(1,dt*6);
 for(let a=0;a<F.length;a++){const p=F[a];if(!p.sp||p.boss||p.dead)continue;for(let b=a+1;b<F.length;b++){const q=F[b];if(!q.sp||q.boss||q.dead)continue;const m=(p.r+q.r)*.95,dx=p.x-q.x;if(dx>m||dx<-m)continue;const dy=p.y-q.y;if(dy>m||dy<-m)continue;const d=Math.sqrt(dx*dx+dy*dy)||1;if(d<m){const k=(m-d)*.35/d;p.x+=dx*k;p.y+=dy*k;q.x-=dx*k;q.y-=dy*k}}}}

/* ---------- the dragon ---------- */
const ready=()=>i&&P&&(i.phase==='fly'||i.phase==='boss')&&P.grow<=0;
function swoop(){if(!ready()||P.swcd>0)return;const v=kit.vec();let x=v.x,y=v.y;if(hyp(x,y)<.2){x=P.face;y=0}const h=hyp(x,y);P.sx=x/h;P.sy=y/h;P.sw=.25;P.swcd=P.smax=2*(rank('bite')?.8:1);P.sid++;if(Math.abs(P.sx)>.1)P.face=P.sx>0?1:-1;i.used=1;snd('swoop');shake(3)}
function fury(){if(!ready()||P.fury<100||P.beam>0)return;P.beam=3.4;P.fury=0;P.inv=1;i.big=1;snd('roar');shake(12);say('Dragon fury!','');i.banT=1.1;ring(P.x,P.y,220,FIRE,20,.6)}
function near(x,y,r,not){let b=null,d=r*r;for(const e of i.foes){if(e.dead||e.safe>0||not&&not.has(e))continue;const q=(e.x-x)**2+(e.y-y)**2-(e.boss?e.r*e.r:0);if(q<d){d=q;b=e}}return b}
const big=()=>1+.1*i.gs,mouth=()=>[P.x+P.face*STAGE[P.st].m*big(),P.y-(P.st>1?9*STAGE[P.st].s:4)];
function fly(dt){const v=kit.vec(),hold=P.grow>0||i.phase==='hatch',x=hold?0:v.x,y=hold?0:v.y,q=1-Math.pow(.0009,dt),sp=212*(P.beam>0?.8:1);if(hyp(x,y)>.3)i.moved=(i.moved||0)+dt;P.vx+=(x*sp-P.vx)*q;P.vy+=(y*sp-P.vy)*q;
 if(P.sw>0){P.sw-=dt;const s=820+P.st*30;P.vx=P.sx*s;P.vy=P.sy*s;puff(P.x-P.sx*20+R(-8,8),P.y-P.sy*20+R(-8,8),-P.sx*60,-P.sy*60,.35,18+P.st*5,FIRE);if(P.sw<=0){P.inv=Math.max(P.inv,.2);P.vx*=.3;P.vy*=.3}}
 P.x+=P.vx*dt;P.y=clamp(P.y+P.vy*dt,TOP,LOW);P.swcd=Math.max(0,P.swcd-dt);P.inv-=dt;P.fl=Math.max(0,P.fl-dt);P.cast-=dt;P.grow-=dt;P.T+=dt*(1+hyp(P.vx,P.vy)/260)}
function weapons(dt){const D=dmg(),c=i.cd,tick=(k,t)=>{c[k]=(c[k]==null?.4:c[k])-dt;if(c[k]>0)return false;c[k]=Math.max(0,c[k]+t);return true},tg=near(P.x,P.y,420+P.st*20);
 if(P.sw<=0&&P.beam<=0){if(tg&&Math.abs(tg.x-P.x)>14)P.face=tg.x>P.x?1:-1;else if(!tg&&Math.abs(P.vx)>30)P.face=P.vx>0?1:-1}
 if(P.beam>0){P.beam-=dt;P.cast=.2;const [mx,my]=mouth(),a=tg?Math.atan2(tg.y-my,tg.x-mx):P.face>0?0:Math.PI;P.ba+=clamp(turn(P.ba,a),-3.6*dt,3.6*dt);P.face=Math.cos(P.ba)>=0?1:-1;P.bt=(P.bt||0)-dt;const ca=Math.cos(P.ba),sa=Math.sin(P.ba),in_=(o,w)=>{const x=o.x-mx,y=o.y-my,l=x*ca+y*sa;return l>-20&&l<620&&Math.abs(-x*sa+y*ca)<w};if(P.bt<=0){P.bt=.1;for(const e of i.foes)if(!e.dead&&in_(e,34+e.r+P.st*5))hit(e,D*(e.boss?.75:1.3),{c:'#ffd23a',q:1,kx:ca*40,ky:sa*40});i.es=i.es.filter(s=>!in_(s,44));shake(4);snd('shot')}return}
 P.ba=P.face>0?0:Math.PI;
 if(tg&&tick('fire',.44)){const n=1+rank('twin'),[mx,my]=mouth(),a=Math.atan2(tg.y-my,tg.x-mx);P.cast=.16;snd('shot');for(let j=0;j<n;j++)i.sh.push({k:'fire',x:mx,y:my,a:a+(j-(n-1)/2)*.15,s:430,r:7.5+P.st*1.3+i.gs,d:D,p:rank('twin')>1?1:0,t:1.1,h:new Set()})}
 /* big enough to ride: the archer sits on his back and shoots too */
 if(P.st>1&&tg&&tick('bow',1.15)){const x=P.x,y=P.y-34*STAGE[P.st].s;i.rec=.18;i.sh.push({k:'arrow',x,y,a:Math.atan2(tg.y-y,tg.x-x),s:560,r:7,d:D*1.1,p:1,t:.9,h:new Set()});snd('arrow')}
 P.orb=[];if(rank('orbit')){const l=rank('orbit'),n=2+l;P.or+=dt*2.6;for(let j=0;j<n;j++){const a=P.or+j/n*TAU,r=62+8*l+P.st*9;P.orb.push([P.x+Math.cos(a)*r,P.y+Math.sin(a)*r])}for(const e of i.foes){if(e.dead||(e.oh||0)>T)continue;for(const o of P.orb)if(hyp(e.x-o[0],e.y-o[1])<e.r+13){e.oh=T+.36;hit(e,D*(.7+.25*l),{kx:(e.x-P.x)*1.2,ky:(e.y-P.y)*1.2});break}}}
 if(rank('bolt')&&tg&&tick('bolt',2.1)){const l=rank('bolt'),L=i.foes.filter(e=>!e.dead&&!(e.safe>0)&&hyp(e.x-P.x,e.y-P.y)<440);for(let j=0;j<1+l&&L.length;j++){const e=L.splice(Math.random()*L.length|0,1)[0];zap(e.x+R(-60,60),e.y-400,e.x,e.y,'#ffe98a');hit(e,D*(1.9+.6*l),{c:'#fff27a',q:1});burst(e.x,e.y,'#ffe98a',6,160,12)}snd('zap')}
 if(rank('nova')&&tick('nova',4.6)){const l=rank('nova'),r=105+28*l;ring(P.x,P.y,r,'#8fe4ff',26,.45);burst(P.x,P.y,'#c8f2ff',12,r*2,12,.45);blast(P.x,P.y,r,D*(1+.5*l),{slow:2.4,c:'#a8ecff'});snd('nova')}}

/* ---------- one step ---------- */
function update(dt0){if(!i)return;let dt=dt0;if(slowT>0){slowT-=dt;dt*=slowK}if(stop>0){stop-=dt0;dt*=.08}
 /* an old phone: fewer puffs and a slightly smaller picture when it stays under 24 frames a second */
 {const q=performance.now(),d=q-seenAt;seenAt=q;if(d>42&&d<250){if(++slowN>45){fine=Math.max(.4,fine*.8);slowN=0;env.slow()}}else if(slowN>0)slowN--}
 T+=dt;i.t+=dt;i.banT=Math.max(0,i.banT-dt);i.rec=Math.max(0,(i.rec||0)-dt);fly(dt);
 if(i.phase==='hatch')hatch();else if(i.phase==='fly'||i.phase==='boss')i.time+=dt;
 /* while he picks a power the sky nearly stands still */
 gates(dt);if(i.gates)dt*=.12;
 if(i.phase==='fly'||i.phase==='boss'){weapons(dt);direct(dt)}
 const rad=STAGE[P.st].r*big();for(const e of i.foes){if(e.dead)continue;think(e,dt);if(e.dead)continue;const D=hyp(e.x-P.x,e.y-P.y);if(P.sw>0&&e.sw!==P.sid&&D<e.r+rad+22+rank('bite')*8){e.sw=P.sid;hit(e,dmg()*(3.2+1.4*rank('bite')),{eat:1,big:1,kx:P.sx*260,ky:P.sy*260,c:'#8ff07a'})}else if(D<e.r*.82+rad*.8)hurt(e.d)}
 room(dt);i.foes=i.foes.filter(e=>!e.dead);
 for(const s of i.sh){s.t-=dt;s.x+=Math.cos(s.a)*s.s*dt;s.y+=Math.sin(s.a)*s.s*dt;for(const e of i.foes){if(e.dead||s.h.has(e)||e.safe>0)continue;if(hyp(e.x-s.x,e.y-s.y)<e.r+s.r){s.h.add(e);hit(e,s.d,{kx:Math.cos(s.a)*50,ky:Math.sin(s.a)*50});puff(s.x,s.y,0,0,.18,s.r*2.6,s.k==='fire'?FIRE:'#fff3c0');if(s.p--<=0){s.t=0;break}}}}i.sh=i.sh.filter(s=>s.t>0);
 for(const s of i.es){s.t-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const D=hyp(s.x-P.x,s.y-P.y);if(D<s.r*.8+rad*.72){if(P.sw>0||P.beam>0){s.t=0;burst(s.x,s.y,s.c,3,90,8)}else if(P.inv<=0){hurt(s.d);s.t=0}}if(D>1000)s.t=0}i.es=i.es.filter(s=>s.t>0);
 collect(dt);effects(dt);hints(dt);
 if(i.phase==='won'||i.phase==='lost'){i.end-=dt0;if(i.end<=0&&!i.over){i.over=1;env.over(i.phase==='won')}}}
function collect(dt){const all=i.phase==='won',mag=92+P.st*8;let got=0;const pull=(d,s0)=>{const dx=P.x-d.x,dy=P.y-d.y,D=hyp(dx,dy)||1,s=s0+(d.q+=dt*900);d.x+=dx/D*Math.min(D,s*dt);d.y+=dy/D*Math.min(D,s*dt)};
 for(const g of i.gems){g.t+=dt;const D=hyp(P.x-g.x,P.y-g.y);if(all||D<mag)g.p=1;if(g.p){pull(g,260);if(D<22){got+=g.v;g.v=0;snd('gem',i.gi=(i.gi||0)+1)}}else{const k=Math.pow(.05,dt);g.vx*=k;g.vy*=k;g.x+=g.vx*dt;g.y+=g.vy*dt}}i.gems=i.gems.filter(g=>g.v>0&&Math.abs(g.x-P.x)<1200);
 for(const d of i.drops){d.t+=dt;const D=hyp(P.x-d.x,P.y-d.y);if(!d.st){const k=Math.pow(.05,dt);d.vx*=k;d.vy*=k;d.x+=d.vx*dt;d.y+=d.vy*dt}if(d.t>.5&&(D<mag*1.1||all&&!d.st))d.p=1;if(d.p&&d.k!=='chest')pull(d,300);if(D<26+(d.k==='chest'?22:0)&&d.t>.35){d.got=1;if(d.k==='coin')pay(d.v);else if(d.k==='heart'){P.hp=Math.min(P.max,P.hp+P.max*.3);word(P.x,P.y-30,'Yum! Health','#8ff07a',1);snd('heart')}else chest(d.x,d.y)}}i.drops=i.drops.filter(d=>!d.got&&Math.abs(d.x-P.x)<1400);
 const c=Math.round(P.x/ISL);for(let n=c-3;n<=c+3;n++){const q=island(n);if(q.chest&&!q.chest.o&&hyp(P.x-(q.x-q.w*.18),P.y-(iy(q)-16))<48+STAGE[P.st].r){q.chest.o=1;chest(q.x-q.w*.18,iy(q)-20)}}if(got)food(got)}
function chest(x,y){snd('merge',1);shake(4);burst(x,y,'#ffd45a',16,240,14,.7);for(let j=0;j<6;j++)drop('coin',x,y,.012);if(P.hp<P.max*.6)drop('heart',x,y)}
function effects(dt){for(const p of i.fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const k=Math.pow(.08,dt);p.vx*=k;p.vy*=k}i.fx=i.fx.filter(p=>p.t>0);for(const n of i.num){n.t-=dt;n.y-=42*dt}i.num=i.num.filter(n=>n.t>0);for(const a of i.arcs)a.t-=dt;i.arcs=i.arcs.filter(a=>a.t>0);for(const d of i.dying){d.t-=dt;d.vy+=520*dt;d.e.x+=d.vx*dt;d.e.y+=d.vy*dt;d.a+=d.w*dt}i.dying=i.dying.filter(d=>d.t>0)}
/* the very first time: the egg on the archer's island cracks open */
function hatch(){const t=i.t,y=iy(island(0))-20;P.x=34;P.y=y-8;P.inv=9;if(!i.h1&&t>.2){i.h1=1;say('The egg is moving...','');i.banT=1.9}if(!i.h2&&t>1.3){i.h2=1;snd('thud');burst(34,y,'#fff3c0',5,90,8)}if(!i.h3&&t>2.3){i.h3=1;snd('merge',2);snd('grow');shake(8);burst(34,y,'#ffd76a',26,260,14,.8);ring(34,y,150,'#ffe49a',18,.7);env.save().dr.hatched=1;say('Hello, '+NAME+'!','Your dragon flies you to '+i.q.name)}
 if(t>4.3){i.phase='fly';P.inv=1.5;P.vy=-120;env.hud()}}
/* four hints in the first flight, each until it is done */
function hints(dt){if(!i.tut||i.phase==='hatch'||i.phase==='won'||i.phase==='lost'){i.hint='';return}const touch=env.touch();let h='';
 if(i.gates)h='Fly into the power you want.';else if((i.moved||0)<1)h=touch?'Drag anywhere to fly. '+NAME+' breathes fire on his own.':'Fly with the arrow keys or drag. '+NAME+' breathes fire on his own.';
 else if(!i.used){if(near(P.x,P.y,300))h=touch?'Tap Swoop to dive at them and eat them!':'Press Space to dive at them and eat them!'}
 else if(P.fury>=100)h=touch?'Fury is full. Tap it!':'Fury is full. Press E!';
 else if(i.gs<1){h='Pick up the blue gems to grow.'}i.hint=h}
function win(){i.phase='won';i.end=2.8;P.inv=99;P.beam=0;const S=env.save(),d=S.dr,f=P.hp/P.max;d.won++;d.tut=1;d.ad=clamp(d.ad*(f>.7?1.1:f>.45?1.05:f<.25?.96:1),.6,2.6);const was=stage(d.lv);if(d.lv<LVMAX)d.lv++;i.up=d.lv;i.newStage=stage(d.lv)>was?STAGE[stage(d.lv)].n:'';for(const q of i.drops)if(q.k==='coin'&&!q.st){pay(q.v);q.got=1}
 i.bonus=Math.round(i.pay*.6);env.coin(i.bonus);i.coins+=i.bonus;say('You made it!','Welcome to '+i.q.name);env.won({clean:!P.hurt});env.hud()}
function lose(){P.hp=0;i.phase='lost';i.end=1.7;if(!calm()){slowT=1.3;slowK=.3}burst(P.x,P.y,FIRE,26,260,18,1);snd('lose');const d=env.save().dr;d.ad=Math.max(.6,d.ad*.84);env.lost()}

/* ---------- drawing ---------- */
let c=null,FAR={};const KINDS=[['isl_g3','isl_g1','isl_g2'],['isl_l2','isl_l0','isl_l1'],['isl_i2','isl_i1','isl_i0'],['isl_c2','castle','isl_c1']];
function farPic(ty,n,hz){const k=ty+'_'+n;if(FAR[k])return FAR[k];const f=GFX.F[KINDS[ty][n]],q=f&&GFX.S[f[0]];if(!q||!q.ok)return null;const o=GFX.cvsOf(260,Math.round(f[4]*260/f[3])),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(q.im,f[1],f[2],f[3],f[4],0,0,o.width,o.height);g.globalCompositeOperation='source-atop';g.globalAlpha=.58;g.fillStyle=hz;g.fillRect(0,0,o.width,o.height);return FAR[k]=o}
const GEM=(()=>{let o=null;return()=>{if(o)return o;o=GFX.cvsOf(64,80);const g=o.getContext('2d');g.scale(2,2);const q=(p,f)=>{g.beginPath();p.forEach((a,j)=>j?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1]));g.closePath();g.fillStyle=f;g.fill()};q([[16,3],[27,17],[16,36],[5,17]],'#4fc8ff');g.lineWidth=2.4;g.strokeStyle='#0a1038';g.stroke();g.globalAlpha=.75;q([[16,5],[20,17],[16,33],[7,17]],'#e8fdff');g.globalAlpha=1;q([[20,17],[25,17],[16,33]],'#1670c8');return o}})();
const EGG=(()=>{let o=null;return()=>{if(o)return o;o=GFX.cvsOf(160,200);const g=o.getContext('2d');g.scale(2,2);const r=g.createRadialGradient(30,34,4,40,52,54);r.addColorStop(0,'#f6ffe0');r.addColorStop(.4,'#9fdc6a');r.addColorStop(1,'#2f8a44');g.beginPath();g.moveTo(40,4);g.bezierCurveTo(66,6,76,46,74,64);g.bezierCurveTo(72,104,8,104,6,64);g.bezierCurveTo(4,46,14,6,40,4);g.fillStyle=r;g.fill();g.lineWidth=4;g.strokeStyle='#123a2a';g.stroke();g.clip();g.fillStyle='rgba(255,170,60,.6)';for(const [x,y,s] of [[24,62,9],[50,36,7],[58,70,11],[36,86,8],[30,24,5]]){g.beginPath();g.ellipse(x,y,s,s*1.2,.3,0,TAU);g.fill()}return o}})();
const ball=(x,y,r,col)=>kit.ball(c,x,y,r,col);
function sky(x,y){const im=GFX.sky(i.W.sky);c.setTransform(dpr,0,0,dpr,0,0);if(!im){c.fillStyle=i.q.way.hz;c.fillRect(0,0,cw,ch);return}const h=Math.max(ch*1.16,cw*1.02/1.778),w=h*1.7778,t=-(h-ch)*clamp(.62+y*.0005,.1,1);let l=-((x*.05*(h/500))%(w*2));if(l>0)l-=w*2;for(let n=0;n<5;n++,l+=w){if(l>cw||l+w<0)continue;if(n%2){c.save();c.translate(l+w,0);c.scale(-1,1);c.drawImage(im,0,t,w+1,h);c.restore()}else c.drawImage(im,l,t,w+1,h)}}
function clouds(f,n,sc,al,yo,seed){const C=i.W.c,span=VW+700;for(let k=0;k<n;k++){const q=(k*.618+seed)%1,u=q+k/n-(cam.x*f+T*7*f)/span,x=(((u%1)+1)%1-.5)*span,y=yo+((k*.37+seed)%1-.5)*220-cam.y*f,p=GFX.puff(1+k%3,C[0],C[1]);if(p){c.globalAlpha=al;const w=480*sc*(.8+q*.5);c.drawImage(p,x-w/2,y-w/4,w,w/2)}}c.globalAlpha=1}
function rider(z,y){const S=env.save(),b=env.bow(),tg=i.boss||null,a={x:-2,y,face:P.face,ang:P.face>0?-.1:Math.PI+.1,big:z*.66,draw:i.rec>0?0:.7,nock:i.rec<=0,rec:i.rec||0,flinch:0,jy:0,off:3,rot:0};if(tg)a.ang=Math.atan2(tg.y-P.y,tg.x-P.x);if(Math.cos(a.ang)*P.face<.2)a.ang=P.face>0?-.1:Math.PI+.1;GFX.human(c,a,{look:S.skin||'ranger',T:P.T,wind:30*P.face,player:true,bow:b.i,glow:b.glow,fl:b.fl,ar:S.up.armor})}
/* one dragon in any of his five sizes: his first two are the little green pet, then the big one */
function drake(x,y,s,o){const q=STAGE[s],k=o.k||1;c.save();c.translate(x,y);c.rotate(o.tilt||0);
 if(s<2){const p={x:0,y:0},a={k:'dragon',tk:'dragon',T:o.T,s:q.s*k,face:o.face,noShadow:1};GFX.pet(c,p,a);if(o.fl>0){c.globalCompositeOperation='lighter';c.globalAlpha=.8;GFX.pet(c,p,a);c.globalCompositeOperation='source-over';c.globalAlpha=1}if(o.cast>0)GFX.light(c,o.face*q.m*k,-4,17,FIRE,.9)}
 else{const z=q.s*k;if(s>2)GFX.light(c,0,0,110*z,FIRE,.2+.05*Math.sin(o.T*3));GFX.dragon(c,{x:0,y:46*z,big:z,face:o.face,rot:0,cast:o.cast,flinch:o.fl>0?.12:0},{T:o.T,v:'green',sp:1.1,fire:FIRE});if(o.rider)rider(z,-6*z)}c.restore()}
function drawFoe(e){GFX.px=U*dpr;
 if(e.B&&e.B.dr)return GFX.dragon(c,{x:e.x,y:e.y+46*e.s,big:e.s,face:e.face,rot:e.rot||0,cast:e.cast,flinch:e.fl},{T:e.T,v:e.B.dr,sp:.7,fire:e.B.c});
 const o={k:e.k,tk:e.tk,T:e.T,s:e.s*(e.m===1?1.12:1+.22*(e.puff||0)),face:e.face,noShadow:1},p={x:e.x,y:e.y+(e.q&&!e.dead?18*e.s:0)};if(e.boss||e.big||e.m===1)GFX.light(c,e.x,e.y,e.r*2.1,e.big?'#ffcf4a':e.boss?e.B.c:'#ff4a3a',.55);if(e.boss){c.save();c.translate(e.x,e.y);c.rotate(e.rot||0);p.x=p.y=0}GFX.pet(c,p,o);if(e.fl>0){c.globalCompositeOperation='lighter';c.globalAlpha=.75*Math.min(1,e.fl/.13);GFX.pet(c,p,o);c.globalCompositeOperation='source-over';c.globalAlpha=1}if(e.boss)c.restore();if(e.slow>0)GFX.soft(c,e.x,e.y,e.r*1.5,e.r*1.4,'#9fe8ff',.35)}
function beam(){const [x,y]=mouth(),len=620,k=Math.min(1,P.beam*3,(3.4-P.beam)*6),w=(38+P.st*7)*k*(1+.08*Math.sin(T*50));c.save();c.translate(x,y);c.rotate(P.ba);for(const [q,a,s] of [[2.1,.3,'255,138,31'],[1.3,.85,'255,138,31'],[.8,.95,'255,206,110'],[.4,1,'255,255,240']]){const g=c.createLinearGradient(0,0,len,0);g.addColorStop(0,'rgba('+s+','+a+')');g.addColorStop(.7,'rgba('+s+','+a*.8+')');g.addColorStop(1,'rgba('+s+',0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-w*q*.25);for(let j=1;j<=14;j++){const t=j/14;c.lineTo(t*len,-w*q*(.35+.65*t)*(1+.12*Math.sin(t*22-T*40+q)))}for(let j=14;j>=1;j--){const t=j/14;c.lineTo(t*len,w*q*(.35+.65*t)*(1+.12*Math.sin(t*19-T*37+q*2)))}c.lineTo(0,w*q*.25);c.fill()}for(let j=0;j<8;j++){const t=(T*2.6+j/8)%1,b=22+w*.6*t;c.globalAlpha=1-t;c.drawImage(GFX.blob(FIRE),t*len-b,Math.sin(j*2.4+T*9)*w*.6*t-b,b*2,b*2)}c.restore();GFX.light(c,x,y,60*k,FIRE,1);GFX.light(c,x,y,28*k,'#fffbe0',1)}
const icon=(n,x,y,px)=>{const f=GFX.F['ic_'+n],q=f&&GFX.S[f[0]];if(q&&q.ok)c.drawImage(q.im,f[1],f[2],f[3],f[4],x-px/2,y-px*f[4]/f[3]/2,px,px*f[4]/f[3])};
function draw(ctx){if(!i)return;c=ctx;c.save();const tint=GFX.tint,px=GFX.px;GFX.tint=i.W.tint;const q=STAGE[P.st],way=i.q.way;zoom+=((P.beam>0?1.06:1)*q.z*(i.boss?1.08:1)*(i.phase==='hatch'?.62:1)-zoom)*.03;if(i.phase==='hatch'&&i.t<.1)zoom=.62;fit();
 const lx=P.x+(i.phase==='hatch'?-34:clamp(P.vx*.22,-60,60)),hi=TOP-170+VH/2,lo=LOW+140-VH/2,ly=lo>hi?clamp(P.y+P.vy*.1,hi,lo):0;cam.x+=(lx-cam.x)*.09;cam.y+=(ly-cam.y)*.09;cam.sh*=.88;const s=cam.sh>.3?cam.sh:0,sx=R(-1,1)*s,sy=R(-1,1)*s,world=()=>c.setTransform(dpr*U,0,0,dpr*U,dpr*(cw/2+sx),dpr*(ch/2+sy)),tall=ch>cw;
 sky(cam.x,cam.y);world();GFX.px=dpr*U;
 /* far islands in the haze, two depths */
 for(const [f,z] of [[.16,.42],[.36,.72]]){const o=cam.x*f,g=VW<520?300:380;for(let n=Math.floor((o-VW/2-200)/g);n<=Math.ceil((o+VW/2+200)/g);n++){const h=rng(n*31+(z*1e3|0)+(i.q.i+1)*77),p=farPic(way.ty,h()*3|0,way.hz),x=n*g+h()*160-o,y=-150+h()*330-cam.y*f+Math.sin(T*.5+n)*4;if(p){const w=p.width*z*(.7+h()*.5);c.globalAlpha=f<.3?.9:1;c.drawImage(p,x-w/2,y,w,w*p.height/p.width)}}c.globalAlpha=1;if(f<.3)clouds(.24,tall?3:4,.62,.75,60,.13)}
 clouds(.55,tall?3:4,.9,.55,170,.57);c.translate(-cam.x,-cam.y);const L=cam.x-VW/2-60,Rr=cam.x+VW/2+60,Tp=cam.y-VH/2-60,Bt=cam.y+VH/2+60,vis=(o,m)=>o.x>L-(m||0)&&o.x<Rr+(m||0)&&o.y>Tp-(m||0)&&o.y<Bt+(m||0);
 for(const n of i.isl.values()){if(n.x<L-160||n.x>Rr+160)continue;const y=iy(n);GFX.island(c,n.x,y,n.w,n.ty,n.seed);if(n.chest)GFX.at(c,n.chest.o?'chest1':'chest0',n.x-n.w*.18,y+(n.chest.o?2:2+Math.sin(T*3+n.ph)*1.2),0,.72);if(n.home)home(n.x,y)}
 for(const g of i.gems)if(vis(g))c.drawImage(GEM(),g.x-8,g.y-10+Math.sin(T*4+g.t)*2,16,20);
 for(const d of i.drops)if(vis(d)){const b=Math.sin(T*4+d.x*.02)*2.5;if(d.k==='coin'){c.save();c.translate(d.x,d.y+b);c.scale(.55*Math.cos(T*3.4+d.x*.03)||.05,.55);GFX.spr(c,'coin','#ffffff');c.restore()}else if(d.k==='heart'){GFX.light(c,d.x,d.y,30,'#ff8a9a',.6);GFX.at(c,'p_heart',d.x,d.y+b,0,.95)}else{GFX.light(c,d.x,d.y,60,'#ffd45a',.7+.2*Math.sin(T*6));GFX.at(c,'chest0',d.x,d.y+14+b,0,.95)}}
 for(const d of i.dying){const e=d.e;if(!vis(e,100)||e.gone)continue;const k=d.t/d.m,x=e.x,y=e.y,z=.55+.45*k;c.save();c.globalAlpha=Math.min(1,k*1.6);c.translate(x,y);c.rotate(d.a);c.scale(z,z);e.x=e.y=0;const f=e.fl;e.fl=0;drawFoe(e);e.fl=f;e.x=x;e.y=y;c.restore();c.globalAlpha=1}
 const B=i.boss;if(B&&B.act&&B.act.k==='charge'&&B.at<.7){c.save();c.translate(B.x,B.y);c.rotate(B.act.a);const g=c.createLinearGradient(0,0,540,0);g.addColorStop(0,'rgba(255,60,40,.5)');g.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=g;c.fillRect(0,-B.r*.7,540,B.r*1.4);c.restore()}
 /* in a crowd the ones close to him turn half see-through, so he is never lost */
 for(const e of i.foes)if(vis(e,90)){const t=i.crowd>1.5&&!e.boss&&!e.big&&hyp(e.x-P.x,e.y-P.y)<95;if(t)c.globalAlpha=.6;drawFoe(e);c.globalAlpha=1}GFX.px=dpr*U;
 if(i.phase!=='hatch'||i.h3){if(P.beam>0)beam();for(const o of P.orb){GFX.soft(c,o[0],o[1],23,23,'#ff7a1a',.95);ball(o[0],o[1],12,'#ff8a2a')}
  P.tilt+=(clamp(P.vy/520,-.5,.5)*P.face-P.tilt)*.15;const pop=P.grow>0?1+.3*Math.sin((1-P.grow/.9)*Math.PI):1;GFX.light(c,P.x,P.y,q.r*4.2,P.grow>0?FIRE:'#fff6d0',P.grow>0?.8:.3);
  const fall=i.phase==='lost'?clamp((1.7-i.end)/1.2,0,1):0;if(fall<1&&!(P.inv>0&&P.inv<.75&&P.sw<=0&&P.beam<=0&&P.hurt&&i.phase!=='won'&&!calm()&&(T*18|0)%3===0)){c.globalAlpha=1-fall;drake(P.x,P.y+fall*90,P.st,{T:P.T,face:P.face,tilt:P.tilt+fall*1.2,cast:P.cast,fl:P.fl,k:big()*pop*(P.sw>0?1.1:1),rider:1});c.globalAlpha=1}}
 for(const o of i.sh)if(o.k==='fire'){const ca=Math.cos(o.a),sa=Math.sin(o.a);for(let j=3;j>0;j--)GFX.soft(c,o.x-ca*o.r*j*.9,o.y-sa*o.r*j*.9,o.r*(2-j*.3),o.r*(2-j*.3),FIRE,.95-j*.16);GFX.light(c,o.x,o.y,o.r*3,FIRE,.7);ball(o.x,o.y,o.r*1.25,FIRE)}else GFX.arrow(c,o.x,o.y,o.a,env.bow().fl);
 for(const o of i.es){if(!vis(o,30))continue;GFX.soft(c,o.x,o.y,o.r*2.4,o.r*2.4,o.c,.8);ball(o.x,o.y,o.r*1.3,o.c)}
 for(const p of i.fx){const k=p.t/p.m,r=p.r*(.5+.7*k);c.globalAlpha=k*.9;c.drawImage(GFX.blob(p.c),p.x-r,p.y-r,r*2,r*2)}c.globalAlpha=1;c.lineCap=c.lineJoin='round';
 for(const a of i.arcs){const k=a.t/a.m;if(a.ring){c.globalAlpha=k;c.strokeStyle=a.c;c.lineWidth=a.w*k;c.beginPath();c.arc(a.x,a.y,a.r*(1-.75*k*k),0,TAU);c.stroke()}else for(const [w,col,al] of [[9,'#3c146e',.7],[7,a.c,.6],[3,'#ffffff',1]]){c.globalAlpha=k*al;c.lineWidth=w*k;c.strokeStyle=col;c.beginPath();a.p.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}}c.globalAlpha=1;
 if(i.gates)gateDraw();c.textAlign='center';for(const n of i.num){c.globalAlpha=Math.min(1,n.t*3);c.font=(13+Math.max(0,n.t-.55)*50)*n.b+'px '+env.font;c.lineWidth=3.4;c.strokeStyle='#1a0c38';c.strokeText(n.v,n.x,n.y);c.fillStyle=n.c;c.fillText(n.v,n.x,n.y)}c.globalAlpha=1;
 world();if(fine===1)clouds(1.35,2,1.4,.36,VH/2+80,.31);/* a slow phone goes without the clouds in front */c.setTransform(dpr,0,0,dpr,0,0);
 if(P.hp<P.max*.3&&(i.phase==='fly'||B)){const g=c.createRadialGradient(cw/2,ch/2,ch*.35,cw/2,ch/2,Math.max(cw,ch)*.6);g.addColorStop(0,'rgba(220,30,30,0)');g.addColorStop(1,'rgba(220,30,30,'+(.22+.1*Math.sin(T*6))+')');c.fillStyle=g;c.fillRect(0,0,cw,ch)}
 panel();GFX.tint=tint;GFX.px=px;c.restore()}
/* where he takes off: the archer on his island, and the egg the first time. A dragon that is still small flies alone. */
function home(x,y){const S=env.save(),b=env.bow();if(P.st<2){const up=i.phase==='hatch'?0:1;GFX.human(c,{x:x-38,y,face:1,ang:-.35-.25*up,big:.92,draw:0,nock:0,rec:0,flinch:0,jy:0,off:2,rot:0},{look:S.skin||'ranger',T,wind:16,player:true,bow:b.i,glow:b.glow,fl:b.fl,ar:S.up.armor})}
 if(i.phase!=='hatch')return;const t=i.t,wob=i.h3?0:Math.sin(t*26)*clamp((t-.3)*.12,0,.2);if(!i.h3){GFX.soft(c,x+34,y+2,20,5,'#140a28',.5);GFX.light(c,x+34,y-20,44,'#d8ff9a',.35+.2*Math.sin(t*7));c.save();c.translate(x+34,y+1);c.rotate(wob);c.drawImage(EGG(),-17,-42,34,42.5);if(t>1.3){c.strokeStyle='#123a2a';c.lineWidth=1.6;c.beginPath();c.moveTo(-13,-22);for(let j=1;j<=6;j++)c.lineTo(-13+j*(t>1.8?4.4:2.6),-22+(j%2?-4:3));c.stroke()}c.restore()}
 else{c.save();c.translate(x+34,y+1);c.beginPath();c.rect(-20,-17,40,19);c.clip();c.drawImage(EGG(),-17,-42,34,42.5);c.restore()}}
function gateDraw(){const g=i.gates,k=GFX.sm(clamp(g.t/.35,0,1));for(const z of g.a){const q=POW[z.k],y=z.y+Math.sin(T*3+z.x)*3,l=rank(z.k);GFX.light(c,z.x,y,62*k,'#7fd0ff',.8);c.beginPath();c.arc(z.x,y,33*k,0,TAU);c.fillStyle='rgba(20,24,96,.82)';c.fill();c.lineWidth=3;c.strokeStyle='#ffe27a';c.stroke();icon(q.i,z.x,y,44*k);if(k>.9){c.textAlign='center';c.lineJoin='round';c.font='17px '+env.font;c.lineWidth=4;c.strokeStyle='#141a4e';const t=q.n+(l?' 2':'');c.strokeText(t,z.x,y+53);c.fillStyle='#fff';c.fillText(t,z.x,y+53)}}}
/* on top: his life and how close he is to growing, the way still to go, the banner, the hints and the thumb */
function panel(){const v=env.view(),u=clamp(Math.min(cw/844,ch/390),.8,1.6),x=Math.max(14,v.sl)+2,slim=cw<=620,y=v.st+(slim?112:ch>=700&&cw>=1000?78:56),hp=clamp(P.hp/P.max,0,1);if(i.phase==='hatch'){kit.banner(c,i,slim);return}
 kit.pill(c,x,y,170*u,15*u,hp,hp<.3?['#ff9a86','#e2321f']:['#b6f58a','#3fae3a'],Math.max(0,Math.ceil(P.hp)).toLocaleString());
 {const k=i.gs>2?1:clamp(i.gx/NEED[i.gs],0,1),w=170*u,y1=y+21*u,h=7*u;c.fillStyle='rgba(16,12,58,.86)';c.fillRect(x-2,y1-2,w+4,h+4);c.fillStyle=i.gs>2?'#ffd45a':'#58c8ff';c.fillRect(x,y1,w*k,h);for(let j=0;j<3;j++){const px=x+10*u+j*19*u;c.globalAlpha=j<i.gs?1:.32;icon('star',px,y1+20*u,17*u);c.globalAlpha=1}}
 const w=Math.min(300*u,cw*.4),bx=(cw-w)/2,by=y+(slim?52:0);if(i.boss)kit.pill(c,bx,by,w,15*u,clamp(i.boss.hp/i.boss.max,0,1),['#ff9a86','#c8281a'],i.boss.B.n);else if(i.phase==='fly')kit.pill(c,bx,by,w,13*u,clamp(i.ft/LEN(),.02,1),['#9fe0ff','#3a7ae0'],'To '+i.q.name);
 kit.banner(c,i,slim);
 if(i.boss){const o=i.boss,x0=(o.x-cam.x)*U,y0=(o.y-cam.y)*U,mx=cw/2-36,my=ch/2-60;if(Math.abs(x0)>mx||Math.abs(y0)>my+30){const k=Math.min(mx/Math.abs(x0||1),my/Math.abs(y0||1));c.save();c.translate(cw/2+x0*k,ch/2+y0*k);c.rotate(Math.atan2(y0,x0));const b=1+.12*Math.sin(T*8);c.scale(b,b);c.beginPath();c.moveTo(18,0);c.lineTo(-12,-14);c.lineTo(-5,0);c.lineTo(-12,14);c.closePath();c.lineWidth=5;c.strokeStyle='#1a0c38';c.stroke();c.fillStyle='#ff6a5a';c.fill();c.restore()}}
 kit.thumb(c,i.tut&&(i.moved||0)<1&&i.phase==='fly',T)}
addEventListener('keydown',e=>{if(!env.on()||e.repeat)return;const k=e.key.toLowerCase();if(k===' ')swoop();else if(k==='e'||k==='k')fury()});
return{at,info,nth,fix,start,egg(ctx,x,y,a){ctx.save();ctx.translate(x,y);ctx.rotate(a||0);ctx.drawImage(EGG(),-17,-42,34,42.5);ctx.restore()},art,update,draw,swoop,fury,stage,cost,feed,drake(ctx,x,y,s,o){c=ctx;drake(x,y,s,o)},STAGE,BOSS,POW,NAME,LVMAX,get G(){return i},get P(){return P},cool(){return P?{swoop:clamp(P.swcd/(P.smax||1),0,1),fury:P.beam>0?0:1-P.fury/100}:{}}}};
