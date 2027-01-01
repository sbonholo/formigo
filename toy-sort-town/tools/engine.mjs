// Takes the 3D engine (three.js r170, MIT licence, with its rounded box and merge helpers) out of the game's
// original one-file build and writes www/three.js. Needed once, or when the engine changes.
//   node tools/engine.mjs <original toy-sort-town/index.html>
import fs from 'fs';
const html = fs.readFileSync(process.argv[2], 'utf8'), js = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
const cut = js.indexOf(';var ge=(s,t=document)=>t.querySelector(s)'), head = js.slice(0, cut);
const ns = /var (\w+)=\{\};\w+\(\1,\{ACESFilmicToneMapping:/.exec(head)[1], merge = /function (\w+)\(s,t=!1\)\{let e=s\[0\]\.index!==null/.exec(head)[1], box = /var (\w+)=class extends \w+\{constructor\(t=1,e=1,n=1,i=2,r=\.1\)/.exec(head)[1];
if (cut < 0) throw new Error('the build changed, look for the end of the engine again');
fs.writeFileSync(new URL('../www/three.js', import.meta.url), `/* three.js r170, Copyright 2010-2024 Three.js Authors, MIT licence. Made by tools/engine.mjs. */\n${head};window.THREE=Object.assign({},${ns},{mergeGeometries:${merge},RoundedBoxGeometry:${box}})})();\n`);
console.log('engine', cut, ns, merge, box);
