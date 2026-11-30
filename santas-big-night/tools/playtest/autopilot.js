// Touch-only autopilot. It READS the game state through the test hook, but every action is a real touch event.
const state=(page)=>page.evaluate(()=>{const G=window.__G,o=document.querySelector('#ov');
  return {view:G.view,paused:G.paused,ov:!o.hidden,h2:(o.querySelector('h2')||{}).textContent||'',btns:[...o.querySelectorAll('button')].map(b=>b.dataset.a),
    night:G.S.night,play:G.S.play,cookies:G.S.cookies,elves:G.S.elves,assign:G.S.assign,stock:G.S.stock,wsT:G.S.wsT,stars:G.S.stars,T:G.T}});
async function workshop(g,log){
  const {page,tap}=g;let taps=0,buys=0;workshop.noUp=0;
  for(let guard=0;guard<4000;guard++){
    const st=await state(page);
    if(st.view!=='workshop')return {taps,buys};
    if(st.ov){if(st.btns.includes('close'))await tap('#ov [data-a=close]');else if(st.btns.includes('resume'))await tap('#ov [data-a=resume]');continue;}
    const w=await page.evaluate(()=>{const G=window.__G;return {need:G.P.need,gifts:G.P.gifts,types:G.P.types.map(t=>({id:t.id,t:t.t})),hire:12+6*G.S.elves,geo:JSON.parse(G.ev('JSON.stringify(stationGeom().map(g=>[g.x,g.y,g.t.id]))'))}});
    const rem=id=>Math.max(0,(w.need[id]||0)-(st.stock[id]||0));
    const used=w.types.reduce((a,t)=>a+(st.assign[t.id]||0),0),idle=st.elves-used;
    const todo=w.types.filter(t=>rem(t.id)>0);
    if(!todo.length){await tap('#panel [data-a=fly]');await page.waitForTimeout(150);continue;}
    // 1. an elf on a finished toy moves on
    const lazy=w.types.find(t=>rem(t.id)===0&&(st.assign[t.id]||0)>0);
    if(lazy){await tap(`#panel [data-a=minus][data-t=${lazy.id}]`);continue;}
    // 2. free elves go where the most work is left
    if(idle>0){const best=todo.slice().sort((a,b)=>rem(b.id)*b.t/((st.assign[b.id]||0)+1)-rem(a.id)*a.t/((st.assign[a.id]||0)+1))[0];await tap(`#panel [data-a=plus][data-t=${best.id}]`);continue;}
    // 3. cookies buy another elf
    if(st.cookies>=w.hire&&st.elves<Math.min(20,6+2*st.play)){await tap('#panel [data-a=shop]');await tap('#ov [data-a=up][data-u=hire]');await tap('#ov [data-a=close]');buys++;continue;}
    // 3b. spare cookies buy upgrades (whatever the shop lets us tap)
    if(st.play>=3&&st.cookies>=150&&!workshop.noUp){
      await tap('#panel [data-a=shop]');
      const can=await page.evaluate(()=>[...document.querySelectorAll('#ov [data-a=up]')].filter(b=>!b.disabled&&b.dataset.u!=='hire').map(b=>b.dataset.u));
      const pick=['speed','lantern','tools'].find(u=>can.includes(u));
      if(pick){await tap(`#ov [data-a=up][data-u=${pick}]`);buys++;}
      await tap('#ov [data-a=close]');if(!pick)workshop.noUp=1;continue;
    }
    // 4. help at the bench with the most work left
    const best=todo.slice().sort((a,b)=>rem(b.id)*b.t-rem(a.id)*a.t)[0],gg=w.geo.find(q=>q[2]===best.id);
    await page.touchscreen.tap(gg[0],gg[1]-8);taps++;
    await page.waitForTimeout(40);
  }
  throw new Error('workshop did not end');
}
async function night(g,log){
  const {page,cdp}=g,vw=g.size.width,vh=g.size.height,ox=vw*.42,oy=vh*.62;
  const U=await page.evaluate(()=>window.__G.U),JR=60*U;
  const dash=await page.locator('#bBoost').boundingBox(),dx0=dash.x+dash.width/2,dy0=dash.y+dash.height/2;
  let jx=ox,jy=oy,dashes=0;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ox,y:oy,id:1}]});
  for(let guard=0;guard<20000;guard++){
    const n=await page.evaluate(()=>{const G=window.__G,N=G.N;if(!N)return null;return {over:N.over,win:N.win,winT:N.winT,t:N.t,limit:N.limit,s:N.s,inAur:N.inAur,paused:G.paused,
      houses:N.houses.filter(h=>!h.done).map(h=>[h.cx,h.cy,h.light?1:0]),snow:N.snowmen.filter(m=>!m.got).map(m=>[m.x,m.y-30]),speed:300*(1+.15*G.S.up.speed)}});
    if(!n||n.over)break;
    if(n.paused){await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await g.tap('#ov [data-a=resume]');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ox,y:oy,id:1}]});continue;}
    let tx,ty,best=1e9;
    for(const h of n.houses){const d=Math.hypot(h[0]-n.s.x,h[1]-n.s.y)+(h[2]?40:0);if(d<best){best=d;tx=h[0];ty=h[1];}}
    for(const m of n.snow){const d=Math.hypot(m[0]-n.s.x,m[1]-n.s.y);if(d<Math.min(best,330)){best=d;tx=m[0];ty=m[1];}}
    if(tx===undefined){await page.waitForTimeout(30);continue;}
    const ex=tx-n.s.x,ey=ty-n.s.y,dist=Math.hypot(ex,ey);
    let wx=ex*2.6-n.s.vx*.55,wy=ey*2.6-n.s.vy*.55;const wl=Math.hypot(wx,wy),m=Math.min(1,wl/n.speed);
    jx=ox+(wl?wx/wl:0)*m*JR;jy=oy+(wl?wy/wl:0)*m*JR;
    if(dist>520&&n.s.cd<=0){ // second finger taps Dash while the first keeps steering
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:jx,y:jy,id:1},{x:dx0,y:dy0,id:2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); // lift both, then put the steering thumb back
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:ox,y:oy,id:1}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:jx,y:jy,id:1}]});dashes++;
    }else await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:jx,y:jy,id:1}]});
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  return {dashes};
}
// play the current Christmas from the menu (or from wherever we are) until its result card; returns what happened
async function playOne(g,log){
  const {page,tap}=g;let res={};
  for(let guard=0;guard<200;guard++){
    const st=await state(page);
    if(st.view==='workshop'&&!st.ov){Object.assign(res,await workshop(g,log));continue;}
    if(st.view==='night'&&!st.ov){Object.assign(res,await night(g,log));continue;}
    if(!st.ov){await page.waitForTimeout(100);continue;}
    const b=st.btns;
    if(b.includes('play')){await tap('#ov [data-a=play]');}
    else if(b.includes('howgo')){await tap('#ov [data-a=howgo]');}
    else if(b.includes('fly2')){res.eve=await page.evaluate(()=>document.querySelector('#ov .card').innerText.replace(/\n+/g,' | '));await tap('#ov [data-a=fly2]');}
    else if(b.includes('next')||b.includes('retry')){
      await page.waitForTimeout(2600);
      res.card=await page.evaluate(()=>document.querySelector('#ov .card').innerText.replace(/\n+/g,' | '));res.win=b.includes('next');res.stars=st.stars;
      return res;
    }
    else if(b.includes('resume')){await tap('#ov [data-a=resume]');}
    else throw new Error('unknown card: '+st.h2+' '+b.join(','));
    await page.waitForTimeout(250);
  }
  throw new Error('playOne guard');
}
module.exports={state,workshop,night,playOne};
