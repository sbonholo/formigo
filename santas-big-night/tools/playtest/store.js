// usage: node store.js [out-folder/] [only 1..6]
// Store screenshots: 430x932 at 3x = 1290x2796. No debug overlays: the hook only sets up the moment, the pixels are the game's own.
const {serve,launch,open,OUT:TMP}=require('./harness.js');
const OUT=process.argv[2]||TMP;const only=process.argv[3];
(async()=>{
  const srv=await serve(),br=await launch();
  const mk=async(save)=>{const g=await open(br,'store',srv.url+'/hook?sharp',{save});await g.page.waitForTimeout(300);await g.G('QCAP=3;resize()');await g.page.waitForTimeout(300);return g;};
  const snap=async(g,name)=>{const p=OUT+name+'.png';await g.page.screenshot({path:p});const dpr=await g.G('DPR');console.log('saved',p,'canvas dpr',dpr,'errors',JSON.stringify(g.errors));};
  const base={night:4,cookies:86,elves:9,assign:{teddy:3,train:2,doll:2,robot:2},up:{tools:1,speed:1,lantern:0},stars:{1:3,2:3,3:3},stock:{},phase:'workshop',wsT:0,mute:true,tipWs:true,tipNight:true,play:4,orn:9,seen:{snowman:1,aurora:1},end:0};
  if(!only||only==='1'){ // 1 title
    const g=await mk(null);await g.G('S.mute=true;T=5.72');await g.page.waitForTimeout(350);await snap(g,'1-title');await g.ctx.close();
  }
  if(!only||only==='2'){ // 2 workshop, busy: the last toy train is about to be finished
    const g=await mk(Object.assign({},base,{night:2,play:2,stars:{1:3},orn:3,elves:9,assign:{teddy:3,train:3,doll:3},cookies:47,stock:{teddy:3,train:4,doll:2},wsT:31,seen:{}}));
    await g.tap('#ov [data-a=play]');await g.page.waitForTimeout(700);
    await g.G("prog={teddy:.6,train:.975,doll:.35}");
    for(let i=0;i<300;i++){if(await g.G('wpops.some(p=>p.txt==="All done!"&&p.t>.3)'))break;await g.page.waitForTimeout(12);}
    await snap(g,'2-workshop');await g.ctx.close();
  }
  if(!only||only==='3'){ // 3 Christmas map
    const g=await mk(Object.assign({},base,{night:8,play:8,stars:{1:3,2:3,3:3,4:2,5:3,6:2,7:1},orn:17,cookies:412,elves:14}));
    await g.G('T=11.35');await g.tap('#ov [data-a=map]');await g.page.waitForTimeout(1500);await snap(g,'3-map');await g.ctx.close();
  }
  if(!only||only==='4'){ // 4 night flight: a present goes down the chimney, northern lights below
    const g=await mk(Object.assign({},base,{night:5,play:5,stars:{1:3,2:3,3:3,4:3},orn:12,phase:'eve',wsT:62.4,elves:12,stock:{teddy:9,train:3,doll:9,robot:3,bike:3},seen:{snowman:1,aurora:1,twins:1}}));
    await g.tap('#ov [data-a=play]');await g.tap('#ov [data-a=fly2]');await g.page.waitForTimeout(500);
    const pick=await g.G(`(function(){const a=N.aur[0];let best=0,bs=-99;N.houses.forEach((h,i)=>{if(h.twin)return;const da=a.p-h.cy;let s=(da>120&&da<260?6:0);N.snowmen.forEach(m=>{const dx=Math.abs(m.x-h.cx),dy=m.y-h.cy;if(dx>90&&dx<280&&dy>-560&&dy<560)s+=3;});
        if(h.cx<430||h.cx>N.ww-430)s-=3;if(h.cy<720)s-=3;if(s>bs){bs=s;best=i;}});
      const h=N.houses[best];let k=0;N.houses.forEach((q,i)=>{if(i===best)return;const d=Math.hypot(q.x-h.x,q.y-h.y);if(d<900&&d>250&&(k++%3===0)&&(S.stock[q.wish]||0)>1&&!q.twin){S.stock[q.wish]--;q.done=true;q.light=false;N.delivered++;N.matched++;}else{q.light=false;q.lt=20+i;}});
      N.clouds.forEach(c=>{if(Math.hypot(c.x-h.cx,c.y-h.cy)<520)c.y-=1100;c.vx=c.vy=0;});
      h.light=false;h.lt=99;N.t=11;N.tip=0;N.s.x=h.cx-170;N.s.y=h.cy+60;N.s.vx=240;N.s.vy=-90;N.s.ang=-.35;N.cam.x=h.cx;N.cam.y=h.cy+40;return best;})()`);
    await g.touch.start(150,690);await g.touch.move(198,672);
    for(let i=0;i<500;i++){const o=JSON.parse(await g.G('JSON.stringify({r:N.rings.length?N.rings[0].t:-1,dist:Math.hypot(N.houses['+pick+'].cx-N.s.x,N.houses['+pick+'].cy-N.s.y)})'));
      if(o.dist<70)await g.touch.move(156,688);if(o.r>.16)break;await g.page.waitForTimeout(10);}
    await snap(g,'4-night');await g.touch.end();await g.ctx.close();
  }
  if(!only||only==='5'){ // 5 win card
    const g=await mk(Object.assign({},base,{night:3,play:3,stars:{1:3,2:3},orn:6,phase:'eve',wsT:62.4,stock:{teddy:8,train:1,doll:2,robot:7}}));
    await g.tap('#ov [data-a=play]');await g.tap('#ov [data-a=fly2]');await g.page.waitForTimeout(400);
    await g.G("N.houses.forEach(h=>{if(!h.done){S.stock[h.wish]--;h.done=true;h.light=false;N.delivered++;N.matched++;N.ck+=4;S.cookies+=4;}});N.t=N.limit*.62;N.s.x=N.ww*.5;N.s.y=N.wh*.42;N.cam.x=N.s.x;N.cam.y=N.s.y+140;");
    await g.page.waitForTimeout(3900);await snap(g,'5-win');await g.ctx.close();
  }
  if(!only||only==='6'){ // 6 the tree
    const st={};for(let i=1;i<=10;i++)st[i]=3;
    const g=await mk(Object.assign({},base,{night:11,play:11,stars:st,orn:30,cookies:520,elves:18}));
    await g.G('T=20.2');await g.tap('#ov [data-a=tree]');await g.page.waitForTimeout(900);
    // a real tap on an ornament so it swings and sparkles
    const p=JSON.parse(await g.G('JSON.stringify(slotPos(treeGeom(),7))'));await g.page.touchscreen.tap(p.x,p.y);await g.page.waitForTimeout(230);
    await snap(g,'6-tree');await g.ctx.close();
  }
  await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
