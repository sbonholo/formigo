// Touch walk-through at each phone and tablet size: title -> workshop -> shop -> load the sleigh -> fly -> win -> tree,
// reload keeps progress, background and back mid-flight, a night lost to the sunrise. No console errors, no network.
// usage: node verify.js [sizes...]   (default p390 p360 t768 t1024)
const {serve,launch,open,OUT}=require('./harness.js');const A=require('./autopilot.js');
const sizes=process.argv.slice(2).length?process.argv.slice(2):['p390','p360','t768','t1024'];let fails=0;
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
(async()=>{
  const srv=await serve(),br=await launch();
  for(const size of sizes){
    const g=await open(br,size,srv.url+'/hook',{init:'window.__speed=3'});const {page,tap,G}=g;const reqs=[];page.on('request',r=>reqs.push(r.url()));
    const shot=n=>page.screenshot({path:OUT+'verify-'+size+'-'+n+'.png'});
    await page.waitForTimeout(500);await shot('1-title');
    await tap('#ov [data-a=play]');await tap('#ov [data-a=howgo]');await page.waitForTimeout(400);
    ok(await G('view==="workshop"'),size+' title -> workshop');
    await tap('#panel [data-a=shop]');await tap('#ov [data-a=up][data-u=hire]');await page.waitForTimeout(200);
    ok(await G('S.elves===4&&S.cookies===0'),size+' shop: one elf bought for 30 cookies',await G('[S.elves,S.cookies]'));
    await tap('#ov [data-a=close]');await shot('2-workshop');
    const r=await A.playOne(g);ok(r.win&&r.stars[1]>=1,size+' load the sleigh, fly the night, win',r.card);await shot('3-win');
    await tap('#ov [data-a=tree]');await page.waitForTimeout(1500);ok(await G('view==="tree"&&treeShown===ornCount()&&ornCount()>=1'),size+' the tree shows the new ornaments');await shot('4-tree');
    await page.reload();await page.waitForTimeout(600);
    ok((await page.locator('#ov [data-a=play]').innerText())==='Play Christmas 2'&&await G('S.night===2&&S.stars[1]>=1&&S.elves>=4'),size+' reload keeps progress');
    await tap('#ov [data-a=play]');await page.waitForTimeout(300);await A.workshop(g);await page.waitForTimeout(300);
    await tap('#ov [data-a=fly2]');await page.waitForTimeout(600);
    await g.touch.start(g.size.width*.5,g.size.height*.6);await g.touch.move(g.size.width*.6,g.size.height*.62);await page.waitForTimeout(400);
    const hide=h=>page.evaluate(h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'));},h);
    const before=await G('N.t');await hide(true);await page.waitForTimeout(800);
    const sv=await page.evaluate(()=>JSON.parse(localStorage.getItem('pedro-santas-big-night-v1')));
    ok(await G('paused&&joy===null')&&sv.phase==='eve',size+' to background mid-flight: paused, sleigh saved',sv.phase);
    await g.touch.end();await hide(false);await page.waitForTimeout(300);ok(await G('paused&&N.t-'+before+'<.3'),size+' back: still paused, no time lost');
    await tap('#ov [data-a=resume]');await page.waitForTimeout(300);ok(await G('!paused&&view==="night"'),size+' Keep playing');
    await G('N.limit=N.t+2;0');await page.waitForFunction(()=>(document.querySelector('#ov h2')||{}).textContent==='The sun is up!',null,{timeout:20000});
    await page.waitForTimeout(300);await shot('5-lose');
    ok(await G('S.phase==="eve"&&totalStock()>0'),size+' a night lost to the sunrise keeps the presents');
    await tap('#ov [data-a=retry]');await page.waitForTimeout(400);ok(await G('view==="night"&&!N.over'),size+' Try again flies again');
    await tap('#bPause');await tap('#ov [data-a=menu]');ok(await G('view==="menu"&&S.phase==="eve"'),size+' quit mid-flight from the pause card');
    const ext=reqs.filter(u=>!u.startsWith(srv.url));ok(ext.length===0,size+' no network requests besides the page',ext);
    ok(g.errors.length===0,size+' no console errors',g.errors);await g.ctx.close();
  }
  await br.close();srv.close();console.log(fails?fails+' FAILED':'ALL VERIFIED');
})().catch(e=>{console.error(e);process.exit(1);});
