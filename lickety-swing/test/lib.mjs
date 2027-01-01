// Shared by the tests. They run on GitHub through "Tutorial test" (test = lickety-swing/test/<file>, branch = the branch to check).
import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const req=createRequire(path.resolve(process.argv[1]));export const {chromium}=req('playwright');
export const [repo,,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const MT={'.html':'text/html','.js':'text/javascript','.woff2':'font/woff2','.txt':'text/plain'};
export async function serve(root){const s=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(new URL(q.url,'http://x').pathname));if(f.endsWith('/'))f+='index.html';if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);await new Promise(r=>s.once('listening',r));return`http://127.0.0.1:${s.address().port}/`}
export const www=path.join(repo,'lickety-swing/www');
let fails=0;export const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++;return c};
export const done=()=>{console.log(fails?`RESULT ${fails} problem(s)`:'RESULT all good');process.exit(fails?1:0)};
export const launch=()=>chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
// time only moves when the test says so. tier: graphics level (0 High .. 3 Light), undefined = automatic
export async function open(b,url,{vp=[390,844],dpr=1,tier,ls={},live=false,touch=true,seed=4242}={}){
 const c=await b.newContext({viewport:{width:vp[0],height:vp[1]},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch});const p=await c.newPage();p.setDefaultTimeout(120000);
 const seen=new Set();p.on('pageerror',e=>ok(false,'page error '+e.message.slice(0,300)));p.on('console',m=>{const t=m.text();if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|favicon/i.test(t)&&!seen.has(t.slice(0,80))&&seen.size<6){seen.add(t.slice(0,80));console.log('  ['+m.type()+']',t.split('\n').filter(l=>/ERROR|^>|THREE/.test(l)).slice(0,8).join(' | ').slice(0,900)||t.slice(0,300));if(/THREE.*(Error|ERROR)|Shader Error/.test(t))ok(false,'shader error')}});
 await p.addInitScript(({tier,ls,live,seed})=>{if(tier!==undefined)window.__q=tier;if(!live)window.requestAnimationFrame=()=>0;let a=seed;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};Date.now=()=>1767000000000;for(const k in ls)localStorage.setItem(k,typeof ls[k]==='string'?ls[k]:JSON.stringify(ls[k]))},{tier,ls,live,seed});
 await p.goto(url);await p.waitForFunction(()=>window.__lick,null,{polling:200});return p}
// move the game on without drawing (fast), then draw
export const skip=(p,n,dt=1/60)=>p.evaluate(([n,dt])=>{const G=__lick.G,r=G.render;G.render=()=>{};for(let i=0;i<n;i++)__lick.tick(dt);G.render=r},[n,dt]);
export const draw=(p,n=2,dt=1/60)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)__lick.tick(dt)},[n,dt]);
export const shot=(p,n,o={})=>p.screenshot({path:path.join(out,n+'.jpg'),type:'jpeg',quality:o.q||55,timeout:120000});
// corners, triangles and draw calls of one frame, all passes together
export const load=p=>p.evaluate(()=>{const i=__lick.R.info;i.autoReset=false;const o=[];for(let k=0;k<2;k++){i.reset();__lick.tick(1/60);o.push([i.render.triangles,i.render.calls])}return{tri:Math.max(o[0][0],o[1][0]),calls:Math.max(o[0][1],o[1][1])}});
