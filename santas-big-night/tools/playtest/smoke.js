// Walk every screen, save screenshots, print console errors and layout facts.
// usage: node smoke.js p390 p360 t768 t1024
const {serve,launch,open,OUT}=require('./harness.js');
const sizes=process.argv.slice(2).length?process.argv.slice(2):['p390'];
(async()=>{
  const srv=await serve(),br=await launch();
  for(const size of sizes){
    const g=await open(br,size,srv.url+'/hook');
    const {page,tap,touch,G}=g;const out=OUT+size+'-';let i=0;
    const shot=async n=>{await page.screenshot({path:out+String(++i).padStart(2,'0')+n+'.png'});};
    const vw=g.size.width,vh=g.size.height;
    await page.waitForTimeout(700);await shot('menu');
    await tap('[data-a=how]');await page.waitForTimeout(300);await shot('how');await tap('#ov [data-a=menu]');
    await tap('[data-a=map]');await page.waitForTimeout(300);await shot('map0');await tap('#ov [data-a=menu]');
    await tap('[data-a=tree]');await page.waitForTimeout(500);await shot('tree0');await tap('#bar [data-a=menu]');
    await tap('[data-a=play]');await page.waitForTimeout(300);await shot('howfirst');await tap('[data-a=howgo]');
    await page.waitForTimeout(2500);await shot('workshop');
    await tap('[data-a=plus]');await page.waitForTimeout(500);await shot('toast');
    await tap('[data-a=shop]');await page.waitForTimeout(300);await shot('shop');await tap('[data-a=close]');
    // tap a bench with a real touch
    const st=await G('JSON.stringify(stationGeom().map(g=>[g.x,g.y]))');const b0=JSON.parse(st)[0];
    for(let k=0;k<8;k++){await page.touchscreen.tap(b0[0],b0[1]-10);await page.waitForTimeout(60);}
    await page.waitForTimeout(300);await shot('benchtap');
    // five benches, busy
    await G("S.night=5;S.play=5;S.elves=14;S.cookies=137;S.assign={teddy:4,train:3,doll:3,robot:2,bike:0};S.stock={teddy:5,train:3,doll:2,robot:1};startWorkshop();S.wsT=20");
    await page.waitForTimeout(2500);await shot('five');
    const info=await page.evaluate(()=>{const r=s=>{const e=document.querySelector(s);if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)];};const p=document.querySelector('#panel');
      const small=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&(b.getBoundingClientRect().width<43.5||b.getBoundingClientRect().height<43.5)).map(b=>b.outerHTML.slice(0,60));
      return {go:r('.go'),shop:r('#bShop'),panel:r('#panel'),scroll:[p.scrollHeight,p.clientHeight],vh:innerHeight,small}});
    console.log(size,'workshop5',JSON.stringify(info));
    await G("S.night=2;S.play=2;S.seen={};startWorkshop();S.stock={teddy:9,train:9,doll:9};goEve(true)");
    await page.waitForTimeout(600);await shot('eve');
    await tap('[data-a=fly2]');await page.waitForTimeout(900);
    await touch.start(vw/2,vh*.7);await touch.move(vw/2+50,vh*.7+40);await page.waitForTimeout(2600);await shot('night');await touch.end();
    const hudInfo=await page.evaluate(()=>[...document.querySelectorAll('.chip')].map(c=>{const b=c.getBoundingClientRect(),t=c.querySelector('b').getBoundingClientRect();return [Math.round(b.left),Math.round(b.right),Math.round(t.left),Math.round(t.right),Math.round(b.height)]}));
    console.log(size,'hud',JSON.stringify(hudInfo));
    await tap('#bPause');await page.waitForTimeout(300);await shot('pause');
    await tap('[data-a=resume]');
    // jump to a level with everything and look
    await G("S.night=9;S.play=9;S.stock={teddy:30,train:30,doll:30,robot:30,bike:30};startNight();N.s.x=N.snowmen[0].x-160;N.s.y=N.snowmen[0].y-40;N.cam.x=N.s.x;N.cam.y=N.s.y;");
    await page.waitForTimeout(700);await shot('snowman');
    await G("N.s.x=N.ww/2;N.s.y=N.aur[0].p;N.cam.x=N.s.x;N.cam.y=N.s.y;");
    await touch.start(vw/2,vh*.6);await touch.move(vw/2+60,vh*.6);await page.waitForTimeout(900);await shot('aurora');await touch.end();
    await G("const h=N.houses.find(h=>h.twin);h.light=false;h.lt=30;N.s.x=h.cx-40;N.s.y=h.cy+150;N.s.vx=N.s.vy=0;N.cam.x=N.s.x;N.cam.y=N.s.y;");
    await page.waitForTimeout(500);await shot('twin');
    await G("const h=N.houses.find(h=>h.twin);h.light=false;h.lt=30;N.s.x=h.cx;N.s.y=h.cy;");
    await page.waitForTimeout(900);await shot('drop');
    await G("N.houses.forEach(h=>{if(!h.done){h.done=true;N.delivered++;N.matched+=h.wish2?2:1;}});N.matched=N.p.gifts;S.night=2;S.play=2;S.stars={1:3};");
    await page.waitForTimeout(2600);await shot('win');
    await tap('[data-a=tree]');await page.waitForTimeout(2500);await shot('tree');
    await tap('#bar [data-a=menu]');await page.waitForTimeout(400);await shot('menu2');
    await tap('[data-a=new]');await page.waitForTimeout(300);await shot('confirm');await tap('#ov [data-a=menu]');
    // lose
    await G("S.stock={teddy:30,train:30,doll:30,robot:30};goEve(false)");await tap('[data-a=fly2]');await page.waitForTimeout(500);
    await G("N.t=N.limit-.3");await page.waitForTimeout(900);await shot('lose');
    await tap('#ov [data-a=menu]');
    // full tree + endings
    await G("for(let i=1;i<=12;i++)S.stars[i]=3;S.night=13;S.play=13;S.orn=30;save();showMap()");await page.waitForTimeout(300);await shot('mapfull');
    await G("showTree(false)");await page.waitForTimeout(3200);await shot('treefull');
    await G("showEnding(2)");await page.waitForTimeout(900);await shot('ending2');
    await G("showEnding(1)");await page.waitForTimeout(600);await shot('ending1');
    console.log(size,'errors',JSON.stringify(g.errors));
    await g.ctx.close();
  }
  await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
