// Zero Gravity Racing only: Pedro's page version (before) and the joined one (after).
const zg = (q, track, secs) => ({ name: `zgr-${q}-${track}`, path: `zero-gravity-racing/www/?q=${q}&autopilot`, ls: { 'zgr.tutorial': '1' }, ready: 'window.__zg', run: `(async()=>{
 const z=__zg;window.requestAnimationFrame=()=>0;const gl=document.getElementById('view').getContext('webgl2'),px=new Uint8Array(4),sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 const t0=performance.now();z.loadTrack('${track}',true);const load=performance.now()-t0;z.save.settings.track='${track}';z.startRace('race');const ms=[],cpu=[];let at=0;
 for(const s of ${JSON.stringify(secs)}){z.step(s-at,1/60);at=s;for(let i=0;i<8;i++){z.step(1/61,1/60);z.render()}sync();const a=performance.now();let c=0;for(let i=0;i<40;i++){const u=performance.now();z.step(1/61,1/60);c+=performance.now()-u;z.render()}sync();ms.push(+((performance.now()-a)/40).toFixed(1));cpu.push(+(c/40).toFixed(2))}
 const d=gl.getExtension('WEBGL_debug_renderer_info');return{load:Math.round(load),ms,cpu,worst:Math.max(...ms),size:gl.drawingBufferWidth+'x'+gl.drawingBufferHeight,gpu:d&&gl.getParameter(d.UNMASKED_RENDERER_WEBGL)}})()` });
export const cases = [];
for (const q of ['medium', 'low', 'high']) for (const t of ['highway', 'nebula', 'blackhole', 'ring', 'storm']) if (q === 'medium' || t === 'ring' || t === 'nebula') cases.push(zg(q, t, [6, 18, 32, 48]));
