// Robots play the stages from start to end. node test/play.mjs [stage ids] [runs] [clumsy]
import {STAGES,makeStage} from '../www/src/stages.js';import {newRun,step,plan,respawn} from '../www/src/sim.js';
const ids=(process.argv[2]||'all').split(','),runs=+(process.argv[3]||1),clumsy=+(process.argv[4]||0),lvl=+(process.argv[5]||0);
for(const d of STAGES){if(ids[0]!=='all'&&!ids.includes(d.id))continue;const out=[];
 for(let k=0;k<runs;k++){const S=makeStage(d.i);S.seed=5+k*77;const r=newRun(S,{tail:lvl,splash:lvl,kick:lvl,magnet:Math.min(lvl,5),heart:0}),c={},why={},where=[];let hold=false,n=0,think=0,sea=0,T0=Date.now();
  const ev=(e,o)=>{c[e]=(c[e]||0)+1;if(e==='hurt'){why[o.why]=(why[o.why]||0)+1;where.push(o.why+'@'+(r.x|0))}};
  while(!r.win&&r.t<240&&Date.now()-T0<40000){if(r.over)respawn(S,r);if(--think<=0){if(clumsy&&Math.random()<clumsy)hold=Math.random()<.5;else hold=plan(S,r,d.boss?1.9:1.4);think=clumsy?12+Math.random()*10|0:7}step(S,r,hold,1/60,ev);if(!isFinite(r.x+r.y+r.s))throw Error('NaN '+d.id)}
  out.push({ok:r.win,t:+r.t.toFixed(1),x:r.x|0,st:r.stars,p:r.pearls,f:r.friends,hits:r.m.hits,downs:r.downs,mis:d.m.f(r),m:JSON.stringify(r.m).replace(/"/g,''),why:where.slice(0,8).join(' ')})}
 for(const o of out)console.log(d.id,d.n,o.ok?'WIN':'FAIL',o.t+'s','x'+o.x,'stars',o.st,'pearls',o.p,'fr',o.f,'hits',o.hits,'downs',o.downs,'mission',o.mis,o.why,process.env.V?o.m:'')}
