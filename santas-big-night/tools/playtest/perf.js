// Script time per frame in the busiest night (Christmas 12: 48 houses, 6 snow clouds, 3 snowmen, 2 northern-lights lanes),
// flying a steady loop over the town with real touch. Also counts frames drawn while paused and while hidden.
// Canvas is drawn in software and read back every frame, so the time per frame includes all the pixel work, as on a low-end phone.
// usage: node perf.js [size=p360] [cpuThrottle=4] [cores=8]   (SRC=other.html to measure another copy)
const {serve,open,SIZES}=require('./harness.js');const {chromium}=require('playwright');
SIZES.low={width:360,height:740,dsf:3};
const size=process.argv[2]||'low',thr=+(process.argv[3]||4),cores=+(process.argv[4]||8);
const save={night:12,cookies:500,elves:20,assign:{teddy:4,train:4,doll:4,robot:4,bike:4},up:{tools:3,speed:2,lantern:2},stars:{1:3,2:3,3:3,4:3,5:3,6:3,7:3,8:3,9:3,10:3,11:3},
  stock:{teddy:30,train:30,doll:30,robot:30,bike:30},phase:'eve',wsT:62.4,mute:false,tipWs:true,tipNight:true,play:12};
(async()=>{
  const srv=await serve(),br=await chromium.launch({args:['--disable-gpu','--disable-accelerated-2d-canvas']}); /* software canvas: the drawing cost lands in the frame, like on a weak phone */
  const g=await open(br,size,srv.url+'/hook-sharp-perf',{save,init:`Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>${cores}});Object.defineProperty(navigator,'deviceMemory',{get:()=>8});window.__flush=1;`});
  const {page,tap,touch,cdp,G}=g;await page.waitForTimeout(400);
  await tap('#ov [data-a=play]');await page.waitForTimeout(300);await tap('#ov [data-a=fly2]');await page.waitForTimeout(500);
  await G('N.s.x=N.ww/2;N.s.y=N.wh/2;N.cam.x=N.s.x;N.cam.y=N.s.y;N.limit=1e4;N.t=0;0');
  const dpr=await G('DPR+"x canvas "+cv.width+"x"+cv.height');
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:thr});
  const vw=g.size.width,vh=g.size.height,ox=vw*.5,oy=vh*.6,R=50;
  await touch.start(ox,oy);
  const run=async(ms)=>{const t0=Date.now();let a=0;while(Date.now()-t0<ms){a+=.25;await touch.move(ox+Math.cos(a)*R,oy+Math.sin(a)*R);await page.waitForTimeout(50);}};
  await run(1500);await page.evaluate(()=>window.__ft=[]);
  await G('N.t=N.limit*.8;0'); /* dawn colours on, like the end of a night */
  await run(8000);
  const ft=await page.evaluate(()=>window.__ft.slice());await touch.end();
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  ft.sort((a,b)=>a-b);const avg=ft.reduce((a,b)=>a+b,0)/ft.length,p=q=>ft[Math.floor(ft.length*q)];
  const np=await G('N.np.length+N.puffs.length');
  // frames while paused and while hidden
  await tap('#bPause');await page.waitForTimeout(300);await page.evaluate(()=>window.__ft=[]);await page.waitForTimeout(2000);const fp=await page.evaluate(()=>window.__ft.length);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));window.__ft=[];});
  await page.waitForTimeout(2000);const fh=await page.evaluate(()=>window.__ft.length);
  console.log(JSON.stringify({size,cpuThrottle:thr,dpr,frames:ft.length,avgMs:+avg.toFixed(2),p50:+p(.5).toFixed(2),p95:+p(.95).toFixed(2),max:+ft[ft.length-1].toFixed(2),particles:np,framesIn2sPaused:fp,framesIn2sHidden:fh,errors:g.errors}));
  await g.ctx.close();await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
