/* Draws the game with painted pictures (see tools/art.py). Each function takes the canvas context first
   and returns false while its picture is not loaded yet. */
const GFX=(()=>{
const F=window.SKY_ART||{},S={},DIR='art/',G={px:2,tint:'#ffffff',dark:0};
const cvsOf=(w,h)=>{const o=document.createElement('canvas');o.width=Math.max(1,w);o.height=Math.max(1,h);return o};
/* ---------- sheets: loaded when first needed, with half and quarter size copies in the light of the world ---------- */
function sheet(n,cb){let q=S[n];if(!q){q=S[n]={n,im:new Image(),ok:false,bad:false,cbs:[],lv:{},t:''};const end=ok=>()=>{q.ok=ok;q.bad=!ok;const l=q.cbs;q.cbs=[];for(const f of l)f(ok)};
  q.im.onload=()=>{const d=q.im.decode?q.im.decode():null;if(d&&d.then)d.then(end(true),end(true));else end(true)()};q.im.onerror=end(false);q.im.src=DIR+n+'.webp'}
 if(cb){if(q.ok||q.bad)cb(q.ok);else q.cbs.push(cb)}return q}
function need(list,cb){let n=list.length;if(!n){if(cb)cb();return}for(const k of list)sheet(k,()=>{if(!--n&&cb)cb()})}
const ready=n=>{const q=S[n];return !!(q&&q.ok)};
const has=n=>{const f=F[n];if(!f)return false;const q=S[f[0]]||sheet(f[0]);return q.ok};
function level(q,l,t){if(!l&&t==='#ffffff')return q.im;if(t!=='#ffffff'&&q.t!==t){q.t=t;/* another world: drop the copies in the old light */for(const k in q.lv)if(k.slice(1)!=='#ffffff'){const o=q.lv[k];o.width=o.height=0;delete q.lv[k]}}
 const k=l+t;if(q.lv[k])return q.lv[k];const src=l?(l>1?level(q,1,'#ffffff'):q.im):q.im,W=Math.ceil(q.im.naturalWidth/(1<<l)),H=Math.ceil(q.im.naturalHeight/(1<<l)),o=q.lv[k]=cvsOf(W,H),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,W,H);
 if(t!=='#ffffff'){for(let i=0;i<6;i++)g.drawImage(src,0,0,W,H);/* soft edges filled in, so the tint does not turn them pale */g.globalCompositeOperation='multiply';g.fillStyle=t;g.fillRect(0,0,W,H);g.globalCompositeOperation='destination-in';g.drawImage(src,0,0,W,H)}return o}
/* one sprite with its own origin at 0,0; G.px is how many screen pixels one unit covers right now */
function spr(c,n,t){const f=F[n];if(!f)return false;const q=S[f[0]]||sheet(f[0]);if(!q.ok)return false;const r=f[7]/G.px,l=r>3.7?2:r>1.85?1:0,m=1<<l,im=level(q,l,t||G.tint),k=1/f[7];c.drawImage(im,f[1]/m,f[2]/m,f[3]/m,f[4]/m,f[5],f[6],f[3]*k,f[4]*k);return true}
const spr0=(c,n)=>spr(c,n);
const at=(c,n,x,y,a,sx,sy)=>{c.save();c.translate(x,y);if(a)c.rotate(a);if(sx!=null)c.scale(sx,sy==null?sx:sy);const ok=spr(c,n);c.restore();return ok};
/* a white picture in another colour, kept for next time */
const DYE={};
function dyed(n,col){const k=n+col;if(DYE[k])return DYE[k];const f=F[n],q=f&&S[f[0]];if(!q||!q.ok)return null;const o=DYE[k]=cvsOf(f[3],f[4]),g=o.getContext('2d');for(let i=0;i<6;i++)g.drawImage(q.im,f[1],f[2],f[3],f[4],0,0,f[3],f[4]);g.globalCompositeOperation='multiply';g.fillStyle=col;g.fillRect(0,0,f[3],f[4]);g.globalCompositeOperation='destination-in';g.drawImage(q.im,f[1],f[2],f[3],f[4],0,0,f[3],f[4]);return o}
/* a sprite with a bright line all round it, so it stands out in a crowd */
const RIM={};
function rim(n,col){if(RIM[n])return RIM[n];const f=F[n],q=f&&S[f[0]];if(!q||!q.ok)return null;const RW=f[7]*1.5,w=f[3]+RW*4,h=f[4]+RW*4,o=RIM[n]=cvsOf(w,h),g=o.getContext('2d');o.rw=RW;for(let i=0;i<24;i++){const a=i/24*6.283;g.drawImage(q.im,f[1],f[2],f[3],f[4],RW*2+Math.cos(a)*RW,RW*2+Math.sin(a)*RW,f[3],f[4])}g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,w,h);return o}
function rimmed(c,n,col){const q=rim(n,col);if(!q)return;const f=F[n],k=1/f[7];c.drawImage(q,f[5]-q.rw*2*k,f[6]-q.rw*2*k,q.width*k,q.height*k)}
/* ---------- light: soft round sprites, added on top so fire and magic really shine ---------- */
const LT={},rgb=h=>{if(h.length===4)h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3];return parseInt(h.slice(1,3),16)+','+parseInt(h.slice(3,5),16)+','+parseInt(h.slice(5,7),16)};
function blob(col){let sp=LT[col];if(!sp){sp=LT[col]=cvsOf(96,96);const g=sp.getContext('2d'),q=rgb(col),r=g.createRadialGradient(48,48,0,48,48,48);r.addColorStop(0,'rgba('+q+',1)');r.addColorStop(.18,'rgba('+q+',.7)');r.addColorStop(.45,'rgba('+q+',.24)');r.addColorStop(.75,'rgba('+q+',.06)');r.addColorStop(1,'rgba('+q+',0)');g.fillStyle=r;g.fillRect(0,0,96,96)}return sp}
function light(c,x,y,r,col,a){const o=c.globalCompositeOperation,p=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=p*(a==null?1:a);c.drawImage(blob(col),x-r,y-r,r*2,r*2);c.globalCompositeOperation=o;c.globalAlpha=p}
function soft(c,x,y,rx,ry,col,a){const p=c.globalAlpha;c.globalAlpha=p*a;c.drawImage(blob(col),x-rx,y-ry,rx*2,ry*2);c.globalAlpha=p}
const cl=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
/* ---------- figures ---------- */
/* wings beat through six poses and back; the small extra turn hides the steps between them */
function flap(T,sp){const k=((T*sp)%1+1)%1*10,i=k<5?k:10-k,n=Math.round(i);return[cl(n,0,5),i-n]}
function dragon(c,a,o){const v=o.v||'red',P='dr_'+v+'_';if(!has(P+'body'))return false;const z=a.big,T=o.T+(o.ph||0),cast=a.cast>0,px0=G.px,fl=a.flinch>0?a.flinch/.2:0,[w,d]=flap(T,o.sp||.85),up=Math.sin((T*(o.sp||.85))*6.283)*2.2;G.px=px0*z;
 c.save();c.translate(a.x+(fl?Math.sin(a.flinch*90)*2:0),a.y+up*z);c.rotate(a.rot);c.scale(z*a.face,z);
 const all=p=>{const spr=p===2?rimmed:spr0;c.save();c.translate(7,-2);c.translate(0,-52);c.rotate(-d*.16);c.translate(0,52);spr(c,P+'f'+w,o.rim);c.restore();spr(c,P+'body',o.rim);
  c.save();c.translate(14,-48);c.rotate(.05*Math.sin(T*1.8)+(cast?-.12:0));c.translate(-14,48);spr(c,P+(cast&&F[P+'heado']?'heado':'head'),o.rim);if(cast&&!p){light(c,49,-56,30,o.fire||'#ff8a1f',1);light(c,49,-56,12,'#fff3c0',1)}c.restore();
  c.save();c.translate(0,-52);c.rotate(-d*.16);c.translate(0,52);spr(c,P+'w'+w,o.rim);c.restore()};
 if(o.rim)all(2);all(0);if(fl){const A=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=A*.6*fl;all(1);c.globalCompositeOperation='source-over';c.globalAlpha=A}
 c.restore();G.px=px0;return true}
function monster(c,a,o){const v=a.ice?'frost':'magma',P='mo_'+v+'_';if(!has(P+'body'))return false;const z=a.big,T=o.T,br=1+Math.sin(T*2)*.014,cast=a.cast>0,rock=cast&&a.atkT==='rock',breath=cast&&!rock,px0=G.px,fl=a.flinch>0?a.flinch/.2:0,hot=a.ice?'#7fe0ff':'#ff7a1a';G.px=px0*z;
 a.gUp=(a.gUp||0)+((rock?1:0)-(a.gUp||0))*.2;const u=sm(a.gUp);
 c.save();c.translate(a.x+(fl?Math.sin(a.flinch*90)*2:0),a.y);if(!a.dead)soft(c,0,2,56*z,12*z,'#140a28',.7);c.rotate(a.rot);c.scale(z*a.face,z*br);
 const sw=.07*Math.sin(T*1.9),all=p=>{c.save();c.translate(14.6,-99);c.rotate((-.34-sw)*(1-u)-2.55*u+(breath?.3:0));spr(c,P+'far');c.restore();c.save();if(breath){c.translate(0,-30);c.rotate(.07);c.translate(0,30)}spr(c,P+'body');
   if(!p){light(c,4,-66,46+4*Math.sin(T*3),hot,.38);for(const [e,f,q] of [[25,-111.3,1],[31.4,-112.2,.7]]){light(c,e,f,11*q,a.ice?'#4ac8ff':'#ffb020',.9);c.fillStyle=a.ice?'#ffffff':'#fff6b0';c.beginPath();c.ellipse(e,f,3*q,1.5,.18,0,7);c.fill();c.fillStyle='rgba(16,6,30,.85)';c.beginPath();c.moveTo(e-4.4*q,f-3);c.lineTo(e+3.6*q,f-.9);c.lineTo(e+3.6*q,f-3);c.closePath();c.fill()}if(breath){light(c,31,-103,34,hot,.9);light(c,31,-103,13,'#fff3c0',.9)}}c.restore();
   if(rock&&!p){const by=mix(-60,-172,u);light(c,24,by,40,hot,.55);at(c,'boulder'+(a.ice?1:0),24,by,T*.6,1.25)}
   c.save();c.translate(-16.4,-99);c.rotate((.3+sw)*(1-u)-2.62*u+(breath?.25:0));spr(c,P+'arm');c.restore()};
 all(0);if(fl){const A=c.globalAlpha;c.globalCompositeOperation='lighter';c.globalAlpha=A*.55*fl;all(1);c.globalCompositeOperation='source-over';c.globalAlpha=A}
 if(!a.dead)for(let i=0;i<(a.ice?4:5);i++){const k=(T*.55+i*.23)%1;light(c,-26+i*13+Math.sin(T*2+i)*5,a.ice?-100+k*96:-30-k*96,2.6+2*(1-k),a.ice?'#dff6ff':'#ffb050',(1-k)*.9)}
 c.restore();G.px=px0;return true}
/* pets: k key, tk template kind, s size, fl flap time, gl glow */
const BZ={sparrow:1,falcon:1.4,eagle:1.7,phoenix:1.5,thunder:1.6,raven:1.5,parrot:1.3,hummer:.85,griffin:2,stormcrow:1.7,sunbird:2.3,phoenixk:2};
function pet(c,p,o){const k=o.k,T=o.T;let n='pet_'+k+'_0',tilt=0,bz=BZ[k],hop=0;if(!has(n))return false;
 const fly=bz||o.tk==='bat'||o.tk==='dragon'||k==='owl';
 if(fly){const [w]=flap(T,bz?(k==='hummer'?6:k==='eagle'||k==='griffin'||bz>1.8?1.5:2.6):k==='owl'?1.7:o.tk==='bat'?2.2:1.35);const q=cl(Math.round(w*.8),0,4);if(F['pet_'+k+'_'+q])n='pet_'+k+'_'+q}
 else if(o.tk==='bee')n='pet_'+k+'_'+((T*22|0)&1);
 else if(o.tk==='ghost')tilt=.08*Math.sin(T*2);else hop=o.move?Math.abs(Math.sin(T*9))*4:0;
 const z=(o.s||1)*1.45*(o.mega?1.3:1)*(bz||1),px0=G.px;G.px=px0*z;c.save();c.translate(p.x,p.y-hop);
 if(!fly&&o.tk!=='bee'&&o.tk!=='ghost'&&!o.noShadow)soft(c,0,hop+1,13*z,3.4*z,'#140a28',.5);
 if(o.gl)light(c,0,fly||o.tk==='bee'||o.tk==='ghost'?0:-9*z,24*z,o.gl,.42+.08*Math.sin(T*4));if(o.halo)light(c,0,-6*z,32*z,o.halo,.5);
 c.scale(z*o.face,z);if(tilt)c.rotate(tilt);if(o.rim)rimmed(c,n,o.rim);if(!fly&&o.tk!=='bee'&&o.tk!=='ghost'){const q=1+.022*Math.sin(T*3);c.scale(1/q,q)}spr(c,n);c.restore();G.px=px0;return true}
/* ---------- rocks, wall, portal ---------- */
const IW={g0:150,g1:116,g2:116,g3:180,a0:150,a1:116,a2:116,a3:180,m0:150,m1:116,m2:116,m3:180,l0:150,l1:116,l2:180,i0:150,i1:116,i2:205,c0:150,c1:116,c2:200,gp:520},ISH=['isl_g','isl_l','isl_i','isl_c','isl_a','isl_m'];/* 0 grass, 1 lava, 2 ice, 3 castle, 4 autumn, 5 witch */
function islKey(w,ty,seed){if(w>400)return'gp';const s=seed%2;if(ty===1)return w>164?'l2':w<134?'l1':'l0';if(ty===2)return w>164?'i2':w<134?'i1':'i0';if(ty===3)return w>164?'c2':w<134?'c1':'c0';const p=ty===4?'a':ty===5?'m':'g';return p+(w>164?3:w>=134&&s?0:s?1:2)}
function island(c,X,Y,w,ty,seed){const k=islKey(w,ty,seed),n='isl_'+k;if(!has(n))return false;const q=w/IW[k],sy=(1+q)/2,px0=G.px;G.px=px0*q;c.save();c.translate(X,Y+4);c.scale(q*(k!=='gp'&&(seed>>1)%2&&!/0$/.test(k)?-1:1),sy);spr(c,n);c.restore();G.px=px0;return true}
function portal(c,X,Y,T,k){if(!has('portal'))return false;c.save();c.translate(X,Y);k=k||1;c.scale(k,k);const o=c.globalCompositeOperation;
 light(c,0,-70,120,'#8c50ff',.75);c.save();c.translate(0,-70);c.globalCompositeOperation='lighter';c.save();c.scale(1,1.75);c.beginPath();c.arc(0,0,31,0,7);c.clip();c.fillStyle='rgba(60,20,140,.9)';c.fillRect(-40,-40,80,80);for(let i=0;i<26;i++){const a=T*(1.1+i%3*.35)+i*.83,r=(i*7.3+T*-14)%34;const R=r<0?r+34:r;c.drawImage(blob(['#b06aff','#5a7aff','#ff8ae8','#e8dcff'][i&3]),Math.cos(a)*R-13,Math.sin(a)*R-13,26,26)}c.restore();c.restore();c.globalCompositeOperation=o;
 c.save();c.translate(0,-70);spr(c,'portal');c.restore();light(c,0,-70,46,'#e8dcff',.5+.15*Math.sin(T*3));for(let i=0;i<12;i++){const q=(T*.35+i/12)%1,a=i*2.4+T*.6,r=30+40*q;light(c,Math.cos(a)*r*.7,-70+Math.sin(a)*r*1.5,3.6*(1-q)+.8,'#f0e0ff',1-q)}c.restore();return true}
/* ---------- skies ---------- */
const SKY={};
/* one sky at a time stays in memory: each is 8 MB once opened */
function onlySky(n){for(const k in SKY)if(k!==n&&SKY[k].ok)delete SKY[k]}
function sky(n,cb){let q=SKY[n];if(!q){q=SKY[n]={im:new Image(),ok:false,bad:false,cbs:[]};const e=ok=>()=>{q.ok=ok;q.bad=!ok;const l=q.cbs;q.cbs=[];for(const f of l)f(ok)};q.im.onload=()=>{const d=q.im.decode?q.im.decode():null;if(d&&d.then)d.then(e(true),e(true));else e(true)()};q.im.onerror=e(false);q.im.src=DIR+'sky_'+n+'.webp'}if(cb){if(q.ok||q.bad)cb(q.ok);else q.cbs.push(cb)}return q.ok?q.im:null}
/* clouds that drift: one lit picture and one shape, dyed with the colours of the sky */
const PF={};
function puff(i,c0,c1){const k=i+c0+c1;if(PF[k]!==undefined)return PF[k];const n=i===9?'mist':'puff'+i,a=sheet(n+'_a'),l=sheet(n+'_l');if(!a.ok||!l.ok)return null;const W=a.im.naturalWidth,H=a.im.naturalHeight,o=cvsOf(W,H),g=o.getContext('2d'),t=cvsOf(W,H),h=t.getContext('2d');g.drawImage(a.im,0,0);g.globalCompositeOperation='source-in';g.fillStyle=c1;g.fillRect(0,0,W,H);h.drawImage(l.im,0,0);h.globalCompositeOperation='source-in';h.fillStyle=c0;h.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';g.drawImage(t,0,0);t.width=0;return PF[k]=o}
function dropPuffs(){for(const k in PF){PF[k].width=0;delete PF[k]}}
return Object.assign(G,{F,S,sheet,need,ready,has,spr,at,dyed,rim,light,soft,blob,dragon,monster,pet,island,portal,sky,onlySky,puff,dropPuffs,cvsOf,rgb,sm,ISH})})();

