// Pictures of all eight places on two graphics levels, and how heavy each one is, beside the version it grew from.
import {serve,open,launch,skip,draw,shot,load,www,ok,done} from './lib.mjs';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const b=await launch(),url=await serve(www);
async function tour(tier,name,places){const p=await open(b,url,{tier,ls:{'lickety-swing.tutorial':'1'}});await draw(p,2);if(places.includes(0))await shot(p,name+'-title');
 await p.touchscreen.tap(195,420);await p.evaluate(()=>{window.__bot=true});
 for(const z of places){await p.evaluate(z=>{const s=__lick.s;s.hp=3;__lick.warp(z*250+20);__lick.zone(z);s.extra=z*2},z);await skip(p,8,.05);for(let k=0;k<14;k++){await p.evaluate(()=>{__lick.s.hp=3;__lick.s.y=Math.max(__lick.s.y,4)});await skip(p,12)}
  const l=await load(p);await draw(p,3);await shot(p,`${name}-${z}a`);const st=await p.evaluate(()=>({d:Math.round(__lick.s.dist),st:__lick.state,v:__lick.W.visitors.i}));console.log(name,'place',z,JSON.stringify({...l,...st}));
  if(tier===0){for(let k=0;k<12;k++){await p.evaluate(()=>{__lick.s.hp=3;__lick.s.y=Math.max(__lick.s.y,4)});await skip(p,12)}await draw(p,2);await shot(p,`${name}-${z}b`)}}
 await p.context().close()}
async function before(){try{const t=await(await fetch('https://raw.githubusercontent.com/sbonholo/pedro-sandbox/main/lickety-swing/index.html')).text(),d=fs.mkdtempSync(path.join(os.tmpdir(),'old-'));fs.writeFileSync(path.join(d,'index.html'),t);const u=await serve(d);for(const tier of[0,2]){const p=await open(b,u,{tier});await p.touchscreen.tap(195,420);await p.evaluate(()=>{window.__bot=true});await skip(p,90);console.log('BEFORE level',tier,JSON.stringify(await load(p)));await p.context().close()}}catch(e){console.log('no comparison:',e.message)}}
const part=process.env.PART;if(part)await tour(...JSON.parse(part));else await Promise.all([tour(0,'high',[0,1,2,3]),tour(0,'high',[4,5,6,7]),tour(3,'light',[0,2,4,6]),tour(3,'light',[1,3,5,7])]);if(process.env.BEFORE)await before();
ok(true,'tour finished');await b.close();done();
