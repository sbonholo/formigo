/* Toy Sort Town: the puzzle, the town and the flow between them. Rules are in solver.js, puzzles in levels.js, shapes in models.js. */
(function () {
'use strict';
const { THREE, Kit, Models, ToyRules: R, TOY_LEVELS } = window;
const { $, stage, loop, tween, wait, ease, damp, lerp, rand, rng, fmt, store, boot, toast, toScreen, modal, I, coin, beep, sfx, chord, soundBtn, G, bake, vmat, mesh, gradTex, lights, Burst, CONFETTI } = Kit;
const { TOY, TCOL, GIFT, starGeo, tree, TOWN, SLOT } = Models;

const save = store('toy-sort-town-v1', { level: 1, coins: 30, cur: null });
const CAP = R.CAP, HINT = 15, JAR = 40, B = TOWN.length, LIFT = 4.42;
const extra = []; // small hooks for store.js: called with 'won' | 'play' | 'home'
const tell = (what) => extra.forEach((f) => { try { f(what); } catch (e) { console.error(e); } });

// ---------- levels ----------
function level(n) { // { jars, best, gift }; after the last made level the harder half comes back with other toys
  let i = n - 1, mix = null; const L = TOY_LEVELS.length, from = 60;
  if (i >= L) { mix = rng(n * 7919); i = from + ((i - L) % (L - from)); }
  const [a, b] = TOY_LEVELS[i].split(':'); let jars = a.split(' ').map((j) => [...j].map(Number)), gift = b.endsWith('g');
  if (mix) { const k = [0, 1, 2, 3, 4, 5, 6, 7, 8]; for (const l of [k, jars]) for (let x = l.length - 1; x > 0; x--) { const y = (mix() * (x + 1)) | 0; [l[x], l[y]] = [l[y], l[x]]; } jars = jars.map((j) => j.map((t) => k[t])); }
  jars.push([]); if (jars.length > 3) jars.push([]);
  return { jars, best: parseInt(b, 10), gift };
}

// ---------- puzzle scene ----------
const S = stage({ fov: 40, far: 400, exposure: 1 }), { camera } = S, TH = Math.tan((40 * Math.PI) / 360);
const P = new THREE.Scene(), T = new THREE.Scene(); let scene = T;
P.background = new THREE.Color(0xffe3cf);
const PL = lights(P, { sun: [-6, 13, 16], sky: 0xffffff, ground: 0xffd9bd, hemi: 1.7, power: 2.0, size: 14, map: 1024 });
function dotsTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffe3cf'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ffd6bb'; for (const [a, b] of [[32, 32], [96, 96]]) { x.beginPath(); x.arc(a, b, 13, 0, 6.3); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(44, 34); return t; }
const wall = mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshBasicMaterial({ map: dotsTex(), toneMapped: false }), [0, 0, -1.31], P); wall.castShadow = wall.receiveShadow = false;
const shade = mesh(new THREE.PlaneGeometry(90, 70), new THREE.ShadowMaterial({ color: 0x8a4a2a, opacity: 0.2 }), [0, 0, -1.3], P); shade.castShadow = false;
const shelfG = new THREE.Group(); P.add(shelfG);
const glassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
const glassGeo = new THREE.CylinderGeometry(0.6, 0.6, 3.62, 28, 1, true), rimGeo = G.tor(0.6, 0.05, 8, 28), baseGeo = G.cyl(0.66, 0.7, 0.16, 28), lidGeo = bake([[G.cyl(0.68, 0.68, 0.2, 28), 0xffffff], [G.sph(0.13, 12, 10), 0xffffff, [0, 0.2, 0]]]);
const shineGeo = THREE.mergeGeometries([new THREE.CylinderGeometry(0.615, 0.615, 3.1, 5, 1, true, -0.95, 0.2), new THREE.CylinderGeometry(0.615, 0.615, 1.1, 3, 1, true, -0.66, 0.08).translate(0, 0.9, 0), new THREE.CylinderGeometry(0.615, 0.615, 2.9, 3, 1, true, 0.98, 0.09)]);
const woodMat = new THREE.MeshStandardMaterial({ color: 0xd9975a, roughness: 0.7 }), fxP = new Burst(P, 200, G.ico(0.5, 0));
const from = mesh(G.tor(0.74, 0.08, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffb800, toneMapped: false }), [0, 0, 0], P), into = mesh(THREE.mergeGeometries([G.cone(0.42, 0.55, 20).rotateX(Math.PI), G.cyl(0.15, 0.15, 0.5, 14).translate(0, 0.45, 0)]), new THREE.MeshBasicMaterial({ color: 0x8a5cf0, toneMapped: false }), [0, 0, 0], P);
from.rotation.x = Math.PI / 2; from.visible = into.visible = from.castShadow = into.castShadow = false;
const WHITE = 0xffffff, GO = 0x49d17c;

const toyGeo = [], toyMat = vmat({ roughness: 0.38 }); let giftGeo = null;
const geoOf = (t) => toyGeo[t] || (toyGeo[t] = bake(TOY[t]()));
function makeToy(t, hid) { const m = new THREE.Mesh(hid ? (giftGeo ||= bake(GIFT())) : geoOf(t), toyMat); m.castShadow = true; m.userData = { t, hid: !!hid, fly: false }; return m; }

let L = null, jars = [], hist = [], count = 0, sel = null, todo = [], state = 'home', ready = false, extraJar = false, hint = null, stuck = false, perRow = 4, gapX = 1.62, rowH = 5.25;
const pcam = { c: new THREE.Vector3(), d: 20 };
const toyY = (i) => 0.5 + i * 0.86, flying = () => jars.some((j) => j.fly), snapshot = () => jars.map((j) => j.toys.map((m) => m.userData.t));
/* the matching toys a player can see on top of a jar */
function topRun(j) { const a = j.toys, n = a.length; if (!n || j.done) return 0; const t = a[n - 1].userData.t; let c = 1; while (c < n && a[n - 1 - c].userData.t === t && !a[n - 1 - c].userData.hid) c++; return c; }
function fits(a, b) { const A = jars[a], Bj = jars[b]; if (a === b || !topRun(A) || Bj.toys.length >= CAP) return 0; if (Bj.toys.length && Bj.toys[Bj.toys.length - 1].userData.t !== A.toys[A.toys.length - 1].userData.t) return 0; return Math.min(topRun(A), CAP - Bj.toys.length); }

/* the space between the top buttons and the tools, in pixels */
function room() { const a = ui.top.getBoundingClientRect(), b = ui.tools.getBoundingClientRect(); return { y0: a.bottom + 6, y1: (ui.tools.hidden ? S.h - 90 : b.top) - 12 }; }
function layout(animate) {
  const n = jars.length, { y0, y1 } = room(), h = Math.max(120, y1 - y0), w = S.w - 20; let best = 0;
  for (let p = Math.min(3, n); p <= n; p++) { const rows = Math.ceil(n / p), k = Math.min(w / (p * 1.5 + 0.7), h / ((rows - 1) * 5.15 + 5.35)); if (k > best * 1.02) { best = k; perRow = p; } }
  const rows = Math.ceil(n / perRow); gapX = Math.min(2.15, Math.max(1.5, (w / best - 0.7) / perRow)); rowH = rows > 1 ? Math.min(6, Math.max(5.15, (h / best - 5.35) / (rows - 1))) : 5.15;
  while (shelfG.children.length) { const o = shelfG.children[0]; o.geometry.dispose(); shelfG.remove(o); }
  for (let r = 0; r < rows; r++) mesh(G.rbox(perRow * gapX + 0.6, 0.3, 2.1, 0.1), woodMat, [0, -r * rowH - 0.23, -0.2], shelfG);
  jars.forEach((j, i) => { const r = Math.floor(i / perRow), inRow = r === rows - 1 ? n - r * perRow : perRow, p = new THREE.Vector3((i - r * perRow - (inRow - 1) / 2) * gapX, -r * rowH, 0); if (animate) { const p0 = j.g.position.clone(); tween(0.4, (k) => j.g.position.lerpVectors(p0, p, k)); } else j.g.position.copy(p); });
  const top = 5.0, bot = -(rows - 1) * rowH - 0.4, H = top - bot, W = perRow * gapX + 0.7;
  pcam.d = Math.max((H * S.h) / (h * 2 * TH), W / ((w / S.w) * 2 * TH * camera.aspect)) + 0.6; pcam.c.set(0, (top + bot) / 2 + (((y0 + y1) / 2 - S.h / 2) / S.h) * 2 * TH * pcam.d, 0);
}
function makeJar(list, hid) {
  const g = new THREE.Group(); mesh(baseGeo, WHITE, [0, -0.02, 0], g); const gl = new THREE.Mesh(glassGeo, glassMat); gl.position.y = 1.87; gl.renderOrder = 2; g.add(gl); const sh = new THREE.Mesh(shineGeo, shineMat); sh.position.y = 1.87; sh.renderOrder = 3; g.add(sh);
  const rim = mesh(rimGeo, new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.2 }), [0, 3.68, 0], g); rim.rotation.x = Math.PI / 2; rim.castShadow = false;
  const j = { g, rim, toys: [], done: false, lid: null, fly: 0 }; P.add(g);
  list.forEach((t, i) => { const m = makeToy(t, hid && hid[i]); m.position.y = toyY(i); m.rotation.y = rand(-0.3, 0.3); g.add(m); j.toys.push(m); });
  return j;
}
function buildLevel(c) { // c: a saved game, or null for a fresh start
  for (const j of jars) { P.remove(j.g); j.rim.material.dispose(); if (j.lid) j.lid.material.dispose(); } L = level(save.level);
  const data = c ? c.jars : L.jars, hid = c ? c.hid : L.gift ? L.jars.map((j) => j.map((_, i) => (i < j.length - 1 ? 1 : 0))) : null;
  jars = data.map((l, i) => makeJar(l, hid && hid[i])); hist = c ? c.hist : []; count = c ? c.count : 0; sel = null; todo = []; hint = null; stuck = false; ready = false; extraJar = c ? c.extra : false;
  if (!c && keepJar) { jars.push(makeJar([])); extraJar = true; } keepJar = false;
  hud(); layout(false); jars.forEach((j, i) => { check(j, true); j.g.scale.setScalar(0.001); tween(0.45, (k) => j.g.scale.setScalar(Math.max(0.001, k)), { e: ease.back, delay: 0.2 + i * 0.04 }); });
  wait(0.5 + jars.length * 0.04).then(() => { ready = true; look(); });
}
let keepJar = false; // a jar you paid for stays when you start the level again
function persist() { save.cur = { level: save.level, jars: snapshot(), hid: jars.map((j) => j.toys.map((m) => (m.userData.hid ? 1 : 0))), hist, count, extra: extraJar }; save.save(); }
function unwrap(m) { if (!m.userData.hid) return; m.userData.hid = false; const w = new THREE.Vector3(); m.getWorldPosition(w); fxP.emit({ x: w.x, y: w.y, z: 0.6 }, 10, { colors: [0x7b5cf0, 0xffd23f, WHITE], speed: 3, up: 1, life: 0.5, size: 0.12 }); beep(1046, 0.08, 'triangle', 0.06); m.geometry = geoOf(m.userData.t); tween(0.28, (k) => m.scale.setScalar(lerp(0.5, 1, k)), { e: ease.back }); }
function check(j, quiet) {
  const full = R.full(j.toys.map((m) => m.userData.t)); if (full) j.toys.forEach(unwrap); else if (j.toys.length) unwrap(j.toys[j.toys.length - 1]);
  if (full === j.done) return; j.done = full; if (!full) { if (j.lid) { j.g.remove(j.lid); j.lid.material.dispose(); j.lid = null; } return; }
  const c = TCOL[j.toys[0].userData.t], lid = new THREE.Mesh(lidGeo, vmat({ roughness: 0.4 })); lid.material.color.set(c); lid.castShadow = true; j.g.add(lid); j.lid = lid; lid.position.y = quiet ? 3.78 : 6.4; if (quiet) return;
  tween(0.36, (k) => { lid.position.y = lerp(6.4, 3.78, k); }, { e: ease.bounce }).then(() => { fxP.emit({ x: j.g.position.x, y: j.g.position.y + 3.8, z: 0.5 }, 22, { colors: [c, WHITE, 0xffd23f], speed: 4, up: 2, life: 0.8, size: 0.14 }); }); chord([659, 880, 1175], 0.2, 'triangle', 0.09, 0.06); j.toys.forEach((m, i) => tween(0.4, (k) => { m.position.y = toyY(i) + Math.sin(k * Math.PI) * 0.22; m.rotation.y += 0.25; }, { delay: i * 0.05 }));
}
function rims() { jars.forEach((j, i) => j.rim.material.color.set(sel !== null && fits(sel, i) ? GO : WHITE)); }
function select(i) { sel = i; const m = jars[i].toys[jars[i].toys.length - 1], y0 = m.position.y; m.userData.up = false; tween(0.14, (k, raw) => { if (sel !== i || m.userData.fly) return; m.position.y = lerp(y0, LIFT, k); if (raw === 1) m.userData.up = true; }, { e: ease.back }); beep(620, 0.06, 'triangle', 0.09); rims(); }
function drop() { if (sel === null) return; const j = jars[sel], i = j.toys.length - 1, m = j.toys[i], y0 = m.position.y; sel = null; rims(); tween(0.2, (k) => { if (!m.userData.fly && !(sel !== null && jars[sel] === j)) m.position.y = lerp(y0, toyY(i), k); }, { e: ease.bounce }); }
/* The jars change at once and the toys fly after, so a quick player never waits. */
async function move(a, b, n, undo) {
  const A = jars[a], Bj = jars[b], shift = A.g.position.clone().sub(Bj.g.position); sel = null; hint = null; Bj.fly++; if (undo && A.done) { A.done = false; if (A.lid) { A.g.remove(A.lid); A.lid = null; } }
  if (!undo) { hist.push([a, b, n]); count++; } if (plan && (undo || !(plan[0] && plan[0][0] === a && plan[0][1] === b))) plan = null; else if (plan) { if (plan[0][2] === n) plan.shift(); else plan = null; }
  const go = []; for (let k = 0; k < n; k++) { const m = A.toys.pop(), at = Bj.toys.length; A.g.remove(m); m.position.add(shift); Bj.g.add(m); Bj.toys.push(m); m.userData.fly = true; go.push(fly(m, at, k, A.g.position.y - Bj.g.position.y)); }
  persist(); hud(); rims(); sfx.whoosh(); if (A.toys.length && !undo) { const t = A.toys[A.toys.length - 1]; if (t.userData.hid) wait(0.12).then(() => unwrap(t)); }
  await Promise.all(go); Bj.fly--; check(A); check(Bj); persist();
  if (state !== 'play') return; if (R.done(snapshot()) && !flying()) { win(); return; } look(); const q = todo; todo = []; q.forEach(tapJar);
}
async function fly(m, at, k, dy) {
  const y0 = m.position.y, up = dy + LIFT; if (k) await wait(k * 0.07); if (y0 < up - 0.1) await tween(0.08 + k * 0.02, (q) => { m.position.y = lerp(y0, up, q); });
  const s = m.position.clone(), top = new THREE.Vector3(0, LIFT, 0), dist = s.distanceTo(top), r0 = m.rotation.y; m.rotation.z = 0;
  await tween(0.12 + dist * 0.016, (q) => { m.position.lerpVectors(s, top, q); m.position.y += Math.sin(q * Math.PI) * (0.4 + dist * 0.06); m.position.z = Math.sin(q * Math.PI) * 0.9; m.rotation.y = r0 + q * Math.PI * 2; }, { e: ease.io });
  await tween(0.2, (q) => { m.position.y = lerp(LIFT, toyY(at), q); }, { e: ease.bounce }); m.position.set(0, toyY(at), 0); m.rotation.y = rand(-0.3, 0.3); m.userData.fly = false; sfx.pop(); tween(0.18, (q) => m.scale.set(lerp(1.2, 1, q), lerp(0.8, 1, q), lerp(1.2, 1, q)), { e: ease.back });
}
function tapJar(i) {
  if (state !== 'play' || !ready) return; const j = jars[i];
  if (todo.length || j.fly || (sel !== null && jars[sel].fly)) { if (todo.length < 4) todo.push(i); return; } // the jar is still filling: do it right after
  if (sel === null) { if (!j.toys.length) return; if (j.done) { sfx.tap(); return; } select(i); return; }
  if (sel === i) { drop(); sfx.tap(); return; }
  const n = fits(sel, i); if (n) { move(sel, i, n); return; }
  sfx.bad(); const x = j.g.position.x; tween(0.3, (k) => { j.g.position.x = x + Math.sin(k * Math.PI * 5) * 0.08 * (1 - k); }, { e: ease.lin }); if (j.toys.length && !j.done) { drop(); select(i); }
}

// ---------- help ----------
let plan = null;
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
/* nothing can move any more: say so, and make the two ways out stand out */
function look() {
  const now = ready && state === 'play' && !flying() && !R.done(snapshot()) && !jars.some((_, a) => jars.some((_, b) => { const n = fits(a, b); return n && !(jars[b].toys.length === 0 && n === jars[a].toys.length); }));
  if (now && !stuck) toast(extraJar ? 'No moves left. Undo a few and try another way.' : 'No moves left. Undo a few, or add a jar.', 3600); if (now !== stuck) { stuck = now; hud(); }
}
function showHint() {
  if (!ready || flying()) return; if (hint) return; // the one on screen is already paid for
  drop(); if (!plan || !plan.length) { const r = R.solve(snapshot(), 3, 20000); plan = r.path && r.path.length ? r.path : null; }
  if (!plan) { let s = snapshot(), back = 0; for (let i = hist.length - 1; i >= 0 && !back; i--) { s = R.apply(s, [hist[i][1], hist[i][0], hist[i][2]]); if (R.solve(s, 3, 20000).path) back = hist.length - i; } pulse('#btn-undo'); toast(back ? `There's no way from here. Undo ${plural(back, 'move')} and there is.` : 'There\'s no way from here. Undo a few, or add a jar.', 3600); return; }
  if (save.coins < HINT) { sfx.bad(); toast('Not enough coins. Finish levels to earn more.'); return; }
  save.coins -= HINT; save.save(); hint = plan[0]; beep(880, 0.15, 'triangle', 0.1); hud();
}
function pulse(q) { const b = $(q); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
function addJar() {
  if (!ready || extraJar || flying()) return; const free = stuck && save.coins < JAR; if (save.coins < JAR && !free) { sfx.bad(); toast('Not enough coins. Finish levels to earn more.'); return; }
  if (!free) save.coins -= JAR; extraJar = true; plan = hint = null; drop(); const j = makeJar([]); jars.push(j); j.g.position.set(0, 8, 0); layout(true); sfx.win(); persist(); look(); hud(); if (free) toast('This jar is on us!');
}

// ---------- town ----------
T.background = gradTex([[0, '#4fb0ff'], [0.55, '#a6defc'], [1, '#e9f8ff']]); T.fog = new THREE.Fog(0xcfeeff, 60, 190);
const TL = lights(T, { sun: [14, 22, 10], sky: WHITE, ground: 0xa9d8a0, hemi: 1.5, power: 2.6, size: 17, map: 2048 });
mesh(new THREE.CircleGeometry(220, 48), new THREE.MeshStandardMaterial({ color: 0x35aef5, roughness: 0.3 }), [0, -0.75, 0], T).rotation.x = -Math.PI / 2;
mesh(G.cyl(13.4, 14.2, 0.7, 56), 0xf6e0a2, [0, -0.52, 0], T); mesh(G.cyl(12.4, 12.9, 0.8, 56), 0x86d64f, [0, -0.4, 0], T);
const path = new THREE.MeshStandardMaterial({ color: 0xf7e8c8, roughness: 0.9 }), flat = (g, at, rz) => { const m = mesh(g, path, at, T); m.rotation.set(-Math.PI / 2, 0, rz || 0); m.castShadow = false; };
flat(new THREE.RingGeometry(4.35, 5.2, 64), [0, 0.012, 0]); flat(new THREE.RingGeometry(8.05, 8.75, 64), [0, 0.013, 0]); flat(new THREE.CircleGeometry(1.9, 40), [0, 0.014, 0]);
for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; flat(new THREE.PlaneGeometry(0.8, 6.6), [Math.sin(a) * 5.2, 0.011, Math.cos(a) * 5.2], a); }
const townMat = vmat({ roughness: 0.7 }), goldMat = new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.3, emissive: 0xa86400, emissiveIntensity: 0.55 }), spins = [], bobs = [], smokes = [], golds = [], fxT = new Burst(T, 240, G.ico(0.5, 0)), built = [];
function addBuilding(i) {
  const def = TOWN[i][1](), g = new THREE.Group(), m = new THREE.Mesh(bake(def.p), townMat); m.castShadow = m.receiveShadow = true; g.add(m); m.geometry.computeBoundingBox(); g.userData.top = m.geometry.boundingBox.max.y;
  if (def.spin) { const s = new THREE.Mesh(bake(def.spin.p), townMat); s.castShadow = true; s.position.set(...def.spin.at); g.add(s); spins.push([s, def.spin.v]); g.userData.top = Math.max(g.userData.top, def.spin.at[1] + 1.5); }
  if (def.bob) { const b = new THREE.Mesh(bake(def.bob.p), townMat); b.castShadow = true; g.add(b); bobs.push(b); g.userData.top = 2.3; }
  if (def.duck) [[0.3, 0.2, 0.5], [-0.4, -0.3, 2.5]].forEach(([x, z, r]) => { const d = makeToy(2); d.scale.setScalar(0.6); d.position.set(x, 0.27, z); d.rotation.y = r; g.add(d); bobs.push(d); });
  if (def.smoke) smokes.push([g, def.smoke]);
  const [x, z, a] = SLOT[i]; g.position.set(x, 0, z); g.rotation.y = a || 0; g.scale.setScalar(i ? 1.12 : 1.2); T.add(g); built[i] = g; return g;
}
function addGold(i) { const m = new THREE.Mesh(starGeo, goldMat); m.castShadow = true; m.position.y = built[i].userData.top + 0.5; m.scale.setScalar(1); built[i].add(m); golds.push(m); return m; }
[[-2.2, 11.2, 1, 0], [3.1, 11.4, 0, 1], [11.5, 1.5, 0.9, 1], [-11.3, -2.6, 1, 0], [6.5, -10.6, 0.8, 1], [-7.2, -9.6, 1.1, 0], [-10.2, 6.4, 0.8, 1], [9.6, 7.4, 1, 0]].forEach(([x, z, s, p]) => { if (!s) return; const m = new THREE.Mesh(bake(tree(0, 0, s, p)), townMat); m.castShadow = true; m.position.set(x, 0, z); T.add(m); });
const cars = [WHITE, 0xffb3c9, 0xb9d4ff].map((c, i) => { const m = makeToy(7); m.material = toyMat.clone(); m.material.color.set(c); m.scale.setScalar(0.85); T.add(m); return { m, a: i * 2.1, r: i === 2 ? 8.4 : 4.78, v: (i === 1 ? -0.5 : 0.42) * (i === 2 ? 0.6 : 1) }; });
const puff = bake([[G.sph(1, 12, 8), WHITE, [0, 0, 0], [0, 0, 0], [1.6, 0.8, 1]], [G.sph(1, 12, 8), WHITE, [1.4, -0.1, 0.2], [0, 0, 0], [1.1, 0.6, 0.8]], [G.sph(1, 12, 8), WHITE, [-1.3, -0.15, -0.1], [0, 0, 0], [1.0, 0.55, 0.8]]]), puffMat = new THREE.MeshBasicMaterial({ color: WHITE, fog: false, toneMapped: false, transparent: true, opacity: 0.92 }), clouds = [];
for (let i = 0; i < 7; i++) { const g = new THREE.Mesh(puff, puffMat); g.scale.setScalar(rand(1.2, 2.2)); g.userData = { o: -1.4 + i * 0.47 + rand(-0.1, 0.1), r: rand(30, 44), y: rand(5, 15) }; T.add(g); clouds.push(g); }
let tAng = 0.6, tR = 30, tFocus = null, drag = null, spinV = 0.12; const tLook = new THREE.Vector3(0, 1, 0);
const builtCount = () => Math.min(B, save.level), goldCount = () => Math.max(0, Math.min(B, save.level - B)); // level 1 starts with the fountain, level 35 finishes the town, 36 to 70 add the stars
for (let i = 0; i < builtCount(); i++) addBuilding(i); for (let i = 0; i < goldCount(); i++) addGold(i);

// ---------- flow ----------
const ui = { top: $('#top'), lvl: $('#lvl'), coins: $('#coins'), home: $('#home'), hometop: $('#home-top'), tools: $('#tools'), town: $('#btn-town'), fade: $('#fade'), built: $('#built') };
ui.town.innerHTML = I.home; $('#btn-undo').innerHTML = I.undo; $('#btn-reset').innerHTML = I.redo; soundBtn($('#snd'));
function hud() {
  ui.lvl.textContent = 'Level ' + save.level; ui.coins.innerHTML = coin + fmt(save.coins);
  const home = state === 'home'; ui.home.hidden = ui.hometop.hidden = !home; ui.tools.hidden = state !== 'play'; ui.town.hidden = state !== 'play'; document.body.classList.toggle('playing', state === 'play');
  if (home) { const n = builtCount(), g = goldCount(); ui.built.textContent = n < B ? `Town: ${n} of ${B} built. Next: ${TOWN[n][0]}` : g < B ? `Your town is built! Gold stars: ${g} of ${B}` : 'Every building has its gold star!'; $('#btn-play').textContent = 'Play level ' + save.level; }
  $('#btn-undo').disabled = !hist.length; $('#btn-hint').innerHTML = `Hint <small>${coin}${HINT}</small>`; $('#btn-jar').innerHTML = `+ Jar <small>${coin}${stuck && save.coins < JAR ? 0 : JAR}</small>`; $('#btn-jar').disabled = extraJar;
  $('#btn-undo').classList.toggle('pulse', stuck); $('#btn-jar').classList.toggle('pulse', stuck && !extraJar);
}
async function fadeTo(fn) { ui.fade.classList.add('on'); await wait(0.28); fn(); S.onResize(); await wait(0.05); ui.fade.classList.remove('on'); }
function play() {
  if (state !== 'home') return; state = 'going'; sfx.win(); const c = save.cur, go = c && c.level === save.level && c.hist && !R.done(c.jars) ? c : null;
  fadeTo(() => { scene = P; state = 'play'; buildLevel(go); tell('play'); if (L.gift && !go && save.level === 12) toast('Presents! Reach each one to see the toy inside.', 4200); });
}
function toTown() { if (state !== 'play') return; state = 'going'; todo = []; sel = null; fadeTo(() => { scene = T; state = 'home'; tFocus = null; hud(); tell('home'); }); }
async function win() {
  state = 'won'; ready = false; const lv = save.level, over = extraJar ? 1 : count <= Math.ceil(L.best * (L.gift ? 1.6 : 1.3)) + 1 ? 3 : count <= L.best * 2 + 2 ? 2 : 1, earn = 10 + Math.min(lv, 20) + (over - 1) * 5, idx = lv < B ? lv : -1, gold = lv >= B && lv < B * 2 ? lv - B : -1, at = idx >= 0 ? idx : gold; sfx.win();
  for (const j of jars) fxP.emit({ x: j.g.position.x, y: j.g.position.y + 2, z: 1 }, 14, { colors: CONFETTI, speed: 6, up: 3, life: 1.1, size: 0.16 });
  save.level++; save.coins += earn; save.cur = null; save.save(); hist = []; hud(); await wait(1.0);
  await fadeTo(() => { scene = T; state = 'town'; hud(); if (at >= 0) { const [x, z] = SLOT[at]; tFocus = new THREE.Vector3(x, 1, z); tLook.copy(tFocus); tR = 16; } });
  if (idx >= 0) {
    await wait(0.4); const g = addBuilding(idx), s = g.scale.x; g.position.y = 14; await tween(0.7, (k) => { g.position.y = lerp(14, 0, k); }, { e: ease.bounce });
    sfx.thud(); chord([523, 659, 784, 1047], 0.3); fxT.emit({ x: g.position.x, y: 0.3, z: g.position.z }, 18, { color: 0xf3e3c3, speed: 3, up: 1, life: 0.6, size: 0.25 }); fxT.emit({ x: g.position.x, y: 2.5, z: g.position.z }, 50, { colors: CONFETTI, speed: 6, up: 4, life: 1.4, size: 0.2 });
    tween(0.4, (k) => g.scale.set(s * (1 + (1 - k) * 0.2), s * (1 - (1 - k) * 0.25), s * (1 + (1 - k) * 0.2)), { e: ease.out }); await wait(0.8);
  } else if (gold >= 0) {
    await wait(0.4); const m = addGold(gold), y = m.position.y; await tween(0.7, (k) => { m.position.y = lerp(y + 8, y, k); m.scale.setScalar(lerp(3, 1, k)); }, { e: ease.bounce }); chord([784, 988, 1175, 1568], 0.3); fxT.emit({ x: built[gold].position.x, y: y, z: built[gold].position.z }, 40, { colors: [0xffd23f, 0xfff3a0, WHITE], speed: 5, up: 3, life: 1.2, size: 0.18 }); await wait(0.7);
  } else for (let i = 0; i < 4; i++) { fxT.emit({ x: rand(-6, 6), y: rand(5, 8), z: rand(-6, 6) }, 50, { colors: CONFETTI, speed: 7, up: 2, life: 1.3, size: 0.2, g: 5 }); sfx.pop(); await wait(0.25); }
  const news = idx >= 0 ? (idx === B - 1 ? `Last one: ${TOWN[idx][0]}. Your town is built!` : `New in town: ${TOWN[idx][0]}`) : gold >= 0 ? `Gold star for the ${TOWN[gold][0]}` : 'The whole town is cheering!', star = (k) => (k < over ? I.star : `<span class="off">${I.star}</span>`);
  const m = modal(`<h2>Level ${lv} done!</h2><div class="stars" role="img" aria-label="${over} of 3 stars">${[0, 1, 2].map(star).join('')}</div><p class="new">${news}</p><p>${coin} +${earn} coins · ${plural(count, 'move')}</p><div class="row"><button class="btn big green" id="next">Next level</button></div><div class="row wrap"><button class="btn alt" id="look">My town</button><span id="win-share"></span></div>`, 'low');
  m.id = 'won'; const leave = () => { m.remove(); state = 'home'; tFocus = null; hud(); tell('home'); }; $('#next', m).onclick = () => { leave(); play(); }; $('#look', m).onclick = leave; tell('won');
}
$('#btn-play').onclick = play; ui.town.onclick = toTown;
$('#btn-undo').onclick = () => { if (!ready || flying() || !hist.length) return; drop(); todo = []; const [a, b, n] = hist.pop(); count--; move(b, a, n, true); };
$('#btn-reset').onclick = () => { if (!ready || flying()) return; sfx.tap(); if (!hist.length) return; plan = null; keepJar = extraJar; buildLevel(null); persist(); };
$('#btn-hint').onclick = showHint; $('#btn-jar').onclick = addJar;
const v0 = new THREE.Vector3(), box = (j) => { const p = j.g.position, a = toScreen(v0.set(p.x - gapX / 2, p.y + 4.95, 0), camera), b = toScreen(v0.set(p.x + gapX / 2, p.y - 0.35, 0), camera); return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; };
S.canvas.addEventListener('pointerdown', (e) => {
  if (scene === T) { drag = { id: e.pointerId, x: e.clientX, a: tAng }; return; }
  const i = jars.findIndex((j) => { const r = box(j); return e.clientX >= r.x && e.clientX < r.x + r.w && e.clientY >= r.y && e.clientY < r.y + r.h; }); if (i >= 0) tapJar(i);
});
addEventListener('pointermove', (e) => { if (drag && drag.id === e.pointerId) { tAng = drag.a - (e.clientX - drag.x) * 0.008; spinV = 0; if (state === 'home') tFocus = null; } });
['pointerup', 'pointercancel'].forEach((n) => addEventListener(n, () => { drag = null; }));
S.onResize = () => { if (scene === P && jars.length) layout(false); };

const tv = new THREE.Vector3(), cl = new THREE.Vector3(0, 1, 0);
function townCam(dt, aspect) {
  const n = builtCount(), fr = tFocus ? 7.5 : n < 7 ? 6.8 : n < 19 ? 10.5 : 14.5, need = Math.max(fr / (TH * aspect), (fr * 0.72) / TH) * 0.95;
  tR = damp(tR, need, 2.5, dt); tLook.lerp(tFocus || cl, 1 - Math.exp(-3 * dt)); camera.position.set(tLook.x + Math.sin(tAng) * tR * 0.82, 1 + tR * 0.5, tLook.z + Math.cos(tAng) * tR * 0.82); camera.lookAt(tLook);
}
function frame(dt, t) {
  if (scene === P) {
    camera.position.set(pcam.c.x, pcam.c.y + 1.1, pcam.d); camera.lookAt(pcam.c);
    jars.forEach((j, ji) => j.toys.forEach((m, i) => { const u = m.userData; if (u.fly) return; if (sel === ji && i === j.toys.length - 1) { m.rotation.y += dt * 2.2; if (u.up) m.position.y = LIFT + Math.sin(t * 5) * 0.06; } else if (!j.done) m.rotation.z = Math.sin(t * 1.5 + ji + i) * 0.03; }));
    from.visible = into.visible = !!hint && !flying(); if (hint) { const a = jars[hint[0]].g.position, b = jars[hint[1]].g.position; from.position.set(a.x, a.y + 3.75, 0); from.scale.setScalar(1 + Math.sin(t * 6) * 0.08); into.position.set(b.x, b.y + 4.15 + Math.abs(Math.sin(t * 4)) * 0.35, 0.3); }
    fxP.update(dt);
  } else {
    if (!drag) { spinV = damp(spinV, tFocus ? 0.05 : 0.12, 1, dt); tAng += spinV * dt; } townCam(dt, camera.aspect); const n = builtCount();
    TL.sun.position.set(tLook.x + 14, 22, tLook.z + 10); TL.sun.target.position.copy(tLook);
    spins.forEach(([s, v]) => { s.rotation.z += v * dt; }); golds.forEach((m, i) => { m.rotation.y = t * 1.3 + i; }); bobs.forEach((b, i) => { const d = b.userData.t === 2; b.position.y = (d ? 0.27 : 0) + Math.sin(t * 1.8 + i * 1.3) * 0.05; if (!d) b.rotation.z = Math.sin(t * 1.2 + i) * 0.05; });
    cars.forEach((c) => { c.a += c.v * dt; c.m.position.set(Math.sin(c.a) * c.r, 0.3, Math.cos(c.a) * c.r); c.m.rotation.y = c.a + (c.v > 0 ? 0 : Math.PI); c.m.visible = c.r < 6 || n > 7; });
    clouds.forEach((c) => { const u = c.userData; u.o += dt * 0.008; if (u.o > 1.5) u.o = -1.5; const a = tAng + Math.PI + u.o; c.position.set(Math.sin(a) * u.r, u.y, Math.cos(a) * u.r); c.rotation.y = a; });
    if (smokes.length && Math.random() < dt * 5) for (const [g, p] of smokes) { g.localToWorld(tv.set(...p)); fxT.emit(tv, 1, { color: WHITE, speed: 0.3, up: 1.2, life: 1.6, size: 0.3, g: -0.6 }); }
    fxT.update(dt);
  }
  S.renderer.render(scene, camera);
}
/* a slow phone gets a slightly softer picture, then no shadows, never a slow game */
let quality = 0; function ease3d() { quality++; const r = S.renderer; if (quality <= 2) { r.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 1 ? 1.5 : 1.1)); S.fit(); } else if (quality === 3) PL.sun.castShadow = TL.sun.castShadow = false; }
/* the town as a picture, for sharing */
function photo(w, h) { const a = camera.aspect, k = [tAng, tR, tLook.clone(), tFocus], c = document.createElement('canvas'), r = S.renderer, pr = r.getPixelRatio(); c.width = w; c.height = h; r.setPixelRatio(1); r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); tFocus = null; tLook.copy(cl); tR = 0; townCam(9, w / h); r.render(T, camera); c.getContext('2d').drawImage(r.domElement, 0, 0, w, h); [tAng, tR, , tFocus] = k; tLook.copy(k[2]); camera.aspect = a; r.setPixelRatio(pr); S.fit(); return c; }
boot(() => { hud(); loop(frame, ease3d); });
window.ToyTown = { save, on: (f) => extra.push(f), play, toTown, photo, tapJar, buildings: B, builtCount, goldCount, box: (i) => box(jars[i]), get jars() { return jars; }, get state() { return state; }, get ready() { return ready && !flying(); }, get sel() { return sel; }, get moves() { return count; }, get level() { return L; }, get stuck() { return stuck; }, get hint() { return hint; }, get quality() { return quality; }, snapshot };
})();
