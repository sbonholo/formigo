// node tools/fly.mjs www www chompwing-1 atlas.js,gfx.js,data.js,audio.js,game.js <flights> <skill 0..1>
import {load,fly} from './sim.mjs';
const [,,dir,atlas,key,files,runs,skill,from,save]=process.argv;
const R={};let bt={},pile=[],ov=0,tt=0;const out=[];
for(let i=0;i<+runs;i++){const {ctx}=load(dir,files.split(','),{key,val:JSON.parse(save||'{"runs":5,"tut":1}')},atlas);await new Promise(r=>setTimeout(r,2));const o=await fly((ctx.CHOMP||ctx.HF),+skill,+from||0);out.push(o);pile.push(o.pile);ov+=o.overlapT;tt+=o.t;for(const k in o.bossT)(bt[k]=bt[k]||[]).push(o.bossT[k])}
const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
console.log('skill',skill,'from',from||0,'end kingdom',out.map(o=>o.r+(o.phase==='boss'?'B':'')).sort().join(' '),'| med time',med(out.map(o=>o.t)),'lv',med(out.map(o=>o.lv)),'coins',med(out.map(o=>o.coins)),'pile',med(pile),'overlap%',(ov/tt*100).toFixed(1),'maxF',Math.max(...out.map(o=>o.maxF)),'bossT',Object.entries(bt).map(([k,v])=>k+':'+med(v)).join(' '),out.flatMap(o=>o.log.filter(l=>/STUCK/.test(l))).join());
