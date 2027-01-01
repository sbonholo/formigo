// Moon Splash: joins the rules, the pictures, the sound and the menus.
import {T,U} from './kit.js';
import {UPS,cost,SKINS} from './data.js';
import {newRun,step,plan,respawn,cl,wrap,surf,centre,bodyAhead,vmaxOf,smooth} from './sim.js';
import {BOSS} from './boss.js';
import {WORLDS,STAGES,makeStage,freeStage} from './stages.js';
import {buildWorld} from './world.js';import {buildStage} from './stagegfx.js';import {makeOrca} from './orca.js';import {makeThings} from './things.js';import {makeFx} from './fx.js';
import {drawMap,nodeXY,mapH} from './map.js';import {sfx,wake,sleep,setSound,music} from './audio.js';
const $=i=>document.getElementById(i),KEY='moon-splash-v2',K=window.TutorialKit,SH=window.ShareKit;
const oops=m=>{$('err').hidden=false;$('err').textContent=m};addEventListener('error',()=>oops('Oops, something went wrong. Close the game and open it again.'));
let sv={stars:0,up:{},skin:0,own:[0],sound:true,st:{},free:0,seen:{},end:0,tip:0};
// a save from the web versions counts too
const old=v=>{const k=Object.keys(localStorage).find(k=>k.endsWith('-moon-splash-'+v));return k?JSON.parse(localStorage.getItem(k)):null};
try{const o=JSON.parse(localStorage.getItem(KEY))||old('v2'),p=!o&&old('v1');if(o)sv={...sv,...o};else if(p)sv={...sv,stars:p.stars||0,own:p.own||[0],skin:p.skin||0,sound:p.sound!==false}}catch(e){}
sv.up={tail:0,splash:0,kick:0,magnet:0,heart:0,...sv.up};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};
const SI=SH?SH.ICON:'',ic=(n,c='')=>`<svg class="${c}" viewBox="0 0 24 24"><use href="#${n}"/></svg>`,num=n=>Math.round(n).toLocaleString('en-US'),tm=s=>`${s/60|0}:${String(s%60|0).padStart(2,'0')}`;
// crescents: finish, pearls (or speed against a boss), and the stage's own challenge
const Q=i=>sv.st[STAGES[i].id]||{},cres=i=>{const q=Q(i);return[q.d,STAGES[i].boss?q.q:q.p===7,q.m].map(Boolean)},total=()=>STAGES.reduce((a,_,i)=>a+cres(i).filter(Boolean).length,0),open=i=>i===0||!!Q(i-1).d,nextI=()=>{for(let i=0;i<STAGES.length;i++)if(!Q(i).d)return i;return STAGES.length-1};
const goalsOf=d=>['Reach the end',d.boss?`Beat it in ${tm(d.par)}`:'Find the 3 pearls',d.m.t].map((t,i)=>i||!d.boss?t:'Beat '+d.n);
let R3;try{R3=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){oops('This phone or browser cannot show 3D. Try another one.');throw e}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,1,1600),W=buildWorld(scene),orca=makeOrca(),things=makeThings(scene),fx=makeFx(scene);orca.root.rotation.order='ZYX';scene.add(orca.root);
let pr=Math.min(devicePixelRatio||1,2),pxs=800;
function size(){const w=innerWidth,h=innerHeight;R3.setPixelRatio(pr);R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?58:50;cam.updateProjectionMatrix();pxs=h*pr/(2*Math.tan(cam.fov*Math.PI/360));fx.m.uniforms.px.value=pxs}addEventListener('resize',size);size();
let st='title',S,gfx,r,hold=false,time=0,slow=0,shake=0,phase=0,bend=0,D=70,cx=0,cy=0,cz=0,sk=sv.skin,growl=0,starN=0,starT=0,lastA=0,stT=0,botH=false,botT=0,hint=null,flip=false,darkTo=0,yaw=.66,rev=0,got=0,inkT=0,tasks=[],moonAt=0,moonV=0,endS=null,holdT=0,popN=0;
const later=(s,f)=>tasks.push({t:s,f});
orca.setSkin(sv.skin,SKINS[sv.skin]);
const pop=(t,s='')=>{const e=document.createElement('span');e.textContent=t;if(s){const q=document.createElement('small');q.textContent=s;e.append(q)}$('pop').replaceChildren(e);clearTimeout(pop.t);pop.t=setTimeout(()=>e.remove(),1250)};
const say=(text,done,life)=>{hint={text,done,life:life||(done?6.5:2.8),t:0};$('hint').textContent=text;$('hint').hidden=false;$('hint').style.animation='none';$('hint').offsetWidth;$('hint').style.animation=''},unsay=()=>{hint=null;$('hint').hidden=true},TF={},did=k=>{if(st==='play')TF[k]=1;if(hint&&hint.done===k)unsay()};
const setFlip=v=>{if(flip===v)return;flip=v;$('c').classList.toggle('topsy',v)};
const CONF=['#ffd21f','#ff4d6d','#19e0c8','#ffffff','#8a5cff'],FUN=['Perfect!','Smooth!','Awesome!','Amazing!','Unreal!','Legend!'];
const sides=()=>S.cave?['#9af0ff','#ffffff','#b9a5ff']:!S.sea?['#c8fff4','#ffffff','#9ad0ff']:undefined;
function ev(e,d){const live=st==='play',A=live?sfx:null;
  switch(e){
  case'launch':fx.splash(r.x,r.y,d,r.vx,sides());A?.launch(d);if(live)did('air');break;
  case'land':{if(d.where==='snow'||d.where==='icetop'){fx.burst(r.x,r.y-1,26,20,['#ffffff','#e4f0ff','#cfe2ff'],{vx:r.vx*.4,vy:12,g:26,s:1.5});A?.snow()}else fx.splash(r.x,r.y,d.sp*(d.g?1:1.5),r.vx,sides());if(!live)break;shake=Math.max(shake,Math.min(1,d.sp/190)*(d.g?.5:1.2));
    if(d.g===2){did('perfect');A.perfect(r.combo);if(d.sp>45||d.flips)pop(r.combo>=4?FUN[Math.min(5,r.combo>>1)]:d.where==='ball'||d.where==='river'?'Nice catch!':'Perfect!',[d.flips?d.flips+(d.flips>1?' flips':' flip'):'',r.combo>1?r.combo+' in a row':''].filter(Boolean).join(', '));fx.burst(r.x,r.y+2,22,26,['#ffd21f','#fff','#ff4d6d'],{vy:22,g:30,s:1.3})}
    else if(d.g===1)A.clean();else{A.flop();pop('Belly flop!','Land nose first')}break}
  case'flip':A?.flip(d);if(live)did('flip');break;
  case'star':fx.burst(d.x,d.y,4,10,['#ffd21f','#fff'],{l:.4,s:1});if(live){starN=time-starT<.7?starN+1:0;starT=time;A.star(starN)}break;
  case'pearl':fx.burst(d.x,d.y,50,36,['#fff6e0','#d8c4f4','#ffd21f','#fff'],{l:1.1,s:1.8});if(live){got|=1<<d.n;A.pearl(d.n);slow=.22;pop('Secret pearl!',[0,1,2].filter(i=>got>>i&1).length+' of 3');pearls()}break;
  case'ring':fx.burst(d.x,d.y,20,26,['#19e0c8','#fff'],{l:.5});A?.ring();break;
  case'hit':fx.burst(d.x,d.y,22,24,['#ff3f8e','#fff']);break;
  case'hurt':if(!live)break;A.hit();shake=1;slow=.1;hearts();if(d.hp>0&&d.why!=='fall')pop('Ouch!');break;
  case'heart':fx.burst(d.x,d.y,24,22,['#ff3f63','#ff9ab0','#fff']);if(live){A.heart();hearts()}break;
  case'smash':fx.burst(d.x,d.y,30,34,['#ff3f8e','#ffd21f','#fff']);if(live){A.smash();shake=.4}break;
  case'boing':if(d.i)d.i.hitT=time;fx.burst(d.x,d.y,26,30,['#5affe0','#ffd21f','#fff']);if(live){A.boing();shake=.35;pop('BOING!')}break;
  case'bounce':fx.burst(d.x,d.y,30,36,['#ff4d6d','#ffd21f','#4c8dff','#2fc6a0'],{s:1.5});if(live){A.bounce();slow=.06;shake=.3;pop('BOING!')}break;
  case'pop':fx.burst(d.x,d.y,14,20,['#fff','#ff9aa8']);if(live){A.pop();pop('Hold to bounce!')}break;
  case'zap':fx.burst(d.x,d.y,30,34,['#ffe44d','#fff','#8a5cff'],{l:.5});if(live){A.zap();shake=.9;slow=.1;pop('ZAP!','Let go near storm clouds')}break;
  case'calm':fx.burst(d.x,d.y,12,16,['#c9b6ff','#fff']);if(live){did('calm');A.calm();pop('Sneaky!','+4 stars')}break;
  case'crystal':fx.burst(d.x,d.y,d.f?60:16,d.f?46:18,['#e6d8ff','#ff8ad0','#8a4dff','#fff'],{vx:d.f?r.vx*.6:0,s:2,l:.9,g:22});if(live){A.crystal();shake=d.f?.7:.5;if(d.f){slow=.05;pop('SMASH!','+5 stars')}else pop('Too slow!','Ride the blue water')}break;
  case'power':if(live){A.power();pop('RAINBOW SPLASH!','Nothing can stop you')}fx.burst(r.x,r.y,50,40,CONF,{s:1.8,l:1});break;
  case'friend':fx.burst(d.x,d.y,26,22,['#bff8ff','#fff','#ffd21f']);if(live){things.addPal(d.i,d.x,d.y);A.friend();pop('New friend!',r.friends+' with you')}break;
  case'orb':fx.burst(d.x,d.y,26,26,['#fff6c8','#ffe27a','#fff']);if(live){A.pearl(r.boss?r.boss.orbs:0);if(r.boss)pop('Light '+Math.min(4,r.boss.orbs+1)+' of 4')}break;
  case'bolt':fx.burst(d.x,2,26,30,['#fffbe0','#ffe44d'],{vy:14,l:.5});W.strike();if(live){A.bolt();shake=Math.max(shake,.6)}break;
  case'ice':fx.burst(d.x,0,46,34,['#ffffff','#cfe8ff','#8fd0ff'],{vy:d.down?-4:20,vx:r.vx*.3,g:40,s:2.1,l:1});if(live){did('ice');A.ice();shake=.5}break;
  case'bonk':fx.burst(d.x,-1,12,14,['#fff','#cfe8ff']);if(live){A.bonk();shake=.35;if(!hint)say('Dive deep first, then smash!','ice',3)}break;
  case'bump':A?.bonk();fx.burst(r.x,r.y,8,10,['#fff','#d8c4f4'],{l:.4});break;
  case'rail':if(live){A.rail();const t={spout:'Twister ride!',whale:'Thank you, whale!',geyser:'Geyser!',berg:'Whoa!',comet:'Comet surfing!',eel:'All aboard the eel!',cork:'Corkscrew!'}[d.kind];if(t)pop(t);if(d.kind==='loop')did('loop')}break;
  case'railEnd':if(d.kind!=='bubble')fx.burst(r.x,r.y,16,20,['#fff','#c8fff0']);else{A?.pop();fx.burst(r.x,r.y,20,20,['#c8f8ff','#fff'])}break;
  case'bubble':if(live){A.bubble();pop('Bubble to the rescue!')}break;
  case'bite':if(live){A.smash();fx.burst(r.x-4,r.y,26,26,['#fff','#ff3f63'])}break;
  case'chase':if(live&&!S.endless){A.roar();shake=.8;rev=.85;slow=.85}break;
  case'chaseEnd':if(live)pop('You got away!');break;
  case'check':if(live){A.check();pop('Checkpoint!');r.hp=Math.max(r.hp,Math.min(3,r.hp+1));hearts()}fx.burst(r.x+6,r.y,40,30,['#ffd21f','#fff6c8','#fff'],{l:.9});break;
  case'spit':A?.pop();fx.burst(d.x,d.y,10,16,['#ff8a1a','#fff']);break;
  case'stomp':A?.rumble();shake=Math.max(shake,.45);break;
  case'bossOpen':if(live){A.open();pop('Now!');if(r.boss.hp>r.boss.max-2||r.downs)say({puff:'Jump on him!',tusk:'Dive, then smash the ice under him!',grumble:'Jump at him!',moon:'Land on his helmet!'}[r.boss.k],0,4)}break;
  case'beam':W.strike();U.flash.value=1;if(live){slow=.25;pop('LIGHT BEAM!')}fx.burst(r.x,r.y,70,70,['#fff6c8','#ffe27a','#fff'],{l:.9,s:2.2});break;
  case'bossHit':fx.burst(d.x,d.y,70,50,CONF,{l:1.1,s:2.2});if(live){A.bossHit();shake=1.2;slow=.35;pop(d.hp?'BONK!':'','');bossBar()}break;
  case'bossDown':for(let k=0;k<4;k++)fx.burst(d.x+(k-1.5)*7,d.y+k*3,50,50,CONF,{l:1.7,s:2.3,g:14});if(live){A.bossDown();shake=1.6;slow=.9;pop('You did it!');unsay()}break;
  case'touchMoon':if(live){A.moon();slow=.9;pop('You touched the Moon!','+100 stars');for(let k=0;k<4;k++)fx.burst(r.x,r.y+4,45,60,CONF,{l:1.8,s:2,g:14})}break;
  case'cue':cue(d,live);break;
  case'down':if(live)goDown();break;
  case'win':if(live)goWin();break}}
const FREEZE={shark:'A SHARK!',quake:'The ground shakes...',wave:'GIANT WAVE!',snowball:'RUN!',hole:'A BLACK HOLE!',dark:'',flip:'UPSIDE DOWN!',unflip:'',light:'',cavein:'CAVE-IN!'};
function cue(c,live){const n=c.n;
  if(n==='hint'){if(live&&!(c.done&&(Q(S.i).d||TF[c.done]))&&!K?.active())say(c.text,c.done);return}
  if(n==='boss'){if(live){if(S.boss==='kraken'){rev=2.3;sfx.roar()}pop(c.text);say(c.sub,0,5)}return}
  if(n==='rumble'||n==='quake'){shake=1.1;if(live)sfx.rumble();return}
  if(n==='moonpeek'){moonV=.34;if(live){say('There it is. The Moon!',0,3)}return}
  if(n==='dolphins'){things.DP.go(time);if(live)sfx.friend();return}
  if(n==='calm'){darkTo=.35;music.hush=1;return}
  if(n==='shark'){darkTo=0;music.hush=0}
  if(n==='dark'){darkTo=.97;if(live)sfx.down();return}
  if(n==='light'){darkTo=0;if(live)sfx.power();return}
  if(n==='eel'){if(live)sfx.growl();return}
  if(n==='flip'||n==='unflip'){setFlip(n==='flip');if(live){sfx.flipw();shake=.8;slow=.5}}
  if(live&&FREEZE[n]){pop(FREEZE[n]);shake=1}}
// ---------- HUD
const hearts=()=>{const m=3+(sv.up.heart||0);$('hp').innerHTML=Array.from({length:m},(_,i)=>ic('heart',i<r.hp?'':'no')).join('')};
const pearls=()=>{$('prl').innerHTML=[0,1,2].map(i=>ic('pearl',got>>i&1?'':'no')).join('')};
const bossBar=()=>{const b=r.boss;$('boss').hidden=!b;if(b){$('boss').firstElementChild.textContent=BOSS[b.k].n;$('boss').lastElementChild.innerHTML=Array.from({length:b.max},(_,i)=>`<i class="${i<b.hp?'':'no'}"></i>`).join('')}};
const show=(...a)=>{for(const i of['title','hud','skin','shade','map','intro','talk'])$(i).hidden=!a.includes(i)};
const ink=(f,w=.45)=>{inkT=1;$('ink').classList.add('on');later(w,()=>{inkT=0;f();requestAnimationFrame(()=>setTimeout(()=>$('ink').classList.remove('on'),60))})};
function load(s){gfx?.dispose();things.clear();things.B.hide();things.H.hide();things.DP.hide();S=s;W.setTheme(S.night?'night':S.theme);gfx=buildStage(scene,S);r=newRun(S,{...sv.up});setFlip(false);darkTo=0;U.dark.value=0;music.hush=0;slow=shake=rev=0;fx.clear();fx.sea=S.sea?0:-1e9;cx=r.x;cy=r.y;cz=0;D=75;const w=S.def.w,k=S.def.free?0:(S.def.k-1)/4;moonAt=moonV=S.cave?-1:S.theme==='moon'?.42+k*.22:S.boss==='moon'?.75:[.05,.1,.16,.28][w]+k*.08;R3.compile(scene,cam)}
function start(i,skipIntro){if(inkT)return;wake();sfx.ui();tasks=[];ink(()=>{load(i==='free'?freeStage():makeStage(i));got=Q(i).p||0;hold=false;$('pop').replaceChildren();unsay();const d=S.def,first=!d.free&&d.k===1&&!sv.seen['w'+d.w];
  show('hud');$('mid').firstElementChild.hidden=!!(S.boss||S.endless);$('prl').hidden=!!(S.boss||S.endless);$('alt').hidden=!S.endless;$('track').querySelectorAll('u').forEach(u=>u.remove());if(!S.boss&&!S.endless)for(const c of S.checks){const u=document.createElement('u');u.style.left=c/S.len*100+'%';$('track').append(u)}
  hearts();pearls();bossBar();hudS='';music.world=d.w;music.mode=S.boss?'boss':'play';
  if(first){sv.seen['w'+d.w]=1;save();st='intro';stT=0;card('World '+(d.w+1),WORLDS[d.w].n,WORLDS[d.w].line)}else{st='play';if(!skipIntro&&!d.free)title(d);}if(i===0&&K?.isNew(total()>0))teach()})}
// the first dive: three small bubbles while the player really plays
const teach=replay=>{if(!K||K.active())return;for(const k in TF)delete TF[k];unsay();const on=()=>st==='play'&&r.mode!=='rail',side=innerHeight<480?'bottom':'top',gap=innerHeight<480?16:112,hand=()=>({x:innerWidth/2,y:innerHeight*(innerHeight<480?.5:.7),w:0,h:0});
  K.run([{text:'Hold to dive',done:()=>TF.dive,at:hand,gesture:'hold',side,gap,ready:on},{text:'Let go to fly',done:()=>TF.air,side,gap,ready:on},{text:'Land nose first',done:()=>TF.perfect,side,gap,ready:on,wait:14}],{replay})};
const card=(a,b,c)=>{$('intro').children[0].textContent=a;$('intro').children[1].textContent=b;$('intro').children[2].textContent=c;$('intro').hidden=false;$('intro').style.opacity=1;$('intro').style.transition=''};
const title=d=>{card(d.id,d.n,d.boss?'':d.m.t);later(1.5,()=>{$('intro').style.transition='opacity .35s';$('intro').style.opacity=0;later(.4,()=>{if($('intro').style.opacity==='0')$('intro').hidden=true})})};
const goPlay=()=>{if(st!=='intro')return;st='play';$('intro').hidden=true;title(S.def)};
function goDown(){unsay();sfx.down();hold=false;if(S.endless){st='down';ink(freeOver,1);return}st='down';stT=0;pop('Oh no!','Back to the last flag');later(.9,()=>ink(()=>{respawn(S,r);things.H.hide();setFlip(S.cues.filter(c=>c.x<=r.x&&/flip/.test(c.n)).pop()?.n==='flip');darkTo=S.cues.filter(c=>c.x<=r.x&&/^(dark|light)$/.test(c.n)).pop()?.n==='dark'?.97:0;cx=r.x;cy=r.y;fx.clear();hearts();st='play'}))}
function goWin(){st='won';stT=0;unsay();setFlip(false);darkTo=0;things.H.hide();sfx.win();shake=.5;slow=.5;for(let k=0;k<5;k++)fx.burst(r.x+10,r.y+(k-2)*8,44,54,CONF,{l:1.7,s:2.1,g:16});
  const i=S.i,d=S.def,q={...Q(i)},was=cres(i),firstTime=!q.d;q.d=1;if(d.boss){if(r.t<=d.par)q.q=1}else q.p=(q.p||0)|got;if(d.m.f(r))q.m=1;q.b=q.b?Math.min(q.b,r.t):r.t;sv.st[d.id]=q;const now=cres(i),nw=now.map((v,k)=>v&&!was[k]),add=nw.filter(Boolean).length*25;sv.stars+=r.stars+add;let unl='';if(total()>=60&&!sv.own.includes(9)){sv.own.push(9);unl='Moon orca unlocked!'}save();
  r.res={now,nw,add,i,firstTime,unl};if(S.boss==='moon')later(1.4,()=>ending());else later(d.boss?1.3:1.5,results)}
function results(){st='res';const{now,nw,add,i,unl,firstTime}=r.res,d=S.def,q=Q(i),nx=i+1,wdone=d.boss&&firstTime;show('shade');
  $('panel').innerHTML=`<h2>${d.boss?d.n+' is beaten!':d.n+' done!'}</h2>${wdone&&WORLDS[d.w].out?`<p class="sub">${WORLDS[d.w].out}</p>`:''}<div class="cr">${goalsOf(d).map((t,k)=>`<div class="${now[k]?'ok':''} ${nw[k]?'new':''}" style="--i:${k}">${ic('cres')}${t}</div>`).join('')}</div>
  <div class="stat"><span>Time</span><span>${tm(r.t)}${q.b<r.t-.5?` (best ${tm(q.b)})`:''}</span></div>${d.boss?'':`<div class="stat"><span>Pearls</span><span>${[0,1,2].map(k=>ic('pearl',q.p>>k&1?'':'no')).join(' ')}</span></div>`}<div class="stat"><span>Stars</span><span>+${r.stars}${add?` +${add}`:''}</span></div>${unl?`<div class="stat"><span>${unl}</span></div>`:''}
  <button class="buy go" id="pN">${nx<STAGES.length?(wdone?'On to '+WORLDS[d.w+1].n:'Next'):'Map'}</button><div class="two"><button class="sec" id="pA">Again</button><button class="sec" id="pM">Map</button>${SI?'<button class="sec sq" id="pS" aria-label="Share">'+SI+'</button>':''}</div>${UPS.some(u=>sv.up[u.id]<u.max&&cost(u,sv.up[u.id])<=sv.stars)?`<button class="sec" id="pU" style="width:100%;margin-top:10px">Upgrades ${ic('star','w')}</button>`:''}`;
  $('panel').scrollTop=0;nw.forEach((v,k)=>v&&later(.35*k+.4,()=>sfx.medal(k)));
  $('pN').onclick=()=>nx<STAGES.length?start(nx):map();$('pA').onclick=()=>start(i,1);$('pM').onclick=()=>map();shareBtn(()=>({big:d.boss?d.n+' beaten!':d.n,line:`${now.filter(Boolean).length} of 3 crescents in ${tm(r.t)}. Moon trip: ${total()} of 60.`,text:`I made it through ${d.n} in Moon Splash. Can you reach the Moon?`}));if($('pU'))$('pU').onclick=()=>{sfx.ui();upsPanel(results)}}
function freeOver(){st='res';const h=r.m.peak,nb=h>sv.free;sv.free=Math.max(sv.free,h);sv.stars+=r.stars;save();show('shade');$('panel').innerHTML=`<h2>${nb?'New best jump!':'Nice swim!'}</h2><div class="num">${num(h*10)} m</div><p class="sub">Best ${num(sv.free*10)} m. The Moon is at 6,000 m.</p><div class="stat"><span>Stars</span><span>+${r.stars}</span></div><button class="buy go" id="pA">Again</button><div class="two"><button class="sec" id="pU">Upgrades</button><button class="sec" id="pM">Home</button>${SI?'<button class="sec sq" id="pS" aria-label="Share">'+SI+'</button>':''}</div>`;shareBtn(()=>({big:num(h*10)+' m',line:'One jump toward the Moon',text:`I jumped ${num(h*10)} m in Moon Splash. Can you jump higher?`}));$('pA').onclick=()=>start('free');$('pM').onclick=()=>home();$('pU').onclick=()=>{sfx.ui();upsPanel(freeOverAgain)}}
const freeOverAgain=()=>{sfx.ui();home()};
// ---------- the end of the story
const LINES=[['Astro Kraken','Wait! I only wanted to see the Moon too.'],['Astro Kraken','It is so far away. I never got there.'],['Baby Orca','Then hold on to my tail!']];
function ending(){const f=()=>{$('pop').replaceChildren();endS={k:0,t:0,fly:0};st='end';show('talk');line()};f()}
const line=()=>{const l=LINES[endS.k];if(!l){show();endS.fly=.001;music.mode='play';sfx.launch(120);return}$('talk').children[0].textContent=l[0];$('talk').children[1].textContent=l[1];$('talk').hidden=false;$('talk').style.animation='none';$('talk').offsetWidth;$('talk').style.animation='';sfx.ui()};
function endStep(dt){endS.t+=dt;const b=r.boss;r.boss.friend=1;r.boss.st='friend';r.boss.hitT=0;r.a=Math.sin(time*1.6)*.08;const f=endS.fly;r.x+=(42+f*26)*dt;r.vx=42;const base=S.bodies[0].c(r.x)+26;if(!f){r.y+=(base-r.y)*Math.min(1,dt*2);b.x+=(r.x+17-b.x)*Math.min(1,dt*4)+42*dt*.9;b.y+=(r.y+4+Math.sin(time*2)*1.5-b.y)*Math.min(1,dt*3);r.mode='air';return}
  endS.fly+=dt;r.a=.55+Math.sin(time*2)*.08;r.y+=(16+f*7)*dt;b.x+=(r.x-17-b.x)*Math.min(1,dt*5)+(42+f*26)*dt*.9;b.y+=(r.y-9-b.y)*Math.min(1,dt*5);moonV=Math.min(1.06,.75+f*.1);if(Math.random()<dt*60)fx.add(r.x-4,r.y-2,-20,-14,1.1,1.3+Math.random(),CONF[Math.random()*5|0],0);
  if(f>3.4&&!endS.hit){endS.hit=1;U.flash.value=1;shake=1.3;sfx.moon();for(let k=0;k<6;k++)fx.burst(r.x+12,r.y+8,60,70,CONF,{l:2.4,s:2.6,g:9});pop('You touched the Moon!');later(3.4,endCard)}}
function endCard(){const first=!sv.end;sv.end=1;if(!sv.own.includes(8))sv.own.push(8);save();st='res';show('shade');$('panel').innerHTML=`<h2>Moon Splash</h2><p style="margin-top:8px">Baby Orca touched the Moon, and made a friend on the way.</p>${first?'<div class="stat" style="margin-top:12px"><span>New creature</span><span>Little Kraken</span></div>':''}<div class="stat"><span>Crescents</span><span>${total()} of 60</span></div>${total()<60?'<p class="sub" style="margin-top:8px">Win all 60 for one more surprise.</p>':''}<button class="buy go" id="pN">Back to the map</button>${SI?'<button class="sec" id="pS" style="width:100%;margin-top:10px">'+SI+' Share</button>':''}`;$('pN').onclick=()=>map();shareBtn(()=>({big:'I touched the Moon!',line:`${total()} of 60 crescents`,text:'I touched the Moon in Moon Splash. Can you?'}));const o=$('panel');o.scrollTop=0;r.res.shown=1}
// ---------- sharing (behind the grown-up sum), privacy, and Android's Back button
SH?.init({title:'Moon Splash',url:'https://sbonholo.github.io/ArboriumApp/get/moon-splash/',lang:'en',gate:true,family:'"Baloo 2",system-ui,sans-serif',accent:'#ffd21f',accentInk:'#231448',pillBg:'#231448'});
// the picture: the player's own creature leaping in front of the Moon, in the place they just played
function photo(g,w,h){const P=orca.root,y=S.sea?17:r.y,x=r.x;P.visible=true;P.position.set(x,y,0);P.rotation.set(-.12,-.5,.5);P.scale.setScalar(2.1);orca.update(time,{swim:.5,curve:.12,phase:1.2,flap:.35,blink:0});things.B.hide();things.H.hide();
  R3.setPixelRatio(1);R3.setSize(w,h,false);cam.aspect=w/h;cam.fov=46;cam.updateProjectionMatrix();cam.position.set(x-10,y+1,42);cam.lookAt(x+4,y-1.5,0);cam.updateMatrixWorld();U.pp.value.set(x,y,0);W.update(time,0,cam,{S,x,rt:r.t,moon:S.cave?-1:.6,px:h/(2*Math.tan(23*Math.PI/180))});fx.update(0,x,y,0,0,'#ffffff',0,0);R3.render(scene,cam);g.drawImage(R3.domElement,0,0,w,h);
  const f=g.createLinearGradient(0,h-170,0,h);f.addColorStop(0,'#28166000');f.addColorStop(1,'#1f0f4c');g.fillStyle=f;g.fillRect(0,h-170,w,171);size();tick(.001)}
const shareBtn=f=>{if(!$('pS'))return;$('pS').onclick=()=>{const o=f();sfx.ui();SH.share({text:o.text,name:'moon-splash',image:SH.card({bg:['#2a1766','#120a33'],accent:'#ffd21f',ink:'#fff',muted:'#d9ccff',family:'"Baloo 2",system-ui,sans-serif',title:'Moon Splash',big:o.big,line:o.line,draw:photo})})}};
function privacy(back){sfx.ui();$('shade').hidden=false;$('panel').innerHTML=`<h2>Privacy</h2><p style="margin-top:10px">Moon Splash collects nothing. No accounts, no ads, no tracking, no purchases.</p><p style="margin-top:8px">Your stars, crescents and creatures stay on this device. Deleting the game deletes them.</p><p style="margin-top:8px">Share opens your phone's own share screen after a grown-up answers a sum. We never see it.</p><p class="sub" style="margin-top:8px">Arborium App LLC, info@arborium.app</p><button class="buy go" id="bBack">OK</button>`;$('bBack').onclick=()=>{sfx.ui();back()}}
window.moonBack=()=>{const c=i=>{const b=$(i);if(b&&b.getClientRects().length){b.click();return true}return false};if(document.querySelector('.sharekit-gate')){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return true}if(K?.back()||c('bBack'))return true;
  if(st==='play'||st==='intro'){pause();return true}if(st==='pause')return c('bGo');if(st==='skin')return c('sX');if(st==='map'){if(!c('pX'))home();return true}if(st==='res')return c('pM')||c('pN');return st!=='title'};
// ---------- menus
function upsPanel(back){show('shade');const was=st;st='menu';const draw=()=>{const y=$('panel').scrollTop;$('panel').innerHTML=`<h2>Upgrades</h2><div class="wal">${ic('star')}${num(sv.stars)}</div><div class="ups">`+UPS.map((u,i)=>{const l=sv.up[u.id],c=cost(u,l),f=l>=u.max;return `<div class="up"><div><b>${u.name}</b><small>${u.txt}</small><div class="pips">${Array.from({length:u.max},(_,k)=>`<i class="${k<l?'on':''}"></i>`).join('')}</div></div><button class="buy ${f||c>sv.stars?'no':''}" data-u="${i}" ${f?'disabled':''} aria-label="Buy ${u.name}">${f?'Max':ic('star')+c}</button></div>`}).join('')+'</div><button class="sec" id="bBack" style="width:100%">Back</button>';$('bBack').onclick=()=>{sfx.ui();st=was;back()};$('panel').querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const u=UPS[b.dataset.u],c=cost(u,sv.up[u.id]);if(c>sv.stars){sfx.no();return}sv.stars-=c;sv.up[u.id]++;save();sfx.buy();draw()});$('panel').scrollTop=y};draw()}
function pause(){if(st!=='play'&&st!=='intro')return;if(st==='intro')goPlay();st='pause';hold=false;show('hud','shade');sleep();const d=S.def;$('panel').innerHTML=`<h2>${d.n}</h2>${d.free?'':`<div class="cr">${goalsOf(d).map((t,k)=>`<div class="${cres(S.i)[k]?'ok':''}">${ic('cres')}${t}</div>`).join('')}</div>`}<button class="buy go" id="bGo">Keep playing</button><div class="two">${d.free?'':'<button class="sec" id="bRe">Start over</button>'}<button class="sec" id="bEnd">${d.free?'Home':'Map'}</button></div><div class="two"><button class="sec" id="bSnd">Sound ${sv.sound?'on':'off'}</button>${K?'<button class="sec" id="bHow">How to play</button>':''}</div>`;
  $('bGo').onclick=()=>{wake();show('hud');st='play'};if($('bHow'))$('bHow').onclick=()=>{$('bGo').click();teach(true)};$('bSnd').onclick=e=>{snd();e.target.textContent='Sound '+(sv.sound?'on':'off')};if($('bRe'))$('bRe').onclick=()=>start(S.i,1);$('bEnd').onclick=()=>{wake();d.free?home():map()}}
function demo(){const o=[0,2,8,9,12,16].filter(i=>open(i));load(makeStage(sv.end?o[Math.random()*o.length|0]:0));r.up={tail:3,splash:2,kick:2,magnet:3,heart:0};r.inv=1e9;music.world=S.def.w;music.mode='map'}
function home(now){if(inkT)return;sfx.ui();tasks=[];const f=()=>{st='title';hold=false;$('pop').replaceChildren();unsay();orca.setSkin(sv.skin,SKINS[sv.skin]);demo();show('title');ttl()};now?f():ink(f)}
function map(){if(inkT)return;sfx.ui();tasks=[];unsay();ink(()=>{st='map';setFlip(false);$('pop').replaceChildren();show('map');music.mode='map';music.heat=.1;const n=nextI();music.world=STAGES[n].w;drawMap($('mapIn'),{st:Object.fromEntries(STAGES.map((s,i)=>{const c=cres(i);return[s.id,{d:c[0],p:c[1]?7:0,m:c[2],b2:c[1]}]}))},open,(i,ok)=>{if(ok)stageCard(i);else sfx.no()});$('mC').textContent=total()+' / 60';$('mS').textContent=num(sv.stars);$('map').scrollTop=nodeXY(Math.min(n,STAGES.length-1))[1]-innerHeight*.6;
  const s=STAGES[n];if(sv.seen.at!==n&&n>0){sv.seen.at=n;save()}})}
function stageCard(i){sfx.ui();const d=STAGES[i],q=Q(i),c=cres(i);$('shade').hidden=false;$('panel').innerHTML=`<p class="sub">${WORLDS[d.w].n} ${d.boss?'boss':d.id}</p><h2>${d.n}</h2><div class="cr">${goalsOf(d).map((t,k)=>`<div class="${c[k]?'ok':''}">${ic('cres')}${t}</div>`).join('')}</div>${q.b?`<div class="stat"><span>Best time</span><span>${tm(q.b)}</span></div>`:''}${q.d&&!d.boss?`<div class="stat"><span>Pearls</span><span>${[0,1,2].map(k=>ic('pearl',q.p>>k&1?'':'no')).join(' ')}</span></div>`:''}<button class="buy go" id="pN">Play</button><button class="sec" id="pX" style="width:100%;margin-top:10px">Back</button>`;$('pN').onclick=()=>start(i);$('pX').onclick=()=>{sfx.ui();$('shade').hidden=true}}
const snd=()=>{sv.sound=!sv.sound;setSound(sv.sound);save();ttl()};
const ttl=()=>{$('bSound').setAttribute('aria-pressed',sv.sound);const t=total();$('tb').textContent=t?`${t} of 60 crescents`:'Hold to dive. Let go to fly.';$('bFree').hidden=!Q(3).d};
if(SH)$('bShare').onclick=()=>{wake();sfx.ui();SH.share({text:'Dive, fly and splash all the way to the Moon. Try Moon Splash!'})};else $('bShare').hidden=true;
$('bPriv').onclick=()=>{wake();privacy(()=>{$('shade').hidden=true})};
$('bPlay').onclick=()=>{wake();Q(0).d?map():start(0)};$('bFree').onclick=()=>start('free');$('bUps').onclick=()=>{wake();sfx.ui();upsPanel(()=>{show('title');ttl()})};$('bSound').onclick=()=>{wake();snd()};$('bPause').onclick=pause;$('mBack').onclick=()=>home();
const shop=()=>{const s=SKINS[sk],o=sv.own.includes(sk);$('sn').textContent=s.n;$('sw').textContent=num(sv.stars);$('sB').innerHTML=o?(sv.skin===sk?'Playing':'Choose'):s.key?s.how:ic('star')+s.c;$('sB').className='buy'+(!o&&(s.key||s.c>sv.stars)?' no':'');$('sB').style.fontSize=!o&&s.key?'16px':'21px';orca.setSkin(sk,s)};
$('bSkin').onclick=()=>{wake();sfx.ui();st='skin';shake=0;sk=sv.skin;show('skin');shop()};const turn=d=>()=>{sk=(sk+d+SKINS.length)%SKINS.length;sfx.ui();shop()};$('sL').onclick=turn(-1);$('sR').onclick=turn(1);$('sX').onclick=()=>home(1);
$('sB').onclick=()=>{const s=SKINS[sk];if(sv.own.includes(sk)){sv.skin=sk;sfx.ui()}else if(!s.key&&s.c<=sv.stars){sv.stars-=s.c;sv.own.push(sk);sv.skin=sk;sfx.buy()}else sfx.no();save();shop()};
// ---------- one finger, or the space bar
const press=()=>{if(st==='play')hold=true;else if(st==='intro'&&stT>.5)goPlay();else if(st==='end'&&endS&&!endS.fly&&endS.t>.4){endS.k++;endS.t=0;line()}};
$('c').addEventListener('pointerdown',e=>{e.preventDefault();wake();press()});for(const n of['pointerup','pointercancel'])addEventListener(n,()=>hold=false);addEventListener('blur',()=>hold=false);addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Space'||e.code==='ArrowDown'){if(/play|intro|end/.test(st)){e.preventDefault();press()}else if(st==='title'&&e.target===document.body)$('bPlay').click()}if(e.code==='Escape'||e.code==='KeyP')if(!document.querySelector('.sharekit-gate'))st==='pause'?$('bGo').click():pause()});addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowDown')hold=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();sleep()}else if(st!=='pause')wake()});
// ---------- every frame
let hudS='',bossSt='';const V=new T.Vector3();
function tick(dt){time+=dt;stT+=dt;for(const q of tasks.slice())if((q.t-=dt)<=0){tasks.splice(tasks.indexOf(q),1);q.f()}
  if(st==='pause')return;
  let gd=dt;if(slow>0){slow-=dt;gd*=slow>.3?.22:slow>0?.35:1}
  const demoOn=st==='title'||st==='menu'&&!$('title').hidden,run=st==='play'||st==='title'||st==='menu'&&r.inv>1e8;
  if(run){let h=hold;if(st!=='play'||window.__bot){if((botT-=dt)<=0){botH=plan(S,r,S.boss?1.9:1.3);botT=.11}h=botH;if(st!=='play'){r.hp=3;r.inv=1e9;if(r.win||r.x>S.len-60){load(makeStage(S.i));r.up={tail:3,splash:2,kick:2,magnet:3,heart:0};r.inv=1e9}}}
    holdT=h&&r.mode==='water'?holdT+dt:0;if(holdT>.45)did('dive');const n=Math.max(1,Math.ceil(gd*120)),me=r;for(let i=0;i<n&&!me.over&&!me.win;i++)step(S,me,h,gd/n,ev)}
  else if(st==='won'){r.x+=Math.max(34,r.vx*.8)*gd;r.a*=1-gd*2;const b=!S.sea&&!S.cave&&bodyAhead(S,r.x-20),ty=S.cave?S.mid(r.x):b?centre(b,r.x):Math.max(r.y-8*gd,-10);r.y+=(ty-r.y)*Math.min(1,gd*.8);r.mode='water';if(r.boss){r.boss.t+=dt}}
  else if(st==='end')endStep(dt);
  if(hint){hint.t+=dt;if(hint.t>hint.life)unsay()}
  const air=r.mode==='air'||r.mode==='rail'&&r.rail.kind!=='loop'&&r.rail.kind!=='cork',sp=Math.hypot(r.vx,r.vy),sup=r.power>0,por=cam.aspect<1,P=orca.root,skin=st==='skin',paused=st==='pause';
  U.dark.value+=((skin?0:darkTo)-U.dark.value)*Math.min(1,dt*1.8);
  // the orca
  const da=wrap(r.a-lastA)/Math.max(dt,.001);lastA=r.a;bend+=((air?(r.spin>2?.24:0):cl(da*.045,-.16,.16))-bend)*Math.min(1,dt*9);phase+=dt*(air?(r.spin>2?5:8):8+Math.min(r.s,110)*.11);
  if(skin){P.position.set(cx,-24,0);P.rotation.set(-.1,-.45+Math.sin(time*.7)*.75,.12);P.scale.setScalar(1);P.visible=true;orca.update(time,{swim:.55,curve:0,phase:time*5,blink:time%3<.12})}
  else{P.position.set(r.x,r.y,r.z);P.rotation.set(-.24+(r.stun>0?Math.sin(time*26)*.5:0)+(r.mode==='rail'&&r.rail.spin?0:0),por?-.42:-.16,r.a);P.scale.setScalar(1.75*(1+Math.max(0,D-66)/100*.7)*(sup?1.16:1));P.visible=!(r.inv>.1&&r.inv<1.5&&st==='play'&&r.m.hits>0&&Math.sin(time*40)>.35);
    orca.update(time,{swim:air?.35:r.mode==='slide'?.12:.6+Math.min(.3,r.s*.003),curve:bend,phase,flap:air?.35:0,blink:time%3.7<.11||r.stun>0})}
  U.pp.value.set(r.x,r.y,0);
  const tc=sup?CONF[Math.floor(time*9)%5]:air?'#ffffff':'#bdfcff';if(!paused)fx.update(gd,r.x-Math.cos(r.a)*2,r.y-Math.sin(r.a)*2,Math.atan2(r.vy,r.vx),skin?0:(sup?2.1:1.05)*(D/75),tc,skin?0:air?.75:.34,r.z);
  if(run||st==='won'){if(!air&&r.mode==='water'&&Math.random()<dt*(16+sp*.25))fx.add(r.x-Math.cos(r.a)*4,r.y-Math.sin(r.a)*4,(Math.random()-.5)*6,(Math.random()-.5)*4,1,.4+Math.random()*1.1,'#e6ffff',-12,.7,(Math.random()-.5)*4);
    if(r.mode==='slide'&&Math.random()<dt*90)fx.add(r.x-3,r.y-1.5,r.vx*.35+(Math.random()-.5)*8,6+Math.random()*9,.6,.7+Math.random()*1.5,'#ffffff',30,.95,(Math.random()-.5)*6);
    if(air&&r.airT<.6&&Math.random()<dt*70)fx.add(r.x-Math.cos(r.a)*3,r.y-Math.sin(r.a)*3,r.vx*.3+(Math.random()-.5)*9,r.vy*.3,.8,.5+Math.random()*1.1,'#eaffff',38,.9);
    if(sup&&Math.random()<dt*50)fx.add(r.x+(Math.random()-.5)*4,r.y+(Math.random()-.5)*4,r.vx*.4,r.vy*.4,.7,1.3,CONF[Math.random()*5|0],0,1)}
  // camera
  if(skin){const k=por?19:13;cam.position.set(cx,-23.6,k);cam.lookAt(cx,por?-24:-24.8,0)}
  else{yaw+=((rev>0?-.5:r.chase&&st==='play'?(por?.42:.1):por?.66:.20)-yaw)*(1-Math.exp(-dt*(rev>0?5:2.6)));if(rev>0)rev-=dt;const chs=r.chase&&run?1:0,boss=!!S.boss&&st!=='end',wd=st==='end'?(endS.fly?105:96):cl((S.cave?58:por?66:60)+sp*.20+Math.max(0,S.sea?r.y:0)*.05+(boss?16:0)+chs*(rev>0?34:13),54,por?132:118);D+=(wd-D)*Math.min(1,dt*1.7);
    const k=9,tx=r.x+r.vx*(.06+1/k)+D*(rev>0?-.25:chs?(por?-.04:.06):por?.03:.20)+(boss?5:0),my=S.cave?S.mid(r.x+20):0,ty=(S.cave?r.y*.72+my*.28:r.y)+(r.mode==='water'?r.vy*.6:r.vy)*(.05+1/k)+(S.sea&&r.y<0?D*.10:0)+(boss&&S.sea?6:0),j=1-Math.exp(-k*(st==='play'||st==='title'?gd:dt));
    cx+=(tx-cx)*j;cy+=(ty-cy)*j;cz+=(r.z*.5-cz)*j;shake=Math.max(0,shake-dt*2.6);const q=shake*shake*2;
    cam.position.set(cx-Math.sin(yaw)*D+Math.sin(time*71)*q,cy+D*(S.cave?.03:.085)+Math.cos(time*83)*q,Math.cos(yaw)*D+cz);if(S.sea)cam.position.y=Math.max(-64,cam.position.y);V.set(cx,cy+(por?-D*.01:0),cz);cam.lookAt(V);cam.rotateZ(Math.sin(time*63)*q*.004)}
  cam.updateMatrixWorld();moonAt+=(moonV-moonAt)*Math.min(1,dt*.9);
  W.update(time,dt,cam,{S,x:cx,rt:r.t,moon:skin?-1:S.cave?-1:moonAt+(st==='end'||S.endless?0:cl(r.x/S.len,0,1)*.05)+(S.endless?cl(r.y/600,0,1)*1.2:0),px:pxs});
  gfx.g.visible=!skin;gfx.upd(time,cam.position.x,r);if(skin){things.clear();things.B.hide()}else{things.sync(S,r,time,flip);things.H.update(time,dt,S,r);things.B.show(time,r);things.DP.update(time,r);things.pals(time,dt,r)}
  // HUD
  if(st==='play'&&r.boss){const q=r.boss;if(q.k==='moon'&&q.st==='throw'&&bossSt!=='throw')say('Grab 4 lights!',0,4);bossSt=q.st}
  if(st==='play'){const near=S.boss?0:r.near;$('edge').style.opacity=cl((near-.3)*1.3,0,.85);if(near>.55&&time-growl>2.6){growl=time;sfx.growl()}$('rain').classList.toggle('on',sup);
    const s=r.stars+'|'+(S.endless?Math.round(Math.max(0,r.y)):Math.round(r.x/S.len*200));if(s!==hudS){hudS=s;$('hs').textContent=num(r.stars);if(S.endless)$('alt').innerHTML=`${num(Math.max(0,r.y)*10)} m<small>best ${num(Math.max(sv.free,r.m.peak)*10)} m</small>`;else if(!S.boss){const p=cl(r.x/S.len,0,1)*100;$('me').style.left=p+'%';$('track').firstElementChild.style.width=`calc(${p}% - 3px)`}}}
  else{$('edge').style.opacity=0;$('rain').classList.remove('on')}
  if(st==='play')music.heat=music.hush?0:cl(sp/150+r.combo*.08+r.near*.5,0,1);
  if(st!=='map'&&!window.__skip)R3.render(scene,cam)}
let last=0,slowF=0,fr=0;
function loop(t){if(window.__hold)return requestAnimationFrame(loop);requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;if(document.hidden)return;const dt=Math.min(.05,Math.max(.001,raw));tick(dt);{if(st==='play'&&raw<.3){fr++;if(raw>.0235)slowF++;if(fr>=90){if(slowF>45&&pr>1){pr=Math.max(1,pr-.35);size()}fr=slowF=0}}}}
setSound(sv.sound);demo();ttl();$('tm').style.visibility='';requestAnimationFrame(loop);
window.__ms={tick,get st(){return st},set st(v){st=v},get r(){return r},get S(){return S},get sv(){return sv},start,map,home,load,ev,cam,R3,total,step,results,ending,get D(){return D}};
