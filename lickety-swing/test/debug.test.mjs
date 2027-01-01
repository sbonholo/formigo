import {serve,open,launch,skip,draw,shot,www,done} from './lib.mjs';
const b=await launch(),url=await serve(www);const p=await open(b,url,{tier:3,ls:{'lickety-swing.tutorial':'1'}});
const info=n=>p.evaluate(n=>{const W=__lick.W;return n+' '+W.sets.map(s=>(s.m.visible?'':'-')+s.m.count+'@'+[...s.m.instanceMatrix.array.slice(12,15)].map(v=>v.toFixed(0)).join('/')+(s.m.parent?'':'X')).join(' ')+' | cam '+__lick.s.x.toFixed(0)+' env '+W.sun.position.x.toFixed(0)},n).then(console.log);
await draw(p,2);await p.touchscreen.tap(195,420);await p.evaluate(()=>{window.__bot=true});
await p.evaluate(()=>__lick.warp(20));await skip(p,60);await draw(p,2);await info('warp20');await shot(p,'0');
await p.evaluate(()=>__lick.warp(270));await skip(p,8,.05);await draw(p,2);await info('warp270');await shot(p,'1');await skip(p,100);await draw(p,2);await info('later');await shot(p,'2');
await p.evaluate(()=>{__lick.W.hills.visible=false});await draw(p,2);await shot(p,'3');await p.evaluate(()=>{__lick.W.sky.visible=__lick.W.water.visible=false});await draw(p,2);await shot(p,'4');
await b.close();done();
