// Makes www/index.html, the store version, from the game's own one-file build.
//   node tools/store-copy.mjs <index.html of the game's source folder> [--gore]
// Every change is an exact replacement that must match the expected number of times, so a new version of the game that
// moved something stops here instead of shipping half changed. The rest (sharing, tutorial, Android Back) is in www/store.js.
import fs from 'node:fs';
const [src, look] = process.argv.slice(2); if (!src) { console.error('usage: node tools/store-copy.mjs <game index.html>'); process.exit(1); }
let s = fs.readFileSync(src, 'utf8');
const swap = (from, to, times = 1) => { const n = s.split(from).length - 1; if (n !== times) throw new Error(`"${String(from).slice(0, 60)}" found ${n} times, expected ${times}`); s = s.split(from).join(to); };
const NAME = 'Route 9 Zombies';
// name, and no personal names
s = s.replace(/<title>[^<]*<\/title>/, `<title>${NAME}</title>`).replace(/<meta name="claude:[^>]*>\n?/g, '');
swap('<h1>Dead Mile<small>', '<h1>Route 9 Zombies<small>');
swap('<h1>Dead<br>Mile<small>', '<h1>Route 9<br>Zombies<small>');
swap('pedro-dead-mile-v1', 'route-9-zombies-v1');
swap('<div class="foot">An original game by Pedro</div>', '<div class="foot"><a href="https://sbonholo.github.io/formigo/route-9-zombies/privacy.html" target="_blank" rel="noopener">Privacy</a></div>');
// words and a name that a TV series about zombies is known for
swap('Sculpting the walkers', 'Waking the zombies', 2);
swap('walkers stopped', 'zombies stopped');
swap('That is Dale, from the night shift. That was Dale.', 'That is Earl, from the night shift. That was Earl.');
// phone: no page zoom, notch room on every Android version, the store buttons
swap('width=device-width,initial-scale=1,viewport-fit=cover', 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
s = s.replace(/env\((safe-area-inset-\w+),0px\)/g, 'max(env($1,0px),var(--$1,0px))');
// phones that also see a mouse or a pen still get the thumb controls
swap('@media(pointer:coarse)', '@media all');
swap('matchMedia("(pointer:coarse)").matches', '(!!window.Capacitor?.isNativePlatform?.()||matchMedia("(any-pointer:coarse)").matches)', 3);
swap('<button id="mSet">Settings</button></div>', '<button id="mSet">Settings</button><button id="mShare">Share</button></div>');
swap('<button id="cardGo">Start</button></div>', '<button id="cardGo">Start</button><button id="cardShare" hidden>Share</button></div>');
swap('<button class="sub" id="setBack">Back</button>', '<button class="sub" id="setTut">How to play (starts chapter 1 again)</button><button class="sub" id="setBack">Back</button>');
swap('</style>', '</style>\n<link rel="stylesheet" href="store.css">');
// For players of 14 and up: no fresh blood. Wounds become dry and earth coloured, hits raise dust, the ground keeps no red.
// --gore leaves the original look (expect ratings for adults).
if (look !== '--gore') {
  swap('float heroBand=0.;${t?"":', 'float heroBand=0.;${t?"{float dry=max(smoothstep(4.5,8.,diffuseColor.r/(max(diffuseColor.g,diffuseColor.b)+.0012)),step(2.5,vM));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.0062,.0050,.0040)*(.85+.3*sin(vRP.x*140.)*sin(vRP.y*110.+vRP.z*60.))*(vM>2.5?.6:1.)*clamp(diffuseColor.r*38.,.25,1.25),dry);}":');
  swap('vM<2.5?.5:vM<3.5?.16:.3;', 'vM<2.5?.5:vM<3.5?${t?".66":".16"}:.3;');
  swap('assist:1,blood:1,flash:1', 'assist:1,blood:0,flash:1');
  swap('set:{...r5,...n.set||{}}', 'set:{...r5,...n.set||{},blood:0}');
  s = s.replace(/ <label>Blood<\/label><div class="seg" id="sBlood">.*?<\/div>\n/, ' <div id="sBlood" hidden></div>\n');
  swap('polygonOffsetFactor:-2,color:"#553"', 'polygonOffsetFactor:-2,color:"#121a1a"');
}
// iOS can drop the graphics for a moment while the game starts; three.js then trips on its own shader report. The report is
// only for developers, so it is off: the game carries on and starts a little faster.
swap('checkShaderErrors:!0', 'checkShaderErrors:!1');
const end = s.lastIndexOf('</body>'); if (end < 0) throw new Error('no </body>');
s = s.slice(0, end) + '<script src="share-kit.js"></script><script src="tutorial-kit.js"></script><script src="store.js"></script>\n' + s.slice(end);
for (const w of [/pedro/i, /dead mile/i, /\bdale\b/i, /claude\.ai/i]) if (w.test(s.replace(/base64,[A-Za-z0-9+/=]+/g, ''))) throw new Error(`still there: ${w}`);
fs.writeFileSync(new URL('../www/index.html', import.meta.url), s); console.log((s.length / 1e6).toFixed(2) + ' MB');
