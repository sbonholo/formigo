// usage: node playlong.js [size=p390] [speed=4]
// Long touch-only run: Christmas 1..12, then replays through the map until every star is won (or tries run out). Shows the ending cards.
const {serve,launch,open,OUT}=require('./harness.js');const A=require('./autopilot.js');
const size=process.argv[2]||'p390',speed=+(process.argv[3]||4);
(async()=>{
  const srv=await serve(),br=await launch();
  const g=await open(br,size,srv.url+'/hook',{init:'window.__speed='+speed});
  const {page,tap}=g;const t0=Date.now();const el=()=>Math.round((Date.now()-t0)/1000)+'s';
  await page.waitForTimeout(500);
  const after=async(r,label)=>{ // handle the result card; returns true when the game showed an ending
    console.log(size,label,r.win?'WIN':'LOSE','| card:',r.card,'| taps',r.taps,'buys',r.buys,'dashes',r.dashes,'|',el());
    if(!r.win){await tap('#ov [data-a=retry]');return;}
    await tap('#ov [data-a=next]');await page.waitForTimeout(700);
    const st=await A.state(page);
    if(st.ov&&(st.btns.includes('next2'))){const txt=await page.evaluate(()=>document.querySelector('#ov .card').innerText.replace(/\n+/g,' | '));console.log(size,'ENDING CARD:',txt,'view',st.view);
      await page.screenshot({path:OUT+'long-'+size+'-ending-'+(st.view)+'.png'});
      if(st.btns.includes('tree2')){await tap('#ov [data-a=tree2]');await page.waitForTimeout(1500);await page.screenshot({path:OUT+'long-'+size+'-endtree.png'});await tap('#bar [data-a=menu]');}
      else await tap('#ov [data-a=next2]');}
  };
  let safety=0;
  while(safety++<40){
    const st=await A.state(page);
    if(st.night>12)break;
    const r=await A.playOne(g);await after(r,'Christmas '+st.play);
  }
  // replay the ones without 3 stars
  for(let round=0;round<3;round++){
    const S=await page.evaluate(()=>window.__G.S.stars),night=await page.evaluate(()=>window.__G.S.night);const todo=[];for(let i=1;i<=Math.min(12,night);i++)if((S[i]||0)<3)todo.push(i); // only Christmases already open on the map
    console.log(size,'stars',JSON.stringify(S),'todo',todo.join(','),el());
    if(!todo.length)break;
    for(const n of todo){
      let st=await A.state(page);
      if(!(st.ov&&st.btns.includes('play'))){ // get to the menu
        if((st.view==='workshop'||st.view==='night')&&!st.ov){await tap('#bPause');await tap('#ov [data-a=menu]');}
        else if(st.ov&&st.btns.includes('menu'))await tap('#ov [data-a=menu]');
        await page.waitForTimeout(300);
      }
      await tap('#ov [data-a=map]');await tap(`#ov [data-a=go][data-n="${n}"]`);await page.waitForTimeout(300);
      let r,tries=0;do{r=await A.playOne(g);await after(r,'replay '+n);}while(!r.win&&++tries<3); // a lost flight is tried again
    }
  }
  const S=await page.evaluate(()=>JSON.parse(localStorage.getItem('pedro-santas-big-night-v1')));
  console.log(size,'save',JSON.stringify(S));
  console.log(size,'errors',JSON.stringify(g.errors),el());
  await g.ctx.close();await br.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1);});
