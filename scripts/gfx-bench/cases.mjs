// One entry per game and scene. `run` plays a little, then times pictures; it runs inside the page.
const zg = (q, track, sec) => ({ name: `zgr-${q}-${track}`, path: `zero-gravity-racing/www/?q=${q}&autopilot`, ready: 'window.__zg', run: `(async()=>{const z=__zg;window.requestAnimationFrame=()=>0;const t0=performance.now();z.loadTrack('${track}',true);const load=performance.now()-t0;z.save.settings.track='${track}';z.startRace('race');z.step(${sec},1/30);z.perf.scale=1;
  const cv=document.getElementById('view'),gl=cv.getContext('webgl2'),px=new Uint8Array(4),e=gl.getExtension('WEBGL_debug_renderer_info'),fin=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  const d=[];for(let i=0;i<70;i++){const k=performance.now();z.step(1/60);z.render();fin();d.push(performance.now()-k);if(i%10==0)await new Promise(r=>setTimeout(r,0))}d.splice(0,10);d.sort((a,b)=>a-b);const s=z.stats();
  return{ms:+d[30].toFixed(2),p90:+d[54].toFixed(2),load:Math.round(load),calls:s.calls,tris:s.triangles,size:cv.width+'x'+cv.height,gpu:gl.getParameter(e.UNMASKED_RENDERER_WEBGL)}})()` });
export const cases = [zg('low', 'highway', 12), zg('low', 'ring', 9), zg('medium', 'highway', 12), zg('medium', 'ring', 9), zg('medium', 'ring', 30), zg('medium', 'nebula', 20), zg('high', 'highway', 12), zg('high', 'ring', 9)];
// Games without a hook: open them with a fixed quality step, press Play like a person, and time whole pictures while the frame rate is unlimited.
const free = (name, path, { ls = {}, press, w = 390, h = 844, secs = 5, settle = 2500 }) => ({ name, path, w, h, ls, press, settle, ready: 'document.readyState==="complete"', run: `(async()=>{const d=[];let l=performance.now();const t0=l;await new Promise(r=>{const f=()=>{const n=performance.now();d.push(n-l);l=n;n-t0>${secs * 1000}?r():requestAnimationFrame(f)};requestAnimationFrame(f)});d.splice(0,20);d.sort((a,b)=>a-b);
  const c=document.createElement('canvas').getContext('webgl2'),e=c.getExtension('WEBGL_debug_renderer_info');return{ms:+d[d.length>>1].toFixed(2),p90:+d[Math.floor(d.length*.9)].toFixed(2),n:d.length,gpu:c.getParameter(e.UNMASKED_RENDERER_WEBGL),level:JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>/gfx/.test(k))))}})()` });
const tt = { 'tt-auto-gfx-v1': '1', 'pedro-tree-topper-v1': JSON.stringify({ wins: 1, maxWon: 24, won1: true, diff: 'normal', cp: 12, got: [0, 1, 2], time: 60 }) }, cc = { 'catch-the-charm-v1': JSON.stringify({ level: 3, best: 30, coins: 500, v: 3 }) };
const sr = { 'sr.save': JSON.stringify({ v: 2, seq: 9, total: 412, life: 900, up: {}, best: 74.5, runs: 5, seen: { tipMoveTouch: 1, tipJump: 1, tipBank: 1 } }) }, sn = { 'pedro-santas-big-night-v1': JSON.stringify({ night: 6, cookies: 40, elves: 4, wsT: 0, phase: 'workshop', assign: {}, stock: {}, up: {}, stars: { 1: 3 }, seen: {}, tipWs: true, tipNight: true }) };
const sky = { 'pedro-sky-archer-v1-active': '1', 'pedro-sky-archer-v1-slot1': JSON.stringify({ level: 8, best: 8, coins: 420, up: { dmg: 2, rate: 1 }, bows: [0, 1], bow: 1, seen: { start: 1, tut: 1 } }) };
if (process.env.SET === 'others') {
  cases.length = 0;
  for (const l of [2, 3]) cases.push(free('tree-topper-step' + l, 'tree-topper/www/', { ls: { ...tt, 'tt-gfx-level': l }, press: ['#continue', '#play'], settle: 5000 }), free('catch-the-charm-step' + l, 'catch-the-charm/www/', { ls: { ...cc, 'cc-gfx-level': l }, press: ['#playbtn'], settle: 4000 }));
  for (const q of ['medium', 'full']) cases.push(free('santa-title-' + q, 'santas-big-night/www/?gfx2d=' + q, { ls: sn }), free('stud-rush-' + q, 'stud-rush/www/?gfx2d=' + q, { ls: sr, press: ['#bPlay'], settle: 1500, secs: 3 }), free('sky-archer-' + q, 'sky-archer/www/?gfx2d=' + q, { ls: sky, press: ['#playB'], w: 844, h: 390 }));
}
// Formigo: puts a grown colony on screen through the page's own globals, then times whole pictures.
if (process.env.SET === 'formigo') {
  cases.length = 0;
  const NEST = {n:'Test',sp:'leafcutter',d:6,a:140,f:400,q:1,w:90,s:14,
 N:[[1112,362,8,8,'entrance'],[1100,440,46,20,'queen'],[980,500,50,22,'nursery'],[1230,520,52,22,'food'],[1090,600,56,24,'home'],[920,660,48,20,'barracks'],[1260,690,54,22,'food'],[1100,780,60,24,'nursery'],[960,860,50,20,'home'],[1240,880,50,22,'home']],
 E:[[0,1],[1,2],[1,3],[1,4],[4,5],[4,6],[4,7],[7,8],[7,9]]};
  const scenes = { day: "S.t=DAY*5.5;", night: "S.t=DAY*5;", rain: "S.t=DAY*5.45;S.rain=40;", under: "S.t=DAY*5.5;" };
  for (const q of ['medium', 'full']) for (const n in scenes) { const c = free(`formigo-${n}-${q}`, `www/?gfx2d=${q}`, { ls: { 'formigo-tutorial': '1' }, settle: 500, secs: 4 });
    const setup = `party=()=>{};ach=()=>{};tipsTick=()=>{};startVisit(${JSON.stringify(NEST)});S.visit=null;S.nextPred=1e9;S.nextVisitor=1e9;${scenes[n]}camFree=true;cam.tz=null;cam.z=${n === 'under' ? 1.5 : 1}*baseZ();centerOn(1100,${n === 'under' ? 620 : 250},true);`;
    cases.push({ ...c, run: `(async()=>{${setup}await new Promise(r=>setTimeout(r,2500));return ${c.run}})()` }); }
}
