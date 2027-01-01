// All music and sounds are made here, live. Each world has its own tune.
let C,mg,sg,comp,on=true,timer,next=0,beat=0;export const music={world:0,heat:0,mode:'play'};
export const setSound=v=>{on=v;if(mg){mg.gain.value=v?.34:0;sg.gain.value=v?.6:0}};
export function wake(){try{if(!C){C=new(window.AudioContext||window.webkitAudioContext)();comp=C.createDynamicsCompressor();comp.connect(C.destination);mg=C.createGain();sg=C.createGain();mg.connect(comp);sg.connect(comp);setSound(on);next=C.currentTime+.1;timer=setInterval(tick,60)}if(C.state==='suspended')C.resume()}catch(e){}}
export const sleep=()=>{try{C&&C.suspend()}catch(e){}};
const hz=n=>440*2**((n-69)/12);
function tone(t,f,d,g,type='sine',out=sg,f2=0,at=.004){const o=C.createOscillator(),a=C.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(g,t+at);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(out);o.start(t);o.stop(t+d+.02)}
let nb;function noise(t,d,g,f,q=1,f2=0,out=sg,type='bandpass'){if(!nb){nb=C.createBuffer(1,C.sampleRate,C.sampleRate);const c=nb.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1}
  const s=C.createBufferSource(),b=C.createBiquadFilter(),a=C.createGain();s.buffer=nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b);b.connect(a);a.connect(out);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
// chords, melody as chord steps (-1 = rest), speed, lead voice
const W=[
 {b:118,c:[[65,69,72,76],[67,71,74,77],[64,67,71,74],[69,72,76,79]],m:[0,-1,-1,2,-1,3,-1,2,1,-1,-1,2,-1,3,-1,-1],l:'sine',o:12,sw:.18,d:1},
 {b:104,c:[[57,60,64,67],[55,58,62,65],[53,57,60,64],[52,56,59,62]],m:[0,-1,2,-1,-1,3,-1,-1,1,-1,-1,0,-1,-1,2,-1],l:'triangle',o:12,sw:0,d:.5,e:1},
 {b:112,c:[[60,64,67,71],[62,65,69,72],[57,60,64,67],[59,62,67,71]],m:[0,2,-1,3,-1,2,-1,1,3,-1,2,-1,1,-1,0,-1],l:'sine',o:24,sw:.1,d:.7,bell:1},
 {b:136,c:[[57,60,64,69],[53,57,60,65],[55,59,62,67],[52,56,59,64]],m:[0,-1,0,2,-1,0,3,-1,2,-1,1,-1,0,-1,1,-1],l:'square',o:12,sw:0,d:1.3},
 {b:110,c:[[62,66,69,73],[59,62,66,69],[64,67,71,74],[57,61,64,69]],m:[0,-1,1,-1,2,-1,3,-1,-1,2,-1,3,-1,1,-1,-1],l:'triangle',o:12,sw:.08,d:.8,pad:1}];
function tick(){if(!C||C.state!=='running')return;if(next<C.currentTime-.3)next=C.currentTime+.05;const w=W[music.world]||W[0],boss=music.mode==='boss',map=music.mode==='map',s16=60/(w.b*(boss?1.16:map?.84:1)*(1+music.heat*.05))/4;
  while(next<C.currentTime+.18){const i=beat%16,bar=Math.floor(beat/16),c=w.c[bar%4],t=next+(i%2?s16*w.sw:0),h=map?0:music.heat,k=Math.floor(bar/8)%2?2:0;
    if(boss?i%4===0||i===14||i===6:i===0||i===6||i===10)tone(t,hz(c[0]-24+k+(i===10?7:0)+(boss&&i%8===4?1:0)),boss?.2:.32,.34,boss?'sawtooth':'triangle',mg,0,.01);
    const m=w.m[(i+(bar%2)*5)%16];if(m>=0&&!(boss&&i%4)){const f=hz(c[m]+w.o+k);tone(t,f,w.bell?.6:.34,w.l==='square'?.05:.12,w.l,mg);if(w.bell)tone(t,f*2.76,.25,.03,'sine',mg);else tone(t,f*2,.09,.03,'sine',mg);if(w.e)tone(t+s16*3,f,.3,.05,w.l,mg)}
    if(w.pad&&i===0||map&&i===0)for(const n of c)tone(t,hz(n+k),s16*15,.035,'triangle',mg,0,.4);
    if(i%8===4||h>.3&&i===14)tone(t,hz(c[(bar+i)%4]+k),.22,.06,'triangle',mg);
    if(!map){if(i%4===0)tone(t,130,.13,.3*w.d,'sine',mg,45);if(i%8===4)noise(t,.09,.11*w.d,1900,.8,0,mg);if(i%2===0||h>.5)noise(t,.03,(h>.3?.05:.028)*w.d,8500,1,0,mg,'highpass');if(boss&&i%2)noise(t,.02,.03,6000,1,0,mg,'highpass')}
    if(h>.75&&!boss)tone(t,hz(c[i%4]+24+k),.1,.03,'square',mg);next+=s16;beat++}}
export const sfx=new Proxy({},{get:(_,k)=>(...a)=>{if(!C||!on||C.state!=='running')return;try{S[k]?.(C.currentTime,...a)}catch(e){}}});
const PEN=[0,2,4,7,9,12,14,16,19,21,24],arp=(t,b,ds,dt,d,g,ty='triangle')=>ds.forEach((n,i)=>tone(t+i*dt,hz(b+n),d,g,ty));
const S={launch(t,p){noise(t,.45,.35,500,.7,3200);tone(t,180,.4,.22,'sine',sg,500+p*3)},
 perfect(t,n){arp(t,67+PEN[Math.min(n,10)],[0,4,7,12],.05,.4,.17);noise(t,.5,.4,900,.6,250);noise(t,.6,.12,5000,.5,1500)},
 clean(t){noise(t,.4,.38,900,.7,260);tone(t,300,.2,.12,'sine',sg,180)},flop(t){noise(t,.35,.75,420,.5,120);tone(t,150,.3,.4,'triangle',sg,50)},snow(t){noise(t,.3,.4,2600,.5,900);tone(t,240,.15,.14,'sine',sg,150)},
 star(t,n){const f=hz(79+PEN[n%8]);tone(t,f,.16,.13,'triangle');tone(t,f*2,.1,.05)},flip(t,n){tone(t,300+Math.min(n,14)*45,.13,.13,'sine',sg,520+Math.min(n,14)*70)},
 bounce(t){tone(t,170,.35,.42,'sine',sg,760);tone(t+.03,340,.25,.14,'triangle',sg,1500);noise(t,.07,.25,2500,1)},boing(t){tone(t,110,.5,.5,'sine',sg,620);tone(t+.04,220,.4,.2,'triangle',sg,1240);tone(t+.1,880,.2,.08,'sine',sg,1600)},
 pop(t){noise(t,.07,.4,1800,1)},zap(t){tone(t,900,.3,.2,'sawtooth',sg,90);noise(t,.3,.4,3000,.6,500)},bolt(t){noise(t,.7,.9,900,.4,90);tone(t,1600,.18,.2,'sawtooth',sg,60)},calm(t){arp(t,76,[0,7],.07,.25,.12,'sine')},
 ring(t){tone(t,260,.4,.2,'triangle',sg,1050);noise(t,.4,.16,900,1,3600)},hit(t){tone(t,480,.35,.24,'square',sg,120);noise(t,.15,.3,900,1)},smash(t){noise(t,.16,.4,1400,.8,300);tone(t,220,.2,.25,'square',sg,80)},
 ice(t){noise(t,.25,.6,3200,.8,700);arp(t,90,[0,-3,5,-7],.03,.18,.09)},bonk(t){tone(t,210,.16,.45,'sine',sg,90);noise(t,.06,.3,700,1)},crystal(t){arp(t,84,[0,7,12,16,19],.03,.5,.1,'sine');noise(t,.2,.35,4200,.7,1500)},
 pearl(t,n){arp(t,72+n*2,[0,4,7,11,16],.08,.7,.17);arp(t,84+n*2,[0,4,7,11,16],.08,.5,.06,'sine')},friend(t){arp(t,79,[0,5,9],.07,.2,.15);tone(t+.22,1200,.15,.1,'sine',sg,1900)},heart(t){arp(t,72,[0,7,12],.09,.4,.18)},power(t){arp(t,67,[0,4,7,12,16,19,24],.05,.4,.16);noise(t,.7,.15,1500,.6,6000)},
 rail(t){tone(t,160,.9,.22,'sine',sg,720);noise(t,1.1,.35,500,.6,3800)},check(t){arp(t,72,[0,7,12],.07,.35,.15);arp(t+.02,84,[0,7],.1,.3,.06,'sine')},rumble(t){tone(t,48,1.4,.5,'sawtooth',sg,36);noise(t,1.5,.5,130,.8,70)},
 roar(t){tone(t,120,1,.45,'sawtooth',sg,55);tone(t+.05,178,.9,.25,'square',sg,70);noise(t,1,.5,400,.6,140)},growl(t){tone(t,70,.8,.4,'sawtooth',sg,45);noise(t,.8,.25,180,1,90)},bossHit(t){tone(t,520,.5,.35,'square',sg,110);noise(t,.3,.6,700,.6,200);arp(t+.08,67,[0,4,7,12],.06,.35,.18)},bossDown(t){for(let i=0;i<5;i++)noise(t+i*.22,.3,.6,500+i*150,.6,120);arp(t+.5,60,[0,4,7,12,16,19,24,28],.1,.9,.18)},open(t){arp(t,76,[0,4],.1,.22,.15,'square')},
 win(t){arp(t,65,[0,4,7,12,16,12,16,19,24],.1,.7,.17);arp(t,53,[0,4,7,12,7,12,16],.13,.8,.09,'sine')},medal(t,n){arp(t,76+n*4,[0,7,12],.05,.5,.17)},flipw(t){tone(t,300,.9,.25,'sine',sg,1200);tone(t,1200,.9,.15,'triangle',sg,300);noise(t,.9,.25,800,.6,3000)},bubble(t){for(let i=0;i<6;i++)tone(t+i*.06,400+i*110,.1,.1,'sine',sg,700+i*160)},down(t){arp(t,67,[0,-3,-7,-12],.13,.4,.18)},
 moon(t){[0,4,7,12,7,12,16,19,24].forEach((d,i)=>{tone(t+i*.11,hz(65+d),.8,.17,'triangle');tone(t+i*.11,hz(53+d),.8,.1,'sine')});noise(t,1.2,.2,5000,.4,800)},
 ui(t){tone(t,620,.08,.16,'sine',sg,820)},no(t){tone(t,200,.14,.16,'square',sg,150)},buy(t){arp(t,72,[0,4,7,12],.07,.3,.16)}};
