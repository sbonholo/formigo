// plays the game's own rules without a screen: node sim.mjs <src dir> <runs> <skill 0..1> <mode>
import fs from 'fs';import vm from 'vm';import path from 'path';
export function load(dir,files,saved,atlasDir){
 const stub=()=>{const o=function(){};const store={};return new Proxy(o,{get(t,k){if(k===Symbol.toPrimitive)return()=>'';if(k===Symbol.iterator)return function*(){};if(k in store)return store[k];if(k==='querySelectorAll')return()=>[];if(k==='getBoundingClientRect')return()=>({x:0,y:0,width:10,height:10,left:0,top:0});if(k==='naturalWidth'||k==='naturalHeight'||k==='width'||k==='height')return 64;if(k==='classList')return{add(){},remove(){},toggle(){},contains(){return false}};if(k==='textContent'||k==='innerHTML'||k==='className')return'';if(k==='hidden')return true;if(k==='then')return undefined;return store[k]=stub()},set(t,k,v){store[k]=v;return true},apply(){return stub()},construct(){return stub()}})};
 const els={};const ls={...(saved?{[saved.key]:JSON.stringify(saved.val)}:{})};
 class Img{set src(v){this._s=v;queueMicrotask(()=>this.onload&&this.onload())}get src(){return this._s}get naturalWidth(){return 64}get naturalHeight(){return 64}}
 const ctx={console,Math,JSON,Date,performance:{now:()=>ctx.__now=(ctx.__now||0)+400},setTimeout:(f,t)=>{ctx.__to.push([f,t]);return 0},clearTimeout(){},setInterval(){},__to:[],innerWidth:390,innerHeight:844,devicePixelRatio:2,addEventListener(){},requestAnimationFrame(){},matchMedia:()=>({matches:true,addEventListener(){}}),navigator:{},localStorage:{getItem:k=>ls[k]??null,setItem(k,v){ls[k]=v},removeItem(k){delete ls[k]}},Image:Img,queueMicrotask,Promise,MutationObserver:class{observe(){}}};
 ctx.document={getElementById:i=>els[i]||(els[i]=stub()),createElement:()=>stub(),head:stub(),body:stub(),addEventListener(){},querySelector:()=>stub(),querySelectorAll:()=>[],hidden:false,documentElement:stub()};
 ctx.window=ctx;ctx.globalThis=ctx;ctx.__ART={};
 if(fs.existsSync(atlasDir+'/atlas2.json')){ctx.SKY_ART=JSON.parse(fs.readFileSync(atlasDir+'/atlas2.json'));ctx.SKY_SIZE=JSON.parse(fs.readFileSync(atlasDir+'/size.json'))}
 vm.createContext(ctx);vm.runInContext(files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n'),ctx);return{ctx,ls}}
const gauss=()=>{let u=0;for(let i=0;i<4;i++)u+=Math.random();return (u-2)};
/* one flight. skill: how far ahead and how cleanly the bot moves */
export function fly(HF,skill,from,maxT=900){HF.start(from);return new Promise(res=>setImmediate(()=>{
 const dt=1/30;let t=0,dec=0,jx=1,jy=0,log=[],r0=HF.G.r,rt=0,bossAt=0,minD=1,overlapT=0,pile=0,maxF=0,bossT={},lastR=HF.G.r,stuck=0;
 while(t<maxT){const G=HF.G,P=HF.P;if(HF.state==='level'){const c=HF.cur;let b=0,bs=-1;c.forEach((o,i)=>{let s=Math.random();if(skill>.5){if(o.evo)s+=9;if(['breath','orbit','nova','wisp','heart','might'].includes(o.k))s+=.5;if(P.w[o.k]||P.p[o.k])s+=.4}else if(o.evo)s+=1;if(s>bs){bs=s;b=i}});HF.pick(b);continue}
  if(HF.state!=='play')break;
  if((dec-=dt)<=0){dec=.12+.25*(1-skill);let fx=0,fy=0;const ty=e=>e.B&&e.B.mo?e.y-80:e.y;for(const e of G.foes){const dx=P.x-e.x,dy=P.y-ty(e),d=Math.hypot(dx,dy)||1,R=e.r+90+(e.boss?60:0);if(d<R*1.6){const w=(R*1.6-d)/R*(1+skill);fx+=dx/d*w*2;fy+=dy/d*w*2}}
   for(const s of G.es){const dx=P.x-s.x,dy=P.y-s.y,d=Math.hypot(dx,dy)||1;if(d<130){const vx=s.vx,vy=s.vy,v=Math.hypot(vx,vy)||1;const side=(dx*vy-dy*vx)>0?1:-1;const ap=(dx*vx+dy*vy)/v;if(ap>0){fx+=vy/v*side*skill*2.2*(1-d/130);fy+=-vx/v*side*skill*2.2*(1-d/130)}}}
   for(const z of G.zones)if(!z.me){const dx=P.x-z.x,dy=P.y-z.y,d=Math.hypot(dx,dy)||1;if(d<z.r+40){fx+=dx/d*3*skill;fy+=dy/d*3*skill}}
   let g=null,gd=1e9;if(G.portal&&G.portal.t>0&&!G.queue){g=G.portal;gd=0}else for(const q of [...G.gems,...G.drops.filter(d=>d.k!=='coin')]){const d=Math.hypot(q.x-P.x,q.y-P.y);if(d<gd){gd=d;g=q}}
   if(g){const d=Math.hypot(g.x-P.x,g.y-P.y)||1;fx+=(g.x-P.x)/d*.9;fy+=(g.y-P.y)/d*.9}else fx+=.3;
   if(P.y>320)fy-=1.2;if(P.y<-340)fy+=1.2;fx+=gauss()*(1-skill)*2;fy+=gauss()*(1-skill)*2;const h=Math.hypot(fx,fy)||1;const m=Math.min(1,h);jx=fx/h*m;jy=fy/h*m;
   const near=HF.near(P.x,P.y,150);if(P.swcd<=0&&near&&Math.random()<.35+.6*skill){HF.joy={x:(near.x-P.x)/150,y:(ty(near)-P.y)/150};HF.step(1e-4);HF.swoop()}
   if(P.fury>=100&&Math.random()<.3+.6*skill&&(G.boss||G.foes.length>8))HF.fury()}
  HF.joy={x:jx,y:jy};HF.step(dt);t+=dt;const ov=G.foes.filter(e=>!e.boss&&Math.hypot(e.x-P.x,e.y-P.y)<e.r+14).length;if(ov>=3)overlapT+=dt;pile=Math.max(pile,ov);maxF=Math.max(maxF,G.foes.length);
  if(G.boss){bossT[G.r]=(bossT[G.r]||0)+dt}
  if(G.portal)stuck+=dt;else stuck=0;if(stuck>40){log.push('STUCK at portal r'+G.r);break}
  if(G.r!==lastR){lastR=G.r;log.push(G.r+':'+t.toFixed(0)+'s lv'+P.l+' hp'+(P.hp/P.max*100|0))}}
 const G=HF.G,P=HF.P;const out={t:+t.toFixed(0),r:G.r,phase:G.phase,lv:P.l,st:P.st,kills:G.kills,coins:G.coins,eggs:G.eggs,state:HF.state,log,bossT:Object.fromEntries(Object.entries(bossT).map(([k,v])=>[k,+v.toFixed(0)])),pile,overlapT:+overlapT.toFixed(0),maxF};res(out)}))}
