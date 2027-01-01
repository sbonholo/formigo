// Can every pearl, friend and mission be reached? A robot goes after each one. node test/pearls.mjs 1-1,1-2
import {STAGES,makeStage} from '../www/src/stages.js';import {newRun,step,plan,respawn} from '../www/src/sim.js';
const ids=process.argv[2].split(','),N=+(process.argv[3]||5);
for(const d of STAGES){if(!ids.includes(d.id))continue;const P={},F={};let mis=0,best=0,T=0;const S0=makeStage(d.i),np=S0.items.filter(i=>i.k==='pearl').length,nf=S0.items.filter(i=>i.k==='friend').length;
 for(let k=0;k<N;k++){const S=makeStage(d.i);S.seed=9+k*31;const r=newRun(S,{tail:k%3,splash:k%3,kick:k%3,magnet:1,heart:0});r.pw=200;const A=process.env.AIM,tg=S.items.map((i,n)=>[i,n]).filter(([i])=>A?i.k==='pearl'&&i.n==A:i.k==='pearl'||i.k==='friend');
  r.aim=(q,r)=>{let v=0;for(const[i,n]of tg)if(!q.dead[n]&&i.x>r.x-5&&i.x-r.x<170){const d=Math.hypot(i.x-q.x,i.y-q.y);v-=Math.min(90,d)*.5+Math.abs(i.y-q.y)*.35;break}return v};
  let hold=false,th=0;const t0=Date.now();while(!r.win&&r.t<120&&Date.now()-t0<12000){if(r.over)respawn(S,r);if(--th<=0){hold=Math.random()<.05*k?Math.random()<.5:plan(S,r,1.5);th=6}step(S,r,hold,1/60,(e,o)=>{if(e==='pearl')P[o.n]=(P[o.n]||0)+1;if(e==='friend')F[o.i.x|0]=(F[o.i.x|0]||0)+1})}
  T=r.t;mis+=d.m.f(r)?1:0}
 const miss=[];for(let i=0;i<np;i++)if(!P[i])miss.push('pearl'+i+'@'+S0.items.find(q=>q.k==='pearl'&&q.n===i).x.toFixed(0)+','+S0.items.find(q=>q.k==='pearl'&&q.n===i).y.toFixed(0));for(const f of S0.items.filter(i=>i.k==='friend'))if(!F[f.x|0])miss.push('friend@'+f.x.toFixed(0)+','+f.y.toFixed(0));
 console.log(d.id,'pearls',np,JSON.stringify(P),'friends',nf,JSON.stringify(F),'mission',mis+'/'+N,miss.length?'NEVER '+miss.join(' '):'all reachable')}
