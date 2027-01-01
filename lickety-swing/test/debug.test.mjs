import {serve,open,launch,skip,draw,shot,www,done} from './lib.mjs';
const b=await launch(),url=await serve(www);const p=await open(b,url,{tier:3,ls:{'lickety-swing.tutorial':'1'}});
const info=n=>p.evaluate(n=>{const W=__lick.W;return n+' '+W.sets.map(s=>(s.m.visible?'':'-')+s.m.count+'@'+[...s.m.instanceMatrix.array.slice(12,15)].map(v=>v.toFixed(0)).join('/')+(s.m.parent?'':'X')).join(' ')+' | cam '+__lick.s.x.toFixed(0)+' env '+W.sun.position.x.toFixed(0)},n).then(console.log);
await draw(p,2);await info('title');await shot(p,'0');await p.touchscreen.tap(195,420);await p.evaluate(()=>{window.__bot=true});await draw(p,6);await info('start');await shot(p,'1');await draw(p,40,.03);await info('drawn');await shot(p,'2');await skip(p,40);await draw(p,2);await info('skipped');await shot(p,'3');
await p.evaluate(()=>{__lick.W.hills.visible=false;__lick.W.sc.fog=null});await draw(p,2);await shot(p,'4');console.log(await p.evaluate(()=>{const g=__lick.R.getContext();return 'gl '+g.getError()+' progs '+__lick.R.info.programs.length}));
await b.close();done();
