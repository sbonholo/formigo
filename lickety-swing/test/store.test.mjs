// Store pictures, taken from the real game on High. PART = [name, width, height, pixel ratio, [shots]]
import {serve,open,launch,skip,draw,shot,www,ok,done} from './lib.mjs';
const [dev,w,h,d,which]=JSON.parse(process.env.PART),b=await launch(),url=await serve(www);
//      place, frog, words, Super Slurp
const SHOTS=[[0,'lick','Hold to stick.\nLet go to fly!',0],[5,'berry','8 places\nto discover',0],[2,'lick','Land golden\njumps in a row',0],[7,'bubble','Super Slurp!\nBash the bees',1],[4,'mango','How far\ncan you go?',0],[6,'wiz','One finger is\nall you need',0],['shop','lick','8 frogs\nto unlock',0]];
for(const n of which){const [z,frog,words,slurp]=SHOTS[n-1];
 const p=await open(b,url,{vp:[w,h],dpr:d,tier:0,seed:4242+n*77,ls:{'lickety-swing.tutorial':'1','lickety-swing-v1':{coins:1840,best:3120,skin:frog,own:['lick','berry','mango','bubble','wiz','king']}}});
 const scale=s=>p.evaluate(s=>{__lick.G.scale=s;dispatchEvent(new Event('resize'))},s);await scale(.15);
 await p.addStyleTag({content:`#float,#ban,#tip{display:none!important}#cap{position:fixed;left:0;right:0;${z==='shop'?'top:11.5%':'bottom:7.5%'};text-align:center;white-space:pre;font:800 ${Math.round(Math.min(w*.108,h*.064))}px/1.02 Grandstander,sans-serif;color:#fff;text-shadow:0 .055em 0 #ff4f86,0 .1em 0 #d92f68,0 .16em .3em #0b2a4088;z-index:9;pointer-events:none}`});
 await p.evaluate(({words})=>{const e=document.createElement('div');e.id='cap';e.textContent=words;document.body.append(e);},{words});
 if(z==='shop'){await p.click('#bShop');for(let i=0;i<4;i++)await p.click('#sR');await skip(p,50)}
 else{await p.touchscreen.tap(w/2,h*.45);await p.evaluate(z=>{window.__bot=true;__lick.s.hp=3;__lick.warp(z*250+30);__lick.zone(z);__lick.s.extra=z*2;__lick.s.score=240+z*260;__lick.s.coins=18+z*23},z);await skip(p,8,.05);
  const keep=()=>p.evaluate(()=>{const s=__lick.s;s.hp=3;s.y=Math.max(s.y,4)});for(let k=0;k<12;k++){await keep();await skip(p,12)}
  if(slurp)await p.evaluate(()=>{__lick.s.fever=6});
  // a good moment: swinging on a golden tongue, flies ahead, the visitors of this place in view
  const got=await p.evaluate(slurp=>{const G=__lick.G,r=G.render;G.render=()=>{};let g=0;for(let i=0;i<700&&!g;i++){const s=__lick.s;s.hp=3;s.y=Math.max(s.y,3.5);if(slurp)s.fever=Math.max(s.fever,3);__lick.tick(1/60);g=i>60&&s.mode==='swing'&&(s.gold||slurp)&&s.vx>7&&s.y>6&&s.y<12&&s.flies.filter(f=>f.x>s.x+1&&f.x<s.x+12).length>3&&(!slurp||s.bees.some(b=>b.x>s.x+2&&b.x<s.x+10))}G.render=r;return[!!g,__lick.s.dist|0]},slurp);console.log('place',z,'good moment',...got)}
 await scale(1);await draw(p,2,.004);await p.waitForTimeout(600);await shot(p,`${dev}-${n}`,{q:84});ok(true,`${dev} ${n}`);await p.context().close()}
await b.close();done();
