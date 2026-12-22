// Playtest harness for Santa's Big Night.
// Serves www/index.html on a local port. The /hook URL injects a test-only read/eval hook and a speed switch
// into the served copy; the shipped file has neither. All play goes through real touch events.
// Needs Playwright (a global install is fine): never part of the app build.
const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const SRC=process.env.SRC||path.join(__dirname,'../../www/index.html');
const OUT=(process.env.OUT||path.join(os.tmpdir(),'santa-playtest'))+path.sep;fs.mkdirSync(OUT,{recursive:true});
const HOOK=`
window.__G={get S(){return S},set S(v){S=v},get N(){return N},get P(){return P},get W(){return W},get H(){return H},get U(){return U},get paused(){return paused},get view(){return view},
  get T(){return T},get AC(){return AC},get DPR(){return DPR},get SA(){return SA}, ev:(s)=>eval(s)};
`;
function serve(){
  return new Promise(res=>{
    const srv=http.createServer((req,rs)=>{
      if(req.url==='/share-kit.js'){rs.writeHead(200,{'content-type':'text/javascript; charset=utf-8'});rs.end(fs.readFileSync(path.join(path.dirname(SRC),'share-kit.js')));return;}
      let html=fs.readFileSync(SRC,'utf8');
      if(req.url.startsWith('/hook')){
        const i=html.lastIndexOf('}\n</script>');
        html=html.slice(0,i)+HOOK+html.slice(i);
        const a='    if(!paused){\n      T+=dt;';
        if(!html.includes(a))throw new Error('speed anchor missing');
        html=html.replace(a,'    for(let __i=0;__i<(window.__speed||1);__i++)if(!paused){\n      T+=dt;');
        if(req.url.includes('perf'))html=html.replace('function frame(now){','function frame(now){const __a=performance.now();try{return __frame(now)}finally{if(window.__flush)cx.getImageData(0,0,1,1);(window.__ft=window.__ft||[]).push(performance.now()-__a)}}\nfunction __frame(now){');
        if(req.url.includes('sharp'))html=html.replace('function quality(raw){','function quality(raw){return;');
      }
      rs.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});rs.end(html);
    });
    srv.listen(0,'127.0.0.1',()=>res({url:'http://127.0.0.1:'+srv.address().port,close:()=>srv.close()}));
  });
}
const SIZES={p390:{width:390,height:844,dsf:2},p360:{width:360,height:740,dsf:2},t768:{width:768,height:1024,dsf:2},t1024:{width:1024,height:1366,dsf:1},store:{width:430,height:932,dsf:3},p320:{width:320,height:568,dsf:2}};
async function launch(extra){return chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:(process.env.CHROMIUM?['--no-sandbox','--disable-gpu','--headless=shell']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']).concat(extra||[])});}
async function open(browser,size,url,opts){
  opts=opts||{};const z=SIZES[size];
  const ctx=await browser.newContext({viewport:{width:z.width,height:z.height},deviceScaleFactor:z.dsf,isMobile:true,hasTouch:true});
  if(opts.init)await ctx.addInitScript(opts.init);
  if(opts.save)await ctx.addInitScript(s=>{try{if(!sessionStorage.getItem('__seeded')){localStorage.setItem('pedro-santas-big-night-v1',s);sessionStorage.setItem('__seeded','1');}}catch(e){}},typeof opts.save==='string'?opts.save:JSON.stringify(opts.save));
  const page=await ctx.newPage();
  const errors=[];
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.type()+': '+m.text());});
  page.on('pageerror',e=>errors.push('pageerror: '+e.message));
  await page.goto(url);
  if(opts.safe)await page.addStyleTag({content:':root{--safe-area-inset-top:'+opts.safe[0]+'px;--safe-area-inset-right:'+opts.safe[1]+'px;--safe-area-inset-bottom:'+opts.safe[2]+'px;--safe-area-inset-left:'+opts.safe[3]+'px}'});
  const cdp=await ctx.newCDPSession(page);
  const touch={
    start:(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]}),
    move:(x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id:1}]}),
    end:()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}),
  };
  // tap = a real touch at the centre of the element (fails if it is not visible on screen)
  // a card ignores taps for its first 300 ms (double-tap guard); the hook copy lets us wait exactly that long
  const ovReady=async()=>{try{await page.waitForFunction(()=>!window.__G||window.__G.ev('performance.now()-ovAt')>320,null,{timeout:2000});}catch(e){await page.waitForTimeout(320);}};
  const tap=async(sel)=>{const el=page.locator(sel).first();await el.waitFor({state:'visible',timeout:8000});if(/^#ov\b/.test(sel))await ovReady();const b=await el.boundingBox();if(!b)throw new Error('no box '+sel);
    if(b.y<0||b.y+b.height>z.height+.5||b.x<0||b.x+b.width>z.width+.5)throw new Error('off screen: '+sel+' '+JSON.stringify(b));
    await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);};
  const G=(expr)=>page.evaluate(e=>window.__G.ev(e),expr);
  return {ctx,page,errors,touch,tap,cdp,size:z,G,ovReady};
}
module.exports={serve,launch,open,SIZES,OUT};
