// Moon Splash: the rules of the game, with no graphics in here, so a robot can play it too.
// One verb: hold = dive and be heavy, let go = rise and fly. In the air, hold = spin.
export const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI},
 lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
export const RAD=2.6,ICEW=14;
import {bossInit,bossStep} from './boss.js';
export const vmaxOf=(up,S)=>(S.vmax||112)+up.tail*(S.vup||5);
export const cruiseOf=(up,S)=>(S.cruise||50)+up.tail*1.5;
function rnd(r){let t=r.seed=(r.seed+0x6D2B79F5)|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
export {rnd};
export function newRun(S,up,at){
  const r={S:null,up,t:0,x:at?at.x:0,y:at?at.y:(S.start??-16),z:0,a:0,s:(S.cruise||50)*.9,vx:45,vy:0,mode:'water',body:0,
    rot:0,spin:0,lock:0,combo:0,hp:3+(up.heart||0),inv:0,stun:0,power:0,airT:0,kicks:0,jumps:0,
    stars:0,pearls:0,friends:0,dead:new Uint8Array(S.items.length),dyn:[],id:100000,seed:S.seed||7,nextDyn:0,
    check:at||null,cue:0,rail:null,railT:0,railDone:new Uint8Array(S.rails.length),chase:null,boss:null,holes:[],
    bodies:{},gifts:{},m:{flips:0,loops:0,hits:0,combo:0,crystal:0,ice:0,bounce:0,rails:0,bitten:0,peak:0,rivers:0,air:0},over:false,win:false,downs:0,safe:0,near:0};
  if(S.boss)r.boss=bossInit(S.boss);
  if(!S.sea&&!S.cave){const b=bodyAhead(S,r.x-40);r.body=b||0;if(b){r.y=centre(b,r.x)}}
  return r}
export const clone=r=>({...r,dead:r.dead.slice(),railDone:r.railDone.slice(),dyn:r.dyn.map(o=>({...o})),boss:r.boss&&{...r.boss},chase:r.chase&&{...r.chase},m:{...r.m},holes:r.holes.slice(),bodies:{...r.bodies},gifts:{...r.gifts}});
// smooth curve through points
export function curve(p){let k=0;const n=p.length;return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];
  if(k>n-2||p[k][0]>x)k=0;while(p[k+1][0]<x)k++;const a=p[k],b=p[k+1],t=(x-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t*t*(3-2*t)}}
export const surf=(S,x,t)=>{const w=S.swell;if(!w)return 0;return w.A(x)*Math.sin(w.k*x-w.w*t)};
const slope=(f,x)=>(f(x+.5)-f(x-.5));
export const riverH=(b,x)=>b.h*Math.min(1,Math.sqrt(Math.max(0,Math.min(x-b.x0,b.x1-x))/16));
export const centre=(b,x)=>b.ball?b.y:b.c(x);
export function inside(b,x,y){if(b.ball)return Math.hypot(x-b.x,y-b.y)<b.r;return x>b.x0&&x<b.x1&&Math.abs(y-b.c(x))<riverH(b,x)}
export const bodyAhead=(S,x)=>{let q=null;for(const b of S.bodies){const e=b.ball?b.x+b.r*.3:b.x1-20;if(e>x&&(!q||e<(q.ball?q.x+q.r*.3:q.x1-20)))q=b}return q};
export const iceAt=(S,r,x)=>{for(const i of S.ice)if(x>i[0]&&x<i[1])return !r.holes.includes(Math.floor(x/ICEW));return false};
export const airLeft=(S,r)=>{const g=S.g;const y=Math.max(0,r.y);return(r.vy+Math.sqrt(Math.max(0,r.vy*r.vy+2*g*y)))/g};
const add=(r,o)=>{o.id=r.id++;r.dyn.push(o);return o};export {add};
export const itemPos=(i,r)=>{ // moving things follow the clock or how close you are, never a hidden state
  let x=i.x,y=i.y;if(i.ay)y+=Math.sin(r.t*(i.w||1.6)+(i.p||0))*i.ay;if(i.ax)x+=Math.sin(r.t*(i.w||1.6)+(i.p||0))*i.ax;
  if(i.from){const q=Math.max(0,r.x-(i.x-i.from));x+=q*(i.run||0);y+=q*(i.fall||0)}
  return[x,y]};
// Stars and balloons appear on the exact path of this leap, so the sky always has something to do.
export function planSky(S,r){
  r.dyn=r.dyn.filter(i=>!i.sky);const z=S.sky.find(z=>r.x>=z.x0&&r.x<z.x1);if(!z)return;
  const T=airLeft(S,r)-(z.low||0),at=t=>[r.x+r.vx*t,r.y+r.vy*t-S.g*t*t/2];if(T<1&&!z.gift)return;
  if(z.gift&&T>=(z.minT||1.3)&&!r.gifts[z.gid]){const t=Math.min(Math.max(.35,r.vy/S.g),T-.3),p=at(t);add(r,{...z.gift,sky:1,gid:z.gid,x:p[0],y:p[1]})}
  const free=p=>p[1]>4&&!S.bodies.some(b=>inside(b,p[0],p[1])),star=t=>{const p=at(t);if(free(p))add(r,{k:'star',sky:1,x:p[0],y:p[1]})};
  if(T<1.7){for(let i=-2;i<=2;i++)star(T/2+i*.1);return}
  let t=r.kicks?.6:.7,last='',n=0;
  while(t<T-.7){const p=at(t),q=rnd(r);let k='stars';
    if(p[1]>8&&last!=='bounce'&&q<(z.b||0)&&r.kicks+n<(z.max||2)){k='bounce';n++}else if(p[1]>18&&q>1-(z.s||0)&&last!=='storm')k='storm';
    if(k==='stars')for(let i=0;i<3;i++)star(t+i*.11);else if(free(p))add(r,{k,sky:1,x:p[0],y:p[1]});last=k;t+=(k==='stars'?.8:1)+rnd(r)*.3}
}
export function hurt(S,r,ev,why){ if(r.inv>0||r.power>0||r.over||r.mode==='rail')return false;
  r.hp--;r.inv=1.9;r.stun=.5;r.combo=0;r.m.hits++;r.s=Math.max(30,r.s*.6);ev('hurt',{why,hp:r.hp});
  if(r.hp<=0){r.over=true;ev('down',{why})}return true}
const toAir=(S,r,ev,quiet)=>{r.mode='air';r.body=0;r.airT=0;r.rot=0;r.kicks=0;r.spin=0;r.jumps++;planSky(S,r);if(!quiet)ev('launch',r.s)};
function enterRail(S,r,i,ev){const R=S.rails[i];r.railDone[i]=1;r.mode='rail';r.rail=R;r.railT=0;r.ox=r.x-R.pts[0][0];r.oy=r.y-R.pts[0][1];r.dyn=r.dyn.filter(i=>!i.sky);
  r.railV=R.fix?R.v:Math.max(R.v||70,r.s);r.m.rails++;if(R.kind==='loop')r.m.loops+=R.turns||1;ev('rail',R)}
export const railAt=(R,d)=>{const n=R.pts.length-1;let i=Math.min(n-1,Math.floor(d/R.len*n));const t=d/R.len*n-i,a=R.pts[i],b=R.pts[i+1];return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t),Math.atan2(b[1]-a[1],b[0]-a[0])]};
function bubbleTo(S,r,ev){ // fell out of the sky: a bubble carries you to the next water
  let b=null;for(const q of S.bodies){const a=q.ball?q.x-q.r:q.x0,e=q.ball?q.x+q.r*.3:q.x1-30;if(e>r.x&&a<r.x+190&&(!b||centre(q,Math.max(r.x,a+20))<centre(b,Math.max(r.x,(b.ball?b.x:b.x0)+20))))b=q}b=b||bodyAhead(S,r.x-10);if(!b)return;const tx=b.ball?b.x-b.r*.2:cl(r.x+40,b.x0+24,b.x1-20),ty=centre(b,tx)+(b.ball?b.r*.5:4),p=[];
  for(let i=0;i<=24;i++){const t=i/24;p.push([lerp(r.x,tx,smooth(t)),lerp(r.y,ty,smooth(t))+Math.sin(t*Math.PI)*14*(1-t),0])}
  const R=rail(p,{kind:'bubble',out:.55,v:Math.max(60,Math.hypot(tx-r.x,ty-r.y)/1.25)});r.mode='rail';r.rail=R;r.railT=0;r.ox=r.oy=0;r.railV=R.v;r.power=0;ev('bubble')}
export function rail(pts,o){let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],(pts[i][2]||0)-(pts[i-1][2]||0));
  // even spacing, so speed is steady
  const n=Math.max(8,Math.ceil(len/3)),q=[];let j=1,acc=0,prev=pts[0];for(let i=0;i<=n;i++){const want=len*i/n;let a=pts[j-1],b=pts[j],L=Math.hypot(b[0]-a[0],b[1]-a[1],(b[2]||0)-(a[2]||0));while(acc+L<want-1e-6&&j<pts.length-1){acc+=L;j++;a=pts[j-1];b=pts[j];L=Math.hypot(b[0]-a[0],b[1]-a[1],(b[2]||0)-(a[2]||0))}const t=L?cl((want-acc)/L,0,1):0;q.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2]||0,b[2]||0,t)])}
  return{...o,pts:q,len}}
function landOn(S,r,ev,where,ang){ // ang = direction of travel or slope
  const d=Math.abs(wrap(ang-r.a)),flips=Math.floor((r.rot+.9)/TAU),sp0=Math.hypot(r.vx,r.vy),vm=vmaxOf(r.up,S);r.m.flips=Math.max(r.m.flips,flips);r.m.air=Math.max(r.m.air,r.airT);
  r.dyn=r.dyn.filter(i=>!i.sky);let g;
  if(d<.42){g=2;r.combo++;r.s=sp0+4+r.up.splash*1.4+Math.min(flips,8)*2.4}else if(d<1.05||where==='ball'){g=1;r.s=sp0+1+Math.min(flips,5)}else{g=0;r.combo=0;r.s=Math.max(28,sp0*.55);r.stun=.4}
  if(where==='river'&&r.vy>0)g=Math.max(g,1);
  r.m.combo=Math.max(r.m.combo,r.combo);if(r.combo===4&&!r.power){r.power=5;ev('power')}
  r.s=cl(r.s,24,vm);r.a=ang;if(g&&flips)r.stars+=Math.min(flips,20);ev('land',{g,flips,sp:sp0,where})}
const nope=()=>{};
export function step(S,r,hold,dt,ev=nope){
  if(r.over||r.win)return;const up=r.up,vm=vmaxOf(up,S),g=S.g;r.t+=dt;r.hold=hold;
  for(const k of['stun','lock','inv','power'])if(r[k]>0)r[k]=Math.max(0,r[k]-dt);
  const px=r.x,py=r.y;
  if(r.mode==='rail'){
    const R=r.rail;r.railT+=r.railV*dt;const e=r.railT>=R.len,p=railAt(R,Math.min(r.railT,R.len-.01)),o=Math.max(0,1-r.railT/Math.min(40,R.len*.5)),f=o*o;
    r.x=p[0]+r.ox*f;r.y=p[1]+r.oy*f;r.z=p[2]*(1-f);r.a=p[3];r.vx=Math.cos(r.a)*r.railV;r.vy=Math.sin(r.a)*r.railV;
    if(R.spin)r.a=p[3]+r.railT*.12;
    if(e){r.z=0;r.s=cl(r.railV*(R.out||1.05),30,vm);const a=R.exit??p[3];r.a=a;r.vx=Math.cos(a)*r.s;r.vy=Math.sin(a)*r.s;r.rail=null;
      const b=S.bodies.find(b=>inside(b,r.x,r.y));if(S.cave||S.sea&&r.y<surf(S,r.x,r.t)){r.mode='water';r.body=0}else if(b){r.mode='water';r.body=b}else toAir(S,r,ev,true);r.inv=Math.max(r.inv,.5);ev('railEnd',R)}
  }else if(r.mode==='water'){
    const b=r.body,ball=b&&b.ball,tU=b?(ball?.95:.85):S.cave?.8:1.02,tD=b?(ball?-1:-.85):S.cave?-.8:-1.08;let tg=hold?tD:tU;
    const lo=b?(ball?-1e9:b.c(r.x)-riverH(b,r.x)):S.floor(r.x),hi=b?1e9:S.cave?S.ceil(r.x):1e9;
    if(!ball){const d=lo+13-r.y;if(d>0)tg=Math.max(tg,-1.1+d*.1);const u=r.y-(hi-13);if(u>0)tg=Math.min(tg,1.1-u*.1)}
    if(b&&!ball&&!S.sea&&b.x1-r.x<34)tg=Math.max(tg,.5);
    const rate=(S.turn||3.1)+r.s*.022;r.a+=cl((tg-r.a)*7,-rate,rate)*dt;
    const sn=Math.sin(r.a);r.s-=sn*(sn<0?20:7)*dt;const cr=cruiseOf(up,S);r.s+=(r.s>cr?-(r.s-cr)*.11:(cr-r.s)*1.3)*dt;if(r.power>0)r.s+=(vm*.9-r.s)*dt*2;
    for(const z of S.zones)if(r.x>z.x0&&r.x<z.x1&&r.y>z.y0&&r.y<z.y1){if(z.v)r.s+=(z.v-r.s)*Math.min(1,dt*3);if(z.up)r.y+=z.up*dt;r.inZone=z}
    r.s=cl(r.s,18,vm);r.vx=Math.cos(r.a)*r.s;r.vy=sn*r.s;r.x+=r.vx*dt;r.y+=r.vy*dt;
    const wall=(y,sl,side)=>{r.y=y;const w=Math.atan(sl);if(side>0?r.a<w:r.a>w){if(Math.abs(r.a-w)>.5&&!(r.bumpT>r.t)){r.bumpT=r.t+.3;ev('bump',{y,side})}r.a+=wrap(w-r.a)*Math.min(1,dt*14)}r.s+=(33-r.s)*Math.min(1,dt*1.5);r.sand=r.t};
    if(!b){if(r.y<S.floor(r.x)+RAD)wall(S.floor(r.x)+RAD,slope(S.floor,r.x),1);if(S.cave&&r.y>S.ceil(r.x)-RAD)wall(S.ceil(r.x)-RAD,slope(S.ceil,r.x),-1);
      for(const o of S.solids)if(r.x>o.x0&&r.x<o.x1){const t=o.top(r.x),bo=o.bot(r.x);if(t-bo>.5&&r.y<t+RAD&&r.y>bo-RAD){if(py>(t+bo)/2)wall(t+RAD,slope(o.top,r.x),1);else wall(bo-RAD,slope(o.bot,r.x),-1)}}
      const sf=S.cave?1e9:surf(S,r.x,r.t);
      if(r.y>sf-1.2&&S.ice.length&&iceAt(S,r,r.x)&&r.vy>0){ // ice above
        if(r.s>=(S.iceNeed||56)||r.power>0||r.crack&&Math.abs(r.crack-r.x)<60){const k=Math.floor(r.x/ICEW);r.holes.push(k-1,k,k+1);if(r.holes.length>90)r.holes.splice(0,3);r.m.ice++;r.iceHit=r.t;r.stars+=2;r.crack=0;r.s*=.96;ev('ice',{x:r.x})}
        else{r.y=sf-1.3;r.a=-.55;r.s=Math.max(30,r.s*.85);r.crack=r.x;ev('bonk',{x:r.x})}}
      if(r.mode==='water'&&r.y>sf)toAir(S,r,ev)
    }else if(ball){const dx=r.x-b.x,dy=r.y-b.y,d=Math.hypot(dx,dy);if(d>b.r-RAD*.5){const an=Math.atan2(dy,dx);if(an<-.42&&an>-Math.PI){r.x=b.x+dx/d*(b.r-RAD*.5);r.y=b.y+dy/d*(b.r-RAD*.5);const tn=an+Math.PI/2;r.a+=wrap(tn-r.a)*Math.min(1,dt*16)}else if(d>b.r){if(an<-Math.PI*.5||an>Math.PI*.75){r.a+=wrap(-r.a)*Math.min(1,dt*10)}else toAir(S,r,ev)}}
    }else{if(r.x>=b.x1-.5)toAir(S,r,ev);else{const c=b.c(r.x),h=riverH(b,r.x);if(r.y>c+h)toAir(S,r,ev);else if(r.y<c-h+RAD)wall(c-h+RAD,slope(b.c,r.x),1)}}
  }else if(r.mode==='slide'){
    const o=r.body,top=o===1?(x=>surf(S,x,r.t)+1.5):o.top,sl=slope(top,r.x),th=Math.atan(sl);
    r.s+=(-g*Math.sin(th)*(hold?1.5:.95)-(r.s-cruiseOf(up,S)*.9)*.10)*dt;if(r.power>0)r.s+=(vm*.9-r.s)*dt*2;r.s=cl(r.s,30,vm);
    const vx=Math.cos(th)*r.s,vy=Math.sin(th)*r.s;r.x+=vx*dt;const end=o===1?!iceAt(S,r,r.x):r.x>=o.x1-1,ny=end?-1e9:top(r.x)+RAD*.7,by=r.y+vy*dt-g*dt*dt*.5;
    r.a+=wrap(th-r.a)*Math.min(1,dt*18);
    r.vx=vx;r.vy=vy;r.sl=(r.sl||0)+dt;if(o===1){r.press=hold?(r.press||0)+dt:0;if(r.press>.32&&!end){const k=Math.floor(r.x/ICEW);r.holes.push(k-1,k,k+1);r.press=0;r.m.ice++;r.mode='water';r.body=0;r.y=-3;r.a=-.9;r.s=Math.max(r.s,62);ev('ice',{x:r.x,down:1});return}}
    r.ht=hold?1.1:Math.max(0,(r.ht||0)-dt);if(end||(!hold&&r.sl>.12&&o!==1&&r.ht>0&&th>.24&&r.s>44)||(!hold&&r.sl>.12&&by>ny+.02&&top(r.x+2.5)<top(r.x)+2.5*Math.tan(th)-.05)){r.y=Math.max(by,end?by:ny);if(!hold&&th>.05&&o!==1){r.vy=vy*1.5+9;r.vx=vx}toAir(S,r,ev,r.vy<14)}else r.y=ny;
  }else{ // air
    r.airT+=dt;r.vy-=g*dt;
    for(const z of S.zones)if(z.air&&r.x>z.x0&&r.x<z.x1&&r.y>z.y0&&r.y<z.y1){if(z.air>0)r.vy+=Math.max(0,z.air-r.vy)*2.5*dt;if(z.wind)r.vx+=z.wind*dt}
    if(S.pull){for(const b of S.bodies)if(b.ball){const dx=b.x-r.x,dy=b.y-r.y,d=Math.hypot(dx,dy);if(dx>-b.r*.3&&d<b.r*3.2){const f=S.pull*(1-d/(b.r*3.2));r.vx+=dx/d*f*dt;r.vy+=dy/d*f*dt*1.4}}}
    r.vx=Math.max(r.vx,16);r.x+=r.vx*dt;r.y+=r.vy*dt;
    const dir=Math.atan2(r.vy,r.vx),sp=hold&&r.lock<=0?8.4:0;r.spin+=(sp-r.spin)*Math.min(1,dt*18);
    const f=Math.floor(r.rot/TAU);r.a+=r.spin*dt;r.rot+=r.spin*dt;if(sp&&Math.floor(r.rot/TAU)>f)ev('flip',f+1);if(!sp){const d=wrap(dir-r.a);r.a+=cl(d*8,-5,5)*dt}
    r.m.peak=Math.max(r.m.peak,r.y);
    for(const b of S.bodies)if(inside(b,r.x,r.y)){r.mode='water';r.body=b;if(!r.bodies[b.id]){r.bodies[b.id]=1;if(b.ball)r.m.planets=(r.m.planets||0)+1;else r.m.rivers++}landOn(S,r,ev,b.ball?'ball':'river',dir);break}
    if(r.mode==='air')for(const o of S.solids)if(o.slide&&r.x>o.x0&&r.x<o.x1){const t=o.top(r.x);if(r.y<t+RAD*.7&&r.y>t-9&&t>surf(S,r.x,r.t)-3){const th=Math.atan(slope(o.top,r.x)),v=Math.hypot(r.vx,r.vy);landOn(S,r,ev,'snow',th);r.s=cl(Math.max(v*Math.cos(wrap(dir-th)),30)+(r.combo?4:0),30,vm);r.y=t+RAD*.7;r.mode='slide';r.body=o;r.sl=0;break}}
    if(r.mode==='air'&&S.sea){const sf=surf(S,r.x,r.t);if(r.y<sf+(S.ice.length&&iceAt(S,r,r.x)?1.5+RAD*.7:0)&&r.vy<0){if(S.ice.length&&iceAt(S,r,r.x)){const v=r.vx;landOn(S,r,ev,'icetop',0);r.s=Math.max(38,v*1.1);r.y=sf+1.5+RAD*.7;r.mode='slide';r.body=1;r.sl=0}else{r.mode='water';r.body=0;landOn(S,r,ev,'sea',dir)}}}
    if(!S.sea&&!S.cave&&r.y<(S.fall??-90)){if(!hurt(S,r,ev,'fall')){r.inv=1}if(!r.over)bubbleTo(S,r,ev)}
  }
  // rides
  if(r.mode!=='rail')for(let i=0;i<S.rails.length;i++){const R=S.rails[i];if(r.railDone[i])continue;const p=R.pts[0];if(R.any?(px<p[0]&&r.x>=p[0]&&(!R.lo||r.y>R.lo)&&(R.hi===undefined||r.y<R.hi)):Math.abs(r.x-p[0])<3.5&&Math.abs(r.y-p[1])<(R.rad||(R.kind==='loop'?(R.fix?28:18):12))){enterRail(S,r,i,ev);break}}
  // things to touch
  const mg=4+up.magnet*1.5,touch=(i,kill)=>{if(Math.abs(i.x-r.x)>40&&!i.from&&!i.ax&&!i.vx)return;const[ix,iy]=itemPos(i,r),dx=ix-r.x,dy=iy-r.y,d=Math.hypot(dx,dy),k=i.k,air=r.mode==='air';
    if(k==='star'){if(d<mg+(air?1.5:0)||r.power>0&&d<14){kill();r.stars++;ev('star',{x:ix,y:iy})}}
    else if(k==='pearl'){if(d<6.2){kill();r.pearls++;r.stars+=10;ev('pearl',{x:ix,y:iy,n:i.n})}}
    else if(k==='ring'){if(Math.abs(dx)<2.6&&Math.abs(dy)<6.2){kill();r.s=Math.min(vm,r.s+(i.v||17));if(air){r.vx*=1.18;r.vy=Math.max(r.vy,18)}ev('ring',{x:ix,y:iy})}}
    else if(k==='urchin'||k==='needle'||k==='icicle'||k==='meteor'||k==='rock'){if(d<(i.r||4.6)){if(r.power>0){kill();r.stars+=3;r.m.smash=(r.m.smash||0)+1;ev('smash',{x:ix,y:iy})}else if(hurt(S,r,ev,k)){ev('hit',{x:ix,y:iy})}}}
    else if(k==='jelly'){if(d<7.4&&r.mode!=='rail'&&(!i.cool||i.cool<r.t)){if(kill.cool)kill.cool();r.m.bounce++;const sd=S.cave;
        if(sd){r.a=dy>0?-.75:.75;r.s=Math.min(vm,Math.max(r.s+14,66))}else{r.vy=Math.max(r.vy*.3,0)+56+up.kick*2+(hold?8:0);r.vx=Math.max(r.vx,34);r.y=Math.max(r.y,iy+2);if(r.mode!=='air')toAir(S,r,ev,true);else planSky(S,r);r.mode='air'}ev('boing',{x:ix,y:iy,i})}}
    else if(k==='bounce'){if(d<6){kill();if(hold||air&&r.airT<.1){r.kicks++;r.m.bounce++;r.vy=Math.max(r.vy,6)+24+up.kick*2.4;r.stars+=2;planSky(S,r);ev('bounce',{x:ix,y:iy})}else ev('pop',{x:ix,y:iy})}}
    else if(k==='storm'){if(d<5.8){kill();if(hold&&r.power<=0){r.combo=0;r.lock=.7;r.spin=0;r.vy=Math.min(r.vy*.4,8);r.vx*=.85;planSky(S,r);ev('zap',{x:ix,y:iy})}else{r.stars+=4;ev('calm',{x:ix,y:iy})}}}
    else if(k==='crystal'){if(Math.abs(dx)<4.5&&r.y>i.y-i.h&&r.y<i.y+i.h){kill();const f=r.s>=(i.need||64)||r.power>0;if(f){r.m.crystal++;r.stars+=5}else{r.s=22;r.stun=.35}ev('crystal',{x:ix,y:r.y,f,i})}}
    else if(k==='power'){if(d<6.5){kill();r.power=7;r.s=vm*.85;ev('power')}}
    else if(k==='heart'){if(d<6){kill();if(r.hp<3+(up.heart||0))r.hp++;ev('heart',{x:ix,y:iy})}}
    else if(k==='friend'){if(d<7.5){kill();r.friends++;r.stars+=3;ev('friend',{x:ix,y:iy,i})}}
    else if(k==='orb'){if(d<6.5){kill();ev('orb',{x:ix,y:iy});if(r.boss)r.boss.orbs++}}
    else if(k==='tent'){const e=i.g=smooth((95-(i.x-r.x))/45),h=i.len*e,tip=i.side>0?S.floor(i.x)+h+(i.sw?Math.sin(r.t*2.2+i.x)*i.sw:0):S.ceil(i.x)-h+(i.sw?Math.sin(r.t*2.2+i.x)*i.sw:0);if(Math.abs(dx)<3.6&&(i.side>0?r.y<tip+1.5:r.y>tip-1.5)){if(r.power>0){kill();ev('smash',{x:i.x,y:r.y})}else if(hurt(S,r,ev,k))ev('hit',{x:i.x,y:r.y})}}
    else if(k==='bolt'){if(i.t0===undefined)i.t0=r.t;const q=r.t-i.t0;i.q=q;if(q>.95&&q<1.25&&Math.abs(dx)<7&&r.y>-15){if(hurt(S,r,ev,k))ev('hit',{x:ix,y:r.y})}if(q>.95&&!i.done){i.done=1;ev('bolt',{x:i.x})}if(q>1.5)kill()}
  };
  const kg=i=>{i.dead=1;if(i.gid)r.gifts[i.gid]=1};const I=S.items;let n=lowerBound(I,r.x-130);for(;n<I.length&&I[n].x<r.x+300;n++){if(r.dead[n])continue;const i=I[n];if(i.k==='bolt'&&i.x-r.x>r.vx*1.05)continue;
    const kill=()=>{r.dead[n]=1};if(i.k==='jelly'){if(r.cool&&r.cool[n]>r.t)continue;kill.cool=()=>{r.cool={...(r.cool||{}),[n]:r.t+.7}}}
    if(i.k==='bolt'){r.bt=r.bt||{};if(r.bt[n]===undefined)r.bt={...r.bt,[n]:r.t};const q=r.t-r.bt[n];if(q>.95&&q<1.25&&Math.abs(i.x-r.x)<7&&r.y>-15){if(hurt(S,r,ev,'bolt'))ev('hit',{x:i.x,y:r.y})}if(q>.95&&q-dt<=.95)ev('bolt',{x:i.x});if(q>1.5)kill();continue}
    touch(i,kill)}
  for(const i of r.dyn){if(i.dead)continue;if(i.vx!==undefined){if(i.wait>0)i.wait-=dt;else{i.vy-=(i.g||0)*dt;i.x+=i.vx*dt;i.y+=i.vy*dt;if(i.life!==undefined&&(i.life-=dt)<0)i.dead=1}}touch(i,()=>kg(i))}
  r.dyn=r.dyn.filter(i=>!i.dead&&i.x>r.x-90);
  // whoever is behind you
  if(S.chases.length){if(!r.chase){const c=S.chases.find(c=>r.x>=c.x0&&r.x<c.x1-200);if(c){r.chase={c,x:r.x-(c.gap||75),t:0};ev('chase',c)}}
    if(r.chase){const c=r.chase.c,q=r.chase;q.t+=dt;if(r.mode!=='rail')q.x+=(c.v+Math.min(q.t*.25,6))*(r.mode==='air'&&c.slow?.55:1)*dt;else q.x+=c.v*.4*dt;q.x=Math.max(q.x,r.x-(c.far||95));const gap=r.x-q.x;r.near=cl(1-(gap-10)/80,0,1);
      if(gap<9&&r.mode!=='rail'){r.m.bitten++;const ok=hurt(S,r,ev,c.kind);q.x=r.x-70;r.s=Math.min(vm,Math.max(r.s,78));r.vx=Math.max(r.vx,60);if(ok)ev('bite',c)}
      if(r.x>c.x1){r.chase=null;r.near=0;ev('chaseEnd',c)}}}
  while(r.cue<S.cues.length&&S.cues[r.cue].x<=r.x)ev('cue',S.cues[r.cue++]);
  if(S.endless)endless(S,r,ev);
  if(r.boss)bossStep(S,r,dt,ev);else if(r.x>=S.len){r.win=true;ev('win')}
  for(const c of S.checks)if(r.x>=c&&px<c){r.check={x:c,y:S.cave?(S.floor(c)+S.ceil(c))/2:S.sea?-16:0};ev('check',{x:c})}
}
function lowerBound(a,x){let l=0,h=a.length;while(l<h){const m=l+h>>1;if(a[m].x<x)l=m+1;else h=m}return l}
export function visible(S,r,a=80,b=260){const o=[],I=S.items;for(let n=lowerBound(I,r.x-a-(S.reach||0));n<I.length&&I[n].x<r.x+b+(S.reach||0);n++)if(!r.dead[n])o.push(n);return o}
// Back to the last flag, hearts full. A boss keeps the damage you gave it.
export function respawn(S,r){const c=r.check||{x:0,y:S.start??-16};const keep=r.boss;r.downs++;r.over=false;r.hp=3+(r.up.heart||0);r.inv=2.5;r.stun=0;r.power=0;r.combo=0;r.chase=null;r.near=0;r.rail=null;r.z=0;
  if(!keep){r.x=c.x;r.y=c.y}r.mode='water';r.body=0;r.a=0;r.s=cruiseOf(r.up,S);r.dyn=[];
  for(let i=0;i<S.rails.length;i++)if(S.rails[i].pts[0][0]>r.x)r.railDone[i]=0;r.bt={};
  S.items.forEach((i,n)=>{if(i.x>r.x&&i.k!=='star'&&i.k!=='pearl'&&i.k!=='friend')r.dead[n]=0});
  if(!S.sea&&!S.cave){const b=bodyAhead(S,r.x-10);r.body=b;r.x=b.ball?b.x-b.r*.3:Math.max(r.x,b.x0+20);r.y=centre(b,r.x)}else if(S.sea){const o=S.solids.find(o=>o.slide&&r.x>o.x0&&r.x<o.x1);if(o){r.mode='slide';r.body=o;r.y=o.top(r.x)+2;r.sl=0}else r.y=-16}
  r.cue=S.cues.filter(q=>q.x<=r.x&&!q.re).length;if(keep){keep.st='intro';keep.t=0}}
// A robot that looks a second and a half ahead. Used by the tests and the title screen.
export function plan(S,r,H=1.5){let best=-1e9,bh=false;const C=[[9,0],[0,9],[.22,9],[.5,9],[.9,9],[-.22,9],[-.5,9],[-.9,9]];
  for(const c of C){const q=clone(r);let t=0,hp=r.hp;const h=c[0]===9?()=>true:c[0]===0?()=>false:c[0]>0?()=>t<c[0]:()=>t>-c[0];while(t<H&&!q.over&&!q.win){step(S,q,h(),1/50);t+=1/50}
    const v=(q.x-r.x)*(r.boss?.06:.5)+(q.stars-r.stars)*1.2+(q.pearls-r.pearls)*(r.pw||60)+(r.aim?r.aim(q,r):0)+(q.friends-r.friends)*50+(q.hp-hp)*150-(q.over?400:0)+q.s*.15+(q.m.loops-r.m.loops)*20+(q.m.crystal-r.m.crystal)*25+(q.boss?(r.boss.hp-q.boss.hp)*300+(q.boss.orbs-r.boss.orbs)*40+(q.boss.hint?q.boss.hint(q):0):0)+(q.win?300:0)-(q.m.hits-r.m.hits)*60-(q.stun>0?10:0);
    if(v>best){best=v;bh=h===undefined?false:(c[0]===9||c[0]>0)}}return bh}

// Free jump: the old endless game. How high can you go?
function endless(S,r,ev){while(r.nextDyn<r.x+230){const x=r.nextDyn,q=rnd(r),h=cl(r.t/110,0,1);
    if(q<.42){const y=-12-rnd(r)*34,b=(rnd(r)-.5)*16,n=5+(rnd(r)*4|0);for(let i=0;i<n;i++)add(r,{k:'star',x:x+i*4,y:cl(y+Math.sin(i/n*Math.PI)*b,-60,-5)})}
    else if(q<.56+h*.2&&r.t>6)add(r,{k:'urchin',x,y:-14-rnd(r)*40,ay:6,p:rnd(r)*6});else if(q<.64+h*.2)add(r,{k:'jelly',x,y:-3});else if(q<.68+h*.2)add(r,{k:r.hp<3?'heart':'power',x,y:-20-rnd(r)*30});else add(r,{k:'ring',x,y:-18-rnd(r)*26});r.nextDyn+=36-h*8+rnd(r)*22}
  if(r.mode==='air'&&r.y>600&&!r.moon){r.moon=1;r.stars+=100;r.vy=Math.min(r.vy,26);ev('touchMoon')}}
