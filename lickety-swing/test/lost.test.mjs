// The phone takes the graphics away while the game starts, and again in a run: the game must come back by itself.
import {serve,open,launch,www,ok,done} from './lib.mjs';
const b=await launch(),url=await serve(www),c=await b.newContext({viewport:{width:360,height:720},hasTouch:true,isMobile:true}),p=await c.newPage();
await p.addInitScript(()=>{window.__q=3;const g=HTMLCanvasElement.prototype.getContext;if(!sessionStorage.getItem('cut')){sessionStorage.setItem('cut',1);HTMLCanvasElement.prototype.getContext=function(...a){const x=g.apply(this,a);if(this.id==='c'&&x)setTimeout(()=>x.getExtension('WEBGL_lose_context').loseContext(),0);return x}}});
await p.goto(url);await p.waitForFunction(()=>window.__lick,null,{timeout:90000});ok(true,'starts again after losing the graphics at the start');
await p.touchscreen.tap(180,360);await p.evaluate(()=>{__lick.save.coins=77;window.__old=1;const x=__lick.R.getContext().getExtension('WEBGL_lose_context');x.loseContext();setTimeout(()=>x.restoreContext(),500)});
await p.waitForFunction(()=>!window.__old&&window.__lick,null,{timeout:90000});ok(await p.evaluate(()=>__lick.save.coins>=77),'comes back after losing them in a run, and keeps the flies');
await b.close();done();
