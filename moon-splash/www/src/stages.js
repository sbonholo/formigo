// Every stage, written by hand. x goes right, the sea surface is y=0, the sea bed about -74.
import {curve,rail,TAU,cl} from './sim.js';
export const WORLDS=[
 {id:'reef',n:'Sunset Reef',line:'The Moon is very far away. Baby Orca wants to touch it anyway.',out:'Captain Puff lets you pass. Down below, something is glowing.'},
 {id:'caves',n:'Glow Caves',line:'A short cut under the world. It is dark, and it is not empty.',out:'The Kraken is afraid of the light. He swims off, sulking.'},
 {id:'frost',n:'Frost Sea',line:'The sea has a lid on it. Good thing orcas are strong.',out:'Big Tusk takes a bath. Dark clouds are waiting ahead.'},
 {id:'storm',n:'Storm Coast',line:'Giant waves, loud clouds, and the wind has lost the map.',out:'King Grumble has rained himself happy. The sky is open!'},
 {id:'moon',n:'Moon Road',line:'Rivers in the sky. Planets made of water. Nearly there.',out:''}];
function B(o){ // the builder
  const S={sea:true,cave:false,g:42,ice:[],solids:[],bodies:[],rails:[],zones:[],sky:[],chases:[],cues:[],checks:[],items:[],seed:11,floorP:null,...o},I=S.items,b={S,
   it:(k,x,y,o={})=>{I.push({k,x,y,...o});return b},
   stars:(x,y,n=6,dx=4.6,dy=0,bow=0)=>{for(let i=0;i<n;i++)I.push({k:'star',x:x+i*dx,y:y+i*dy+Math.sin(i/(n-1||1)*Math.PI)*bow});return b},
   ring:(x,y,v)=>b.it('ring',x,y,{v}),urchin:(x,y,o)=>b.it('urchin',x,y,o),jelly:(x,y,o)=>b.it('jelly',x,y,{p:x%6,...o}),pearl:(x,y)=>b.it('pearl',x,y,{n:I.filter(i=>i.k==='pearl').length}),
   friend:(x,y,o)=>b.it('friend',x,y,o),heart:(x,y)=>b.it('heart',x,y),power:(x,y)=>b.it('power',x,y),crystal:(x,y,h=11,o)=>b.it('crystal',x,y,{h,...o}),
   loop:(x,y,R=18,turns=1,o={})=>{const p=[],n=40*turns,adv=(o.adv||15)*turns;for(let i=0;i<=n;i++){const t=i/n,a=t*TAU*turns;p.push([x+Math.sin(a)*R+adv*t,y+R-Math.cos(a)*R,(t-.5)*-10*turns])}S.rails.push(rail(p,{kind:'loop',turns,v:o.v||88,...o}));
     for(let i=3;i<n-2;i+=5)I.push({k:'star',x:p[i][0],y:p[i][1]});return b},
   cork:(x0,x1,y,turns=2,R=8,o={})=>{const p=[],n=30*turns;for(let i=0;i<=n;i++){const t=i/n,a=t*TAU*turns,f=Math.min(1,t*8,(1-t)*8);p.push([x0+(x1-x0)*t,y+(1-Math.cos(a))*R*f,Math.sin(a)*R*f])}S.rails.push(rail(p,{kind:'cork',v:95,...o}));for(let i=3;i<n-2;i+=5)I.push({k:'star',x:p[i][0],y:p[i][1]});return b},
   spout:(x,h=70,o={})=>{const p=[];for(let i=0;i<=60;i++){const t=i/60,a=t*TAU*3.5;p.push([x+t*26+Math.sin(a)*(3+t*6),-8+(h+8)*t,Math.cos(a)*(3+t*6)])}S.rails.push(rail(p,{kind:'spout',v:92,fix:1,exit:.75,out:.8,rad:24,h,...o}));return b},
   whale:(x,h=90,o={})=>{const p=[];for(let i=0;i<=30;i++){const t=i/30;p.push([x+t*44,-34+t*36,0])}for(let i=1;i<=30;i++){const t=i/30;p.push([x+44+t*8,2+t*h,Math.sin(t*9)*2])}S.rails.push(rail(p,{kind:'whale',any:1,hi:45,v:78,fix:1,exit:.6,out:.9,h,...o}));return b},
   ride:(pts,o)=>{const c=curve(pts.map(p=>[p[0],p[1]])),z=curve(pts.map(p=>[p[0],p[2]||0])),q=[],a=pts[0][0],e=pts[pts.length-1][0];for(let x=a;x<e;x+=4)q.push([x,c(x),z(x)]);q.push([e,c(e),z(e)]);S.rails.push(rail(q,{v:90,rad:12,...o}));if(o.stars!==0)for(let i=6;i<q.length-2;i+=5)I.push({k:'star',x:q[i][0],y:q[i][1]});return b},
   river:(x0,x1,pts,h=14,o={})=>{S.bodies.push({id:S.bodies.length+1,x0,x1,c:typeof pts==='function'?pts:curve(pts),h,...o});return b},
   ball:(x,y,r,o={})=>{S.bodies.push({id:S.bodies.length+1,ball:1,x,y,r,...o});return b},
   cave:p=>{S.cave=true;S.sea=false;const c=curve(p.map(q=>[q[0],q[1]])),h=curve(p.map(q=>[q[0],q[2]])),n=x=>Math.sin(x*.07)*1.6+Math.sin(x*.19+1)*.8;S.floor=x=>c(x)-h(x)+n(x);S.ceil=x=>c(x)+h(x)+n(x+40);S.mid=c;return b},
   rock:(x0,x1,y,h,o={})=>{const f=x=>{const u=cl((x-x0)/(x1-x0),0,1);return Math.pow(Math.sin(u*Math.PI),.55)},yy=typeof y==='function'?y:()=>y;S.solids.push({x0,x1,top:x=>yy(x)+h*f(x),bot:x=>yy(x)-h*f(x),kind:'rock',...o});return b},
   hill:(x0,x1,pts,o={})=>{const c=typeof pts==='function'?pts:curve(pts);S.solids.push({x0,x1,top:c,bot:()=>-90,slide:1,kind:'snow',...o});return b},
   ice:(a,e)=>{S.ice.push([a,e]);return b},zone:(x0,x1,y0,y1,o)=>{S.zones.push({x0,x1,y0,y1,...o});return b},sky:(x0,x1,o)=>{S.sky.push({x0,x1,...o});return b},gift:(x0,x1,g,o)=>{S.sky.unshift({x0,x1,gid:S.sky.length+1,gift:g,...o});return b},
   bolt:(...x)=>{x.forEach(x=>I.push({k:'bolt',x,y:0}));return b},
   chase:(x0,x1,kind,v,o={})=>{S.chases.push({x0,x1,kind,v,...o});return b},check:(...x)=>{S.checks.push(...x);return b},cue:(x,n,o={})=>{S.cues.push({x,n,...o});return b},hint:(x,text,done,o)=>b.cue(x,'hint',{text,done,...o}),
   end:()=>{const fp=S.floorP&&curve(S.floorP);if(!S.floor)S.floor=fp||(()=>-74);if(!S.ceil)S.ceil=()=>1e9;I.sort((a,b)=>a.x-b.x);S.cues.sort((a,b)=>a.x-b.x);S.rails.sort((a,b)=>a.pts[0][0]-b.pts[0][0]);S.reach=Math.max(0,...I.map(i=>i.from||0))*.6;return S}};return b}
const shoot=(x,y,v,a,t,g=42)=>[x+Math.cos(a)*v*t,y+Math.sin(a)*v*t-g*t*t/2];
const arc=(b,x,y,v,a,t0,t1,n,g=42)=>{for(let i=0;i<n;i++){const p=shoot(x,y,v,a,t0+(t1-t0)*i/(n-1),g);b.it('star',p[0],p[1])}return b};
const end=(R)=>R.pts[R.pts.length-1];
const M=(t,f)=>({t,f});
export const STAGES=[
// ---------- 1 Sunset Reef
{w:0,n:'First Splash',par:55,m:M('Do 3 flips in one jump',r=>r.m.flips>=3),make(){const b=B({len:1750,theme:'reef'});
  b.hint(10,'Hold to dive','dive').hint(70,'Let go to fly up!','air').hint(200,'In the air, hold to spin','flip').hint(330,'Land nose first','perfect');
  b.stars(60,-26,6,5,-2.6).stars(120,-38,5,5,3).sky(0,420,{}).sky(420,1700,{b:.35,max:2});
  b.ring(250,-34).stars(290,-44,6,5,0,-8).ring(430,-40).urchin(560,-26).stars(520,-50,8,5,0,-6).pearl(600,-64).ring(660,-36);
  b.hint(735,'Swim into the loop!',0).loop(780,-7,19,1,{v:84,fix:1,exit:.95});const e=end(b.S.rails[0]);arc(b,e[0],e[1],88.2,.95,.25,2.5,12);const p=shoot(e[0],e[1],88.2,.95,1.7);b.pearl(p[0],p[1]);
  b.check(960).urchin(1040,-40).stars(1000,-18,5).stars(1060,-58,6).ring(1110,-46).heart(1170,-30);
  b.cue(1185,'rumble').whale(1250,96);const w=end(b.S.rails.at(-1));const q=shoot(w[0],w[1],70.2,.6,1.3);arc(b,w[0],w[1],70.2,.6,.2,1.2,6);b.pearl(q[0],q[1]);arc(b,w[0],w[1],70.2,.6,1.5,2.6,7);b.cue(1305,'moonpeek');
  b.stars(1560,-30,8,5,0,-10).ring(1640,-34);return b.end()}},
{w:0,n:'Loop Lagoon',par:56,m:M('Ride every loop',r=>r.m.loops>=5),make(){const b=B({len:2310,theme:'reef'});
  b.sky(0,2250,{b:.3,max:2}).stars(70,-30,6).ring(150,-36).urchin(230,-50).loop(310,-7,17,1,{v:86,fix:1,exit:1.0});
  b.cue(330,'dolphins').river(375,800,[[375,46],[480,52],[600,38],[700,52],[800,58]],14,{kind:'sky'}).hint(370,'A river in the sky! Dive in',0);
  b.stars(430,50,6).stars(520,46,6).ring(600,40).stars(650,45,6).pearl(740,64).jelly(700,-3).jelly(520,-3);
  b.urchin(480,-44,{ay:9}).stars(440,-20,6).stars(560,-56,7).ring(620,-42).urchin(690,-30,{ay:9,p:2}).stars(730,-50,6);
  b.check(880).cue(900,'dolphins').cork(960,1130,-34,3,9).loop(1160,-26,16,2,{v:95});
  b.rock(1400,1590,-41,9).hint(1340,'Two ways!',0).stars(1430,-66,8,8).crystal(1475,-66,10).pearl(1545,-66).stars(1440,-26,8,8).urchin(1510,-16).ring(1620,-40);
  b.jelly(1670,-2).jelly(1735,-2).jelly(1800,-2).stars(1690,30,6).stars(1755,34,6).check(1800).ring(1830,-36).loop(1890,-7,21,1,{v:96,fix:1,exit:1.05});const e=end(b.S.rails.at(-1));arc(b,e[0],e[1],100.8,1.05,.3,3.4,16);const p=shoot(e[0],e[1],100.8,1.05,2.1);b.pearl(p[0],p[1]);b.loop(2172,-9,16,1);return b.end()}},
{w:0,n:'Shark Surprise',par:52,m:M('Do not get bitten',r=>r.m.bitten===0),make(){const b=B({len:2150,theme:'reef'});
  b.sky(0,2150,{b:.3,max:2}).stars(60,-20,8,5).stars(130,-44,8,5,0,8).friend(230,-40,{a:'turtle'}).stars(260,-30,6).pearl(330,-66).ring(380,-34);
  b.cue(430,'calm').cue(500,'shark').chase(520,1640,'shark',43,{gap:80,slow:1,far:92}).hint(560,'Jump! Sharks are slow when you fly','air');
  b.ring(600,-34).urchin(680,-22).urchin(700,-52).stars(650,-38,8,5).jelly(780,-3).ring(840,-44).urchin(900,-34,{ay:12}).stars(930,-20,6).stars(930,-56,6).power(1000,-38).urchin(1040,-30).urchin(1070,-46).urchin(1100,-24).urchin(1130,-52).check(1170);
  b.ring(1200,-40).river(1230,1470,[[1230,34],[1330,44],[1470,36]],13,{kind:'sky'}).jelly(1210,-3).stars(1280,40,6).pearl(1370,48).urchin(1290,-30,{ay:10}).urchin(1370,-46,{ay:10,p:2}).ring(1430,-36).stars(1460,-50,6).jelly(1540,-3).heart(1600,-36);
  b.hint(1610,'Into the loop!',0).loop(1680,-9,20,2,{v:104,fix:1,exit:1.0});const e=end(b.S.rails.at(-1));arc(b,e[0],e[1],109.2,1,.4,3.2,14);const p=shoot(e[0],e[1],109.2,1,2.2);b.pearl(p[0],p[1]);b.cue(1690,'sharkout').stars(2000,-30,8).ring(2070,-34);return b.end()}},
{w:0,n:'Captain Puff',boss:1,par:32,m:M('Win without a scratch',r=>r.m.hits===0),make(){const b=B({len:1e6,theme:'reef',boss:'puff',start:-30});b.sky(-100,1e6,{});b.cue(5,'boss',{text:'Captain Puff',sub:'Spiky? Stay deep. Soft? Jump on him!'});return b.end()}},
// ---------- 2 Glow Caves
{w:1,n:'Lights Out',par:55,m:M('Wake 5 glow snails',r=>r.friends>=5),make(){const b=B({len:2150,theme:'caves',cruise:52});
  b.cave([[-200,-20,30],[150,-22,26],[330,-60,22],[520,-95,24],[700,-100,36],[900,-88,24],[1080,-120,22],[1250,-150,36],[1480,-140,24],[1650,-100,22],[1850,-70,28],[2150,-40,30],[2500,-40,30]]);
  b.stars(60,-26,8,6).friend(190,-32,{a:'snail'}).stars(280,-52,8,6,-2).jelly(380,-84,{c:2}).stars(430,-82,6,6,-2).urchin(500,-104).friend(540,-82,{a:'snail'});
  b.hint(585,'Two ways!',0).rock(620,810,-100,9).stars(650,-82,10,7).stars(650,-120,6,7).friend(740,-121,{a:'snail'}).pearl(770,-120).urchin(715,-78).crystal(690,-121,12);
  b.cue(870,'dark').hint(880,'Who turned off the lights?',0).stars(900,-88,8,6).stars(980,-96,8,6,-2).jelly(1060,-134,{c:2}).friend(1100,-112,{a:'snail'}).check(1130).urchin(1170,-142).stars(1120,-122,8,6,-1.5);
  b.rock(1190,1400,-148,9).stars(1220,-130,10,8).urchin(1300,-122).pearl(1360,-128).stars(1220,-168,10,8).friend(1320,-172,{a:'snail'}).ring(1380,-166).cue(1440,'light');
  b.stars(1470,-142,8,6,2).urchin(1540,-142,{ay:8}).ring(1600,-112).friend(1660,-90,{a:'snail'}).jelly(1720,-102,{c:2}).check(1740).stars(1760,-84,10,6,1.5).pearl(1850,-48).urchin(1900,-76,{ay:8}).urchin(1960,-44,{ay:8,p:2}).ring(2040,-50).stars(2060,-46,8,6);return b.end()}},
{w:1,n:'Eel Express',par:50,m:M('Smash 4 crystal walls at full speed',r=>r.m.crystal>=4),make(){const b=B({len:2600,theme:'caves',cruise:54});
  b.cave([[-200,-20,28],[200,-30,24],[420,-66,26],[640,-70,24],[820,-40,36],[1050,-56,26],[1250,-110,30],[1500,-150,40],[1720,-120,30],[1900,-130,26],[2100,-90,36],[2350,-70,26],[2600,-50,28],[3000,-50,28]]);
  b.hint(100,'Blue water pushes you fast',0).zone(160,420,-200,200,{v:100,flow:1}).stars(180,-32,14,9,-1).crystal(440,-66,30).stars(470,-66,8,6).urchin(560,-82).urchin(600,-54);
  b.rock(700,940,x=>-44+(x-820)*-.02,10).zone(700,950,-34,60,{v:96,flow:1}).stars(730,-22,12,9).crystal(900,-22,14).pearl(925,-18).stars(730,-66,10,9).jelly(800,-74,{c:2}).check(1000);
  b.cue(1050,'eel').hint(1060,'All aboard!',0).ride([[1120,-78,0],[1220,-112,-8],[1330,-138,8],[1440,-172,-8],[1550,-134,8],[1660,-132,0]],{kind:'eel',v:112,any:1,out:.95}).crystal(1700,-121,34);
  b.stars(1730,-118,8,6).pearl(1800,-142).urchin(1840,-112).zone(1880,2010,-300,100,{v:104,flow:1}).crystal(1990,-113,34);b.check(2020).rock(2030,2250,-84,10).stars(2060,-64,10,9).urchin(2130,-60).pearl(2190,-112).stars(2060,-106,8,9).crystal(2150,-110,16).jelly(2290,-86,{c:2}).ring(2350,-68).stars(2380,-66,12,7,.4).urchin(2450,-50,{ay:9}).ring(2530,-54);return b.end()}},
{w:1,n:'Cave-In',par:48,m:M('Finish in 46 seconds',r=>r.t<=46),make(){const b=B({len:2350,theme:'caves',cruise:54});
  b.cave([[-200,-20,30],[200,-26,28],[400,-60,24],[600,-44,24],[800,-84,26],[1000,-110,38],[1220,-96,24],[1400,-130,24],[1600,-100,26],[1800,-60,38],[2050,-40,24],[2350,-16,30],[2700,-16,30]]);
  b.stars(60,-24,8,6).friend(160,-30,{a:'snail'}).cue(230,'quake').cue(300,'cavein').chase(320,2150,'rocks',44,{gap:85,far:95}).hint(330,'The cave is falling. Go, go, go!',0);
  const fall=(x,y)=>b.it('rock',x,y,{from:95,fall:-.42,r:5});
  b.ring(360,-50).stars(400,-62,8,6).jelly(500,-70,{c:2}).ring(560,-44);fall(640,-10);b.stars(620,-54,7,6,-1);fall(740,-32);b.ring(800,-88).urchin(860,-104).pearl(880,-70);
  b.rock(920,1110,-108,10).zone(920,1110,-140,-112,{v:98,flow:1}).stars(950,-132,10,9).stars(950,-86,8,9).pearl(1050,-82).heart(1020,-86).check(1130).ring(1190,-98);fall(1270,-62);b.stars(1240,-104,8,6,-1.5).jelly(1350,-146,{c:2});fall(1440,-92);b.ring(1480,-120).stars(1500,-114,8,6,1.4);fall(1610,-66);b.power(1660,-90).urchin(1700,-76).urchin(1720,-94);
  b.rock(1740,1950,-58,10).zone(1740,1950,-52,60,{v:100,flow:1}).stars(1770,-36,10,9).stars(1770,-82,8,9).pearl(1880,-82).urchin(1830,-86).check(1970).ring(2010,-44).stars(2040,-42,10,7,1).crystal(2160,-30,30).cue(2150,'caveout').stars(2200,-22,12,7);return b.end()}},
{w:1,n:'The Kraken',boss:1,par:60,m:M('Win without a scratch',r=>r.m.hits===0),make(){const b=B({len:1e6,theme:'caves',boss:'kraken',start:-30,cruise:50});b.cave([[-1e3,-30,33],[1e6,-30,33]]);b.cue(5,'boss',{text:'The Kraken',sub:'He hates light. Grab 4 light pearls!'});b.cue(6,'dark');return b.end()}},
// ---------- 3 Frost Sea
{w:2,n:'Ice Breaker',par:56,m:M('Save 5 little penguins',r=>r.friends>=5),make(){const b=B({len:2250,theme:'frost'});
  b.sky(0,2250,{b:.25,max:1}).stars(50,-24,6).ring(110,-36).ice(170,520).hint(150,'Dive deep, then smash the ice!','ice').stars(200,-50,8,6).ring(280,-46).friend(300,8,{a:'penguin'}).friend(430,-12,{a:'penguin'}).urchin(380,-30).stars(460,-56,6);
  b.jelly(560,-2).gift(520,650,{k:'friend',a:'penguin'}).ice(660,1130).pearl(720,-66).urchin(760,-20).urchin(820,-44,{ay:10}).ring(870,-50).friend(905,9,{a:'penguin'}).stars(920,-30,8,6).urchin(1000,-26,{ay:8}).ring(1050,-46).pearl(1090,26).check(1160);
  b.cue(1190,'rumble').whale(1250,70,{kind:'berg'});const w=end(b.S.rails.at(-1));arc(b,w[0],w[1],70.2,.6,.2,2.4,12);b.friend(...shoot(w[0],w[1],70.2,.6,1.3),{a:'penguin'});
  b.ice(1420,1560).ice(1590,1720).ice(1750,2060).stars(1440,6,12,9).stars(1470,-46,8,6).urchin(1560,-34,{ay:10}).ring(1640,-46).rock(1660,1830,-46,9).stars(1690,-66,9,9).pearl(1760,-66).crystal(1720,-66,10).check(1850).friend(1900,9,{a:'penguin'}).urchin(1940,-24).ring(1990,-46).stars(2080,-30,8,6).ring(2150,-34);return b.end()}},
{w:2,n:'Snow Slide',par:46,m:M('Do 4 flips in one jump',r=>r.m.flips>=4),make(){const b=B({len:2700,theme:'frost'});
  b.stars(50,-24,6).ring(110,-34).spout(190,104,{kind:'geyser',exit:.15,out:.7,any:1}).hint(215,'Hold downhill, let go uphill!',0);
  const H=x=>{const u=cl((x-250)/1750,0,1);return 92-84*u+(-Math.cos((x-250)/142*TAU)*(10+u*4)+10)*cl((x-250)/120,0,1)};b.hill(238,1060,H).hill(1120,2030,x=>H(x)+(x>1990?0:0));
  for(let k=0;k<12;k++){const x=250+142*k+(k>5?0:0);if(k&&x<2000){const v=x,t=x+71;b.stars(v-16,H(v)+5,5,8);if(k%3!==1)arc(b,t,H(t)+4,82,.62,.15,1.5,6)}}
  b.it('urchin',745,H(745)+3.5,{spike:1,r:4.4}).it('urchin',1318,H(1318)+3.5,{spike:1,r:4.4}).it('urchin',1672,H(1672)+3.5,{spike:1,r:4.4});
  const P=(k,n)=>{const x=250+142*k;b.gift(x+20,x+125,{k:'pearl',n},{minT:1.2,low:1.0})};P(2,0);P(3,0);b.cue(560,'rumble').cue(600,'snowball').chase(610,1960,'snowball',44,{gap:92,far:98}).hint(640,'Snowball!',0);b.check(700);
  b.spout(1078,74,{kind:'geyser',exit:.3,out:.7,any:1,hi:12}).jelly(1090,40).ring(1160,H(1160)+5,24);P(7,1);P(8,1);b.check(1400).power(1535,H(1535)+6);P(10,2);P(11,2);
  b.sky(2000,2700,{b:.4,max:2}).stars(2150,-26,8,6).ring(2230,-36).check(2250).ice(2300,2480).urchin(2380,-30,{ay:9}).stars(2330,-52,10,6).ring(2450,-46).stars(2560,-28,8,6);return b.end()}},
{w:2,n:'Northern Lights',par:58,m:M('Swim in all 5 rivers of light',r=>r.m.rivers>=5),make(){const b=B({len:2600,theme:'frost',night:1});
  b.sky(0,2600,{b:.35,max:2}).stars(50,-28,6).ring(120,-38).ice(180,380).ring(300,-48).stars(220,-52,8,6).spout(410,52,{kind:'geyser',any:1,hi:14,exit:.5,out:.75});
  const L=(a,e,p,h=14)=>b.river(a,e,p,h,{kind:'light'});b.hint(440,'The lights are water!',0);
  L(470,800,[[470,58],[560,66],[660,48],[800,62]]);b.stars(500,56,8,7).stars(600,56,8,7).ring(700,54).pearl(745,66);
  L(880,1180,[[880,56],[980,78],[1080,66],[1180,84]]);b.stars(915,64,8,7).stars(1010,72,8,7).urchin(1090,62).ring(1130,78).check(1200);
  b.jelly(850,-2).jelly(1240,-2).spout(1215,58,{kind:'geyser',any:1,hi:14,exit:.5,out:.75}).stars(900,-30,10,7).urchin(980,-40,{ay:10}).ring(1060,-44).pearl(1130,-66).stars(1100,-56,5);
  L(1270,1560,[[1270,70],[1370,92],[1470,76],[1560,92]]);b.stars(1310,78,8,7).stars(1400,84,8,7).urchin(1470,86).ring(1510,82);
  L(1645,1930,[[1645,84],[1740,104],[1840,92],[1930,112]]);b.stars(1680,92,8,7).stars(1780,100,8,7).urchin(1850,100).pearl(1895,104).check(1960).ice(1500,1720).stars(1540,-48,12,7).urchin(1640,-28,{ay:8}).ring(1740,-44).spout(1600,86,{kind:'geyser',any:1,hi:14,exit:.4,out:.7,rad:16});b.spout(1985,76,{kind:'geyser',any:1,hi:14,exit:.5,out:.8});
  L(2040,2360,[[2040,88],[2140,104],[2240,70],[2360,44]],15);b.stars(2070,92,8,7).stars(2160,96,8,7,-2).ring(2250,70).stars(2270,62,8,7,-1.5);b.stars(2440,-26,10,7).ring(2530,-34);return b.end()}},
{w:2,n:'Big Tusk',boss:1,par:45,m:M('Win without a scratch',r=>r.m.hits===0),make(){const b=B({len:1e6,theme:'frost',boss:'tusk',start:-34,iceNeed:54});b.ice(-400,1e6);b.cue(5,'boss',{text:'Big Tusk',sub:'When he laughs, smash the ice under him!'});return b.end()}},
// ---------- 4 Storm Coast
{w:3,n:'Big Swell',par:56,m:M('Land 4 perfect dives in a row',r=>r.m.combo>=4),make(){const b=B({len:2350,theme:'storm',swell:{A:curve([[0,2],[250,9],[1100,13],[1800,15],[2300,5]]),k:TAU/165,w:.8}});
  b.sky(0,500,{b:.2,max:1}).sky(500,2350,{b:.3,s:.28,max:2}).stars(60,-30,8,6).ring(160,-40).hint(190,'Jump off the top of a wave',0).stars(240,-48,8,6).urchin(360,-44,{ay:8}).ring(430,-44).hint(520,'Storm cloud? Let go!','calm');
  b.stars(480,-34,8,6).pearl(560,-67).ring(640,-44).urchin(700,-36,{ay:10}).spout(790,92);const w=end(b.S.rails.at(-1));b.hint(770,'Ride the twister!',0);b.river(850,1130,[[850,96],[960,82],[1060,92],[1130,84]],13,{kind:'cloud'}).stars(880,92,8,7).ring(980,82).pearl(1070,96).check(1000);
  b.stars(880,-36,8,6).bolt(960,1040,1120).stars(1000,-46,8,6).ring(1100,-48).jelly(1180,8).bolt(1260,1320).stars(1240,-44,8,6).urchin(1380,-38,{ay:12}).heart(1420,-40).ring(1460,-44).check(1480);
  b.bolt(1530,1580,1640).stars(1520,-50,10,7).spout(1740,104,{exit:.9});const e=end(b.S.rails.at(-1));arc(b,e[0],e[1],73.6,.9,.3,3,12);b.pearl(...shoot(e[0],e[1],73.6,.9,1.5));b.power(2010,-40).urchin(2060,-30).urchin(2090,-50).ring(2150,-40).stars(2200,-30,10,7);return b.end()}},
{w:3,n:'Rogue Wave',par:50,m:M('Finish in 50 seconds',r=>r.t<=50),make(){const b=B({len:2450,theme:'storm',swell:{A:curve([[0,3],[500,7],[2000,9],[2400,3]]),k:TAU/150,w:.9}});
  b.sky(0,2450,{b:.32,s:.12,max:2}).stars(60,-30,8,6).cue(150,'rumble').ring(200,-40).cue(330,'wave').chase(350,2150,'wave',44,{gap:88,far:96,slow:1}).hint(370,'Do not look back!',0);
  const junk=(x,y,o)=>b.it('urchin',x,y,{barrel:1,...o});
  b.ring(420,-40);junk(500,-4,{ay:2});b.stars(470,-44,10,6);junk(580,-36,{ay:12});b.ring(640,-46).jelly(700,6);junk(780,-4,{ay:2});junk(800,-50);b.stars(760,-28,8,6).pearl(850,-67).ring(900,-44).loop(970,-10,18,1,{v:96}).check(1020);
  b.rock(1060,1260,-40,9,{kind:'ship'}).stars(1090,-64,10,9).crystal(1130,-65,10).pearl(1200,-65).stars(1090,-20,9,9);junk(1170,-26);b.ring(1290,-40);junk(1360,-30,{ay:14});junk(1410,-52,{ay:8,p:2});b.stars(1330,-16,8,6).spout(1470,70,{exit:.6}).river(1545,1740,[[1545,76],[1640,68],[1740,74]],12,{kind:'cloud'}).stars(1575,74,8,7).pearl(1690,72);
  b.ring(1540,-42);junk(1620,-26,{ay:10});b.stars(1600,-48,8,6).ring(1700,-44).check(1760).jelly(1810,6).power(1880,-38);junk(1930,-30);junk(1950,-46);junk(1980,-20);b.ring(2060,-40).hint(2080,'Hold on!',0).loop(2170,-10,22,2,{v:112,fix:1,exit:1.0}).cue(2180,'waveout').stars(2380,-30,6);return b.end()}},
{w:3,n:'Topsy-Turvy',par:56,m:M('Free 5 lost seagulls',r=>r.friends>=5),make(){const b=B({len:2400,theme:'storm',swell:{A:()=>5,k:TAU/140,w:.8}});
  b.sky(0,2400,{b:.35,max:2}).stars(60,-30,8,6).friend(180,-30,{a:'gull'}).ring(240,-40).stars(280,-50,8,6).bolt(400,440).cue(450,'flip').hint(470,'Oh! The sea is in the sky!',0);
  b.stars(500,-34,10,6).ring(590,-42).urchin(660,-26,{ay:8}).friend(720,-58,{a:'gull'}).stars(700,-46,6).jelly(800,3).gift(780,905,{k:'friend',a:'gull'}).pearl(930,-67).ring(980,-42).check(1020);
  b.cue(1060,'unflip').loop(1120,-9,18,1,{v:96,fix:1,exit:1}).river(1185,1430,[[1185,50],[1300,62],[1430,52]],14,{kind:'cloud'}).cue(1230,'flip').stars(1215,54,8,7).ring(1300,62).pearl(1360,64).friend(1400,54,{a:'gull'}).urchin(1260,-36,{ay:10}).stars(1240,-50,8,6).ring(1350,-42);
  b.cue(1540,'unflip').stars(1500,-40,8,6).check(1580).bolt(1640,1690).ring(1660,-46).cue(1740,'flip').urchin(1800,-40,{ay:12}).spout(1870,78,{any:1,hi:25});const e=end(b.S.rails.at(-1));b.friend(...shoot(e[0],e[1],73.6,.75,.6),{a:'gull'}).stars(1860,-50,8,6).pearl(...shoot(e[0],e[1],73.6,.75,1.35)).cue(2040,'unflip').ring(2100,-42).friend(2150,-30,{a:'gull'}).urchin(2210,-44).stars(2230,-28,10,7);return b.end()}},
{w:3,n:'King Grumble',boss:1,par:38,m:M('Win without a scratch',r=>r.m.hits===0),make(){const b=B({len:1e6,theme:'storm',boss:'grumble',start:-34,swell:{A:()=>5,k:TAU/150,w:.8}});b.sky(-100,1e6,{b:0});b.cue(5,'boss',{text:'King Grumble',sub:'Sparks? Hide deep. Raining? Jump at him!'});return b.end()}},
// ---------- 5 Moon Road
{w:4,n:'Sky Rivers',par:52,m:M('Never fall',r=>!r.m.hits),make(){const b=B({len:2600,theme:'moon',sea:false,g:30,fall:-62,cruise:52});const R=(a,e,p,h=15)=>b.river(a,e,p,h,{kind:'sky'});
  R(-120,330,[[-120,0],[100,6],[220,-8],[330,12]],17);b.hint(20,'No sea down there. Jump from river to river',0).stars(40,4,8,7).stars(150,-4,8,7).ring(250,-2).ring(305,8);
  R(378,724,[[378,14],[520,22],[620,6],[720,26]]);b.stars(430,14,8,7).urchin(530,26).stars(550,16,8,7).pearl(636,2).ring(695,20);
  b.river(500,700,[[500,78],[600,86],[700,76]],12,{kind:'light'}).jelly(470,20).stars(530,82,10,7).pearl(650,86);
  R(772,1084,[[772,26],[900,10],[1000,24],[1084,40]]);b.stars(820,24,8,7).urchin(900,2,{ay:6}).stars(920,16,8,7).ring(1050,34).check(1000);
  b.hint(1110,'Catch the comet!',0).ride([[1120,62,0],[1200,92,-8],[1290,70,8],[1380,104,-8],[1470,72,0]],{kind:'comet',v:104,rad:24,out:.9});
  R(1470,1770,[[1470,46],[1620,58],[1770,50]],17);R(1128,1425,[[1128,34],[1260,20],[1425,40]],14);b.stars(1160,28,10,7).urchin(1260,22).ring(1390,34);b.stars(1540,50,8,7).urchin(1620,70).stars(1650,56,8,7).ring(1735,48).check(1700);
  R(1815,2090,[[1815,54],[1960,36],[2090,54]]);b.stars(1870,48,8,7).jelly(1960,28).pearl(1985,88).stars(1990,40,8,7).ring(2055,46);b.ball(2160,60,24).stars(2145,60,6,6).ball(2245,72,23).stars(2231,72,6,6);R(2308,2760,[[2308,68],[2480,60],[2760,72]],18);b.stars(2380,68,12,8).ring(2520,62);return b.end()}},
{w:4,n:'Water Planets',par:56,m:M('Visit 10 water planets',r=>(r.m.planets||0)>=10),make(){const b=B({len:2500,theme:'moon',sea:false,g:17,fall:-70,cruise:54,pull:34,turn:3.6});
  const W=(x,y,r,o)=>b.ball(x,y,r,o);b.river(-120,170,[[-120,0],[60,-4],[170,12]],17,{kind:'sky'}).hint(20,'Planets made of water!',0).stars(40,0,8,7).ring(140,6);
  const P=[[265,24,26],[365,44,24],[465,30,26],[575,54,28],[690,40,24],[795,62,26],[910,46,30]];P.forEach(p=>{W(...p);b.stars(p[0]-12,p[1],5,6,0,4)});b.pearl(575,90).urchin(465,64,{ay:6}).ring(795,62).pearl(903,36);
  const mt=(x,y)=>b.it('meteor',x+110,y+70,{from:110,run:-1,fall:-.64,r:5});
  b.check(900).river(1000,1180,[[1000,56],[1090,70],[1180,60]],15,{kind:'sky'}).stars(1025,62,8,7).power(1120,68);mt(1180,70);mt(1230,84);mt(1290,76);mt(1345,90);
  const Q=[[1265,76,24],[1370,92,26],[1480,76,24],[1585,98,28],[1700,82,26]];Q.forEach(p=>{W(...p);b.stars(p[0]-12,p[1],5,6,0,-4)});b.jelly(1480,46).pearl(1585,136).check(1690);b.ring(1700,82);
  b.ride([[1775,100,0],[1870,128,-9],[1970,98,9],[2070,118,0]],{kind:'comet',v:104,rad:26,out:.85});W(1800,70,20);W(1900,60,22);W(2000,76,22);W(2110,92,28);b.stars(2098,92,5,6).power(1900,60);mt(2190,108);mt(2260,100);W(2220,106,24);b.stars(2208,106,5,6);b.river(2310,2760,[[2310,104],[2450,112],[2760,104]],18,{kind:'light'}).stars(2340,108,12,8);return b.end()}},
{w:4,n:'Comet Chase',par:48,m:M('Finish in 42 seconds',r=>r.t<=42),make(){const b=B({len:2650,theme:'moon',sea:false,g:24,fall:-66,cruise:56,pull:30,vmax:118});const R=(a,e,p,h=15,k='light')=>b.river(a,e,p,h,{kind:k});
  R(-120,380,[[-120,0],[80,4],[220,-10],[380,10]],17);b.stars(40,2,8,7).stars(140,-6,8,7).cue(240,'hole').hint(260,'A black hole! Swim!',0).chase(260,2380,'hole',43,{gap:92,far:98}).ring(260,-6).ring(350,4);
  R(450,760,[[450,8],[560,26],[660,8],[760,28]]);b.ring(480,12).stars(510,18,8,7).urchin(600,22).stars(630,10,8,7).pearl(655,-1).ring(735,22);b.ride([[800,46,0],[880,80,-8],[970,52,8],[1060,86,0]],{kind:'comet',v:114,rad:22,out:.9});
  R(830,1100,[[830,24],[960,8],[1100,30]],14);b.stars(860,20,10,7).urchin(960,12).ring(1070,24).check(1100).ball(1185,50,24).stars(1173,50,5,6).ring(1185,50).ball(1290,66,24).pearl(1290,46);
  R(1370,1640,[[1370,58],[1500,74],[1640,56]],15);b.stars(1400,62,8,7).zone(1400,1640,20,110,{v:108,flow:1}).urchin(1500,84,{ay:5}).stars(1520,70,10,7).it('meteor',1720,134,{from:110,run:-1,fall:-.64,r:5}).check(1620);
  b.jelly(1700,56).ride([[1740,92,0],[1830,126,-9],[1930,90,9],[2030,124,-9],[2130,96,0]],{kind:'comet',v:116,rad:28,out:.9});R(1740,2040,[[1740,54],[1880,38],[2040,62]],14);b.stars(1770,50,10,7).urchin(1880,42).ring(2010,56).ball(2130,74,22);
  R(2200,2800,[[2200,80],[2330,92],[2460,76],[2800,88]],18,'sky');b.stars(2230,84,8,7).power(2300,90).ring(2360,88).pearl(2430,64).stars(2480,80,14,8).cue(2400,'holeout');return b.end()}},
{w:4,n:'The Last Jump',boss:1,par:90,m:M('Win without a scratch',r=>r.m.hits===0),make(){const b=B({len:1e6,theme:'moon',sea:false,g:30,boss:'moon',start:10,cruise:52,fall:-66});b.river(-300,1e6,x=>8+Math.sin(x/95)*8,18,{kind:'light'});b.cue(5,'boss',{text:'Astro Kraken',sub:'Arms up? Swim. Arms down? Land on him!'});return b.end()}},
];
STAGES.forEach((s,i)=>{s.i=i;s.k=STAGES.filter((q,j)=>q.w===s.w&&j<i).length+1;s.id=(s.w+1)+'-'+(s.boss?'B':s.k)});
export const makeStage=i=>{const d=STAGES[i],S=d.make();S.i=i;S.def=d;return S};

export const freeStage=()=>{const b=B({len:1e9,theme:'reef',endless:1,vup:28,cruise:48,seed:Math.random()*1e6|0});b.sky(-1e3,1e9,{b:.5,s:.2,max:4}).chase(120,1e9,'shark',24,{gap:90,far:125,slow:1});const S=b.end();S.i=99;S.def={n:'Free jump',w:0,id:'free',free:1,m:M('',()=>false)};return S};
