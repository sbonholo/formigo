// How long the start takes on a slowed-down processor (4 times slower), split in preparing (processor) and first drawing (graphics, in software here).
import {serve,launch,www,ok,done} from './lib.mjs';
const b=await launch(),url=await serve(www);
for(const rate of[1,4]){const c=await b.newContext({viewport:{width:360,height:720},hasTouch:true,isMobile:true}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));const d=await c.newCDPSession(p);await d.send('Emulation.setCPUThrottlingRate',{rate});
 await p.addInitScript(()=>{const t=setInterval(()=>{dispatchEvent(new Event('resize'));if(window.__lick){clearInterval(t);window.__up=performance.now()}},50)});
 await p.goto(url);await p.waitForFunction(()=>window.__up,null,{timeout:180000});const t=await p.evaluate(()=>({prepare:Math.round(performance.getEntriesByName('boot')[0].startTime),all:Math.round(window.__up),slow:performance.getEntriesByType('resource').map(r=>[r.name.split('/').pop(),Math.round(r.responseEnd)]).slice(-3)}));
 console.log('place load, processor x1/'+rate,JSON.stringify(t));ok(!errs.length,'no error when the window changes size while loading '+errs.join());await c.close()}
await b.close();done();
