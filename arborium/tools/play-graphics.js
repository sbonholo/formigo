// Google Play graphics drawn in code: icon.png (512) and featureGraphic.png (1024 x 500).
// Usage: node tools/play-graphics.js   (needs playwright; reads assets/ and the font bundled in www/index.html)
"use strict";
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "fastlane", "play", "en-US", "images");
const game = fs.readFileSync(path.join(ROOT, "www", "index.html"), "utf8");
const FACE = (game.match(/@font-face\s*\{[^}]*\}/) || [""])[0];
const svg = (f) => "data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "assets", f)).toString("base64");
const png = (f) => "data:image/png;base64," + fs.readFileSync(path.join(ROOT, "assets", f)).toString("base64");

const feature = `<!doctype html><html><head><meta charset="utf-8"><style>
${FACE}
*{box-sizing:border-box}html,body{margin:0;width:1024px;height:500px;overflow:hidden}
body{position:relative;font-family:"SR Display","Arial Black",sans-serif;background:#141a3d}
.sky{position:absolute;inset:0;background:linear-gradient(180deg,#2a96ff 0%,#2f7bff 34%,#2a3fae 72%,#3a2f8a 100%)}
.lattice{position:absolute;inset:0;opacity:.12;background:
  repeating-linear-gradient(45deg,transparent 0 58px,#fff 58px 62px),repeating-linear-gradient(-45deg,transparent 0 58px,#fff 58px 62px)}
.wall{position:absolute;top:0;bottom:0;width:26px;background:#3a45b8;box-shadow:inset 0 0 0 3px #141a3d}
.wall.l{left:0}.wall.r{right:0}
.magma{position:absolute;left:0;right:0;bottom:0;height:86px;background:linear-gradient(180deg,#ffd23a 0%,#ff8a1f 38%,#f0381f 100%);
  border-top:6px solid #fff3a0;border-radius:46% 54% 0 0/26% 22% 0 0;box-shadow:0 -18px 60px rgba(255,138,31,.55)}
.logo{position:absolute;left:70px;top:74px;transform:rotate(-4deg);line-height:.9;font-size:128px;white-space:nowrap}
.logo span{display:block;-webkit-text-stroke:16px #141a3d;paint-order:stroke fill;text-shadow:0 10px 0 #141a3d}
.logo .a{color:#ffd32a}.logo .b{color:#fff;margin-left:26px}
.tag{position:absolute;left:96px;top:330px;transform:rotate(-4deg);background:#ff4757;color:#fff;font-size:34px;letter-spacing:.08em;
  padding:8px 22px 6px;border:5px solid #141a3d;border-radius:14px;box-shadow:0 6px 0 #141a3d}
.hero{position:absolute;right:12px;top:-74px;width:560px;height:560px}
</style></head><body><div class="sky"></div><div class="lattice"></div><div class="wall l"></div><div class="wall r"></div>
<img class="hero" src="${svg("fg.svg")}"><div class="magma"></div>
<div class="logo"><span class="a">STUD</span><span class="b">RUSH</span></div><div class="tag">TOWER MELTDOWN</div></body></html>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ headless: true });
  let p = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
  await p.setContent(feature, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(OUT, "featureGraphic.png") });
  p = await b.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0"><img src="${png("icon-only.png")}" style="display:block;width:512px;height:512px"></body></html>`, { waitUntil: "load" });
  await p.screenshot({ path: path.join(OUT, "icon.png") });
  await b.close();
  console.log("written: " + OUT);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
