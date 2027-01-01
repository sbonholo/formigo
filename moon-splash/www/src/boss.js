// The five bosses. Each one asks for a different thing with the same single button.
import {cl,hurt,add,rnd,surf,airLeft,ICEW,lerp} from './sim.js';
export const BOSS={
 puff:{n:'Captain Puff',hp:3,y:4},kraken:{n:'The Kraken',hp:3,y:-30},tusk:{n:'Big Tusk',hp:3,y:7},grumble:{n:'King Grumble',hp:3,y:36},moon:{n:'Astro Kraken',hp:5,y:30}};
export const bossInit=k=>({k,hp:BOSS[k].hp,max:BOSS[k].hp,st:'intro',t:0,x:90,y:BOSS[k].y,n:0,orbs:0,px:120,seq:0,hitT:0});
const set=(b,st)=>{b.st=st;b.t=0;b.n=0};
const win=(S,r,ev)=>{const b=r.boss;if(b.st==='dead'){if(b.t>(b.k==='moon'?1.2:2.4)){r.win=true;ev('win')}return true}return false};
function hit(S,r,ev){const b=r.boss;b.hp--;b.hitT=1;b.orbs=0;r.m.bossHits=(r.m.bossHits||0)+1;r.dyn=r.dyn.filter(i=>i.k==='star');ev('bossHit',{x:b.x,y:b.y,hp:b.hp});if(b.hp<=0){set(b,'dead');r.inv=9;r.power=0;ev('bossDown',{x:b.x,y:b.y})}else set(b,'ouch')}
// something to collect while you wait for your moment
function trail(S,r,b,y0,y1){if(r.x+150>b.px){const y=lerp(y0,y1,rnd(r));b.seq++;if(b.seq%4===0)add(r,{k:'ring',x:b.px,y});else if(b.seq%9===5&&r.hp<3)add(r,{k:'heart',x:b.px,y});else for(let i=0;i<5;i++)add(r,{k:'star',x:b.px+i*4.5,y:y+Math.sin(i/4*Math.PI)*5});b.px+=58+rnd(r)*26}}
export function bossStep(S,r,dt,ev){const b=r.boss;b.t+=dt;if(b.hitT>0)b.hitT-=dt;
  const carry=(off,k=3)=>{b.x+=(r.x+off-b.x)*Math.min(1,dt*k)+r.vx*dt*(1-Math.min(1,dt*k))},air=r.mode==='air',d=()=>Math.hypot(b.x-r.x,b.y-r.y),hard=b.max-b.hp;
  F[b.k](S,r,dt,ev,b,{carry,air,d,hard})}
const F={
 puff(S,r,dt,ev,b,{carry,air,d,hard}){const sf=surf(S,b.x,r.t);
  if(win(S,r,ev)){b.y-=dt*14;carry(30,1);return}trail(S,r,b,-46,-14);
  if(b.st==='intro'){carry(48);b.y=sf+3;if(b.t>2.2)set(b,'puffed')}
  else if(b.st==='puffed'){ // spiky: stay under water
    carry(30+18*Math.sin(b.t*1.7),2.5);b.y=sf+4;const every=1.15-hard*.2;if(b.t>.6&&b.n<(b.t-.6)/every){b.n++;const a=-1.9+rnd(r)*.9;add(r,{k:'needle',x:b.x,y:b.y-5,vx:r.vx+Math.cos(a)*(18+hard*5),vy:Math.sin(a)*(18+hard*6),g:0,life:3,r:3.6});ev('spit',{x:b.x,y:b.y})}
    if(d()<12.5)hurt(S,r,ev,'puff');if(b.t>4.4+hard*.5){set(b,'tired');ev('bossOpen')}}
  else if(b.st==='tired'){ // soft: land on him
    const off=air?cl(r.vx*airLeft(S,{...r,y:Math.max(0,r.y-6)}),4,90):38;carry(off,air?5:3);b.y=sf+1+Math.sin(r.t*3)*.6;
    if(air&&r.vy<0&&d()<11.5){r.vy=50;r.vx=Math.max(r.vx,30);r.airT=.1;r.dyn=r.dyn.filter(i=>!i.sky);hit(S,r,ev)}else if(b.t>6.5)set(b,'puffed')}
  else if(b.st==='ouch'){carry(55,1.6);b.y=sf+2;if(b.t>1.6)set(b,'puffed')}
  b.hint=q=>q.boss.st==='puffed'?(q.mode==='air'?-60:0)-Math.max(0,q.y+25):q.boss.st==='tired'?(q.mode==='air'?(q.vy<0?60-Math.hypot(q.boss.x-q.x,q.boss.y-q.y)*.5:50):q.y*.5):0},
 kraken(S,r,dt,ev,b,{hard}){b.x=r.x-46;b.y+=(cl(r.y,-50,-20)-b.y)*dt;r.near=b.st==='ouch'||b.st==='dead'?.25:.5+hard*.08;if(win(S,r,ev))return;
  if(b.st==='intro'){b.px=Math.max(b.px,r.x+150);if(b.t>1.8)set(b,'hunt')}
  if(b.st==='ouch'){if(b.t>2.2){set(b,'hunt');b.px=Math.max(b.px,r.x+150)}return}
  if(b.st==='hunt')while(b.px<r.x+190){const H=S.ceil(b.px)-S.floor(b.px),side=b.last=(rnd(r)<.72?-(b.last||1):(b.last||1)),len=H*(.37+hard*.045+rnd(r)*.05),gap=side>0?S.floor(b.px)+len+(H-len)*.5:S.ceil(b.px)-len-(H-len)*.5;
    add(r,{k:'tent',x:b.px,y:gap,side,len,sw:hard>1?3:0});add(r,{k:'orb',x:b.px+2,y:gap});if(r.hp<3&&b.seq++%5===3)add(r,{k:'heart',x:b.px+34,y:gap});else for(let i=0;i<3;i++)add(r,{k:'star',x:b.px+28+i*5,y:gap-side*i*2});b.px+=100-hard*8}
  if(b.orbs>=4){ev('beam');hit(S,r,ev)}},
 tusk(S,r,dt,ev,b,{carry,air,hard}){if(win(S,r,ev)){b.y-=dt*(b.t>.7?26:-20);carry(20,1);return}trail(S,r,b,-50,-18);
  if(b.st==='intro'){carry(50);b.y=7;if(b.t>2.2)set(b,'stomp')}
  else if(b.st==='stomp'){carry(34+14*Math.sin(b.t*1.3),2.5);b.y=7+Math.abs(Math.sin(b.t*3.2))*5;const every=.95-hard*.15;if(b.t>.5&&b.n<(b.t-.5)/every){b.n++;const x=r.x+r.vx*(1.15+rnd(r)*.5)+rnd(r)*10;for(let k=0;k<1+(hard>1?1:0);k++)add(r,{k:'icicle',x:x+k*26,y:-4,vx:0,vy:-4,g:46,wait:.75,life:2.6,r:3.6});ev('stomp',{x:b.x})}
    if(b.t>4.6+hard*.5){set(b,'laugh');ev('bossOpen')}}
  else if(b.st==='laugh'){const up=!air&&r.mode==='water'&&r.a>.1&&r.y>-46,T=up?cl((-r.y)/Math.max(10,Math.sin(Math.max(.4,r.a+.25))*r.s),0,1.6):.9;carry(up?Math.max(3,r.vx*T):air?30:34,up?6:2.5);b.y=6+Math.sin(r.t*9)*.4;
    if(r.iceHit&&r.t-r.iceHit<.12&&Math.abs(b.x-r.x)<17){r.iceHit=0;r.vy=Math.max(r.vy,30);hit(S,r,ev)}else if(b.t>7)set(b,'stomp')}
  else if(b.st==='ouch'){b.y=7+Math.max(0,Math.sin(b.t*2.2))*26;carry(50,1.6);if(b.t>1.5)set(b,'stomp')}
  b.hint=q=>q.boss.st==='laugh'?(q.mode==='water'?(q.a>0?30-Math.abs(q.boss.x-q.x)*.2+q.y*.3:-q.y*.3):-20)+q.s*.3:q.mode!=='water'?-20:0},
 grumble(S,r,dt,ev,b,{carry,air,d,hard}){const Y=27+hard*4;if(win(S,r,ev)){b.y+=dt*20;carry(30,1);return}trail(S,r,b,-50,-20);
  if(b.st==='intro'){carry(44);b.y=Y+6;if(b.t>2.2)set(b,'zap')}
  else if(b.st==='zap'){carry(34,2);b.y+=(Y+10-b.y)*dt*2;const every=1.25-hard*.2;if(b.t>.4&&b.n<(b.t-.4)/every){b.n++;add(r,{k:'bolt',x:r.x+r.vx*(1.0+rnd(r)*.25)+2,y:0});if(hard>1)add(r,{k:'bolt',x:r.x+r.vx*1.1+34,y:0})}
    if(d()<11)hurt(S,r,ev,'grumble');if(b.t>4.8){set(b,'tired');ev('bossOpen')}}
  else if(b.st==='tired'){const T=air?cl(r.vy/S.g,0,2.5):0,hy=air?r.y+r.vy*T-S.g*T*T/2:0;carry(air?cl(r.vx*T,2,80):34,air?5:2.5);const ty=air?cl(hy,15,Y):Y-6;b.y+=(ty-b.y)*dt*4;
    if(air&&d()<12.5){r.vy=Math.max(r.vy,0)+26;planClear(r);hit(S,r,ev)}else if(b.t>8)set(b,'zap')}
  else if(b.st==='ouch'){carry(55,1.5);b.y+=(Y+14-b.y)*dt*3;if(b.t>1.6)set(b,'zap')}
  b.hint=q=>q.boss.st==='zap'?-Math.max(0,q.y+18)*1.2:q.boss.st==='tired'?(q.mode==='air'?60-Math.hypot(q.boss.x-q.x,q.boss.y-q.y)*.4:q.s*.3+(q.a>0?q.y*.3+10:0)):0},
 moon(S,r,dt,ev,b,{carry,air,d,hard}){const top=S.bodies[0]?S.bodies[0].c(b.x)+15:0;if(win(S,r,ev)){carry(26,2);b.y+=(top+8-b.y)*dt*2;return}
  const light=b.hp===3||b.hp===1; // two kinds of turn: land on the helmet, or collect light
  if(r.x+170>b.px&&!light){const c=S.bodies[0].c(b.px);b.seq++;if(b.seq%7===3&&r.hp<3)add(r,{k:'heart',x:b.px,y:c});else if(b.seq%3===0)add(r,{k:'ring',x:b.px,y:c});else for(let i=0;i<5;i++)add(r,{k:'star',x:b.px+i*4.5,y:c+Math.sin(i/4*Math.PI)*6-4});b.px+=64}
  if(b.st==='intro'){carry(52);b.y=top+9;if(b.t>2.4)set(b,light?'throw':'guard')}
  else if(b.st==='guard'){carry(36+12*Math.sin(b.t*1.6),2.5);b.y=top+8;if(b.t>.6&&b.n<(b.t-.6)/1.2){b.n++;const a=-2.2+rnd(r)*1.1;add(r,{k:'needle',x:b.x,y:b.y-6,vx:r.vx+Math.cos(a)*18,vy:Math.sin(a)*17,g:0,life:3.2,r:3.5});ev('spit',{x:b.x,y:b.y})}if(d()<12)hurt(S,r,ev,'kraken');if(b.t>4.6){set(b,'tired');ev('bossOpen')}}
  else if(b.st==='tired'){let off=36;if(air){let y=r.y,vy=r.vy,x=r.x,t=0;while(t<5&&(vy>0||y>S.bodies[0].c(x)+22)){vy-=S.g*.05;y+=vy*.05;x+=r.vx*.05;t+=.05}off=cl(x-r.x,3,110)}carry(off,air?5:3);b.y=top+4;if(air&&r.vy<0&&d()<12.5){r.vy=34;r.vx=Math.max(r.vx,30);r.dyn=r.dyn.filter(i=>!i.sky);hit(S,r,ev)}else if(b.t>8)set(b,'guard')}
  else if(b.st==='throw'){carry(60,2);b.y=top+22;if(b.px<r.x+70)b.px=r.x+90;while(b.px<r.x+150){const c=S.bodies[0].c(b.px),s=b.seq++%2?1:-1;add(r,{k:'orb',x:b.px,y:c+s*6});add(r,{k:'meteor',x:b.px+20,y:c-s*5,r:4.8});b.px+=62}if(b.orbs>=4){ev('beam');hit(S,r,ev)}}
  else if(b.st==='ouch'){carry(58,1.6);b.y=top+14;if(b.t>1.8){b.px=r.x+120;set(b,light?'throw':'guard')}}
  b.hint=q=>q.boss.st==='guard'?(q.mode==='air'?-50:0):q.boss.st==='tired'?(q.mode==='air'?(q.vy<0?60-Math.hypot(q.boss.x-q.x,q.boss.y-q.y)*.5:50):(q.y-S.bodies[0].c(q.x))*.9+(q.a>0?15:0)):0}};
const planClear=r=>{r.dyn=r.dyn.filter(i=>!i.sky)};
