// Test build only (CI workspace, never committed): adds a script to the page that taps the real share
// button on the first launch and shares a picture on the second, and logs what the phone answered.
//   node inject.mjs <www/index.html> <css selector of the share button> [js to run first]
import fs from 'node:fs';
const [file, sel, pre = ''] = process.argv.slice(2);
let s = fs.readFileSync(file, 'utf8');
const code = `<script>(function(){
var log=function(m){console.log('SHARETEST '+m)},n=0;try{n=+(localStorage.getItem('__st')||0);localStorage.setItem('__st',n+1)}catch(e){}
var wait=function(f,t,d){var a=Date.now(),i=setInterval(function(){var v=null;try{v=f()}catch(e){}if(v){clearInterval(i);d(v)}else if(Date.now()-a>t){clearInterval(i);log('TIMEOUT')}},300)};
window.addEventListener('error',function(e){log('PAGEERROR '+(e.message||''))});
wait(function(){return window.ShareKit&&window.Capacitor},40000,function(){log('LAUNCH '+n+' native '+window.Capacitor.isNativePlatform());
 var real=ShareKit.share;ShareKit.share=function(o){log('OPEN '+(o.image?'picture':'link'));return real(o).then(function(r){log('RESULT '+r);return r})};
 ${pre ? `try{${pre}}catch(e){log('PRE '+e.message)}` : ''}
 if(n%2===0)wait(function(){var b=document.querySelector(${JSON.stringify(sel)});if(!b)return null;var r=b.getBoundingClientRect(),el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return r.width>0&&el&&(b===el||b.contains(el))?b:null},40000,function(b){setTimeout(function(){log('TAP '+b.textContent.trim().slice(0,40));b.click()},1500)});
 else setTimeout(function(){ShareKit.share({text:'Picture test',image:ShareKit.card({title:document.title.slice(0,24),big:'1,234',line:'Picture sharing test'}),name:'share-test'})},6000);
})})()</script>`;
const i = s.toLowerCase().lastIndexOf('</body>');
s = i < 0 ? s + code : s.slice(0, i) + code + s.slice(i);
fs.writeFileSync(file, s); console.log('test script added to', file);
