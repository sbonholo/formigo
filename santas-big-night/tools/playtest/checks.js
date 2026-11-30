// Checks: old saves, safe areas, zoom/selection/pull guards, sound unlock + background pause, tap targets, no network.
// usage: node checks.js   (prints PASS/FAIL lines; screenshots go to $OUT or the temp folder)
const {serve,launch,open,SIZES,OUT}=require('./harness.js');
SIZES.p360s={width:360,height:640,dsf:2};
const KEY='pedro-santas-big-night-v1';let fails=0;
const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+(typeof x==='string'?x:JSON.stringify(x)):''));if(!c)fails++;};
(async()=>{
  const srv=await serve(),br=await launch();
  // ---------- A. old saves ----------
  const olds={
    midWorkshop:{night:1,cookies:42,elves:4,assign:{teddy:3,train:1},up:{tools:0,speed:0,lantern:0},stars:{},stock:{teddy:2,train:1},phase:'workshop',wsT:20.8,mute:false,tipWs:true,tipNight:false},
    eve5:{night:5,cookies:310,elves:9,assign:{teddy:2,train:2,doll:2,robot:2,bike:1},up:{tools:2,speed:1,lantern:1},stars:{1:3,2:2,3:1,4:2},stock:{teddy:8,train:3,doll:9,robot:3,bike:3},phase:'eve',wsT:62.4,mute:true,tipWs:true,tipNight:true},
    night3:{night:3,cookies:77,elves:6,assign:{teddy:2,train:2,doll:1,robot:1},up:{tools:0,speed:0,lantern:0},stars:{1:2,2:3},stock:{teddy:5,train:4,doll:6,robot:3},phase:'night',wsT:62.4,mute:false,tipWs:true,tipNight:true},
    late14:{night:14,cookies:900,elves:22,assign:{teddy:5,train:5,doll:4,robot:4,bike:4},up:{tools:5,speed:5,lantern:5},stars:{1:3,2:3,3:3,4:3,5:3,6:2,7:3,8:3,9:3,10:3,11:3,12:3,13:2},stock:{},phase:'workshop',wsT:0,mute:false,tipWs:true,tipNight:true},
    odd:{night:2,cookies:'55',elves:3,assign:{teddy:1,yoyo:2},stars:{1:1},stock:{teddy:1},phase:'workshop',wsT:3},
  };
  for(const k in olds){
    const g=await open(br,'p390',srv.url+'/hook',{save:olds[k]});const {page,tap,G}=g;await page.waitForTimeout(500);
    const o=olds[k],S=JSON.parse(await G('JSON.stringify(S)'));
    const label=await page.locator('#ov [data-a=play]').innerText();
    ok(S.night===o.night&&S.play===o.night&&S.cookies===+o.cookies&&S.elves===o.elves&&JSON.stringify(S.stars)===JSON.stringify(o.stars||{}),'old save '+k+' keeps night/cookies/elves/stars',{label,play:S.play,up:S.up});
    ok(label==='Play Christmas '+o.night,'old save '+k+' menu label',label);
    ok(S.mute===!!o.mute&&S.up.tools===((o.up||{}).tools||0),'old save '+k+' keeps mute and upgrades');
    await tap('#ov [data-a=play]');await page.waitForTimeout(400);if(!o.tipWs)await tap('#ov [data-a=howgo]');await page.waitForTimeout(700);
    const v=await G('view+"|"+S.phase+"|"+(ov.hidden?"":(ov.querySelector("h2")||{}).textContent)');
    const want=(o.phase==='workshop'&&o.wsT<62.4)?'workshop|workshop|':'menu|eve|It\'s Christmas Eve!';
    ok(v===want,'old save '+k+' continues at the right place',v);
    if(k==='eve5'){await tap('#ov [data-a=fly2]');await page.waitForTimeout(800);ok(await G('view==="night"&&N.houses.length===26&&N.houses.filter(h=>h.twin).length===1&&N.snowmen.length===2&&N.aur.length===1'),'old save eve5 flies Christmas 5 with new things');}
    if(k==='late14'){await G('showTree(false)');await page.waitForTimeout(400);ok(await G('ornCount()')===35,'old save late14: 35 ornaments from 12 main Christmases');}
    await page.waitForTimeout(300);
    const back=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);
    ok(back&&back.night===o.night&&'cookies' in back&&'assign' in back&&'up' in back&&'stock' in back&&'wsT' in back&&'phase' in back,'old save '+k+' writes the same format back',Object.keys(back).join(','));
    ok(g.errors.length===0,'old save '+k+' no console errors',g.errors);
    await g.ctx.close();
  }
  { // broken JSON starts fresh
    const g=await open(br,'p390',srv.url+'/hook',{save:'{not json'});await g.page.waitForTimeout(400);
    ok(await g.G('S.night===1&&S.cookies===30')&&g.errors.length===0,'broken save starts a fresh game without errors');await g.ctx.close();
  }
  // ---------- B. safe areas ----------
  {
    const g=await open(br,'p390',srv.url+'/hook',{safe:[59,0,34,0]});const {page,tap,G}=g;await page.waitForTimeout(300);
    await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
    const box=async s=>page.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return null;const b=e.getBoundingClientRect();return {t:b.top,b:b.bottom,l:b.left,r:b.right};},s);
    ok((await G('JSON.stringify(SA)'))==='{"t":59,"r":0,"b":34,"l":0}','safe area read by the game',await G('JSON.stringify(SA)'));
    let b=await box('.title');ok(b.t>=59,'title below the notch',b.t);
    b=await box('.mbtns');ok(b.b<=844-34,'menu buttons above the home bar',b.b);
    await page.screenshot({path:OUT+'safe-menu.png'});
    await G('S.tipWs=true;S.night=5;S.play=5;S.elves=12;startWorkshop()');await page.waitForTimeout(500);
    b=await box('#bPause');ok(b.t>=59,'pause below the notch',b.t);
    b=await box('.go');ok(b.b<=844-34,'Load the sleigh above the home bar',b.b);
    await page.screenshot({path:OUT+'safe-workshop.png'});
    await G('S.stock={teddy:30,train:30,doll:30,robot:30,bike:30};startNight()');await page.waitForTimeout(600);
    b=await box('#hud');ok(b.t>=59,'HUD below the notch',b.t);
    b=await box('#bBoost');ok(b.b<=844-34,'Dash above the home bar',b.b);
    b=await box('#msg');const h=await box('#hud');ok(b.t>=h.b,'hint bubble below the HUD',[b.t,h.b]);
    await page.screenshot({path:OUT+'safe-night.png'});
    await G('showTree(false)');await page.waitForTimeout(400);
    b=await box('#bar button');ok(b.b<=844-34,'tree Back above the home bar',b.b);
    await page.screenshot({path:OUT+'safe-tree.png'});
    await G('showMap()');b=await box('#ov .card');ok(b.t>=59&&b.b<=844-34,'cards stay inside the safe area',[b.t,b.b]);
    ok(g.errors.length===0,'safe area run: no console errors',g.errors);await g.ctx.close();
  }
  // ---------- C. zoom, selection, pull-to-refresh ----------
  for(const size of ['p390','t768']){
    const g=await open(br,size,srv.url+'/hook');const {page,cdp,tap,G}=g;await page.waitForTimeout(300);const vw=g.size.width,vh=g.size.height;
    const scale=()=>page.evaluate(()=>[visualViewport.scale,visualViewport.pageTop,scrollY,document.documentElement.scrollTop,document.body.scrollTop]);
    const pinch=(x,y)=>cdp.send('Input.synthesizePinchGesture',{x,y,scaleFactor:2.2,relativeSpeed:1200,gestureSourceType:'touch'}).catch(e=>'err '+e.message);
    const swipe=(x,y,d)=>cdp.send('Input.synthesizeScrollGesture',{x,y,yDistance:d,speed:1600,gestureSourceType:'touch'}).catch(e=>'err '+e.message);
    await pinch(vw/2,vh*.3);let s=await scale();ok(s[0]===1,size+' no pinch zoom on the title screen',s);
    await page.touchscreen.tap(vw/2,vh*.3);await page.touchscreen.tap(vw/2,vh*.3);await page.waitForTimeout(350);s=await scale();ok(s[0]===1,size+' no double-tap zoom',s);
    await swipe(vw/2,vh*.2,400);s=await scale();ok(s.slice(1).every(v=>v===0),size+' no pull-to-refresh / page scroll on the title',s);
    await tap('#ov [data-a=map]');await pinch(vw/2,vh/2);s=await scale();ok(s[0]===1,size+' no pinch zoom on a card',s);
    await swipe(vw/2,vh/2,300);s=await scale();ok(s.slice(1).every(v=>v===0),size+' no page scroll on a card',s);
    await G('S.tipWs=true;S.night=5;S.play=5;S.elves=12;startWorkshop()');await page.waitForTimeout(400);
    await pinch(vw/2,vh*.8);s=await scale();ok(s[0]===1,size+' no pinch zoom on the workshop panel',s);
    await swipe(vw/2,vh*.75,300);await swipe(vw/2,vh*.75,-300);s=await scale();ok(s.slice(1).every(v=>v===0),size+' no page scroll in the workshop',s);
    await pinch(vw/2,vh*.25);s=await scale();ok(s[0]===1,size+' no pinch zoom on the workshop scene',s);
    // long-press + drag over text should select nothing
    const nm=await page.locator('.nm').first().boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:nm.x+5,y:nm.y+10,id:1}]});await page.waitForTimeout(900);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:nm.x+90,y:nm.y+12,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const sel=await page.evaluate(()=>[String(getSelection()),getComputedStyle(document.body).userSelect,getComputedStyle(document.documentElement).touchAction,getComputedStyle(document.documentElement).overscrollBehaviorY,document.querySelector('meta[name=viewport]').content]);
    ok(sel[0]===''&&sel[1]==='none'&&sel[2]==='none'&&sel[3]==='none'&&/user-scalable=no/.test(sel[4])&&/maximum-scale=1/.test(sel[4]),size+' no text selection; touch-action/overscroll/viewport locked',sel);
    const cm=await page.evaluate(()=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.querySelector('.row img').parentNode.dispatchEvent(e);const g=new Event('gesturestart',{bubbles:true,cancelable:true});document.body.dispatchEvent(g);return [e.defaultPrevented,g.defaultPrevented];});
    ok(cm[0]&&cm[1],size+' long-press menu and iOS pinch gesture are cancelled',cm);
    ok(g.errors.length===0,size+' guard run: no console errors',g.errors);await g.ctx.close();
  }
  // ---------- D. sound unlock and background pause (default autoplay policy: sound needs a touch) ----------
  {
    const g=await open(br,'p390',srv.url+'/hook');const {page,tap,G}=g;await page.waitForTimeout(400);
    ok(await G('AC===null'),'no sound engine before the first touch');
    await tap('#ov [data-a=how]');await page.waitForTimeout(250);
    ok(await G('AC&&AC.state')==='running','sound engine runs after the first touch',await G('AC&&AC.state'));
    await tap('#ov [data-a=menu]');await G('S.tipWs=true');await tap('#ov [data-a=play]');await page.waitForTimeout(600);
    const hide=h=>page.evaluate(h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>h?'hidden':'visible'});document.dispatchEvent(new Event('visibilitychange'));},h);
    const t1=await G('S.wsT');await hide(true);await page.waitForTimeout(500);
    let st=await G('JSON.stringify({paused,ac:AC.state,gain:OUT.gain.value,h2:(ov.querySelector("h2")||{}).textContent,wsT:S.wsT})');let o=JSON.parse(st);
    ok(o.paused&&o.ac==='suspended'&&o.h2==='Paused','app to background: game paused, sound suspended',st);
    const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).wsT,KEY);ok(Math.abs(saved-o.wsT)<.01,'app to background: progress saved',saved);
    await page.waitForTimeout(600);const t2=await G('S.wsT');ok(t2===o.wsT,'no time passes in the background',[o.wsT,t2]);
    await hide(false);await page.waitForTimeout(500);
    st=await G('JSON.stringify({paused,ac:AC.state,gain:+OUT.gain.value.toFixed(2)})');o=JSON.parse(st);ok(o.paused&&o.ac==='running'&&o.gain===1,'back to front: sound engine awake, game waits on the pause card',st);
    await tap('#ov [data-a=resume]');await page.waitForTimeout(700);const t3=await G('S.wsT');ok(t3>t2&&t3-t2<1.5&&!(await G('paused')),'Keep playing resumes with no time jump',[t2,t3]);
    // window blur (a system sheet over the app) also pauses
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.waitForTimeout(200);ok(await G('paused&&AC.state==="suspended"'),'window blur pauses game and sound');
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await tap('#ov [data-a=mute]');ok(await G('S.mute'),'mute from the pause card');
    await tap('#ov [data-a=resume]');await page.waitForTimeout(300);
    // night: background in mid-flight, the joystick lets go
    await G('S.stock={teddy:9,train:9};goEve(false)');await tap('#ov [data-a=fly2]');await page.waitForTimeout(400);
    await g.touch.start(200,500);await g.touch.move(250,520);await page.waitForTimeout(300);await hide(true);await page.waitForTimeout(200);
    ok(await G('paused&&joy===null'),'flight to background: paused and joystick released');
    const sv=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),KEY);ok(sv.phase==='eve'&&sv.stock.teddy===9,'flight to background: save keeps the full sleigh',[sv.phase,sv.stock]);
    await g.touch.end();await hide(false);await tap('#ov [data-a=resume]');await page.waitForTimeout(300);ok(await G('!paused&&view==="night"'),'flight resumes');
    ok(g.errors.length===0,'sound/background run: no console errors',g.errors);await g.ctx.close();
  }
  // ---------- E. tap targets, text fit, no network ----------
  for(const size of ['p360','p360s','p390','t768','t1024']){
    const reqs=[];const g=await open(br,size,srv.url+'/hook');const {page,tap,G}=g;page.on('request',r=>reqs.push(r.url()));await page.waitForTimeout(300);
    const audit=async(name)=>{const r=await page.evaluate(()=>{const vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&getComputedStyle(e).visibility!=='hidden';};
      const out={small:[],off:[],clip:[]};const vw=innerWidth,vh=innerHeight;
      document.querySelectorAll('button').forEach(b=>{if(!vis(b))return;const r=b.getBoundingClientRect();if(b.offsetWidth<43.9||b.offsetHeight<43.9)out.small.push((b.dataset.a||b.id)+' '+b.offsetWidth+'x'+b.offsetHeight);
        if(r.left<-.5||r.top<-.5||r.right>vw+.5||r.bottom>vh+.5)out.off.push((b.dataset.a||b.id)+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));
        if(b.id!=='bShop'&&b.scrollWidth>b.clientWidth+1)out.clip.push('btn '+(b.dataset.a||b.id));});
      document.querySelectorAll('.chip,.stat,.nm,.hd span,.tot,#msg.on').forEach(e=>{if(vis(e)&&e.scrollWidth>e.clientWidth+1)out.clip.push((e.className||e.id)+': '+e.textContent.slice(0,24));});
      document.querySelectorAll('#ov .card,#panel').forEach(e=>{if(vis(e)&&e.scrollHeight>e.clientHeight+1)out.clip.push('scrolls: '+(e.id||e.className)+' '+e.scrollHeight+'>'+e.clientHeight);});
      return out;});
      ok(!r.small.length&&!r.off.length&&!r.clip.length,size+' '+name+': buttons >=44px, on screen, nothing clipped',r.small.concat(r.off,r.clip));};
    await audit('menu');await tap('#ov [data-a=how]');await audit('how');await tap('#ov [data-a=menu]');
    await G('S.night=7;S.play=7;S.stars={1:3,2:2,3:1};save();showMenu()');await audit('menu with save');
    await tap('#ov [data-a=new]');await audit('confirm');await tap('#ov [data-a=menu]');
    await tap('#ov [data-a=map]');await audit('map');await tap('#ov [data-a=menu]');
    await tap('#ov [data-a=tree]');await page.waitForTimeout(300);await audit('tree');await tap('#bar [data-a=menu]');
    await G('S.tipWs=true;S.elves=14;S.cookies=1234;S.assign={teddy:3,train:3,doll:3,robot:3,bike:2};S.stock={teddy:12,train:10,doll:11,robot:10,bike:9};startWorkshop();S.wsT=61');await page.waitForTimeout(600);await audit('workshop 5 toys');
    if(size==='p360s')await page.screenshot({path:OUT+'p360s-five.png'});
    await tap('#panel [data-a=shop]');await audit('shop');await tap('#ov [data-a=close]');
    await tap('#bPause');await audit('pause');await tap('#ov [data-a=resume]');
    await G('goEve(true)');await audit('eve');await G('S.stock={teddy:1};S.seen={};showEve(3)');await audit('eve short + news');
    await G('S.stock={teddy:30,train:30,doll:30,robot:30,bike:30};startNight();N.t=N.limit*.96');await page.waitForTimeout(600);await audit('night');
    await G('N.t=N.limit');await page.waitForTimeout(500);await audit('lose');
    await tap('#ov [data-a=retry]');await G('N.houses.forEach(h=>{h.done=true});N.delivered=N.houses.length;N.matched=N.p.gifts-1');await page.waitForFunction(()=>(document.querySelector('#ov h2')||{}).textContent==='Merry Christmas!',null,{timeout:15000});await page.waitForTimeout(1200);await audit('win');
    await G('showEnding(1)');await audit('ending 12');await G('showEnding(2)');await page.waitForTimeout(200);await audit('ending all stars');
    const ext=reqs.filter(u=>!u.startsWith(srv.url)&&!u.startsWith('data:'));ok(ext.length===0,size+' no network requests besides the page',ext);
    ok(g.errors.length===0,size+' audit run: no console errors',g.errors);await g.ctx.close();
  }
  // ---------- F. the review list: start over, main button, notes, win screen, small HUD ----------
  for(const size of ['p360','p390','t768']){
    const g=await open(br,size,srv.url+'/hook',{save:{night:3,cookies:99,elves:5,assign:{teddy:2,train:2,doll:1},up:{tools:0,speed:0,lantern:0},stars:{1:3,2:2},stock:{},phase:'workshop',wsT:0,mute:false,tipWs:true,tipNight:true}});
    const {page,tap,G}=g;await page.waitForTimeout(400);
    await tap('#ov [data-a=new]');await page.waitForTimeout(200);
    ok(await G('S.night===3&&S.cookies===99')&&(await page.locator('#ov h2').innerText())==='Start over?','"Start over" asks first, nothing is wiped by one tap');
    await tap('#ov [data-a=menu]');await page.waitForTimeout(200);ok((await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).night,KEY))===3,'"No, keep my game" keeps the save');
    await tap('#ov [data-a=new]');await tap('#ov [data-a=new2]');await page.waitForTimeout(200);ok(await G('S.night===1&&S.cookies===30&&view==="menu"'),'"Yes, start over" starts fresh');
    const txt=await page.evaluate(()=>document.documentElement.innerHTML.replace(/<style[\s\S]*?<\/style>/g,''));
    ok(!/hover over/i.test(txt)&&!/rudolph/i.test(txt)&&!/window\.claude/.test(txt),'no mouse words, no reindeer name, no artifact runtime in the page');
    await G('S.tipWs=true;S.night=5;S.play=5;S.elves=5;S.assign={teddy:2,train:1,doll:1,robot:1,bike:0};startWorkshop()');await page.waitForTimeout(400);
    await tap('#panel [data-a=plus][data-t=bike]');await page.waitForTimeout(350);
    const hit=await page.evaluate(()=>{const m=document.querySelector('#msg').getBoundingClientRect(),on=document.querySelector('#msg').classList.contains('on');const over=[...document.querySelectorAll('button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&!(r.right<m.left||r.left>m.right||r.bottom<m.top||r.top>m.bottom);}).map(b=>b.dataset.a||b.id);
      const go=document.querySelector('.go').getBoundingClientRect(),p=document.querySelector('#panel');return {on,text:document.querySelector('#msg').textContent,over,go:[go.top,go.bottom,innerHeight],scroll:p.scrollHeight-p.clientHeight};});
    ok(hit.on&&/No free elves/.test(hit.text)&&hit.over.length===0,size+' "No free elves" note shows and covers no button',hit);
    ok(hit.go[0]>=0&&hit.go[1]<=hit.go[2]&&hit.scroll<=0,size+' "Load the sleigh" fully visible with five toys, no scrolling',hit.go);
    await tap('#panel [data-a=fly]');await page.waitForTimeout(200);ok((await page.locator('#ov h2').innerText())==='Go now?'&&await G('view==="workshop"'),size+' leaving with too few presents asks first');
    await tap('#ov [data-a=close]');
    await G('S.stock={teddy:30,train:30,doll:30,robot:30,bike:30};startNight()');await page.waitForTimeout(500);
    const chips=await page.evaluate(()=>[...document.querySelectorAll('.chip')].map(c=>{const b=c.querySelector('b'),r=b.getBoundingClientRect(),cr=c.getBoundingClientRect();return [Math.round(cr.height),Math.round(r.left-cr.left),Math.round(cr.right-r.right),c.scrollWidth<=c.clientWidth];}));
    ok(chips.every(c=>c[0]===chips[0][0]&&c[1]>=4&&c[2]>=4&&c[3]),size+' HUD chips: one line each, text clear of the edges',chips);
    await G('N.houses.forEach(h=>{h.done=true});N.delivered=N.houses.length;N.matched=N.p.gifts');await page.waitForFunction(()=>(document.querySelector('#ov h2')||{}).textContent==='Merry Christmas!',null,{timeout:15000});await page.waitForTimeout(300);
    const win=await page.evaluate(()=>({h2:document.querySelector('#ov h2').textContent,hud:document.querySelector('#hud').hidden,boost:document.querySelector('#bBoost').hidden,pause:document.querySelector('#bPause').hidden,panel:document.querySelector('#panel').hidden,view:window.__G.view}));
    ok(win.h2==='Merry Christmas!'&&win.hud&&win.boost&&win.pause&&win.panel&&win.view==='night',size+' win card: snowy town stays behind it, HUD hidden',win);
    ok(g.errors.length===0,size+' review-list run: no console errors',g.errors);await g.ctx.close();
  }
  // ---------- G. engineering pass: broken saves, double taps, back button, sleeping loop, caps ----------
  { // a broken save is kept under the -bad key; odd values never reach the game
    for(const bad of ['{not json','[1,2,3]','"just text"','{"cookies":5}']){
      const g=await open(br,'p390',srv.url+'/hook',{save:bad});await g.page.waitForTimeout(400);
      const r=await g.page.evaluate(k=>[localStorage.getItem(k+'-bad'),window.__G.S.night,window.__G.S.cookies],KEY);
      ok(r[0]===bad&&r[1]===1&&r[2]===30&&g.errors.length===0,'broken save '+bad+' backed up under -bad, fresh game',r);
      await g.ctx.close();
    }
    const odd={night:'4',cookies:'NaN',elves:-3,assign:{teddy:'2',train:null,doll:1e9,zz:4},up:{tools:'x',speed:9,lantern:-1},stars:{1:'3',2:7,x:2,3:'bad'},stock:{teddy:'5',doll:'oops',robot:-4},
      phase:'flying',wsT:'NaN',play:99,orn:'a',end:5,seen:'yes',mute:'yes'};
    const g=await open(br,'p390',srv.url+'/hook',{save:odd});const {page,G}=g;await page.waitForTimeout(400);
    const S=JSON.parse(await G('JSON.stringify(S)'));
    ok(S.night===4&&S.cookies===30&&S.elves===3&&S.play===4&&S.wsT===0&&S.orn===0&&S.end===2&&S.phase==='workshop','odd save: numbers cleaned to safe values',S);
    ok(JSON.stringify(S.stars)==='{"1":3,"2":3}'&&JSON.stringify(S.stock)==='{"teddy":5,"doll":0,"robot":0}'&&S.assign.teddy===2&&S.assign.doll===30&&!('zz' in S.assign)&&JSON.stringify(S.up)==='{"tools":0,"speed":5,"lantern":0}','odd save: stars, stock, elves and upgrades are whole numbers in range',[S.stars,S.stock,S.assign,S.up]);
    ok(await G('typeof totalStock()==="number"&&totalStock()===5&&starsMain()===6'),'odd save: totals are numbers');
    await G('save()');const back=await page.evaluate(k=>localStorage.getItem(k),KEY);ok(!/NaN|null|"oops"/.test(back),'odd save: nothing odd written back',back.slice(0,120));
    await g.ctx.close();
  }
  { // double taps
    const g=await open(br,'p390',srv.url+'/hook',{save:{night:2,cookies:500,elves:3,assign:{teddy:2,train:1},up:{tools:0,speed:0,lantern:0},stars:{1:2},stock:{},phase:'workshop',wsT:5,mute:false,tipWs:true,tipNight:true}});
    const {page,tap,G,ovReady}=g;await page.waitForTimeout(400);
    await tap('#ov [data-a=play]');await page.waitForTimeout(300);await tap('#panel [data-a=shop]');
    await ovReady();
    const b=await page.locator('#ov [data-a=up][data-u=hire]').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    await page.touchscreen.tap(x,y);await page.waitForTimeout(90);await page.touchscreen.tap(x,y);await page.waitForTimeout(400);
    ok(await G('S.elves')===4,'double tap on "Hire an elf" buys one elf, not two',await G('S.elves'));
    await page.touchscreen.tap(x,y);await page.waitForTimeout(100);ok(await G('S.elves')===5,'a calm second tap still buys');
    await tap('#ov [data-a=close]');
    const f=await page.locator('#panel [data-a=fly]').boundingBox();
    await tap('#panel [data-a=fly]');const k=await page.locator('#ov [data-a=close]').boundingBox();await tap('#ov [data-a=close]');await page.waitForTimeout(300);
    const t0=Date.now();await page.touchscreen.tap(f.x+f.width/2,f.y+f.height/2);await page.touchscreen.tap(k.x+k.width/2,k.y+k.height/2);const gap=Date.now()-t0;await page.waitForTimeout(200);
    if(gap>280)console.log('note: double tap took '+gap+' ms here');
    ok((await page.locator('#ov h2').innerText())==='Go now?','a quick second tap does not press a button on the card that just opened');
    await tap('#ov [data-a=fly1]');await ovReady();
    const tf=await page.locator('#ov [data-a=fly2]').boundingBox();await page.touchscreen.tap(tf.x+tf.width/2,tf.y+tf.height/2);await page.touchscreen.tap(tf.x+tf.width/2,tf.y+tf.height/2);
    await page.waitForTimeout(600);ok(await G('view==="night"&&!!N&&!N.over'),'double tap on "Take off!" starts one night');
    // the last present is landing when the app is paused: the win counts
    await G('N.houses.forEach(h=>{h.done=true});N.delivered=N.houses.length;N.matched=N.p.gifts');await page.waitForFunction(()=>window.__G.N.winT>0);
    await G('pause()');await page.waitForTimeout(200);
    ok(await G('S.night===3&&S.stars[2]>=2&&!paused&&(ov.querySelector("h2")||{}).textContent==="Merry Christmas!"'),'pausing while the last present lands counts the win',await G('[S.night,S.stars[2],paused]'));
    await page.waitForTimeout(400);await tap('#ov [data-a=next]');await page.waitForTimeout(300);ok(await G('view==="workshop"&&S.play===3'),'"Play Christmas 3" opens one workshop');
    ok(g.errors.length===0,'double-tap run: no console errors',g.errors);await g.ctx.close();
  }
  { // Android back button
    const g=await open(br,'p390',srv.url+'/hook',{save:{night:12,cookies:500,elves:12,assign:{teddy:2,train:2,doll:2,robot:2,bike:2},up:{tools:0,speed:0,lantern:0},stars:{1:3,2:3,3:3,4:3,5:3,6:3,7:3,8:3,9:3,10:3,11:2},stock:{},phase:'workshop',wsT:5,mute:false,tipWs:true,tipNight:true,end:0}});
    const {page,tap,G}=g;await page.waitForTimeout(400);
    const back=()=>page.evaluate(()=>window.santaBack());const where=()=>G('view+"|"+(ov.hidden?"-":(ov.querySelector("h2")||{textContent:ovKind}).textContent)+"|"+paused');
    ok(await back()===false,'back on the title: nothing to close, the app may leave');
    await tap('#ov [data-a=map]');ok(await back()===true&&(await where())==='menu|menu|false','back closes the map');
    await tap('#ov [data-a=how]');ok(await back()===true&&(await where())==='menu|menu|false','back closes How to play');
    await tap('#ov [data-a=play]');await page.waitForTimeout(300);
    ok(await back()===true&&(await where())==='workshop|Paused|true','back in the workshop pauses');
    ok(await back()===true&&(await where())==='workshop|-|false','back on the pause card keeps playing');
    await tap('#panel [data-a=shop]');ok(await back()===true&&(await where())==='workshop|-|false','back closes the shop');
    await tap('#panel [data-a=fly]');ok(await back()===true&&(await where())==='workshop|-|false','back closes "Go now?" (keep building)');
    await G('S.stock={teddy:30,train:30,doll:30,robot:30,bike:30};goEve(false)');ok(await back()===true&&(await where())==='menu|menu|false','back on Christmas Eve goes to the title');
    await tap('#ov [data-a=play]');await tap('#ov [data-a=fly2]');await page.waitForTimeout(400);
    ok(await back()===true&&(await where())==='night|Paused|true','back in flight pauses (never quits)');
    await G('resume()');await G('N.t=N.limit');await page.waitForTimeout(400);ok(await back()===true&&(await where())==='menu|menu|false','back on "The sun is up!" goes to the title');
    await tap('#ov [data-a=play]');await tap('#ov [data-a=fly2]');await page.waitForTimeout(300);
    await G('S.stars[12]=0;N.houses.forEach(h=>{h.done=true});N.delivered=N.houses.length;N.matched=N.p.gifts');await page.waitForFunction(()=>(document.querySelector('#ov h2')||{}).textContent==='Merry Christmas!',null,{timeout:15000});
    ok(await back()===true&&(await where())==='menu|12 Christmases!|false','back on the Christmas 12 win card still shows the ending card',await where());
    await G('showEnding(2)');ok(await back()===true&&(await where())==='tree|-|false'&&!(await page.locator('#bar').isHidden()),'back on the all-stars card shows the tree');
    ok(await back()===true&&(await where())==='menu|menu|false','back on the tree goes to the title');
    ok(g.errors.length===0,'back-button run: no console errors',g.errors);await g.ctx.close();
  }
  { // the loop sleeps while paused or hidden; a long gap is clamped; caps and canvas sharpness
    const g=await open(br,'store',srv.url+'/hook-perf',{save:{night:12,cookies:500,elves:12,assign:{teddy:2},up:{tools:0,speed:0,lantern:0},stars:{1:3},stock:{teddy:30,train:30,doll:30,robot:30,bike:30},phase:'eve',wsT:62.4,mute:false,tipWs:true,tipNight:true}});
    const {page,tap,G}=g;await page.waitForTimeout(400);
    ok(await G('DPR')===2,'canvas drawn at 2x on a 3x phone',await G('DPR+" "+cv.width+"x"+cv.height'));
    await tap('#ov [data-a=play]');await tap('#ov [data-a=fly2]');await page.waitForTimeout(500);
    const frames=async ms=>{await page.evaluate(()=>window.__ft=[]);await page.waitForTimeout(ms);return page.evaluate(()=>window.__ft.length);};
    const run=await frames(1000);await tap('#bPause');await page.waitForTimeout(100);const pz=await frames(1500);
    ok(run>5&&pz===0,'no frames drawn while paused',[run,pz]);
    await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
    const hz=await frames(1500);await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));});
    ok(hz===0,'no frames drawn while hidden',hz);
    await tap('#ov [data-a=resume]');await page.waitForTimeout(300);ok((await frames(800))>5,'frames come back after Keep playing');
    const t0=await G('N.t');await G('last-=20000');await page.waitForTimeout(120);const t1=await G('N.t');ok(t1-t0<.3,'a 20 s gap between frames moves the night on by a moment only',[t0,t1]);
    await G('for(let i=0;i<60;i++)land({tx:N.s.x,ty:N.s.y,ck:2});party(500);0');await page.waitForTimeout(100);
    ok(await G('N.np.length<=240&&N.puffs.length<=60&&N.pops.length<=12&&confetti.length<=220'),'particles stay bounded',await G('[N.np.length,N.puffs.length,N.pops.length,confetti.length]'));
    ok(g.errors.length===0,'sleep run: no console errors',g.errors);await g.ctx.close();
  }
  { // fonts: system faces only; nothing clips in Roboto (Android) or a wide face
    const html=require('fs').readFileSync(require('path').join(__dirname,'../../www/index.html'),'utf8');
    ok(!/Nunito|SF Pro Rounded|@font-face|fonts\.googleapis|https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g,'')),'no named non-system font, no font download, no web address in the page');
    for(const face of ['Roboto','DejaVu Sans']){
      for(const size of ['p360','t768']){
        const g=await open(br,size,srv.url+'/hook');const {page,tap,G}=g;await page.addStyleTag({content:`*{font-family:"${face}"!important}`});await page.waitForTimeout(200);
        const clip=()=>page.evaluate(()=>{const out=[];const vis=e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0;};
          document.querySelectorAll('button,.chip,.stat,.nm,.hd span,.tot').forEach(e=>{if(vis(e)&&e.id!=='bShop'&&e.scrollWidth>e.clientWidth+1)out.push((e.dataset.a||e.className||e.id)+': '+e.textContent.slice(0,20));});
          document.querySelectorAll('#ov .card,#panel').forEach(e=>{if(vis(e)&&e.scrollHeight>e.clientHeight+1)out.push('scrolls '+(e.id||e.className));});return out;});
        let all=[];const step=async n=>{const c=await clip();if(c.length)all.push(n+': '+c.join(', '));};
        await step('menu');await G('S.night=7;S.play=7;S.tipWs=true;S.elves=14;S.cookies=1234;S.assign={teddy:3,train:3,doll:3,robot:3,bike:2};S.stock={teddy:12,train:10,doll:11,robot:10,bike:9};startWorkshop();S.wsT=61');await page.waitForTimeout(400);await step('workshop');
        await tap('#panel [data-a=shop]');await step('shop');await tap('#ov [data-a=close]');await G('goEve(true)');await step('eve');
        await G('startNight()');await page.waitForTimeout(300);await step('night');await G('N.houses.forEach(h=>{h.done=true});N.delivered=N.houses.length;N.matched=N.p.gifts-1');
        await page.waitForFunction(()=>(document.querySelector('#ov h2')||{}).textContent==='Merry Christmas!',null,{timeout:15000});await step('win');
        await G('showMap()');await step('map');
        ok(all.length===0,size+' in '+face+': nothing clipped on menu, workshop, shop, eve, night, win, map',all);
        if(size==='p360')await page.screenshot({path:OUT+'font-'+face.replace(' ','')+'-map.png'});
        await g.ctx.close();
      }
    }
  }
  await br.close();srv.close();
  console.log(fails?('\n'+fails+' CHECK(S) FAILED'):'\nALL CHECKS PASSED');
})().catch(e=>{console.error(e);process.exit(1);});
