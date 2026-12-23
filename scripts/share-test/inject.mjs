// Test build only (CI workspace, never committed): adds a script to the page that taps the real share
// button on the first launch and shares a picture on the second, and logs what the phone answered.
//   node inject.mjs <www/index.html> <css selector of the share button> [js to run first]
import fs from 'node:fs';
const [file, sel, pre = ''] = process.argv.slice(2);
let s = fs.readFileSync(file, 'utf8');
/* selector TUTORIAL (or TUTORIAL:<css>): start the game with [js] and wait for the first-play tutorial instead of sharing */
const tut = /^TUTORIAL(?::(.+))?$/.exec(sel);
const code = tut ? `<script>(function(){
var log=function(m){console.log('SHARETEST '+m)};window.addEventListener('error',function(e){log('PAGEERROR '+(e.message||''))});
var a=Date.now(),on=0,step=-1;setInterval(function(){try{
 if(!on&&Date.now()-a>4000){log('LAUNCH native '+!!(window.Capacitor&&Capacitor.isNativePlatform()));${pre};on=1}
 var css=${JSON.stringify(tut[1] || '')},n=0;if(css){var e=document.querySelector(css);n=e&&e.getBoundingClientRect().width>0?1:0}else if(window.TutorialKit){var v=document.querySelector('#tutorial-kit');v=v&&v.shadowRoot.querySelector('.v');n=v&&getComputedStyle(v).visibility==='visible'?TutorialKit.step():0}
 if(n&&n!==step){step=n;log('TUTORIAL step '+n+' on screen')}}catch(e){log('PRE '+e.message)}},700)})()</script>` : `<script>(function(){
var log=function(m){console.log('SHARETEST '+m)},n=0;try{n=+(localStorage.getItem('__st')||0);localStorage.setItem('__st',n+1)}catch(e){}
var wait=function(f,t,d){var a=Date.now(),i=setInterval(function(){var v=null;try{v=f()}catch(e){}if(v){clearInterval(i);d(v)}else if(Date.now()-a>t){clearInterval(i);log('TIMEOUT')}},300)};
window.addEventListener('error',function(e){log('PAGEERROR '+(e.message||''))});
wait(function(){return window.ShareKit&&window.Capacitor},40000,function(){log('LAUNCH '+n+' native '+window.Capacitor.isNativePlatform());
 var real=ShareKit.share;ShareKit.share=function(o){log('OPEN '+(o.image?'picture':'link'));return real(o).then(function(r){log('RESULT '+r);return r})};
 ${pre ? `try{${pre}}catch(e){log('PRE '+e.message)}` : ''}
 if(n%2===0)wait(function(){var b=document.querySelector(${JSON.stringify(sel)});if(!b)return null;var r=b.getBoundingClientRect(),el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>0&&el&&(b===el||b.contains(el))?b:null},40000,function(b){setTimeout(function(){log('TAP '+b.textContent.trim().slice(0,40));b.click()},1500)});
 else setTimeout(function(){ShareKit.share({text:'Picture test',image:ShareKit.card({title:document.title.slice(0,24),big:'1,234',line:'Picture sharing test'}),name:'share-test'})},6000);
})})()</script>`;
const more = file.replace(/index\.html$/, 'game3d/index.html'); /* Loyal & Loaded: the menu opens a second page */
for (const f of tut && more !== file && fs.existsSync(more) ? [file, more] : [file]) {
  s = fs.readFileSync(f, 'utf8'); const i = s.toLowerCase().lastIndexOf('</body>');
  s = i < 0 ? s + code : s.slice(0, i) + code + s.slice(i);
  /* this test branch only: no WebGL, the simulator has no graphics chip and the map stalls the whole machine */
  s = s.replace(/<head[^>]*>/i, m => m + `<script>(function(){var g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k){return /webgl/.test(k)?null:g.apply(this,arguments)}})()</script>`);
  fs.writeFileSync(f, s); console.log('test script added to', f);
}
