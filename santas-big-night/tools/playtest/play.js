// Touch-only playthrough of Christmas 1..N at one size.
// usage: node play.js [p390|p360|t768|t1024] [upto=3] [speed=3]
const {serve,launch,open,OUT}=require('./harness.js');const A=require('./autopilot.js');
const size=process.argv[2]||'p390',upto=+(process.argv[3]||3),speed=+(process.argv[4]||3);
(async()=>{
  const srv=await serve(),br=await launch();
  const g=await open(br,size,srv.url+'/hook',{init:'window.__speed='+speed});
  const {page,tap}=g;const t0=Date.now();
  await page.waitForTimeout(500);
  for(let c=1;c<=upto;c++){
    let tries=0,r;
    do{r=await A.playOne(g);tries++;console.log(size,'Christmas',c,'try',tries,r.win?'WIN':'LOSE','| eve:',r.eve,'| card:',r.card,'| taps',r.taps,'buys',r.buys,'dashes',r.dashes,'| t',Math.round((Date.now()-t0)/1000)+'s');
      await page.screenshot({path:OUT+'play-'+size+'-c'+c+'-'+tries+'.png'});
      if(!r.win)await tap('#ov [data-a=retry]');
    }while(!r.win&&tries<4);
    if(!r.win)throw new Error('could not win Christmas '+c);
    if(c<upto)await tap('#ov [data-a=next]');
  }
  const S=await page.evaluate(()=>JSON.parse(localStorage.getItem('pedro-santas-big-night-v1')));
  console.log(size,'save',JSON.stringify(S));
  console.log(size,'errors',JSON.stringify(g.errors));
  await g.ctx.close();await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
